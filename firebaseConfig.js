import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
// MOCK KEYS: You must replace these with real keys from your Firebase Console.
const firebaseConfig = {
  apiKey: "mock-api-key",
  authDomain: "nutrivision-mock.firebaseapp.com",
  projectId: "nutrivision-mock",
  storageBucket: "nutrivision-mock.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
