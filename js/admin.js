import {
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  doc, getDoc, collection, getDocs, updateDoc, serverTimestamp,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db } from "./firebase.js";

const $ = id => document.getElementById(id);
const loginSection = $("loginSection");
const dashboard = $("adminDashboard");
const loginForm = $("loginForm");
const loginError = $("loginError");
const applicationList = $("applicationList");
const memberList = $("memberList");
const depositRequestList = $("depositRequestList");
const transactionList = $("transactionList");
const loginButton = $("loginButton");
let currentAdmin = null;

const money = n => "৳" + Number(n || 0).toLocaleString("en-IN");
const dateText = value => {
  if (!value) return "—";
  const d = value.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
};
function addText(parent, label, value) {
  const p = document.createElement("p");
  p.textContent = `${label}: ${value ?? "Not provided"}`;
  parent.appendChild(p);
}
async function verifyAdmin(user) {
  console.log("ADMIN UID:", user.uid);
  console.log("FIREBASE PROJECT:", db.app.options.projectId);

  const adminRef = doc(db, "admins", user.uid);
  const snap = await getDoc(adminRef);

  console.log("ADMIN DOCUMENT EXISTS:", snap.exists());

  if (!snap.exists()) {
    throw new Error(
      "Admin document not found. UID: " + user.uid
    );
  }

  const data = snap.data();

  console.log("ADMIN DOCUMENT DATA:", data);
  console.log("ROLE:", data.role);
  console.log("ACTIVE:", data.active);
  console.log("ACTIVE TYPE:", typeof data.active);

  if (data.role !== "admin") {
    throw new Error("Incorrect admin role: " + data.role);
  }

  if (data.active !== true) {
    throw new Error(
      "Admin is inactive. Active value: " + data.active
    );
  }

  currentAdmin = user;
}

}

loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";
  loginError.textContent = "";
  try {
    const result = await signInWithEmailAndPassword(
      auth, $("adminEmail").value.trim(), $("adminPassword").value
    );
    await verifyAdmin(result.user);
    showDashboard();
  } catch (err) {
    loginError.textContent = "Login failed: " + err.message;
    if (auth.currentUser) await signOut(auth);
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Login to Dashboard";
  }
});

onAuthStateChanged(auth, async user => {
  if (!user) return showLogin();
  try {
    await verifyAdmin(user);
    showDashboard();
  } catch (err) {
    console.warn(err);
    await signOut(auth);
    showLogin();
  }
});

function showDashboard() {
  loginSection.style.display = "none";
  dashboard.style.display = "block";
  $("adminEmailDisplay").textContent = currentAdmin?.email || "Administrator";
  loadApplications();
  loadMembers();
  loadDepositRequests();
  loadTransactions();
}
function showLogin() {
  currentAdmin = null;
  dashboard.style.display = "none";
  loginSection.style.display = "block";
}
$("logoutButton").addEventListener("click", () => signOut(auth));

async function loadApplications() {
  applicationList.textContent = "Loading applications...";
  try {
    const snap = await getDocs(collection(db, "applications"));
    const docs = [...snap.docs].sort((a,b) =>
      (b.data().submittedAt?.toMillis?.() || 0) - (a.data().submittedAt?.toMillis?.() || 0)
    );
    $("totalApplications").textContent = snap.size;
    $("pendingApplications").textContent =
      docs.filter(x => x.data().status === "pending").length;
    applicationList.innerHTML = "";
    if (!docs.length) return applicationList.textContent = "No applications available.";
    docs.forEach(item => {
      const data = item.data();
      const card = document.createElement("div");
      card.className = "application-card";
      const h = document.createElement("h3");
      h.textContent = data.fullName || "Unnamed Applicant";
      card.appendChild(h);
      [
        ["Application ID", item.id], ["Father's Name", data.fatherName],
        ["Mother's Name", data.motherName], ["Date of Birth", data.dob],
        ["Gender", data.gender], ["Blood Group", data.bloodGroup],
        ["Mobile", data.mobile], ["WhatsApp", data.whatsapp],
        ["Email", data.email], ["Present Address", data.presentAddress],
        ["Permanent Address", data.permanentAddress], ["Education", data.education],
        ["Occupation", data.occupation], ["Skills", data.skills],
        ["Reason", data.reason], ["Status", data.status]
      ].forEach(([k,v]) => addText(card, k, v || "Not provided"));

      if (data.status === "pending") {
        const actions = document.createElement("div");
        actions.className = "application-actions";
        const yes = document.createElement("button");
        yes.className = "action-btn approve-btn";
        yes.textContent = "Approve";
        yes.onclick = () => approveApplication(item.id);
        const no = document.createElement("button");
        no.className = "action-btn reject-btn";
        no.textContent = "Reject";
        no.onclick = () => rejectApplication(item.id);
        actions.append(yes,no);
        card.appendChild(actions);
      }
      applicationList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    applicationList.textContent = "Unable to load applications. Check Firestore Rules.";
  }
}

async function approveApplication(applicationId) {
  if (!currentAdmin || !confirm("Approve this membership application?")) return;
  try {
    const appRef = doc(db, "applications", applicationId);
    const counterRef = doc(db, "system", "memberCounter");
    let newId = "";
    await runTransaction(db, async tx => {
      const [appSnap, counterSnap] = await Promise.all([
        tx.get(appRef), tx.get(counterRef)
      ]);
      if (!appSnap.exists() || appSnap.data().status !== "pending") {
        throw new Error("Application is missing or already processed.");
      }
      const data = appSnap.data();
      const email = String(data.email || "").trim().toLowerCase();
      if (!email) throw new Error("Applicant email is required before approval.");
      const last = counterSnap.exists() ? Number(counterSnap.data().lastNumber || 1000) : 1000;
      const next = last + 1;
      newId = `BOF-${next}`;
      const memberRef = doc(db, "members", newId);
      const publicRef = doc(db, "publicMembers", newId);
      tx.set(memberRef, {
        ...data, email, memberId: newId, applicationId,
        authUid: null, status: "approved",
        approvedAt: serverTimestamp(), approvedBy: currentAdmin.uid
      });
      tx.set(publicRef, {
        memberId: newId, fullName: data.fullName || "Member",
        status: "active", totalDeposit: 0,
        joinedAt: serverTimestamp()
      });
      tx.update(appRef, {
        status: "approved", memberId: newId,
        approvedAt: serverTimestamp(), approvedBy: currentAdmin.uid
      });
      tx.set(counterRef, { lastNumber: next });
    });
    alert(`Application approved!\nMember ID: ${newId}\nThe member can now create an account using the approved email.`);
    loadApplications();
    loadMembers();
  } catch (err) {
    console.error(err);
    alert("Approval failed: " + err.message);
  }
}

async function rejectApplication(id) {
  if (!currentAdmin || !confirm("Reject this application?")) return;
  try {
    const ref = doc(db, "applications", id);
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data().status !== "pending") throw new Error("Application is no longer pending.");
    await updateDoc(ref, {
      status: "rejected", rejectedAt: serverTimestamp(), rejectedBy: currentAdmin.uid
    });
    loadApplications();
  } catch (err) { alert("Unable to reject: " + err.message); }
}

async function loadMembers() {
  try {
    const snap = await getDocs(collection(db, "members"));
    $("totalMembers").textContent = snap.size;
    memberList.innerHTML = "";
    if (snap.empty) return memberList.textContent = "No approved members yet.";
    snap.forEach(item => {
      const d = item.data();
      const card = document.createElement("div");
      card.className = "application-card";
      const h = document.createElement("h3");
      h.textContent = `${d.memberId || item.id} — ${d.fullName || "Member"}`;
      card.appendChild(h);
      addText(card, "Email", d.email);
      addText(card, "Mobile", d.mobile);
      addText(card, "Account", d.authUid ? "Linked" : "Not created yet");
      memberList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    memberList.textContent = "Unable to load members.";
  }
}

async function loadDepositRequests() {
  depositRequestList.textContent = "Loading deposit requests...";
  try {
    const snap = await getDocs(collection(db, "depositRequests"));
    const pending = snap.docs.filter(x => x.data().status === "pending");
    $("pendingDeposits").textContent = pending.length;
    depositRequestList.innerHTML = "";
    if (!pending.length) return depositRequestList.textContent = "No pending deposit requests.";
    pending.sort((a,b) => (b.data().createdAt?.toMillis?.() || 0) - (a.data().createdAt?.toMillis?.() || 0));
    pending.forEach(item => {
      const d = item.data();
      const card = document.createElement("div");
      card.className = "deposit-card";
      const h = document.createElement("h3");
      h.textContent = "Deposit Request";
      card.appendChild(h);
      addText(card, "Request ID", item.id);
      addText(card, "Member ID", d.memberId);
      addText(card, "Member", d.memberName);
      addText(card, "Amount", money(d.amount));
      addText(card, "Date", dateText(d.createdAt));
      addText(card, "Note", d.note || "—");
      const actions = document.createElement("div");
      actions.className = "application-actions";
      const yes = document.createElement("button");
      yes.className = "action-btn approve-btn"; yes.textContent = "Approve";
      yes.onclick = () => approveDeposit(item.id);
      const no = document.createElement("button");
      no.className = "action-btn reject-btn"; no.textContent = "Reject";
      no.onclick = () => rejectDeposit(item.id);
      actions.append(yes,no); card.appendChild(actions);
      depositRequestList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    depositRequestList.textContent = "Unable to load requests. Check Firestore Rules.";
  }
}

async function approveDeposit(id) {
  if (!currentAdmin || !confirm("Approve this deposit?")) return;
  try {
    const reqRef = doc(db, "depositRequests", id);
    const ledgerRef = doc(db, "deposits", id);
    await runTransaction(db, async tx => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists() || reqSnap.data().status !== "pending") throw new Error("Request already processed or missing.");
      const d = reqSnap.data();
      const amount = Number(d.amount);
      if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Amount must be a positive whole number of BDT.");
      const memberRef = doc(db, "publicMembers", d.memberId);
      const memberSnap = await tx.get(memberRef);
      if (!memberSnap.exists()) throw new Error("Member record not found.");
      tx.set(ledgerRef, {
        requestId: id, memberId: d.memberId,
        memberName: memberSnap.data().fullName || d.memberName || "",
        amount, status: "approved", createdAt: d.createdAt || serverTimestamp(),
        approvedAt: serverTimestamp(), approvedBy: currentAdmin.uid
      });
      tx.update(reqRef, { status: "approved", approvedAt: serverTimestamp(), approvedBy: currentAdmin.uid });
    });
    alert("Deposit approved and added to the ledger.");
    loadDepositRequests(); loadTransactions();
  } catch (err) { console.error(err); alert("Approval failed: " + err.message); }
}

async function rejectDeposit(id) {
  if (!currentAdmin || !confirm("Reject this deposit?")) return;
  try {
    const ref = doc(db, "depositRequests", id);
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data().status !== "pending") throw new Error("Request already processed.");
    await updateDoc(ref, { status: "rejected", rejectedAt: serverTimestamp(), rejectedBy: currentAdmin.uid });
    loadDepositRequests();
  } catch (err) { alert("Unable to reject: " + err.message); }
}

async function loadTransactions() {
  transactionList.textContent = "Loading transactions...";
  try {
    const snap = await getDocs(collection(db, "deposits"));
    const approved = snap.docs.map(x => ({id:x.id, ...x.data()})).filter(x => x.status === "approved");
    const total = approved.reduce((sum,x) => sum + Number(x.amount || 0), 0);
    $("totalFund").textContent = money(total);
    transactionList.innerHTML = "";
    if (!approved.length) return transactionList.textContent = "No approved deposits yet.";
    approved.sort((a,b) => (b.approvedAt?.toMillis?.() || 0) - (a.approvedAt?.toMillis?.() || 0));
    approved.forEach(d => {
      const card = document.createElement("div");
      card.className = "transaction-card";
      const h = document.createElement("h3"); h.textContent = "Approved Deposit"; card.appendChild(h);
      addText(card, "Transaction ID", d.id);
      addText(card, "Member ID", d.memberId);
      addText(card, "Member", d.memberName);
      addText(card, "Amount", money(d.amount));
      addText(card, "Date", dateText(d.approvedAt));
      transactionList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    transactionList.textContent = "Unable to load ledger. Check Firestore Rules.";
  }
}

const menuToggle = $("menuToggle");
if (menuToggle) menuToggle.addEventListener("click", () => $("sidebar").classList.toggle("active"));
