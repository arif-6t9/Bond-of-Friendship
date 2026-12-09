import {
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { db } from "./firebase.js";

const form = document.getElementById("registrationForm");
const notice = document.getElementById("formNotice");
const photoInput = document.getElementById("profilePhoto");
const photoPreview = document.getElementById("photoPreview");
const submitButton = form.querySelector(".submit-button");

let selectedPhoto = null;

// Current year
document.getElementById("year").textContent =
  new Date().getFullYear();


// Profile photo preview
photoInput.addEventListener("change", function () {

  const file = this.files[0];

  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    alert("Please select JPG, PNG or WEBP image.");
    this.value = "";
    selectedPhoto = null;
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    alert("Photo size must be less than 2MB.");
    this.value = "";
    selectedPhoto = null;
    return;
  }

  selectedPhoto = file;

  const reader = new FileReader();

  reader.onload = function (event) {
    photoPreview.innerHTML = `
      <img src="${event.target.result}"
      alt="Profile Preview"
      style="width:100%;height:100%;object-fit:cover;border-radius:50%;">
    `;
  };

  reader.readAsDataURL(file);

});


// Registration Form Submission
form.addEventListener("submit", async function (event) {

  event.preventDefault();

  if (!form.reportValidity()) return;

  const data = new FormData(form);

  const fullName = data.get("fullName").trim();
  const fatherName = data.get("fatherName").trim();
  const motherName = data.get("motherName").trim();
  const dob = data.get("dob");
  const gender = data.get("gender");
  const bloodGroup = data.get("bloodGroup");

  const mobile = data.get("mobile").trim();
  const whatsapp = data.get("whatsapp").trim();
  const email = data.get("email").trim();

  const presentAddress =
    data.get("presentAddress").trim();

  const permanentAddress =
    data.get("permanentAddress").trim();

  const education = data.get("education").trim();
  const occupation = data.get("occupation").trim();
  const skills = data.get("skills").trim();
  const reason = data.get("reason").trim();

  if (!/^01[0-9]{9}$/.test(mobile)) {
    alert("Please enter a valid Bangladesh mobile number.");
    return;
  }

  if (whatsapp && !/^01[0-9]{9}$/.test(whatsapp)) {
    alert("Please enter a valid WhatsApp number.");
    return;
  }

  if (new Date(dob) > new Date()) {
    alert("Date of birth cannot be in the future.");
    return;
  }

  if (!data.get("terms")) {
    alert("Please accept the membership terms.");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";

  notice.textContent = "Please wait. Your application is being submitted.";

  try {

    const application = {

      fullName,
      fatherName,
      motherName,
      dob,
      gender,
      bloodGroup,

      mobile,
      whatsapp,
      email,

      presentAddress,
      permanentAddress,

      education,
      occupation,
      skills,
      reason,

      status: "pending",

      submittedAt: serverTimestamp()

    };

    // Save application to Firestore
    const docRef = await addDoc(
      collection(db, "applications"),
      application
    );

    notice.textContent =
      "Your application has been submitted successfully! Application ID: " +
      docRef.id;

    notice.style.color = "green";

    form.reset();

    selectedPhoto = null;

    photoPreview.innerHTML = "<span>BF</span>";

    submitButton.textContent = "Application Submitted";

  } catch (error) {

    console.error("Registration Error:", error);

    notice.textContent =
      "Something went wrong. Please try again later.";

    notice.style.color = "red";

    submitButton.disabled = false;
    submitButton.textContent =
      "Submit Membership Application →";

  }

});