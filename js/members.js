import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const grid = document.getElementById("membersGrid");
const total = document.getElementById("totalMembers");
const search = document.getElementById("memberSearch");
const blood = document.getElementById("bloodFilter");
let members = [];

const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function render() {
  const term = search.value.trim().toLowerCase();
  const group = blood.value;
  const filtered = members.filter(m =>
    String(m.fullName||"").toLowerCase().includes(term) ||
    String(m.memberId||"").toLowerCase().includes(term)
  );
  const finalList = filtered.filter(m => !group || m.bloodGroup === group);
  total.textContent = members.length;
  grid.innerHTML = finalList.length ? finalList.map(m=>`
    <article class="member-card">
      <div class="member-card-content">
        <h3>${esc(m.fullName || "Member")}</h3>
        <span class="member-id">${esc(m.memberId)}</span>
        <p>${esc(m.status || "active")}</p>
        <a href="member-profile.html?id=${encodeURIComponent(m.memberId)}">View Profile →</a>
      </div>
    </article>`).join("") : `<div class="empty-state"><h3>No Members Found</h3><p>কোনো অনুমোদিত সদস্য পাওয়া যায়নি।</p></div>`;
}
search.addEventListener("input",render);
blood.addEventListener("change",render);
onAuthStateChanged(auth,async user=>{
  if(!user) return location.replace("member-login.html");
  if(!user.emailVerified) return location.replace("member-login.html");
  try {
    const snap=await getDocs(collection(db,"publicMembers"));
    members=snap.docs.map(d=>({id:d.id,...d.data()}));
    render();
  } catch(err) {
    console.error(err);
    grid.textContent="সদস্যদের তথ্য লোড করা যায়নি।";
  }
});
