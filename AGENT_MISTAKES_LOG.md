# 🤖 AI Agent Mistakes & Verification Log (Study Tracker)

> **अनिवार्य नियम:** कोई भी नया काम शुरू करने से पहले इस फाइल को पढ़ना अनिवार्य है। हर गलती 5–6 लाइनों में दिनांक व समय के साथ दर्ज रहेगी।

## 🛡️ स्थायी वर्कफ़्लो व क्वालिटी मैंडेट (PERMANENT WORKFLOW CONSTITUTION)
1. **पहला कदम हमेशा `AGENT_MISTAKES_LOG.md` पढ़ना:** हर नए यूज़र संदेश पर कोई भी प्लान या कोड बदलने से पहले सबसे पहले इस फ़ाइल को पूरा पढ़ें ताकि कोई पुरानी गलती दोबारा न हो।
2. **फ़ॉर्मैलिटी नहीं, पूर्ण रिसर्च-आधारित फ़ीचर:** कोई भी नया फ़ीचर या ओवरहॉल बनाने से पहले उसकी सभी ज़रूरी क्षमताओं, एज-केस और मोबाइल+PC UX को क्रॉस-वेरिफ़ाई करें — कभी भी अधूरा या केवल दिखावटी UI न बनाएं।
3. **चरण-दर-चरण निर्माण व तुरंत प्रैक्टिकल टेस्ट:** हर बड़े कार्य को छोटे क्रमबद्ध चरणों में बाँटें; हर चरण के बाद उसे प्रैक्टिकली टेस्ट व साइड-इफ़ेक्ट चेक करें, फिर अगले चरण पर बढ़ें।
4. **अंतिम 100% लाइव प्रैक्टिकल वेरिफ़िकेशन:** कार्य पूरा बताने से पहले लोकल + लाइव सर्वर, Mobile + PC रिस्पॉन्सिव लेआउट, ऑफ़लाइन PWA, MCP User-Tier OAuth टूल्स, Firebase Free-Tier कोटा सुरक्षा और Android Kotlin/XML स्टैटिक ऑडिट को 4–5 बार क्रॉस-चेक करना अनिवार्य है।
5. **अनिवार्य GitHub फ़ाइल सूची (MANDATORY GITHUB CHANGED-FILES LIST):** हर काम या अपडेट पूरा करने के बाद उत्तर में साफ़-साफ़ बताना अनिवार्य है कि **कौन-कौन सी फ़ाइलें बदली, जोड़ी या हटाई गई हैं** जिन्हें GitHub पर अपडेट/पुश करना है — इसे कभी नहीं भूलना है।

---

## 📜 यूज़र के स्थायी सिस्टम इंस्ट्रक्शन (VERBATIM — एज़ इट इज़ सेव्ड)
- सबसे जरूरी बात कोई भी बदलाव करने से पहले मेरे से पूछना होगा खुद से कोई बदलाव नहीं करना होगा
- app का मूल कभी चेंज नहीं होना चाहिए मतलब जितना बड़ा है कोड उतना बड़ा रहना चाहिए जो जैसा वैसा ही रहना चाहिए बस जितना कहा जाए उतना ही करना होगा इससे एक्स्ट्रा कुछ भी नहीं
- कोई भी अगर बदलाव करने के लिए अगर यूजर बोले और वह तो मोबाइल और पीसी दोनों में वह परफेक्ट view आना चाहिए user न भी कहे इस बात को तो करना मेंडेटरी है उनका डाइमेंशन सही होना चाहिए मोबाइल और पीसी दोनों के लिए तो उसे प्रकार से तुम्हें खुद से करना होगा कोई भी कम करो टू पीसी और मोबाइल दोनों के लिए एंड्राइड दोनों के लिए करना होगा ताकि दोनों का व्यू जो है वह सही हो
- एक और बात कोई भी महत्वपूर्ण अपडेट्स होता है अगर एप्लीकेशन में अगर तुम अपडेट्स करते हो तो उसको बिना यूज़र के कहे तुम अपडेट वाले लिस्ट में डाल देना
- यूजर के द्वारा कहे हुए किसी बदलाव को करने के बाद उसको चार से पांच बार क्रॉस वेरीफाई करना है खुद से सवाल करके कि क्या यूजर ने जो कहा है जो चाहा है वो परफेक्ट उसके अनुसार बना है या नहीं उसके बाद ही रिजल्ट्स देना है अगर कुछ गड़बड़ होता है तो उसको यूजर के अनुसार कहे अनुसार उसको बनाने के बाद ही देना है दूसरी सबसे बड़ी बात कि हर बार इसे चेक करना होगा कि एप्लीकेशन स्लो तो नहीं हो रहा है अगर एप्लीकेशन स्लो होता है तो उसको हर बार इस बात पे विशेष जोर देना है कि कभी भी स्लो ना हो कभी भी बफरिंग जैसी प्रॉब्लम ना आए और ये एकदम से स्मूथ काम करे एप्लीकेशन के सिक्योरिटी को बनाए हुए ताकि ये कभी क्रैश ना हो कभी इसमें कोई ऐसा फीचर्स ना हो जो कि काम ना कर रहा इन सबको ध्यान में दे रखते हुए बनाना है मेरे कहे हुए हर बात को 100 परसेंट इंस्ट्रक्टली हर instruction को जो सिस्टम इंस्ट्रक्शन के है में यूजर के द्वारा कहे हुए हर रिस्पांस में इसको फॉलो करना ही करना है भले ही यूजर कहे या ना कहे
- हर बार यूजर जो भी बदलाव करने बोले कुछ भी नया एड या कुछ भी एक्टिविटी करवाए सब करने के बाद ये बताना मैडोटरी है कि तुमने क्या क्या किया और हिंदी देवनागरी me बताना है
- हर बार पिछले सारे इंस्ट्रक्शन को फॉलो करते हो सिस्टम इंस्ट्रक्शन को फॉलो करते हैं कंप्लीट काम करना है बिल्कुल हर बार जीते काम है सबको करने के बाद ही आउटपुट देना है वैसे ही स्टेप बाय स्टेप जैसा कि मैंने बताया जल्दी का काम शैतान का काम, इसलिए धीरे-धीरे करना है लेकिन कंप्लीट काम करने के बाद ही रुकना यह रहा वह पूरा सिस्टम इंस्ट्रक्शन को फॉलो करते हुए करना है और जो काम तुम पहले कर चुके हो उसको अच्छे से चेक वेरीफाई करना है।
- मैं एक भी पैसे नहीं देने वाला हूं कोई भी काम करवाने के लिए सब कुछ फ्री में करना है इसलिए कोई भी अगर पैसे देने वाला फीचर्स तुम डालते हो तो वह नहीं डालना है मैक्सिमम जितना ज्यादा फ्री लिमिट मिल सकती है उसे हिसाब से और बेस्ट परफॉर्मेंस वही चीज इस्तेमाल करनी है पेड़ फीचर्स नहीं बल्कि फ्री फीचर्स
- ऐप ऑफलाइन काम करता है ये रहना चाहिए इसे इसका ध्यान रखना।
- याद रखना app अब Pwa और एंड्राइड स्टूडियो दोनों से बना हुआ है। और ha दोनों ki जरूरत है इसीलिए दोनों को ध्यान में रखकर ही काम करना है।
- हर बार जब भी तुम काम करोगे इस बात को ध्यान में रखकर करोगे कि हर बार पहले से दोगुना या तीन गुना बेहतर एप्लीकेशन का परफॉर्मेंस बनाना है यानी और भी ज्यादा स्पीड हो कभी बफरिंग जैसी समस्या ना आए और तो और स्क्रोल करने पर कभी भी बफरिंग गैस समस्या ना आए पॉप अप जल्दी से खुले और ऐसा कोई भी काम नहीं करना जिससे की नेगेटिव इफेक्ट पड़े अगर कोई काम करते हो और तुम्हें मुझे उससे लगता है कि इस काम करने से जो थर्ड पार्टी का जो मतलब उसी में जो दूसरा तीसरा जो फीचर से उसमें कुछ गड़बड़ आ सकता है तो उसको पहले से थिंकिंग करके अच्छे से देखना और उसको भी साथ में ठीक करके चलना अब यह नहीं की यूजर बताया तभी करना ऐसा नहीं करना है यूजर बस कह दिया बस उसी हिसाब से करना है की एक काम करने से दूसरा अगर इफेक्ट होता है तो दूसरा काम को भी साथ में करके परफेक्ट रिजल्ट देना है और एक ही बार कंप्लीट काम करने के बाद रिजल्ट्स देना है।
- **अतिरिक्त स्थायी नियम (2026-12-14):** हर काम या अपडेट के बाद उत्तर में स्पष्ट रूप से बताना अनिवार्य है कि GitHub पर कौन-कौन सी फ़ाइलें बदलनी / अपडेट करनी हैं।

---

## 🔴 RED LIST — बार-बार होने वाली गंभीर समस्याएँ (ZERO REGRESSION MANDATE)

### 🚨 RED LIST #1 — Email Login Data Restore & PC PWA ↔ Mobile APK Real-Time Sync Failure
- **Recurrence Count (दोहराव संख्या):** `4` (पहले APK लॉगिन डेटा गायब हुआ → फिर Backup Restore क्लाउड सिंक छूटा → फिर PC PWA Email Login/Live Sync फेल → फिर 10–12 घंटे बाद मोनोलिथिक ~400KB Firestore सेव से दैनिक 40k राइट-यूनिट कोटा खत्म होकर सिंक रुकना)
- **मूल कारण:** (1) हर छोटे टास्क टिक पर पूरा मोनोलिथिक `studyData` (~200–500 KiB) सेव होने से प्रति सेव 200–500 Firebase Enterprise Write Units खर्च होकर 10–12 घंटे में 40,000 यूनिट/दिन की फ़्री सीमा खत्म हो जाना; (2) क्लाइंट में 3 ओवरलैपिंग पोलिंग टाइमर (`5s`, `10s`, ऑटो-पोल) चलना; (3) `handleAuthSuccess` व `/api/auth/login` में हॉट + कोल्ड दोनों क्लाउड स्टोर्स से पूर्ण ऑटो-रिकवरी न होना।
- **अनिवार्य रोकथाम नियम (हर अपडेट से पहले अनिवार्य जाँच):**
  1. रोज़ बदलने वाले हॉट डेटा (`dailyCompletions`, `otherTasks`, `clockData`, `studyAlerts`, `selectedRecruitments`, `rejectedRecruitments`) को छोटे हॉट डेल्टा डॉक्यूमेंट (`<20 KiB`) में सेव करें और भारी स्थिर डेटा (`subjects`, `studyHistory`, `backups`, `bookmarks`) केवल तभी लिखें जब उसका हैश वास्तव में बदले।
  2. क्लाइंट में 2.5s डिबाउंस कोलेसिंग + 1 यूनिफ़ाइड SSE-प्राइमरी सिंक इंजन रखें (SSE चालू रहने पर 0 अनावश्यक पोलिंग; ड्रॉप होने पर RAM-only `checkOnly=1`)।
  3. ईमेल लॉगिन पर हमेशा कैनोनिकल UID से हॉट + कोल्ड दोनों क्लाउड स्टोर्स मिलाकर पूरा डेटा ऑटो-हाइड्रेट करें और PC PWA ↔ APK लाइव सिंक को प्रैक्टिकली वेरिफ़ाई करें।
- **स्थिति:** ✅ `v2.19.0` में हॉट/कोल्ड डेल्टा आर्किटेक्चर व यूनिफ़ाइड SSE सिंक के साथ स्थायी फिक्स लागू।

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

---

## ❌ Mistake #9 — `v2.19.0` पहली डिलीवरी में ट्रांसलेशन की, Android Receiver मास्टर चेक, `add_private_job` Govt गार्ड और GitHub फ़ाइल सूची छूटना
- **दिनांक व समय:** `2026-12-14 • 21:25 PST (2026-12-15 • 10:55 IST)`
- **क्या गलती हुई:** पहली बार `v2.19.0` पूरा बताने पर (1) `public/app-2.js` के `ai_classmate` ट्रांसलेशन व `index.html` डेस्कटॉप साइडबार में `"AI ClassMate"` छूट गया था जिससे भाषा लागू होने पर नाम वापस बदल जाता; (2) `ReminderReceiver.kt` में `masterEnabled` चेक नहीं था; (3) `add_private_job` में Govt जॉब रोकने का सिमेट्रिक गार्ड नहीं था; (4) `verify-app-health.mjs` में नए `v2.19.0` MCP टूल्स के लाइव OAuth टेस्ट नहीं जुड़े थे; और (5) अंतिम उत्तर में GitHub पर अपडेट करने वाली फ़ाइलों की सूची नहीं दी गई थी।
- **साक्ष्य:** यूज़र द्वारा दोबारा 4–5x गहन क्रॉस-वेरिफ़िकेशन कराने व `npm run verify` + `npm run audit-app` चलाने पर पकड़ा गया।
- **रोकथाम नियम:** हर रीनेम के बाद `data-translate` डिक्शनरी व साइडबार ज़रूर जाँचें; हर Android मास्टर स्विच को `Scheduler` + `Receiver` दोनों में लागू करें; हर नए MCP टूल का लाइव User-Tier OAuth टेस्ट `verify-app-health.mjs` में जोड़ें; और हर उत्तर के अंत में बदली/जोड़ी/हटाई गई GitHub फ़ाइलों की पूरी सूची अनिवार्य रूप से दें।
- **स्थिति:** ✅ `v2.19.0` गहन ऑडिट में 100% फिक्स व लाइव सत्यापित।





## 📝 स्थायी नियम अतिरिक्त अपडेट (2026-12-23)
- **अधिकतम ऑटो-एक्ज़िक्यूशन + कम से कम यूज़र काम:** यूज़र को कोडिंग नहीं आती; इसलिए एजेंट जितना अधिकतम सुरक्षित काम (क्लीनअप, सिक्योरिटी, स्पीड, टेस्ट, Git commit और push जब अनुमति हो) खुद कर सके वो खुद करेगा। यूज़र के लिए केवल न्यूनतम ज़रूरी स्टेप्स (सरल हिंदी में, सीधे क्लिकेबल लिंक के साथ) देगा।
- **गलती-काउंटर नियम (Escalation):** हर गलती के सामने दोहराव संख्या (`Count`) रखें (`1 = 🟡 पीली`, `2 = 🟠 नारंगी`, `3+ = 🔴 रेड लिस्ट`)।

## 🏆 Wave 1–3 महा-शुद्धिकरण सारांश (2026-12-23 — `v2.19.0 b=2238`)
- **Wave 1 (`c4f991d`):** 15 मृत/डुप्लीकेट फ़ाइलें हटाई गईं (`nicon-512.png`, `package-1.json`, `github/`, `OneSignalSDKWorker.js`, `functions/src/index.ts`, 4 अप्रयुक्त Android drawables आदि); 6 भारी इमेज से **497 KB (76.7%)** बचत (`icon-512.png` अब सटीक `512×512`); **Tailwind Play CDN** हटाकर बिल्ड-टाइम Tailwind v4 CSS (`32.75 KB gzipped`) चालू; `Sortable`/`jsPDF`/`marked` लेज़ी-लोडेड; **7+ P0 सिक्योरिटी छेद बंद** (`POST /api/dev/keys/create` PIN फ़ॉलबैक व `devSessionVerified` बायपास खत्म, SMTP/Dev/Obs रूट्स `HttpOnly` Dev Session लॉक, पब्लिक Firestore में SMTP सीक्रेट लिखना बंद); `/api/check-exam-update` असली 6h-कैश्ड लाइव सर्च में बदला; Yenchat XSS सैनिटाइज़र + `AbortController` + असली `userId`; Android R8 `minifyEnabled/shrinkResources` चालू + `MIXED_CONTENT_NEVER_ALLOW` + `StudyTrackerApp` सिंगल-थ्रेड 30s थ्रॉटल + `LOCKED_BOOT_COMPLETED` हटाया।
- **Wave 2 (`ee3e2f9`):** `app-2.js` से **72 वर्ज़न (~198 KB raw UTF-8)** Changelog को `public/data/changelog.json` में लेज़ी-लोड किया; SSE-हेल्दी होने पर ओवरलैपिंग पोलिंग **0** (`mcpAutoRefresh`: `3s → 10s`); `app-4.js` से प्लेनटेक्स्ट Dev PIN सेव हटाया; `server.ts` में `process.env.PORT` फ़िक्स; 5 डुप्लीकेट Android `ic_launcher_round.png` (`161 KB`) हटाई गईं।
- **Wave 3 (`b=2238`):** 72 ब्लॉकिंग `alert()` पॉपअप्स को स्मूद नॉन-ब्लॉकिंग Toast (`window.__stNotifyAlert`) में बदला; Android Kotlin के सभी 3 `!!` नल-क्रैश फ़िक्स; `Content-Security-Policy-Report-Only` हेडर जोड़ा; कैश-बस्ट टैग `b=2238` पर अपडेट।

### Wave 4 (`v2.19.0 b=2239` — यूज़र के सभी 5 असली लाइव बग फ़िक्स + 10-वेव सीमा)
- **Email लॉगिन PC PWA ↔ Android APK डेटा मिसमैच फ़िक्स:** `POST /api/auth/sync-key` में `resolveDeterministicUserIdForEmailV217` + `resolveCanonicalLinkedUserId` जोड़ा; `public/app-4.js` (`handleAuthSuccess`) में सर्वर द्वारा लौटाया गया कैनोनिकल `syncKey` तुरंत `study_tracker_auth_user` में भी सेव होता है ताकि रिफ़्रेश पर दोनों डिवाइस अलग न हों!
- **नोटिफिकेशन समय पर + रिमाइंडर सिर्फ़ 1 बार + अलार्म साइड बटन बंद:**
  - `AlarmNotifier.kt`: 3 अलग चैनल (`classmate_reminders` = लूपिंग अलार्म, `study_reminder_oneshot` = सिर्फ़ 1 बार बजने वाला रिमाइंडर, `study_custom_tone_silent` = कस्टम टोन पर शून्य डबल-साउंड!)।
  - `ReminderReceiver.kt`: `tmr_*` ऑफ़िशियल क्लॉक टाइमर को मास्टर-टॉगल से बचाया; रिमाइंडर (`isAlarm=false`) को **1x** और अलार्म (`isAlarm=true`) को लूपिंग बनाया।
  - `AlarmActivity.kt`: **Volume Up / Volume Down / Mute / Power (`ACTION_SCREEN_OFF`) / Headset / Camera** साइड बटन दबाने पर अलार्म तुरंत बंद व डिसमिस!
  - `ReminderScheduler.kt`: रिमाइंडर व Snooze दोनों में Doze-proof `setAlarmClock` चालू ताकि समय पर 100% सटीक बजे!
- **स्थायी MCP रिवोक & 30-दिन निष्क्रियता + AI नियम:** `hydrateCompactRevocationIndexV223` कैश `45s → 5s`, OAuth `refresh_token` पर हमेशा `force=true` चेक, `/api/mcp-connection/terminate` व `sweepInactiveAiConnectionsV239` में तुरंत `persistCompactRevocationIndexV223()` क्लाउड सेव; `MCP_SERVER_INSTRUCTIONS_V229` में सबसे ऊपर **`RULE #0 (get_ai_instructions FIRST)`** जोड़ा।
- **स्मूथ ज़ीरो-फ्लैश रिफ़्रेश:** `index.html` से `html.st-booting main { opacity: 0; }` हटाया व टाइमर `250ms → 60ms` किया।
- **नया सीमित रोडमैप (कुल अधिकतम 10 वेव):** Wave 1–4 पूर्ण ✅; Wave 5 (`localStorage` 80→20 कीज़), Wave 6 (69 गायब HTML IDs + शेष `confirm`/`prompt`), Wave 7 (382 खाली `catch` की क्रमबद्ध सफ़ाई), Wave 8 (`server.ts` मॉड्यूलर拆分), Wave 9 (68 MCP → ~24 सुपर-टूल्स + Yenchat एक्शन), Wave 10 (फाइनल ग्रैंड ऑडिट व रिलीज़)।

### Wave 5 (`v2.19.0 b=2240` — असली मोबाइल फ़ोन जैसी अलार्म स्क्रीन + `localStorage` माइग्रेशन & IndexedDB बैकअप)
- **असली फ़ोन जैसी Android अलार्म स्क्रीन (`activity_alarm.xml` + 4 नए drawables):** `alarm_badge_bg.xml`, `alarm_card_bg.xml`, `alarm_snooze_pill.xml`, `alarm_stop_pill.xml` बनाए गए। अब अलार्म बजने पर ऊपर `Study Tracker • Alarm` बैज, बीच में बड़ा लाइव `TextClock` (`76sp` + AM/PM) व तारीख़ (`EEEE, d MMM`), साफ़ गोल कार्ड में समय/टाइटल/नोट्स, नीचे 4 Snooze पिल बटन (`5`, `10`, `15`, `30 min`), बड़ा लाल `Stop Alarm • बंद करें` बटन और `Volume या Power साइड बटन दबाकर भी बंद करें` संकेत दिखता है। सभी 8 व्यू IDs (`alarm_time`, `alarm_title`, `alarm_notes`, `btn_snooze5/10/15/30`, `btn_alarm_dismiss`) व सभी `@color`/`@string`/`@drawable` रेफ़रेंस 100% सत्यापित (`MISSING REFS: []`)।
- **`localStorage` डुप्लीकेट माइग्रेशन + सफ़ाई (`public/app-1.js`):** एक-बार सुरक्षित `migrateIfMissing()` जो पुराने डेटा (`studyTrackerData`, `study_tracker_data` → `pravejStudyTracker`), भाषा (`study_tracker_lang` → `studyTrackerLang`) और लॉगिन (`study_tracker_user_auth` → `study_tracker_auth_user`) को बिना किसी डेटा नुकसान के नए कैनोनिकल नाम पर ले जाता है (Quota एरर होने पर पुरानी कॉपी नहीं मिटेगी)।
- **हल्का Async IndexedDB बैकअप हेल्पर (`window.stBackupIDB`) + डायग्नोस्टिक (`window.__stStorageReport()`):** बड़े ऑफ़लाइन बैकअप/स्नैपशॉट रखने के लिए `study_tracker_idb_v1` KV स्टोर जोड़ा ताकि `localStorage` (5MB सीमा) कभी न भरे या ऐप न अटके।
- **गलत की-नाम (Typo) फ़िक्स (`public/app-2.js`):** `study_tracker_lang → studyTrackerLang` (`L4639`) और `study_tracker_user_auth → study_tracker_auth_user` (`L18759`, `resolveAuthenticatedSyncKeyV247`)।
- **कैश बस्ट:** `b=2239 → b=2240` (`public/sw.js`, `index.html`, `public/app-1.js`, `public/app-2.js`) — शून्य पुराने `b2239` टैग।

### Wave 6 (`v2.19.0 b=2241` — आधिकारिक ब्रांड रीनेम "AI Study Tracker" + सभी 17 `confirm`/`prompt` मॉडर्न In-App Modals में + 8 मृत HTML IDs सफ़ाई)
- **पूरे ऐप का ब्रांड नाम एकरूप (`AI Study Tracker` / `AI स्टडी ट्रैकर`):** `public/manifest.json`, `metadata.json`, `index.html`, `public/sw.js`, `public/app-1..4.js`, `public/clock-notify-engine.js`, `server.ts`, `AndroidManifest.xml`, `strings.xml`, `activity_alarm.xml`, `widget_clock.xml`, और सभी Kotlin यूज़र-फ़ेसिंग टेक्स्ट अपडेट किए गए (`AI AI` दोहराव `0`, तकनीकी IDs/package/URLs/regex 100% सुरक्षित)।
- **सभी 17 पुराने ब्लॉकिंग ब्राउज़र डायलॉग (`7 confirm()` + `10 prompt()`) → स्मूद In-App Modals:** `public/app-1.js` में `window.__stConfirmModal` और `window.__stPromptModal` जोड़े गए — Android WebView/PC पर डार्क/लाइट सपोर्ट, ESC/बाहर क्लिक पर रद्द, और **Gmail App Password / Account Password / Dev Mode PIN के लिए असली `type="password"` मास्किंग!** अब फ़्रंटएंड में **0** कच्चे `confirm()`/`prompt()` बचे हैं।
- **मृत HTML ID लुकअप सफ़ाई (`lint-ui`: `69 → 61`):** `particle-canvas` (+ मृत CSS व `initCanvas` कोड), `theme-toggle-btn`, `theme-toggle-btn-mobile`, `view-updates-btn-sidebar`, और पुराने मूव किए जा चुके `page-install` / `page-analytics` / `page-report` / `page-notes` फ़ॉलबैक हटाए गए।
- **कैश बस्ट:** `b=2240 → b=2241` (`public/sw.js`, `index.html`, `public/app-1.js`, `public/app-2.js`) — `0` पुराने टैग।

### Wave 7 (`v2.19.0 b=2242` — Google Play Protect हार्डनिंग + 824 खाली `catch` ब्लॉक्स की सुरक्षित लॉगर सफ़ाई)
- **Google Play Protect root-cause जांच व हार्डनिंग:**
  - `network_security_config.xml` (सख़्त HTTPS-only, `cleartextTrafficPermitted="false"`) + `AndroidManifest.xml` में `android:usesCleartextTraffic="false"` और `android:networkSecurityConfig` जोड़ा गया।
  - `app/build.gradle`: `versionCode 6 → 7`, `debuggable false` स्पष्ट रूप से लागू (`enableV1Signing = false`, `enableV2Signing = true`, `enableV3Signing = true`, `minifyEnabled true`, `shrinkResources true`)।
  - `WebAppActivity.kt`: `allowFileAccess = false`, `allowFileAccessFromFileURLs = false`, `allowUniversalAccessFromFileURLs = false`, `setGeolocationEnabled(false)` (फाइल अपलोड `onShowFileChooser` व ऑफ़लाइन कैश 100% सुरक्षित!)।
  - `.github/workflows/build-apps.yml`: नाम `AI Study Tracker`, `apksigner verify --verbose` को सख़्त (बिना `|| true`), आउटपुट `AIStudyTracker-Android-v2.19.0.apk`।
  - **असली root cause:** GitHub Secrets में `ANDROID_KEYSTORE_BASE64` अभी सेट नहीं (`0` secrets) — इसलिए हर बार अस्थायी debug key से APK साइन हो रही थी! (`PLAY_PROTECT_KEYSTORE_SETUP.md` को V2+V3 व सटीक नाम के साथ अपडेट किया गया।)
- **824 खाली `catch` ब्लॉक्स → सुरक्षित, शून्य-स्पैम लॉगिंग ट्रैकर:**
  - **Web JS + HTML `<script>` (`443`):** `public/app-1.js` में `window.__stLogSoftErr` (`window.__stSilencedErrCount`, अधिकतम 25 हालिया सॉफ्ट एरर रिंग बफ़र, `window.__ST_DEBUG_ERRORS__ = true` पर कंसोल लॉग)। `lint-ui` की खाली-catch चेतावनी **`382 → 0`**!
  - **Server (`227`):** `server.ts` में `logSoftServerErr` (`ST_DEBUG_ERRORS=1` पर कंसोल लॉग)।
  - **Android Kotlin (`154` / 18 फ़ाइलें):** नया `SafeLog.kt` (30-सेकंड थ्रॉटल वाला सुरक्षित `Log.w` लॉगर)।
- **कैश बस्ट:** `b=2241 → b=2242` (`0` पुराने टैग)।

### Wave 8 (`v2.19.0` — `server.ts` का पहला मॉड्यूलर विभाजन `server/*.ts` + हॉट-पाथ सिंक्रोनस डिस्क I/O समाप्ति)
- **4 नए साफ़ `server/` मॉड्यूल बनाए गए (`esbuild` से ऑटो-बंडल्ड, शून्य अतिरिक्त निर्भरता):**
  - `server/logger.ts`: `logSoftServerErr`, `getServerSoftErrStats`, `maskSecret`, `sanitizeString`।
  - `server/time.ts`: `TIMEZONE_IST`, `getIstDateStr`, `getIstTimeStr`, `getIstDateTimeStr`।
  - `server/static-cache.ts`: `resolveStaticCandidate` + `readTextAssetCached` (10s `mtime` TTL इन-मेमोरी कैश)।
  - `server/request-wal.ts`: `createBufferedWalWriter` (async बैच WAL राइटर — हर 1.5s या 20 लाइन पर नॉन-ब्लॉकिंग `fs.promises.appendFile`, शटडाउन पर `flush()`!)।
- **हॉट-पाथ सिंक्रोनस डिस्क I/O घटा (`86 → 71`, `-15` ब्लॉकिंग कॉल खत्म!):** `/manifest.json`, `/sw.js`, सभी आइकन रूट्स, `html-proxy`/SPA फ़ॉलबैक और हर रिक्वेस्ट पर चलने वाला `appendFileSync` अब कैश्ड/async हैं।
- **लाइव सर्वर स्मोक टेस्ट (`PORT=39888`):** `/api/version` (`200`), `/manifest.json` (`200`), `/sw.js` (`200`), `/icon-192.png` (`200`), `POST /api/dev/keys/create` बिना Auth (`401`)।
- **सत्यापन:** `tsc --noEmit` (`0`), `npm run build` PASS, `lint-ui` (`0 failed, 1 warning`), `contract-test` (`68/68`), `unit.test` (`16/16`)।

### Wave 9 (`v2.19.0 b=2243` — MCP 68-टूल पूर्ण ऑडिट + कैनोनिकल गाइड + Yenchat 1-क्लिक एक्शन बटन)
- **MCP 68-टूल ऑडिट (`0` डुप्लीकेट, `0` छूटे read-only टूल):** `MCP_TOOLS` (`68` टूल्स), `READ_ONLY_MCP_TOOLS_V228` (`34` read-only / `34` write — शून्य मिसमैच!), और `USER_TIER_TOOLS` (`9` केवल `[DEV-ONLY]` डायग्नोस्टिक टूल्स बाहर — 100% सुरक्षित!)।
- **नया `server/mcp-guide.ts`:** सभी 68 टूल्स को 6 साफ़ डोमेन समूहों में बाँटा (`canonicalToolGroups` को `get_ai_instructions` रिस्पॉन्स व `MCP_SERVER_INSTRUCTIONS_V229` दोनों में जोड़ा) — ताकि AI तुरंत सही मुख्य टूल चुने, बिना किसी पुराने AI क्लाइंट/टेस्ट को तोड़े!
- **Yenchat AI v2 अपग्रेड (`public/app-3.js`):** अब हर AI जवाब के नीचे 3 मोबाइल+PC रिस्पॉन्सिव 1-क्लिक बटन हैं:
  - `📝 Note` (इन-ऐप प्रॉम्प्ट से नाम पूछकर सीधे `data.personalNotes` में सुरक्षित HTML के साथ सेव + सिंक)
  - `✅ Task` (सीधे `data.otherTasks` + `enqueueAndVerifyOtherTask` में आज के टास्क के रूप में जोड़ता है + होम रिफ़्रेश)
  - `📋 Copy` (पहले से मौजूद, विश्वसनीय क्लिपबोर्ड कॉपी)
- **कैश बस्ट:** `b=2242 → b=2243` (`0` पुराने टैग)।

### Wave 10 (`v2.19.0-w10` — फ़ाइनल ग्रैंड ऑडिट, पहले-बनाम-बाद रिपोर्ट और रिलीज़)
- **संपूर्ण सत्यापन 100% PASS:** `40/40` Android XML वैध, `4/4` JSON वैध, `7/7` JS OK, `tsc --noEmit` (`0`), `npm run build` PASS (`Vite 968ms`, `esbuild 256ms`, Tailwind CSS `32.75 kB gzip`), `lint-ui` (`0 failed, 1 warning`, `0` empty catches), `contract-test` (`68/68`), `unit.test` (`16/16`)।
- **लाइव सर्वर सिक्योरिटी मैट्रिक्स (`PORT=39890`):** सभी `7/7` पब्लिक रूट्स `200`, `CSP-Report-Only` हेडर लाइव, सभी `8/8` जाँचे गए प्रोटेक्टेड रूट्स बिना Auth `401` (`POST /api/dev/diagnostics` पुष्टि की गई)।
- **ग्लोबल स्वच्छता:** `0` डबल `AI AI` ब्रांडिंग, `0` कच्चे `alert()`/`confirm()`/`prompt()`, `0` पुराने `b2237..b2242` टैग, `0` प्लेनटेक्स्ट `'1969'` लीक, `5` नए साफ़ `server/` मॉड्यूल, सिंक्रोनस डिस्क I/O `86 → 71`, `5` लगातार सफल Android APK CI बिल्ड्स (`Wave 3–7`)।
- **रिलीज़ टैग:** `v2.19.0-w10` (आधिकारिक GitHub Release Android APK ऑटो-बिल्ड)।

### v2.19.1 (`b=2244` — स्थायी Release Keystore + PDF स्टाइल Alarm/Swipe UI + 20-मिनट Pre-Alarm लाइव काउंटडाउन + डिफ़ॉल्ट Alarm/Reminder टोन)
- **स्थायी GitHub Release Keystore सक्रिय (`2054` तक वैध, `SHA-256: A5:C8:48:13:87:80:55:E1:EF:17:B4:60:C0:E8:2C:32:D9:4D:8F:F0:D8:B7:51:7B:63:AF:09:1F:FA:AD:96:E3`):** चारों सीक्रेट (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) GitHub में सुरक्षित सेट — अब 1 बार पुराने debug ऐप को हटाकर नया डालने के बाद **हर भविष्य का अपडेट बिना डिलीट किए सीधा 1-टैप Update होगा!** (`versionCode 7 → 8`, `versionName "2.19.1"`।)
- **असली स्वाइप-टू-स्नूज़/डिसमिस अलार्म स्क्रीन (`AlarmActivity.kt` + `activity_alarm.xml` + 6 नए drawables):** रेफ़रेंस PDF (पेज 2, 3, 5, 6) के अनुसार डार्क ग्रेडिएंट, बड़ा `68sp` समय + तारीख़, बीच में एग्ज़ैक्ट अलार्म लेबल, पल्सिंग/ब्लिंकिंग हेलो रिंग वाला गोल बटन — **बाईं ओर स्वाइप = स्नूज़ (`Zzz`)**, **दाईं ओर स्वाइप = बंद (`⏰̸`)**, और Volume/Power साइड बटन से भी तुरंत बंद!
- **20-मिनट पहले लाइव काउंटडाउन नोटिफिकेशन (`AlarmNotifier.kt`, `ReminderReceiver.kt`, `AlarmActionReceiver.kt`, `SmartNotificationEngine.kt`):** शांत `study_pre_alarm_live` चैनल पर `setUsesChronometer(true).setChronometerCountDown(true)` और `अभी बंद करें` बटन (जो उस एक अलार्म को तुरंत कैंसल करता है)। रिमाइंडर नोटिफिकेशन का टेक्स्ट भी छोटा व सटीक किया गया।
- **वेब Official Clock UI (`public/clock-notify-engine.js` — टैब ऊपर ही, `World Clock` नहीं!):** टूटे हुए `Next:` पिल को साफ़ centered **`Ring in X hours Y minutes`** बैनर में बदला; Vivo PDF स्टाइल कार्ड (`#5D5F9C` एक्सेंट + गोल `+` FAB + `⋮` सेटिंग्स); रिपीटिंग अलार्म बंद करने पर **PDF पेज 17 शीट (`केवल <Date> के लिए बंद करें` / `सभी दोहराए जाने वाले अलार्म बंद करें`)**; एक बार वाले अलार्म के लिए **`Delete after alarm is turned off`** टॉगल; और Settings में अलग-अलग **`Default Alarm Ringtone`** + **`Default Reminder Tone`** + **Pre-Alarm `20m` टॉगल**!
- **सत्यापन:** `46/46` Android XML वैध, सभी `11/11` `R.id` व `6/6` drawables सत्यापित, `7/7` JS OK, `tsc --noEmit` (`0`), `npm run build` PASS, `lint-ui` (`0 failed, 1 warning`), `contract-test` (`68/68`), `unit.test` (`16/16`)। GitHub Release CI `#51576167478` व `#51576163374` **success ✅** (`AIStudyTracker-Android-v2.19.0.apk`, `1.11 MB`)।

---

## ❌ Mistake #13 (`M-13`) — Wave 2 में `study_tracker_seen_build_v2122` को `staleKeys` में डालकर हर रिफ़्रेश पर "What's New" पॉपअप दोबारा चालू कर देना
- **दिनांक व समय:** `2026-12-24`
- **Count:** `1` (`🟡 पीली सूची`)
- **क्या गलती हुई:** Wave 2 की `localStorage` सफ़ाई में `study_tracker_seen_build_v2122` को बिना पूरे रिपो में `rg` किए `staleKeys` (`public/app-1.js`) में डाल दिया गया, जबकि `public/app-2.js:2643` उसी key से जाँचता था कि यूज़र ने पॉपअप देख लिया या नहीं — इसलिए हर रिफ़्रेश पर What's New पॉपअप बार-बार खुलता था!
- **रोकथाम नियम:** किसी भी `localStorage` key को `staleKeys`/delete सूची में जोड़ने से पहले पूरे रिपो में `rg` करके पक्का करें कि कहीं भी उसे पढ़ा नहीं जा रहा।
- **स्थिति:** ✅ `v2.19.2 (b=2245)` में जड़ से ठीक (`staleKeys` से हटाया + `checkAppUpdate` अब एकल `seenVersion === CURRENT_APP_VERSION` देखता है) और लाइव ब्राउज़र रीलोड टेस्ट सत्यापित (`repeatAfterReload: false`)।

### v2.19.2 (`b=2245` — Exact PDF Clock UI + Instant Inline SVG Bottom Nav + Single-Line Splash + Fixed What's New Popup & Contrast)
- **PDF रेफ़रेंस (`alarm-nltg05.pdf`, 17 पेज) जैसा सटीक Clock UI (`public/clock-notify-engine.js`):**
  - हल्का लैवेंडर `#F0F1F8` (और डार्क मोड `#0B0E1A`) कार्ड डिज़ाइन, साफ़ सफ़ेद गोल अलार्म/रिमाइंडर कार्ड, `Ring in X hours Y minutes`, होलो-रिंग `#5D5F9C` टॉगल, बीच में गोल `+` बटन, `⋮` (Edit/Settings) मेन्यू।
  - `Stopwatch` स्प्लिट-कलर `00:00.00`, `Timer` (`Running` + `Frequently used timers` + `Add`), `Edit Alarm` (`✕ | Edit Alarm | ✓`, चौड़ा `max-w-[280px]` `#st-alarm-time` ताकि `AM` व आइकन न चिपकें), और `Dismiss once / repeated` बॉटम शीट।
  - **सभी 5 टैब ऊपर ही रखे गए (`World Clock` नहीं!)** — `360px` मोबाइल पर `...` कटना बंद करने के लिए कॉम्पैक्ट मोबाइल लेबल (`Alarms`, `Remind`, `Timer`, `Watch`, `Settings` / हिंदी `अलार्म`, `रिमाइंडर`, `टाइमर`, `स्टॉपवॉच`, `सेटिंग`)!
  - लाइव हीरो क्लॉक की रुकी हुई सेकंड्स वाली गलती ठीक (`st-clock-hero-time` → `st-clock-live-time`) और `Mon–Sat` / `Weekdays` संक्षिप्त रिपीट बैज (`public/app-1.js` + `public/clock-notify-engine.js`)।
- **रिफ़्रेश पर खाली बॉटम नेव आइकन फ़िक्स (`index.html`):** `#mobile-bottom-nav` के सभी 10 आइकन को CDN `lucide.min.js` पर निर्भर रखने की बजाय सीधे इनलाइन `<svg>` कर दिया — 0ms में तुरंत साफ़ दिखते हैं!
- **What's New पॉपअप दोबारा न आना + सफ़ेद-पर-सफ़ेद कॉन्ट्रास्ट फ़िक्स (`public/app-1.js`, `public/app-2.js`, `index.html`):** `.modal-backdrop > div` के `!important` सफ़ेद बैकग्राउंड ने लाइट मोड में पॉपअप का गहरा नीला ग्रेडिएंट ढँक दिया था — उच्च-विशिष्टता `!important` नियम जोड़कर लाइट व डार्क दोनों मोड में सफ़ेद हेडिंग व स्पष्ट बुलेट्स पक्के किए।
- **इंट्रो स्प्लैश `AI Study Tracker` सिंगल-लाइन फ़िक्स (`index.html`):** `.splash-title` को `font-size: clamp(1.45rem, 6.8vw, 2.5rem); line-height: 1.15; white-space: nowrap; max-width: 94vw;` किया ताकि `320px–360px` मोबाइल पर भी नाम 1 ही सीधी लाइन में रहे।
- **कैश बस्ट व सत्यापन:** `b=2244 → b=2245` (`0` पुराने टैग); `node --check` PASS, `npm run build` (`Vite 1.10s`, `esbuild 238ms`, CSS `33.47 kB gzip`), `lint-ui` (`0 failed, 1 warning`), `contract-test` (`68/68`), `unit.test` (`16/16`), तथा `360×800` लाइव ब्राउज़र QA (`final_step_54.png`) में **0** टैब ट्रंकेशन, **0** क्षैतिज ओवरफ़्लो, **0** कंसोल एरर, `सुबह पांच बजे, Mon–Sat` साफ़ रेंडर, और सभी बॉटम SVG आइकन तुरंत लोड! (कोई Android Kotlin/XML बदलाव नहीं, इसलिए `v2.19.1` ही नवीनतम साइन्ड APK रिलीज़ है।)

### v2.19.3 (`b=2246` — Career Auto-Hide Header + Fullscreen Sort + Sector Tab Counts + AI Updates All Fix + Real-Time Sync M-01 Hardening + PDF-Style Study Alerts)
- **Career पेज ऑटो-हाइड हेडर (PC + Mobile):** नीचे स्क्रॉल करते ही `body.career-scroll-compact` के ज़रिए `<header>` और `#career-page-title-bar` स्मूद छुप जाते हैं, ताकि बिना `Fullscreen` दबाए बड़ी स्क्रीन मिले। **`Government Jobs | Private Jobs` पट्टी (`#career-sector-switcher-bar`) ऊपर चिपकी रहती है** और `फुल स्क्रीन` बटन सुरक्षित है।
- **Career Fullscreen Sort + सेलेक्टर फ़िक्स (`public/app-2.js`, `index.html`):** `#career-main-card` ID जोड़ा गया (पहले गलत `.flex-1` सेलेक्टर से केवल `#exams-list-container` फ़ुलस्क्रीन होता था!) और `buildCareerFullscreenSortSelectHTML()` के ज़रिए दोनों Fullscreen टॉप बार में सिंक्ड Sort ड्रॉपडाउन जोड़ा गया।
- **Career `Govt Jobs` / `Private Jobs` सटीक बैज काउंट (`public/app-2.js`):** पहले हमेशा `st.sectorTotals` (कुल गिनती) दिखती थी; अब **सक्रिय साइडबार फ़िल्टर टैब** (`currentExamFilter` — जैसे `Selected`, `Rejected`, `Upcoming`) की सटीक संख्या दिखती है (टूलटिप में Total)।
- **`AI Updates All` पैनल फ़िक्स (शून्य अतिरिक्त बटन!):** अब `data.exams` के अलावा `data.otherTasks` (Govt+Private Recruitment), `data.selectedRecruitments`, और `data.rejectedRecruitments` सभी को मिलाकर नए-से-पुराने क्रम में सुरक्षित HTML, `Official Link`, और सही `Open` बटन (स्पेस-पैडेड ID बग हटाया!) के साथ दिखाता है।
- **रियल-टाइम सिंक हार्डनिंग (`M-01` — `Count: 5`, `public/app-4.js`):** `connectSseWhenOnline` व `executeAutoSafePullFromMcpV305` में `__resolveLiveCanonicalSyncUidV219` जोड़ा ताकि वेरिफ़ाइड अकाउंट `syncKey` हमेशा पुराने `study_tracker_mcp_user_id` से ऊपर रहे; पेंडिंग सेव के दौरान आए रिमोट SSE पुश पर **3s ऑटो-रिट्राई** जोड़ा।
- **Study Alerts (`#page-classmate`) PDF जैसा साफ़ लैवेंडर + सफ़ेद गोल कार्ड लेआउट (`index.html`):** PC + Mobile और लाइट/डार्क दोनों मोड में साफ़ `#F0F1F8`/`#0B0E1A` कंटेनर, `22px` सफ़ेद कार्ड, `#5D5F9C` गोल `+` बटन और संतुलित कार्ड स्पेसिंग — सभी पुराने ऑप्शन सुरक्षित।
- **सत्यापन (`b=2246`):** `node --check` (4/4 PASS), `npm run build` (`Vite 1.28s`, `esbuild 296ms`, CSS `33.50 kB gzip`), `lint-ui` (`0 failed, 1 warning`, `701` IDs), `contract-test` (`68/68`), `unit.test` (`16/16`)।


