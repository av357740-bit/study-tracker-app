# 🤖 AI Agent Mistakes & Verification Log (Study Tracker)

> **अनिवार्य नियम:** कोई भी नया काम शुरू करने से पहले इस फाइल को पढ़ना अनिवार्य है। हर गलती 5–6 लाइनों में दिनांक व समय के साथ दर्ज रहेगी।

---

## 🔴 RED LIST — बार-बार होने वाली गंभीर समस्याएँ (ZERO REGRESSION MANDATE)

### 🚨 RED LIST #1 — Email Login Data Restore & PC PWA ↔ Mobile APK Real-Time Sync Failure
- **Recurrence Count (दोहराव संख्या):** `3` (पहले APK लॉगिन डेटा गायब हुआ → फिर Backup Restore क्लाउड सिंक छूटा → फिर PC PWA में Email Login के बाद पुराना डेटा न आना व PC PWA ↔ APK लाइव नोट्स/टास्क सिंक न होना)
- **मूल कारण:** (1) `handleAuthSuccess` में `study_tracker_force_login` और `study_tracker_auth_user` क्लाउड फ़ेच के *बाद* अपडेट होने से PC PWA पर `isUserLoggedInAndVerifiedV300()` `false` रह जाता था; (2) ब्राउज़र/SW कैश से पुराना वर्ज़न व stale auth/data चलना; (3) Cloud Run मल्टी-इंस्टेंस या टैब स्लीप पर SSE चुपचाप ड्रॉप होने पर 5-सेकंड लाइटवेट `checkOnly=1` डेल्टा चेक व 15s लोकल-कूलडाउन के कारण लाइव एडिट्स का न दिखना।
- **अनिवार्य रोकथाम नियम (हर अपडेट से पहले अनिवार्य जाँच):**
  1. `handleAuthSuccess` में हमेशा लॉगिन सत्यापन के तुरंत बाद `study_tracker_force_login` हटाकर `study_tracker_auth_user` व कैनोनिकल `resolvedUserId` सेव करें, फिर `?fresh=1&_ts=...` से ताज़ा क्लाउड डेटा लाकर तुरंत UI व SSE रीकनेक्ट करें।
  2. हर रिलीज़ में `sw.js` वर्ज़न बंप + `Cache-Control: no-cache` + SSE Watchdog + 5s `checkOnly=1` (0.4KB, 0 Firestore writes) लाइव डेल्टा प्रोब सक्रिय रहना चाहिए।
  3. PC PWA और Mobile APK दोनों पर **Email Login → Data Hydrate → Live Personal Note Edit Sync** को प्रैक्टिकली वेरिफाई किए बिना कभी काम पूरा न बताएं।
- **स्थिति:** ✅ `v2.18.48` में पूर्ण स्थायी फिक्स लागू व RED LIST निगरानी में।

---

## ❌ Mistake #1 — OAuth पॉपअप लाइव न होना और बिना डिप्लॉय चेतावनी के काम पूरा बताना
- **दिनांक व समय:** `2026-12-06 • 02:48 PST (16:18 IST)`
- **क्या गलती हुई:** `/oauth/authorize` में Bearer API Key जोड़ी गई लेकिन लाइव डोमेन `prstudytracker.ai.studio` पुराने `v2.18.39` पर ही चल रहा था, और फॉर्म `action` में प्रोडक्शन ओरिजिन हार्डकोडेड था।
- **साक्ष्य:** फोटो `/public/assets/aistudio/image_167bba7e.png` (केवल Email/Password दिख रहा था)।
- **रोकथाम नियम:** फॉर्म हमेशा रिलेटिव `action="/oauth/authorize/approve"` रखे; बाहरी AI बदलाव पर हमेशा `localhost` बनाम `prstudytracker.ai.studio` वर्ज़न चेक कर साफ बताएं कि Publish/Deploy ज़रूरी है।
- **स्थिति:** ✅ `v2.18.40` में फिक्स व सत्यापित।

---

## ❌ Mistake #2 — एक AI की Bearer API Key से दूसरे AI (Grok Key → Claude AI) का ऑथेंटिकेट हो जाना
- **दिनांक व समय:** `2026-12-06 • 03:35 PST (17:05 IST)`
- **क्या गलती हुई:** `/oauth/authorize/approve` में Bearer API Key का केवल खाता (`userId`) जाँचा गया, लेकिन यह नहीं जाँचा गया कि Key किस AI प्रोवाइडर (Grok बनाम Claude) की है या पहले से किसी और कनेक्शन में जुड़ी है।
- **साक्ष्य:** यूज़र क्रॉस-टेस्ट में पहले से कनेक्टेड Grok AI की Bearer Key डालने पर नया Claude AI कनेक्शन भी ऑथेंटिकेट हो गया।
- **रोकथाम नियम:** हर OAuth ऑथेंटिकेशन में `detectStrictProviderFromOAuthContextV241` से प्रोवाइडर-मैच और की-यूनिकनेस (already-bound check) सख़्ती से जांचें; गलत प्रोवाइडर की Key पर तुरंत `401` एरर दें।
- **स्थिति:** ✅ `v2.18.41` में सख़्त प्रोवाइडर बाइंडिंग + E2E क्रॉस-प्रोवाइडर टेस्ट के साथ फिक्स।

---

## ❌ Mistake #3 — मोबाइल प्रीव्यू पर Service Worker के 180ms HTML टाइमआउट से पुराना UI दिखना
- **दिनांक व समय:** `2026-12-06 • 18:08 PST (2026-12-07 • 07:38 IST)`
- **क्या गलती हुई:** नया फ़ीचर (`v2.18.42`) जोड़ने पर `public/sw.js` का HTML नेविगेशन टाइमआउट केवल `180ms` था, जिससे मोबाइल प्रीव्यू पर नेटवर्क उत्तर आने से पहले ही पुराना `v2.18.41` `index.html` व `app-2.js` लोड हो गया और Select/Reject आइकन बटन नहीं दिखे।
- **साक्ष्य:** यूज़र स्क्रीनशॉट `/public/assets/aistudio/Screenshot_20261207_073512_6b586e2d.jpg` (Upcoming Recruitment कार्ड पर Select/Reject बटन गायब थे)।
- **रोकथाम नियम:** `public/sw.js` HTML नेटवर्क-प्रायोरिटी टाइमआउट हमेशा `>= 2200ms` रखें ताकि ऑनलाइन मोबाइल रीफ़्रेश पर ताज़ा HTML आए, साथ ही `/api/version` मिसमैच होने पर 1-बार ऑटो कैश-क्लियर रीलोड हो और ऑडिट स्क्रिप्ट इसे जाँचे।
- **स्थिति:** ✅ `v2.18.42 (b=2224)` में फिक्स व सत्यापित।

---

## ❌ Mistake #4 — Selected लिस्ट में Upcoming Recruitment जैसी पूरी डिटेल और समर्पित MCP टूल्स न होना
- **दिनांक व समय:** `2026-12-09 • 22:45 PST (2026-12-10 • 12:15 IST)`
- **क्या गलती हुई:** `v2.18.42` में **Selected** लिस्ट के अंदर केवल कम फ़ील्ड सेव व रेंडर किए गए (Qualification, Selection Process, Syllabus, Fee, Eligibility %, Total Posts, Battery Progress, Notes व AI Updates छूट गए), और AI मॉडल्स के लिए Selected/Rejected सूचियाँ सीधे पढ़ने व बदलने का अलग MCP टूल नहीं बनाया गया था।
- **साक्ष्य:** यूज़र फ़ीडबैक (Selected कार्ड पर केवल बुनियादी विवरण दिख रहा था, और AI टूल्स केवल `get_exams_and_history` के सारांश तक सीमित थे)।
- **रोकथाम नियम:** Selected एंट्री में Upcoming Recruitment के सभी फ़ील्ड + `aiUpdates` सुरक्षित रखें व पूरा कार्ड रेंडर करें (Rejected को केवल 4-फ़ील्ड कॉम्पैक्ट रखें), तथा `get_selected_rejected_recruitments` व `manage_selected_rejected_recruitments` MCP टूल्स उपलब्ध कराएं।
- **स्थिति:** ✅ `v2.18.43 (b=2225)` में फिक्स व सत्यापित (`17/17` E2E ऑडिट, कॉन्ट्रैक्ट टेस्ट व UI लिंट पास)।

---

## ❌ Mistake #5 — नए User-Tier MCP टूल्स को `USER_TIER_TOOLS` व्हाइटलिस्ट में जोड़ना भूलना
- **दिनांक व समय:** `2026-12-11 • 04:16 PST (17:46 IST)`
- **क्या गलती हुई:** Private Jobs के नए MCP टूल्स (`get_private_jobs`, `add_private_job`, `manage_private_jobs`) `MCP_TOOLS` और `handleMcpToolCall` में जोड़े गए, लेकिन `USER_TIER_TOOLS` सेट में न जुड़ने के कारण User-Tier OAuth टोकन से कॉल करने पर `403 FORBIDDEN_DEV_KEY_REQUIRED` मिल रहा था, और फी-स्कैम रेगेक्स `"registration fee ₹500"` को पकड़ने से चूक गया।
- **साक्ष्य:** प्रैक्टिकल E2E ऑडिट (`npm run audit-app`) चेक `10d` में पकड़ा गया।
- **रोकथाम नियम:** कोई भी नया यूज़र-फेसिंग MCP टूल जोड़ते समय हमेशा `MCP_TOOLS`, `USER_TIER_TOOLS`, `READ_ONLY_MCP_TOOLS_V228` (यदि रीड-ओनली हो), और `verify-app-health.mjs` में लाइव User-Tier OAuth कॉल से टेस्ट करें।
- **स्थिति:** ✅ `v2.18.44 (b=2226)` में फिक्स व प्रैक्टिकल ऑडिट से सत्यापित।

---

## ❌ Mistake #6 — पहली बार में लाइव विजेट रीसाइज़ वायरिंग, Windows आइकन/आर्टिफैक्ट बग और GET प्रूनिंग छूटना
- **दिनांक व समय:** `2026-12-12 • 06:35 PST (20:05 IST)`
- **क्या गलती हुई:** प्लान पूरा घोषित करने पर भी 7 `*WidgetProvider.kt` में `appWidgetId` पास नहीं हुआ था, `desktop-windows/package.json` में अमान्य `${target}` व `511x512` गैर-स्क्वेयर PNG था, `GET /api/user-data` में 20-दिन की प्रूनिंग नहीं थी, और कस्टम टाइमर में घंटा+मिनट व Level-2 सब-व्यू Back छूटे थे।
- **साक्ष्य:** यूज़र द्वारा गहराई से प्लान-बनाम-कोड ऑडिट कराने पर पकड़ा गया।
- **रोकथाम नियम:** कोई भी बड़ा प्लान पूरा बताने से पहले हर फाइल को प्लान के हर बिंदु से लाइन-बाय-लाइन मिलाएँ, इमेज डाइमेंशन (`file`) व कॉन्फ़िग मैक्रो प्रैक्टिकली जाँचें और सभी read/write पाथ पर समान नियम लागू करें।
- **स्थिति:** ✅ `v2.18.45 (b=2231)` में 100% गैप्स फिक्स व प्रैक्टिकल वेरिफिकेशन से सत्यापित।

---

## ❌ Mistake #7 — Routine Management मर्ज व Calendar Popup के 5 एज-केस पहली बार में छूटना
- **दिनांक व समय:** `2026-12-12 • 07:56 PST (21:26 IST)`
- **क्या गलती हुई:** `#save-custom-cycle-plan` का क्लिक हैंडलर मिसिंग था, `openSettingsSubpageV219('routine-management')` में मैनुअल 14-डे एडिटर सिंक नहीं था, पुरानी कैलेंडर तारीख (जैसे Oct/Nov 15) के ग्रिड क्लिक पर Special Day शॉर्टकट नहीं था, `10-15`/`11-11`/`11-15` के रिच 4-पॉइंट नहीं थे, और Control Panel में 7-विजेट ओवरव्यू व Install बटन का ब्राउज़र फ़ॉलबैक अधूरा था।
- **साक्ष्य:** यूज़र द्वारा दोबारा गहराई से ऑडिट कराने पर पकड़ा गया।
- **रोकथाम नियम:** हर मर्ज किए गए पेज के हर बटन का एंड-टू-एंड क्लिक हैंडलर `grep` से सत्यापित करें, और हर तारीख (बीती + आने वाली) व दोनों माध्यम (APK + Web Browser) का प्रैक्टिकल क्रॉस-चेक करें।
- **स्थिति:** ✅ `v2.18.45 (b=2233)` में सभी 7 गैप्स फिक्स व प्रैक्टिकली सत्यापित।

---

## ❌ Mistake #8 — `v2.18.46` Android Kotlin सिंबल/रिसोर्स बग व Web–Android ब्रिज मिसमैच पहली बार में छूटना
- **दिनांक व समय:** `2026-12-12 • 08:45 PST (22:15 IST)`
- **क्या गलती हुई:** Android में 2 कंपाइल बग (`WebAppActivity.kt` में `AlarmGuidance.notificationsAllowed` और `SmartNotificationEngine.kt` में `R.drawable.ic_notif_alarm`), ब्रिज JSON की-मिसमैच (`notifications` बनाम `notificationsAllowed`), `VALID_PAGES` में `'clock'` मिसिंग, `otherTasks` (Upcoming Recruitment फॉर्म) का लास्ट-डेट स्कैन न होना, और ClassMate इनलाइन सेटिंग्स/Snooze में कस्टम रिंगटोन न जुड़ना छूटा।
- **साक्ष्य:** यूज़र द्वारा "chek karo ki sab kuchh kaam kar rha ki nhi ?" कहने पर स्टैटिक Kotlin/XML सिंबल ऑडिट व एंड-टू-एंड कोड ट्रेस में 9 असली बग पकड़े गए।
- **रोकथाम नियम:** हर Android Kotlin बदलाव के बाद अनिवार्य रूप से क्रॉस-फ़ाइल `object.member` + `R.drawable/id/layout/string` स्टैटिक ऑडिट, JS–Android ब्रिज JSON की-मिलान और फ़ंक्शनल रनटाइम टेस्ट चलाएँ।
- **स्थिति:** ✅ `v2.18.46` के सभी 9 बग फिक्स व प्रैक्टिकल ऑडिट से सत्यापित।



