import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const message = document.getElementById("message");

// Switch between Login and Sign Up
loginTab.addEventListener("click", () => {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  message.textContent = "";
});

signupTab.addEventListener("click", () => {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  message.textContent = "";
});

// Sign Up
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const roll = document.getElementById("signupRoll").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;

  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    await setDoc(doc(db, "users", result.user.uid), {
      name: name,
      roll: roll,
      email: email
    });
    message.style.color = "green";
    message.textContent = "Account created! ✅ You are logged in.";
    window.location.href = "dashboard.html";
  } catch (error) {
    message.style.color = "#dc2626";
    message.textContent = error.message;
  }
});

// Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    message.style.color = "green";
    message.textContent = "Login successful! ✅";
    window.location.href = "dashboard.html";
  } catch (error) {
    message.style.color = "#dc2626";
    message.textContent = "Wrong email or password.";
  }
});