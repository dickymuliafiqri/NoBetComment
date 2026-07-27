/**
 * NoBetComment - Extension Popup Script
 */

const DEFAULT_RULES = [
  {
    id: "1",
    pattern:
      "\\b(slot|gacor|maxwin|pragmatic|depo|withdraw|scatter|olympus|mahjong|jackpot|freechip|rtp|zeus|togel|poker|casino|judol)\\b",
    flags: "i",
    name: "Kata Kunci Judol",
    enabled: true,
  },
  {
    id: "2",
    pattern:
      "(s[\\s\\._\\-]*l[\\s\\._\\-]*o[\\s\\._\\-]*t|g[\\s\\._\\-]*a[\\s\\._\\-]*c[\\s\\._\\-]*o[\\s\\._\\-]*r|m[\\s\\._\\-]*a[\\s\\._\\-]*x[\\s\\._\\-]*w[\\s\\._\\-]*i[\\s\\._\\-]*n)",
    flags: "i",
    name: "Anti Obfuscation (s.l.o.t)",
    enabled: true,
  },
  { id: "3", pattern: "(wa\\.me|t\\.me|bit\\.ly|tinyurl|v\\.gd|cutt\\.ly)", flags: "i", name: "Spam Link Telegram/WA", enabled: true },
  {
    id: "4",
    pattern: "([a-z0-9\\-]+\\.(site|vip|xyz|online|club|top|win|live|bet|cc))",
    flags: "i",
    name: "Domain Website Judol",
    enabled: true,
  },
  {
    id: "5",
    pattern: "(d[e3]p[o0]|w[d]|m[a4]xw[i1]n|g[a4]c[o0]r|z[e3]u[s5]|s[c4] [a4]tt[e3]r)",
    flags: "i",
    name: "Variasi Angka / Leetspeak",
    enabled: true,
  },
  {
    id: "6",
    pattern: "\\b[A-Za-z0-9]{3,}-[a-z0-9]{3,4}\\b",
    flags: "i",
    name: "Pola Bot Username (mis. Dejah-l6x)",
    enabled: true,
  },
  { id: "7", pattern: "[^\x00-\x7F]+", flags: "gi", name: "Teks Simbol", enabled: true },
];

let appState = {
  enabled: true,
  action: "hide",
  replacementText: "[Komentar Judol Dihapus]",
  checkAuthorName: true,
  totalScanned: 0,
  totalBlocked: 0,
  regexRules: [],
};

// DOM Elements
const masterToggle = document.getElementById("masterToggle");
const statusBadge = document.getElementById("statusBadge");
const blockedCount = document.getElementById("blockedCount");
const scannedCount = document.getElementById("scannedCount");
const actionSelect = document.getElementById("actionSelect");
const replacementGroup = document.getElementById("replacementGroup");
const replacementInput = document.getElementById("replacementInput");
const checkAuthorName = document.getElementById("checkAuthorName");
const resetStatsBtn = document.getElementById("resetStatsBtn");

const rulesList = document.getElementById("rulesList");
const ruleCountBadge = document.getElementById("ruleCountBadge");
const newRuleName = document.getElementById("newRuleName");
const newRulePattern = document.getElementById("newRulePattern");
const newRuleFlags = document.getElementById("newRuleFlags");
const addRuleBtn = document.getElementById("addRuleBtn");
const resetDefaultBtn = document.getElementById("resetDefaultBtn");

const testMessageInput = document.getElementById("testMessageInput");
const testAuthorInput = document.getElementById("testAuthorInput");
const testResultBox = document.getElementById("testResultBox");
const testResultDetail = document.getElementById("testResultDetail");
const toast = document.getElementById("toast");

// Initialize Popup
document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  loadState();
  setupEventListeners();
});

// Setup Tab Navigation
function setupTabs() {
  const tabs = document.querySelectorAll(".tab-btn");
  const panes = document.querySelectorAll(".tab-pane");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      panes.forEach((p) => p.classList.remove("active"));

      tab.classList.add("active");
      const target = document.getElementById(`tab-${tab.dataset.tab}`);
      if (target) target.classList.add("active");
    });
  });
}

// Load State from storage
function loadState() {
  chrome.storage.local.get(
    ["enabled", "action", "replacementText", "checkAuthorName", "totalScanned", "totalBlocked", "regexRules"],
    (items) => {
      appState.enabled = items.enabled !== undefined ? items.enabled : true;
      appState.action = items.action || "hide";
      appState.replacementText = items.replacementText || "[Komentar Judol Dihapus]";
      appState.checkAuthorName = items.checkAuthorName !== undefined ? items.checkAuthorName : true;
      appState.totalScanned = items.totalScanned || 0;
      appState.totalBlocked = items.totalBlocked || 0;
      appState.regexRules = items.regexRules || DEFAULT_RULES;

      renderUI();
    },
  );
}

// Render UI Components
function renderUI() {
  // Master Toggle
  masterToggle.checked = appState.enabled;
  updateStatusBadge(appState.enabled);

  // Stats
  blockedCount.textContent = appState.totalBlocked.toLocaleString();
  scannedCount.textContent = appState.totalScanned.toLocaleString();

  // Action Select
  actionSelect.value = appState.action;
  replacementGroup.style.display = appState.action === "replace" ? "block" : "none";
  replacementInput.value = appState.replacementText;

  // Options
  checkAuthorName.checked = appState.checkAuthorName;

  // Rules
  renderRulesList();

  // Run Tester if inputs exist
  runRegexTest();
}

function updateStatusBadge(enabled) {
  if (enabled) {
    statusBadge.textContent = "Aktif";
    statusBadge.className = "status-badge active";
  } else {
    statusBadge.textContent = "Nonaktif";
    statusBadge.className = "status-badge inactive";
  }
}

// Render Rules List safely using DOM nodes
function renderRulesList() {
  while (rulesList.firstChild) {
    rulesList.removeChild(rulesList.firstChild);
  }
  ruleCountBadge.textContent = appState.regexRules.length;

  if (appState.regexRules.length === 0) {
    const emptyNotice = document.createElement("div");
    emptyNotice.style.textAlign = "center";
    emptyNotice.style.color = "var(--text-muted)";
    emptyNotice.style.padding = "16px";
    emptyNotice.textContent = "Tidak ada aturan regex aktif.";
    rulesList.appendChild(emptyNotice);
    return;
  }

  appState.regexRules.forEach((rule, index) => {
    const item = document.createElement("div");
    item.className = "rule-item";

    const isEnabled = rule.enabled !== false;

    // Rule Info Container
    const ruleInfo = document.createElement("div");
    ruleInfo.className = "rule-info";

    const ruleTitle = document.createElement("div");
    ruleTitle.className = "rule-title";
    const titleSpan = document.createElement("span");
    titleSpan.textContent = rule.name || "Aturan Tanpa Nama";
    ruleTitle.appendChild(titleSpan);

    const rulePattern = document.createElement("div");
    rulePattern.className = "rule-pattern";
    rulePattern.textContent = `/${rule.pattern}/${rule.flags || "i"}`;

    ruleInfo.appendChild(ruleTitle);
    ruleInfo.appendChild(rulePattern);

    // Rule Actions Container
    const ruleActions = document.createElement("div");
    ruleActions.className = "rule-actions";

    const label = document.createElement("label");
    label.className = "switch";
    label.style.width = "32px";
    label.style.height = "18px";

    const toggleInput = document.createElement("input");
    toggleInput.type = "checkbox";
    toggleInput.className = "rule-toggle";
    toggleInput.dataset.index = index;
    toggleInput.checked = isEnabled;
    toggleInput.addEventListener("change", (e) => {
      const idx = parseInt(e.target.dataset.index);
      appState.regexRules[idx].enabled = e.target.checked;
      saveState("Aturan diperbarui");
    });

    const slider = document.createElement("span");
    slider.className = "slider";
    slider.style.borderRadius = "18px";

    label.appendChild(toggleInput);
    label.appendChild(slider);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn btn-danger btn-small delete-rule-btn";
    deleteBtn.dataset.index = index;
    deleteBtn.title = "Hapus Aturan";
    deleteBtn.textContent = "✕";
    deleteBtn.addEventListener("click", (e) => {
      const idx = parseInt(e.target.dataset.index);
      appState.regexRules.splice(idx, 1);
      saveState("Aturan dihapus");
    });

    ruleActions.appendChild(label);
    ruleActions.appendChild(deleteBtn);

    item.appendChild(ruleInfo);
    item.appendChild(ruleActions);

    rulesList.appendChild(item);
  });
}

// Setup Event Listeners
function setupEventListeners() {
  // Master Toggle
  masterToggle.addEventListener("change", (e) => {
    appState.enabled = e.target.checked;
    updateStatusBadge(appState.enabled);
    saveState(appState.enabled ? "Filter diaktifkan" : "Filter dinonaktifkan");
  });

  // Action Select
  actionSelect.addEventListener("change", (e) => {
    appState.action = e.target.value;
    replacementGroup.style.display = appState.action === "replace" ? "block" : "none";
    saveState("Metode eliminasi disimpan");
  });

  // Replacement Input
  replacementInput.addEventListener("change", () => {
    appState.replacementText = replacementInput.value.trim() || "[Komentar Judol Dihapus]";
    saveState("Teks pengganti disimpan");
  });

  // Check Author Name
  checkAuthorName.addEventListener("change", (e) => {
    appState.checkAuthorName = e.target.checked;
    saveState("Pengaturan periksa nama pengguna disimpan");
  });

  // Reset Stats
  resetStatsBtn.addEventListener("click", () => {
    appState.totalScanned = 0;
    appState.totalBlocked = 0;
    chrome.storage.local.set({ totalScanned: 0, totalBlocked: 0 }, () => {
      blockedCount.textContent = "0";
      scannedCount.textContent = "0";
      showToast("Statistik telah di-reset!");
    });
  });

  // Add Rule
  addRuleBtn.addEventListener("click", () => {
    const name = newRuleName.value.trim();
    const pattern = newRulePattern.value.trim();
    const flags = newRuleFlags.value.trim() || "i";

    if (!pattern) {
      showToast("Pola regex tidak boleh kosong!");
      return;
    }

    try {
      new RegExp(pattern, flags);
    } catch (err) {
      showToast("Format Regex tidak valid!");
      return;
    }

    const newRule = {
      id: Date.now().toString(),
      name: name || "Filter Kustom",
      pattern: pattern,
      flags: flags,
      enabled: true,
    };

    appState.regexRules.push(newRule);
    newRuleName.value = "";
    newRulePattern.value = "";
    newRuleFlags.value = "i";

    saveState("Aturan baru ditambahkan");
  });

  // Reset Rules to Default
  resetDefaultBtn.addEventListener("click", () => {
    if (confirm("Kembalikan semua aturan ke set default bawaan?")) {
      appState.regexRules = JSON.parse(JSON.stringify(DEFAULT_RULES));
      saveState("Filter dikembalikan ke default");
    }
  });

  // Live Regex Tester
  testMessageInput.addEventListener("input", runRegexTest);
  testAuthorInput.addEventListener("input", runRegexTest);

  // Listen to background/content updates to sync stats live
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === "local") {
      if (changes.totalBlocked !== undefined) {
        blockedCount.textContent = changes.totalBlocked.newValue.toLocaleString();
      }
      if (changes.totalScanned !== undefined) {
        scannedCount.textContent = changes.totalScanned.newValue.toLocaleString();
      }
    }
  });
}

// Live Regex Tester Logic safely using DOM nodes
function runRegexTest() {
  const msgText = testMessageInput.value;
  const authorText = testAuthorInput.value;

  if (!msgText && !authorText) {
    testResultBox.className = "test-result-box neutral";
    testResultBox.querySelector(".result-status").textContent = "Masukkan teks di atas untuk mulai menguji...";
    while (testResultDetail.firstChild) {
      testResultDetail.removeChild(testResultDetail.firstChild);
    }
    return;
  }

  let matchedRule = null;

  for (const rule of appState.regexRules) {
    if (rule.enabled === false) continue;
    try {
      const re = new RegExp(rule.pattern, rule.flags || "i");
      if (msgText && re.test(msgText)) {
        matchedRule = { rule, field: "Teks Komentar" };
        break;
      }
      if (appState.checkAuthorName && authorText && re.test(authorText)) {
        matchedRule = { rule, field: "Nama Pengguna" };
        break;
      }
    } catch (e) {}
  }

  while (testResultDetail.firstChild) {
    testResultDetail.removeChild(testResultDetail.firstChild);
  }

  if (matchedRule) {
    testResultBox.className = "test-result-box match";
    testResultBox.querySelector(".result-status").textContent = "🚨 Terdeteksi Sebagai Komentar Judol!";

    testResultDetail.appendChild(document.createTextNode("Mencocokkan aturan "));

    const strongEl = document.createElement("strong");
    strongEl.textContent = `"${matchedRule.rule.name || "Aturan Kustom"}"`;
    testResultDetail.appendChild(strongEl);

    testResultDetail.appendChild(document.createTextNode(` pada ${matchedRule.field} dengan pola `));

    const codeEl = document.createElement("code");
    codeEl.textContent = `/${matchedRule.rule.pattern}/${matchedRule.rule.flags || "i"}`;
    testResultDetail.appendChild(codeEl);
  } else {
    testResultBox.className = "test-result-box clean";
    testResultBox.querySelector(".result-status").textContent = "✅ Komentar Bersih";
    testResultDetail.textContent = "Tidak cocok dengan aturan filter regex manapun yang aktif saat ini.";
  }
}

// Save State to Storage
function saveState(toastMessage = "Disimpan!") {
  chrome.storage.local.set(
    {
      enabled: appState.enabled,
      action: appState.action,
      replacementText: appState.replacementText,
      checkAuthorName: appState.checkAuthorName,
      regexRules: appState.regexRules,
    },
    () => {
      renderUI();
      showToast(toastMessage);
    },
  );
}

// Show Toast
let toastTimeout = null;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}
