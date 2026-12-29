document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('chatbot-form');
    const input = document.getElementById('chatbot-input');
    const messagesContainer = document.getElementById('chatbot-messages');
    const sendBtn = document.getElementById('chatbot-send-btn');

    const sidebar = document.getElementById('askai-history-sidebar');
    const sidebarOverlay = document.getElementById('askai-history-overlay');
    const sidebarToggleBtn = document.getElementById('askai-sidebar-toggle-btn');
    const newChatBtn = document.getElementById('askai-new-chat-btn');
    const searchInput = document.getElementById('askai-history-search');
    const historyListEl = document.getElementById('askai-history-list');

    const SESSIONS_KEY = 'st_askai_sessions_v1';
    const MAX_SESSIONS = 40;

    let sessions = [];
    let activeSessionId = null;
    let activeAbortController = null;
    let isStreaming = false;
    let activeStreamFinish = null;
    let searchQuery = '';

    const isHindiUi = () => {
        try {
            return (typeof data !== 'undefined' && data?.settings?.language === 'hi') ||
                (localStorage.getItem('studyTrackerLangExplicitV236') || localStorage.getItem('studyTrackerLang')) !== 'en';
        } catch (_) {
            return true;
        }
    };

    const escapeSafe = (str) => {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(String(str ?? ''));
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    const loadSessions = () => {
        try {
            const raw = localStorage.getItem(SESSIONS_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((s) => s && typeof s.id === 'string' && Array.isArray(s.messages))
                .slice(0, MAX_SESSIONS);
        } catch (_) {
            return [];
        }
    };

    const saveSessions = () => {
        try {
            const trimmed = sessions
                .filter((s) => s && s.messages && s.messages.length > 0)
                .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
                .slice(0, MAX_SESSIONS);
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
        } catch (_) {}
    };

    const getActiveSession = () => sessions.find((s) => s.id === activeSessionId) || null;

    const ensureActiveSession = () => {
        let sess = getActiveSession();
        if (!sess) {
            sess = {
                id: 'chat_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                title: isHindiUi() ? 'नया चैट' : 'New chat',
                updatedAt: Date.now(),
                messages: []
            };
            sessions.unshift(sess);
            activeSessionId = sess.id;
        }
        return sess;
    };

    const setLocalizedChrome = () => {
        const hi = isHindiUi();
        const newLabel = document.getElementById('askai-new-chat-label');
        const histHead = document.getElementById('askai-history-heading');
        if (newLabel) newLabel.textContent = hi ? 'New chat' : 'New chat';
        if (histHead) histHead.textContent = hi ? 'इतिहास' : 'History';
        if (searchInput) searchInput.placeholder = hi ? 'चैट खोजें...' : 'Search chats...';
        if (input) input.placeholder = hi ? 'कुछ भी पूछें...' : 'Ask anything...';
    };

    const isDesktopLayout = () => typeof window !== 'undefined' && window.innerWidth >= 1024;

    const openHistorySidebar = () => {
        if (!sidebar) return;
        if (isDesktopLayout()) {
            sidebar.classList.remove('askai-sb-collapsed');
            if (sidebarOverlay) sidebarOverlay.classList.add('hidden');
        } else {
            sidebar.classList.remove('-translate-x-full');
            if (sidebarOverlay) sidebarOverlay.classList.remove('hidden');
        }
    };

    const closeHistorySidebar = () => {
        if (!sidebar) return;
        if (isDesktopLayout()) {
            sidebar.classList.add('askai-sb-collapsed');
            if (sidebarOverlay) sidebarOverlay.classList.add('hidden');
        } else {
            sidebar.classList.add('-translate-x-full');
            if (sidebarOverlay) sidebarOverlay.classList.add('hidden');
        }
    };

    const toggleHistorySidebar = () => {
        if (!sidebar) return;
        if (isDesktopLayout()) {
            const collapsed = sidebar.classList.contains('askai-sb-collapsed');
            if (collapsed) openHistorySidebar();
            else closeHistorySidebar();
        } else {
            const hidden = sidebar.classList.contains('-translate-x-full');
            if (hidden) openHistorySidebar();
            else closeHistorySidebar();
        }
    };

    const syncSidebarForViewport = () => {
        if (!sidebar) return;
        if (isDesktopLayout()) {
            if (sidebarOverlay) sidebarOverlay.classList.add('hidden');
            sidebar.classList.remove('-translate-x-full');
        } else {
            sidebar.classList.remove('askai-sb-collapsed');
        }
    };

    const setComposerStreaming = (streaming) => {
        isStreaming = Boolean(streaming);
        if (!sendBtn) return;
        if (isStreaming) {
            sendBtn.type = 'button';
            sendBtn.disabled = false;
            sendBtn.setAttribute('aria-label', 'Stop response');
            sendBtn.setAttribute('title', 'Stop');
            sendBtn.innerHTML = '<span class="w-3.5 h-3.5 rounded-[3px] bg-current block"></span>';
        } else {
            sendBtn.type = 'submit';
            sendBtn.disabled = false;
            sendBtn.setAttribute('aria-label', 'Send message');
            sendBtn.setAttribute('title', 'Send');
            sendBtn.innerHTML = '<i data-lucide="arrow-up" class="w-5 h-5"></i>';
            if (typeof lucide !== 'undefined') lucide.createIcons({ root: sendBtn });
        }
    };

    const stopActiveStream = () => {
        if (activeAbortController) {
            try { activeAbortController.abort(); } catch (_) {}
            activeAbortController = null;
        }
        if (typeof activeStreamFinish === 'function') {
            const fn = activeStreamFinish;
            activeStreamFinish = null;
            fn();
        }
        removeTypingIndicator();
        setComposerStreaming(false);
    };

    const copyTextReliable = async (textToCopy) => {
        const str = String(textToCopy || '');
        if (!str) return false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(str);
                return true;
            }
        } catch (_) {}
        try {
            const ta = document.createElement('textarea');
            ta.value = str;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            return Boolean(ok);
        } catch (_) {
            return false;
        }
    };

    const wrapBareUrlsAsBlueLinks = (htmlStr) => {
        const parts = String(htmlStr || '').split(/(<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>)/gi);
        const urlRegex = /(?:https?:\/\/[^\s<>"'`]+|(?<![\w@/-])www\.[^\s<>"'`]+)/gi;
        return parts.map((segment) => {
            if (!segment || segment.startsWith('<')) return segment;
            return segment.replace(urlRegex, (rawMatch) => {
                let url = rawMatch;
                let trailing = '';
                while (url.length > 0 && /[.,;:!?।)\]}>"']$/.test(url)) {
                    trailing = url.slice(-1) + trailing;
                    url = url.slice(0, -1);
                }
                if (!url) return rawMatch;
                const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                return `<a href="${escapeSafe(href)}" target="_blank" rel="noopener noreferrer" class="ask-ai-source-link">${escapeSafe(url)}</a>${trailing}`;
            });
        }).join('');
    };

    const renderAskAiMarkdownSafe = (rawText, streamingFlag = false) => {
        let txt = String(rawText ?? '');
        if (streamingFlag) {
            const boldMarkers = txt.match(/\*\*/g);
            if (boldMarkers && boldMarkers.length % 2 === 1) {
                txt += '**';
            }
        }
        txt = txt.replace(/\*\*([^\n*](?:[^*\n]*?[^\n*])?)\*\*/g, (_, inner) => `<strong>${inner}</strong>`);
        let html = '';
        if (typeof marked !== 'undefined') {
            html = marked.parse(txt);
        } else {
            html = escapeSafe(txt).replace(/\n/g, '<br>');
        }
        html = html.replace(/\*\*([^<\n*]+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/<a\s+href="([^"]+)"([^>]*)>/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" class="ask-ai-source-link"$2>');
        if (!streamingFlag) {
            html = wrapBareUrlsAsBlueLinks(html);
        }
        return html;
    };
    window.renderAskAiMarkdownSafe = renderAskAiMarkdownSafe;

    const formatCompactSourceLabel = (sourceObj) => {
        const rawTitle = String(sourceObj?.title || '').replace(/[\r\n]+/g, ' ').trim();
        let label = '';
        if (rawTitle.includes(':')) {
            const prefix = rawTitle.split(':')[0].trim();
            if (prefix && prefix.length <= 22) label = prefix;
        }
        if (!label && rawTitle) {
            const beforeSep = rawTitle.split(/\s+[-|–—]\s+/)[0].trim();
            label = beforeSep.split(/\s+/).slice(0, 2).join(' ');
        }
        if (!label && sourceObj?.url) {
            try { label = new URL(sourceObj.url).hostname.replace(/^www\./i, ''); } catch (_) { label = 'Source'; }
        }
        return (label || 'Source').slice(0, 18).trim();
    };

    const buildSourcesHtmlBlock = (sources) => {
        if (!Array.isArray(sources) || sources.length === 0) return '';
        const seen = new Set();
        const validItems = [];
        for (const s of sources) {
            if (!s || typeof s.url !== 'string' || !/^https?:\/\//i.test(s.url.trim())) continue;
            const shortLabel = formatCompactSourceLabel(s);
            const key = shortLabel.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            validItems.push({
                label: shortLabel,
                tooltip: String(s.fullTitle || s.title || shortLabel).replace(/[\r\n]+/g, ' ').trim(),
                url: s.url.trim()
            });
            if (validItems.length >= 5) break;
        }
        if (validItems.length === 0) return '';
        const linkItems = validItems.map((item) =>
            `<a href="${escapeSafe(item.url)}" target="_blank" rel="noopener noreferrer" title="${escapeSafe(item.tooltip)}" class="ask-ai-source-link ask-ai-source-link-compact">${escapeSafe(item.label)}</a>`
        ).join('<span class="text-slate-400 mx-1">·</span>');
        return `<div class="mt-2.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400 text-left">${linkItems}</div>`;
    };

    // STRICT minimal reply footer: ONLY Copy button (per user choice)
    const createCopyFooter = (rawReplyText) => {
        const footer = document.createElement('div');
        footer.className = 'mt-2 flex items-center justify-start';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'ask-ai-copy-reply-btn inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer';
        copyBtn.setAttribute('data-raw-reply', String(rawReplyText || ''));
        copyBtn.setAttribute('title', 'Copy');
        copyBtn.innerHTML = '<i data-lucide="copy" class="w-3.5 h-3.5"></i><span>Copy</span>';
        footer.appendChild(copyBtn);
        return footer;
    };

    const renderHistoryList = () => {
        if (!historyListEl) return;
        const q = searchQuery.trim().toLowerCase();
        const saved = sessions
            .filter((s) => s && Array.isArray(s.messages) && s.messages.length > 0)
            .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
            .filter((s) => {
                if (!q) return true;
                if (String(s.title || '').toLowerCase().includes(q)) return true;
                return s.messages.some((m) => String(m.text || '').toLowerCase().includes(q));
            });

        if (saved.length === 0) {
            const emptyMsg = q
                ? (isHindiUi() ? 'कोई मिलती चैट नहीं मिली।' : 'No matching chats.')
                : (isHindiUi() ? 'अभी कोई पिछली चैट नहीं है।' : 'No chats yet.');
            historyListEl.innerHTML = `<p class="px-3 py-4 text-xs text-slate-400 dark:text-slate-500 text-center">${escapeSafe(emptyMsg)}</p>`;
            return;
        }

        historyListEl.innerHTML = saved.map((s) => {
            const isActive = s.id === activeSessionId;
            const cls = isActive
                ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium';
            return `<button type="button" data-chat-id="${escapeSafe(s.id)}" class="askai-history-item w-full text-left px-3 py-2.5 rounded-xl text-[13px] truncate transition-colors cursor-pointer min-h-[38px] ${cls}">${escapeSafe(s.title || 'New chat')}</button>`;
        }).join('');
    };

    const renderWelcomeEmptyState = () => {
        if (!messagesContainer) return;
        const hi = isHindiUi();
        messagesContainer.innerHTML = `
            <div class="max-w-3xl mx-auto w-full min-h-full flex flex-col items-center justify-center text-center px-2 py-12">
                <div class="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center mb-4 text-indigo-600 dark:text-indigo-400">
                    <i data-lucide="sparkles" class="w-5 h-5"></i>
                </div>
                <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">${hi ? 'YenChat AI — आज क्या मदद करूँ?' : 'YenChat AI — How can I help today?'}</h2>
                <p class="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md">${hi ? 'पढ़ाई, परीक्षा, करियर या कोई भी सवाल पूछें — सीधा, साफ़ और तेज़ उत्तर मिलेगा।' : 'Ask anything about studies, exams, career, or general topics for a clean, fast answer.'}</p>
                <p class="mt-3 text-[11px] text-slate-400 dark:text-slate-500">Created by <span class="font-semibold text-indigo-600 dark:text-indigo-400">Pravej Ahmad</span> · Appdesigned@PR_Ahmad</p>
            </div>
        `;
        if (typeof lucide !== 'undefined') lucide.createIcons({ root: messagesContainer });
    };

    const clearWelcomeIfPresent = () => {
        if (!messagesContainer) return;
        if (messagesContainer.querySelector('h2') && messagesContainer.querySelectorAll('.askai-msg-row').length === 0) {
            messagesContainer.innerHTML = '';
        }
    };

    const scrollChatToBottomSmooth = (force = false) => {
        if (!messagesContainer) return;
        const dist = messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight;
        if (force || dist < 220) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    };

    const appendUserBubble = (text, shouldScroll = true) => {
        if (!messagesContainer) return;
        clearWelcomeIfPresent();
        const row = document.createElement('div');
        row.className = 'askai-msg-row max-w-3xl mx-auto w-full flex justify-end mb-5';
        const bubble = document.createElement('div');
        bubble.className = 'max-w-[85%] sm:max-w-[74%] px-4 py-2.5 rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-[15px] leading-relaxed break-words';
        bubble.innerHTML = escapeSafe(text).replace(/\n/g, '<br>');
        row.appendChild(bubble);
        messagesContainer.appendChild(row);
        if (shouldScroll) scrollChatToBottomSmooth(true);
    };

    const createBotMessageSlot = (shouldScroll = true) => {
        if (!messagesContainer) return null;
        clearWelcomeIfPresent();
        const row = document.createElement('div');
        row.className = 'askai-msg-row max-w-3xl mx-auto w-full flex justify-start gap-3 mb-6';

        const avatar = document.createElement('div');
        avatar.className = 'w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400';
        avatar.innerHTML = '<i data-lucide="sparkles" class="w-3.5 h-3.5"></i>';

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'flex-1 min-w-0';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'askai-reply-body markdown-body text-slate-800 dark:text-slate-200 break-words';

        bodyWrap.appendChild(contentDiv);
        row.appendChild(avatar);
        row.appendChild(bodyWrap);
        messagesContainer.appendChild(row);
        if (typeof lucide !== 'undefined') lucide.createIcons({ root: avatar });
        if (shouldScroll) scrollChatToBottomSmooth(true);
        return { row, bodyWrap, contentDiv };
    };

    const appendFinalBotMessage = (text, sources = [], shouldScroll = true) => {
        const slot = createBotMessageSlot(shouldScroll);
        if (!slot) return;
        slot.contentDiv.innerHTML = renderAskAiMarkdownSafe(text, false);
        const srcHtml = buildSourcesHtmlBlock(sources);
        if (srcHtml) {
            const srcWrap = document.createElement('div');
            srcWrap.innerHTML = srcHtml;
            slot.bodyWrap.appendChild(srcWrap);
        }
        const footer = createCopyFooter(text);
        slot.bodyWrap.appendChild(footer);
        if (typeof lucide !== 'undefined') lucide.createIcons({ root: footer });
        if (shouldScroll) scrollChatToBottomSmooth(false);
    };

    const appendNoticeMessage = (noticeText) => {
        const slot = createBotMessageSlot(true);
        if (!slot) return;
        slot.contentDiv.innerHTML = `<div class="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-100 text-sm">${renderAskAiMarkdownSafe(noticeText, false)}</div>`;
        scrollChatToBottomSmooth(true);
    };

    const showTypingIndicator = () => {
        removeTypingIndicator();
        clearWelcomeIfPresent();
        const row = document.createElement('div');
        row.id = 'typing-indicator';
        row.className = 'askai-msg-row max-w-3xl mx-auto w-full flex justify-start gap-3 mb-6';
        row.innerHTML = `
            <div class="w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400">
                <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
            </div>
            <div class="flex items-center gap-1.5 py-2.5">
                <span class="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce"></span>
                <span class="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" style="animation-delay:0.12s"></span>
                <span class="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" style="animation-delay:0.24s"></span>
            </div>
        `;
        messagesContainer?.appendChild(row);
        if (typeof lucide !== 'undefined') lucide.createIcons({ root: row });
        scrollChatToBottomSmooth(true);
    };

    const removeTypingIndicator = () => {
        document.getElementById('typing-indicator')?.remove();
    };

    const renderSession = (sess) => {
        if (!messagesContainer) return;
        messagesContainer.innerHTML = '';
        if (!sess || !Array.isArray(sess.messages) || sess.messages.length === 0) {
            renderWelcomeEmptyState();
            return;
        }
        sess.messages.forEach((m) => {
            if (m.role === 'user') appendUserBubble(m.text, false);
            else appendFinalBotMessage(m.text, Array.isArray(m.sources) ? m.sources : [], false);
        });
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    };

    const startNewChat = () => {
        stopActiveStream();
        activeSessionId = null;
        renderWelcomeEmptyState();
        renderHistoryList();
        if (!isDesktopLayout()) closeHistorySidebar();
        setTimeout(() => { input?.focus(); }, 60);
    };

    const selectChatSession = (chatId) => {
        const found = sessions.find((s) => s.id === chatId);
        if (!found) return;
        stopActiveStream();
        activeSessionId = found.id;
        renderSession(found);
        renderHistoryList();
        if (!isDesktopLayout()) closeHistorySidebar();
    };

    const classifyAskAiModeClient = (userQuery = '') => {
        const qLow = String(userQuery || '').trim().toLowerCase();
        if (qLow.match(/\b(developer|creator|pravej|pr_ahmad|who made|who built|yenchat|study tracker)\b|डेवलपर|किसने बनाया|बनाने वाला|परवेज|परवेज़|प्रवेज|इस ऐप/)) {
            return 'quick';
        }
        if (qLow.match(/\b(news|current affairs?|world|latest|result|admit card|notification|vacancy|weather|price|rate|gold|petrol|score|match|who is|minister|president|internet|web search|google|2026|2027)\b|समाचार|खबर|आज की|ताजा|ताज़ा|करंट अफेयर|करेंट अफेयर्स|दुनिया|देश|नया क्या|कब है|भर्ती|मौसम|भाव|स्कोर|कौन है|मुख्यमंत्री|प्रधानमंत्री|खोज/)) {
            return 'web_search';
        }
        return 'quick';
    };

    const generateClientSideFallbackReply = (userMsg) => {
        const msg = String(userMsg || '').trim().toLowerCase();
        if (msg.includes('creator') || msg.includes('developer') || msg.includes('बनाया') || msg.includes('डेवलपर') || msg.includes('who made') || msg.includes('किसने') || msg.includes('परवेज') || msg.includes('pravej')) {
            return 'इस Study Tracker ऐप को **परवेज़ अहमद (Pravej Ahmad / Appdesigned@PR_Ahmad)** ने बनाया है। वे एक कॉम्पिटिटिव एग्ज़ाम के छात्र हैं जिन्होंने इसे AI की मदद से अपनी पढ़ाई और करियर (Govt + Private) को अनुशासित तरीके से ट्रैक करने के लिए बनाया है।';
        }
        if (msg.includes('automation') || msg.includes('ऑटोमेशन') || msg.includes('mcp') || msg.includes('ai model') || msg.includes('कनेक्ट') || msg.includes('connect')) {
            return `**Automation (ऑटोमेशन) की जानकारी:**\n\n• जुड़े हुए AI टूल्स (Claude, ChatGPT, Grok, Vibe आदि) और शेड्यूल्ड करियर ऑटोमेशन **Automation (ऑटोमेशन)** पेज पर उपलब्ध हैं।`;
        }
        if (msg.includes('task') || msg.includes('टास्क') || msg.includes('आज क्या') || msg.includes('study') || msg.includes('पढ़ाई') || msg.includes('routine')) {
            const todayStr = typeof getLocalDateString === 'function' ? getLocalDateString() : new Date().toISOString().slice(0, 10);
            const plan = (typeof data !== 'undefined' && data?.dailyPlan?.[todayStr]?.tasks) ? data.dailyPlan[todayStr].tasks : {};
            const chs = Object.entries(plan).map(([sub, t]) => `• **${sub}**: ${t.customName || 'चैप्टर'}`);
            return `**आज का स्टडी प्लान (${todayStr}):**\n\n` + (chs.length > 0 ? chs.join('\n') : 'आज के लिए कोई विशेष टास्क शेड्यूल्ड नहीं है। आप Subjects टैब से रिवीजन शुरू कर सकते हैं!');
        }
        return 'नमस्ते! मैं **YenChat AI** हूँ (Pravej Ahmad द्वारा विकसित Study Tracker का AI सहायक)। अभी ऑफ़लाइन मोड सक्रिय है, इंटरनेट आने पर मैं आपके सभी सवालों के ताज़ा व तेज़ उत्तर दूँगा।';
    };
    window.generateClientSideFallbackReply = generateClientSideFallbackReply;

    // Fast typewriter fallback only if /api/chat returns non-SSE JSON or offline reply
    const renderSmoothFallbackReply = (sess, fullText, sources = []) => {
        const slot = createBotMessageSlot(true);
        if (!slot) return;
        const cleanText = String(fullText ?? '');
        const total = cleanText.length;
        let idx = 0;
        let finalized = false;

        const finish = () => {
            if (finalized) return;
            finalized = true;
            clearInterval(timer);
            activeStreamFinish = null;
            const textToSave = idx >= total ? cleanText : cleanText.slice(0, idx).trim() || cleanText;
            slot.contentDiv.innerHTML = renderAskAiMarkdownSafe(textToSave, false);
            const srcHtml = buildSourcesHtmlBlock(sources);
            if (srcHtml) {
                const srcWrap = document.createElement('div');
                srcWrap.innerHTML = srcHtml;
                slot.bodyWrap.appendChild(srcWrap);
            }
            const footer = createCopyFooter(textToSave);
            slot.bodyWrap.appendChild(footer);
            if (typeof lucide !== 'undefined') lucide.createIcons({ root: footer });
            sess.messages.push({ role: 'model', text: textToSave, sources, createdAt: Date.now() });
            sess.updatedAt = Date.now();
            saveSessions();
            renderHistoryList();
            setComposerStreaming(false);
            scrollChatToBottomSmooth(false);
        };

        activeStreamFinish = finish;
        const step = total > 500 ? 28 : 16;
        const timer = setInterval(() => {
            idx = Math.min(total, idx + step);
            slot.contentDiv.innerHTML = renderAskAiMarkdownSafe(cleanText.slice(0, idx), true);
            scrollChatToBottomSmooth(false);
            if (idx >= total) finish();
        }, 16);
    };

    const tryLiveStreamChat = async (payload, sess, controller) => {
        const resp = await fetch('/api/chat/stream', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream'
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        const contentType = String(resp.headers.get('content-type') || '').toLowerCase();
        if (!resp.ok || !contentType.includes('text/event-stream') || !resp.body) {
            return { handled: false, status: resp.status };
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let sseBuffer = '';
        let fullReply = '';
        let slot = null;
        let groundingSources = [];
        let streamErrorMsg = '';
        let lastRenderTs = 0;
        let finalized = false;

        const finalize = () => {
            if (finalized) return;
            finalized = true;
            activeStreamFinish = null;
            if (fullReply.trim() && slot) {
                slot.contentDiv.innerHTML = renderAskAiMarkdownSafe(fullReply, false);
                const srcHtml = buildSourcesHtmlBlock(groundingSources);
                if (srcHtml) {
                    const srcWrap = document.createElement('div');
                    srcWrap.innerHTML = srcHtml;
                    slot.bodyWrap.appendChild(srcWrap);
                }
                const footer = createCopyFooter(fullReply);
                slot.bodyWrap.appendChild(footer);
                if (typeof lucide !== 'undefined') lucide.createIcons({ root: footer });
                sess.messages.push({ role: 'model', text: fullReply, sources: groundingSources, createdAt: Date.now() });
                sess.updatedAt = Date.now();
                saveSessions();
                renderHistoryList();
                scrollChatToBottomSmooth(false);
            }
        };
        activeStreamFinish = finalize;

        const renderPartial = (force = false) => {
            if (!slot) return;
            const now = Date.now();
            if (!force && now - lastRenderTs < 20) return;
            lastRenderTs = now;
            slot.contentDiv.innerHTML = renderAskAiMarkdownSafe(fullReply, true);
            scrollChatToBottomSmooth(false);
        };

        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                sseBuffer += decoder.decode(value, { stream: true });
                const events = sseBuffer.split(/\r?\n\r?\n/);
                sseBuffer = events.pop() || '';

                for (const rawEv of events) {
                    const dataLines = rawEv
                        .split(/\r?\n/)
                        .filter((l) => l.startsWith('data:'))
                        .map((l) => l.slice(5).trim());
                    if (dataLines.length === 0) continue;
                    let parsed = null;
                    try { parsed = JSON.parse(dataLines.join('\n')); } catch (_) { continue; }

                    if (typeof parsed?.delta === 'string' && parsed.delta.length > 0) {
                        if (!slot) {
                            removeTypingIndicator();
                            slot = createBotMessageSlot(true);
                        }
                        fullReply += parsed.delta;
                        renderPartial(false);
                    }
                    if (parsed?.done && Array.isArray(parsed.groundingSources)) {
                        groundingSources = parsed.groundingSources;
                    }
                    if (parsed?.error || parsed?.userMessage) {
                        streamErrorMsg = parsed.userMessage || parsed.error;
                    }
                }
            }
        } catch (err) {
            if (err && err.name === 'AbortError') {
                finalize();
                return { handled: true, aborted: true };
            }
            throw err;
        }

        if (fullReply.trim()) {
            if (!slot) {
                removeTypingIndicator();
                slot = createBotMessageSlot(true);
            }
            finalize();
            return { handled: true };
        }

        activeStreamFinish = null;
        if (streamErrorMsg) {
            removeTypingIndicator();
            appendNoticeMessage(streamErrorMsg);
            return { handled: true };
        }
        return { handled: false, status: resp.status };
    };

    // Event bindings (including click-outside close for BOTH PC & Mobile!)
    const chatbotWindowEl = document.getElementById('chatbot-window');
    const isHistorySidebarOpen = () => {
        if (!sidebar) return false;
        return isDesktopLayout()
            ? !sidebar.classList.contains('askai-sb-collapsed')
            : !sidebar.classList.contains('-translate-x-full');
    };

    sidebarToggleBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHistorySidebar();
    });
    sidebarOverlay?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeHistorySidebar();
    });
    chatbotWindowEl?.addEventListener('click', (e) => {
        if (!isHistorySidebarOpen()) return;
        const target = e.target;
        if (!target) return;
        if (sidebar?.contains(target) || sidebarToggleBtn?.contains(target)) return;
        closeHistorySidebar();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && chatbotWindowEl && !chatbotWindowEl.classList.contains('hidden') && isHistorySidebarOpen()) {
            closeHistorySidebar();
        }
    });
    newChatBtn?.addEventListener('click', startNewChat);

    searchInput?.addEventListener('input', () => {
        searchQuery = searchInput.value || '';
        renderHistoryList();
    });

    historyListEl?.addEventListener('click', (e) => {
        const item = e.target?.closest?.('.askai-history-item');
        if (!item) return;
        const id = item.getAttribute('data-chat-id');
        if (id) selectChatSession(id);
    });

    messagesContainer?.addEventListener('click', async (e) => {
        const copyBtn = e.target?.closest?.('.ask-ai-copy-reply-btn');
        if (!copyBtn) return;
        const rawReply = copyBtn.getAttribute('data-raw-reply') || '';
        const ok = await copyTextReliable(rawReply);
        if (ok) {
            const prevHtml = copyBtn.innerHTML;
            copyBtn.innerHTML = '<span>✓ Copied</span>';
            copyBtn.classList.add('text-emerald-600', 'dark:text-emerald-400');
            setTimeout(() => {
                copyBtn.innerHTML = prevHtml;
                copyBtn.classList.remove('text-emerald-600', 'dark:text-emerald-400');
                if (typeof lucide !== 'undefined') lucide.createIcons({ root: copyBtn });
            }, 1500);
        }
    });

    // Send / Stop toggle click
    sendBtn?.addEventListener('click', (e) => {
        if (isStreaming) {
            e.preventDefault();
            stopActiveStream();
        }
    });

    input?.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 144) + 'px';
        if (this.value.trim() === '') this.style.height = 'auto';
    });

    input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isStreaming) form?.dispatchEvent(new Event('submit'));
        }
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isStreaming) {
            stopActiveStream();
            return;
        }
        const text = (input?.value || '').trim();
        if (!text) return;

        input.value = '';
        input.style.height = 'auto';

        const sess = ensureActiveSession();
        if (sess.messages.length === 0) {
            sess.title = text.replace(/\s+/g, ' ').slice(0, 46);
        }
        appendUserBubble(text, true);
        sess.messages.push({ role: 'user', text, createdAt: Date.now() });
        sess.updatedAt = Date.now();
        saveSessions();
        renderHistoryList();

        showTypingIndicator();
        const controller = new AbortController();
        activeAbortController = controller;
        setComposerStreaming(true);

        try {
            const mcpUserId = localStorage.getItem('study_tracker_mcp_user_id') || 'default_user';
            const mode = classifyAskAiModeClient(text);
            const requestPayload = {
                message: text,
                history: sess.messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
                userId: mcpUserId,
                mode
            };

            let streamResult = { handled: false };
            try {
                streamResult = await tryLiveStreamChat(requestPayload, sess, controller);
            } catch (streamErr) {
                if (streamErr && streamErr.name === 'AbortError') return;
                streamResult = { handled: false };
            }

            if (streamResult.handled) return;

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(requestPayload),
                signal: controller.signal
            });

            const rawText = await response.text();
            let respData = null;
            if (rawText && !rawText.trim().startsWith('<')) {
                try { respData = JSON.parse(rawText); } catch (_) { respData = null; }
            }

            if (!response.ok || (respData && respData.success === false)) {
                removeTypingIndicator();
                const isQuotaErr = response.status === 429 || respData?.errorCode === 'GEMINI_QUOTA_EXHAUSTED';
                const errNotice = (respData && (respData.userMessage || respData.error))
                    ? (respData.userMessage || respData.error)
                    : (isQuotaErr
                        ? '⚠️ **Gemini AI की मुफ़्त सीमा अभी अस्थायी रूप से पूरी हो गई है (429)**\n\nकृपया कुछ सेकंड बाद दोबारा पूछें।'
                        : '⚠️ **AI सेवा से उत्तर प्राप्त नहीं हो सका**\n\nकृपया थोड़ी देर बाद दोबारा प्रयास करें।');
                appendNoticeMessage(errNotice);
                return;
            }

            removeTypingIndicator();
            if (respData && respData.reply) {
                const sources = Array.isArray(respData.groundingSources) ? respData.groundingSources : [];
                renderSmoothFallbackReply(sess, respData.reply, sources);
                return;
            }
            appendNoticeMessage('⚠️ **AI से कोई उत्तर प्राप्त नहीं हुआ।** कृपया दोबारा भेजें।');
        } catch (error) {
            if (error && error.name === 'AbortError') return;
            removeTypingIndicator();
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                const offlineReply = generateClientSideFallbackReply(text);
                renderSmoothFallbackReply(sess, offlineReply, []);
                return;
            }
            appendNoticeMessage('⚠️ **सर्वर से कनेक्शन स्थापित नहीं हो सका।** कृपया अपना इंटरनेट जांचें और दोबारा प्रयास करें।');
        } finally {
            if (activeAbortController === controller) activeAbortController = null;
            if (!activeStreamFinish) {
                setComposerStreaming(false);
            }
        }
    });

    window.addEventListener('resize', syncSidebarForViewport);

    window.onAskAiOpenedV2197 = () => {
        setLocalizedChrome();
        syncSidebarForViewport();
        renderHistoryList();
        if (!getActiveSession()) {
            renderWelcomeEmptyState();
        }
        if (typeof lucide !== 'undefined' && sidebar) lucide.createIcons({ root: sidebar });
    };

    // Init
    sessions = loadSessions();
    setLocalizedChrome();
    renderHistoryList();
    renderWelcomeEmptyState();
    syncSidebarForViewport();
});