# Study Tracker Android App — Step by Step

Is project me do cheezein hain: **Native Android WebView Shell** (aapki website full-screen + offline cache + alarms) aur **8 home-screen widgets** (Clock widget sahit).
Build aapko karna hai (mere paas Android SDK nahi hai). Sab code taiyar hai — bas build karna hai.

---

## Ye WebView version hai
App aapki website ko **full screen** dikhata hai — **koi URL bar nahi**, aur `assetlinks.json` ki zaroorat bhi nahi.
Neeche ke system bar ka rang light/dark ke saath badalta hai (yehi kaali patti ka ilaaj).

**Zaroori baat:** WebView me **Google se login kaam nahi karega** (Google WebView me allow nahi karta).
- Email/password wala login chalega.
- Agar Google login zaroori hai, to mujhe bata dein — main TWA wala version on kar dunga (usme URL bar dikhega, par Google login chalega).

## Step 1 — Project kholna
(Note: agar Android Studio "Gradle wrapper" ke baare me kuch pooche, to **OK / Use Gradle from 'gradle-wrapper.properties'** chunein — Android Studio khud set kar lega.)
1. Android Studio kholein → **Open** → is folder ko chunein (`StudyTrackerApp`).
2. Pehli baar Android Studio kuch cheezein download karega (10-20 min). "Gradle sync" khatam hone tak intezaar karein.
   - Agar "SDK path / missing SDK" maange to **Install missing SDK** par click karein.

## Step 2 — Apna URL daalein
File kholein: `app/src/main/res/values/strings.xml`
1. `launch_url` me apna app URL daalein, jaise:
   `<string name="launch_url">https://luminous-proposal-hq6d2-xxxx.run.app/</string>`
2. `asset_statements` me apna domain daalein (bina https ke, sirf domain):
   `"site":"https://luminous-proposal-hq6d2-xxxx.run.app"`
3. Save karein (Ctrl+S).

## Step 3 — APK banayein
Menu: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**
- Kuch minute lagenge. Neeche "APK(s) generated successfully" message aayega → **locate** par click karein.
- File milegi: `app/build/outputs/apk/debug/app-debug.apk`

## Step 4 — SHA-256 fingerprint (is version me zaroori nahi — chhod dein)
Android Studio me right side **Gradle** panel kholein → `app → Tasks → android → signingReport` par double-click.
- Neeche "SHA-256" wali line copy karein (jaise `AB:CD:EF:...`).

## Step 5 — assetlinks.json (is version me ZAROORI NAHI)
WebView version me URL bar nahi hota, isliye `assetlinks.json` ki zaroorat nahi. Is step ko chhod dein.
(Fingerprint nikalna bhi zaroori nahi.)

## Step 6 — Phone me install
1. `app-debug.apk` phone me bhejein (USB ya WhatsApp se).
2. Phone me us file par tap → "Install anyway" (unknown source allow karna padega).
3. App kholein → website full-screen khulegi, URL bar ke bina. Neeche system bar ka rang light/dark ke saath badlega.

## Step 7 — Widgets setup
1. Home screen par long-press → **Widgets** → **Study Tracker** → chaahein widget drag karein.
   (Day · Upcoming Exam · Upcoming Recruitment · Other Tasks · Progress · Today's Plan)
2. App list me **Study Tracker — Widget Settings** icon kholein.
3. Wahan daalein: **App URL** (Step 2 wala) aur **Sync key** (app ke MCP page par milti hai).
4. **Save & refresh now** dabayein → widgets me data aa jayega.
5. **Widget transparency** slider se background halka/gehra kar sakte hain.

## Refresh
- Har widget ke top-right kone par chhota refresh icon hai — us par tap karein → turant update.
- Warna Android khud har ~30 minute me update karta hai.

---

## Agar build me error aaye
Screenshot bhej dein — main turant theek kar dunga.

## Dhyan rakhein
- `applicationId` = `com.studytracker.app` (agar badlein to `assetlinks.json` me bhi badlein).
- Play Store par daalna ho to: Android Studio me **Build → Generate Signed Bundle/APK** se release APK banayein.
