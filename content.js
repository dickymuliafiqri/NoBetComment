/**
 * NoBetComment - Content Script for YouTube Live Chat Judol Removal
 */

// Default Rules in case storage isn't initialized yet
const DEFAULT_RULES = [
  {
    id: "1",
    pattern:
      "\\b(slot|gacor|maxwin|pragmatic|depo|withdraw|scatter|olympus|mahjong|jackpot|freechip|rtp|zeus|togel|poker|casino|judol)\\b",
    flags: "i",
    name: "Kata Kunci Judol",
  },
  {
    id: "2",
    pattern:
      "(s[\\s\\._\\-]*l[\\s\\._\\-]*o[\\s\\._\\-]*t|g[\\s\\._\\-]*a[\\s\\._\\-]*c[\\s\\._\\-]*o[\\s\\._\\-]*r|m[\\s\\._\\-]*a[\\s\\._\\-]*x[\\s\\._\\-]*w[\\s\\._\\-]*i[\\s\\._\\-]*n)",
    flags: "i",
    name: "Anti Obfuscation (s.l.o.t)",
  },
  { id: "3", pattern: "(wa\\.me|t\\.me|bit\\.ly|tinyurl|v\\.gd|cutt\\.ly)", flags: "i", name: "Spam Link Telegram/WA" },
  {
    id: "4",
    pattern: "([a-z0-9\\-]+\\.(site|vip|xyz|online|club|top|win|live|bet|cc))",
    flags: "i",
    name: "Domain Website Judol",
  },
  {
    id: "5",
    pattern: "(d[e3]p[o0]|w[d]|m[a4]xw[i1]n|g[a4]c[o0]r|z[e3]u[s5]|s[c4] [a4]tt[e3]r)",
    flags: "i",
    name: "Variasi Angka / Leetspeak",
  },
  { id: "6", pattern: "\\b[A-Za-z0-9]{3,}-[a-z0-9]{3,4}\\b", flags: "i", name: "Pola Bot Username (mis. Dejah-l6x)" },
  { id: "7", pattern: "[^\x00-\x7F]+", flags: "gi", name: "Teks Simbol" },
];

let state = {
  enabled: true,
  action: "hide", // 'hide' | 'replace' | 'blur' | 'highlight'
  replacementText: "[Komentar Judol Dihapus]",
  checkAuthorName: true,
  compiledRegexes: [],
  totalScanned: 0,
  totalBlocked: 0,
};

// Increment stats throttle buffer
let pendingStatsIncrement = 0;
let pendingScannedIncrement = 0;
let statsSaveTimeout = null;

function flushStats() {
  if (pendingStatsIncrement === 0 && pendingScannedIncrement === 0) return;
  const blockedToAdd = pendingStatsIncrement;
  const scannedToAdd = pendingScannedIncrement;
  pendingStatsIncrement = 0;
  pendingScannedIncrement = 0;

  chrome.storage.local.get(["totalScanned", "totalBlocked"], (result) => {
    const newScanned = (result.totalScanned || 0) + scannedToAdd;
    const newBlocked = (result.totalBlocked || 0) + blockedToAdd;
    chrome.storage.local.set({
      totalScanned: newScanned,
      totalBlocked: newBlocked,
    });
  });
}

function queueStatsUpdate(isBlocked) {
  pendingScannedIncrement++;
  if (isBlocked) pendingStatsIncrement++;

  if (!statsSaveTimeout) {
    statsSaveTimeout = setTimeout(() => {
      statsSaveTimeout = null;
      flushStats();
    }, 2000);
  }
}

// Compile Regex array safely
function updateCompiledRegexes(rules) {
  state.compiledRegexes = [];
  if (!Array.isArray(rules)) return;

  rules.forEach((rule) => {
    if (!rule.enabled && rule.enabled !== undefined) return;
    try {
      const re = new RegExp(rule.pattern, rule.flags || "i");
      state.compiledRegexes.push({
        name: rule.name || "Regex Rule",
        regex: re,
      });
    } catch (err) {
      console.warn("[NoBetComment] Regex tidak valid:", rule.pattern, err);
    }
  });
}

// Load configurations from chrome.storage
function loadSettings() {
  chrome.storage.local.get(["enabled", "action", "replacementText", "checkAuthorName", "regexRules"], (items) => {
    state.enabled = items.enabled !== undefined ? items.enabled : true;
    state.action = items.action || "hide";
    state.replacementText = items.replacementText || "[Komentar Judol Dihapus]";
    state.checkAuthorName = items.checkAuthorName !== undefined ? items.checkAuthorName : true;

    const rules = items.regexRules || DEFAULT_RULES;
    updateCompiledRegexes(rules);

    // Initial scan on load
    scanExistingComments();
  });
}

// Listen for dynamic setting updates from Popup UI
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace !== "local") return;

  let needsRescan = false;

  if (changes.enabled !== undefined) {
    state.enabled = changes.enabled.newValue;
    needsRescan = true;
  }
  if (changes.action !== undefined) {
    state.action = changes.action.newValue;
    needsRescan = true;
  }
  if (changes.replacementText !== undefined) {
    state.replacementText = changes.replacementText.newValue;
  }
  if (changes.checkAuthorName !== undefined) {
    state.checkAuthorName = changes.checkAuthorName.newValue;
    needsRescan = true;
  }
  if (changes.regexRules !== undefined) {
    updateCompiledRegexes(changes.regexRules.newValue);
    needsRescan = true;
  }

  if (needsRescan) {
    scanExistingComments();
  }
});

/**
 * Check if text or author matches any judol regex pattern
 */
function testForJudol(messageText, authorText) {
  if (!state.compiledRegexes.length) return null;

  for (const { name, regex } of state.compiledRegexes) {
    if (messageText && regex.test(messageText)) {
      return { matchedBy: name, matchedField: "message" };
    }
    if (state.checkAuthorName && authorText && regex.test(authorText)) {
      return { matchedBy: name, matchedField: "author" };
    }
  }
  return null;
}

/**
 * Apply action to comment element
 */
function applyActionToElement(el, matchInfo) {
  if (!state.enabled) {
    // Restore element if feature is turned off
    el.style.display = "";
    el.classList.remove("nocomment-blurred", "nocomment-highlighted", "nocomment-replaced");
    const msgEl = el.querySelector("#message");
    if (msgEl && msgEl.dataset.originalText) {
      msgEl.innerText = msgEl.dataset.originalText;
      delete msgEl.dataset.originalText;
    }
    delete el.dataset.nocommentProcessed;
    return;
  }

  const alreadyProcessed = el.dataset.nocommentProcessed === "true";
  el.dataset.nocommentProcessed = "true";

  if (!alreadyProcessed) {
    queueStatsUpdate(true);
  }

  // Remove previous action classes
  el.classList.remove("nocomment-blurred", "nocomment-highlighted", "nocomment-replaced");

  if (state.action === "hide") {
    el.style.display = "none";
  } else if (state.action === "replace") {
    el.style.display = "";
    const msgEl = el.querySelector("#message");
    if (msgEl) {
      if (!msgEl.dataset.originalText) {
        msgEl.dataset.originalText = msgEl.innerText;
      }
      msgEl.innerText = state.replacementText;
    }
    el.classList.add("nocomment-replaced");
  } else if (state.action === "blur") {
    el.style.display = "";
    el.classList.add("nocomment-blurred");
  } else if (state.action === "highlight") {
    el.style.display = "";
    el.classList.add("nocomment-highlighted");
  }

  el.title = `[NoBetComment] Dideteksi sebagai Judol (${matchInfo.matchedBy})`;
}

/**
 * Process a single live chat message element
 */
function processCommentElement(el) {
  if (!el || !(el instanceof HTMLElement)) return;

  // Ensure it's a YouTube live chat text message or superchat
  if (
    !el.matches(
      "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, ytd-comment-thread-renderer",
    )
  ) {
    return;
  }

  const messageEl = el.querySelector("#message, #content-text");
  const authorEl = el.querySelector("#author-name, #author-text");

  const messageText = messageEl ? messageEl.innerText || messageEl.textContent : "";
  const authorText = authorEl ? authorEl.innerText || authorEl.textContent : "";

  if (!messageText && !authorText) return;

  const matchInfo = testForJudol(messageText, authorText);

  if (matchInfo) {
    applyActionToElement(el, matchInfo);
  } else {
    // Increment scanned counter for clean comments
    if (el.dataset.nocommentScanned !== "true") {
      el.dataset.nocommentScanned = "true";
      queueStatsUpdate(false);
    }
    // If state disabled or no match, clear any previous modification if needed
    if (!state.enabled && el.dataset.nocommentProcessed === "true") {
      applyActionToElement(el, null);
    }
  }
}

/**
 * Scan all existing live chat items on screen
 */
function scanExistingComments() {
  const selectors = [
    "yt-live-chat-text-message-renderer",
    "yt-live-chat-paid-message-renderer",
    "yt-live-chat-membership-item-renderer",
    "ytd-comment-thread-renderer",
  ].join(", ");

  const elements = document.querySelectorAll(selectors);
  elements.forEach((el) => processCommentElement(el));
}

/**
 * Set up MutationObserver to watch incoming live chat messages
 */
function initObserver() {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            processCommentElement(node);

            // Also check child elements if node is a container
            if (node.querySelectorAll) {
              const childComments = node.querySelectorAll(
                "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, ytd-comment-thread-renderer",
              );
              childComments.forEach((child) => processCommentElement(child));
            }
          }
        });
      }
    }
  });

  observer.observe(document.documentElement || document.body, {
    childList: true,
    subtree: true,
  });
}

// Inject custom CSS styles for blur & highlight effects
function injectStyles() {
  const style = document.createElement("style");
  style.id = "nocomment-styles";
  style.textContent = `
    .nocomment-blurred {
      filter: blur(4px) opacity(0.5);
      transition: filter 0.2s ease;
      cursor: pointer;
    }
    .nocomment-blurred:hover {
      filter: none;
      opacity: 1;
    }
    .nocomment-highlighted {
      border: 1px dashed #ff4757 !important;
      background: rgba(255, 71, 87, 0.12) !important;
      border-radius: 4px;
    }
    .nocomment-replaced #message {
      color: #ff4d4d !important;
      font-style: italic !important;
      opacity: 0.8;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

// Initialize Script
injectStyles();
loadSettings();
initObserver();
console.log("[NoBetComment] YouTube Live Chat Judol Filter loaded successfully.");
