import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, getDocs, query, where,
  addDoc, doc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const browseList = document.getElementById("browseList");
const searchBox = document.getElementById("searchBox");
const categoryFilter = document.getElementById("categoryFilter");

let currentUser = null;
let myName = "";
let allItems = [];
let requestedIds = new Set();

const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  .toISOString().slice(0, 10);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  currentUser = user;
  const snap = await getDoc(doc(db, "users", user.uid));
  myName = snap.exists() ? snap.data().name : user.email;
  await loadItems();
  showItems();
});

async function loadItems() {
  const q = query(collection(db, "items"), where("available", "==", true));
  const result = await getDocs(q);
  allItems = [];
  result.forEach((d) => {
    const item = d.data();
    if (item.ownerId !== currentUser.uid) {
      allItems.push({ id: d.id, ...item });
    }
  });

  const mine = query(collection(db, "requests"), where("borrowerId", "==", currentUser.uid));
  const myRequests = await getDocs(mine);
  requestedIds = new Set();
  myRequests.forEach((d) => {
    const r = d.data();
    if (r.status === "Requested") requestedIds.add(r.itemId);
  });
}

function showItems() {
  const text = searchBox.value.trim().toLowerCase();
  const category = categoryFilter.value;

  const matches = allItems.filter((item) => {
    const nameMatch = item.name.toLowerCase().includes(text);
    const categoryMatch = category === "" || item.category === category;
    return nameMatch && categoryMatch;
  });

  browseList.textContent = "";

  if (matches.length === 0) {
    browseList.textContent = "No items found.";
    return;
  }

  matches.forEach((item) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const title = document.createElement("h3");
    title.textContent = item.name;

    const info = document.createElement("p");
    info.textContent = item.category + " | Condition: " + item.condition;

    const desc = document.createElement("p");
    desc.textContent = item.description;

    const owner = document.createElement("p");
    owner.textContent = "Owner: " + item.ownerName;

    const badge = document.createElement("span");
    badge.className = "badge yes";
    badge.textContent = "Available";

    card.append(title, info, desc, owner, badge);

    const msg = document.createElement("p");

    if (requestedIds.has(item.id)) {
      const done = document.createElement("p");
      done.textContent = "✅ You have requested this item.";
      card.append(done);
    } else {
      const dateLabel = document.createElement("p");
      dateLabel.textContent = "Date you need it:";

      const dateInput = document.createElement("input");
      dateInput.type = "date";
      dateInput.min = today;
            const spotInput = document.createElement("input");
      spotInput.type = "text";
      spotInput.placeholder = "Meeting spot (e.g. Library entrance)";

      const requestBtn = document.createElement("button");
      requestBtn.textContent = "Request 🤝";
      requestBtn.className = "request-btn";

      requestBtn.addEventListener("click", async () => {
                if (!dateInput.value || !spotInput.value.trim())  {
          msg.style.color = "#dc2626";
                   msg.textContent = "Please choose the date and a meeting spot.";
          return;
        }
        try {
          await addDoc(collection(db, "requests"), {
            itemId: item.id,
            itemName: item.name,
            ownerId: item.ownerId,
            ownerName: item.ownerName,
            borrowerId: currentUser.uid,
            borrowerName: myName,
            neededDate: dateInput.value,
                        meetingSpot: spotInput.value.trim(),
            status: "Requested",
            createdAt: serverTimestamp()
          });
          requestedIds.add(item.id);
          showItems();
        } catch (error) {
          msg.style.color = "#dc2626";
          msg.textContent = error.message;
        }
      });

            card.append(dateLabel, dateInput, spotInput, requestBtn);
    }

    card.append(msg);
    browseList.append(card);
  });
}

searchBox.addEventListener("input", showItems);
categoryFilter.addEventListener("change", showItems);