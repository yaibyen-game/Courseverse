import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyAWbBojrA5WxKu2OKH3gwGQ02MLW9iQ2Tc",
  authDomain: "courseverse-85a4e.firebaseapp.com",
  projectId: "courseverse-85a4e",
  storageBucket: "courseverse-85a4e.firebasestorage.app",
  messagingSenderId: "572411758102",
  appId: "1:572411758102:web:3714a77e47108bc20d1737",
  measurementId: "G-VZ1Q7GS0ZY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const analytics = getAnalytics(app);

export { app, auth, db, analytics };