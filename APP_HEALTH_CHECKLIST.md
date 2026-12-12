# 🛡️ Study Tracker — Master App Health & Regression Checklist

> **उद्देश्य:** यह मास्टर चेकलिस्ट Study Tracker के हर महत्वपूर्ण और बार-बार खराब होने वाले मॉड्यूल पर नज़र रखने के लिए है। किसी भी बड़े बदलाव या Publish से पहले `npm run audit-app` चलाएं और नीचे के सभी 10 क्षेत्रों को क्रॉस-वेरिफ़ाई करें।

---

## 1. MCP & OAuth Security + Connected AI List
- [ ] **OAuth Discovery:** `/.well-known/oauth-protected-resource` और `/.well-known/oauth-authorization-server` (`PKCE S256`) दोनों `200 OK` देते हैं।
- [ ] **Consent Popup UI:** `/oauth/authorize` पेज पर Email/Password के साथ **Bearer API Key** बॉक्स दिखता है और फॉर्म का `action="/oauth/authorize/approve"` रिलेटिव (Relative) है।
- [ ] **Strict Per-Provider Bearer Key Lock:** एक AI प्रोवाइडर (जैसे Grok) की Bearer Key दूसरे AI प्रोवाइडर (जैसे Claude AI / ChatGPT / Sarvam) में डालने पर **HTTP 401 (`PROVIDER_KEY_MISMATCH`)** के साथ ब्लॉक हो।
- [ ] **Unique Key / No Reuse:** पहले से कनेक्टेड किसी Bearer Key को दूसरे OAuth क्लाइंट में दोबारा इस्तेमाल करने पर **HTTP 401 (`BEARER_KEY_ALREADY_IN_USE`)** मिले।
- [ ] **Deferred Preset Appearance:** केवल रेडीमेड प्रीसेट (Claude/Grok/Sarvam/ChatGPT) पर क्लिक करने से फालतू एंट्री Connected List में न जुड़े; केवल वास्तविक ऑथराइज़/कनेक्ट होने पर ही दिखे।
- [ ] **Working AI on Top & Clean List:** जो AI अभी काम कर रहा है वह Connected List में सबसे ऊपर (#1) आए, और Terminate/Revoke किए गए आइटम सक्रिय सूची में बिल्कुल न दिखें।
- [ ] **Permanent Terminate Shield + 30-Day Inactivity Lock:** Terminate के तुरंत बाद पुरानी Key/Token पर `401` मिले; लगातार 30 दिन निष्क्रिय AI ऑटो-परमानेंट टर्मिनेट हो।

## 2. Mandatory AI Instructions & Job Aggregator URLs Anti-Bypass
- [ ] **Prerequisite Lock:** कोई भी AI यदि `get_ai_instructions` पढ़े बिना सीधे `add_upcoming_exam_form` या `add_upcoming_recruitment` चलाए तो सर्वर `PREREQUISITE_REQUIRED` त्रुटि लौटाकर रोक दे।
- [ ] **Live Job Aggregator Tool:** MCP `tools/list` में `check_job_aggregator_urls` उपलब्ध हो और वह केवल यूज़र के डिफ़ॉल्ट `"🤖 AI Instructions"` URL फ़ोल्डर के सभी लिंक सुरक्षित (SSRF-safe) तरीके से लाइव खोलकर ताज़ा नौकरियाँ पढ़े।
- [ ] **Kabir's Eligibility Enforcement:** AI Instructions में Kabir की पात्रता (Qualification/Age/Category) और सामान्य नियम दोनों स्पष्ट रूप से लौटें।

## 3. Firebase Firestore Daily Quota & Write Budget
- [ ] **Zero Double-Writes:** OAuth / Preset क्लिक / Token Exchange के दौरान `v270_ai_keys_registry` पर डुप्लीकेट क्लाउड राइट्स न हों (1 पूरा OAuth कनेक्ट प्रवाह `<= 5` Firestore राइट्स में पूरा हो)।
- [ ] **Auto Compaction Active:** `compactAiKeysStoreForQuotaV241()` पुराने एक्सपायर्ड कोड, >24h पेंडिंग ड्राफ्ट, >7d अप्रयुक्त प्रीसेट कीज़ और अनाथ DCR क्लाइंट्स को स्वतः साफ करे ताकि डॉक्यूमेंट साइज छोटा रहे।
- [ ] **Idle AIs = Zero Extra Writes:** निष्क्रिय (Idle) कनेक्टेड AI मॉडल्स से बैकग्राउंड में कोई अनावश्यक Firestore राइट न हो।

## 4. Dashboard, Student Name & Day Counter
- [ ] **Real Student Name Only:** डैशबोर्ड पर कभी भी `"Welcome, AI Study Tracker!"` या raw Gmail ID न दिखे — हमेशा असली स्टूडेंट नाम (या क्लिकेबल `[अपना नाम लिखें ✏️]`) दिखे।
- [ ] **Day Counter Stability:** MCP कनेक्ट होने या सिंक होने के बाद भी `Day N` काउंटर सही बना रहे (अचानक 1 या गलत संख्या पर रीसेट न हो)।
- [ ] **Resume Page Stability:** ऐप मिनिमाइज़ करके या किसी एक्सटर्नल लिंक से वापस लौटने पर यूज़र उसी पेज पर रहे (जबरन Exams पेज पर जंप न हो)।

## 5. Calendar Special Days & 4-Line Point-Wise Modal
- [ ] **Dashboard Badge Click:** डैशबोर्ड के `Welcome, <Name>!` के नीचे आज के स्पेशल डे बैज पर क्लिक करने से **4-लाइन पॉइंट-वाइज़ विवरण पॉपअप** खुले।
- [ ] **Calendar Cards & Grid Click:** कैलेंडर के हर पर्व व Static GK दिवस कार्ड (और आज/भविष्य की विशेष तिथि सेल) पर क्लिक करने से 4-लाइन विवरण खुले; पुरानी तारीखों पर क्लिक से History Modal पहले जैसा काम करे।
- [ ] **Startup Holiday Banner Click:** स्टार्टअप पर दिखने वाले स्पेशल डे बैनर (या Edge-Bar आइटम) पर क्लिक करने पर भी यही 4-लाइन विवरण पॉपअप खुले।

## 6. Startup Banner & Popup Overload Pacer (30-Day Schedule)
- [ ] **Max 1 Non-Critical Banner/Day:** फ्रेश ओपन या रीसेट पर PWA Install + Yenchat Promo + Feature Tour + मल्टीपल स्लाइड कार्ड्स एक साथ स्क्रीन पर न टूट पड़ें।
- [ ] **No 45s Promo Spam Timer:** `registerInterval('yenchatBanner', ...)` जैसा कोई बैकग्राउंड प्रोमो स्पैम टाइमर न चले।
- [ ] **Single Startup Slide Card Cap:** स्टार्टअप पर एक समय में अधिकतम 1 स्लाइड कार्ड दिखे और बाकी नोटिफिकेशन चुपचाप Edge-Bar में जाएं।

## 7. Android Studio WebView & PC+Mobile Performance
- [ ] **Zero Non-Passive Document `touchend`:** `document` पर कोई स्थायी `{ passive: false }` `touchend` लिसनर न हो ताकि `#mobile-nav-scroller` लेफ्ट-राइट स्वाइप करते समय Android WebView में ज़ीरो-बफ़रिंग 60fps स्मूथ स्क्रॉल मिले।
- [ ] **GPU Containment:** `#mobile-bottom-nav` और `#mobile-nav-scroller` में `contain: layout style` व हल्का बॉक्स-शैडो हो।
- [ ] **Zero Clipping (PC + Mobile):** सभी मोडल व कार्ड्स छोटे मोबाइल (`360px`) और डेस्कटॉप (`1280px+`) दोनों पर बिना कटे (no horizontal overflow) दिखें।

## 8. Subjects, Routine, Exams & Backup/Restore
- [ ] **Subjects & Daily Plan:** आज का रूटीन, विषय, रिवीज़न और छूटे हुए अध्याय बिना डेटा खोए सिंक व रेंडर हों।
- [ ] **Exams & Applied Stage Updates:** Applied Exams के स्टेज अपडेट्स सही सेव हों और 10-सेकंड टॉप बैनर + साइडबार डॉक में दिखें।
- [ ] **Selected & Rejected Recruitment Triage (Full Parity + MCP):** Upcoming Recruitment कार्ड पर Select/Reject आइकन व कन्फ़र्मेशन पॉपअप चले; **Selected** कार्ड पर Upcoming Recruitment जैसी पूरी डिटेल (Start/Last Date, Advt No., Qualification, Selection Process, Fee, Syllabus, Total Posts, Eligibility %, Mode, Expected Date, Notes, AI Updates, Edit/Share/Mark Filled) दिखे; **Rejected** केवल 4-फ़ील्ड में रहे; Last Date के बाद दोनों से स्वतः स्थायी डिलीट हो; तथा AI मॉडल्स के लिए `get_selected_rejected_recruitments` व `manage_selected_rejected_recruitments` सक्रिय रहें।
- [ ] **Offline PWA Mode:** `sw.js` और `index.html` के सभी वर्ज़न पैरामीटर मैच हों ताकि ऑफलाइन बूट 100% चले।

## 9. Security & Privacy Hygiene
- [ ] **No Leaked Secrets/Emails:** UI या लॉग्स में पर्सनल ईमेल या API कुंजियाँ लीक न हों।
- [ ] **HTML Escaping:** यूज़र-इनपुट और नोट्स/टाइटल हमेशा `escapeHtml` से सैनिटाइज़ हों।
- [ ] **Mistakes Log Updated:** `/AGENT_MISTAKES_LOG.md` (प्रति गलती 5–6 लाइन) पढ़ा व अपडेट किया गया हो।

## 10. Version Parity & Publish Check
- [ ] **Single Version Everywhere:** `server.ts`, `index.html`, `public/sw.js`, `public/app-1.js`, `public/app-2.js`, और `/api/version` सभी एक ही वर्ज़न नंबर पर हों।
- [ ] **Live Published Parity:** `https://prstudytracker.ai.studio/api/version` चेक करें और यदि लोकल वर्ज़न नया है तो यूज़र को **Publish / Deploy** करने की याद दिलाएं।
