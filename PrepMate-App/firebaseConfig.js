import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAz5IolhF0mzwtTDpcfjBErTHwOA1jcswA",
  authDomain: "prepmate-app-f78c2.firebaseapp.com",
  projectId: "prepmate-app-f78c2",
  storageBucket: "prepmate-app-f78c2.firebasestorage.app",
  databaseURL: "https://prepmate-app-f78c2-default-rtdb.firebaseio.com",
  messagingSenderId: "931796652277",
  appId: "1:931796652277:web:0a0dfba45f369dc84675bc",
  measurementId: "G-RBJ02464CZ",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export { app };
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
