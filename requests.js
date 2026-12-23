import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection, getDocs, query, where, doc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { CHECKS, findDifferences, addRecords, badgeClass } from "./records.js";

const incoming = document.getElementById("incoming");
const myRequests = document.getElementById("myRequests");

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  currentUser = user;
  loadAll();
});

async function loadAll() {
  await showList(
    query(collection(db, "requests"), where("ownerId", "==", currentUser.uid)),
    incoming,
    "owner"
  );
  await showList(
    query(collection(db, "requests"), where("borrowerId", "==", currentUser.uid)),
    myRequests,
    "borrower"
  );
}

function makeChecklist(title, conditions) {
  const form = document.createElement("div");
  form.className = "record";

  const h = document.createElement("p");
  h.className = "record-title";
  h.textContent = title;
  form.append(h);

  const boxes = {};
  CHECKS.forEach((item) => {
    const label = document.createElement("label");
    label.className = "check-row";
    const box = document.createElement("input");
    box.type = "checkbox";
    boxes[item.key] = box;
    label.append(box, " " + item.label);
    form.append(label);
  });

  const cond = document.createElement("select");
  conditions.forEach((text) => {
    const o = document.createElement("option");
    o.textContent = text;
    cond.append(o);
  });
  form.append(cond);

  const read = () => {
    const checks = {};
    CHECKS.forEach((item) => { checks[item.key] = boxes[item.key].checked; });
    return { checks, condition: cond.value };
  };
  return { form, read };
}

async function showList(q, container, role) {
  container.textContent = "";
  const result = await getDocs(q);

  if (result.empty) {
    container.textContent = "Nothing here yet.";
    return;
  }

  result.forEach((d) => {
    const r = d.data();

    const card = document.createElement("div");
    card.className = "item-card";

    const title = document.createElement("h3");
    title.textContent = r.itemName;

    const who = document.createElement("p");
    who.textContent = role === "owner"
      ? "Borrower: " + r.borrowerName
      : "Owner: " + r.ownerName;

    const date = document.createElement("p");
    date.textContent = "Needed on: " + r.neededDate;

    const badge = document.createElement("span");
    badge.className = "badge " + badgeClass(r.status);
    badge.textContent = r.status;

        const spot = document.createElement("p");
    spot.textContent = "Meeting spot: " + (r.meetingSpot || "Not specified");
    card.append(title, who, date, spot, badge);
    addRecords(card, r);

    // 1. Requested
    if (r.status === "Requested") {
      const actions = document.createElement("div");
      actions.className = "item-actions";

      if (role === "owner") {
        const approveBtn = document.createElement("button");
        approveBtn.textContent = "Approve ✅";
        approveBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), { status: "Approved" });
          await updateDoc(doc(db, "items", r.itemId), { available: false });
          loadAll();
        });

        const rejectBtn = document.createElement("button");
        rejectBtn.className = "danger";
        rejectBtn.textContent = "Reject ❌";
        rejectBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), { status: "Rejected" });
          loadAll();
        });
        actions.append(approveBtn, rejectBtn);
      } else {
        const cancelBtn = document.createElement("button");
        cancelBtn.className = "danger";
        cancelBtn.textContent = "Cancel request";
        cancelBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), { status: "Cancelled" });
          loadAll();
        });
        actions.append(cancelBtn);
      }
      card.append(actions);
    }

    // 2. Approved: owner fills the handover checklist
    if (r.status === "Approved") {
      if (role === "owner") {
        const c = makeChecklist("📋 Handover checklist", ["Good", "Minor wear"]);
        const saveBtn = document.createElement("button");
        saveBtn.className = "request-btn";
        saveBtn.textContent = "Save handover record";
        saveBtn.addEventListener("click", async () => {
          const v = c.read();
          await updateDoc(doc(db, "requests", d.id), {
            handoverCondition: v.condition,
            handoverChecks: v.checks,
            handoverDate: new Date().toISOString().slice(0, 10),
            status: "Handover pending"
          });
          loadAll();
        });
        c.form.append(saveBtn);
        card.append(c.form);
      } else {
        const wait = document.createElement("p");
        wait.textContent = "⏳ Approved. The owner will fill the handover checklist when you meet.";
        card.append(wait);
      }
    }

    // 3. Handover pending: borrower confirms
    if (r.status === "Handover pending") {
      if (role === "borrower") {
        const confirmBtn = document.createElement("button");
        confirmBtn.className = "request-btn";
        confirmBtn.textContent = "I agree. Confirm handover ✅";
        confirmBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), {
            status: "Borrowed",
            handoverConfirmedAt: serverTimestamp()
          });
          loadAll();
        });
        card.append(confirmBtn);
      } else {
        const wait = document.createElement("p");
        wait.textContent = "⏳ Waiting for the borrower to confirm.";
        card.append(wait);
      }
    }

    // 4. Borrowed: owner records the return
    if (r.status === "Borrowed") {
      if (role === "owner") {
        const c = makeChecklist("📋 Return checklist", ["Good", "Minor wear", "Damaged"]);
        const saveBtn = document.createElement("button");
        saveBtn.className = "request-btn";
        saveBtn.textContent = "Save return record";
        saveBtn.addEventListener("click", async () => {
          const v = c.read();
          const draft = {
            ...r,
            returnCondition: v.condition,
            returnChecks: v.checks
          };
          const worse = findDifferences(draft).length > 0 || v.condition === "Damaged";

          await updateDoc(doc(db, "requests", d.id), {
            returnCondition: v.condition,
            returnChecks: v.checks,
            returnDate: new Date().toISOString().slice(0, 10),
            status: "Return pending"
          });

          if (worse) {
            await updateDoc(doc(db, "items", r.itemId), {
              available: false,
              condition: v.condition
            });
          } else {
            await updateDoc(doc(db, "items", r.itemId), { available: true });
          }
          loadAll();
        });
        c.form.append(saveBtn);
        card.append(c.form);
      } else {
        const wait = document.createElement("p");
        wait.textContent = "📦 Return the item to the owner. They will record its condition.";
        card.append(wait);
      }
    }

    // 5. Return pending: borrower agrees or disagrees
    if (r.status === "Return pending") {
      if (role === "borrower") {
        const actions = document.createElement("div");
        actions.className = "item-actions";

        const agreeBtn = document.createElement("button");
        agreeBtn.textContent = "I agree ✅";
        agreeBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), {
            status: "Returned",
            returnConfirmedAt: serverTimestamp()
          });
          loadAll();
        });

        const disagreeBtn = document.createElement("button");
        disagreeBtn.className = "danger";
        disagreeBtn.textContent = "I disagree ⚠";
        disagreeBtn.addEventListener("click", async () => {
          await updateDoc(doc(db, "requests", d.id), {
            status: "Disputed",
            disputedAt: serverTimestamp()
          });
          loadAll();
        });

        actions.append(agreeBtn, disagreeBtn);
        card.append(actions);
      } else {
        const wait = document.createElement("p");
        wait.textContent = "⏳ Waiting for the borrower to agree or disagree.";
        card.append(wait);
      }
    }

    // 6. Disputed: owner closes with a note
    if (r.status === "Disputed") {
      if (role === "owner") {
        const note = document.createElement("textarea");
        note.placeholder = "Write how the dispute was settled";

        const closeBtn = document.createElement("button");
        closeBtn.className = "request-btn";
        closeBtn.textContent = "Close dispute";
        closeBtn.addEventListener("click", async () => {
          if (!note.value.trim()) {
            alert("Please write a short note first.");
            return;
          }
          await updateDoc(doc(db, "requests", d.id), {
            status: "Dispute closed",
            resolutionNote: note.value.trim()
          });
          loadAll();
        });
        card.append(note, closeBtn);
      } else {
        const wait = document.createElement("p");
        wait.textContent = "⚠ Disputed. The saved records above will be used to settle it.";
        card.append(wait);
      }
    }

    container.append(card);
  });
}