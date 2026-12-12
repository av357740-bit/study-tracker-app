# 🔍 Study Tracker — Daily & Pre-Publish Health Audit Prompt

> नीचे दिए गए किसी भी एक मोड का प्रॉम्प्ट कॉपी करके सीधे चैट में पेस्ट करें। एजेंट पहले `/AGENT_MISTAKES_LOG.md` और `/APP_HEALTH_CHECKLIST.md` पढ़ेगा, फिर `npm run audit-app` चलाकर हर चीज़ की प्रैक्टिकल जाँच करेगा।

---

## ⚡ Mode A — Quick Daily Read-Only Health Check (रोज़ाना तेज़ जाँच)

```text
मेरे Study Tracker ऐप का Quick Daily Health Check (Mode A) करो।
1. सबसे पहले सिस्टम इंस्ट्रक्शन, /AGENT_MISTAKES_LOG.md और /APP_HEALTH_CHECKLIST.md को ध्यान से पढ़ो।
2. अभी कोई कोड मत बदलो — पहले केवल `npm run audit-app` चलाकर और मुख्य फ़ाइलों की जाँच करके प्रैक्टिकल हेल्थ रिपोर्ट दो।
3. लोकल वर्ज़न बनाम लाइव https://prstudytracker.ai.studio/api/version की तुलना भी बताओ।
4. रिपोर्ट साफ हिंदी में पॉइंट-वाइज़ दो: क्या-क्या 100% PASS है और यदि कहीं कोई गड़बड़ी या रिग्रेशन मिला हो तो उसे ठीक करने की अनुमति माँगो।
```

---

## 🛠️ Mode B — Pre-Publish Full Deep Audit & Auto-Fix (पब्लिश से पहले गहरी जाँच + फिक्स)

```text
मेरे Study Tracker ऐप का Pre-Publish Full Deep Audit (Mode B) करो।
1. सबसे पहले सिस्टम इंस्ट्रक्शन, /AGENT_MISTAKES_LOG.md और /APP_HEALTH_CHECKLIST.md पढ़ो और एक विस्तृत चेकलिस्ट बनाओ।
2. `npm run audit-app` चलाओ और सभी 10 मॉड्यूल्स (MCP/OAuth क्रॉस-प्रोवाइडर लॉक, अनिवार्य AI Instructions + Job Aggregator URLs, Firestore कोटा राइट बजट, Dashboard नाम व Day Counter, 4-लाइन कैलेंडर स्पेशल डे, 30-दिन पॉपअप पेसर, Android WebView ज़ीरो-बफ़रिंग स्क्रॉल, PC+Mobile लेआउट, सिक्योरिटी व वर्ज़न पैरिटी) की गहराई से जाँच करो।
3. यदि कहीं भी कोई बग, वर्ज़न मिसमैच या रिग्रेशन मिले तो ऐप का मूल बदले बिना (PC + Mobile दोनों को ध्यान में रखते हुए) उसे तुरंत ठीक करो।
4. सभी फिक्स के बाद दोबारा `npm run audit-app`, `compile_applet` और `lint_applet` चलाकर 100% PASS वेरिफ़ाई करो, सभी टेस्ट डेटा क्लीन करो, और हिंदी में संक्षिप्त अंतिम रिपोर्ट दो कि ऐप Publish के लिए तैयार है या नहीं।
```
