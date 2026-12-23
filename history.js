import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, getDocs, query, where
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { addRecords, badgeClass } from "./records.js";

const historyList = document.getElementById("historyList");

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const asOwner = await getDocs(query(collection(db, "requests"), where("ownerId", "==", user.uid)));
  const asBorrower = await getDocs(query(collection(db, "requests"), where("borrowerId", "==", user.uid)));

  const all = new Map();
  asOwner.forEach((d) => all.set(d.id, d.data()));
  asBorrower.forEach((d) => all.set(d.id, d.data()));

  const rows = [...all.values()].sort((a, b) => {
    const x = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
    const y = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
    return y - x;
  });

  historyList.textContent = "";
  if (rows.length === 0) {
    historyList.textContent = "No history yet.";
    return;
  }

  rows.forEach((r) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const title = document.createElement("h3");
    title.textContent = r.itemName;

    const role = document.createElement("p");
    role.textContent = r.ownerId === user.uid
      ? "You lent this to " + r.borrowerName
      : "You borrowed this from " + r.ownerName;

    const date = document.createElement("p");
    date.textContent = "Needed on: " + r.neededDate;

    const badge = document.createElement("span");
    badge.className = "badge " + badgeClass(r.status);
    badge.textContent = r.status;

    card.append(title, role, date, badge);
    addRecords(card, r);
    historyList.append(card);
  });
});