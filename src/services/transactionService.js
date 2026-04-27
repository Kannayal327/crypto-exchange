import { db } from "@/firebase/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

// create transaction
export const createTransaction = async (data) => {
  try {
    const docRef = await addDoc(collection(db, "transactions"), {
      ...data,
      status: "pending",
      createdAt: serverTimestamp()
    });

    return docRef;
  } catch (error) {
    console.error("Error creating transaction:", error);
  }
};