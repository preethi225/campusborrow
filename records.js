export const CHECKS = [
  { key: "works", label: "Works properly" },
  { key: "noDamage", label: "No cracks or damage" },
  { key: "allParts", label: "All parts included" }
];

const RANK = { "Good": 0, "Minor wear": 1, "Damaged": 2 };

export function findDifferences(r) {
  const diffs = [];
  if (!r.handoverChecks || !r.returnChecks) return diffs;

  CHECKS.forEach((item) => {
    if (r.handoverChecks[item.key] && !r.returnChecks[item.key]) {
      diffs.push(item.label + ": OK at handover, not OK at return");
    }
  });

  if (RANK[r.returnCondition] > RANK[r.handoverCondition]) {
    diffs.push("Condition changed from " + r.handoverCondition + " to " + r.returnCondition);
  }
  return diffs;
}

function recordBox(heading, condition, checks, date) {
  const box = document.createElement("div");
  box.className = "record";

  const h = document.createElement("p");
  h.className = "record-title";
  h.textContent = "📋 " + heading + " (" + date + ")";
  box.append(h);

  const c = document.createElement("p");
  c.textContent = "Condition: " + condition;
  box.append(c);

  CHECKS.forEach((item) => {
    const line = document.createElement("p");
    line.textContent = (checks[item.key] ? "✔ " : "✘ ") + item.label;
    box.append(line);
  });
  return box;
}

export function addRecords(card, r) {
  if (r.handoverChecks) {
    card.append(recordBox("Handover record", r.handoverCondition, r.handoverChecks, r.handoverDate));
  }

  if (r.returnChecks) {
    card.append(recordBox("Return record", r.returnCondition, r.returnChecks, r.returnDate));

    const diffs = findDifferences(r);
    const box = document.createElement("div");
    box.className = "record";

    const h = document.createElement("p");
    h.className = "record-title";
    h.textContent = "🔎 Comparison";
    box.append(h);

    if (diffs.length === 0) {
      const ok = document.createElement("p");
      ok.className = "diff-ok";
      ok.textContent = "✔ No differences between handover and return.";
      box.append(ok);
    } else {
      diffs.forEach((text) => {
        const line = document.createElement("p");
        line.className = "diff-bad";
        line.textContent = "⚠ " + text;
        box.append(line);
      });
    }
    card.append(box);
  }

  if (r.resolutionNote) {
    const note = document.createElement("div");
    note.className = "record";
    const h = document.createElement("p");
    h.className = "record-title";
    h.textContent = "📝 Dispute note";
    const t = document.createElement("p");
    t.textContent = r.resolutionNote;
    note.append(h, t);
    card.append(note);
  }
}

export function badgeClass(status) {
  if (["Approved", "Borrowed", "Returned"].includes(status)) return "yes";
  if (["Rejected", "Cancelled", "Disputed"].includes(status)) return "no";
  return "wait";
}