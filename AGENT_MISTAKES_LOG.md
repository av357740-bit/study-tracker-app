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
- **Recurrence Count (दोहराव संख्या):** `5` (पहले APK लॉगिन डेटा गायब हुआ → फिर Backup Restore क्लाउड सिंक छूटा → फिर PC PWA Email Login/Live Sync फेल → फिर 10–12 घंटे बाद कोटा खत्म → फिर `v2.19.1` में 30–50 घंटे बाद PC↔Mobile सिंक रुकना)
- **मूल कारण:** (1) `writeHotDeltaDocV219` ने `deltaJson` को बिना GZIP के स्टोर किया (`firestoreRestSetDoc` केवल `studyData` फील्ड को GZIP करता था), जिससे हर डेल्टा राइट 10–15x महंगा पड़ता रहा; (2) 45-मिनट बाद पूरा कोल्ड डॉक्यूमेंट री-राइट होता था; (3) `googleRealQuotaExhausted` फ्लैग से `readHotDeltaDocV219` और `canUseHotDeltaOnlyV219` अनिश्चितकाल के लिए रुक जाते थे; (4) `verified: false` के बाद `__pendingSave=true` अटकने से `performCloudSync` रिमोट पुल ही बंद कर देता था।
- **अनिवार्य रोकथाम नियम (हर अपडेट से पहले अनिवार्य जाँच):**
  1. हर `hot_delta_v219` `deltaJson` को `GZ_B64_V219:` GZIP से कम्प्रेस करें और कोल्ड TTL `>= 12 घंटे` रखें।
  2. किसी भी कोटा लैच में सुरक्षित हाफ-ओपन रिकवरी प्रोब रखें — रीड/डेल्टा को कभी स्थायी रूप से न रोकें।
  3. क्लाइंट में अटके `__pendingSave`/`__pushFailed` पर रिमोट पुल कभी न रोकें क्योंकि `__mergeCloudIntoLocal` टॉमबस्टोन-सुरक्षित मर्ज करता है।
- **स्थिति:** ✅ `v2.19.2 (b=2239)` में GZIP `deltaJson`, 12h कोल्ड TTL, हाफ-ओपन रिकवरी प्रोब और अनब्लॉक्ड पुल के साथ स्थायी फिक्स लागू।

---

### 🚨 RED LIST #2 — Postponed Chapter अगले रूटीन दिन वापस न आना और हमेशा Chapter 1 चुना जाना
- **Recurrence Count (दोहराव संख्या):** `2` (पहले `v2.18.37` में Priority 1 डाला गया → फिर `v2.19.3 (b=2241)` तक फिर टूटा)
- **मूल कारण:**
  1. `public/app-2.js` (`getOrGenerateDailyPlan`) में अगर किसी सब्जेक्ट का कोई नॉन-पोस्टपोंड चैप्टर (`plan.tasks[subjectId]`) पहले से मौजूद था, तो कोड `else { return; }` करके **सीधे Priority 1 (`postponedChapters`) को स्किप** कर देता था।
  2. `server.ts` (`mergeStudyData`) और `public/app-4.js` (`mergeList`) में केवल `status !== 'Postpone'` जाँचा गया (`'Postponed'` छूट गया), और पुराने `'Not Started'` स्नैपशॉट के मामूली `updatedAt` बंप से `'Postpone'` मिटकर `Not Started` हो जाता था, जिससे `postponedChapters` फ़िल्टर उसे स्थायी हटा देता था।
  3. तीनों जगह (`public/app-2.js:13125`, `server.ts:4048`, `server.ts:4282`) `availableChapters[0]` हार्डकोडेड था — इसलिए हमेशा **Chapter 1** ही आता था!
- **अनिवार्य रोकथाम नियम:**
  1. `getOrGenerateDailyPlan` में कोई भी नॉन-पोस्टपोंड स्लॉट रखने से **पहले** पिछले दिन का कोई भी `postponedChapters` (ID या नाम से) जाँचकर **हमेशा पहले लागू** करें व सटीक `postponeNote` सुरक्षित रखें।
  2. क्लाइंट व सर्वर मर्ज में `Postpone`/`Postponed` दोनों संभालें और बिना नए `explicitlyUndoneAt > postponedAt` या `completedAt > postponedAt` के कभी `Postpone` → `Not Started` न करें।
  3. जब कोई Postponed चैप्टर न हो, तो `[0]` की जगह `dateStr + '|' + subjectId` सीडेड रैंडम पिकर इस्तेमाल करें ताकि हर दिन व सब्जेक्ट पर विविध चैप्टर आए और PC↔Phone समान रहें।
- **स्थिति:** ✅ `v2.19.3 (b=2242)` में स्थायी फिक्स व लाइव VM परीक्षण से सत्यापित।

---

### 🚨 RED LIST #3 — Clock पेज 3 बार पुराने लेआउट में फँसना (Same-Build Service Worker Cache Lock) + Tailwind CDN `darkMode: 'class'` मिसिंग
- **Recurrence Count (दोहराव संख्या):** `3` (Mistake #18 → #19 → #20 — हर बार नया कोड होने के बावजूद Canvas पर पुराना Clock दिखा)
- **मूल कारण:**
  1. `public/clock-notify-engine.js` तीन बार रीराइट करने पर भी `CACHE_NAME = 'study-tracker-shell-v2.19.6-b2245'` और `?v=2.19.6&b=2245` **नहीं बढ़ाया गया**। `public/sw.js` के `Cache-First` ने यूज़र के Canvas ब्राउज़र को हमेशा पहली पुरानी कैश्ड फ़ाइल लौटाई, जबकि फ्रेश हेडलेस टेस्ट ने नया लेआउट दिखाया।
  2. `app-2.js` के `/api/version` चेक में केवल `version` देखा गया, `buildId` नहीं।
  3. `index.html` में `cdn.tailwindcss.com` के बाद `tailwind.config = { darkMode: 'class' }` न होने से Light-OS डिवाइस पर Dark Mode टॉगल करने पर `dark:*` Tailwind क्लासें सफेद रह जाती थीं।
- **अनिवार्य रोकथाम नियम:**
  1. `public/*.js` या `index.html` के हर बदलाव के साथ **अनिवार्य रूप से** `ST_APP_VERSION`, `ST_BUILD_ID`, `CACHE_NAME`, और सभी `?v=...&b=...` को नया नंबर दें (`sw.js` में `v=` + `b=` दोनों अनिवार्य)।
  2. `app-2.js` में `version` और `buildId` दोनों के मिसमैच पर पुराना कैश स्वतः डिलीट कराएँ।
  3. `index.html` में `<script>window.tailwind = window.tailwind || {}; window.tailwind.config = { darkMode: 'class' };</script>` हमेशा रखें और PC + Mobile **दोनों** के Dark व Light मोड स्क्रीनशॉट `view_file` से स्वयं जाँचें।
- **स्थिति:** ✅ `v2.19.7 (b=2246)` में स्थायी फिक्स, पॉइज़न-कैश-पर्ज टेस्ट व PC+Mobile Dark/Light स्क्रीनशॉट से सत्यापित।

---

### 🚨 RED LIST #4 — Selected/Rejected भर्तियों का अपने-आप Upcoming Recruitment में वापस आ जाना
- **Recurrence Count (दोहराव संख्या):** `3` (Mistake #12 → Mistake #17/#18 → Mistake #28 — यूज़र द्वारा Upcoming खाली करके Selected/Rejected में भेजने के बाद भी भर्तियाँ वापस Upcoming में लौटती रहीं)
- **पिछली दो कोशिशें जो अधूरी रहीं:**
  - `Mistake #12 (2026-12-25)`: केवल `filterNotDeletedTriage` में `.triage` अपवाद जोड़ा गया; `hot_delta`, `prune`, `writeShield`, `shrinkGuard` और `MCP duplicate guards` अनछुए रहे।
  - `Mistake #17/#18 (2026-12-29)`: केवल क्लाइंट `app-1.js` में टॉमबस्टोन मर्ज का क्रम ठीक हुआ और `compactTombstones` `350/150` तक बढ़ाया गया; सर्वर `applyHotDeltaOverlayV219` अब भी पुराने क्रम में था और 37 `examform`/`privjob` टॉमबस्टोन `generalTombs` (कैप 150) में कट रहे थे!
- **इस बार मिले 7 असली मूल कारण (Mistake #28 में स्थायी ठीक):**
  1. `server.ts` (`applyHotDeltaOverlayV219`): `hotDelta.tombstones` मर्ज करने से **पहले** `docData.otherTasks` + `hotDelta.otherTasks` का यूनियन कर रहा था और **कोई टॉमबस्टोन फ़िल्टर नहीं** लगाता था — जिससे पुराने कोल्ड डॉक की हर हटाई/ट्रायेज भर्ती ज़िंदा हो जाती थी।
  2. `server.ts` (`pruneAndNormalizeTriageListsV242`): केवल `selectedItems.length > 0 || rejectedItems.length > 0` होने पर ही `otherTasks` प्रून करता था और `studyData.tombstones` (`.triage`, `rec_title_`, `tId`) कभी जाँचता नहीं था।
  3. `server.ts` (`buildHotDeltaPayloadV219` → `compactTombstones`): `rec_title_`, `examform-`, `privjob-`, `type==='recruitment'` को `generalTombs` (150 कैप) में डालता था (असली खाते में 516 सामान्य टॉमबस्टोन हैं, इसलिए 366 कट जाते थे!)।
  4. `server.ts` (`enforceRecruitmentWriteShieldV291`): `baseData.otherTasks` से हटाई गई भर्ती को बिना `targetData.selectedRecruitments`/`rejectedRecruitments` देखे वापस `targetData.otherTasks` में डाल देता था।
  5. `server.ts` (`passesShrinkGuard`) व `public/app-4.js` (`__shrinkGuard`): Selected/Rejected में मूव हुई भर्तियों को भी "गायब हुई भर्ती" गिनकर सेव/पुल ब्लॉक कर देते थे जब यूज़र Upcoming खाली करता था।
  6. `server.ts` (`add_upcoming_exam_form` / `add_private_job`): `allowDuplicate`/`force` से `selected_recruitments` चेक बाईपास होता था; `add_private_job` फ़ज़ी नाम मिलान नहीं करता था।
  7. `public/app-2.js` (`executeRecruitmentTriageV242`) व `server.ts` (`manage_selected_rejected_recruitments`): `deletedAt: now - 1` लिखते थे, जिससे `now` वाले पुराने अपलोड इसे ओवरराइड कर सकते थे।
- **अनिवार्य रोकथाम नियम:** (1) `hot_delta` में हमेशा **पहले** टॉमबस्टोन मर्ज करें, फिर `otherTasks` फ़िल्टर करें और अंत में बिना शर्त प्रून चलाएँ; (2) सभी `rec_title_`/`examform-`/`privjob-`/`recruitment` टॉमबस्टोन `criticalTombs` (600 कैप) में रखें; (3) `writeShield` व `shrinkGuard` में हमेशा `selectedRecruitments`/`rejectedRecruitments` + `.triage` टॉमबस्टोन को वैध मूव मानें; (4) ट्रायेज सोर्स टॉमबस्टोन में हमेशा `deletedAt: now` (न कि `now - 1`) लिखें; (5) Upcoming खाली (6→0) + स्टेल री-पोस्ट + MCP फ़ज़ी/फोर्स डुप्लीकेट टेस्ट हर बार अनिवार्य।
- **स्थिति:** ✅ `server.ts`, `public/app-2.js`, `public/app-4.js` में स्थायी फिक्स लागू व लाइव E2E सत्यापित।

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

---

## ❌ Mistake #10 — `__mergeCloudIntoLocal` और `applyHotDeltaOverlayV219` में `clockData` टॉमबस्टोन-मर्ज न होना (डिलीट/बंद अलार्म वापस आना)
- **दिनांक व समय:** `2026-12-25 • 06:35 PST`
- **क्या गलती हुई:** क्लाइंट के `__mergeCloudIntoLocal` में `clockData` और `classMate` का कोई मर्ज लॉजिक नहीं था (`Object.assign({}, data, incoming)` पुराने क्लाउड डेटा से लोकल डिलीट/बंद किए अलार्म को ओवरराइट कर देता था), `applyHotDeltaOverlayV219` भी `deletedIds` यूनियन किए बिना ओवरराइट करता था, और Android `SmartNotificationEngine.kt` भी `deletedIds`/`tombstones` फ़िल्टर नहीं करता था।
- **रोकथाम नियम:** हर नई कलेक्शन (`clockData`, `classMate`, आदि) जोड़ते समय सर्वर `mergeStudyData`, `applyHotDeltaOverlayV219`, क्लाइंट `__mergeCloudIntoLocal`, `hasRemoteNewerOrMissingItems`, और Android शेड्यूलर — पाँचों जगह टॉमबस्टोन + `updatedAt` यूनियन मर्ज अनिवार्य है।
- **स्थिति:** ✅ `v2.19.2 (b=2239)` / Android `v8 (2.19.2)` में स्थायी फिक्स व Node VM परीक्षण से सत्यापित।

---

## ❌ Mistake #11 — `v2.19.2` गहन क्रॉस-ऑडिट में पकड़े गए 8 असली गैप्स (Study Alert Toggle-Off Delete बग सहित)
- **दिनांक व समय:** `2026-12-25 • 06:43 PST`
- **क्या गलती हुई:** पहली `v2.19.2` डिलीवरी में (1) `toggleClassMateReminderEnabled` बंद करते समय `"delete"` भेजता था जिससे `/api/classmate/reminders` अलर्ट को **स्थायी डिलीट + टॉमबस्टोन** कर देता था; (2) `performCloudSync` के `wroteWhileFetching` में raw `__pendingSave` अभी भी रिमोट पुल रोक रहा था; (3) `server.ts` coalesce कॉलबैक में अभी भी पुराना `45m` TTL और uncompressed साइज़ चेक था; (4) Long-press पर `suppressClickUntil` नहीं था (रिलीज़ पर कार्ड तुरंत deselect हो जाता); (5) Timer `reset`/`complete` पर सेकंड (`00:00:30` → `01:00`) खो जाते थे; (6) `cmToggleSelectAllV2192` गलत फ़िल्टर लेता था और `cm-modal-quick-actions` Delete/Skip पर मॉडल बंद नहीं करता था; (7) पेज बदलने पर मल्टी-सिलेक्ट बॉटम बार चिपका रहता था; (8) Android `nextClockWidgetSummary` टॉमबस्टोन फ़िल्टर नहीं करता था।
- **रोकथाम नियम:** हर एक्शन (`toggle`, `reset`, `delete`, `coalesce`, `page switch`, `widget`) का एंड-टू-एंड सर्वर+क्लाइंट+Android लाइव कोड ट्रेस और फ़ंक्शनल टेस्ट अनिवार्य है — केवल पहली हैप्पी-पाथ जाँच पर्याप्त नहीं।
- **स्थिति:** ✅ सभी 8 गैप्स फिक्स व प्रैक्टिकल/लाइव टेस्ट से सत्यापित।

---

## ❌ Mistake #12 — Select/Reject करने पर सभी भर्तियाँ Selected/Rejected लिस्ट से गायब हो जाना (Source Tombstone Collision)
- **दिनांक व समय:** `2026-12-25 • 06:49 PST`
- **क्या गलती हुई:** `executeRecruitmentTriageV242` (`public/app-2.js`) और MCP हैंडलर (`server.ts`) ने `entry.id = task.id`, `entry.updatedAt = now` और `tombstones[task.id] = { deleted: true, triage: listType, deletedAt: now }` सेव किया; फिर `__mergeCloudIntoLocal` के `filterNotDeletedTriage` (`public/app-4.js`) ने `tombstones[tid]` (बिना `.triage` जाँचे) देखकर `now >= now` पर **हर Selected/Rejected एंट्री को डिलीट मानकर गिरा दिया**। साथ ही एक्सपायर `lastDate` पर भी झूठा सक्सेस टोस्ट दिख रहा था।
- **रोकथाम नियम:** ट्राईएज आइटम की डिलीट जाँच हमेशा केवल `triage_` प्रीफ़िक्स्ड टॉमबस्टोन (या `!tb.triage`) पर ही करें, कभी भी `.triage` मार्क वाले सोर्स `otherTasks` टॉमबस्टोन से Selected/Rejected आइटम न हटाएँ।
- **स्थिति:** ✅ `public/app-4.js`, `public/app-2.js`, `public/app-1.js`, `server.ts` में फिक्स व प्रैक्टिकल सिंक टेस्ट से सत्यापित।

---

## ❌ Mistake #13 — PC→फ़ोन अलार्म डिलीट सिंक चूकना, मोबाइल बॉटम नेव के नीचे Delete बार छुपना, और Exam पेज स्क्रॉल झिलमिलाहट
- **दिनांक व समय:** `2026-12-25 • 07:20 PST`
- **क्या गलती हुई:** (1) `computeCollectionHashesV280` व `PAGE_COLLECTION_DEPS` (`public/app-1.js`) में `clock` कलेक्शन नहीं था, `syncFromCloud()` नहीं चलता था, और `executeAutoSafePullFromMcpV305` / `checkServerMcpAutoSyncFlagV305` / `__stCheckLiveDeltaOnceV248` अभी भी पुराने `__pendingSave` पर पुल रोक देते थे — इसलिए PC से डिलीट अलार्म फ़ोन में डिलीट नहीं हुआ; (2) `.st-oneui-select-bottombar` का `z-index: 95` था जबकि `#mobile-bottom-nav` `z-index: 99999` है — इसलिए मोबाइल पर Delete बटन पूरा छुप गया, और Clock Reminders टैब पर long-press वायर नहीं था; (3) `initCareerScrollCollapseV2191` में `main`/`window` एक ही `lastMainY` साझा करते थे और animated `max-height` + `backdrop-filter: blur(8px)` के कारण scroll-height feedback loop बनकर Exam पेज लगातार झिलमिलाता था, साथ ही कार्ड्स पर `animate-pulse` व hidden `animate-spin` चल रहे थे।
- **रोकथाम नियम:** हर फिक्स्ड ओवरले बार का `z-index` `#mobile-bottom-nav (99999)` से ऊपर रखें और यूज़र के अनुसार TOP बार में Delete रखें; हर नई सिंक कलेक्शन (`clock`) को `computeCollectionHashesV280` + `PAGE_COLLECTION_DEPS` + `delta_sync` + `syncFromCloud` चारों में जोड़ें; और किसी भी scroll-collapsing हेडर में अलग-अलग `lastY`, cooldown lock व `backdrop-filter: none` अनिवार्य रखें।
- **स्थिति:** ✅ `v2.19.3 (b=2240)` / Android `v9 (2.19.3)` में फिक्स।

---

## ❌ Mistake #14 — मोबाइल पर `.task-list-item` की `max-height: 150px` से Postponed नोट अगले कार्ड पर ओवरलैप होना
- **दिनांक व समय:** `2026-12-25 • 07:55 PST`
- **क्या गलती हुई:** `index.html` में `.task-list-item` पर `max-height: 150px` लगा था (बिना `overflow: hidden`), इसलिए मोबाइल पर लंबा चैप्टर नाम + `⏸️ Postponed` बैज + भारी नोट बैनर `150px` पार करके सीधे अगले कार्ड (`1. अर्थशास्त्र`) के ऊपर छप गया ("खिचड़ी")।
- **साक्ष्य:** यूज़र स्क्रीनशॉट `/public/assets/aistudio/image_f5de826d.png`।
- **रोकथाम नियम:** किसी भी डायनेमिक कार्ड (`li`) पर छोटा फिक्स्ड `max-height` न रखें (`max-height: 1200px; height: auto;`), और `flex` बच्चों पर `min-w-0` + `flex-shrink-0` व कॉम्पैक्ट `line-clamp-2` नोट पट्टी रखें ताकि मोबाइल व PC दोनों पर कभी ओवरलैप न हो।
- **स्थिति:** ✅ `v2.19.3 (b=2241)` में फिक्स व सत्यापित।

---

## ❌ Mistake #15 — Career Full-Screen में सभी हेडर/बॉटम नेव दिखना और PC पर Half-Screen स्क्रॉल गैप
- **दिनांक व समय:** `2026-12-27 • 04:22 PST`
- **क्या गलती हुई:** Career Full-Screen मोड में `#career-right-panel` का `z-index: 9999` `#mobile-bottom-nav (99999)` से नीचे था, सभी ऊपरी हेडर/सर्च/AI स्ट्रिप खुले रहते थे और दो `Close` बटन दिखते थे; PC पर `md:h-[calc(100vh-130px)]` हार्डकोड रहने से स्क्रॉल करने पर नीचे खाली जगह छूटकर हाफ़-पेज दिखता था।
- **साक्ष्य:** यूज़र स्क्रीनशॉट `/public/assets/aistudio/Screenshot_20261227_174719_9d045970.jpg`।
- **रोकथाम नियम:** Full-Screen में `body.career-fullscreen-active` से सभी हेडर/साइडबार/बॉटम नेव छुपाएं और `z-index: 100010` + एक ही कॉम्पैक्ट टॉप बार रखें; PC सामान्य स्क्रॉल में `career-header-collapsed` होने पर `#exams-layout-container` को `calc(100dvh - 24px)` तक फैलाएं।
- **स्थिति:** ✅ `v2.19.3 (b=2242)` में फिक्स व सत्यापित।

---

## ❌ Mistake #16 — डेली रिपीटिंग टास्क रीसेट न होना, MCP में डिलीट अलार्म दिखना, Study Alerts में Upcoming भर्ती आना और Android विजेट मिडनाइट लैग
- **दिनांक व समय:** `2026-12-27 • 19:45 PST`
- **क्या गलती हुई:** (1) `renderTaskItemHTML` (`public/app-2.js`) में `isRepeating` टास्क की `lastCompletedDate` जाँचे बिना कच्चे `status === 'Completed'` से उसे हमेशा Completed दिखाया गया, और `server.ts`/`app-4.js` के `lastResetDate === todayStr && isDoneFlag` से आधी रात के बाद रीसेट अटक रहा था; (2) MCP डिलीट केवल `tombstones[id]` लिखता था (`clock_deleted:` नहीं), `get_all_study_data`/`manage_clock_*` टॉमबस्टोन फ़िल्टर नहीं करते थे, `saveAppData(true)` सक्रिय सिंक में ड्रॉप हो जाता था और स्टॉपवॉच सिंक नहीं होता था; (3) Study Alerts के ऑटो-सजेशन `otherTasks.isExamForm` (Upcoming) से बनते थे और `manage_classmate_reminders` में Selected-only सर्वर गार्ड नहीं था; (4) Android `WidgetData.kt` में `findTodayPlanObj` कल के प्लान (`-1`) पर गिर जाता था, `otherRows` में रिपीटिंग रीसेट नहीं था और 12:00 AM अलार्म रिफ़्रेश नहीं था।
- **रोकथाम नियम:** हर रिपीटिंग टास्क की Completed स्थिति केवल `todayStr` डेट मैच पर ही मानें; हर MCP रीड/लिस्ट/डिलीट में दोनों टॉमबस्टोन की (`id` + `clock_deleted:id`) जाँच व लेखन करें; Study Alerts ऑटो-सजेशन व निर्माण केवल `selectedRecruitments` (Govt/Private) या सामान्य पर्सनल रिमाइंडर तक सीमित रखें; और Android विजेट में कभी कल के प्लान का फ़ॉलबैक न रखें + `ACTION_MIDNIGHT_WIDGET_REFRESH` अलार्म लगाएँ।
- **स्थिति:** ✅ `v2.19.4 (b=2243)` / Android `v10 (2.19.4)` में फिक्स।

---

## ❌ Mistake #17 — Reinstall ओवरराइट, Hot-Delta में Postponed छूटना, 5-बटन अलार्म/लूपिंग रिमाइंडर, MCP झूठा डिलीट व पुराने CI वर्ज़न
- **दिनांक व समय:** `2026-12-29 • 04:45 PST`
- **क्या गलती हुई:** (1) `applyHotDeltaOverlayV219` और `public/app-1.js` `selectedRecruitments`/`rejectedRecruitments` को खाली `[]` से ओवरराइट करते थे और `compactTombstones` केवल 120 रखता था; (2) `buildHotDeltaPayloadV219` में `postponedChapters` व `Postpone` चैप्टर स्टेटस छूट गए थे और `server.ts:7639` में `'Postponed'` की जाँच छूटी थी; (3) Android `AlarmNotifier.kt` में 5 बटन होने से `Dismiss` छुपता था, और Alarms+Reminders+Study Alerts एक ही चैनल/`FLAG_INSISTENT` पर लूप होते थे; (4) `ReminderReceiver.kt` में `PARTIAL_WAKE_LOCK` नहीं था व Snooze पर `setAlarmClock` नहीं था; (5) Clock MCP delete 0 मैच पर झूठा Success देता था; (6) `.github/workflows/build-apps.yml` में `v2.19.0` हार्डकोड और `tags:`+`paths:` कॉन्फ़्लिक्ट था; (7) पुरानी अपलोड की गई ZIP फ़ाइलें हटानी थीं।
- **रोकथाम नियम (स्थायी):** (a) हर अपलोड की गई पुरानी `.zip` हटाएँ और अब से हर नई ZIP के शुरू में क्रम संख्या रखें (`01_study-tracker-v2.19.5-changed.zip`, केवल बदली फ़ाइलें); (b) बड़े बदलाव से पहले गहन वेब रिसर्च + खुद से क्रॉस-सवाल अनिवार्य है; (c) Triage/Postponed डेल्टा मर्ज हमेशा टॉमबस्टोन-सुरक्षित **OR-Set यूनियन मर्ज** हो; (d) Android नोटिफिकेशन में अधिकतम **3 बटन** रखें (`Alarms: Dismiss, Snooze 10m, Open`; `Reminders/Alerts: Mark Complete, Snooze 15m, Dismiss`); (e) सभी Reminders & Study Alerts अलग चैनल पर **Strict One-Shot** हों (`FLAG_INSISTENT` कभी नहीं); (f) MCP delete में 0 मैच पर `NOT_FOUND` और >1 मैच पर `AMBIGUOUS_MATCH` लौटाएँ।
- **स्थिति:** ✅ `v2.19.5 (b=2244)` / Android `v11 (2.19.5)` में फिक्स।

---

## ❌ Mistake #18 — Current Affairs MCP ओवर-इंजीनियरिंग, Delta टॉमबस्टोन मर्ज ऑर्डर बग, वन-क्लिक रिमाइंडर डिलीट, AI टाइमर autoStart:false व पॉपअप Ask AI
- **दिनांक व समय:** `2026-12-29 • 06:58 PST`
- **क्या गलती हुई:** (1) Current Affairs विजेट के लिए केवल रोज़ की तारीख बदलने वाले URL (`nexgenera.ai.studio/current-affairs/date/{IST_YYYY-MM-DD}`) के बजाय अनावश्यक AI/MCP टूल व शेड्यूल बना दिया गया; (2) `public/app-1.js` में `pruneAndNormalizeTriageListsClientV242` `delta.tombstones` मर्ज से पहले चलता था, खाली Selected/Rejected होने पर टॉमबस्टोन की हुई `isExamForm` नहीं हटती थीं, `todayPlan.otherTasks` प्रून नहीं होता था और `delta.clockData` के बाद `STClockEngine.syncFromCloud()` नहीं चलता था; (3) `deleteReminder(id)` एक-क्लिक में बिना पुष्टि डिलीट कर देता था और `triggerWebRinging` रिमाइंडर पर `loop=true` बजाता था; (4) `manage_clock_timers` में `autoStart` डिफ़ॉल्ट `false` था और Android 15 फ़्लोटिंग बबल/`Chronometer` सर्विस नहीं थी; (5) PC Clock पर सीधी Preview/Edit/Delete बटन नहीं थीं और Ask AI छोटे पॉपअप में खुलता था।
- **रोकथाम नियम:** (a) किसी भी डेट-आधारित बाहरी लिंक के लिए पहले जाँचें कि क्या वह बिना AI/MCP के स्वतः बन सकता है; (b) हर डेल्टा सिंक में `tombstones` हमेशा **सबसे पहले** मर्ज करें, फिर Triage/`otherTasks`/`todayPlan.otherTasks`/`clockData` प्रून कर `STClockEngine.syncFromCloud()` चलाएँ; (c) हर एकल या बल्क डिलीट पर **2-स्टेप पुष्टि मोडल** अनिवार्य रखें; (d) `manage_clock_timers` `add`/`create` डिफ़ॉल्ट `autoStart: true` रखें; (e) PC व्यू में हमेशा सीधी Preview/Edit/Delete बटन और बड़े संवाद टूल (Ask AI) को फुल-पेज रखें।
- **स्थिति:** ✅ `v2.19.6 (b=2245)` / Android `v12 (2.19.6)` में फिक्स।

---

## ❌ Mistake #19 — Ask AI `contain: layout` क्लिपिंग, Subjects 3-लाइन ड्रॉअर डिम बग, और Clock 270px रेल लेआउट
- **दिनांक व समय:** `2026-12-29 • 07:42 PST`
- **क्या गलती हुई:** (1) `#chatbot-window` (`fixed inset-0`) `contain: layout` वाले `#chatbot-container` के अंदर था, इसलिए Ask AI फुल-पेज खुलने के बजाय कोने में छोटे बटन जैसा कट रहा था; (2) `ensureNoStuckOverlaysV220` में गलत `-panel` IDs थे और चारों ड्रॉअर्स (`subjects`, `classmate`, `exams`, `notes`) कम `z-index` व `overflow-x-hidden` पेरेंट के अंदर होने से 2-3 बार क्लिक पर केवल स्क्रीन डिम होती थी पर साइडबार नहीं दिखता था; (3) Clock पेज को Subjects/Study Alerts जैसे 3-लाइन साइडबार + फुल-स्क्रीन + सभी 5 टैब पर ऊपर Live Time/Date/Next Alarm बैनर के बजाय संकरी `270px` लेफ्ट रेल में बनाया था; (4) `st-clock-confirm-modal-v2192` `z-[120]` बॉटम नेव के नीचे था।
- **रोकथाम नियम:** (a) कोई भी `fixed inset-0` फुल-पेज ओवरले (`#chatbot-window` आदि) कभी `contain: layout` पेरेंट के अंदर न रखें — सीधे `<body>` पर रखें; (b) सभी 3-लाइन स्लाइड-ओवर ड्रॉअर्स (`subjects`, `classmate`, `exams`, `notes`, `clock`) को हमेशा `document.body` पोर्टल (`stOpenDrawerV2196` / `stCloseDrawerV2196`) से उच्च `z-index` पर खोलें/बंद करें और `re-render` में डुप्लीकेट साइडबार न बनाएँ; (c) Clock पेज पर Subjects/Study Alerts जैसा 3-लाइन साइडबार + सभी 5 टैब पर Persistent Live Top Banner अनिवार्य रखें।
- **स्थिति:** ✅ `v2.19.6 (b=2245)` में फिक्स (रीचेक + `02` ZIP अपडेटेड)।

---

## ❌ Mistake #20 — बिना असली Chromium स्क्रीनशॉट देखे Clock कार्ड ओवरलैप व डुप्लीकेट Add बटन छोड़ना
- **दिनांक व समय:** `2026-12-29 • 08:15 PST`
- **क्या गलती हुई:** Clock पेज के `renderAlarmsTab`/`renderRemindersTab` में `Preview | Edit | Delete | Toggle` बटन को समय/शीर्षक के ठीक बगल में एक ही पंक्ति में रखने से PC पर `"06:30 AM"` कटकर `"06:3"` और `"Mock Test..."` कटकर `"Mo..."` दिखने लगा, तथा एक साथ 3 अलग-अलग Add बटन (`+ Add Alarm`, `+ Add`, फ़्लोटिंग `+`) व डुप्लीकेट `Timer`/`STOPWATCH` सब-हेडर आ गए।
- **रोकथाम नियम:** किसी भी UI/लेआउट बदलाव के बाद **अनिवार्य रूप से हेडलेस Chromium में PC (`1440×900`) और Mobile (`390×844`) के असली स्क्रीनशॉट लेकर ख़ुद आँखों से (`view_file`) जाँचें**; कार्ड एक्शन बटन हमेशा साफ़ निचले फ़ुटर रो में रखें ताकि समय/शीर्षक पर कभी ओवरलैप न हो, और हर पेज पर केवल **एक एकीकृत टॉप बार** रखें।
- **स्थिति:** ✅ `public/clock-notify-engine.js` (`v2.19.6`) में 2-रो कार्ड फ़ुटर, एकीकृत टॉप बार + `⋮` मेनू, 2-कॉलम PC Timer/Stopwatch और PC+Mobile Playwright स्क्रीनशॉट (`overlaps=0, overflowX=0`) से 100% सत्यापित।

---

## ❌ Mistake #21 — YenChat AI ब्रांडिंग/क्रेडिट छूटना, क्लिक-आउटसाइड साइडबार बंद न होना, Study Alerts इमोजी गैप और `#sidebar-ask-ai-btn` आउटलाइन
- **दिनांक व समय:** `2026-12-29 • 09:13 PST`
- **क्या गलती हुई:** (1) नए रीडिज़ाइन किए गए चैट UI में `YenChat AI` नाम व डेवलपर (`Pravej Ahmad`) क्रेडिट नहीं दिखे; (2) `#askai-history-sidebar` के बाहर क्लिक करने पर PC और Mobile दोनों पर साइडबार बंद नहीं होता था; (3) Study Alerts साइडबार (`#classmate-sidebar`) में इमोजी व भारी पैडिंग से असमान गैप थे; (4) PC साइडबार `Ask AI` बटन पर बॉक्स बॉर्डर/आउटलाइन दिख रहा था; (5) Developer Profile बायो हिंदी में था।
- **रोकथाम नियम:** हर नए UI रीनेम में ब्रांड + डेवलपर क्रेडिट, हर स्लाइड-ओवर/कोलैप्सिबल साइडबार में क्लिक-आउटसाइड + `Escape` क्लोज़ (PC + Mobile), साइडबार लिस्ट में बिना इमोजी एकसमान 40px पैडिंग + Lucide आइकन, और हर बदलाव के साथ `b=` बंप व वास्तविक स्क्रीनशॉट जाँच अनिवार्य रखें।
- **स्थिति:** ✅ `v2.19.7 (b=2247)` में फिक्स, PC+Mobile Dark/Light स्क्रीनशॉट व `23/23` E2E ऑडिट पास।

---

## ❌ Mistake #22 — SSE `req.on('close')` से स्ट्रीम तुरंत बंद होना, `embedContent` ऐरे मर्ज बग, और बिना टाइमआउट स्लो मॉडल हैंग
- **दिनांक व समय:** `2026-12-29 • 09:40 PST`
- **क्या गलती हुई:** (1) `/api/chat/stream` में `req.on('close')` POST बॉडी समाप्त होते ही `clientAborted=true` सेट कर देता था जिससे केवल `meta` इवेंट जाकर स्ट्रीम बंद हो रही थी; (2) `ai.models.embedContent({ contents: [a, b] })` ने 2 के बजाय 1 संयुक्त वेक्टर लौटाया; (3) `gemini-helium` / `gemini-4-hydrogen` को पहले रखने व स्ट्रीम कॉल पर `Promise.race` टाइमआउट न होने से चैट 18s+ हैंग हो रही थी।
- **रोकथाम नियम:** SSE में हमेशा `res.on('close', () => { if (!res.writableEnded) clientAborted = true; })` लगाएँ; `gemini-embedding-2` से अलग-अलग वेक्टर पाने हेतु प्रति-टेक्स्ट समानांतर कॉल (`contents: txt`) + कैश करें; और हर AI स्ट्रीम/टूल कॉल को मापी गई स्पीड क्रम व सख़्त `Promise.race` टाइमआउट से सुरक्षित रखें।
- **स्थिति:** ✅ `server.ts` में स्थायी फिक्स, 5/5 लाइव SSE टेस्ट (`quick 1.07s`, `semantic_study 1.91s`, `web 6.87s`, `maps 6.36s`, `tutor 8.27s`) व `23/23` ऑडिट पास।

---

## ❌ Mistake #23 — `TimerOverlayService.kt:233` में अनरिज़ॉल्व्ड `R.drawable.ic_notif_bell` से GitHub Release APK फेल
- **दिनांक व समय:** `2026-12-29 • 09:52 PST`
- **क्या गलती हुई:** नया `TimerOverlayService.kt` जोड़ते समय `R.drawable.ic_notif_bell` लिख दिया जबकि `res/drawable/` में यह फ़ाइल मौजूद नहीं थी (सही आइकन `R.drawable.ic_ring_on` है)। `04` ZIP बनाने से पहले Android `R.*` स्टैटिक ऑडिट नहीं चलाया गया था।
- **रोकथाम नियम:** हर Android `.kt` बदलाव या ZIP पैकेजिंग से पहले सभी 32 `.kt` फ़ाइलों पर `R.drawable/id/layout/string/color/xml` + `object.member` स्टैटिक ऑडिट अनिवार्य रूप से चलाएँ (`PROJECT_MISSING_R_REFS: 0`।)
- **स्थिति:** ✅ `TimerOverlayService.kt:233` में `R.drawable.ic_ring_on` से फिक्स; सभी 32 `.kt` फ़ाइलों में `0` मिसिंग `R.*` रेफ़रेंस।

---

## ❌ Mistake #24 — App होम स्क्रीन बनाम MCP `get_daily_tasks` / `search_study_data` मिसमैच (31-12-2026)
- **दिनांक व समय:** `2026-12-31 • 03:50 PST (17:20 IST)`
- **दोहराव संख्या:** `1`
- **क्या गलती हुई:** (1) `get_daily_tasks` में `completedToday`/`postponedToday`/`pendingToday`/`summary` नहीं थे, `.slice(0,15)` से `Biology Self Revision` कटता था, `completedSubjects` पोस्टपोन चैप्टर को गलत `Completed` बनाता था, और सुबह का `plan.generatedAt` रीसायकल होता था; (2) `search_study_data` कच्चा `c.status` लौटाता था; (3) `handleMcpToolCall` में `forceCloud=true` नहीं था (90s RAM कैश); (4) `postpone_task` `postponedChapters[]` सिंक नहीं करता था व `args.note` इग्नोर करता था; (5) `resolveUnifiedChapterStateV2198`, ऑर्फ़न हैंडलर और `mergeStudyData` में `postponeNote`/`postponeReason`/`postponedDate` उपनाम छूटे थे।
- **रोकथाम नियम:** App व MCP के सभी रीड हमेशा `buildUnifiedDailySnapshotV2198` + `resolveUnifiedChapterStateV2198`/`resolveUnifiedTaskStateV2198` + `forceCloud=true` से चलें; `pendingToday` कभी `.slice(0,15)` से न काटें; `dataFetchedAt` व `planGeneratedAt` अलग रखें; और हर `postpone` फ़ील्ड में `note`/`postponeNote`/`postponeReason` व `postponedDate`/`dateAdded` दोनों उपनाम स्वीकार करें।
- **स्थिति:** ✅ `v2.19.8 (b=2248)` में फिक्स (`23/23` ऑडिट, `20/20` आइसोलेटेड E2E, `68/68` कॉन्ट्रैक्ट, `16/16` यूनिट, `0` डेल्टा राइट्स); लाइव `prstudytracker.ai.studio` पर Publish/Deploy शेष।





---## ❌ Mistake #25 — Postponed चैप्टर्स पर `explicitlyUndone=true`, Hot-Delta ISO `NaN`, व `get_subjects_and_chapters` कच्चा रीड (31-12-2026)- **दिनांक व समय:** `2026-12-31 • 05:10 PST (18:40 IST)`- **दोहराव संख्या:** `2` (v2.19.8 के बाद छूटे हुए असली चैप्टर-सिंक बग)- **क्या गलती हुई:** (1) `public/app-2.js:19071` (`updateChapterStatus` Postpone ब्रांच) में `explicitlyUndone = true; explicitlyUndoneAt = now;` (वही ms जो `postponedAt`) सेट था, जिससे `server.ts:4723` (`resolveUnifiedChapterStateV2198`) हर स्थगित चैप्टर को `Pending` मानकर ड्रॉप कर देता था (`postponedCount=0`); (2) `server.ts:8874/9095` (`buildHotDeltaPayloadV219`/`applyHotDeltaOverlayV219`) में `Number(isoString)` से `NaN` बनता था जिससे ISO टाइमस्टैम्प वाले चैप्टर अपडेट चुपचाप छूट जाते थे व केस-सेंसिटिव मैच था; (3) `get_subjects_and_chapters` (`server.ts:24993/28265`) न `isLiveFreshReadTool` में था न `resolveUnifiedChapterStateV2198` चलाता था; (4) `public/app-2.js:12900` (`skipChapter`) में `data.updatedAt` व `saveData(true)` नहीं था; (5) `public/app-2.js:19055` में `dp.completedTasks` पर `completedAt`/`dateCompleted` छूटे थे; (6) `maybeRefreshCacheFromFirestoreV220` बराबर टाइमस्टैम्प या क्लाउड-वेरिफ़ाइड कैश पर हमेशा `dataSource: "cache"` दिखाता था।- **रोकथाम नियम:** Postpone कभी भी `explicitlyUndone=true` नहीं सेट करेगा और रिज़ॉल्वर/मर्ज हमेशा `chUndoTs > chPostpTs` व `!isPostponedStatus` देखेंगे; हर टाइमस्टैम्प तुलना `toEpochMsV2198` से होगी; `get_daily_tasks`, `get_study_routine_and_plan`, `get_subjects_and_chapters`, `search_study_data` चारों लाइव रिज़ॉल्वर से चलेंगे; और हर सिंक फिक्स पर असली `explicitlyUndone`+ISO+`Postponed→Completed` E2E टेस्ट अनिवार्य रहेगा।- **स्थिति:** ✅ `v2.19.9 (b=2250)` में स्थायी फिक्स, अस्थायी Verification Panel पूरी तरह हटाया गया, `23/23` ऑडिट (`deltaWrites=0`), `22/22` रिप्रो E2E, `68/68` कॉन्ट्रैक्ट, `16/16` यूनिट पास; लाइव `prstudytracker.ai.studio` पर `2.19.8` है — Publish/Deploy शेष।

---

## ❌ Mistake #26 — नए MCP टूल्स को `USER_TIER_TOOLS` में जोड़ना भूलना व `todaySnap.scheduledChapters` नाम गलती (31-12-2026)
- **दिनांक व समय:** `2026-12-31 • 05:25 PST (18:55 IST)`
- **दोहराव संख्या:** `1`
- **क्या गलती हुई:** `v2.19.10` में 7 नए AI प्लानिंग MCP टूल्स `MCP_TOOLS` में जोड़ने के बाद (1) `USER_TIER_TOOLS` में नहीं जोड़े गए जिससे सामान्य यूज़र कीज़ पर `403 Access denied — developer key required` मिला; (2) `buildAiPlanningContextV21910` में `todaySnap.todayScheduledChapters` के बजाय `todaySnap.scheduledChapters` लिखा जिससे `get_planning_context` में `INTERNAL_ERROR` आया।
- **रोकथाम नियम:** हर नया यूज़र-फेसिंग MCP टूल जोड़ते ही `MCP_TOOLS` + `USER_TIER_TOOLS` + `isLiveFreshReadTool` (अगर रीड हो) तीनों में एक साथ जोड़ें और असली **USER-tier key** से लाइव E2E कॉल करके ही PASS लिखें।
- **स्थिति:** ✅ `v2.19.10 (b=2251)` में तुरंत फिक्स व लाइव USER-tier E2E टेस्ट + `75/75` कॉन्ट्रैक्ट + `23/23` ऑडिट (`deltaWrites=0`) पास।


---

## ❌ Mistake #27 — `postpone_task` में AI `manualTasks[].id` न जुड़ना व `mt.note` द्वारा नया `postponeNote` छिपना (31-12-2026)

- **दिनांक व समय:** `2026-12-31 • 05:58 PST (19:28 IST)`
- **दोहराव संख्या:** `1`
- **क्या गलती हुई:** प्रैक्टिकल 21-पॉइंट सत्यापन में मिला कि (1) `postpone_task` AI प्लान के `dailyPlan[date].manualTasks[].id` (`ai-YYYYMMDD-...`) से कॉल करने पर `isError: true` लौटाता था; (2) `buildUnifiedDailySnapshotV2198` (`server.ts:5114`) में `mt.note || st.postponeNote` लिखा होने से नया `postponeNote` पुराने AI प्लान नोट से दब जाता था; (3) `postpone_task` में `ch.explicitlyUndone = false; ch.explicitlyUndoneAt = 0;` व `dp.manualTasks[]` सिंक छूटा था।
- **रोकथाम नियम:** जब `st.postponed === true` हो तो हमेशा `st.postponeNote || st.note || mt.note` प्राथमिकता रखें; `postpone_task` में `manualTasks[].id` रेज़ोल्यूशन + `manualTasks[]` सिंक + `explicitlyUndone=false` अनिवार्य रखें; और हर AI-प्लान आइटम को उसके `manualTasks[].id` से भी प्रैक्टिकल टेस्ट करें।
- **स्थिति:** ✅ `server.ts` में ठीक, `compile_applet` + `tsc --noEmit` + रीस्टार्ट के बाद लाइव E2E पास (`23/23` ऑडिट, `deltaWrites=0`)।

---

## ❌ Mistake #28 — [RED LIST #4] Selected/Rejected भर्तियाँ तीसरी बार Upcoming Recruitment में लौट आना (31-12-2026)

- **दिनांक व समय:** `2026-12-31 • 06:39 PST (20:09 IST)`
- **दोहराव संख्या:** `3` (**RED LIST #4** — Mistake #12 व #17/#18 के बाद तीसरी बार)
- **पिछली दो कोशिशों की विफलता:** `#12` में केवल `filterNotDeletedTriage` ठीक किया गया था और `#17/#18` में केवल क्लाइंट `app-1.js` ऑर्डर व `compactTombstones` (350/150) — सर्वर का `applyHotDeltaOverlayV219`, `pruneAndNormalizeTriageListsV242`, `enforceRecruitmentWriteShieldV291`, `passesShrinkGuard`/`__shrinkGuard` और MCP डुप्लीकेट गार्ड छूटे रह गए।
- **किया गया स्थायी सुधार:**
  1. `server.ts` (`applyHotDeltaOverlayV219`): `hotDelta.tombstones` को `otherTasks` से **पहले** मर्ज किया; `isHotTaskTombstoned` (`.triage`, `rec_title_`, `deleted===true`) से `docData.otherTasks` व `hotDelta.otherTasks` दोनों फ़िल्टर किए; अंत में बिना शर्त `pruneAndNormalizeTriageListsV242(docData)` चलाया।
  2. `server.ts` (`pruneAndNormalizeTriageListsV242`): `selectedItems.length > 0 || rejectedItems.length > 0` शर्त हटाई; `tombstones[tId]`/`[tLow]` (`.triage` सहित) व `rec_title_` जाँच जोड़ी; अपसर्ट टाइमस्टैम्प `Math.max(Date.now(), tUp, matchedTriage.updatedAt)` किया।
  3. `server.ts` (`compactTombstones`): `rec_title_`, `examform-`, `privjob-`, `v.type==='recruitment'` को `criticalTombs` में डाला और कैप `600/250` किया।
  4. `server.ts` (`passesShrinkGuard`) व `public/app-4.js` (`__shrinkGuard`): `incoming.selectedRecruitments`/`rejectedRecruitments` में मूव भर्तियों को वैध मूव मानकर `localRecs` श्रिंक काउंट से हटाया।
  5. `server.ts` (`enforceRecruitmentWriteShieldV291`): `isAlreadyInTargetTriage` व `.triage` टॉमबस्टोन जाँच जोड़ी और `titleTb.deletedAt === 0` ठीक किया।
  6. `server.ts` (`add_upcoming_exam_form`, `add_private_job`, `manage_selected_rejected_recruitments`) व `public/app-2.js` (`executeRecruitmentTriageV242`): `allowDuplicate`/`force` से `selected_recruitments` बाईपास बंद; `add_private_job` में `areRecruitmentOrExamNamesSimilarV218` फ़ज़ी मिलान (private सेक्टर तक सीमित); ट्रायेज सोर्स टॉमबस्टोन `deletedAt: now`।
- **रोकथाम नियम:** ऊपर **RED LIST #4** देखें।
- **स्थिति:** ✅ स्थायी फिक्स व सत्यापित — `compile_applet` + `tsc --noEmit` + `node --check` पास, `13/13` आइसोलेटेड ट्रायेज E2E/यूनिट टेस्ट पास (Upcoming `6→0`, स्टेल री-पोस्ट, टॉमबस्टोन-ओनली प्रून, `allowDuplicate+force` ब्लॉक, `add_private_job` फ़ज़ी ब्लॉक, `criticalTombs`/`applyHotDeltaOverlayV219`/`passesShrinkGuard`), `23/23` हेल्थ ऑडिट (`deltaWrites=0`), असली खाता `user_acct_b51de228cd4c305b0574` सुरक्षित व अनछुआ, और `07_study-tracker-v2.19.10-changed.zip` अपडेट। लाइव `prstudytracker.ai.studio` अभी `v2.19.8` पर है — Publish/Deploy शेष।

