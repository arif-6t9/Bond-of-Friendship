import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  collection, query, where, getDocs, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { auth, db } from "./firebase.js";
const $ = id => document.getElementById(id);
let activeMember = null;
const money = n => "৳" + Number(n || 0).toLocaleString("en-IN");
const safe = v => String(v ?? "—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateText = v => {
  if (!v) return "—";
  const d = v.toDate ? v.toDate() : new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
};
$("logoutButton").addEventListener("click", async()=>{await signOut(auth);location.href="member-login.html";});

onAuthStateChanged(auth, async user => {
  if (!user) return location.replace("member-login.html");
  if (!user.emailVerified) { await signOut(auth); return location.replace("member-login.html"); }
  try {
    const q = query(collection(db,"members"),where("authUid","==",user.uid));
    const snap = await getDocs(q);
    if (snap.size !== 1) throw new Error("Your approved member profile is not linked. Please contact the administrator.");
    activeMember = snap.docs[0].data();
    $("memberName").textContent = activeMember.fullName || "Member";
    $("memberId").textContent = activeMember.memberId || snap.docs[0].id;
    await Promise.all([loadMyRequests(user),loadCommunity()]);
  } catch(err) {
    console.error(err); $("pageError").textContent = err.message || "Could not load your member profile.";
  }
});

$("depositForm").addEventListener("submit", async e=>{
  e.preventDefault();
  if (!auth.currentUser || !activeMember) return;
  const amount = Number($("depositAmount").value);
  const note = $("depositNote").value.trim();
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    $("formMessage").textContent = "অনুগ্রহ করে সঠিক পূর্ণসংখ্যার টাকা লিখুন।";
    return;
  }
  const btn = $("depositButton");
  btn.disabled = true; btn.textContent = "Submitting...";
  try {
    await addDoc(collection(db,"depositRequests"),{
      uid: auth.currentUser.uid,
      memberId: activeMember.memberId,
      memberName: activeMember.fullName || "Member",
      amount, note, status:"pending", createdAt:serverTimestamp()
    });
    $("depositForm").reset();
    $("formMessage").textContent = "আপনার জমার অনুরোধ পাঠানো হয়েছে। Admin অনুমোদনের পর এটি ফান্ডে যোগ হবে।";
    await loadMyRequests(auth.currentUser);
  } catch(err) {
    console.error(err); $("formMessage").textContent = "অনুরোধ পাঠানো যায়নি: " + err.message;
    $("formMessage").classList.add("error");
  } finally { btn.disabled=false; btn.textContent="Submit Request"; }
});

async function loadMyRequests(user) {
  const snap = await getDocs(query(collection(db,"depositRequests"),where("uid","==",user.uid)));
  $("myRequestCount").textContent = snap.size;
  const rows = snap.docs.map(d=>d.data()).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
  const approvedTotal = rows.filter(x=>x.status==="approved").reduce((s,x)=>s+Number(x.amount||0),0);
  $("myTotal").textContent = money(approvedTotal);
  $("requestRows").innerHTML = rows.length ? rows.map(d=>`
    <tr><td>${dateText(d.createdAt)}</td><td>${money(d.amount)}</td>
    <td><span class="status ${safe(d.status)}">${safe(d.status)}</span></td><td>${safe(d.note||"—")}</td></tr>`).join("")
    : '<tr><td colspan="4">এখনো কোনো জমার অনুরোধ নেই।</td></tr>';
}

async function loadCommunity() {
  const [depSnap,memSnap] = await Promise.all([
    getDocs(collection(db,"deposits")),getDocs(collection(db,"publicMembers"))
  ]);
  const deposits = depSnap.docs.map(d=>d.data()).filter(d=>d.status==="approved");
  const total = deposits.reduce((s,d)=>s+Number(d.amount||0),0);
  $("communityFund").textContent = money(total);
  const names = new Map(memSnap.docs.map(d=>[d.id,d.data().fullName||"Member"]));
  deposits.sort((a,b)=>(b.approvedAt?.toMillis?.()||0)-(a.approvedAt?.toMillis?.()||0));
  $("communityRows").innerHTML = deposits.length ? deposits.slice(0,15).map(d=>`
    <tr><td>${safe(d.memberId)}</td><td>${safe(names.get(d.memberId)||d.memberName||"Member")}</td>
    <td>${money(d.amount)}</td><td>${dateText(d.approvedAt)}</td></tr>`).join("")
    : '<tr><td colspan="4">এখনো কোনো অনুমোদিত জমা নেই।</td></tr>';
}
