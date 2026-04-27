import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

import { Landmark, Smartphone, Trash2, Star, Plus } from "lucide-react";

import "./BankAccounts.css";

export default function BankAccounts() {
  const { user } = useAuth();

  const [accounts, setAccounts] = useState([]);
  const [type, setType] = useState("bank");

  const [form, setForm] = useState({
    nickname: "",
    holderName: "",
    bankName: "",
    accountNumber: "",
    ifsc: "",
    upiId: "",
    walletAddress: "",
    network: "TRC20",
  });

  // 🔥 realtime
  useEffect(() => {
    if (!user) return;

    const unsub = onSnapshot(
      collection(db, "users", user.uid, "bankAccounts"),
      (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setAccounts(data);
      }
    );

    return () => unsub();
  }, [user]);

  // ✅ FILTERED DATA
  const filteredAccounts = accounts.filter(
    (acc) => acc.type === type
  );

  // 💾 SAVE
  async function handleSave() {
    if (!user) return;

    let payload = {};

    if (type === "bank") {
      payload = {
        type: "bank",
        nickname: form.nickname,
        holderName: form.holderName,
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        ifsc: form.ifsc,
      };
    } else if (type === "upi") {
      payload = {
        type: "upi",
        nickname: form.nickname,
        upiId: form.upiId,
      };
    } else {
      payload = {
        type: "crypto",
        coin: "USDT",
        nickname: form.nickname,
        walletAddress: form.walletAddress,
        network: form.network,
      };
    }

    payload.isDefault =
      accounts.filter((a) => a.type === type).length === 0;

    await addDoc(
      collection(db, "users", user.uid, "bankAccounts"),
      payload
    );

    setForm({
      nickname: "",
      holderName: "",
      bankName: "",
      accountNumber: "",
      ifsc: "",
      upiId: "",
      walletAddress: "",
      network: "TRC20",
    });
  }

  // 🗑 DELETE
  async function handleDelete(id) {
    await deleteDoc(
      doc(db, "users", user.uid, "bankAccounts", id)
    );
  }

  // ⭐ DEFAULT PER TYPE
  async function setDefault(id) {
    const batch = writeBatch(db);

    accounts.forEach((item) => {
      if (item.type === type) {
        const ref = doc(
          db,
          "users",
          user.uid,
          "bankAccounts",
          item.id
        );

        batch.update(ref, {
          isDefault: item.id === id,
        });
      }
    });

    await batch.commit();
  }

  return (
    <section className="bank-page">
      <div className="container">

        <div className="bank-page__grid">

          {/* FORM */}
          <section className="bank-card">

            <div className="bank-tabs">
              <button
                className={type === "bank" ? "active" : ""}
                onClick={() => setType("bank")}
              >
                <Landmark size={16} /> Bank
              </button>

              <button
                className={type === "upi" ? "active" : ""}
                onClick={() => setType("upi")}
              >
                <Smartphone size={16} /> UPI
              </button>

              <button
                className={type === "crypto" ? "active" : ""}
                onClick={() => setType("crypto")}
              >
                💰 Crypto
              </button>
            </div>

            <input
              placeholder="Nickname"
              value={form.nickname}
              onChange={(e) =>
                setForm({ ...form, nickname: e.target.value })
              }
            />

            {type === "bank" && (
              <>
                <input placeholder="Holder Name"
                  value={form.holderName}
                  onChange={(e)=>setForm({...form, holderName:e.target.value})}
                />
                <input placeholder="Bank Name"
                  value={form.bankName}
                  onChange={(e)=>setForm({...form, bankName:e.target.value})}
                />
                <input placeholder="Account Number"
                  value={form.accountNumber}
                  onChange={(e)=>setForm({...form, accountNumber:e.target.value})}
                />
                <input placeholder="IFSC"
                  value={form.ifsc}
                  onChange={(e)=>setForm({...form, ifsc:e.target.value})}
                />
              </>
            )}

            {type === "upi" && (
              <input
                placeholder="UPI ID"
                value={form.upiId}
                onChange={(e) =>
                  setForm({ ...form, upiId: e.target.value })
                }
              />
            )}

            {type === "crypto" && (
              <>
                <input
                  placeholder="USDT Wallet Address"
                  value={form.walletAddress}
                  onChange={(e) =>
                    setForm({ ...form, walletAddress: e.target.value })
                  }
                />

                <select
                  value={form.network}
                  onChange={(e) =>
                    setForm({ ...form, network: e.target.value })
                  }
                >
                  <option>TRC20</option>
                  <option>ERC20</option>
                  <option>BEP20</option>
                </select>
              </>
            )}

            <button className="bank-save" onClick={handleSave}>
              <Plus size={16} /> Save
            </button>
          </section>

          {/* LIST */}
          <section className="bank-list">

            {filteredAccounts.length === 0 && (
              <p className="empty">
                No {type} accounts saved
              </p>
            )}

            {filteredAccounts.map((item) => (
              <div
                key={item.id}
                className={`bank-item ${
                  item.isDefault ? "default-item" : ""
                }`}
              >

                <div className="bank-item__top">
                  <strong>{item.nickname}</strong>

                  {item.isDefault && (
                    <span className="default-badge">
                      Default
                    </span>
                  )}
                </div>

                {type === "bank" && (
                  <>
                    <p>{item.bankName}</p>
                    <p>••••{item.accountNumber?.slice(-4)}</p>
                  </>
                )}

                {type === "upi" && (
                  <p>{item.upiId}</p>
                )}

                {type === "crypto" && (
                  <>
                    <p>{item.coin} ({item.network})</p>
                    <p>
                      {item.walletAddress?.slice(0, 6)}...
                      {item.walletAddress?.slice(-4)}
                    </p>
                  </>
                )}

                <div className="bank-actions">
                  <button onClick={() => setDefault(item.id)}>
                    <Star size={14} />
                  </button>

                  <button onClick={() => handleDelete(item.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>

              </div>
            ))}

          </section>

        </div>
      </div>
    </section>
  );
}