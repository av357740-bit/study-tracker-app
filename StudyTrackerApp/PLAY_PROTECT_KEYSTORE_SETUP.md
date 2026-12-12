# Google Play Protect Hardening — One-Time Persistent Release Keystore Setup

Why Play Protect warned previously:
1. Without a persistent Release Keystore, GitHub Actions created a brand-new random `debug.keystore` on every build. Play Protect flags constantly changing unknown keys.
2. Restricted permissions (`USE_EXACT_ALARM` and `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`) have now been removed from `AndroidManifest.xml`, `allowBackup="false"` is enabled, and APK Signature Schemes V1 + V2 + V3 are active.

## One-Time 3-Step Setup (Takes 2 Minutes)

### Step 1: Generate Your Permanent Release Keystore (Once on PC or Termux)
```bash
keytool -genkeypair -v -keystore studytracker-release.keystore \
  -alias studytracker -keyalg RSA -keysize 2048 -validity 10000
```
Remember the **Keystore Password** and **Key Password** you choose!

### Step 2: Convert Keystore to Base64
- **Linux / Mac / Git Bash / Termux:**
  ```bash
  base64 -w 0 studytracker-release.keystore > keystore.b64.txt
  ```
- **Windows PowerShell:**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("studytracker-release.keystore")) | Out-File -Encoding ascii keystore.b64.txt
  ```

### Step 3: Add 4 GitHub Repository Secrets
Go to your GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**:
1. `ANDROID_KEYSTORE_BASE64` → paste contents of `keystore.b64.txt`
2. `ANDROID_KEYSTORE_PASSWORD` → your keystore password
3. `ANDROID_KEY_ALIAS` → `studytracker`
4. `ANDROID_KEY_PASSWORD` → your key password

From now on, every GitHub Action APK build will be signed with your **same permanent V1+V2+V3 Release Keystore**!
