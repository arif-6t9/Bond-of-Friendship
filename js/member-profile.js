import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { auth, db } from "./firebase.js";
const content=document.getElementById("profileContent");
const memberId=new URLSearchParams(location.search).get("id");
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
onAuthStateChanged(auth,async user=>{
  if(!user || !user.emailVerified) return location.replace("member-login.html");
  if(!memberId || !/^BOF-\\d+$/.test(memberId)) {
    content.innerHTML='<div class="profile-empty"><h2>Profile Not Available</h2><p>সদস্যের ID সঠিক নয়।</p><a href="members.html">← Back to Members</a></div>'; return;
  }
  try {
    const snap=await getDoc(doc(db,"publicMembers",memberId));
    if(!snap.exists()) throw new Error("Profile not found");
    const m=snap.data();
    content.innerHTML=`<div class="profile-card"><div class="profile-cover"></div><div class="profile-main">
      <div class="profile-name"><h2>${esc(m.fullName||"Member")}</h2><p>MEMBER ID: ${esc(m.memberId||memberId)}</p></div>
      <div class="profile-section"><h3>Membership Information</h3><div class="profile-details">
      <div class="detail-item"><span>Status</span><strong>${esc(m.status||"active")}</strong></div>
      <div class="detail-item"><span>Joining Date</span><strong>${m.joinedAt?.toDate?m.joinedAt.toDate().toLocaleDateString("en-GB"):"—"}</strong></div>
      </div></div><div class="profile-actions"><button onclick="window.print()">Print Profile</button><button onclick="history.back()">Go Back</button></div>
      </div></div>`;
  } catch(err) {
    console.error(err);
    content.innerHTML='<div class="profile-empty"><h2>Profile Not Available</h2><p>এই সদস্যের প্রকাশযোগ্য তথ্য পাওয়া যায়নি।</p><a href="members.html">← Back to Members</a></div>';
  }
});
