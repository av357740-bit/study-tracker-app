# Study Tracker — बिना Android Studio के GitHub से Android APK बनाने की आसान हिंदी गाइड (100% Free)

इस गाइड को फॉलो करके आप **अपने PC में Android Studio डाले बिना**, सीधे **GitHub Actions (₹0 Free)** से **Study Tracker Android APK (v2.19.0 — 8 नेटिव विजेट्स + Clock + Smart Notifications + R8 ऑप्टिमाइज़्ड + Play Protect Hardened)** बना और डाउनलोड कर सकते हैं।

---

## चरण 1: GitHub पर कोड अपलोड करें (100% Free)
1. [github.com](https://github.com) पर लॉगिन करें और **Repository** खोलें (`study-tracker-app`)।
2. इस प्रोजेक्ट का कोड (`StudyTrackerApp/`, `public/`, `src/`, `server.ts`, और `.github/workflows/build-apps.yml`) GitHub पर Push करें।

---

## चरण 2: 1 क्लिक में Android APK बनाएँ
1. अपनी GitHub Repository में ऊपर **Actions** टैब पर क्लिक करें।
2. बाईं तरफ **Build Android APK (Study Tracker)** वर्कफ़्लो चुनें।
3. दाईं तरफ **Run workflow** बटन दबाएँ और हरे रंग का **Run workflow** क्लिक करें।
4. लगभग **4 से 7 मिनट** में बिल्ड हरे टिक (✅) के साथ पूरा हो जाएगा।

---

## चरण 3: डाउनलोड और इंस्टॉल करें
1. पूरे हो चुके वर्कफ़्लो रन पर क्लिक करें और नीचे **Artifacts** सेक्शन में जाएँ:
   - **StudyTracker-Android-APK** → इसके अंदर `StudyTracker-Android-v2.19.0.apk` मिलेगा।
2. **Android फोन पर इंस्टॉल**: `.apk` फ़ाइल खोलें → पहली बार *"Install unknown apps"* की अनुमति दें → **Install** दबाएँ।

---

## चरण 4: सभी 8 Android विजेट्स + Text Size और Free Resize कैसे इस्तेमाल करें
ऐप खोलकर **Settings → Widget Settings** में जाएँ:
1. **सभी 8 विजेट्स जोड़ें**: *Day, Upcoming Exam, Upcoming Recruitment, Other Tasks, Progress, Today's Plan, Today's Task, Clock* — किसी के भी सामने **Add** दबाएँ।
2. **Text Size बड़ा-छोटा करें**:
   - ऊपर **Global widget text size (60% – 180%)** स्लाइडर खिसकाएँ — ठीक नीचे **Live Preview** में तुरंत फ़ॉन्ट साइज़ दिखेगा।
   - **हर विजेट का अलग टेक्स्ट साइज़**: नीचे हर विजेट के सामने `−` और `+` बटन से उस अकेले विजेट का टेक्स्ट अलग से बड़ा या छोटा कर सकते हैं (बीच के बटन पर टैप करने से वापस `Auto` ग्लोबल साइज़ हो जाएगा)।
3. **विजेट कार्ड स्पेसिंग**: **Compact / Normal / Large** में से अपनी पसंद चुनें।
4. **होम स्क्रीन पर विजेट बड़ा-छोटा (Resize) करें**: फोन की होम स्क्रीन पर किसी भी विजेट को 2 सेकंड दबाए रखें (Long-Press) और चारों तरफ के हैंडल खींचकर उसे **बिल्कुल छोटे से लेकर पूरी स्क्रीन जितना बड़ा** कर लें!

---

## चरण 5: ClassMate Study Timer और Background Notification
- ऐप में **ClassMate** पेज के सबसे ऊपर नया **Study Timer (Pomodoro + Custom)** मिलेगा।
- **Android पर बैकग्राउंड अलार्म** के लिए Widget Settings के नीचे दिए 3 बटन एक बार चालू कर लें:
  1. **Allow notifications**
  2. **Allow Alarms & reminders**
  3. **Set battery to Unrestricted**
- **Windows PC पर** टाइमर पूरा होते ही सीधे Windows डेस्कटॉप नोटिफिकेशन और अलर्ट साउंड बजेगा (विंडो बंद करने पर ऐप System Tray में चलता रहेगा ताकि टाइमर न रुके; पूरा बंद करने के लिए Tray आइकन पर Right-Click → **Quit Study Tracker** करें)।

---

## (वैकल्पिक) भविष्य में बिना Uninstall किए APK अपडेट करने के लिए Keystore
यदि आप चाहें कि हर नए बिल्ड का सिग्नेचर एक ही रहे, तो GitHub Repository की **Settings → Secrets and variables → Actions** में ये 4 Secrets डाल सकते हैं (ज़रूरी नहीं है — इनके बिना भी APK 100% इंस्टॉल होता है):
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
