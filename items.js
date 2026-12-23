import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, addDoc, getDocs, query, where,
  doc, updateDoc, deleteDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const itemForm = document.getElementById("itemForm");
const itemList = document.getElementById("itemList");
const itemMessage = document.getElementById("itemMessage");

let currentUser = null;
let ownerName = "";

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  currentUser = user;
  const snap = await getDoc(doc(db, "users", user.uid));
  ownerName = snap.exists() ? snap.data().name : user.email;
  loadItems();
});

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await addDoc(collection(db, "items"), {
      name: document.getElementById("itemName").value.trim(),
      category: document.getElementById("itemCategory").value,
      condition: document.getElementById("itemCondition").value,
      description: document.getElementById("itemDesc").value.trim(),
      available: true,
      ownerId: currentUser.uid,
      ownerName: ownerName,
      createdAt: serverTimestamp()
    });
    itemForm.reset();
    itemMessage.style.color = "#166534";
    itemMessage.textContent = "Item added! ✅";
    loadItems();
  } catch (error) {
    itemMessage.style.color = "#dc2626";
    itemMessage.textContent = error.message;
  }
});

async function loadItems() {
  itemList.textContent = "";
  const q = query(collection(db, "items"), where("ownerId", "==", currentUser.uid));
  const result = await getDocs(q);

  if (result.empty) {
    itemList.textContent = "You have not added any items yet.";
    return;
  }

  result.forEach((d) => {
    const item = d.data();

    const card = document.createElement("div");
    card.className = "item-card";

    const title = document.createElement("h3");
    title.textContent = item.name;

    const info = document.createElement("p");
    info.textContent = item.category + " | Condition: " + item.condition;

    const desc = document.createElement("p");
    desc.textContent = item.description;

    const badge = document.createElement("span");
    badge.className = "badge " + (item.available ? "yes" : "no");
    badge.textContent = item.available ? "Available" : "Not available";

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.textContent = item.available ? "Mark not available" : "Mark available";
    toggleBtn.addEventListener("click", async () => {
      await updateDoc(doc(db, "items", d.id), { available: !item.available });
      loadItems();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      if (confirm("Delete this item?")) {
        await deleteDoc(doc(db, "items", d.id));
        loadItems();
      }
    });

    actions.append(toggleBtn, deleteBtn);
    card.append(title, info, desc, badge, actions);
    itemList.append(card);
  });
}