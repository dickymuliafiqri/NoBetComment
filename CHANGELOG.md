# [1.0.0] - 2026-07-28

## Initial Release!

Welcome to the first official release of **NoBetComment**! This extension provides a clean, spam-free YouTube Live Chat experience by automatically filtering out online gambling (judol) and spam bot comments.

## Features

- **Real-time Scanning:** Utilizes MutationObserver to instantly detect and filter live chat messages on YouTube.
- **Dynamic Regex Filter Manager:** Easily add, edit, toggle, or remove custom Regex rules directly from the extension popup.
- **Live Regex Tester Sandbox:** Test sample comments and usernames in real-time to verify rule accuracy before applying them.
- **Bot Username Detection:** Automatically identifies and blocks common automated bot account name patterns (e.g., `Dejah-l6x`).
- **Multiple Elimination Actions:** Choose how blocked messages are handled (Hide Completely, Replace Text, Blur Effect, or Highlight for review).
- **Dashboard & Statistics:** Real-time counter for scanned and blocked comments.
- **Built-in Default Rules:** Comes pre-configured with robust regex patterns tailored for Indonesian online gambling spam, obfuscation, spam links, leetspeak, and symbol flooding.
- **Cross-browser Compatibility:** Built on Manifest V3, supporting Google Chrome, Mozilla Firefox, Microsoft Edge, Brave, and Opera.
- **Privacy First:** Operates 100% locally on your client browser using `chrome.storage.local` with no external API calls.

---
