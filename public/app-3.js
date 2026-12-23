        document.addEventListener('DOMContentLoaded', () => {
            const form = document.getElementById('chatbot-form');
            const input = document.getElementById('chatbot-input');
            const messagesContainer = document.getElementById('chatbot-messages');
            const sendBtn = document.getElementById('chatbot-send-btn');
            const clearBtn = document.getElementById('chatbot-clear-btn');
            const modeBar = document.getElementById('chatbot-mode-bar');

            let chatHistory = [];
            let activeChatMode = 'quick'; // 'quick' | 'tutor' | 'career' | 'web_search'

            const MODE_META = {
                quick: {
                    label: '⚡ Quick',
                    statusText: '',
                    placeholder: 'कुछ भी पूछें (पढ़ाई, Govt/Private जॉब्स, क्विज़)...'
                },
                tutor: {
                    label: '🧠 Tutor',
                    statusText: 'Deep Tutor Thinking...',
                    placeholder: 'कोई विषय, मैथ/रीजनिंग सवाल या स्टेप-बाय-स्टेप प्लान पूछें...'
                },
                career: {
                    label: '💼 Career',
                    statusText: 'Career Guide...',
                    placeholder: 'Govt या Private जॉब्स, पात्रता, सिलेबस या इंटरव्यू सलाह पूछें...'
                },
                web_search: {
                    label: '🌐 Web',
                    statusText: 'Live Web Search...',
                    placeholder: 'ताज़ा खबर, नई भर्ती नोटिफिकेशन, रिजल्ट या लाइव जानकारी पूछें...'
                }
            };

            const setActiveChatMode = (mode) => {
                const normalized = MODE_META[mode] ? mode : 'quick';
                activeChatMode = normalized;
                if (modeBar) {
                    const btns = modeBar.querySelectorAll('.chatbot-mode-btn');
                    btns.forEach((btn) => {
                        const isMatch = btn.getAttribute('data-ai-mode') === normalized;
                        btn.classList.toggle('bg-indigo-600', isMatch);
                        btn.classList.toggle('text-white', isMatch);
                        btn.classList.toggle('shadow-xs', isMatch);
                        btn.classList.toggle('text-slate-600', !isMatch);
                        btn.classList.toggle('dark:text-slate-300', !isMatch);
                        btn.classList.toggle('hover:bg-white/70', !isMatch);
                        btn.classList.toggle('dark:hover:bg-slate-700', !isMatch);
                        btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
                    });
                }
                if (input && MODE_META[normalized]) {
                    input.placeholder = MODE_META[normalized].placeholder;
                }
            };
            window.setYenchatModeV244 = setActiveChatMode;

            modeBar?.addEventListener('click', (e) => {
                const btn = e.target?.closest?.('.chatbot-mode-btn');
                if (!btn) return;
                const mode = btn.getAttribute('data-ai-mode') || 'quick';
                setActiveChatMode(mode);
                input?.focus();
            });

            const copyTextReliable = async (textToCopy) => {
                const str = String(textToCopy || '');
                if (!str) return false;
                try {
                    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        await navigator.clipboard.writeText(str);
                        return true;
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('a3', _e); }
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

            const buildWelcomeMessageHtml = () => `
                <div class="flex gap-2 max-w-[90%]">
                    <div class="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center shrink-0 mt-1">
                        <i data-lucide="bot" class="w-3 h-3 text-indigo-600 dark:text-indigo-400"></i>
                    </div>
                    <div class="bg-white dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-200 space-y-2">
                        <p>नमस्ते! मैं <strong>Yenchat AI v2</strong> हूँ — आपकी पढ़ाई, आज के प्लान और <strong>Government + Private Career</strong> में मदद के लिए तैयार हूँ।</p>
                        <div id="chatbot-starter-chips" class="flex flex-wrap gap-1.5 pt-1">
                            <button type="button" data-prompt="आज का मेरा स्टडी प्लान कैसे बेस्ट तरीके से पूरा करूँ?" class="chatbot-starter-chip text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800 hover:bg-indigo-100 cursor-pointer">📅 आज का प्लान</button>
                            <button type="button" data-prompt="मेरी योग्यता और Selected/Upcoming Govt व Private जॉब्स के हिसाब से करियर सलाह दो।" class="chatbot-starter-chip text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800 hover:bg-teal-100 cursor-pointer">💼 Career गाइड</button>
                            <button type="button" data-prompt="मुझसे GK और Reasoning के 5 तेज़ क्विज़ सवाल पूछो।" class="chatbot-starter-chip text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800 hover:bg-amber-100 cursor-pointer">⚡ 5 क्विज़ सवाल</button>
                        </div>
                    </div>
                </div>
            `;

            clearBtn?.addEventListener('click', () => {
                chatHistory = [];
                if (messagesContainer) {
                    messagesContainer.innerHTML = buildWelcomeMessageHtml();
                    messagesContainer.scrollTop = 0;
                }
                if (typeof lucide !== 'undefined') lucide.createIcons();
                if (typeof window.showToast === 'function') {
                    window.showToast('चैट साफ़ कर दी गई।', 'info');
                }
                input?.focus();
            });

            // Delegated listener for starter chips and Copy Reply buttons
            messagesContainer?.addEventListener('click', async (e) => {
                const chip = e.target?.closest?.('.chatbot-starter-chip');
                if (chip && input && form) {
                    const prompt = chip.getAttribute('data-prompt') || chip.textContent?.trim() || '';
                    if (!prompt) return;
                    if (/career|जॉब्स|करियर/i.test(prompt)) {
                        setActiveChatMode('career');
                    } else if (/क्विज़|quiz/i.test(prompt)) {
                        setActiveChatMode('tutor');
                    }
                    input.value = prompt;
                    form.dispatchEvent(new Event('submit'));
                    return;
                }

                const copyBtn = e.target?.closest?.('.ask-ai-copy-reply-btn');
                if (copyBtn) {
                    const rawReply = copyBtn.getAttribute('data-raw-reply') || '';
                    const ok = await copyTextReliable(rawReply);
                    if (ok) {
                        const prevHtml = copyBtn.innerHTML;
                        copyBtn.innerHTML = '✓ Copied';
                        copyBtn.classList.add('text-emerald-600', 'dark:text-emerald-400');
                        setTimeout(() => {
                            copyBtn.innerHTML = prevHtml;
                            copyBtn.classList.remove('text-emerald-600', 'dark:text-emerald-400');
                        }, 1600);
                    }
                    return;
                }

                const saveNoteBtn = e.target?.closest?.('.ask-ai-save-note-btn');
                if (saveNoteBtn) {
                    const rawReply = String(saveNoteBtn.getAttribute('data-raw-reply') || '').trim();
                    if (!rawReply) return;
                    const firstLine = rawReply.replace(/[#*`>_]/g, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)[0] || 'Yenchat AI Note';
                    const defaultTitle = firstLine.slice(0, 56);
                    const noteTitle = typeof window.__stPromptModal === 'function'
                        ? await window.__stPromptModal('इस AI जवाब को किस नाम से Personal Note में सेव करें?', { title: '📝 नोट में सेव करें', defaultValue: defaultTitle, confirmText: 'सेव करें' })
                        : defaultTitle;
                    if (!noteTitle || !noteTitle.trim()) return;
                    try {
                        if (typeof data !== 'undefined') {
                            if (!Array.isArray(data.personalNotes)) data.personalNotes = [];
                            const now = Date.now();
                            const esc = (s) => (typeof window.escapeHtml === 'function'
                                ? window.escapeHtml(String(s))
                                : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
                            data.personalNotes.push({
                                id: `note-${now}-${data.personalNotes.length}`,
                                title: noteTitle.trim(),
                                text: esc(rawReply).replace(/\n/g, '<br>'),
                                theme: 'indigo',
                                date: new Date(now).toISOString(),
                                timestamp: now,
                                createdAt: now,
                                updatedAt: now
                            });
                            data.updatedAt = now;
                            if (typeof window.saveData === 'function') window.saveData(true);
                            else if (typeof saveData === 'function') saveData(true);
                            if (typeof window.renderNoticesPage === 'function') window.renderNoticesPage();
                            saveNoteBtn.innerHTML = '✓ Saved';
                            saveNoteBtn.classList.add('text-indigo-600', 'dark:text-indigo-400');
                            if (typeof window.__stNotifyAlert === 'function') window.__stNotifyAlert('✅ AI जवाब Personal Note में सेव हो गया!');
                        }
                    } catch (_e) {
                        if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('a3-note', _e);
                        if (typeof window.__stNotifyAlert === 'function') window.__stNotifyAlert('❌ नोट सेव नहीं हो सका।');
                    }
                    return;
                }

                const addTaskBtn = e.target?.closest?.('.ask-ai-add-task-btn');
                if (addTaskBtn) {
                    const rawReply = String(addTaskBtn.getAttribute('data-raw-reply') || '').trim();
                    if (!rawReply) return;
                    const firstLine = rawReply.replace(/[#*`>_]/g, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)[0] || 'AI Study Task';
                    const defaultTask = firstLine.slice(0, 64);
                    const taskTitle = typeof window.__stPromptModal === 'function'
                        ? await window.__stPromptModal('आज के टास्क (Other Tasks) का छोटा नाम लिखें:', { title: '✅ टास्क जोड़ें', defaultValue: defaultTask, confirmText: 'टास्क जोड़ें' })
                        : defaultTask;
                    if (!taskTitle || !taskTitle.trim()) return;
                    try {
                        if (typeof data !== 'undefined') {
                            if (!Array.isArray(data.otherTasks)) data.otherTasks = [];
                            const now = Date.now();
                            const todayStr = typeof getLocalDateString === 'function' ? getLocalDateString() : new Date().toISOString().slice(0, 10);
                            const cleanTitle = taskTitle.trim();
                            const genId = `other-${now}-${Math.floor(Math.random() * 1000)}`;
                            const newTaskObj = {
                                id: genId,
                                taskId: genId,
                                description: cleanTitle,
                                title: cleanTitle,
                                name: cleanTitle,
                                customName: cleanTitle,
                                chapterName: cleanTitle,
                                subjectName: 'Yenchat AI',
                                subject: 'Yenchat AI',
                                type: 'other',
                                date: todayStr,
                                dueDate: todayStr,
                                notes: rawReply.slice(0, 2000),
                                tag: 'Yenchat AI',
                                status: 'Pending',
                                completed: false,
                                isCompleted: false,
                                completedDate: null,
                                isRepeating: false,
                                repeatMode: 'none',
                                repeatDays: [],
                                cycleDays: [],
                                frequency: 'once',
                                lastCompletedDate: null,
                                deletedInstances: [],
                                aiUpdates: [],
                                aiModel: 'Yenchat AI',
                                priority: false,
                                priorityLevel: 'normal',
                                updatedAt: now
                            };
                            data.otherTasks.push(newTaskObj);
                            data.updatedAt = now;
                            if (typeof window.enqueueAndVerifyOtherTask === 'function') window.enqueueAndVerifyOtherTask(newTaskObj);
                            if (typeof window.saveData === 'function') window.saveData(true);
                            else if (typeof saveData === 'function') saveData(true);
                            if (typeof window.renderHomePage === 'function') window.renderHomePage();
                            addTaskBtn.innerHTML = '✓ Added';
                            addTaskBtn.classList.add('text-emerald-600', 'dark:text-emerald-400');
                            if (typeof window.__stNotifyAlert === 'function') window.__stNotifyAlert('✅ टास्क आज की सूची में जुड़ गया!');
                        }
                    } catch (_e) {
                        if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('a3-task', _e);
                        if (typeof window.__stNotifyAlert === 'function') window.__stNotifyAlert('❌ टास्क नहीं जुड़ सका।');
                    }
                }
            });

            const classifyAskAiModeClient = (userQuery = '') => {
                if (activeChatMode !== 'quick') return activeChatMode;
                const qLow = String(userQuery || '').trim().toLowerCase();
                if (qLow.match(/\b(developer|creator|pravej|pr_ahmad|who made|who built|yenchat|study tracker)\b|डेवलपर|किसने बनाया|बनाने वाला|परवेज|परवेज़|प्रवेज|इस ऐप/)) {
                    return 'quick';
                }
                if (qLow.match(/\b(news|current affairs?|world|latest|result|admit card|notification|vacancy|weather|price|rate|gold|petrol|score|match|who is|minister|president|internet|web search|google|2026|2027)\b|समाचार|खबर|आज की|ताजा|ताज़ा|करंट अफेयर|करेंट अफेयर्स|दुनिया|देश|नया क्या|कब है|भर्ती|मौसम|भाव|स्कोर|कौन है|मुख्यमंत्री|प्रधानमंत्री|खोज/)) {
                    return 'web_search';
                }
                if (qLow.match(/\b(private job|govt job|career|resume|interview|salary|ctc|eligibility|selection process|company)\b|प्राइवेट जॉब|सरकारी नौकरी|करियर|पात्रता|योग्यता|सैलरी/)) {
                    return 'career';
                }
                if (qLow.match(/\b(think|why|how|explain|compare|strategy|roadmap|timetable|time table|analyze|plan|syllabus|formula|math|reason|difference|advise|quiz|mcp|sync|oauth)\b|सोच|क्यों|कैसे|समझाओ|विस्तार|तुलना|रणनीति|विश्लेषण|प्लान|सिलेबस|गणित|अंतर|सलाह|क्विज़/)) {
                    return 'tutor';
                }
                return 'quick';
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
                        const safeHref = href.replace(/"/g, '&quot;');
                        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="ask-ai-source-link">${url}</a>${trailing}`;
                    });
                }).join('');
            };

            const sanitizeAskAiHtml = (unsafeHtml) => {
                if (typeof document === 'undefined' || !unsafeHtml) return '';
                const tpl = document.createElement('template');
                tpl.innerHTML = String(unsafeHtml);
                const blockedTags = tpl.content.querySelectorAll('script, iframe, object, embed, style, link, meta, base, form, svg, math');
                blockedTags.forEach((el) => el.remove());
                tpl.content.querySelectorAll('*').forEach((el) => {
                    Array.from(el.attributes).forEach((attr) => {
                        const nm = attr.name.toLowerCase();
                        const val = String(attr.value || '').trim().toLowerCase();
                        if (nm.startsWith('on') || nm === 'srcdoc' || nm === 'formaction') {
                            el.removeAttribute(attr.name);
                        } else if ((nm === 'href' || nm === 'src' || nm === 'xlink:href') && val && !/^https?:\/\/|^mailto:|^#|^\/(?!\/)/.test(val)) {
                            el.removeAttribute(attr.name);
                        }
                    });
                });
                return tpl.innerHTML;
            };

            const renderAskAiMarkdownSafe = (rawText, isStreaming = false) => {
                let txt = String(rawText ?? '');
                if (isStreaming) {
                    const boldMarkers = txt.match(/\*\*/g);
                    if (boldMarkers && boldMarkers.length % 2 === 1) {
                        txt += '**';
                    }
                }
                const escFallback = (s) => (typeof window.escapeHtml === 'function'
                    ? window.escapeHtml(String(s ?? ''))
                    : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
                let html = '';
                if (typeof marked !== 'undefined') {
                    txt = txt.replace(/\*\*([^\n*](?:[^*\n]*?[^\n*])?)\*\*/g, (_, inner) => `<strong>${inner}</strong>`);
                    html = sanitizeAskAiHtml(marked.parse(txt));
                } else {
                    html = escFallback(txt)
                        .replace(/\*\*([^<\n*]+?)\*\*/g, '<strong>$1</strong>')
                        .replace(/\n/g, '<br>');
                }
                html = html.replace(/\*\*([^<\n*]+?)\*\*/g, '<strong>$1</strong>');
                html = html.replace(/<a\s+href="([^"]+)"([^>]*)>/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" class="ask-ai-source-link"$2>');
                if (!isStreaming) {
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
                    try {
                        label = new URL(sourceObj.url).hostname.replace(/^www\./i, '');
                    } catch (_) {
                        label = 'Source';
                    }
                }
                return (label || 'Source').slice(0, 18).trim();
            };

            const buildSourcesHtmlBlock = (sources) => {
                if (!Array.isArray(sources) || sources.length === 0) return '';
                const esc = (s) => (typeof window.escapeHtml === 'function'
                    ? window.escapeHtml(String(s ?? ''))
                    : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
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
                const linkItems = validItems.map((item) => {
                    const safeHref = esc(item.url);
                    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" title="${esc(item.tooltip)}" class="ask-ai-source-link ask-ai-source-link-compact">${esc(item.label)}</a>`;
                }).join('<span class="text-slate-400 mx-1">·</span>');
                return `<div class="mt-2 pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 text-[10px] sm:text-[11px] leading-snug break-words"><span class="font-semibold text-slate-500 dark:text-slate-400 mr-1">🌐 स्रोत:</span>${linkItems}</div>`;
            };

            const appendBotFooterBar = (bubbleDiv, rawReplyText, modeUsed) => {
                if (!bubbleDiv) return;
                const modeBadge = (MODE_META[modeUsed] && MODE_META[modeUsed].label) || '⚡ Quick';
                const rawStr = String(rawReplyText || '');
                const footer = document.createElement('div');
                footer.className = 'mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-400 dark:text-slate-500';
                const modeSpan = document.createElement('span');
                modeSpan.className = 'font-semibold tracking-wide shrink-0';
                modeSpan.textContent = modeBadge;

                const actionsWrap = document.createElement('div');
                actionsWrap.className = 'flex flex-wrap items-center gap-1';

                const mkActionBtn = (cls, label, title) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `${cls} inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold transition-colors cursor-pointer`;
                    btn.setAttribute('data-raw-reply', rawStr);
                    btn.setAttribute('title', title);
                    btn.textContent = label;
                    return btn;
                };

                actionsWrap.appendChild(mkActionBtn('ask-ai-save-note-btn', '📝 Note', 'Personal Note में सेव करें'));
                actionsWrap.appendChild(mkActionBtn('ask-ai-add-task-btn', '✅ Task', 'आज के टास्क में जोड़ें'));
                actionsWrap.appendChild(mkActionBtn('ask-ai-copy-reply-btn', '📋 Copy', 'Copy reply'));

                footer.appendChild(modeSpan);
                footer.appendChild(actionsWrap);
                bubbleDiv.appendChild(footer);
            };

            const scrollChatToBottomSmooth = () => {
                if (!messagesContainer) return;
                const distFromBottom = messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight;
                if (distFromBottom < 180) {
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                }
            };

            const appendMessage = (text, isUser = false) => {
                const msgDiv = document.createElement('div');
                msgDiv.className = `flex gap-2 max-w-[88%] ${isUser ? 'self-end flex-row-reverse' : ''}`;

                let avatarHtml = '';
                if (!isUser) {
                    avatarHtml = `
                        <div class="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center shrink-0 mt-1">
                            <i data-lucide="bot" class="w-3 h-3 text-indigo-600 dark:text-indigo-400"></i>
                        </div>
                    `;
                }

                const bubbleClass = isUser
                    ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-none shadow-sm'
                    : 'bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-gray-700 text-gray-700 dark:text-gray-200 markdown-body break-words';

                const formattedText = !isUser
                    ? renderAskAiMarkdownSafe(text, false)
                    : (typeof window.escapeHtml === 'function' ? window.escapeHtml(text) : text).replace(/\n/g, '<br>');

                msgDiv.innerHTML = `
                    ${avatarHtml}
                    <div class="p-3 text-sm ${bubbleClass}">
                        ${formattedText}
                    </div>
                `;

                messagesContainer?.appendChild(msgDiv);
                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;
                if (typeof lucide !== 'undefined') lucide.createIcons();
            };

            const createLiveBotBubble = () => {
                const msgDiv = document.createElement('div');
                msgDiv.className = 'flex gap-2 max-w-[90%] contain-layout';

                const avatarHtml = `
                    <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 mt-1 text-white shadow-sm">
                        <i data-lucide="bot" class="w-3.5 h-3.5"></i>
                    </div>
                `;

                const bubbleDiv = document.createElement('div');
                bubbleDiv.className = 'p-3 text-sm bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-gray-700 text-gray-700 dark:text-gray-200 markdown-body leading-relaxed break-words min-w-0 contain-layout';

                const contentDiv = document.createElement('div');
                bubbleDiv.appendChild(contentDiv);

                msgDiv.innerHTML = avatarHtml;
                msgDiv.appendChild(bubbleDiv);
                messagesContainer?.appendChild(msgDiv);
                if (typeof lucide !== 'undefined') lucide.createIcons();
                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;

                return { msgDiv, bubbleDiv, contentDiv };
            };

            // Smooth typewriter fallback used only when JSON /api/chat fallback or offline reply is rendered
            const streamBotMessage = (fullText, groundingSourcesOrCallback, maybeCallback, modeUsed = activeChatMode) => {
                const groundingSources = Array.isArray(groundingSourcesOrCallback) ? groundingSourcesOrCallback : [];
                const onComplete = typeof groundingSourcesOrCallback === 'function' ? groundingSourcesOrCallback : maybeCallback;
                const { bubbleDiv, contentDiv } = createLiveBotBubble();

                const cleanText = String(fullText ?? '');
                const totalLength = cleanText.length;
                let currentIndex = 0;
                let lastScrollHeight = messagesContainer ? messagesContainer.scrollHeight : 0;

                const chunkSize = totalLength > 500 ? 24 : (totalLength > 200 ? 14 : 8);
                const streamInterval = 28;

                const finalizeRender = () => {
                    contentDiv.innerHTML = renderAskAiMarkdownSafe(cleanText, false);
                    const sourcesHtml = buildSourcesHtmlBlock(groundingSources);
                    if (sourcesHtml) {
                        const srcWrap = document.createElement('div');
                        srcWrap.innerHTML = sourcesHtml;
                        bubbleDiv.appendChild(srcWrap);
                    }
                    appendBotFooterBar(bubbleDiv, cleanText, modeUsed);
                    requestAnimationFrame(() => {
                        scrollChatToBottomSmooth();
                    });
                    if (typeof onComplete === 'function') onComplete();
                };

                const timer = setInterval(() => {
                    currentIndex += chunkSize;
                    if (currentIndex >= totalLength) {
                        currentIndex = totalLength;
                        clearInterval(timer);
                        finalizeRender();
                        return;
                    }
                    while (currentIndex < totalLength && cleanText[currentIndex] !== ' ' && cleanText[currentIndex] !== '\n' && (currentIndex % chunkSize) < 12) {
                        currentIndex++;
                    }
                    if (currentIndex >= totalLength) {
                        currentIndex = totalLength;
                        clearInterval(timer);
                        finalizeRender();
                        return;
                    }
                    contentDiv.innerHTML = renderAskAiMarkdownSafe(cleanText.substring(0, currentIndex), true);
                    if (messagesContainer && messagesContainer.scrollHeight !== lastScrollHeight) {
                        lastScrollHeight = messagesContainer.scrollHeight;
                        scrollChatToBottomSmooth();
                    }
                }, streamInterval);
            };

            const appendNoticeMessage = (noticeText, isQuota = false) => {
                const msgDiv = document.createElement('div');
                msgDiv.className = 'flex gap-2 max-w-[90%] animate-fade-in';
                const toneClasses = isQuota
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-100'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-700/60 text-rose-900 dark:text-rose-100';
                const iconBg = isQuota
                    ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300'
                    : 'bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300';
                msgDiv.innerHTML = `
                    <div class="w-6 h-6 rounded-full ${iconBg} flex items-center justify-center shrink-0 mt-1">
                        <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i>
                    </div>
                    <div class="p-3 text-xs sm:text-sm rounded-2xl rounded-tl-none shadow-sm border ${toneClasses} markdown-body leading-relaxed break-words">
                        ${renderAskAiMarkdownSafe(noticeText, false)}
                    </div>
                `;
                messagesContainer?.appendChild(msgDiv);
                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;
                if (typeof lucide !== 'undefined') lucide.createIcons();
            };

            // Auto-resize textarea
            input?.addEventListener('input', function () {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
                if (this.value.trim() === '') this.style.height = 'auto';
            });

            // Handle Enter key to send
            input?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    form.dispatchEvent(new Event('submit'));
                }
            });

            const showTypingIndicator = (userQuery = '') => {
                const mode = classifyAskAiModeClient(userQuery);
                const msgDiv = document.createElement('div');
                msgDiv.id = 'typing-indicator';
                msgDiv.setAttribute('data-askai-mode', mode);
                msgDiv.className = 'flex gap-2 max-w-[90%]';

                let innerBubbleHtml = '';
                const statusLabel = MODE_META[mode]?.statusText || '';
                if (statusLabel) {
                    innerBubbleHtml = `
                        <div class="bg-white dark:bg-slate-800 px-3.5 py-2 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-2">
                            <span class="ask-ai-status-shimmer text-xs font-bold tracking-wide">${statusLabel}</span>
                        </div>
                    `;
                } else {
                    innerBubbleHtml = `
                        <div class="bg-white dark:bg-slate-800 px-3.5 py-2.5 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-1.5">
                            <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                            <div class="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style="animation-delay: 0.15s"></div>
                            <div class="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style="animation-delay: 0.3s"></div>
                        </div>
                    `;
                }

                msgDiv.innerHTML = `
                    <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 mt-1 text-white shadow-sm">
                        <i data-lucide="bot" class="w-3.5 h-3.5"></i>
                    </div>
                    ${innerBubbleHtml}
                `;
                messagesContainer?.appendChild(msgDiv);
                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return mode;
            };

            const removeTypingIndicator = () => {
                const indicator = document.getElementById('typing-indicator');
                if (indicator) indicator.remove();
            };

            const generateClientSideFallbackReply = (userMsg) => {
                const msg = String(userMsg || '').trim().toLowerCase();
                if (msg.includes('creator') || msg.includes('developer') || msg.includes('बनाया') || msg.includes('डेवलपर') || msg.includes('architect') || msg.includes('who made') || msg.includes('किसने') || msg.includes('परवेज') || msg.includes('pravej')) {
                    return 'इस AI Study Tracker ऐप को **परवेज़ अहमद (Pravej Ahmad / Appdesigned@PR_Ahmad)** ने बनाया है। वे एक कॉम्पिटिटिव एग्ज़ाम के छात्र हैं जिन्होंने इसे AI की मदद से अपनी पढ़ाई और करियर (Govt + Private) को अनुशासित तरीके से ट्रैक करने के लिए बनाया है।';
                }
                if (msg.includes('mcp') || msg.includes('ai model') || msg.includes('कनेक्ट') || msg.includes('connect') || msg.includes('कितने एआई') || msg.includes('कौन-कौन')) {
                    return `🤖 **MCP और जुड़े हुए AI मॉडल्स की जानकारी:**\n\n` +
                        `• **सक्रिय जुड़े हुए AI मॉडल्स:** Claude AI, ChatGPT AI, Grok AI, और Vibe AI।\n` +
                        `• **Career Auto-Sync:** Government व Private दोनों जॉब्स के लिए अलग MCP टूल्स व शेड्यूल्ड प्रॉम्प्ट **AI / MCP Connect** पेज पर उपलब्ध हैं।`;
                }
                if (msg.includes('eligib') || msg.includes('पात्रता') || msg.includes('योग्यता')) {
                    const isOwnerFallback = typeof window.isOwnerKabirSessionV300 === 'function' && window.isOwnerKabirSessionV300();
                    const sName = (typeof data !== 'undefined' && data?.settings?.studentName) || (isOwnerFallback ? 'Kabir 🍁' : 'विद्यार्थी');
                    return `📝 **Personal Notes के लिए आपकी पात्रता (Eligibility):**\n\n` +
                        `• **नाम:** ${sName}\n` +
                        `• **शैक्षणिक योग्यता:** 10th, 12th (PCM), B.Sc (Math Hons), ITI (Electrician Trade)\n` +
                        `• **कंप्यूटर व कौशल:** Tally, KYP (Kushal Yuva Program)`;
                }
                if (msg.includes('task') || msg.includes('टास्क') || msg.includes('आज क्या') || msg.includes('study') || msg.includes('पढ़ाई') || msg.includes('routine')) {
                    const todayStr = typeof getLocalDateString === 'function' ? getLocalDateString() : new Date().toISOString().slice(0, 10);
                    const plan = (typeof data !== 'undefined' && data?.dailyPlan?.[todayStr]?.tasks) ? data.dailyPlan[todayStr].tasks : {};
                    const chs = Object.entries(plan).map(([sub, t]) => `• **${sub}**: ${t.customName || 'चैप्टर'}`);
                    return `📋 **आज का स्टडी प्लान (${todayStr}):**\n\n` + (chs.length > 0 ? chs.join('\n') : 'आज के लिए कोई विशेष टास्क शेड्यूल्ड नहीं है। आप Subjects टैब से रिवीजन शुरू कर सकते हैं!');
                }
                if (msg.includes('exam') || msg.includes('career') || msg.includes('job') || msg.includes('एग्जाम') || msg.includes('फॉर्म') || msg.includes('recruitment')) {
                    const exams = (typeof data !== 'undefined' && Array.isArray(data?.exams)) ? data.exams : [];
                    const activeExams = exams.filter(e => e.status !== 'Recruitment Completed' && e.status !== 'Selected');
                    if (activeExams.length > 0) {
                        return `💼 **आपके सक्रिय Career / Exam रिकॉर्ड्स (${activeExams.length}):**\n\n` + activeExams.slice(0, 5).map(e => `• **${e.name}**: ${e.status || 'Applied'} (${e.examDate || e.date || 'TBD'})`).join('\n');
                    }
                    return '💼 वर्तमान में कोई सक्रिय एग्जाम/जॉब ट्रैक नहीं हो रहा है। आप Career सेक्शन में नया Govt या Private फॉर्म जोड़ सकते हैं!';
                }
                return 'नमस्ते! मैं **येंचैट (Yenchat v2)** हूँ। मैं आपकी पढ़ाई, आज के प्लान, **Government + Private Career**, MCP टूल्स और देश-दुनिया के ताज़ा समाचारों में आपकी सहायता कर सकता हूँ!';
            };
            window.generateClientSideFallbackReply = generateClientSideFallbackReply;

            let activeChatAbort = null;
            const resolveActiveChatUserId = () => {
                try {
                    const direct = (window.currentUser && (window.currentUser.uid || window.currentUser.userId)) || '';
                    const storedMcp = localStorage.getItem('study_tracker_mcp_user_id') || '';
                    const storedAuth = localStorage.getItem('study_tracker_logged_in_uid_v213') || '';
                    return String(direct || storedMcp || storedAuth || 'default_user').trim();
                } catch (_) {
                    return 'default_user';
                }
            };

            const tryLiveStreamChat = async (payload, detectedMode, abortSignal) => {
                const resp = await fetch('/api/chat/stream', {
                    method: 'POST',
                    signal: abortSignal,
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'text/event-stream'
                    },
                    body: JSON.stringify(payload)
                });

                const contentType = String(resp.headers.get('content-type') || '').toLowerCase();
                if (!resp.ok || !contentType.includes('text/event-stream') || !resp.body) {
                    return { handled: false, status: resp.status };
                }

                const reader = resp.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let sseBuffer = '';
                let fullReply = '';
                let liveBubble = null;
                let effectiveMode = detectedMode;
                let groundingSources = [];
                let streamErrorMsg = '';
                let lastRenderTs = 0;

                const renderPartial = (force = false) => {
                    if (!liveBubble) return;
                    const now = Date.now();
                    if (!force && now - lastRenderTs < 45) return;
                    lastRenderTs = now;
                    liveBubble.contentDiv.innerHTML = renderAskAiMarkdownSafe(fullReply, true);
                    scrollChatToBottomSmooth();
                };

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
                        try {
                            parsed = JSON.parse(dataLines.join('\n'));
                        } catch (_) {
                            continue;
                        }
                        if (parsed?.meta && parsed?.mode) {
                            effectiveMode = parsed.mode;
                        }
                        if (typeof parsed?.delta === 'string' && parsed.delta.length > 0) {
                            if (!liveBubble) {
                                removeTypingIndicator();
                                liveBubble = createLiveBotBubble();
                            }
                            fullReply += parsed.delta;
                            renderPartial(false);
                        }
                        if (parsed?.done) {
                            if (parsed.mode) effectiveMode = parsed.mode;
                            if (Array.isArray(parsed.groundingSources)) groundingSources = parsed.groundingSources;
                        }
                        if (parsed?.error || parsed?.userMessage) {
                            streamErrorMsg = parsed.userMessage || parsed.error;
                        }
                    }
                }

                if (fullReply.trim()) {
                    if (!liveBubble) {
                        removeTypingIndicator();
                        liveBubble = createLiveBotBubble();
                    }
                    liveBubble.contentDiv.innerHTML = renderAskAiMarkdownSafe(fullReply, false);
                    const sourcesHtml = buildSourcesHtmlBlock(groundingSources);
                    if (sourcesHtml) {
                        const srcWrap = document.createElement('div');
                        srcWrap.innerHTML = sourcesHtml;
                        liveBubble.bubbleDiv.appendChild(srcWrap);
                    }
                    appendBotFooterBar(liveBubble.bubbleDiv, fullReply, effectiveMode);
                    chatHistory.push({ role: 'model', text: fullReply });
                    requestAnimationFrame(() => scrollChatToBottomSmooth());
                    return { handled: true };
                }

                if (streamErrorMsg) {
                    removeTypingIndicator();
                    appendNoticeMessage(streamErrorMsg, /429|सीमा|quota/i.test(streamErrorMsg));
                    return { handled: true };
                }

                return { handled: false, status: resp.status };
            };

            form?.addEventListener('submit', async (e) => {
                e.preventDefault();

                const text = input.value.trim();
                if (!text) return;

                if (activeChatAbort) {
                    try { activeChatAbort.abort(); } catch (_) { /* previous stream already ended */ }
                }
                activeChatAbort = (typeof AbortController !== 'undefined') ? new AbortController() : null;

                if (typeof marked === 'undefined' && typeof window.__stLoadScriptOnce === 'function') {
                    window.__stLoadScriptOnce('https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js');
                }

                input.value = '';
                input.style.height = 'auto';
                input.disabled = true;
                sendBtn.disabled = true;

                appendMessage(text, true);
                chatHistory.push({ role: 'user', text: text });
                const detectedMode = showTypingIndicator(text);

                try {
                    const mcpUserId = resolveActiveChatUserId();
                    const requestPayload = {
                        message: text,
                        history: chatHistory.slice(-8),
                        userId: mcpUserId,
                        mode: activeChatMode
                    };

                    // Primary: Real SSE Token-by-Token Streaming (/api/chat/stream)
                    let streamResult = { handled: false };
                    try {
                        streamResult = await tryLiveStreamChat(requestPayload, detectedMode, activeChatAbort ? activeChatAbort.signal : undefined);
                    } catch (streamErr) {
                        if (streamErr && streamErr.name === 'AbortError') {
                            removeTypingIndicator();
                            return;
                        }
                        streamResult = { handled: false };
                    }

                    if (streamResult.handled) {
                        return;
                    }

                    // Fallback: JSON endpoint (/api/chat)
                    const response = await fetch('/api/chat', {
                        method: 'POST',
                        signal: activeChatAbort ? activeChatAbort.signal : undefined,
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify(requestPayload)
                    });

                    const rawText = await response.text();
                    let respData = null;
                    if (rawText && !rawText.trim().startsWith('<')) {
                        try {
                            respData = JSON.parse(rawText);
                        } catch (_) {
                            respData = null;
                        }
                    }

                    if (!response.ok || (respData && respData.success === false)) {
                        removeTypingIndicator();
                        const isQuotaErr = response.status === 429 || respData?.errorCode === 'GEMINI_QUOTA_EXHAUSTED';
                        const errNotice = (respData && (respData.userMessage || respData.error))
                            ? (respData.userMessage || respData.error)
                            : (isQuotaErr
                                ? '⚠️ **Gemini AI की मुफ़्त सीमा अभी अस्थायी रूप से पूरी हो गई है (429)**\n\nकृपया कुछ सेकंड बाद दोबारा पूछें।'
                                : '⚠️ **AI सेवा से उत्तर प्राप्त नहीं हो सका**\n\nकृपया थोड़ी देर बाद दोबारा प्रयास करें।');
                        appendNoticeMessage(errNotice, isQuotaErr);
                        return;
                    }

                    removeTypingIndicator();

                    if (respData && respData.reply) {
                        const sources = Array.isArray(respData.groundingSources) ? respData.groundingSources : [];
                        const resolvedMode = respData.mode || detectedMode;
                        streamBotMessage(respData.reply, sources, () => {
                            chatHistory.push({ role: 'model', text: respData.reply });
                        }, resolvedMode);
                    } else {
                        appendNoticeMessage('⚠️ **AI से कोई उत्तर प्राप्त नहीं हुआ।** कृपया अपना प्रश्न दोबारा भेजें।', false);
                    }
                } catch (error) {
                    removeTypingIndicator();
                    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                        const offlineReply = `📡 **ऑफ़लाइन मोड:** अभी इंटरनेट उपलब्ध नहीं है, इसलिए स्थानीय जानकारी दिखाई जा रही है:\n\n` + generateClientSideFallbackReply(text);
                        streamBotMessage(offlineReply, () => {
                            chatHistory.push({ role: 'model', text: offlineReply });
                        }, activeChatMode);
                    } else {
                        appendNoticeMessage('⚠️ **सर्वर से कनेक्शन स्थापित नहीं हो सका।** कृपया अपना इंटरनेट जांचें और दोबारा प्रयास करें।', false);
                    }
                } finally {
                    input.disabled = false;
                    sendBtn.disabled = false;
                    input.focus();
                }
            });
        });