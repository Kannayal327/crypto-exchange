import { db, storage } from "./firebase";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { ref, uploadString, getDownloadURL, uploadBytes } from "firebase/storage";

/**
 * Upload a base64 image to Firebase Storage and return the download URL.
 * @param {string} uid  - Firebase user UID
 * @param {"aadhar"|"pan"|"selfie"} type - document type
 * @param {string} base64DataUrl - data:image/... string OR a File object
 */
export async function uploadKYCImage(uid, type, base64DataUrl) {
  const path = `kyc/${uid}/${type}_${Date.now()}.jpg`;
  const storageRef = ref(storage, path);

  if (typeof base64DataUrl === "string" && base64DataUrl.startsWith("data:")) {
    // base64 data URL from canvas capture
    await uploadString(storageRef, base64DataUrl, "data_url");
  } else {
    // File object from file input
    await uploadBytes(storageRef, base64DataUrl);
  }

  return await getDownloadURL(storageRef);
}

/**
 * Submit KYC documents to Firestore.
 * @param {string} uid
 * @param {object} data
 */
export async function submitKYC(uid, data) {
  const kycRef = doc(db, "kyc_submissions", uid);
  await setDoc(kycRef, {
    uid,
    email: data.email,
    displayName: data.displayName || "",
    aadharUrl: data.aadharUrl,
    panUrl: data.panUrl,
    selfieUrl: data.selfieUrl,
    status: "pending", // pending | approved | rejected
    submittedAt: serverTimestamp(),
    reviewedAt: null,
    adminNote: "",
  });
}

/**
 * Fetch KYC status for a user.
 * Returns null if no submission exists.
 */
export async function getKYCStatus(uid) {
  const kycRef = doc(db, "kyc_submissions", uid);
  const snap = await getDoc(kycRef);
  if (!snap.exists()) return null;
  return snap.data();
}