// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyALj4rnTIxZRxAmICFhY-XdCVUtYssQV7s",
  authDomain: "smart-feedback-292a6.firebaseapp.com",
  projectId: "smart-feedback-292a6",
  storageBucket: "smart-feedback-292a6.firebasestorage.app",
  messagingSenderId: "813302607755",
  appId: "1:813302607755:web:c8e1b2e8e7f7933ee8498e",
  measurementId: "G-8TJF27FNM9"
};

// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

console.log("Firebase initialized successfully");
