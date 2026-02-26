"use strict";

/**
 * SIMPLE LOCALSTORAGE APP
 * - Everyone sees everything
 * - Only the owner can toggle their own checkboxes
 * - "Access code" gate is UI-only (not real security)
 */

// Change this access code to whatever you want:
const ACCESS_CODE = "MCNA2026";

// localStorage key
const STORE_KEY = "resolutions_v1";

// Initial data (your lists)
const DEFAULT_DATA = {
  mars: [
    { id: "m1", text: "Utiliser moins le téléphone", done: false },
    { id: "m2", text: "Trouver un loisir créatif (le soir ou le week-end)", done: false },
    { id: "m3", text: "Créer une œuvre créative", done: false },
    { id: "m4", text: "Courir une fois par semaine", done: false },
    { id: "m5", text: "Participer à 5 compétitions sportives", done: false },
    { id: "m6", text: "Obtenir un financement pour le QG ou trouver un projet professionnel autre que le freelancing", done: false },
    { id: "m7", text: "Trouver un cocon familial pour les prochaines années", done: false },
    { id: "m8", text: "Organiser 3 week-ends en amoureux", done: false },
    { id: "m9", text: "Retrouver un corps plus athlétique", done: false },
    { id: "m10", text: "Marcher plus qu’en 2025 (moyenne > 7 500 pas/jour)", done: false },
  ],
  claire: [
    { id: "c1", text: "Faire 15 minutes de sport 3 fois par semaine", done: false },
    { id: "c2", text: "Lire 20 minutes 3 fois par semaine quand tous les enfants sont couchés avant 21h30, sans devoir rester dans le lit avec la petite", done: false },
    { id: "c3", text: "M’améliorer en sécurité Cloud et aider l’équipe France à atteindre un bon niveau d’expertise", done: false },
    { id: "c4", text: "M’impliquer dans la gestion des projets de travaux de la maison", done: false },
    { id: "c5", text: "Réserver des activités originales avec Nao (escalade, cinéma, théâtre, cirque, baby gym…)", done: false },
    { id: "c6", text: "Créer un album photo des enfants", done: false },
    { id: "c7", text: "Organiser des vacances en famille tous ensemble", done: false },
  ],
};

// ---------- Gate words animation ----------
const GATE_WORDS = [
  "dépassement de soi",
  "amour à 2",
  "amour de famille",
  "défis professionnels",
  "équilibre",
  "esprit sain dans un corps sain",
];

let gateWordTimer = null;

function startGateWords() {
  const el = document.getElementById("gateWord");
  if (!el) return;

  let i = 0;

  const showNext = () => {
    el.classList.remove("hide");
    el.textContent = GATE_WORDS[i];
    // force reflow to restart transitions reliably
    void el.offsetWidth;
    el.classList.add("show");

    // hold visible, then hide
    setTimeout(() => {
      el.classList.remove("show");
      el.classList.add("hide");
    }, 2200);

    i = (i + 1) % GATE_WORDS.length;
  };

  // start immediately
  showNext();

  // loop
  gateWordTimer = setInterval(showNext, 3000);
}

function stopGateWords() {
  if (gateWordTimer) {
    clearInterval(gateWordTimer);
    gateWordTimer = null;
  }
}

// ---------- Storage helpers ----------
function loadData() {
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) return structuredClone(DEFAULT_DATA);
  try {
    const parsed = JSON.parse(raw);
    // basic validation
    if (!parsed.mars || !parsed.claire) throw new Error("Invalid store");
    return parsed;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

// ---------- UI state ----------
const state = {
  signedUser: "mars", // "mars" or "claire" (who is currently "signed in" for editing)
  unlocked: false,
  data: loadData(),
};

// ---------- DOM ----------
const gateEl = document.getElementById("gate");
const appEl = document.getElementById("app");

const accessCodeEl = document.getElementById("accessCode");
const enterBtn = document.getElementById("enterBtn");
const gateError = document.getElementById("gateError");

const resetBtn = document.getElementById("resetBtn");

const marsList = document.getElementById("marsList");
const claireList = document.getElementById("claireList");

const marsBar = document.getElementById("marsBar");
const claireBar = document.getElementById("claireBar");
const marsPct = document.getElementById("marsPct");
const clairePct = document.getElementById("clairePct");
const marsDone = document.getElementById("marsDone");
const claireDone = document.getElementById("claireDone");
const marsTotal = document.getElementById("marsTotal");
const claireTotal = document.getElementById("claireTotal");

// ---------- Gate ----------
function unlockIfValid() {
  const entered = (accessCodeEl.value || "").trim();
  if (entered === ACCESS_CODE) {
    state.unlocked = true;
    gateError.classList.add("hidden");
    gateEl.classList.add("hidden");
    appEl.classList.remove("hidden");
	document.body.classList.add("unlocked");
	stopGateWords();
    renderAll();
  } else {
    gateError.classList.remove("hidden");
  }
}

enterBtn.addEventListener("click", unlockIfValid);
accessCodeEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") unlockIfValid();
});

// ---------- Reset ----------
if (resetBtn) {
  resetBtn.addEventListener("click", () => {
    const ok = confirm("Réinitialiser toutes les cases ? (Action irréversible)");
    if (!ok) return;
    state.data = structuredClone(DEFAULT_DATA);
    saveData(state.data);
    renderAll();
  });
}

// ---------- Rendering ----------
function computeProgress(items) {
  const total = items.length;
  const done = items.filter(i => i.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, pct };
}

function renderProgress() {
  const m = computeProgress(state.data.mars);
  const c = computeProgress(state.data.claire);

  marsBar.style.width = `${m.pct}%`;
  claireBar.style.width = `${c.pct}%`;

  marsPct.textContent = `${m.pct}%`;
  clairePct.textContent = `${c.pct}%`;

  marsDone.textContent = String(m.done);
  claireDone.textContent = String(c.done);
  marsTotal.textContent = String(m.total);
  claireTotal.textContent = String(c.total);
}

function makeItemRow(ownerKey, item) {
  const canEdit = true;

  const row = document.createElement("div");
  row.className = "item";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = !!item.done;
  cb.disabled = !canEdit;

  cb.addEventListener("change", () => {
    // Update state
    const list = state.data[ownerKey];
    const idx = list.findIndex(x => x.id === item.id);
    if (idx >= 0) {
      list[idx].done = cb.checked;
      saveData(state.data);
      renderProgress(); // only need progress refresh
    }
  });
  
  const text = document.createElement("div");
  text.className = "text";
  text.textContent = item.text;

  row.appendChild(cb);
  row.appendChild(text);

  return row;
}

function renderLists() {
  marsList.innerHTML = "";
  claireList.innerHTML = "";

  for (const item of state.data.mars) {
    marsList.appendChild(makeItemRow("mars", item));
  }
  for (const item of state.data.claire) {
    claireList.appendChild(makeItemRow("claire", item));
  }
}

function renderAll() {
  renderProgress();
  renderLists();
}

window.addEventListener("DOMContentLoaded", () => {
  startGateWords();
});