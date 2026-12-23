# Google Play Protect Hardening (v2.19.0) — 100% Free One-Time Persistent Release Keystore Setup

Why Play Protect warned previously (Play Protect चेतावनी क्यों आती थी):
1. Without a persistent Release Keystore, GitHub Actions created a brand-new random `debug.keystore` on every build. Play Protect flags constantly changing unknown keys.
2. In **v2.19.0**, unused TWA (`androidbrowserhelper` / exported `DelegationService`) bloat and restricted permissions (`USE_EXACT_ALARM`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`) have been completely removed from `AndroidManifest.xml` and `build.gradle`, `allowBackup="false"` and `usesCleartextTraffic="false"` (`network_security_config.xml`) are enabled, WebView `allowFileAccess`/`geolocation` are disabled, and APK Signature Schemes **V2 + V3** (`minSdk 24+`) are strictly verified.

## 100% Free One-Time 3-Step Setup (सिर्फ़ 2 मिनट, बिल्कुल मुफ़्त)

### Step 1: Generate Your Permanent Release Keystore (PC या Termux पर एक बार चलाएँ)
```bash
keytool -genkeypair -v -keystore studytracker-release.keystore \
  -alias studytracker -keyalg RSA -keysize 2048 -validity 10000
```
अपना **Keystore Password** और **Key Password** सुरक्षित याद रखें!

### Step 2: Convert Keystore to Base64 (कीस्टोर को Base64 टेक्स्ट में बदलें)
- **Linux / Mac / Git Bash / Termux:**
  ```bash
  base64 -w 0 studytracker-release.keystore > keystore.b64.txt
  ```
- **Windows PowerShell:**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("studytracker-release.keystore")) | Out-File -Encoding ascii keystore.b64.txt
  ```

### Step 3: Add 4 GitHub Repository Secrets (GitHub में 4 सीक्रेट डालें — 100% Free)
Go to your GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**:
1. `ANDROID_KEYSTORE_BASE64` → `keystore.b64.txt` का पूरा कंटेंट पेस्ट करें
2. `ANDROID_KEYSTORE_PASSWORD` → आपका keystore password
3. `ANDROID_KEY_ALIAS` → `studytracker`
4. `ANDROID_KEY_PASSWORD` → आपका key password

इसके बाद हर बार GitHub Actions से बनने वाला `AIStudyTracker-Android-v2.19.0.apk` आपकी **स्थायी V2+V3 Release Key** से साइन होगा, जिससे अपडेट पर सिग्नेचर नहीं बदलेगा और Play Protect चेक सुरक्षित रहेगा। (नोट: Google Play Store से बाहर से इंस्टॉल होने वाली किसी भी APK पर Play Protect एक बार *"More details → Install anyway"* दिखा सकता है — यह Android की सामान्य सुरक्षा नीति है।)

