# Muse Manager

[中文说明](README.md)

> By Qin Shi Huang

A small tool for managing multiple Muse accounts. If you have several Muse accounts, each doing different work, list them in one place and switch between them with one click — no more juggling browsers.

Two versions: **mobile** and **desktop**. Pick the one for your device.
<img width="1280" height="786" alt="Screenshot" src="https://github.com/user-attachments/assets/19993305-240d-47dd-994a-6c316a1da335" />
https://github.com/user-attachments/assets/e810ace4-11f8-4d87-a3c5-6d1a451894d4



https://github.com/user-attachments/assets/df3fa6ee-1888-4b0e-bcde-443f67f15fc6


---

## Mobile (iPhone / Android)

**Open it right away: https://mugua-8210.github.io/muse-manager/**

Then tap your browser's Share button → **Add to Home Screen**, and it works like an app. Your account data stays in your own phone's browser.

You can also download the single-file version `mobile/index.html`, save it to your phone, and open it in a browser — same result.

How to use:

- Three preset accounts to start with; tap Edit to rename, change colors, and add notes (what each account is working on), or add and delete accounts;
- Tap an account to open muse.ai and check its work; the last-opened time is recorded;
- Account data stays in your phone's browser and is never uploaded.

Note: on mobile web, accounts share one login environment, so switching accounts may ask you to log in again. That's a mobile-web limitation — the desktop version doesn't have this problem.

## Desktop (Windows)

No installation, just unzip and run. Download the latest `muse-manager-share-exe-v1.2.zip` (or newer) from this repository's **Releases** page:

1. Unzip it anywhere;
2. Open the `MuseManager` folder and double-click `MuseManager.exe`;
3. Keep the whole folder together — don't copy the exe out on its own.

On first run, Windows may show a SmartScreen warning: click "More info → Run anyway" (the program is unsigned).

How to use:

- Account list on the left, that account's muse.ai on the right;
- Each account has its own isolated login space — stay signed in to several accounts at once and switch with one click;
- Add, rename, and delete accounts; give each a color marker and notes;
- Login popups open inside the app, not in your system browser;
- **Per-account idle sleep (saves memory)**: each account has its own sleep setting — switch to an account, then use the "Current account idle sleep" dropdown at the bottom of the sidebar to pick 5 minutes / 10 minutes (default) / 30 minutes / 1 hour / never sleep. Changes take effect immediately and are remembered; each account's setting shows in small text in the list. Accounts you're not viewing sleep automatically after their own idle time, freeing memory, and show "💤 Sleeping" next to the name; click one to reconnect automatically — still signed in, no need to log in again. Many accounts, no lag.

Source code is in the `desktop/` folder. To run from source: install Node.js, then `npm install` and `npm start` in that folder.

## Privacy

- This tool is just an account-switching container — it **does not collect, store, or upload any passwords**;
- Sign-in happens only on the official muse.ai pages, and login state stays on your own device;
- No analytics, no ads, no reporting home (other than opening muse.ai itself).

## FAQ

**Windows blocks the exe?**
In the SmartScreen prompt, click "More info → Run anyway". That's normal for unsigned programs.

**Mobile version asks me to log in again when switching?**
That's expected — mobile web shares one login environment. To stay signed in to several accounts at once, use the desktop version.

**Lost my account notes?**
Mobile data lives in the browser, so clearing browser data clears notes; desktop data lives in your user folder, so moving the program folder keeps it.

---

By Qin Shi Huang · Free to use, feel free to share with friends.
