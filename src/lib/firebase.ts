// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "karma-ledger-2e96h",
  "appId": "1:100296514970:web:ae45dbd6854b9d69c5ae23",
  "storageBucket": "karma-ledger-2e96h.firebasestorage.app",
  "apiKey": "AIzaSyBLB2qIFofrKWurxLovNGJoecmOYwCPTHo",
  "authDomain": "karma-ledger-2e96h.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "100296514970"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);