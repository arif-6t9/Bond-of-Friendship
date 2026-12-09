import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  collection, query, where, getDocs, updateDoc, doc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const $ = id => document.getElementById(id);
const loginForm = $("loginForm");
const registerForm = $("registerForm");
const message = $("formMessage");

function say(text, error=false) {
  message.textContent = text;
  message.style.color = error ? "#b42318" : "#18794e";
}
function setTab(which) {
  const login = which === "login";
  loginForm.hidden = !login;
  registerForm.hidden = login;
  $("loginTab").classList.toggle("active", login);
  $("registerTab").classList.toggle("active", !login);
  message.textContent = "";
}
$("loginTab").addEventListener("click", () => setTab("login"));
$("registerTab").addEventListener("click", () => setTab("register"));

async function linkApprovedMember(user) {
  if (!user.emailVerified) {
    throw new Error("Please verify your email first. Open the verification email, then sign in again.");
  }
  const email = String(user.email || "").trim().toLowerCase();
  if (!email) throw new Error("Your account has no email address.");

  // An approved member may claim only the approved record with the same verified email.
  const pendingClaim = query(
    collection(db, "members"),
    where("email", "==", email),
    where("authUid", "==", null)
  );
  const claimSnap = await getDocs(pendingClaim);

  if (!claimSnap.empty) {
    if (claimSnap.size !== 1) {
      throw new Error("More than one approved member uses this email. Please contact the administrator.");
    }
    const memberDoc = claimSnap.docs[0];
    await updateDoc(doc(db, "members", memberDoc.id), {
      authUid: user.uid,
      linkedAt: serverTimestamp()
    });
  }

  const ownQuery = query(
    collection(db, "members"),
    where("authUid", "==", user.uid)
  );
  const ownSnap = await getDocs(ownQuery);
  if (ownSnap.size !== 1) {
    throw new Error("No approved membership was found for this verified email. If your application is pending, wait for Admin approval.");
  }
  return ownSnap.docs[0].data();
}

registerForm.addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("registerEmail").value.trim().toLowerCase();
  const password = $("registerPassword").value;
  const confirm = $("confirmPassword").value;
  if (password.length < 8) return say("Password must be at least 8 characters.", true);
  if (password !== confirm) return say("Passwords do not match.", true);

  const button = $("registerButton");
  button.disabled = true;
  button.textContent = "Creating account...";
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(credential.user);
    await signOut(auth);
    say("Account created. A verification email has been sent. Verify your email, then return to Login. Your approved membership will be linked automatically.");
    registerForm.reset();
    setTab("login");
    say("Account created. Verify the email sent to your inbox, then log in here.");
  } catch (err) {
    console.error(err);
    say(err.code === "auth/email-already-in-use"
      ? "This email already has an account. Please use Login."
      : "Account creation failed: " + err.message, true);
  } finally {
    button.disabled = false;
    button.textContent = "Create Member Account";
  }
});

loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  const button = $("loginButton");
  button.disabled = true;
  button.textContent = "Signing in...";
  try {
    const credential = await signInWithEmailAndPassword(
      auth, $("loginEmail").value.trim().toLowerCase(), $("loginPassword").value
    );
    await linkApprovedMember(credential.user);
    window.location.href = "member-dashboard.html";
  } catch (err) {
    console.error(err);
    say(err.message || "Login failed.", true);
    if (auth.currentUser) await signOut(auth);
  } finally {
    button.disabled = false;
    button.textContent = "Login to Account";
  }
});

onAuthStateChanged(auth, user => {
  if (user && user.emailVerified) {
    // Do not auto-redirect until membership linking is checked by explicit login.
  }
});
