
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Apna Firebase config object yahan paste karo
const firebaseConfig = {
  apiKey: "AIzaSyC9asJpp0uedEYomK7Bo1VhtqjLLJlzikg",
  authDomain: "the-daily-hub-6391f.firebaseapp.com",
  projectId: "the-daily-hub-6391f",
  storageBucket: "the-daily-hub-6391f.firebasestorage.app",
  messagingSenderId: "964738375337",
  appId: "1:964738375337:web:d17cd8926ac8e0a29a93b8",
  measurementId: "G-BH4HWCK1HF"
};

// Firebase initialize
const app = initializeApp(firebaseConfig);

// Authentication
const auth = getAuth(app);

// Firestore database
const db = getFirestore(app);

// Export for other admin files
export { app, auth, db };
