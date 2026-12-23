import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA67i2pPt8Bf1OxzlMDAvkd-vfSw-UqLZk",
  authDomain: "campusborrow-9ba5e.firebaseapp.com",
  projectId: "campusborrow-9ba5e",
  storageBucket: "campusborrow-9ba5e.firebasestorage.app",
  messagingSenderId: "600117553618",
  appId: "1:600117553618:web:83ba5d3c23ef540050c00b"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);