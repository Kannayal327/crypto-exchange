import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAlKL2pZmCr14fJHfWN0fMoLRhMz-mBig8",
  authDomain: "grecko-exchange.firebaseapp.com",
  projectId: "grecko-exchange",
  storageBucket: "grecko-exchange.firebasestorage.app",
  messagingSenderId: "602211350008",
  appId: "1:602211350008:web:0fb5ad85bed4b09ebf120d",
  measurementId: "G-CWBKW0D1Q7",
};

const app = initializeApp(firebaseConfig);

export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);