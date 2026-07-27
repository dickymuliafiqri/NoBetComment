# NoBetComment 🛡️

**NoBetComment** is a powerful, lightweight Web Extension (Manifest V3) designed to detect and automatically eliminate online gambling (judol) and spam comments in **YouTube Live Streams** in real-time. Fully compatible with **Google Chrome, Mozilla Firefox, Microsoft Edge, Brave, and Opera** from a single codebase.

Built specifically for streamers, YouTubers, content creators, and live stream viewers who want a clean, spam-free live chat experience without intrusive bot advertisements.

---

## ✨ Features

- **⚡ Real-time Live Chat Pemindaian (MutationObserver)**: Detects and filters incoming live chat messages instantly as they appear on screen.
- **⚙️ Dynamic Regex Filter Manager**: Easily add, toggle, edit, or remove custom Regex rules directly from the extension popup panel.
- **🧪 Live Regex Tester Sandbox**: Test any sample comment text or username in real-time inside the popup to verify if your regex rules match before applying them live.
- **🛡️ Bot Username Detection**: Automatically checks commenter display names and handles (e.g. `Dejah-l6x`, `Kadin-x3z`) to block automated bot accounts.
- **🎭 Multiple Elimination Actions**:
  - **Hide Completely (Recommended)**: Removes the comment DOM element entirely (`display: none`).
  - **Replace Text**: Replaces spam text with a customizable placeholder (e.g. `[Komentar Judol Dihapus]`).
  - **Blur Effect**: Blurs the comment content, revealing text only when hovered.
  - **Highlight**: Highlights suspicious comments with a dashed red border for moderator review.
- **📊 Real-time Dashboard & Statistics**: Track total scanned comments and total blocked spam comments live.
- **🔒 100% Private & Client-side**: Operates completely within your browser using `chrome.storage.local`. No external servers or API keys required.

---

## 🛠️ Built-in Default Regex Rules

NoBetComment comes pre-configured with robust regex patterns tailored for Indonesian online gambling spam:

| Rule Name | Regex Pattern | Target Description |
| :--- | :--- | :--- |
| **Kata Kunci Judol** | `\b(slot\|gacor\|maxwin\|pragmatic\|depo\|withdraw\|scatter\|olympus\|mahjong\|jackpot\|freechip\|rtp\|zeus\|togel\|poker\|casino\|judol)\b` | Core gambling keywords |
| **Anti Obfuscation** | `(s[\s\._\-]*l[\s\._\-]*o[\s\._\-]*t\|g[\s\._\-]*a[\s\._\-]*c[\s\._\-]*o[\s\._\-]*r\|m[\s\._\-]*a[\s\._\-]*x[\s\._\-]*w[\s\._\-]*i[\s\._\-]*n)` | Spaced/dotted keywords (e.g., `s.l.o.t`) |
| **Spam Links** | `(wa\.me\|t\.me\|bit\.ly\|tinyurl\|v\.gd\|cutt\.ly)` | WhatsApp, Telegram & URL shorteners |
| **Judol Domains** | `([a-z0-9\-]+\.(site\|vip\|xyz\|online\|club\|top\|win\|live\|bet\|cc))` | Known gambling TLD domains |
| **Leetspeak** | `(d[e3]p[o0]\|w[d]\|m[a4]xw[i1]n\|g[a4]c[o0]r\|z[e3]u[s5]\|s[c4] [a4]tt[e3]r)` | Number-for-letter substitutions |
| **Bot Username Pattern** | `\b[A-Za-z0-9]{3,}-[a-z0-9]{3,4}\b` | Bot net handle patterns (e.g., `Dejah-l6x`) |
| **Symbol Spam** | `[^\x00-\x7F]+` | Non-ASCII symbol flooding |

---

## 🚀 Installation Guide

### Google Chrome / Brave / Edge / Opera:
1. **Clone or Download** this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `NoBetComment` directory.

### Mozilla Firefox:
1. **Clone or Download** this repository.
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...**
4. Select the `manifest.json` file inside the `NoBetComment` directory.

---

## 📖 How to Use

1. Click on the **NoBetComment** extension icon to open the configuration panel.
2. **Dashboard Tab**: Toggle the filter ON/OFF, view live block statistics, and select your preferred elimination method (Hide, Replace, Blur, or Highlight).
3. **Filter Regex Tab**: Add your own custom Regex patterns or toggle existing rules on/off. Click **Reset Default** anytime to restore default patterns.
4. **Uji Regex (Tester) Tab**: Paste sample comments or usernames to test your active regex rules live.
5. Open any **YouTube Live Stream** or YouTube video live chat. NoBetComment will automatically monitor and eliminate gambling comments in real time!

---

## 💻 Tech Stack

- **Extension Specification**: Chrome Extension Manifest V3
- **Frontend Panel**: HTML5, Vanilla CSS3 (Custom Dark Mode UI Design System)
- **DOM Engine**: JavaScript (ES6+), `MutationObserver` API
- **Storage**: `chrome.storage.local`

---

## 📄 License

This project is licensed under the [MIT License](LICENSE). Feel free to use, modify, and contribute!
