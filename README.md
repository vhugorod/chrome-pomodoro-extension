# Simple Pomodoro — Chrome Extension (Manifest V3)

A minimal Pomodoro timer that runs as a popup with a background service worker handling session switching and notifications.

## Features
- Work / Break / Long Break with configurable minutes
- Auto-switch between sessions with Notifications
- Pause / Resume / Reset
- Cycles counter and long break every N cycles
- Settings saved via `chrome.storage.sync`

## How to install (Developer mode)
1. Download and unzip the project.
2. Open **chrome://extensions** in Chrome.
3. Toggle **Developer mode** on (top right).
4. Click **Load unpacked** and select the project folder.
5. Pin the extension and click the icon to start.

## Notes
- Chrome service workers can sleep. We use `chrome.alarms` to wake up at the end of a session.
- Sounds: Chrome notifications are silent; if you want sounds, add an `<audio>` element in the popup and play on state changes.
- If you change icons or files, hit the **Reload** button on the extension card.
