/**
 * AI Study Tracker v2.18.47 — Official Clock Tab (Alarms, Reminders, Timer, Stopwatch, Settings), Universal Per-Item Custom Ringtone Engine,
 * and Smart Android/Web Notification Center Engine.
 *
 * Modules exposed cleanly on `window`:
 *  - window.STRingtoneEngine   : Built-in WebAudio tones + IndexedDB MP3 + Android SAF MP3 + Android Phone Ringtone Picker
 *  - window.STClockEngine      : Official Clock Tab (Alarms, Reminders, Timer, Stopwatch w/ Laps, Clock Settings)
 *  - window.STClockTimer       : Pomodoro & Custom Study Timer inside Clock Tab (Hours/Min + Custom Ringtone)
 *  - window.STSmartNotify      : Smart 6-Category Notification Engine + Quiet Hours (22:00-06:00) + Anti-Spam Caps + Closed-App Test
 *  - window.renderClockPage    : Page renderer called by navigateTo('clock')
 */
(function () {
    'use strict';

    const BUILTIN_TONES = [
        { id: 'classic_bell', label: 'Classic Alarm', labelHi: 'क्लासिक अलार्म' },
        { id: 'soft_sunrise', label: 'Soft Sunrise', labelHi: 'सॉफ्ट सनराइज' },
        { id: 'focus_bell', label: 'Focus Bell', labelHi: 'फोकस बेल' },
        { id: 'gentle_chime', label: 'Gentle Chime', labelHi: 'जेंटल चाइम' },
        { id: 'digital_pulse', label: 'Digital Pulse', labelHi: 'डिजिटल पल्स' },
        { id: 'calm_flute', label: 'Calm Flute', labelHi: 'शांत बांसुरी' }
    ];

    const DEFAULT_TONE = { source: 'builtin', id: 'classic_bell', name: 'Classic Alarm', uri: '' };

    const DEFAULT_CLOCK_DATA = () => ({
        alarms: [],
        reminders: [],
        timers: [],
        deletedIds: [],
        settings: {
            format24h: false,
            defaultSnooze: 10,
            vibration: true,
            gradualVolume: true,
            defaultTone: Object.assign({}, DEFAULT_TONE)
        }
    });

    const DEFAULT_SMART_NOTIF = () => ({
        enabled: true,
        quietHoursEnabled: true,
        quietStart: '22:00',
        quietEnd: '06:00',
        dailyCap: 6,
        morningTime: '07:00',
        eveningTime: '19:30',
        categories: {
            examCountdown: true,
            formLastDate: true,
            newJobAdded: true,
            eveningPending: true,
            aiModelSync: true,
            morningPlan: true
        }
    });

    const esc = (s) => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    const isHindi = () => {
        try {
            const d = window.data;
            return ((d && d.settings && d.settings.language) || 'hi') !== 'en';
        } catch (_) {
            return true;
        }
    };

    const hasAndroidBridge = () => {
        try {
            return Boolean(window.AndroidAlarm && typeof window.AndroidAlarm === 'object');
        } catch (_) {
            return false;
        }
    };

    const toast = (msg, type) => {
        try {
            if (typeof window.showToast === 'function') {
                window.showToast(msg, type || 'info');
                return;
            }
            if (typeof window.showUndoToast === 'function') {
                window.showUndoToast(msg, function () {});
                return;
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    const saveAppData = () => {
        try {
            if (typeof window.saveData === 'function') {
                window.saveData(true);
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        syncAllToAndroid();
    };

    const getTodayISO = () => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    const formatClockTime = (hhmm, use24h) => {
        const parts = String(hhmm || '07:00').split(':');
        let h = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        if (isNaN(h) || isNaN(m)) return String(hhmm || '07:00');
        if (use24h) {
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        }
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        if (h === 0) h = 12;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
    };

    // =========================================================================
    // 1. UNIVERSAL PER-ITEM CUSTOM RINGTONE ENGINE (IndexedDB + WebAudio + Android)
    // =========================================================================
    const IDB_NAME = 'st_custom_tones_db_v1';
    const IDB_STORE = 'tones';

    const openToneDb = () => new Promise((resolve, reject) => {
        try {
            if (typeof indexedDB === 'undefined') return reject(new Error('no_idb'));
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error || new Error('idb_open_err'));
        } catch (err) {
            reject(err);
        }
    });

    const saveWebToneBlob = async (file) => {
        const id = 'web_mp3_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        const db = await openToneDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put({
                id,
                name: file.name || 'Custom Audio.mp3',
                type: file.type || 'audio/mpeg',
                blob: file,
                savedAt: Date.now()
            });
            tx.oncomplete = () => resolve({ source: 'web_mp3', id, name: file.name || 'Custom Audio.mp3', uri: '' });
            tx.onerror = () => reject(tx.error || new Error('idb_put_err'));
        });
    };

    const getWebToneRecord = async (id) => {
        if (!id) return null;
        try {
            const db = await openToneDb();
            return new Promise((resolve) => {
                const tx = db.transaction(IDB_STORE, 'readonly');
                const req = tx.objectStore(IDB_STORE).get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (_) {
            return null;
        }
    };

    let activeAudioEl = null;
    let activeAudioUrl = null;
    let activeWebAudioCtx = null;
    let activeLoopTimer = null;
    let pendingNativePickCallbacks = {};
    let nativePickSeq = 1;

    const normalizeTone = (raw) => {
        if (!raw) return Object.assign({}, DEFAULT_TONE);
        if (typeof raw === 'string') {
            const found = BUILTIN_TONES.find(t => t.id === raw);
            return found
                ? { source: 'builtin', id: found.id, name: found.label, uri: '' }
                : Object.assign({}, DEFAULT_TONE);
        }
        return {
            source: String(raw.source || 'builtin'),
            id: String(raw.id || 'classic_bell'),
            name: String(raw.name || 'Classic Alarm'),
            uri: String(raw.uri || '')
        };
    };

    const stopAllAudioPreview = () => {
        if (activeLoopTimer) {
            clearInterval(activeLoopTimer);
            activeLoopTimer = null;
        }
        if (activeAudioEl) {
            try { activeAudioEl.pause(); activeAudioEl.currentTime = 0; } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            activeAudioEl = null;
        }
        if (activeAudioUrl) {
            try { URL.revokeObjectURL(activeAudioUrl); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            activeAudioUrl = null;
        }
        if (activeWebAudioCtx) {
            try { activeWebAudioCtx.close(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            activeWebAudioCtx = null;
        }
        try {
            if (hasAndroidBridge() && typeof window.AndroidAlarm.stopPreview === 'function') {
                window.AndroidAlarm.stopPreview();
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    const playBuiltinOnce = (toneId) => {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            const ctx = new AudioCtx();
            activeWebAudioCtx = ctx;
            const now = ctx.currentTime;
            const patterns = {
                classic_bell: [[880, 0, 0.16, 'triangle'], [1174.66, 0.19, 0.16, 'triangle'], [880, 0.38, 0.18, 'triangle'], [1174.66, 0.59, 0.24, 'triangle']],
                soft_sunrise: [[523.25, 0, 0.28, 'sine'], [659.25, 0.26, 0.28, 'sine'], [783.99, 0.52, 0.36, 'sine'], [1046.5, 0.86, 0.45, 'sine']],
                focus_bell: [[659.25, 0, 0.22, 'sine'], [987.77, 0.24, 0.35, 'sine'], [1318.5, 0.62, 0.4, 'sine']],
                gentle_chime: [[587.33, 0, 0.2, 'sine'], [739.99, 0.2, 0.2, 'sine'], [880, 0.4, 0.3, 'sine'], [1174.66, 0.72, 0.35, 'sine']],
                digital_pulse: [[1046.5, 0, 0.1, 'square'], [1046.5, 0.14, 0.1, 'square'], [1318.5, 0.28, 0.16, 'square'], [1046.5, 0.5, 0.1, 'square']],
                calm_flute: [[440, 0, 0.32, 'sine'], [493.88, 0.32, 0.3, 'sine'], [587.33, 0.62, 0.42, 'sine']]
            };
            const seq = patterns[toneId] || patterns.classic_bell;
            seq.forEach(([freq, offset, dur, wave]) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = wave || 'sine';
                osc.frequency.setValueAtTime(freq, now + offset);
                gain.gain.setValueAtTime(0.001, now + offset);
                gain.gain.exponentialRampToValueAtTime(wave === 'square' ? 0.12 : 0.22, now + offset + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + offset);
                osc.stop(now + offset + dur + 0.02);
            });
            return true;
        } catch (_) {
            return false;
        }
    };

    const previewTone = async (rawTone, loop) => {
        stopAllAudioPreview();
        const tone = normalizeTone(rawTone);

        // 1. Android native ringtone or Android MP3 URI
        if ((tone.source === 'android_mp3' || tone.source === 'android_ringtone') && tone.uri) {
            if (hasAndroidBridge() && typeof window.AndroidAlarm.previewRingtone === 'function') {
                try {
                    window.AndroidAlarm.previewRingtone(tone.uri, tone.source, Boolean(loop));
                    return true;
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
            // Fallback on web browser if synced from phone
            playBuiltinOnce('classic_bell');
            return true;
        }

        // 2. Web / PC locally stored MP3 blob in IndexedDB
        if (tone.source === 'web_mp3' && tone.id) {
            const rec = await getWebToneRecord(tone.id);
            if (rec && rec.blob) {
                try {
                    activeAudioUrl = URL.createObjectURL(rec.blob);
                    activeAudioEl = new Audio(activeAudioUrl);
                    activeAudioEl.loop = Boolean(loop);
                    await activeAudioEl.play();
                    if (!loop) {
                        setTimeout(() => {
                            if (activeAudioEl && !activeAudioEl.loop) stopAllAudioPreview();
                        }, 12000);
                    }
                    return true;
                } catch (_) {
                    playBuiltinOnce('classic_bell');
                    return true;
                }
            }
        }

        // 3. Built-in WebAudio tone
        if (hasAndroidBridge() && typeof window.AndroidAlarm.previewRingtone === 'function' && loop) {
            try {
                window.AndroidAlarm.previewRingtone(tone.id, 'builtin', true);
                return true;
            } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        }
        playBuiltinOnce(tone.id);
        if (loop) {
            activeLoopTimer = setInterval(() => playBuiltinOnce(tone.id), 2000);
        }
        return true;
    };

    // Native Android callback target invoked by WebAppActivity when SAF MP3 or RingtonePicker returns
    window.__stOnAndroidTonePicked = function (cbId, source, uri, displayName) {
        const cb = pendingNativePickCallbacks[cbId];
        delete pendingNativePickCallbacks[cbId];
        if (!cb) return;
        if (!uri) {
            cb(null);
            return;
        }
        cb({
            source: String(source || 'android_ringtone'),
            id: String(source || 'android') + '_' + Date.now(),
            name: String(displayName || (source === 'android_mp3' ? 'Custom MP3' : 'Phone Ringtone')),
            uri: String(uri)
        });
    };

    const pickAudioFile = (onPicked) => {
        if (hasAndroidBridge() && typeof window.AndroidAlarm.pickAudioFile === 'function') {
            const cbId = 'pick_mp3_' + (nativePickSeq++);
            pendingNativePickCallbacks[cbId] = onPicked;
            try {
                window.AndroidAlarm.pickAudioFile(cbId);
                return;
            } catch (_) {
                delete pendingNativePickCallbacks[cbId];
            }
        }
        // Web / PC browser file picker -> store in IndexedDB
        let inp = document.getElementById('st-universal-mp3-input');
        if (!inp) {
            inp = document.createElement('input');
            inp.type = 'file';
            inp.id = 'st-universal-mp3-input';
            inp.accept = 'audio/*,.mp3,.wav,.m4a,.ogg';
            inp.className = 'hidden';
            document.body.appendChild(inp);
        }
        inp.value = '';
        inp.onchange = async () => {
            const file = inp.files && inp.files[0];
            if (!file) return;
            if (file.size > 15 * 1024 * 1024) {
                toast(isHindi() ? 'ऑडियो फाइल 15 MB से कम चुनें।' : 'Please choose an audio file under 15 MB.', 'error');
                return;
            }
            try {
                const saved = await saveWebToneBlob(file);
                toast((isHindi() ? '🎵 रिंगटोन सेव हुई: ' : '🎵 Ringtone saved: ') + saved.name, 'success');
                if (typeof onPicked === 'function') onPicked(saved);
            } catch (_) {
                toast(isHindi() ? 'ऑडियो फाइल लोड नहीं हो पाई।' : 'Could not save audio file.', 'error');
            }
        };
        inp.click();
    };

    const pickPhoneRingtone = (onPicked) => {
        if (hasAndroidBridge() && typeof window.AndroidAlarm.pickSystemRingtone === 'function') {
            const cbId = 'pick_sys_' + (nativePickSeq++);
            pendingNativePickCallbacks[cbId] = onPicked;
            try {
                window.AndroidAlarm.pickSystemRingtone(cbId);
                return;
            } catch (_) {
                delete pendingNativePickCallbacks[cbId];
            }
        }
        toast(
            isHindi()
                ? '📱 फोन की सिस्टम रिंगटोन AI Study Tracker Android APK में सीधे खुलती है। PC/ब्राउज़र पर "Own MP3" या Built-in टोन चुनें।'
                : '📱 Phone system ringtones open inside the AI Study Tracker Android APK. On PC/Web, pick your own MP3 or a built-in tone.',
            'info'
        );
    };

    const toneBadgeLabel = (rawTone) => {
        if (!rawTone || rawTone.source === 'default' || rawTone.id === 'use_default') {
            return isHindi() ? '🎵 डिफ़ॉल्ट टोन' : '🎵 Default tone';
        }
        const t = normalizeTone(rawTone);
        if (t.source === 'android_mp3' || t.source === 'web_mp3') return `🎵 MP3: ${t.name}`;
        if (t.source === 'android_ringtone') return `📱 ${t.name}`;
        const b = BUILTIN_TONES.find(x => x.id === t.id);
        return `🔔 ${b ? (isHindi() ? b.labelHi : b.label) : t.name}`;
    };

    const renderTonePickerBlock = (prefix, rawTone) => {
        const t = normalizeTone(rawTone);
        const hi = isHindi();
        const opts = BUILTIN_TONES.map(b =>
            `<option value="${b.id}" ${t.source === 'builtin' && t.id === b.id ? 'selected' : ''}>🔔 ${hi ? b.labelHi : b.label}</option>`
        ).join('');
        return `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5" data-tone-picker="${esc(prefix)}">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-extrabold text-slate-700 dark:text-slate-200">🎵 ${hi ? 'कस्टम रिंगटोन (Ringtone)' : 'Custom Ringtone'}</span>
                    <span id="${esc(prefix)}-tone-badge" class="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 truncate max-w-[180px]">${esc(toneBadgeLabel(t))}</span>
                </div>
                <input type="hidden" id="${esc(prefix)}-tone-json" value="${esc(JSON.stringify(t))}">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select id="${esc(prefix)}-tone-builtin" onchange="window.STRingtoneEngine.onBuiltinSelect('${esc(prefix)}', this.value)" class="w-full min-h-[42px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100">
                        ${opts}
                    </select>
                    <div class="grid grid-cols-2 gap-1.5">
                        <button type="button" onclick="window.STRingtoneEngine.previewFromPicker('${esc(prefix)}')" class="min-h-[42px] px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">▶ ${hi ? 'सुनें' : 'Preview'}</button>
                        <button type="button" onclick="window.STRingtoneEngine.stop()" class="min-h-[42px] px-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer">⏹ ${hi ? 'रोकें' : 'Stop'}</button>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" onclick="window.STRingtoneEngine.pickMp3ForPicker('${esc(prefix)}')" class="min-h-[42px] px-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold cursor-pointer">
                        📂 ${hi ? 'अपना MP3 चुनें' : 'Pick Own MP3'}
                    </button>
                    <button type="button" onclick="window.STRingtoneEngine.pickPhoneForPicker('${esc(prefix)}')" class="min-h-[42px] px-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold cursor-pointer">
                        📱 ${hi ? 'फोन रिंगटोन' : 'Phone Ringtone'}
                    </button>
                </div>
            </div>
        `;
    };

    const readToneFromPicker = (prefix) => {
        const el = document.getElementById(prefix + '-tone-json');
        if (!el || !el.value) return Object.assign({}, DEFAULT_TONE);
        try { return normalizeTone(JSON.parse(el.value)); } catch (_) { return Object.assign({}, DEFAULT_TONE); }
    };

    const writeToneToPicker = (prefix, toneObj) => {
        const t = normalizeTone(toneObj);
        const el = document.getElementById(prefix + '-tone-json');
        if (el) el.value = JSON.stringify(t);
        const badge = document.getElementById(prefix + '-tone-badge');
        if (badge) badge.textContent = toneBadgeLabel(t);
        const sel = document.getElementById(prefix + '-tone-builtin');
        if (sel && t.source === 'builtin') sel.value = t.id;
        // Fire optional hook if registered for auto-save (e.g. Clock Settings or ClassMate Timer)
        if (window.STRingtoneEngine._pickerChangeHooks && window.STRingtoneEngine._pickerChangeHooks[prefix]) {
            try { window.STRingtoneEngine._pickerChangeHooks[prefix](t); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        }
    };

    window.STRingtoneEngine = {
        BUILTIN_TONES,
        DEFAULT_TONE,
        normalizeTone,
        toneBadgeLabel,
        preview: previewTone,
        stop: stopAllAudioPreview,
        pickAudioFile,
        pickPhoneRingtone,
        renderTonePickerBlock,
        readToneFromPicker,
        writeToneToPicker,
        _pickerChangeHooks: {},
        registerChangeHook(prefix, fn) { this._pickerChangeHooks[prefix] = fn; },
        onBuiltinSelect(prefix, builtinId) {
            const b = BUILTIN_TONES.find(x => x.id === builtinId) || BUILTIN_TONES[0];
            writeToneToPicker(prefix, { source: 'builtin', id: b.id, name: b.label, uri: '' });
        },
        previewFromPicker(prefix) {
            previewTone(readToneFromPicker(prefix), false);
        },
        pickMp3ForPicker(prefix) {
            pickAudioFile((tone) => {
                if (tone) writeToneToPicker(prefix, tone);
            });
        },
        pickPhoneForPicker(prefix) {
            pickPhoneRingtone((tone) => {
                if (tone) writeToneToPicker(prefix, tone);
            });
        }
    };

    // =========================================================================
    // 2. DATA ACCESSORS (clockData + smartNotifications)
    // =========================================================================
    const ensureClockData = () => {
        window.data = window.data || {};
        if (!window.data.clockData || typeof window.data.clockData !== 'object') {
            let localSaved = null;
            try { localSaved = JSON.parse(localStorage.getItem('st_clock_data_v1') || 'null'); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            window.data.clockData = localSaved && typeof localSaved === 'object' ? localSaved : DEFAULT_CLOCK_DATA();
        }
        const cd = window.data.clockData;
        if (!Array.isArray(cd.alarms)) cd.alarms = [];
        if (!Array.isArray(cd.reminders)) cd.reminders = [];
        if (!Array.isArray(cd.timers)) cd.timers = [];
        if (!Array.isArray(cd.deletedIds)) cd.deletedIds = [];
        if (!cd.settings || typeof cd.settings !== 'object') cd.settings = DEFAULT_CLOCK_DATA().settings;
        cd.settings.defaultTone = normalizeTone(cd.settings.defaultTone);
        cd.settings.defaultAlarmTone = cd.settings.defaultAlarmTone ? normalizeTone(cd.settings.defaultAlarmTone) : normalizeTone(cd.settings.defaultTone);
        cd.settings.defaultReminderTone = cd.settings.defaultReminderTone ? normalizeTone(cd.settings.defaultReminderTone) : { source: 'builtin', id: 'gentle_chime', name: 'Gentle Chime', uri: '' };
        if (typeof cd.settings.preAlarmEnabled !== 'boolean') cd.settings.preAlarmEnabled = true;
        if (!cd.settings.preAlarmMinutes || cd.settings.preAlarmMinutes < 5) cd.settings.preAlarmMinutes = 20;
        if (!cd.settings.defaultSnoozeCount || cd.settings.defaultSnoozeCount < 1) cd.settings.defaultSnoozeCount = 5;
        return cd;
    };

    const persistClockLocal = () => {
        try {
            localStorage.setItem('st_clock_data_v1', JSON.stringify(ensureClockData()));
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    const ensureSmartNotifPrefs = () => {
        window.data = window.data || {};
        window.data.settings = window.data.settings || {};
        if (!window.data.settings.smartNotifications || typeof window.data.settings.smartNotifications !== 'object') {
            let localSaved = null;
            try { localSaved = JSON.parse(localStorage.getItem('st_smart_notif_v1') || 'null'); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            window.data.settings.smartNotifications = Object.assign(DEFAULT_SMART_NOTIF(), localSaved || {});
        }
        const sn = window.data.settings.smartNotifications;
        sn.categories = Object.assign(DEFAULT_SMART_NOTIF().categories, sn.categories || {});
        if (!sn.quietStart) sn.quietStart = '22:00';
        if (!sn.quietEnd) sn.quietEnd = '06:00';
        if (!sn.morningTime) sn.morningTime = '07:00';
        if (!sn.eveningTime) sn.eveningTime = '19:30';
        if (!sn.dailyCap || sn.dailyCap < 1) sn.dailyCap = 6;
        return sn;
    };

    const persistSmartNotifLocal = () => {
        try {
            localStorage.setItem('st_smart_notif_v1', JSON.stringify(ensureSmartNotifPrefs()));
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    function syncAllToAndroid() {
        persistClockLocal();
        persistSmartNotifLocal();
        try {
            if (hasAndroidBridge() && typeof window.AndroidAlarm.syncClockAndNotify === 'function') {
                const cmList = (window.data && window.data.classMate && Array.isArray(window.data.classMate.reminders))
                    ? window.data.classMate.reminders
                    : ((window.data && window.data.classmate && Array.isArray(window.data.classmate.reminders))
                        ? window.data.classmate.reminders
                        : []);
                const payload = {
                    clockData: ensureClockData(),
                    smartNotifications: ensureSmartNotifPrefs(),
                    classmateReminders: cmList
                };
                window.AndroidAlarm.syncClockAndNotify(JSON.stringify(payload));
            } else if (hasAndroidBridge() && typeof window.AndroidAlarm.reschedule === 'function') {
                window.AndroidAlarm.reschedule();
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    }

    // =========================================================================
    // 2B. v2.18.48 PC PWA DESKTOP NOTIFICATIONS & BILINGUAL DEEP-LINK ROUTER
    // =========================================================================
    window.__stSendDesktopNotifV248 = function (title, body, opts) {
        opts = opts || {};
        if (hasAndroidBridge()) return false; // Android APK uses native notification channels
        try {
            if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
            const tab = String(opts.tab || 'home');
            const subTab = String(opts.subTab || '');
            const itemId = String(opts.itemId || '');
            const tag = String(opts.tag || ('st_pwa_' + tab + '_' + Math.floor(Date.now() / 5000)));
            const safeTitle = String(title || 'AI Study Tracker');
            const safeBody = String(body || '');

            // Prefer active Service Worker showNotification so clicking focuses/opens the PC PWA cleanly
            if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller) {
                try {
                    navigator.serviceWorker.controller.postMessage({
                        type: 'SHOW_NOTIFICATION',
                        title: safeTitle,
                        body: safeBody,
                        tag,
                        tab,
                        subTab,
                        itemId
                    });
                    return true;
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
            const n = new Notification(safeTitle, {
                body: safeBody,
                icon: '/icon-192.png',
                badge: '/icon-192.png',
                tag
            });
            n.onclick = function () {
                try { window.focus(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                try {
                    if (typeof window.__stOpenDeepLinkV248 === 'function') {
                        window.__stOpenDeepLinkV248(tab, subTab, itemId);
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                try { n.close(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            };
            return true;
        } catch (_) {
            return false;
        }
    };

    window.__stOpenDeepLinkV248 = function (rawRoute, rawSubTab, rawItemId) {
        const route = String(rawRoute || 'home').trim().toLowerCase();
        const subTab = String(rawSubTab || '').trim().toLowerCase();
        const itemId = String(rawItemId || '').trim();
        const nav = (pageId) => {
            try {
                if (typeof window.navigateTo === 'function') window.navigateTo(pageId);
            } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        };
        const clickFirstMatching = (selectors) => {
            for (let i = 0; i < selectors.length; i++) {
                try {
                    const el = document.querySelector(selectors[i]);
                    if (el) { el.click(); return true; }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
            return false;
        };

        if (route === 'clock' || route === 'alarm' || route === 'alarms' || route === 'timer' || route === 'stopwatch') {
            const targetSub = subTab || (['alarms', 'reminders', 'timer', 'stopwatch', 'settings'].includes(route) ? route : 'alarms');
            nav('clock');
            setTimeout(() => {
                try {
                    if (window.STClockEngine && typeof window.STClockEngine.setTab === 'function') {
                        window.STClockEngine.setTab(targetSub);
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }, 90);
            return true;
        }
        if (route === 'classmate' || route === 'classmate_reminders' || route === 'ai_classmate') {
            nav('classmate');
            return true;
        }
        if (route === 'selected_recruitments' || route === 'selected' || route === 'recruit') {
            nav('exams');
            setTimeout(() => {
                try {
                    if (typeof window.setCareerSectorV244 === 'function') window.setCareerSectorV244('govt');
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                if (!clickFirstMatching([
                    '.exam-filter-btn[data-filter="selected_recruitments"]',
                    '[data-filter="selected_recruitments"]',
                    '[data-exam-tab="selected_recruitments"]',
                    '[data-tab="selected_recruitments"]',
                    '#tab-selected-recruitments',
                    '#exams-tab-selected-recruitments',
                    'button[onclick*="selected_recruitments"]'
                ])) {
                    try {
                        if (typeof window.switchExamsTab === 'function') window.switchExamsTab('selected_recruitments');
                    } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                }
            }, 140);
            return true;
        }
        if (route === 'upcoming_recruitments' || route === 'recruitments' || route === 'upcoming_forms') {
            nav('exams');
            setTimeout(() => {
                if (!clickFirstMatching([
                    '.exam-filter-btn[data-filter="upcoming_forms"]',
                    '[data-filter="upcoming_forms"]',
                    '[data-exam-tab="upcoming_recruitments"]',
                    '[data-tab="upcoming_recruitments"]',
                    '#tab-upcoming-recruitments',
                    'button[onclick*="upcoming_recruitments"]'
                ])) {
                    try {
                        if (typeof window.switchExamsTab === 'function') window.switchExamsTab('upcoming_recruitments');
                    } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                }
            }, 140);
            return true;
        }
        if (route === 'exams' || route === 'exam' || route === 'career') {
            nav('exams');
            return true;
        }
        if (route === 'other' || route === 'other_tasks' || route === 'othertasks') {
            nav('home');
            setTimeout(() => {
                clickFirstMatching([
                    '#home-other-tasks-card',
                    '[data-home-tab="other"]',
                    'button[onclick*="other-tasks"]'
                ]);
                const el = document.getElementById('other-tasks-list') || document.getElementById('dashboard-other-tasks-container') || document.getElementById('other-tasks-card');
                if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 160);
            return true;
        }
        if (route === 'progress' || route === 'analytics') {
            nav('settings');
            setTimeout(() => {
                try {
                    if (typeof window.openSettingsSubpageV219 === 'function') window.openSettingsSubpageV219('analytics');
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }, 140);
            return true;
        }
        if (route === 'notes' || route === 'notices') {
            nav('notices');
            return true;
        }
        if (route === 'mcp' || route === 'ai') {
            nav('mcp');
            return true;
        }
        if (route === 'subjects' || route === 'syllabus') {
            nav('subjects');
            return true;
        }
        if (route === 'settings') {
            nav('settings');
            if (subTab) {
                setTimeout(() => {
                    try {
                        if (typeof window.openSettingsSubpageV219 === 'function') window.openSettingsSubpageV219(subTab);
                    } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                }, 140);
            }
            return true;
        }
        // Default: home / day / today / todaytask
        nav('home');
        if (itemId) {
            setTimeout(() => {
                try {
                    const target = document.querySelector(`[data-task-id="${itemId}"], [data-id="${itemId}"]`);
                    if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }, 220);
        }
        return true;
    };

    // =========================================================================
    // 3. OFFICIAL CLOCK TAB (Alarms, Reminders, Stopwatch, Settings)
    // =========================================================================
    const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let clockSubTab = 'alarms';
    let alarmEditMode = false;
    let remEditMode = false;
    let clockMenuOpen = false;
    const formatClockSplitParts = (hhmm, is24h) => {
        const parts = String(hhmm || '06:00').split(':');
        let h = parseInt(parts[0], 10); if (isNaN(h)) h = 6;
        let m = parseInt(parts[1], 10); if (isNaN(m)) m = 0;
        if (is24h) return { main: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, mer: '' };
        const mer = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return { main: `${h12}:${String(m).padStart(2, '0')}`, mer };
    };
    const formatStopwatchSplitHtml = (ms) => {
        const full = formatStopwatch(ms);
        const dotIdx = full.lastIndexOf('.');
        if (dotIdx < 0) return esc(full);
        const head = full.slice(0, dotIdx);
        const tail = full.slice(dotIdx + 1);
        const isZero = ms === 0;
        return `<span class="${isZero ? 'text-[#B4ABAC] dark:text-slate-600' : 'text-slate-900 dark:text-white'}">${head}</span><span class="text-[#5D5F9C] dark:text-indigo-400">.</span><span class="${isZero ? 'text-slate-900 dark:text-white' : 'text-[#5D5F9C] dark:text-indigo-300'}">${tail}</span>`;
    };
    const pdfHeaderHtml = (titleText, showEditItem, isEditing, toggleFn, hi) => `
        <div class="relative flex items-center justify-between px-1 pt-1 pb-2">
            <h3 class="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#1A1C24] dark:text-white leading-none">${esc(titleText)}</h3>
            <div class="flex items-center gap-1">
                ${isEditing ? `<button type="button" onclick="${toggleFn}" class="px-3 py-1 rounded-full bg-[#5D5F9C] text-white text-xs font-bold cursor-pointer">${hi ? 'पूर्ण' : 'Done'}</button>` : ''}
                <button type="button" onclick="window.STClockEngine.toggleMoreMenu()" aria-label="More options" class="w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#1A1C24] dark:text-slate-100 flex items-center justify-center cursor-pointer text-xl font-bold">⋮</button>
            </div>
            ${clockMenuOpen ? `
                <div class="absolute right-1 top-12 z-30 w-44 rounded-2xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200/80 dark:border-slate-700 overflow-hidden py-1">
                    ${showEditItem ? `<button type="button" onclick="window.STClockEngine.toggleMoreMenu();${toggleFn}" class="w-full px-4 py-3 text-left text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">${isEditing ? (hi ? 'एडिट बंद करें' : 'Done editing') : (hi ? 'एडिट करें (Edit)' : 'Edit')}</button><div class="h-px bg-slate-100 dark:bg-slate-700 mx-3"></div>` : ''}
                    <button type="button" onclick="window.STClockEngine.toggleMoreMenu();window.STClockEngine.setTab('settings')" class="w-full px-4 py-3 text-left text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">${hi ? 'सेटिंग्स (Settings)' : 'Settings'}</button>
                </div>
            ` : ''}
        </div>
    `;
    const pdfToggleHtml = (checked, onchangeAttr) => `
        <label class="relative inline-flex items-center cursor-pointer shrink-0" onclick="event.stopPropagation()">
            <input type="checkbox" ${checked ? 'checked' : ''} onchange="${onchangeAttr}" class="sr-only peer">
            <div class="w-[48px] h-[26px] rounded-full bg-transparent border-[1.8px] border-[#C5C7D4] dark:border-slate-600 peer-checked:border-[#5D5F9C] peer-checked:bg-[#5D5F9C]/15 transition-colors"></div>
            <div class="absolute left-[3px] top-[3px] w-[20px] h-[20px] rounded-full bg-white dark:bg-slate-900 border-[2px] border-[#C5C7D4] dark:border-slate-500 peer-checked:border-[#5D5F9C] peer-checked:translate-x-[22px] transition-transform"></div>
        </label>
    `;
    let clockLiveInterval = null;
    let swRunning = false;
    let swStartEpoch = 0;
    let swElapsedMs = 0;
    let swLaps = [];
    let swRafId = 0;
    let clockTickInterval = null;
    let activeRingingItem = null;
    const firedMinuteKeys = new Set();

    const formatStopwatch = (ms) => {
        const totalCs = Math.floor(Math.max(0, ms) / 10);
        const cs = totalCs % 100;
        const totalSec = Math.floor(totalCs / 100);
        const sec = totalSec % 60;
        const totalMin = Math.floor(totalSec / 60);
        const min = totalMin % 60;
        const hr = Math.floor(totalMin / 60);
        if (hr > 0) {
            return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
        }
        return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    };

    const computeNextTriggerMs = (item, isReminder) => {
        if (!item || !item.enabled) return null;
        const now = new Date();
        const [hh, mm] = String(item.time || '07:00').split(':').map(n => parseInt(n, 10));
        if (isNaN(hh) || isNaN(mm)) return null;

        const skippedSet = new Set(Array.isArray(item.skippedDates) ? item.skippedDates.map(String) : []);
        const toLocalIso = (dtObj) => `${dtObj.getFullYear()}-${String(dtObj.getMonth() + 1).padStart(2, '0')}-${String(dtObj.getDate()).padStart(2, '0')}`;
        const matchesCycleOrWeek = (dtObj) => {
            if (window.stRoutineCycleV219 && typeof window.stRoutineCycleV219.matchesRepeatSchedule === 'function') {
                return window.stRoutineCycleV219.matchesRepeatSchedule(item, dtObj);
            }
            const daysArr = Array.isArray(item.days) && item.days.length > 0 ? item.days : null;
            return !daysArr || daysArr.includes(dtObj.getDay());
        };
        const isCycle14 = item.repeatMode === 'cycle14' && Array.isArray(item.cycleDays) && item.cycleDays.length > 0;
        if (isReminder) {
            if (isCycle14 || (item.repeat === 'custom' && Array.isArray(item.days) && item.days.length > 0)) {
                for (let add = 0; add <= 28; add++) {
                    const cand = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, hh, mm, 0, 0);
                    if (cand.getTime() <= now.getTime()) continue;
                    if (skippedSet.has(toLocalIso(cand))) continue;
                    if (matchesCycleOrWeek(cand)) return cand.getTime();
                }
                return null;
            }
            if (item.date) {
                const p = String(item.date).split('-').map(Number);
                if (p.length === 3 && p[0] > 2000) {
                    const dt = new Date(p[0], p[1] - 1, p[2], hh, mm, 0, 0);
                    if (dt.getTime() > now.getTime() && !skippedSet.has(toLocalIso(dt))) return dt.getTime();
                    if (item.repeat === 'daily') {
                        const nxt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
                        while (nxt.getTime() <= now.getTime() || skippedSet.has(toLocalIso(nxt))) nxt.setDate(nxt.getDate() + 1);
                        return nxt.getTime();
                    }
                    if (item.repeat === 'weekly') {
                        while (dt.getTime() <= now.getTime() || skippedSet.has(toLocalIso(dt))) dt.setDate(dt.getDate() + 7);
                        return dt.getTime();
                    }
                    if (item.repeat === 'monthly') {
                        while (dt.getTime() <= now.getTime() || skippedSet.has(toLocalIso(dt))) dt.setMonth(dt.getMonth() + 1);
                        return dt.getTime();
                    }
                    return null;
                }
            }
        }

        const horizon = isCycle14 ? 28 : 14;
        for (let add = 0; add <= horizon; add++) {
            const cand = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, hh, mm, 0, 0);
            if (cand.getTime() <= now.getTime()) continue;
            if (skippedSet.has(toLocalIso(cand))) continue;
            if (matchesCycleOrWeek(cand)) return cand.getTime();
        }
        return null;
    };

    const getNextUpcomingClockSummary = () => {
        const cd = ensureClockData();
        let best = null;
        cd.alarms.forEach(a => {
            const ts = computeNextTriggerMs(a, false);
            if (ts && (!best || ts < best.ts)) best = { ts, kind: 'alarm', item: a };
        });
        cd.reminders.forEach(r => {
            const ts = computeNextTriggerMs(r, true);
            if (ts && (!best || ts < best.ts)) best = { ts, kind: 'reminder', item: r };
        });
        return best;
    };

    const resolveEffectiveTone = (item, kind) => {
        const cd = ensureClockData();
        const raw = item && item.tone;
        if (!raw || raw.source === 'default' || raw.id === 'use_default') {
            return kind === 'reminder' ? normalizeTone(cd.settings.defaultReminderTone) : normalizeTone(cd.settings.defaultAlarmTone);
        }
        return normalizeTone(raw);
    };

    const formatCountdownLong = (targetMs, hi) => {
        const diffMin = Math.max(1, Math.round((targetMs - Date.now()) / 60000));
        const d = Math.floor(diffMin / 1440);
        const h = Math.floor((diffMin % 1440) / 60);
        const m = diffMin % 60;
        if (hi) {
            const parts = [];
            if (d > 0) parts.push(`${d} दिन`);
            if (h > 0) parts.push(`${h} घंटे`);
            if (m > 0 || parts.length === 0) parts.push(`${m} मिनट`);
            return `${parts.join(' ')} में बजेगा`;
        }
        const parts = [];
        if (d > 0) parts.push(`${d} day${d > 1 ? 's' : ''}`);
        if (h > 0) parts.push(`${h} hour${h > 1 ? 's' : ''}`);
        if (m > 0 || parts.length === 0) parts.push(`${m} minute${m > 1 ? 's' : ''}`);
        return `Ring in ${parts.join(' ')}`;
    };

    const formatCountdownShort = (targetMs) => {
        const diffMin = Math.max(1, Math.round((targetMs - Date.now()) / 60000));
        const d = Math.floor(diffMin / 1440);
        const h = Math.floor((diffMin % 1440) / 60);
        const m = diffMin % 60;
        if (d > 0) return `${d}d ${h}h`;
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m`;
    };

    const repeatDaysText = (days) => {
        const hi = isHindi();
        if (!Array.isArray(days) || days.length === 0) return hi ? 'एक बार (Once)' : 'Once';
        if (days.length === 7) return hi ? 'रोज़ (Daily)' : 'Daily';
        if (days.length === 5 && [1, 2, 3, 4, 5].every(x => days.includes(x))) return hi ? 'सोम–शुक्र (Weekdays)' : 'Weekdays';
        if (days.length === 6 && !days.includes(0)) return hi ? 'सोम–शनि' : 'Mon–Sat';
        return days.slice().sort((a, b) => a - b).map(i => DAY_LABELS[i] || '').join(', ');
    };

    const updateLiveHeroClock = () => {
        const timeEl = document.getElementById('st-clock-live-time');
        const dateEl = document.getElementById('st-clock-live-date');
        if (!timeEl) return;
        const cd = ensureClockData();
        const now = new Date();
        const hh = now.getHours();
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        if (cd.settings.format24h) {
            timeEl.textContent = `${String(hh).padStart(2, '0')}:${mm}:${ss}`;
        } else {
            const h12 = hh % 12 || 12;
            const ap = hh >= 12 ? 'PM' : 'AM';
            timeEl.textContent = `${String(h12).padStart(2, '0')}:${mm}:${ss} ${ap}`;
        }
        if (dateEl) {
            dateEl.textContent = now.toLocaleDateString(isHindi() ? 'hi-IN' : 'en-IN', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            });
        }
    };

    const renderAlarmsTab = (cd, hi) => {
        const list = cd.alarms || [];
        const nextAlarmOnly = (() => {
            let best = null;
            list.forEach(a => {
                const ts = computeNextTriggerMs(a, false);
                if (ts && (!best || ts < best.ts)) best = { ts, item: a };
            });
            return best;
        })();
        const ringHeading = nextAlarmOnly
            ? formatCountdownLong(nextAlarmOnly.ts, hi)
            : (hi ? 'कोई सक्रिय अलार्म नहीं' : 'All alarms off');

        const cards = list.length === 0
            ? `<div class="px-5 py-10 text-center rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2 shadow-xs">
                    <div class="text-3xl opacity-80">⏰</div>
                    <p class="font-bold text-sm text-slate-800 dark:text-slate-100">${hi ? 'अभी कोई अलार्म नहीं लगा है' : 'No alarms set'}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">${hi ? 'नीचे + बटन दबाकर नया अलार्म जोड़ें' : 'Tap + below to add an alarm'}</p>
               </div>`
            : list.map(a => {
                const sp = formatClockSplitParts(a.time, cd.settings.format24h);
                const repBadge = (window.stRoutineCycleV219 && (a.repeatMode === 'cycle14' || (Array.isArray(a.days) && a.days.length > 0)))
                    ? window.stRoutineCycleV219.formatRepeatBadge(a, hi)
                    : repeatDaysText(a.days);
                const todayIsoA = getTodayISO();
                const activeSkipsA = Array.isArray(a.skippedDates) ? a.skippedDates.filter(d => String(d) >= todayIsoA) : [];
                const subtitle = a.label ? `${a.label}, ${repBadge}` : repBadge;
                return `
                <div class="px-5 py-4 rounded-[22px] bg-white dark:bg-slate-900 shadow-[0_2px_10px_rgba(30,41,59,0.04)] border border-white dark:border-slate-800 transition ${a.enabled ? '' : 'opacity-70'}">
                    <div class="flex items-center justify-between gap-3">
                        <button type="button" onclick="window.STClockEngine.openAlarmModal('${esc(a.id)}')" class="min-w-0 flex-1 text-left cursor-pointer">
                            <div class="flex items-baseline gap-1.5">
                                <span class="text-[31px] sm:text-[34px] font-medium tracking-tight tabular-nums leading-none ${a.enabled ? 'text-[#111318] dark:text-white' : 'text-[#9DA1AB] dark:text-slate-500'}">${esc(sp.main)}</span>
                                ${sp.mer ? `<span class="text-[13px] font-semibold uppercase ${a.enabled ? 'text-[#111318] dark:text-slate-200' : 'text-[#9DA1AB] dark:text-slate-500'}">${esc(sp.mer)}</span>` : ''}
                            </div>
                            <div class="mt-1.5 text-[12px] sm:text-[13px] font-normal ${a.enabled ? 'text-[#7A7E89] dark:text-slate-400' : 'text-[#A6AAB5] dark:text-slate-500'} truncate">
                                ${esc(subtitle)}${activeSkipsA.length > 0 ? ` • ⏭️ ${esc(activeSkipsA[0])}` : ''}
                            </div>
                        </button>
                        ${alarmEditMode
                            ? `<div class="flex items-center gap-1.5 shrink-0">
                                    <button type="button" onclick="window.STClockEngine.previewItemTone('alarm','${esc(a.id)}')" title="Preview" class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-sm cursor-pointer">🔊</button>
                                    <button type="button" onclick="window.STClockEngine.deleteAlarm('${esc(a.id)}')" title="Delete" class="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 text-sm cursor-pointer">🗑️</button>
                               </div>`
                            : pdfToggleHtml(a.enabled, `window.STClockEngine.toggleAlarm('${esc(a.id)}', this.checked)`)}
                    </div>
                    ${activeSkipsA.length > 0 && alarmEditMode ? `<div class="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800"><button type="button" onclick="window.STClockEngine.undoSkipAlarm('${esc(a.id)}')" class="text-[11px] font-bold text-amber-700 dark:text-amber-300 cursor-pointer">↩ ${hi ? 'स्किप हटाएँ' : 'Undo skip'}</button></div>` : ''}
                </div>`;
            }).join('');

        return `
            <div class="space-y-3">
                ${pdfHeaderHtml(hi ? 'अलार्म' : 'Alarm', list.length > 0, alarmEditMode, 'window.STClockEngine.toggleAlarmEditMode()', hi)}
                <div class="text-center text-[15px] sm:text-[16px] font-semibold text-[#181A22] dark:text-slate-200 pb-1 tracking-tight">${esc(ringHeading)}</div>
                <div class="space-y-3">${cards}</div>
                <div class="pt-5 pb-2 flex justify-center">
                    <button type="button" onclick="window.STClockEngine.openAlarmModal()" aria-label="${hi ? 'नया अलार्म जोड़ें' : 'Add Alarm'}" class="w-14 h-14 rounded-full bg-[#5D5F9C] hover:bg-[#4e5088] text-white text-[32px] font-light leading-none shadow-lg shadow-[#5D5F9C]/35 flex items-center justify-center cursor-pointer active:scale-95 transition">+</button>
                </div>
            </div>
        `;
    };

    const renderRemindersTab = (cd, hi) => {
        const list = cd.reminders || [];
        const todayIsoR = getTodayISO();
        const cards = list.length === 0
            ? `<div class="px-5 py-10 text-center rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2 shadow-xs">
                    <div class="text-3xl opacity-80">🔔</div>
                    <p class="font-bold text-sm text-slate-800 dark:text-slate-100">${hi ? 'कोई रिमाइंडर नहीं लगा है' : 'No reminders set'}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">${hi ? 'नीचे + दबाकर 1 बार बजने वाला रिमाइंडर जोड़ें' : 'Tap + below for a one-time reminder'}</p>
               </div>`
            : list.map(r => {
                const sp = formatClockSplitParts(r.time, cd.settings.format24h);
                const remRepLabel = (r.repeatMode === 'cycle14' && window.stRoutineCycleV219)
                    ? window.stRoutineCycleV219.formatRepeatBadge(r, hi)
                    : (r.repeat === 'custom' && window.stRoutineCycleV219 ? window.stRoutineCycleV219.formatRepeatBadge(r, hi) : (r.repeat || 'once'));
                const activeSkipsR = Array.isArray(r.skippedDates) ? r.skippedDates.filter(d => String(d) >= todayIsoR) : [];
                return `
                <div class="px-5 py-4 rounded-[22px] bg-white dark:bg-slate-900 shadow-[0_2px_10px_rgba(30,41,59,0.04)] border border-white dark:border-slate-800 transition ${r.enabled ? '' : 'opacity-70'}">
                    <div class="flex items-center justify-between gap-3">
                        <button type="button" onclick="window.STClockEngine.openReminderModal('${esc(r.id)}')" class="min-w-0 flex-1 text-left cursor-pointer">
                            <div class="flex items-baseline gap-1.5">
                                <span class="text-[28px] sm:text-[31px] font-medium tracking-tight tabular-nums leading-none ${r.enabled ? 'text-[#111318] dark:text-white' : 'text-[#9DA1AB] dark:text-slate-500'}">${esc(sp.main)}</span>
                                ${sp.mer ? `<span class="text-[12px] font-semibold uppercase ${r.enabled ? 'text-[#111318] dark:text-slate-200' : 'text-[#9DA1AB] dark:text-slate-500'}">${esc(sp.mer)}</span>` : ''}
                                <span class="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">1×</span>
                            </div>
                            <div class="mt-1.5 text-[13px] font-semibold ${r.enabled ? 'text-[#2C2F3A] dark:text-slate-200' : 'text-[#A6AAB5] dark:text-slate-500'} truncate">${esc(r.title || (hi ? 'रिमाइंडर' : 'Reminder'))}</div>
                            <div class="mt-0.5 text-[11px] font-normal text-[#7A7E89] dark:text-slate-400 truncate">${esc(r.date || todayIsoR)} • ${esc(remRepLabel)}${activeSkipsR.length > 0 ? ` • ⏭️ ${esc(activeSkipsR[0])}` : ''}</div>
                        </button>
                        ${remEditMode
                            ? `<div class="flex items-center gap-1.5 shrink-0">
                                    <button type="button" onclick="window.STClockEngine.previewItemTone('reminder','${esc(r.id)}')" title="Preview" class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-sm cursor-pointer">🔊</button>
                                    <button type="button" onclick="window.STClockEngine.deleteReminder('${esc(r.id)}')" title="Delete" class="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 text-sm cursor-pointer">🗑️</button>
                               </div>`
                            : pdfToggleHtml(r.enabled, `window.STClockEngine.toggleReminder('${esc(r.id)}', this.checked)`)}
                    </div>
                </div>`;
            }).join('');

        return `
            <div class="space-y-3">
                ${pdfHeaderHtml(hi ? 'रिमाइंडर' : 'Reminders', list.length > 0, remEditMode, 'window.STClockEngine.toggleRemEditMode()', hi)}
                <div class="text-center text-xs font-medium text-[#7A7E89] dark:text-slate-400 pb-1">${hi ? 'ठीक समय पर केवल 1 बार छोटा नोटिफिकेशन बजेगा' : 'Rings once at exact time with a short alert'}</div>
                <div class="space-y-3">${cards}</div>
                <div class="pt-5 pb-2 flex justify-center">
                    <button type="button" onclick="window.STClockEngine.openReminderModal()" aria-label="${hi ? 'नया रिमाइंडर जोड़ें' : 'Add Reminder'}" class="w-14 h-14 rounded-full bg-[#5D5F9C] hover:bg-[#4e5088] text-white text-[32px] font-light leading-none shadow-lg shadow-[#5D5F9C]/35 flex items-center justify-center cursor-pointer active:scale-95 transition">+</button>
                </div>
            </div>
        `;
    };

    const getStopwatchCurrentMs = () => swRunning ? (swElapsedMs + (Date.now() - swStartEpoch)) : swElapsedMs;

    const renderStopwatchTab = (hi) => {
        const curMs = getStopwatchCurrentMs();
        const lapsHtml = swLaps.length === 0
            ? ''
            : `<div class="mt-4 rounded-[20px] bg-white dark:bg-slate-900 shadow-xs border border-white dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                ${swLaps.map(l => `
                    <div class="flex items-center justify-between py-2.5 px-4 text-xs sm:text-sm tabular-nums">
                        <span class="font-semibold text-slate-600 dark:text-slate-300">Lap ${l.num}</span>
                        <span class="font-semibold text-[#5D5F9C] dark:text-indigo-300">+${formatStopwatch(l.lapMs)}</span>
                        <span class="font-semibold text-slate-900 dark:text-white">${formatStopwatch(l.totalMs)}</span>
                    </div>
                `).join('')}
               </div>
               <div class="mt-2.5 flex items-center justify-center gap-2">
                   <button type="button" onclick="window.STClockEngine.swCopyLaps()" class="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer">📋 ${hi ? 'कॉपी' : 'Copy'}</button>
                   <button type="button" onclick="window.STClockEngine.swSaveToNotes()" class="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-xs cursor-pointer">📝 ${hi ? 'नोट्स में सेव' : 'Save Notes'}</button>
               </div>`;

        return `
            <div class="space-y-4">
                ${pdfHeaderHtml(hi ? 'स्टॉपवॉच' : 'Stopwatch', false, false, '', hi)}
                <div class="py-12 sm:py-16 text-center">
                    <div id="st-stopwatch-display" class="text-[52px] sm:text-[68px] font-normal tracking-tight tabular-nums leading-none select-none">${formatStopwatchSplitHtml(curMs)}</div>
                </div>
                <div class="pt-4 pb-2 flex items-center justify-center gap-6">
                    ${curMs > 0 || swRunning ? `<button type="button" onclick="window.STClockEngine.swReset()" aria-label="Reset" class="w-12 h-12 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-md flex items-center justify-center text-lg cursor-pointer active:scale-95 transition">↺</button>` : ''}
                    <button type="button" onclick="window.STClockEngine.swToggle()" aria-label="${swRunning ? 'Pause' : 'Start'}" class="w-16 h-16 rounded-full bg-[#5D5F9C] hover:bg-[#4e5088] text-white shadow-lg shadow-[#5D5F9C]/35 flex items-center justify-center text-2xl cursor-pointer active:scale-95 transition">${swRunning ? '⏸' : '▶'}</button>
                    ${swRunning ? `<button type="button" onclick="window.STClockEngine.swLap()" aria-label="Lap" class="w-12 h-12 rounded-full bg-white dark:bg-slate-900 text-[#5D5F9C] dark:text-indigo-300 shadow-md flex items-center justify-center text-lg font-bold cursor-pointer active:scale-95 transition">🏁</button>` : ''}
                </div>
                ${lapsHtml}
            </div>
        `;
    };

    // =========================================================================
    // 3B. CLOCK STUDY TIMER ENGINE (Pomodoro + Custom Hours/Min + Ringtone)
    // =========================================================================
    const TIMER_STORAGE_KEY = 'study_tracker_cm_timer_v245';
    const TIMER_TONE_KEY = 'st_cm_timer_tone_v1';
    const TIMER_PRESETS = [
        { id: 'pomo25', focus: 25, brk: 5, labelEn: '25 / 5', labelHi: '25 / 5 (क्लासिक)' },
        { id: 'pomo50', focus: 50, brk: 10, labelEn: '50 / 10', labelHi: '50 / 10 (डीप स्टडी)' },
        { id: 'pomo45', focus: 45, brk: 15, labelEn: '45 / 15', labelHi: '45 / 15 (संतुलित)' }
    ];
    const TIMER_CHIPS = [
        { mins: 15, label: '15m' },
        { mins: 30, label: '30m' },
        { mins: 45, label: '45m' },
        { mins: 60, label: '1h' },
        { mins: 90, label: '1.5h' },
        { mins: 120, label: '2h' }
    ];
    const defaultTimerState = () => ({
        mode: 'pomodoro',
        presetId: 'pomo25',
        phase: 'focus',
        customMinutes: 30,
        customLabel: '',
        totalSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        running: false,
        endTimeMs: 0,
        soundEnabled: true,
        completedSessions: 0,
        completedDate: getTodayISO()
    });
    let timerState = defaultTimerState();
    let timerTickHandle = null;

    const clampCustomMins = (v) => Math.max(1, Math.min(720, parseInt(v, 10) || 1));
    const saveTimerState = () => {
        try { localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timerState)); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };
    const loadTimerState = () => {
        try {
            const raw = localStorage.getItem(TIMER_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                timerState = Object.assign(defaultTimerState(), parsed);
                const today = getTodayISO();
                if (timerState.completedDate !== today) {
                    timerState.completedDate = today;
                    timerState.completedSessions = 0;
                }
                if (timerState.running && timerState.endTimeMs > 0) {
                    const left = Math.ceil((timerState.endTimeMs - Date.now()) / 1000);
                    if (left <= 0) {
                        timerState.running = false;
                        timerState.endTimeMs = 0;
                        timerState.remainingSeconds = 0;
                    } else {
                        timerState.remainingSeconds = left;
                    }
                }
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };
    const formatTimerMMSS = (sec) => {
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        const hrs = Math.floor(s / 3600);
        const mins = Math.floor((s % 3600) / 60);
        const rem = s % 60;
        const p = (n) => String(n).padStart(2, '0');
        return hrs > 0 ? `${p(hrs)}:${p(mins)}:${p(rem)}` : `${p(mins)}:${p(rem)}`;
    };
    const getSavedTimerTone = () => {
        try {
            const parsed = JSON.parse(localStorage.getItem(TIMER_TONE_KEY) || 'null');
            if (parsed) return normalizeTone(parsed);
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        return normalizeTone(ensureClockData().settings.defaultTone);
    };
    const playTimerRingtone = (forcePlay) => {
        if (!forcePlay && !timerState.soundEnabled) return;
        previewTone(getSavedTimerTone(), false);
    };
    const syncAndroidNativeTimer = (scheduleIt) => {
        try {
            const hi = isHindi();
            const label = timerState.mode === 'custom'
                ? (timerState.customLabel.trim() || (hi ? 'कस्टम स्टडी टाइमर' : 'Custom Study Timer'))
                : (timerState.phase === 'focus'
                    ? (hi ? 'Pomodoro फोकस पूरा!' : 'Pomodoro Focus Complete!')
                    : (hi ? 'ब्रेक समाप्त — पढ़ाई शुरू करें!' : 'Break Over — Back to Study!'));
            const body = timerState.mode === 'custom'
                ? (hi ? 'आपका स्टडी टाइमर पूरा हो गया है।' : 'Your custom study timer session is complete.')
                : (timerState.phase === 'focus'
                    ? (hi ? 'शानदार! अब छोटा ब्रेक लें।' : 'Great job! Take a short break now.')
                    : (hi ? 'नया फोकस सेशन शुरू करने के लिए तैयार रहें।' : 'Ready for your next focus session.'));
            if (window.ClassMateAlarm && typeof window.ClassMateAlarm.cancelTimer === 'function') {
                if (!scheduleIt) {
                    window.ClassMateAlarm.cancelTimer();
                } else if (timerState.remainingSeconds > 0 && typeof window.ClassMateAlarm.scheduleTimer === 'function') {
                    window.ClassMateAlarm.scheduleTimer(timerState.remainingSeconds, label, body);
                }
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };
    const syncFloatingTimerPill = () => {
        try {
            const activePage = window.activePageId || document.querySelector('.page.active')?.id?.replace('page-', '') || 'home';
            const onClockTimer = activePage === 'clock' && clockSubTab === 'timer';
            const shouldShow = Boolean(timerState.running && !onClockTimer);
            let pill = document.getElementById('st-floating-timer-pill-v247');
            if (!shouldShow) {
                if (pill) pill.remove();
                return;
            }
            if (!pill) {
                pill = document.createElement('button');
                pill.id = 'st-floating-timer-pill-v247';
                pill.type = 'button';
                pill.className = 'fixed bottom-20 lg:bottom-6 left-4 z-[55] flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-lg border border-indigo-400/50 transition active:scale-95 cursor-pointer tabular-nums';
                pill.setAttribute('aria-label', 'Open running Study Timer in Clock');
                pill.onclick = () => {
                    clockSubTab = 'timer';
                    if (typeof window.navigateTo === 'function') window.navigateTo('clock');
                    renderClockPage();
                };
                document.body.appendChild(pill);
            }
            const prefix = timerState.mode === 'pomodoro' && timerState.phase === 'break' ? '☕' : '⏲️';
            pill.textContent = `${prefix} ${formatTimerMMSS(timerState.remainingSeconds)}`;
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };
    const updateTimerLiveDomOnly = () => {
        const timeEl = document.getElementById('clk-timer-display');
        const barEl = document.getElementById('clk-timer-progress-bar');
        const statusEl = document.getElementById('clk-timer-status-text');
        const toggleBtn = document.getElementById('clk-timer-start-pause');
        const hi = isHindi();
        if (timeEl) {
            const _s = Math.max(0, Math.floor(Number(timerState.remainingSeconds) || 0));
            const _p = n => String(n).padStart(2, '0');
            timeEl.textContent = `${_p(Math.floor(_s / 3600))}:${_p(Math.floor((_s % 3600) / 60))}:${_p(_s % 60)}`;
        }
        if (barEl) {
            const pct = timerState.totalSeconds > 0
                ? Math.max(0, Math.min(100, Math.round(((timerState.totalSeconds - timerState.remainingSeconds) / timerState.totalSeconds) * 100)))
                : 0;
            barEl.style.width = `${pct}%`;
        }
        if (statusEl) {
            if (timerState.running) {
                statusEl.textContent = timerState.mode === 'custom'
                    ? (timerState.customLabel.trim() || (hi ? 'कस्टम टाइमर चल रहा है...' : 'Custom timer running...'))
                    : (timerState.phase === 'focus' ? (hi ? 'फोकस सेशन चल रहा है' : 'Focus session running') : (hi ? 'ब्रेक टाइम चल रहा है' : 'Break time running'));
            } else {
                statusEl.textContent = timerState.mode === 'custom'
                    ? (timerState.customLabel.trim() || (hi ? 'कस्टम स्टडी टाइमर तैयार' : 'Custom study timer ready'))
                    : (timerState.phase === 'focus' ? (hi ? 'फोकस के लिए तैयार' : 'Ready to focus') : (hi ? 'ब्रेक के लिए तैयार' : 'Ready for break'));
            }
        }
        if (toggleBtn) {
            toggleBtn.textContent = timerState.running ? '❚❚' : '▶';
        }
        syncFloatingTimerPill();
    };
    const onTimerComplete = () => {
        timerState.running = false;
        timerState.endTimeMs = 0;
        timerState.remainingSeconds = 0;
        syncAndroidNativeTimer(false);
        const hi = isHindi();
        if (timerState.mode === 'custom' || timerState.phase === 'focus') {
            timerState.completedSessions = (Number(timerState.completedSessions) || 0) + 1;
        }
        playTimerRingtone(false);
        try { if (navigator.vibrate) navigator.vibrate([260, 120, 260, 120, 320]); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }

        const notifTitle = timerState.mode === 'custom'
            ? `⏲️ ${timerState.customLabel.trim() || (hi ? 'स्टडी टाइमर पूरा!' : 'Study Timer Done!')}`
            : (timerState.phase === 'focus'
                ? (hi ? '🎯 Pomodoro फोकस पूरा!' : '🎯 Pomodoro Focus Complete!')
                : (hi ? '📚 ब्रेक खत्म — पढ़ाई शुरू करें!' : '📚 Break Over — Time to Study!'));
        const notifBody = timerState.mode === 'custom'
            ? (hi ? 'आपका कस्टम स्टडी सेशन पूरा हो गया है।' : 'Your custom study timer session is complete.')
            : (timerState.phase === 'focus'
                ? (hi ? 'शानदार मेहनत! अब छोटा ब्रेक लें।' : 'Great job! Take a short break now.')
                : (hi ? 'अगला फोकस सेशन शुरू करने का समय।' : 'Ready for your next focus session.'));
        try {
            if (window.StudyTrackerDesktop && typeof window.StudyTrackerDesktop.notify === 'function') {
                window.StudyTrackerDesktop.notify(notifTitle, notifBody);
            } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                new Notification(notifTitle, { body: notifBody, icon: '/icon-192.png', tag: 'st-clock-study-timer' });
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        try {
            if (typeof window.__stSendDesktopNotifV248 === 'function') {
                window.__stSendDesktopNotifV248(notifTitle, isHindi() ? 'आपका स्टडी टाइमर सेशन पूरा हो गया!' : 'Your study timer session finished!', { tab: 'clock', subTab: 'timer', tag: 'st_timer_done_' + Date.now() });
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        toast(notifTitle, 'success');

        if (timerState.mode === 'pomodoro') {
            const preset = TIMER_PRESETS.find(p => p.id === timerState.presetId) || TIMER_PRESETS[0];
            if (timerState.phase === 'focus') {
                timerState.phase = 'break';
                timerState.totalSeconds = preset.brk * 60;
                timerState.remainingSeconds = preset.brk * 60;
            } else {
                timerState.phase = 'focus';
                timerState.totalSeconds = preset.focus * 60;
                timerState.remainingSeconds = preset.focus * 60;
            }
        } else {
            const mins = clampCustomMins(timerState.customMinutes || 30);
            timerState.totalSeconds = mins * 60;
            timerState.remainingSeconds = mins * 60;
        }
        saveTimerState();
        syncFloatingTimerPill();
        if (clockSubTab === 'timer') renderClockPage();
    };
    const ensureTimerTicker = () => {
        if (timerTickHandle) return;
        timerTickHandle = setInterval(() => {
            if (!timerState.running) {
                syncFloatingTimerPill();
                return;
            }
            const left = Math.ceil((timerState.endTimeMs - Date.now()) / 1000);
            if (left <= 0) {
                onTimerComplete();
            } else {
                timerState.remainingSeconds = left;
                updateTimerLiveDomOnly();
            }
        }, 500);
    };

    window.STClockTimer = {
        getState: () => timerState,
        syncFloatingPill: syncFloatingTimerPill,
        action(act, arg) {
            const hi = isHindi();
            if (act === 'mode') {
                timerState.running = false;
                timerState.endTimeMs = 0;
                syncAndroidNativeTimer(false);
                timerState.mode = arg === 'custom' ? 'custom' : 'pomodoro';
                if (timerState.mode === 'pomodoro') {
                    const preset = TIMER_PRESETS.find(p => p.id === timerState.presetId) || TIMER_PRESETS[0];
                    timerState.phase = 'focus';
                    timerState.totalSeconds = preset.focus * 60;
                    timerState.remainingSeconds = preset.focus * 60;
                } else {
                    const mins = clampCustomMins(timerState.customMinutes || 30);
                    timerState.totalSeconds = mins * 60;
                    timerState.remainingSeconds = mins * 60;
                }
            } else if (act === 'preset') {
                const preset = TIMER_PRESETS.find(p => p.id === arg) || TIMER_PRESETS[0];
                timerState.running = false;
                timerState.endTimeMs = 0;
                syncAndroidNativeTimer(false);
                timerState.mode = 'pomodoro';
                timerState.presetId = preset.id;
                timerState.phase = 'focus';
                timerState.totalSeconds = preset.focus * 60;
                timerState.remainingSeconds = preset.focus * 60;
            } else if (act === 'phase') {
                const preset = TIMER_PRESETS.find(p => p.id === timerState.presetId) || TIMER_PRESETS[0];
                timerState.running = false;
                timerState.endTimeMs = 0;
                syncAndroidNativeTimer(false);
                timerState.phase = arg === 'break' ? 'break' : 'focus';
                const mins = timerState.phase === 'break' ? preset.brk : preset.focus;
                timerState.totalSeconds = mins * 60;
                timerState.remainingSeconds = mins * 60;
            } else if (act === 'customHM') {
                const hrEl = document.getElementById('clk-timer-custom-hrs');
                const mnEl = document.getElementById('clk-timer-custom-mins');
                const h = Math.max(0, Math.min(12, parseInt(hrEl ? hrEl.value : '0', 10) || 0));
                const m = Math.max(0, Math.min(59, parseInt(mnEl ? mnEl.value : '0', 10) || 0));
                const totalMins = clampCustomMins(h * 60 + m);
                timerState.customMinutes = totalMins;
                if (!timerState.running && timerState.mode === 'custom') {
                    timerState.totalSeconds = totalMins * 60;
                    timerState.remainingSeconds = totalMins * 60;
                }
            } else if (act === 'customMinutes') {
                const mins = clampCustomMins(arg);
                timerState.customMinutes = mins;
                timerState.mode = 'custom';
                if (!timerState.running) {
                    timerState.totalSeconds = mins * 60;
                    timerState.remainingSeconds = mins * 60;
                }
            } else if (act === 'customLabel') {
                timerState.customLabel = String(arg || '').slice(0, 60);
            } else if (act === 'toggle') {
                if (timerState.running) {
                    timerState.remainingSeconds = Math.max(1, Math.ceil((timerState.endTimeMs - Date.now()) / 1000));
                    timerState.running = false;
                    timerState.endTimeMs = 0;
                    syncAndroidNativeTimer(false);
                } else {
                    if (timerState.remainingSeconds <= 0) timerState.remainingSeconds = timerState.totalSeconds || 1500;
                    try {
                        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                            Notification.requestPermission().catch(() => {});
                        }
                    } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                    timerState.running = true;
                    timerState.endTimeMs = Date.now() + timerState.remainingSeconds * 1000;
                    syncAndroidNativeTimer(true);
                    ensureTimerTicker();
                }
            } else if (act === 'reset') {
                timerState.running = false;
                timerState.endTimeMs = 0;
                syncAndroidNativeTimer(false);
                if (timerState.mode === 'pomodoro') {
                    const preset = TIMER_PRESETS.find(p => p.id === timerState.presetId) || TIMER_PRESETS[0];
                    const mins = timerState.phase === 'break' ? preset.brk : preset.focus;
                    timerState.totalSeconds = mins * 60;
                    timerState.remainingSeconds = mins * 60;
                } else {
                    const mins = clampCustomMins(timerState.customMinutes || 30);
                    timerState.totalSeconds = mins * 60;
                    timerState.remainingSeconds = mins * 60;
                }
            } else if (act === 'sound') {
                timerState.soundEnabled = !timerState.soundEnabled;
                if (timerState.soundEnabled) playTimerRingtone(true);
            } else if (act === 'testAlert') {
                playTimerRingtone(true);
                try { if (navigator.vibrate) navigator.vibrate([140, 80, 140]); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                toast(hi ? '🔔 टाइमर टेस्ट अलर्ट बजाया गया!' : '🔔 Timer test alert played!', 'success');
                return;
            }
            saveTimerState();
            syncFloatingTimerPill();
            renderClockPage();
        }
    };

    const renderTimerTab = (hi) => {
        const savedTimers = (ensureClockData().timers || []).filter(t => t && !t.deleted);
        const freqDefaults = [
            { mins: 30, label: hi ? 'स्टडी स्प्रिंट 💤' : 'Sleep / Deep Rest', id: '' },
            { mins: 25, label: hi ? 'Pomodoro फोकस' : 'Pomodoro Focus', id: '' },
            { mins: 5, label: hi ? 'ध्यान / ब्रेक' : 'Meditation / Break', id: '' },
            { mins: 60, label: hi ? 'मॉक टेस्ट (1 घंटा)' : 'Mock Test (1 hr)', id: '' }
        ];
        const freqList = savedTimers.map(tm => ({
            mins: Math.max(1, Math.round(Number(tm.durationMinutes || (tm.durationSeconds ? tm.durationSeconds / 60 : 25)))),
            label: tm.label || 'Study Timer',
            id: tm.id
        })).concat(freqDefaults);
        const formatPresetHMS = (mins) => {
            const totalS = Math.max(1, Math.round(mins * 60));
            const h = Math.floor(totalS / 3600);
            const m = Math.floor((totalS % 3600) / 60);
            const s = totalS % 60;
            const p = n => String(n).padStart(2, '0');
            return `${p(h)}:${p(m)}:${p(s)}`;
        };
        const showRunning = timerState.running || (timerState.remainingSeconds > 0 && timerState.remainingSeconds < timerState.totalSeconds);
        const activeLabel = timerState.mode === 'custom'
            ? (timerState.customLabel || `${Math.round((timerState.totalSeconds || 1500) / 60)}m`)
            : `${Math.round((timerState.totalSeconds || 1500) / 60)}m`;

        return `
            <div class="space-y-4">
                ${pdfHeaderHtml(hi ? 'टाइमर' : 'Timer', false, false, '', hi)}

                <div class="flex items-center justify-between px-1">
                    <span class="text-[13px] font-semibold text-[#3C3F4B] dark:text-slate-300">${hi ? 'चल रहा है (Running)' : 'Running'}</span>
                    <button type="button" onclick="window.STClockEngine.openCustomTimerModal()" class="text-[13px] font-semibold text-[#5D5F9C] dark:text-indigo-300 cursor-pointer">${hi ? 'जोड़ें (Add)' : 'Add'}</button>
                </div>

                ${showRunning ? `
                    <div class="px-5 py-4 rounded-[22px] bg-white dark:bg-slate-900 shadow-[0_2px_10px_rgba(30,41,59,0.04)] flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div id="clk-timer-display" class="text-[32px] font-medium tracking-tight tabular-nums text-[#111318] dark:text-white leading-none">${formatPresetHMS(timerState.remainingSeconds / 60)}</div>
                            <div id="clk-timer-status-text" class="mt-1.5 text-[12px] text-[#7A7E89] dark:text-slate-400 truncate">${esc(activeLabel)}</div>
                        </div>
                        <div class="flex items-center gap-2.5 shrink-0">
                            <button type="button" onclick="window.STClockTimer.action('reset')" aria-label="Cancel timer" class="w-11 h-11 rounded-full border border-[#D4D6E2] dark:border-slate-700 text-[#454856] dark:text-slate-200 flex items-center justify-center text-lg cursor-pointer">✕</button>
                            <button id="clk-timer-start-pause" type="button" onclick="window.STClockTimer.action('toggle')" aria-label="Pause or resume" class="w-11 h-11 rounded-full border-2 border-[#5D5F9C] text-[#5D5F9C] dark:text-indigo-300 flex items-center justify-center text-sm font-black cursor-pointer">${timerState.running ? '❚❚' : '▶'}</button>
                        </div>
                    </div>
                ` : `
                    <div class="px-5 py-4 rounded-[22px] bg-white/80 dark:bg-slate-900/70 text-center text-xs text-[#7A7E89] dark:text-slate-400">${hi ? 'अभी कोई टाइमर नहीं चल रहा — नीचे किसी प्रीसेट पर ▶ दबाएं' : 'No running timer — tap ▶ on a timer below'}</div>
                `}

                <div class="flex items-center justify-between px-1 pt-2">
                    <span class="text-[13px] font-semibold text-[#3C3F4B] dark:text-slate-300">${hi ? 'अक्सर इस्तेमाल होने वाले टाइमर' : 'Frequently used timers'}</span>
                    <button type="button" onclick="window.STClockEngine.openCustomTimerModal()" class="text-[13px] font-semibold text-[#5D5F9C] dark:text-indigo-300 cursor-pointer">${hi ? 'कस्टम' : 'Add'}</button>
                </div>

                <div class="space-y-3">
                    ${freqList.map(tm => `
                        <div class="px-5 py-4 rounded-[22px] bg-white dark:bg-slate-900 shadow-[0_2px_10px_rgba(30,41,59,0.04)] flex items-center justify-between gap-3">
                            <div class="min-w-0">
                                <div class="text-[30px] sm:text-[32px] font-medium tracking-tight tabular-nums text-[#111318] dark:text-white leading-none">${formatPresetHMS(tm.mins)}</div>
                                <div class="mt-1.5 text-[12px] sm:text-[13px] text-[#7A7E89] dark:text-slate-400 truncate">${esc(tm.label)}</div>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                ${tm.id ? `<button type="button" onclick="window.STClockEngine.deleteSavedTimer('${esc(tm.id)}')" title="Delete" class="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-500 text-xs cursor-pointer">🗑️</button>` : ''}
                                <button type="button" onclick="${tm.id ? `window.STClockEngine.runSavedTimer('${esc(tm.id)}')` : `window.STClockEngine.quickStartPresetTimer(${tm.mins}, '${esc(tm.label)}')`}" aria-label="Start timer" class="w-11 h-11 rounded-full border border-[#D4D6E2] dark:border-slate-700 hover:border-[#5D5F9C] text-[#1A1C24] dark:text-white flex items-center justify-center text-sm cursor-pointer active:scale-95 transition">▶</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };

    const renderClockSettingsTab = (cd, hi) => {
        const st = cd.settings;
        window.STRingtoneEngine.registerChangeHook('clock-default-alarm', (tone) => {
            const s = ensureClockData().settings;
            s.defaultAlarmTone = normalizeTone(tone);
            s.defaultTone = s.defaultAlarmTone;
            saveAppData();
        });
        window.STRingtoneEngine.registerChangeHook('clock-default-reminder', (tone) => {
            ensureClockData().settings.defaultReminderTone = normalizeTone(tone);
            saveAppData();
        });
        return `
            <div class="max-w-2xl mx-auto space-y-4">
                <div class="p-4 sm:p-5 rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                    <h3 class="font-black text-base sm:text-lg text-slate-900 dark:text-white">⚙️ ${hi ? 'क्लॉक सेटिंग्स' : 'Clock Settings'}</h3>
                    <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div>
                            <div class="text-sm font-bold text-slate-900 dark:text-white">${hi ? '24-घंटे का समय' : '24-Hour Time Format'}</div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">${hi ? 'AM/PM की जगह 00:00–23:59 दिखाएं' : 'Display 00:00–23:59 instead of AM/PM'}</div>
                        </div>
                        <input type="checkbox" ${st.format24h ? 'checked' : ''} onchange="window.STClockEngine.updateSetting('format24h', this.checked)" class="w-5 h-5 accent-[#5D5F9C] cursor-pointer">
                    </div>
                    <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div>
                            <div class="text-sm font-bold text-slate-900 dark:text-white">${hi ? 'अलार्म वाइब्रेशन' : 'Alarm Vibration'}</div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">${hi ? 'अलार्म बजते समय फ़ोन वाइब्रेट करे' : 'Vibrate device while alarm rings'}</div>
                        </div>
                        <input type="checkbox" ${st.vibration !== false ? 'checked' : ''} onchange="window.STClockEngine.updateSetting('vibration', this.checked)" class="w-5 h-5 accent-[#5D5F9C] cursor-pointer">
                    </div>
                    <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div>
                            <div class="text-sm font-bold text-slate-900 dark:text-white">⏳ ${hi ? '20 मिनट पहले नोटिफिकेशन बार काउंटडाउन' : 'Pre-Alarm Live Countdown'}</div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">${hi ? 'अलार्म बजने से पहले ऊपर लाइव टाइमर व बंद करें बटन' : 'Quiet countdown bar before alarm rings'}</div>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <select onchange="window.STClockEngine.updateSetting('preAlarmMinutes', Number(this.value))" class="min-h-[38px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                                ${[10, 15, 20, 30].map(m => `<option value="${m}" ${Number(st.preAlarmMinutes || 20) === m ? 'selected' : ''}>${m}m</option>`).join('')}
                            </select>
                            <input type="checkbox" ${st.preAlarmEnabled !== false ? 'checked' : ''} onchange="window.STClockEngine.updateSetting('preAlarmEnabled', this.checked)" class="w-5 h-5 accent-[#5D5F9C] cursor-pointer">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                            <div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">${hi ? 'डिफ़ॉल्ट स्नूज़ समय' : 'Snooze Interval'}</div>
                            <select onchange="window.STClockEngine.updateSetting('defaultSnooze', Number(this.value))" class="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                                ${[1, 2, 3, 4, 5, 6, 7, 10, 15, 20, 30].map(m => `<option value="${m}" ${Number(st.defaultSnooze || 5) === m ? 'selected' : ''}>${m} min</option>`).join('')}
                            </select>
                        </div>
                        <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                            <div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">${hi ? 'स्नूज़ दोहराव' : 'Snooze Times'}</div>
                            <select onchange="window.STClockEngine.updateSetting('defaultSnoozeCount', Number(this.value))" class="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                                ${[2, 3, 5, 10].map(n => `<option value="${n}" ${Number(st.defaultSnoozeCount || 5) === n ? 'selected' : ''}>${n}×</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="pt-1 space-y-2">
                        <div class="text-xs font-extrabold uppercase tracking-wider text-[#5D5F9C] dark:text-indigo-300">⏰ ${hi ? 'सभी अलार्म के लिए डिफ़ॉल्ट रिंगटोन' : 'Default Ringtone for All Alarms'}</div>
                        ${renderTonePickerBlock('clock-default-alarm', st.defaultAlarmTone)}
                    </div>
                    <div class="pt-1 space-y-2">
                        <div class="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">🔔 ${hi ? 'सभी रिमाइंडर के लिए डिफ़ॉल्ट टोन (1 बार बजेगा)' : 'Default Tone for All Reminders (One-Time)'}</div>
                        ${renderTonePickerBlock('clock-default-reminder', st.defaultReminderTone)}
                    </div>
                </div>

                <div class="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div class="text-sm font-extrabold text-indigo-900 dark:text-indigo-200">🔔 ${hi ? 'Android नोटिफिकेशन व अलार्म परमिशन' : 'Android Notification & Alarm Permissions'}</div>
                        <div class="text-xs text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">${hi ? 'सभी 6 स्मार्ट नोटिफिकेशन, Quiet Hours (10 PM–6 AM) और टेस्ट अलर्ट यहाँ से कंट्रोल करें।' : 'Manage all 6 smart notifications, Quiet Hours (10 PM–6 AM), and test alerts.'}</div>
                    </div>
                    <button type="button" onclick="window.STSmartNotify.openFromClock()" class="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shrink-0 cursor-pointer">
                        ${hi ? 'Notification Center खोलें' : 'Open Notification Center'}
                    </button>
                </div>
            </div>
        `;
    };

    const ensureClockModalsExist = () => {
        if (!document.getElementById('st-clock-editor-modal')) {
            const m = document.createElement('div');
            m.id = 'st-clock-editor-modal';
            m.className = 'fixed inset-0 z-[100040] hidden items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm';
            m.onclick = (e) => { if (e.target === m) window.STClockEngine.closeModal(); };
            m.innerHTML = `<div id="st-clock-editor-card" class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-6 max-h-[92dvh] overflow-y-auto"></div>`;
            document.body.appendChild(m);
        }
        if (!document.getElementById('st-clock-ringing-overlay')) {
            const ov = document.createElement('div');
            ov.id = 'st-clock-ringing-overlay';
            ov.className = 'fixed inset-0 z-[200050] hidden flex-col items-center justify-between p-6 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-white';
            ov.innerHTML = `
                <div class="text-center pt-6 space-y-2">
                    <div id="st-ring-badge" class="inline-block px-3.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-extrabold uppercase tracking-wider">⏰ AI Study Tracker Clock</div>
                    <div id="st-ring-time" class="text-6xl font-black tabular-nums tracking-tight">07:00 AM</div>
                </div>
                <div class="w-full max-w-md p-6 rounded-3xl bg-white/10 border border-white/20 text-center space-y-2">
                    <div class="text-4xl animate-bounce">🔔</div>
                    <h2 id="st-ring-title" class="text-2xl font-black">Alarm</h2>
                    <p id="st-ring-sub" class="text-sm text-indigo-200"></p>
                </div>
                <div class="w-full max-w-md grid grid-cols-2 gap-3 pb-4">
                    <button type="button" onclick="window.STClockEngine.snoozeRinging()" class="min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm cursor-pointer">💤 Snooze</button>
                    <button type="button" aria-label="Close alarm" onclick="window.STClockEngine.dismissRinging()" class="min-h-[52px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm cursor-pointer">✅ Dismiss</button>
                </div>
            `;
            document.body.appendChild(ov);
        }
    };

    const renderClockPage = () => {
        const root = document.getElementById('clock-page-root');
        if (!root) return;
        ensureClockModalsExist();
        const cd = ensureClockData();
        const hi = isHindi();
        const nextUp = getNextUpcomingClockSummary();

        const nextBanner = nextUp
            ? `<div class="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15 max-w-full">
                    <span class="text-[11px] font-semibold text-emerald-300 shrink-0">⏰</span>
                    <span class="text-[11px] font-bold text-white whitespace-nowrap">${esc(formatClockTime(nextUp.item.time, cd.settings.format24h))}</span>
                    <span class="text-[11px] text-indigo-100/90 truncate max-w-[130px] sm:max-w-[200px]">${esc(nextUp.item.label || nextUp.item.title || '')}</span>
                    <span class="text-[10px] font-semibold text-emerald-300 whitespace-nowrap">(${esc(formatCountdownShort(nextUp.ts))})</span>
               </div>`
            : `<div class="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 text-[11px] font-medium text-indigo-200/85">${hi ? 'कोई सक्रिय अलार्म नहीं' : 'No active alarm'}</div>`;

        const tabs = [
            { id: 'alarms', icon: '⏰', label: hi ? 'अलार्म' : 'Alarms', mobileLabel: hi ? 'अलार्म' : 'Alarms', count: cd.alarms.filter(a => a.enabled).length },
            { id: 'reminders', icon: '🔔', label: hi ? 'रिमाइंडर' : 'Reminders', mobileLabel: hi ? 'रिमाइंडर' : 'Remind', count: cd.reminders.filter(r => r.enabled).length },
            { id: 'timer', icon: '⏲️', label: hi ? 'टाइमर' : 'Timer', mobileLabel: hi ? 'टाइमर' : 'Timer', count: timerState.running ? 1 : 0 },
            { id: 'stopwatch', icon: '⏱️', label: hi ? 'स्टॉपवॉच' : 'Stopwatch', mobileLabel: hi ? 'स्टॉपवॉच' : 'Watch', count: 0 },
            { id: 'settings', icon: '⚙️', label: hi ? 'सेटिंग्स' : 'Settings', mobileLabel: hi ? 'सेटिंग' : 'Settings', count: 0 }
        ];

        const bodyHtml = clockSubTab === 'alarms'
            ? renderAlarmsTab(cd, hi)
            : clockSubTab === 'reminders'
                ? renderRemindersTab(cd, hi)
                : clockSubTab === 'timer'
                    ? renderTimerTab(hi)
                    : clockSubTab === 'stopwatch'
                        ? renderStopwatchTab(hi)
                        : renderClockSettingsTab(cd, hi);

        root.innerHTML = `
            <div class="max-w-xl sm:max-w-2xl lg:max-w-3xl mx-auto rounded-[28px] bg-[#F0F1F8] dark:bg-[#0B0E1A] p-3.5 sm:p-5 space-y-3.5 shadow-inner border border-slate-200/60 dark:border-slate-800/80">
                <!-- Compact Live Digital Clock Card (small crisp text, zero squished Next Alarm pill!) -->
                <div class="px-4 py-3.5 sm:py-4 rounded-[22px] bg-gradient-to-br from-[#14162E] via-[#1B1D42] to-[#12142B] text-white shadow-md text-center">
                    <div class="text-[9px] font-bold uppercase tracking-[0.18em] text-indigo-300/90">AI Study Tracker Clock</div>
                    <div id="st-clock-live-time" class="mt-0.5 text-[28px] sm:text-[34px] font-extrabold tracking-tight tabular-nums leading-tight">--:--:--</div>
                    <div id="st-clock-live-date" class="text-[11px] text-indigo-200/85 font-medium"></div>
                    ${nextBanner}
                </div>

                <!-- 5-Tab Bar KEPT AT THE TOP (NO World Clock!) -->
                <div class="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-white/80 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800 shadow-xs">
                    ${tabs.map(t => `
                        <button type="button" onclick="window.STClockEngine.setTab('${t.id}')" title="${esc(t.label)}" aria-label="${esc(t.label)}" class="relative min-h-[42px] px-0.5 sm:px-1 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition cursor-pointer ${clockSubTab === t.id ? 'bg-[#5D5F9C]/12 dark:bg-indigo-500/20 text-[#5D5F9C] dark:text-indigo-200' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">
                            <span class="text-base sm:text-sm leading-none">${t.icon}</span>
                            <span class="sm:hidden text-[9.5px] leading-tight whitespace-nowrap tracking-tight">${esc(t.mobileLabel)}</span>
                            <span class="hidden sm:inline text-[11px] leading-tight whitespace-nowrap">${esc(t.label)}</span>
                            ${t.count > 0 ? `<span class="absolute top-0.5 right-0.5 sm:static inline-flex items-center justify-center min-w-[14px] h-[14px] px-1 rounded-full bg-[#5D5F9C] text-white text-[8px] font-black">${t.count}</span>` : ''}
                        </button>
                    `).join('')}
                </div>

                <!-- Active PDF-Style Sub-Tab Body -->
                <div class="pt-0.5">${bodyHtml}</div>
            </div>
        `;

        updateLiveHeroClock();
        if (!clockLiveInterval) {
            clockLiveInterval = setInterval(() => {
                if (typeof document !== 'undefined' && document.hidden) return;
                if (!document.getElementById('st-clock-live-time') && !document.getElementById('st-clock-hero-time')) return;
                updateLiveHeroClock();
            }, 1000);
        }
        if (typeof lucide !== 'undefined' && lucide.createIcons) {
            try { lucide.createIcons(); } catch (_) { /* icon hydrate optional */ }
        }
    };

    const tickStopwatchDisplay = () => {
        if (!swRunning) return;
        const el = document.getElementById('st-stopwatch-display');
        if (el) el.innerHTML = formatStopwatchSplitHtml(getStopwatchCurrentMs());
        swRafId = requestAnimationFrame(tickStopwatchDisplay);
    };

    const triggerWebRinging = (item, kind) => {
        ensureClockModalsExist();
        activeRingingItem = { item, kind };
        const ov = document.getElementById('st-clock-ringing-overlay');
        if (ov) {
            const cd = ensureClockData();
            const badge = document.getElementById('st-ring-badge');
            const tm = document.getElementById('st-ring-time');
            const tt = document.getElementById('st-ring-title');
            const sub = document.getElementById('st-ring-sub');
            if (badge) badge.textContent = kind === 'alarm' ? '⏰ AI Study Tracker Alarm' : '🔔 AI Study Tracker Reminder';
            if (tm) tm.textContent = formatClockTime(item.time, cd.settings.format24h);
            if (tt) tt.textContent = item.label || item.title || 'Alarm';
            if (sub) sub.textContent = item.notes || toneBadgeLabel(item.tone);
            ov.classList.remove('hidden');
            ov.classList.add('flex');
        }
        previewTone(resolveEffectiveTone(item, kind), true);
        try {
            if (typeof window.__stSendDesktopNotifV248 === 'function') {
                const nTitle = kind === 'alarm' ? ('⏰ ' + (item.label || 'AI Study Tracker Alarm')) : ('🔔 ' + (item.title || item.label || 'AI Study Tracker Reminder'));
                const nBody = (item.notes || formatClockTime(item.time, ensureClockData().settings.format24h));
                window.__stSendDesktopNotifV248(nTitle, nBody, { tab: 'clock', subTab: kind === 'alarm' ? 'alarms' : 'reminders', itemId: item.id || '', tag: 'st_clock_' + (item.id || Date.now()) });
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        try {
            if (item.vibration !== false && navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    const checkWebClockDue = () => {
        // When inside Android APK, native AlarmManager rings alarms reliably; still show web alert if tab is open & exact minute hits
        const cd = ensureClockData();
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const today = getTodayISO();
        const dow = now.getDay();

        (cd.alarms || []).forEach(a => {
            if (!a || !a.enabled) return;
            if (a.time !== hhmm) return;
            if (Array.isArray(a.skippedDates) && a.skippedDates.includes(today)) return;
            const matchesTodayA = (window.stRoutineCycleV219 && typeof window.stRoutineCycleV219.matchesRepeatSchedule === 'function')
                ? window.stRoutineCycleV219.matchesRepeatSchedule(a, now)
                : (!Array.isArray(a.days) || a.days.length === 0 || a.days.includes(dow));
            if (!matchesTodayA) return;
            const key = `alarm_${a.id}_${today}_${hhmm}`;
            if (firedMinuteKeys.has(key)) return;
            firedMinuteKeys.add(key);
            const isRepA = (a.repeatMode === 'cycle14' && Array.isArray(a.cycleDays) && a.cycleDays.length > 0) || (Array.isArray(a.days) && a.days.length > 0);
            if (!isRepA) {
                if (a.deleteAfterDismiss) {
                    cd.alarms = cd.alarms.filter(x => x.id !== a.id);
                } else {
                    a.enabled = false;
                }
                saveAppData();
            }
            if (!hasAndroidBridge()) {
                triggerWebRinging(a, 'alarm');
            }
        });

        (cd.reminders || []).forEach(r => {
            if (!r || !r.enabled) return;
            if (r.time !== hhmm) return;
            if (Array.isArray(r.skippedDates) && r.skippedDates.includes(today)) return;
            if (r.repeatMode === 'cycle14' || r.repeat === 'custom') {
                const matchesTodayR = (window.stRoutineCycleV219 && typeof window.stRoutineCycleV219.matchesRepeatSchedule === 'function')
                    ? window.stRoutineCycleV219.matchesRepeatSchedule(r, now)
                    : true;
                if (!matchesTodayR) return;
            } else if (r.date && r.repeat === 'once' && r.date !== today) {
                return;
            }
            const key = `rem_${r.id}_${today}_${hhmm}`;
            if (firedMinuteKeys.has(key)) return;
            firedMinuteKeys.add(key);
            if (r.repeat === 'once' && r.repeatMode !== 'cycle14') {
                r.enabled = false;
                saveAppData();
            }
            if (!hasAndroidBridge()) {
                triggerWebRinging(r, 'reminder');
            }
        });
    };

    window.STClockEngine = {
        setTab(tab) {
            clockSubTab = tab;
            clockMenuOpen = false;
            renderClockPage();
        },
        toggleMoreMenu() {
            clockMenuOpen = !clockMenuOpen;
            renderClockPage();
        },
        toggleAlarmEditMode() {
            alarmEditMode = !alarmEditMode;
            renderClockPage();
        },
        toggleRemEditMode() {
            remEditMode = !remEditMode;
            renderClockPage();
        },
        quickStartPresetTimer(mins, label) {
            const m = clampCustomMins(mins);
            timerState.mode = 'custom';
            timerState.customMinutes = m;
            timerState.customLabel = String(label || `${m}m`).slice(0, 60);
            timerState.totalSeconds = m * 60;
            timerState.remainingSeconds = m * 60;
            timerState.running = true;
            timerState.endTimeMs = Date.now() + m * 60 * 1000;
            syncAndroidNativeTimer(true);
            ensureTimerTicker();
            saveTimerState();
            syncFloatingTimerPill();
            renderClockPage();
        },
        openCustomTimerModal() {
            ensureClockModalsExist();
            const hi = isHindi();
            const savedTimerTone = getSavedTimerTone();
            window.STRingtoneEngine.registerChangeHook('clock-timer', (t) => {
                try { localStorage.setItem(TIMER_TONE_KEY, JSON.stringify(t)); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                if (hasAndroidBridge() && typeof window.AndroidAlarm.setTimerTone === 'function') {
                    try { window.AndroidAlarm.setTimerTone(JSON.stringify(t)); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                }
            });
            const card = document.getElementById('st-clock-editor-card');
            card.className = 'w-full max-w-md rounded-[26px] bg-[#F0F1F8] dark:bg-slate-900 border border-white/60 dark:border-slate-800 shadow-2xl p-4 sm:p-5 max-h-[92dvh] overflow-y-auto';
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <button type="button" onclick="window.STClockEngine.closeModal()" class="w-9 h-9 rounded-full hover:bg-black/5 text-lg font-bold cursor-pointer">✕</button>
                    <h3 class="text-base font-bold text-[#1A1C24] dark:text-white">${hi ? 'नया टाइमर (Custom Timer)' : 'New Timer'}</h3>
                    <button type="button" onclick="window.STClockEngine.saveAndStartCustomTimer()" class="w-9 h-9 rounded-full text-[#5D5F9C] dark:text-indigo-300 text-xl font-black cursor-pointer">✓</button>
                </div>
                <div class="space-y-3">
                    <div class="p-4 rounded-[20px] bg-white dark:bg-slate-800 grid grid-cols-2 gap-3">
                        <div><label class="text-xs font-semibold text-slate-500">${hi ? 'घंटा' : 'Hours'}</label><input id="st-ctm-hrs" type="number" min="0" max="12" value="0" class="w-full mt-1 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 text-xl font-bold text-center tabular-nums"></div>
                        <div><label class="text-xs font-semibold text-slate-500">${hi ? 'मिनट' : 'Minutes'}</label><input id="st-ctm-mins" type="number" min="0" max="59" value="25" class="w-full mt-1 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 text-xl font-bold text-center tabular-nums"></div>
                    </div>
                    <div class="p-4 rounded-[20px] bg-white dark:bg-slate-800">
                        <label class="text-xs font-semibold text-slate-500">${hi ? 'टाइमर का नाम' : 'Label'}</label>
                        <input id="st-ctm-label" type="text" maxlength="60" placeholder="${hi ? 'जैसे Revision / Mock Test' : 'e.g. Revision / Mock Test'}" class="w-full mt-1 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 text-sm font-semibold">
                    </div>
                    <div class="p-3 rounded-[20px] bg-white dark:bg-slate-800">${renderTonePickerBlock('clock-timer', savedTimerTone)}</div>
                </div>
            `;
            const m = document.getElementById('st-clock-editor-modal');
            m.className = 'fixed inset-0 z-[100040] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs';
        },
        saveAndStartCustomTimer() {
            const h = Math.max(0, Math.min(12, parseInt(document.getElementById('st-ctm-hrs')?.value || '0', 10) || 0));
            const m = Math.max(0, Math.min(59, parseInt(document.getElementById('st-ctm-mins')?.value || '25', 10) || 0));
            const total = clampCustomMins(h * 60 + m);
            const lbl = (document.getElementById('st-ctm-label')?.value || '').trim() || `${total}m Study`;
            const cd = ensureClockData();
            cd.timers.unshift({ id: 'tmr_u_' + Date.now(), label: lbl, durationMinutes: total, status: 'running', endTimeMs: Date.now() + total * 60000, updatedAt: Date.now() });
            this.closeModal();
            this.quickStartPresetTimer(total, lbl);
            saveAppData();
        },
        openAlarmModal(editId) {
            ensureClockModalsExist();
            const cd = ensureClockData();
            const hi = isHindi();
            const existing = editId ? cd.alarms.find(a => a.id === editId) : null;
            const days = existing && Array.isArray(existing.days) ? existing.days : [1, 2, 3, 4, 5, 6];
            const isUseDefault = !existing || !existing.tone || existing.tone.source === 'default';
            const tone = existing ? (isUseDefault ? normalizeTone(cd.settings.defaultAlarmTone) : normalizeTone(existing.tone)) : normalizeTone(cd.settings.defaultAlarmTone);
            const initTime = existing ? existing.time : '06:00';
            const initParts = formatClockSplitParts(initTime, false);
            const repText = existing
                ? ((window.stRoutineCycleV219 && (existing.repeatMode === 'cycle14' || (Array.isArray(existing.days) && existing.days.length > 0)))
                    ? window.stRoutineCycleV219.formatRepeatBadge(existing, hi)
                    : repeatDaysText(existing.days))
                : repeatDaysText(days);
            const snoozeVal = Number(existing ? existing.snoozeMinutes : (cd.settings.defaultSnooze || 5));
            const snoozeCnt = Number(cd.settings.defaultSnoozeCount || 5);
            const card = document.getElementById('st-clock-editor-card');
            card.className = 'w-full max-w-md rounded-[28px] bg-[#F0F1F8] dark:bg-[#0E1120] border border-white/70 dark:border-slate-800 shadow-2xl p-4 sm:p-5 max-h-[92dvh] overflow-y-auto';
            card.innerHTML = `
                <form id="st-alarm-pdf-form" onsubmit="window.STClockEngine.saveAlarm(event)" class="space-y-3.5 text-sm">
                    <input type="hidden" id="st-alarm-id" value="${esc(existing ? existing.id : '')}">
                    <!-- PDF Page 4/16 Top Bar: X | Edit Alarm | Checkmark -->
                    <div class="flex items-center justify-between px-1">
                        <button type="button" onclick="window.STClockEngine.closeModal()" aria-label="Close" class="w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-xl font-normal text-[#1A1C24] dark:text-white flex items-center justify-center cursor-pointer">✕</button>
                        <h3 class="text-[17px] font-bold text-[#1A1C24] dark:text-white">${existing ? (hi ? 'अलार्म एडिट करें' : 'Edit Alarm') : (hi ? 'नया अलार्म' : 'Add Alarm')}</h3>
                        <button type="submit" aria-label="Save Alarm" class="w-10 h-10 rounded-full hover:bg-[#5D5F9C]/10 text-[#1A1C24] dark:text-indigo-300 text-2xl font-bold flex items-center justify-center cursor-pointer">✓</button>
                    </div>

                    <!-- Clean PDF Wheel-Style Time Selector -->
                    <div class="py-2 flex flex-col items-center">
                        <input type="time" id="st-alarm-time" required value="${esc(initTime)}" oninput="const p=this.value.split(':');if(p.length===2){const h=parseInt(p[0],10),m=parseInt(p[1],10);const mer=h>=12?'PM':'AM';const h12=h%12===0?12:h%12;const el=document.getElementById('st-alm-wheel-readout');if(el)el.textContent=String(h12).padStart(2,'0')+' : '+String(m).padStart(2,'0')+'  '+mer;}" class="w-full max-w-[280px] text-center text-[32px] sm:text-[36px] font-semibold tracking-wider tabular-nums bg-transparent text-[#111318] dark:text-white border-b-2 border-[#5D5F9C]/40 focus:border-[#5D5F9C] outline-none py-1 cursor-pointer">
                        <div id="st-alm-wheel-readout" class="mt-1 text-[11px] font-semibold text-[#7A7E89] dark:text-slate-400">${esc(initParts.main)} ${esc(initParts.mer)} • ${hi ? 'समय चुनने के लिए टैप करें' : 'Tap time to adjust'}</div>
                    </div>

                    <!-- Grouped Card 1: Repeat -->
                    <div class="rounded-[20px] bg-white dark:bg-slate-900 shadow-[0_1px_6px_rgba(30,41,59,0.04)] overflow-hidden">
                        <button type="button" onclick="document.getElementById('st-alm-repeat-panel')?.classList.toggle('hidden')" class="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer">
                            <span class="font-semibold text-[#1A1C24] dark:text-white">${hi ? 'दोहराव (Repeat)' : 'Repeat'}</span>
                            <span class="text-xs text-[#7A7E89] dark:text-slate-400">${esc(repText)} &rsaquo;</span>
                        </button>
                        <div id="st-alm-repeat-panel" class="hidden px-4 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                            ${window.stRoutineCycleV219
                                ? window.stRoutineCycleV219.renderDualDayPickerHtml('clk_alm', {
                                    isHi: hi,
                                    repeatMode: existing?.repeatMode || 'weekly',
                                    repeatDays: days,
                                    cycleDays: existing?.cycleDays || []
                                })
                                : `<div class="grid grid-cols-7 gap-1">${DAY_LABELS.map((d, idx) => `<label class="flex flex-col items-center justify-center min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 cursor-pointer text-[10px] font-bold"><input type="checkbox" class="st-alarm-day-cb" value="${idx}" ${days.includes(idx) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div>`}
                        </div>
                    </div>

                    <!-- Grouped Card 2: Label + Ringtone & Vibration -->
                    <div class="rounded-[20px] bg-white dark:bg-slate-900 shadow-[0_1px_6px_rgba(30,41,59,0.04)] divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                        <div class="px-4 py-3 flex items-center justify-between gap-3">
                            <label for="st-alarm-label" class="font-semibold text-[#1A1C24] dark:text-white shrink-0">${hi ? 'नाम (Label)' : 'Label'}</label>
                            <input type="text" id="st-alarm-label" value="${esc(existing ? existing.label : '')}" placeholder="${hi ? 'जैसे सुबह पाँच बजे' : 'e.g. Morning Revision'}" class="min-w-0 flex-1 text-right text-xs sm:text-sm text-[#555866] dark:text-slate-200 bg-transparent outline-none">
                        </div>
                        <button type="button" onclick="document.getElementById('st-alm-tone-panel')?.classList.toggle('hidden')" class="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer">
                            <span class="font-semibold text-[#1A1C24] dark:text-white">${hi ? 'रिंगटोन व वाइब्रेशन' : 'Ringtone & vibration'}</span>
                            <span class="text-xs text-[#7A7E89] dark:text-slate-400 truncate max-w-[160px]">${esc(isUseDefault ? (hi ? 'Default ringtone' : 'Default ringtone') : toneBadgeLabel(tone))} &rsaquo;</span>
                        </button>
                        <div id="st-alm-tone-panel" class="hidden p-3.5 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5">
                            <label class="flex items-center justify-between text-xs font-semibold">
                                <span>📳 ${hi ? 'वाइब्रेशन चालू रखें' : 'Vibration'}</span>
                                <input type="checkbox" id="st-alarm-vibrate" ${(!existing || existing.vibration !== false) ? 'checked' : ''} class="w-5 h-5 accent-[#5D5F9C]">
                            </label>
                            <label class="flex items-center justify-between text-xs font-semibold">
                                <span>🎵 ${hi ? 'डिफ़ॉल्ट अलार्म रिंगटोन' : 'Use default ringtone'}</span>
                                <input type="checkbox" id="st-alarm-use-default-tone" ${isUseDefault ? 'checked' : ''} class="w-5 h-5 accent-[#5D5F9C]">
                            </label>
                            ${renderTonePickerBlock('clock-alarm', tone)}
                        </div>
                    </div>

                    <!-- Grouped Card 3: Delete after turned off (PDF Page 4) -->
                    <div class="rounded-[20px] bg-white dark:bg-slate-900 shadow-[0_1px_6px_rgba(30,41,59,0.04)] px-4 py-3.5 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div class="font-semibold text-[#1A1C24] dark:text-white text-[13px] leading-snug">${hi ? 'बंद होने के बाद अलार्म डिलीट करें' : 'Delete this alarm after turning off'}</div>
                            <div class="text-[11px] text-[#8E929E] dark:text-slate-400">${hi ? 'डिस्मिस करते ही हट जाएगा' : 'Deleted once dismissed while ringing'}</div>
                        </div>
                        ${pdfToggleHtml(Boolean(existing && existing.deleteAfterDismiss), "void 0").replace('onclick="event.stopPropagation()"', '').replace('type="checkbox"', 'type="checkbox" id="st-alarm-auto-delete"')}
                    </div>

                    <!-- Grouped Card 4: Snooze -->
                    <div class="rounded-[20px] bg-white dark:bg-slate-900 shadow-[0_1px_6px_rgba(30,41,59,0.04)] overflow-hidden">
                        <button type="button" onclick="document.getElementById('st-alm-snooze-panel')?.classList.toggle('hidden')" class="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer">
                            <span class="font-semibold text-[#1A1C24] dark:text-white">${hi ? 'स्नूज़ (Snooze)' : 'Snooze'}</span>
                            <span class="text-xs text-[#7A7E89] dark:text-slate-400">${snoozeCnt} times, ${snoozeVal}-min interval &rsaquo;</span>
                        </button>
                        <div id="st-alm-snooze-panel" class="hidden px-4 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <select id="st-alarm-snooze" class="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-xs">
                                ${[1, 2, 3, 4, 5, 6, 7, 10, 15, 20, 30].map(m => `<option value="${m}" ${snoozeVal === m ? 'selected' : ''}>${m} ${hi ? 'मिनट अंतराल' : 'min interval'}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                </form>
            `;
            const m = document.getElementById('st-clock-editor-modal');
            m.className = 'fixed inset-0 z-[100040] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs';
        },
        setModalDays(arr) {
            document.querySelectorAll('.st-alarm-day-cb').forEach(cb => {
                cb.checked = arr.includes(Number(cb.value));
            });
        },
        saveAlarm(ev) {
            if (ev) ev.preventDefault();
            stopAllAudioPreview();
            const cd = ensureClockData();
            const id = (document.getElementById('st-alarm-id')?.value || '').trim();
            const time = (document.getElementById('st-alarm-time')?.value || '06:00').trim();
            const label = (document.getElementById('st-alarm-label')?.value || '').trim() || (isHindi() ? 'स्टडी अलार्म' : 'Study Alarm');
            const snoozeMinutes = Number(document.getElementById('st-alarm-snooze')?.value) || 10;
            const vibration = Boolean(document.getElementById('st-alarm-vibrate')?.checked);
            let repeatMode = 'weekly';
            let days = [];
            let cycleDays = [];
            if (window.stRoutineCycleV219 && document.getElementById('clk_alm-dual-picker')) {
                const dp = window.stRoutineCycleV219.readPickerState('clk_alm');
                repeatMode = dp.repeatMode;
                days = dp.repeatMode === 'cycle14' ? Array.from(new Set(dp.cycleDays.map(c => c % 7))).sort((a, b) => a - b) : dp.repeatDays;
                cycleDays = dp.cycleDays;
            } else {
                days = Array.from(document.querySelectorAll('.st-alarm-day-cb:checked')).map(cb => Number(cb.value));
            }
            const useDefaultTone = Boolean(document.getElementById('st-alarm-use-default-tone')?.checked);
            const deleteAfterDismiss = Boolean(document.getElementById('st-alarm-auto-delete')?.checked);
            const tone = useDefaultTone ? { source: 'default', id: 'use_default', name: 'Default ringtone', uri: '' } : readToneFromPicker('clock-alarm');

            const idx = id ? cd.alarms.findIndex(a => a.id === id) : -1;
            const prevSkips = idx >= 0 && Array.isArray(cd.alarms[idx].skippedDates) ? cd.alarms[idx].skippedDates : [];
            const rec = {
                id: idx >= 0 ? id : ('clk_alm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                time, label, days, repeatMode, cycleDays, skippedDates: prevSkips, snoozeMinutes, vibration, deleteAfterDismiss, tone, enabled: true, updatedAt: Date.now()
            };
            if (idx >= 0) cd.alarms[idx] = rec;
            else cd.alarms.unshift(rec);
            cd.deletedIds = (cd.deletedIds || []).filter(x => String(x) !== String(rec.id));

            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? '⏰ अलार्म सेव और शेड्यूल हो गया!' : '⏰ Alarm saved & scheduled!', 'success');
        },
        toggleAlarm(id, enabled) {
            const cd = ensureClockData();
            const a = cd.alarms.find(x => x.id === id);
            if (!a) return;
            const isRep = Boolean((a.repeatMode === 'cycle14' && Array.isArray(a.cycleDays) && a.cycleDays.length > 0) || (Array.isArray(a.days) && a.days.length > 0));
            if (!enabled && isRep && a.enabled) {
                // Exact PDF Page 17 choice sheet: Only dismiss once vs Dismiss repeated alarms
                renderClockPage();
                this.openRepeatDismissSheet(a);
                return;
            }
            a.enabled = Boolean(enabled);
            a.updatedAt = Date.now();
            saveAppData();
            renderClockPage();
        },
        openRepeatDismissSheet(item) {
            ensureClockModalsExist();
            const hi = isHindi();
            const nextMs = computeNextTriggerMs(item, false);
            const dObj = nextMs ? new Date(nextMs) : new Date(Date.now() + 86400000);
            const nextIso = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
            const prettyDate = dObj.toLocaleDateString(hi ? 'hi-IN' : 'en-US', { month: 'long', day: 'numeric' });
            const card = document.getElementById('st-clock-editor-card');
            card.innerHTML = `
                <div class="space-y-2 text-center">
                    <button type="button" onclick="window.STClockEngine.skipNextAlarm('${esc(item.id)}','${esc(nextIso)}')" class="w-full min-h-[52px] px-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-sm cursor-pointer">
                        ${hi ? `केवल ${esc(prettyDate)} के लिए बंद करें` : `Only dismiss once for ${esc(prettyDate)}`}
                    </button>
                    <button type="button" onclick="window.STClockEngine.disableAlarmCompletely('${esc(item.id)}')" class="w-full min-h-[52px] px-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 font-bold text-sm cursor-pointer">
                        ${hi ? 'सभी दोहराए जाने वाले अलार्म बंद करें' : 'Dismiss repeated alarms'}
                    </button>
                    <button type="button" onclick="window.STClockEngine.closeModal()" class="w-full min-h-[48px] px-4 rounded-2xl text-[#5D5F9C] dark:text-indigo-300 font-extrabold text-sm cursor-pointer">
                        ${hi ? 'रद्द करें (Cancel)' : 'Cancel'}
                    </button>
                </div>
            `;
            const cardEl = document.getElementById('st-clock-editor-card');
            if (cardEl) cardEl.className = 'w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-slate-900 shadow-2xl p-4 sm:p-5';
            const m = document.getElementById('st-clock-editor-modal');
            m.className = 'fixed inset-0 z-[100040] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-xs';
        },
        disableAlarmCompletely(id) {
            const cd = ensureClockData();
            const a = cd.alarms.find(x => String(x.id) === String(id));
            if (!a) return;
            a.enabled = false;
            a.updatedAt = Date.now();
            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? 'अलार्म पूरी तरह बंद कर दिया गया।' : 'Repeated alarm turned off.', 'info');
        },
        openRepeatDeleteDialog(kind, item) {
            ensureClockModalsExist();
            const hi = isHindi();
            const titleText = kind === 'alarm' ? (item.label || (hi ? 'अलार्म' : 'Alarm')) : (item.title || (hi ? 'रिमाइंडर' : 'Reminder'));
            const nextMs = computeNextTriggerMs(item, kind === 'reminder');
            const nextIso = nextMs
                ? `${new Date(nextMs).getFullYear()}-${String(new Date(nextMs).getMonth() + 1).padStart(2, '0')}-${String(new Date(nextMs).getDate()).padStart(2, '0')}`
                : getTodayISO();
            const card = document.getElementById('st-clock-editor-card');
            card.innerHTML = `
                <div class="space-y-4 text-sm">
                    <div class="flex items-start justify-between gap-2">
                        <div>
                            <h3 class="text-base sm:text-lg font-black text-slate-900 dark:text-white">🗑️ ${hi ? 'रिपीटिंग ' + (kind === 'alarm' ? 'अलार्म' : 'रिमाइंडर') + ' हटाएं?' : 'Delete Repeating ' + (kind === 'alarm' ? 'Alarm' : 'Reminder') + '?'}</h3>
                            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-semibold">${esc(titleText)}</p>
                        </div>
                        <button type="button" onclick="window.STClockEngine.closeModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
                    </div>
                    <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        ${hi
                            ? `क्या आप केवल अगली बार (<strong>${esc(nextIso)}</strong>) को स्किप करना चाहते हैं या इसे हमेशा के लिए हटाना चाहते हैं?`
                            : `Would you like to skip only the next occurrence (<strong>${esc(nextIso)}</strong>) or delete it permanently?`}
                    </p>
                    <div class="flex flex-col gap-2.5 pt-1">
                        <button type="button" onclick="window.STClockEngine.${kind === 'alarm' ? 'skipNextAlarm' : 'skipNextReminder'}('${esc(item.id)}','${esc(nextIso)}')" class="w-full min-h-[46px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm cursor-pointer active:scale-95 transition">
                            ⏭️ ${hi ? 'केवल अगली बार स्किप करें (Skip Next Once)' : 'Skip Next Occurrence Once'}
                        </button>
                        <button type="button" onclick="window.STClockEngine.${kind === 'alarm' ? 'deleteAlarmPermanent' : 'deleteReminderPermanent'}('${esc(item.id)}')" class="w-full min-h-[46px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs sm:text-sm cursor-pointer active:scale-95 transition">
                            🗑️ ${hi ? 'स्थायी रूप से हटाएं (Delete Permanently)' : 'Delete Permanently'}
                        </button>
                        <button type="button" onclick="window.STClockEngine.closeModal()" class="w-full min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm cursor-pointer">
                            ${hi ? 'रद्द करें (Cancel)' : 'Cancel'}
                        </button>
                    </div>
                </div>
            `;
            const m = document.getElementById('st-clock-editor-modal');
            m.classList.remove('hidden');
            m.classList.add('flex');
        },
        deleteAlarm(id) {
            const cd = ensureClockData();
            const idStr = String(id || '').trim();
            const found = cd.alarms.find(x => String(x.id) === idStr);
            const isRep = Boolean(found && ((found.repeatMode === 'cycle14' && Array.isArray(found.cycleDays) && found.cycleDays.length > 0) || (Array.isArray(found.days) && found.days.length > 0)));
            if (found && isRep) {
                this.openRepeatDeleteDialog('alarm', found);
                return;
            }
            this.deleteAlarmPermanent(idStr);
        },
        skipNextAlarm(id, dateIso) {
            const cd = ensureClockData();
            const a = cd.alarms.find(x => String(x.id) === String(id));
            if (!a) return;
            if (!Array.isArray(a.skippedDates)) a.skippedDates = [];
            const dStr = String(dateIso || getTodayISO()).slice(0, 10);
            if (!a.skippedDates.includes(dStr)) a.skippedDates.push(dStr);
            a.skippedDates = a.skippedDates.slice(-14);
            a.updatedAt = Date.now();
            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? `⏭️ अगला अलार्म (${dStr}) स्किप किया गया!` : `⏭️ Next alarm (${dStr}) skipped once!`, 'info');
        },
        undoSkipAlarm(id) {
            const cd = ensureClockData();
            const a = cd.alarms.find(x => String(x.id) === String(id));
            if (!a) return;
            a.skippedDates = [];
            a.updatedAt = Date.now();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? '✅ स्किप हटाया गया — अलार्म फिर सक्रिय है!' : '✅ Skip cleared — alarm active!', 'success');
        },
        deleteAlarmPermanent(id) {
            const cd = ensureClockData();
            const idStr = String(id || '').trim();
            cd.alarms = cd.alarms.filter(x => String(x.id) !== idStr);
            if (idStr && !cd.deletedIds.includes(idStr)) {
                cd.deletedIds.push(idStr);
                if (cd.deletedIds.length > 200) cd.deletedIds = cd.deletedIds.slice(-200);
            }
            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? 'अलार्म स्थायी रूप से हटाया गया।' : 'Alarm deleted permanently.', 'info');
        },
        openReminderModal(editId) {
            ensureClockModalsExist();
            const cd = ensureClockData();
            const hi = isHindi();
            const existing = editId ? cd.reminders.find(r => r.id === editId) : null;
            const tone = existing ? normalizeTone(existing.tone) : normalizeTone(cd.settings.defaultTone);
            const showCustomDays = Boolean(existing && (existing.repeat === 'custom' || existing.repeatMode === 'cycle14'));
            const card = document.getElementById('st-clock-editor-card');
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-base sm:text-lg font-black text-slate-900 dark:text-white">${existing ? (hi ? '✏️ रिमाइंडर एडिट करें' : 'Edit Reminder') : (hi ? '🔔 नया क्लॉक रिमाइंडर' : 'Add Clock Reminder')}</h3>
                    <button type="button" onclick="window.STClockEngine.closeModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
                </div>
                <form onsubmit="window.STClockEngine.saveReminder(event)" class="space-y-3.5 text-xs sm:text-sm">
                    <input type="hidden" id="st-rem-id" value="${esc(existing ? existing.id : '')}">
                    <div>
                        <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'शीर्षक (Title)' : 'Reminder Title'}</label>
                        <input type="text" id="st-rem-title" required value="${esc(existing ? existing.title : '')}" placeholder="${hi ? 'उदा. Mock Test / Admit Card Check' : 'e.g. Mock Test / Form Submission'}" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'तारीख़ (Date)' : 'Date'}</label>
                            <input type="date" id="st-rem-date" required value="${esc(existing ? existing.date : getTodayISO())}" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'समय (Time)' : 'Time'}</label>
                            <input type="time" id="st-rem-time" required value="${esc(existing ? existing.time : '18:00')}" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold tabular-nums">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'दोहराव (Repeat)' : 'Repeat'}</label>
                            <select id="st-rem-repeat" onchange="document.getElementById('st-rem-days-wrap')?.classList.toggle('hidden', this.value !== 'custom' && this.value !== 'cycle14')" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold">
                                <option value="once" ${(!existing || existing.repeat === 'once') ? 'selected' : ''}>Once</option>
                                <option value="daily" ${existing && existing.repeat === 'daily' ? 'selected' : ''}>Daily</option>
                                <option value="weekly" ${existing && existing.repeat === 'weekly' ? 'selected' : ''}>Weekly</option>
                                <option value="custom" ${existing && existing.repeat === 'custom' && existing.repeatMode !== 'cycle14' ? 'selected' : ''}>${hi ? 'चुने हुए दिन (7-Day)' : 'Custom Days (7-Day)'}</option>
                                <option value="cycle14" ${existing && existing.repeatMode === 'cycle14' ? 'selected' : ''}>${hi ? '14-दिन रूटीन साइकिल' : '14-Day Routine Cycle'}</option>
                                <option value="monthly" ${existing && existing.repeat === 'monthly' ? 'selected' : ''}>Monthly</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'प्राथमिकता (Priority)' : 'Priority'}</label>
                            <select id="st-rem-priority" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold">
                                <option value="normal" ${existing && existing.priority === 'normal' ? 'selected' : ''}>Normal</option>
                                <option value="important" ${(!existing || existing.priority === 'important') ? 'selected' : ''}>Important</option>
                                <option value="urgent" ${existing && existing.priority === 'urgent' ? 'selected' : ''}>Urgent (Alarm)</option>
                            </select>
                        </div>
                    </div>
                    <div id="st-rem-days-wrap" class="${showCustomDays ? '' : 'hidden'} p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        ${window.stRoutineCycleV219
                            ? window.stRoutineCycleV219.renderDualDayPickerHtml('clk_rem', {
                                isHi: hi,
                                repeatMode: existing?.repeatMode === 'cycle14' ? 'cycle14' : 'weekly',
                                repeatDays: existing?.days || [1,2,3,4,5,6],
                                cycleDays: existing?.cycleDays || []
                            })
                            : ''}
                    </div>
                    <div>
                        <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1">${hi ? 'नोट्स (Notes)' : 'Notes'}</label>
                        <input type="text" id="st-rem-notes" value="${esc(existing ? existing.notes : '')}" placeholder="${hi ? 'वैकल्पिक विवरण...' : 'Optional details...'}" class="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
                    </div>
                    <label class="flex items-center justify-between p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 cursor-pointer">
                        <span class="font-bold text-emerald-900 dark:text-emerald-200">🔔 ${hi ? 'सेटिंग्स वाली डिफ़ॉल्ट रिमाइंडर टोन (1 बार बजेगा)' : 'Use default reminder tone (one-time)'}</span>
                        <input type="checkbox" id="st-rem-use-default-tone" ${(!existing || !existing.tone || existing.tone.source === 'default') ? 'checked' : ''} class="w-5 h-5 accent-emerald-600">
                    </label>
                    ${renderTonePickerBlock('clock-rem', tone)}
                    <div class="flex items-center gap-2 pt-2">
                        <button type="button" onclick="window.STClockEngine.closeModal()" class="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">${hi ? 'रद्द करें' : 'Cancel'}</button>
                        <button type="submit" class="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm cursor-pointer">💾 ${hi ? 'रिमाइंडर सेव करें' : 'Save Reminder'}</button>
                    </div>
                </form>
            `;
            const m = document.getElementById('st-clock-editor-modal');
            m.classList.remove('hidden');
            m.classList.add('flex');
        },
        saveReminder(ev) {
            if (ev) ev.preventDefault();
            stopAllAudioPreview();
            const cd = ensureClockData();
            const id = (document.getElementById('st-rem-id')?.value || '').trim();
            const title = (document.getElementById('st-rem-title')?.value || '').trim() || 'Reminder';
            const date = (document.getElementById('st-rem-date')?.value || getTodayISO()).trim();
            const time = (document.getElementById('st-rem-time')?.value || '18:00').trim();
            let repeat = (document.getElementById('st-rem-repeat')?.value || 'once').trim();
            const priority = (document.getElementById('st-rem-priority')?.value || 'important').trim();
            const notes = (document.getElementById('st-rem-notes')?.value || '').trim();
            const useDefaultRemTone = Boolean(document.getElementById('st-rem-use-default-tone')?.checked);
            const tone = useDefaultRemTone ? { source: 'default', id: 'use_default', name: 'Default reminder tone', uri: '' } : readToneFromPicker('clock-rem');
            let repeatMode = 'weekly';
            let days = [];
            let cycleDays = [];
            if ((repeat === 'custom' || repeat === 'cycle14') && window.stRoutineCycleV219 && document.getElementById('clk_rem-dual-picker')) {
                const dp = window.stRoutineCycleV219.readPickerState('clk_rem');
                repeatMode = (repeat === 'cycle14' || dp.repeatMode === 'cycle14') ? 'cycle14' : 'weekly';
                days = repeatMode === 'cycle14' ? Array.from(new Set(dp.cycleDays.map(c => c % 7))).sort((a, b) => a - b) : dp.repeatDays;
                cycleDays = dp.cycleDays;
                if (repeatMode === 'cycle14') repeat = 'cycle14';
            }

            const idx = id ? cd.reminders.findIndex(r => r.id === id) : -1;
            const prevSkips = idx >= 0 && Array.isArray(cd.reminders[idx].skippedDates) ? cd.reminders[idx].skippedDates : [];
            const rec = {
                id: idx >= 0 ? id : ('clk_rem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                title, date, time, repeat, repeatMode, days, cycleDays, skippedDates: prevSkips, priority, notes, tone, enabled: true, updatedAt: Date.now()
            };
            if (idx >= 0) cd.reminders[idx] = rec;
            else cd.reminders.unshift(rec);
            cd.deletedIds = (cd.deletedIds || []).filter(x => String(x) !== String(rec.id));

            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? '🔔 रिमाइंडर सेव और शेड्यूल हो गया!' : '🔔 Reminder saved & scheduled!', 'success');
        },
        toggleReminder(id, enabled) {
            const cd = ensureClockData();
            const r = cd.reminders.find(x => x.id === id);
            if (!r) return;
            r.enabled = Boolean(enabled);
            r.updatedAt = Date.now();
            saveAppData();
            renderClockPage();
        },
        deleteReminder(id) {
            const cd = ensureClockData();
            const idStr = String(id || '').trim();
            const found = cd.reminders.find(x => String(x.id) === idStr);
            const isRep = Boolean(found && (found.repeat && found.repeat !== 'once' || found.repeatMode === 'cycle14'));
            if (found && isRep) {
                this.openRepeatDeleteDialog('reminder', found);
                return;
            }
            this.deleteReminderPermanent(idStr);
        },
        skipNextReminder(id, dateIso) {
            const cd = ensureClockData();
            const r = cd.reminders.find(x => String(x.id) === String(id));
            if (!r) return;
            if (!Array.isArray(r.skippedDates)) r.skippedDates = [];
            const dStr = String(dateIso || getTodayISO()).slice(0, 10);
            if (!r.skippedDates.includes(dStr)) r.skippedDates.push(dStr);
            r.skippedDates = r.skippedDates.slice(-14);
            r.updatedAt = Date.now();
            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? `⏭️ अगला रिमाइंडर (${dStr}) स्किप किया गया!` : `⏭️ Next reminder (${dStr}) skipped once!`, 'info');
        },
        undoSkipReminder(id) {
            const cd = ensureClockData();
            const r = cd.reminders.find(x => String(x.id) === String(id));
            if (!r) return;
            r.skippedDates = [];
            r.updatedAt = Date.now();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? '✅ स्किप हटाया गया — रिमाइंडर फिर सक्रिय है!' : '✅ Skip cleared — reminder active!', 'success');
        },
        deleteReminderPermanent(id) {
            const cd = ensureClockData();
            const idStr = String(id || '').trim();
            cd.reminders = cd.reminders.filter(x => String(x.id) !== idStr);
            if (idStr && !cd.deletedIds.includes(idStr)) {
                cd.deletedIds.push(idStr);
                if (cd.deletedIds.length > 200) cd.deletedIds = cd.deletedIds.slice(-200);
            }
            this.closeModal();
            saveAppData();
            renderClockPage();
            toast(isHindi() ? 'रिमाइंडर स्थायी रूप से हटाया गया।' : 'Reminder deleted permanently.', 'info');
        },
        runSavedTimer(id) {
            const cd = ensureClockData();
            const tm = (cd.timers || []).find(x => x.id === id);
            if (!tm) return;
            const mins = Math.max(1, Math.min(720, Math.round(Number(tm.durationMinutes || (tm.durationSeconds ? tm.durationSeconds / 60 : 25)))));
            timerState.mode = 'custom';
            timerState.customMinutes = mins;
            timerState.customLabel = String(tm.label || 'Study Timer').slice(0, 60);
            timerState.totalSeconds = mins * 60;
            timerState.remainingSeconds = mins * 60;
            timerState.running = true;
            timerState.endTimeMs = Date.now() + timerState.remainingSeconds * 1000;
            tm.status = 'running';
            tm.endTimeMs = timerState.endTimeMs;
            tm.updatedAt = Date.now();
            syncAndroidNativeTimer(true);
            ensureTimerTicker();
            saveTimerState();
            saveAppData();
            syncFloatingTimerPill();
            renderClockPage();
            toast(isHindi() ? `⏲️ "${timerState.customLabel}" (${mins} मिनट) शुरू हुआ!` : `⏲️ "${timerState.customLabel}" (${mins} min) started!`, 'success');
        },
        deleteSavedTimer(id) {
            const cd = ensureClockData();
            const idStr = String(id || '').trim();
            cd.timers = (cd.timers || []).filter(x => String(x.id) !== idStr);
            if (idStr && !cd.deletedIds.includes(idStr)) {
                cd.deletedIds.push(idStr);
                if (cd.deletedIds.length > 200) cd.deletedIds = cd.deletedIds.slice(-200);
            }
            saveAppData();
            renderClockPage();
            toast(isHindi() ? 'टाइमर हटाया गया।' : 'Timer deleted.', 'info');
        },
        previewItemTone(kind, id) {
            const cd = ensureClockData();
            const list = kind === 'alarm' ? cd.alarms : cd.reminders;
            const found = list.find(x => x.id === id);
            if (found) previewTone(resolveEffectiveTone(found, kind), false);
        },
        closeModal() {
            stopAllAudioPreview();
            const m = document.getElementById('st-clock-editor-modal');
            if (m) { m.className = 'fixed inset-0 z-[100040] hidden items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs'; }
            const c = document.getElementById('st-clock-editor-card');
            if (c) { c.className = 'w-full max-w-lg rounded-[26px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-6 max-h-[92dvh] overflow-y-auto'; }
        },
        updateSetting(key, val) {
            const cd = ensureClockData();
            cd.settings[key] = val;
            saveAppData();
            renderClockPage();
        },
        swToggle() {
            if (swRunning) {
                swElapsedMs += (Date.now() - swStartEpoch);
                swRunning = false;
                if (swRafId) cancelAnimationFrame(swRafId);
            } else {
                swStartEpoch = Date.now();
                swRunning = true;
                tickStopwatchDisplay();
            }
            renderClockPage();
        },
        swLap() {
            if (!swRunning) return;
            const totalMs = getStopwatchCurrentMs();
            const prevTotal = swLaps.length > 0 ? swLaps[0].totalMs : 0;
            swLaps.unshift({ num: swLaps.length + 1, lapMs: totalMs - prevTotal, totalMs });
            renderClockPage();
        },
        swReset() {
            swRunning = false;
            swElapsedMs = 0;
            swStartEpoch = 0;
            swLaps = [];
            if (swRafId) cancelAnimationFrame(swRafId);
            renderClockPage();
        },
        swCopyLaps() {
            const total = formatStopwatch(getStopwatchCurrentMs());
            const lines = [`Stopwatch Total: ${total}`].concat(
                swLaps.slice().reverse().map(l => `Lap #${l.num}: +${formatStopwatch(l.lapMs)} (Total ${formatStopwatch(l.totalMs)})`)
            );
            const text = lines.join('\n');
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text);
                }
            } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            toast(isHindi() ? '📋 स्टॉपवॉच लैप्स कॉपी हो गए!' : '📋 Stopwatch laps copied!', 'success');
        },
        swSaveToNotes() {
            const curMs = getStopwatchCurrentMs();
            if (curMs <= 0) return;
            const d = window.data || {};
            if (!Array.isArray(d.personalNotes)) d.personalNotes = [];
            const totalStr = formatStopwatch(curMs);
            const lapsText = swLaps.length > 0
                ? '\n' + swLaps.slice().reverse().map(l => `• Lap #${l.num}: +${formatStopwatch(l.lapMs)} (Total ${formatStopwatch(l.totalMs)})`).join('\n')
                : '';
            const todayStr = getTodayISO();
            d.personalNotes.unshift({
                id: 'sw_note_' + Date.now(),
                title: `⏱️ Study Session — ${todayStr} (${totalStr})`,
                text: `Total Study Stopwatch Time: ${totalStr}${lapsText}`,
                category: 'Study Log',
                pinned: false,
                createdAt: Date.now(),
                updatedAt: Date.now()
            });
            saveAppData();
            toast(isHindi() ? '📝 स्टडी सेशन Personal Notes में सेव हो गया!' : '📝 Session saved to Personal Notes!', 'success');
        },
        snoozeRinging() {
            stopAllAudioPreview();
            const ov = document.getElementById('st-clock-ringing-overlay');
            if (ov) { ov.classList.add('hidden'); ov.classList.remove('flex'); }
            if (activeRingingItem && activeRingingItem.item) {
                const mins = Number(activeRingingItem.item.snoozeMinutes) || 10;
                const copy = Object.assign({}, activeRingingItem.item);
                const kind = activeRingingItem.kind;
                toast(`💤 Snoozed for ${mins} minutes`, 'info');
                setTimeout(() => triggerWebRinging(copy, kind), mins * 60 * 1000);
            }
            activeRingingItem = null;
        },
        dismissRinging() {
            stopAllAudioPreview();
            const ov = document.getElementById('st-clock-ringing-overlay');
            if (ov) { ov.classList.add('hidden'); ov.classList.remove('flex'); }
            activeRingingItem = null;
        }
    };
    window.renderClockPage = renderClockPage;

    // =========================================================================
    // 4. SMART NOTIFICATION ENGINE (All 6 Confirmed Triggers + Quiet Hours 10PM-6AM)
    // =========================================================================
    const SMART_LOG_KEY = 'st_smart_notif_log_v1';

    const readNotifLog = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(SMART_LOG_KEY) || '{}');
            const today = getTodayISO();
            if (raw.date !== today) return { date: today, count: 0, keys: [] };
            return { date: today, count: Number(raw.count) || 0, keys: Array.isArray(raw.keys) ? raw.keys : [] };
        } catch (_) {
            return { date: getTodayISO(), count: 0, keys: [] };
        }
    };

    const writeNotifLog = (log) => {
        try { localStorage.setItem(SMART_LOG_KEY, JSON.stringify(log)); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    const isQuietHoursNow = (prefs) => {
        if (!prefs || !prefs.quietHoursEnabled) return false;
        const parseM = (hhmm, fallback) => {
            const p = String(hhmm || fallback).split(':');
            return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
        };
        const now = new Date();
        const cur = now.getHours() * 60 + now.getMinutes();
        const start = parseM(prefs.quietStart, '22:00');
        const end = parseM(prefs.quietEnd, '06:00');
        if (start > end) return cur >= start || cur < end;
        return cur >= start && cur < end;
    };

    const deliverSmartNotification = (category, dedupeKey, title, body, opts) => {
        opts = opts || {};
        const prefs = ensureSmartNotifPrefs();
        if (!opts.force) {
            if (!prefs.enabled) return false;
            if (prefs.categories && prefs.categories[category] === false) return false;
            if (isQuietHoursNow(prefs)) return false;
            const log = readNotifLog();
            if (log.count >= (prefs.dailyCap || 6)) return false;
            if (dedupeKey && log.keys.includes(dedupeKey)) return false;
            log.count += 1;
            if (dedupeKey) log.keys.push(dedupeKey);
            writeNotifLog(log);
        }

        // 1. Native Android Notification Channel (works even in background / lock screen)
        if (hasAndroidBridge() && typeof window.AndroidAlarm.sendSmartNotification === 'function') {
            try {
                const ok = window.AndroidAlarm.sendSmartNotification(String(category), String(title), String(body), String(opts.tab || 'home'));
                if (ok) return true;
            } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        }

        // 2. Web / PC PWA Desktop Notification (Service Worker click-to-route + direct fallback)
        try {
            if (typeof window.__stSendDesktopNotifV248 === 'function') {
                const sent = window.__stSendDesktopNotifV248(title, body, {
                    tab: opts.tab || 'home',
                    subTab: opts.subTab || '',
                    itemId: opts.itemId || '',
                    tag: 'st_smart_' + (dedupeKey || category)
                });
                if (sent) return true;
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }

        if (opts.force) {
            toast(`${title} — ${body}`, 'success');
            return true;
        }
        return false;
    };

    const daysBetweenISO = (fromIso, toIso) => {
        try {
            const a = new Date(fromIso + 'T00:00:00');
            const b = new Date(toIso.slice(0, 10) + 'T00:00:00');
            return Math.round((b.getTime() - a.getTime()) / 86400000);
        } catch (_) {
            return null;
        }
    };

    const evaluateSmartNotifications = () => {
        const prefs = ensureSmartNotifPrefs();
        if (!prefs.enabled || isQuietHoursNow(prefs)) return;
        const d = window.data;
        if (!d) return;
        const today = getTodayISO();
        const now = new Date();
        const curMin = now.getHours() * 60 + now.getMinutes();

        // 1. Exam Countdown & Exam Day Alerts (15d, 7d, 3d, 1d, 0d) — supports date ranges too!
        if (prefs.categories.examCountdown && Array.isArray(d.exams)) {
            d.exams.forEach(ex => {
                if (!ex || ex.deleted) return;
                const parsedRange = typeof window.parseExamDateRangeClientV248 === 'function' ? window.parseExamDateRangeClientV248(ex) : null;
                const isoTarget = parsedRange && parsedRange.startIso ? parsedRange.startIso : (ex.examDate ? String(ex.examDate).slice(0, 10) : '');
                if (!isoTarget) return;
                const diff = daysBetweenISO(today, isoTarget);
                if (diff === null || ![0, 1, 3, 7, 15].includes(diff)) return;
                const rangeSuffix = parsedRange && parsedRange.isRange && parsedRange.rangeLabel ? ` (${parsedRange.rangeLabel})` : '';
                const title = diff === 0
                    ? `🎯 आज आपका Exam है: ${ex.name || 'Exam'}${rangeSuffix}!`
                    : `⏳ Exam Countdown: ${ex.name || 'Exam'} (${diff} दिन बाकी)`;
                const body = diff === 0
                    ? 'All the best! Admit card, ID proof और ज़रूरी डॉक्यूमेंट्स चेक कर लें।'
                    : `परीक्षा तिथि ${parsedRange && parsedRange.rangeLabel ? parsedRange.rangeLabel : isoTarget} — रिवीजन और मॉक टेस्ट पर फोकस करें।`;
                deliverSmartNotification('examCountdown', `exam_${ex.id || ex.name}_${diff}`, title, body, { tab: 'exams' });
            });
        }

        // 2. Form Last Date Urgent Alerts (5d, 2d, 1d, 0d) — check both exams[] and otherTasks[] (isExamForm)
        if (prefs.categories.formLastDate) {
            const formItems = [];
            if (Array.isArray(d.exams)) {
                d.exams.forEach(ex => {
                    if (ex && !ex.deleted && ex.lastDate) {
                        formItems.push({ id: ex.id || ex.name, name: ex.name || 'Recruitment', lastDate: String(ex.lastDate) });
                    }
                });
            }
            if (Array.isArray(d.otherTasks)) {
                d.otherTasks.forEach(t => {
                    if (t && t.isExamForm && !t.deleted && !t.isExpired && t.status !== 'Deleted' && t.status !== 'Completed') {
                        const dt = t.formEndDate || t.lastDate;
                        if (dt) formItems.push({ id: 'rec_' + (t.id || t.description || t.name), name: t.description || t.name || 'Recruitment', lastDate: String(dt) });
                    }
                });
            }
            formItems.forEach(ex => {
                const diff = daysBetweenISO(today, ex.lastDate);
                if (diff === null || ![0, 1, 2, 5].includes(diff)) return;
                const title = diff === 0
                    ? `🚨 आज Form भरने का आखिरी दिन: ${ex.name}`
                    : `📝 Form Last Date Alert: ${ex.name} (${diff} दिन शेष)`;
                const body = diff === 0
                    ? 'देर न करें — आज ही अपना ऑनलाइन फॉर्म और फीस सबमिट करें।'
                    : `अंतिम तिथि ${ex.lastDate.slice(0, 10)} है। समय रहते आवेदन पूरा करें।`;
                deliverSmartNotification('formLastDate', `form_${ex.id}_${diff}`, title, body, { tab: 'exams' });
            });
        }

        // 3. Morning Study Plan & Streak Reminder (after morningTime)
        if (prefs.categories.morningPlan) {
            const [mh, mm] = String(prefs.morningTime || '07:00').split(':').map(Number);
            const targetMin = (mh || 7) * 60 + (mm || 0);
            if (curMin >= targetMin && curMin <= targetMin + 180) {
                const plan = d.dailyPlan && d.dailyPlan[today];
                const taskCount = plan && plan.tasks ? Object.keys(plan.tasks).length : 0;
                const streak = (d.stats && Number(d.stats.streak)) || 0;
                deliverSmartNotification(
                    'morningPlan',
                    `morning_${today}`,
                    '☀️ सुप्रभात! आज का Study Plan तैयार है',
                    `आज ${taskCount || 'आपके'} विषय निर्धारित हैं${streak > 0 ? ` • 🔥 ${streak} दिन की स्ट्रीक जारी रखें!` : ' — चलिए पढ़ाई शुरू करें!'}`,
                    { tab: 'home' }
                );
            }
        }

        // 4. Evening Pending Subject / Task Nudge (after eveningTime)
        if (prefs.categories.eveningPending) {
            const [eh, em] = String(prefs.eveningTime || '19:30').split(':').map(Number);
            const targetMin = (eh || 19) * 60 + (em || 30);
            if (curMin >= targetMin && curMin <= targetMin + 120) {
                const plan = d.dailyPlan && d.dailyPlan[today];
                const total = plan && plan.tasks ? Object.keys(plan.tasks).length : 0;
                const done = plan && Array.isArray(plan.completedSubjects) ? plan.completedSubjects.length : 0;
                const pending = Math.max(0, total - done);
                if (pending > 0) {
                    deliverSmartNotification(
                        'eveningPending',
                        `evening_${today}`,
                        `📚 आज के ${pending} विषय अभी बाकी हैं`,
                        'सोने से पहले आज का टारगेट पूरा करें ताकि आपकी स्ट्रीक न टूटे।',
                        { tab: 'home' }
                    );
                }
            }
        }
    };

    const renderSmartNotifCenterCard = () => {
        const container = document.getElementById('control-panel-smart-notif-card');
        if (!container) return;
        const prefs = ensureSmartNotifPrefs();
        const hi = isHindi();

        let permSummary = hi ? 'ब्राउज़र मोड — Android APK में बैकग्राउंड नोटिफिकेशन स्वतः चलते हैं।' : 'Web mode — install Android APK for full background notifications.';
        let permOk = false;
        if (hasAndroidBridge() && typeof window.AndroidAlarm.status === 'function') {
            try {
                const st = JSON.parse(window.AndroidAlarm.status() || '{}');
                permOk = Boolean(st.notifications != null ? st.notifications : st.notificationsAllowed);
                const exactOk = Boolean(st.exact != null ? st.exact : st.exactAlarmAllowed);
                permSummary = permOk
                    ? (hi
                        ? `✅ Android Notifications चालू हैं • Exact Alarms: ${exactOk ? 'सक्रिय' : 'सेटिंग ज़रूरी'}`
                        : `✅ Android Notifications enabled • Exact Alarms: ${exactOk ? 'Allowed' : 'Needs permission'}`)
                    : (hi
                        ? '⚠️ Android Notification Permission बंद है — नीचे "Enable Permission" दबाएं।'
                        : '⚠️ Android Notification permission is OFF — tap Enable Permission below.');
            } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
        } else if (typeof Notification !== 'undefined') {
            permOk = Notification.permission === 'granted';
            permSummary = permOk
                ? (hi ? '✅ ब्राउज़र नोटिफिकेशन चालू हैं' : '✅ Browser notifications allowed')
                : (hi ? '⚠️ नोटिफिकेशन अनुमति दें ताकि अलर्ट दिख सकें' : '⚠️ Allow notifications so alerts can appear');
        }

        const catRows = [
            { k: 'examCountdown', icon: '🎯', title: hi ? 'Exam Countdown व Exam Day अलर्ट' : 'Exam Countdown & Exam Day Alerts', desc: hi ? '15, 7, 3, 1 दिन पहले और परीक्षा की सुबह' : '15d, 7d, 3d, 1d before & exam morning' },
            { k: 'formLastDate', icon: '📝', title: hi ? 'Form Last Date अर्जेंट अलर्ट' : 'Form Last Date Urgent Alerts', desc: hi ? 'अंतिम तिथि से 5, 2, 1 दिन पहले और आखिरी दिन' : '5d, 2d, 1d before & final deadline day' },
            { k: 'newJobAdded', icon: '📢', title: hi ? 'नई Govt / Private Job अलर्ट' : 'New Govt / Private Job Added Alerts', desc: hi ? 'जब नई भर्ती मैन्युअल या AI/MCP से जुड़े' : 'When new recruitment is added manually or via AI' },
            { k: 'eveningPending', icon: '🌆', title: hi ? 'शाम का Pending Subject / Task रिमाइंडर' : 'Evening Pending Subject / Task Nudge', desc: hi ? 'शाम को याद दिलाएगा अगर आज का टास्क बाकी हो' : 'Gentle nudge if today’s plan is still incomplete' },
            { k: 'aiModelSync', icon: '🤖', title: hi ? 'AI / MCP मॉडल कनेक्ट व सिंक अलर्ट' : 'AI Model Connected & Sync Alerts', desc: hi ? 'जब AI मॉडल डेटा अपडेट या सिंक पूरा करे' : 'When AI/MCP connects or completes sync' },
            { k: 'morningPlan', icon: '☀️', title: hi ? 'सुबह का Daily Study Plan व Streak अलर्ट' : 'Daily Morning Study Plan & Streak', desc: hi ? 'हर सुबह आज के विषय और स्ट्रीक की याद दिलाए' : 'Morning plan summary & streak reminder' }
        ];

        container.innerHTML = `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-200/70 dark:border-emerald-800/60">
                        🔔
                    </div>
                    <div class="min-w-0">
                        <h3 class="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">${hi ? 'Smart Android Notifications (6 अलर्ट कैटेगरी)' : 'Smart Android Notifications'}</h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${esc(permSummary)}</p>
                    </div>
                </div>
                <label class="relative inline-flex items-center cursor-pointer shrink-0">
                    <input type="checkbox" ${prefs.enabled ? 'checked' : ''} onchange="window.STSmartNotify.toggleMaster(this.checked)" class="sr-only peer">
                    <div class="w-12 h-7 bg-slate-300 dark:bg-slate-700 rounded-full peer peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-[22px] after:w-[22px] after:transition-all peer-checked:after:translate-x-5"></div>
                </label>
            </div>

            <div class="flex flex-wrap gap-2">
                <button type="button" onclick="window.STSmartNotify.requestPermission()" class="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
                    🔓 ${hi ? 'परमिशन चालू करें (Enable)' : 'Enable Permission'}
                </button>
                <button type="button" onclick="window.STSmartNotify.sendTest()" class="min-h-[42px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer">
                    🧪 ${hi ? 'तुरंत टेस्ट भेजें' : 'Send Test Now'}
                </button>
                <button type="button" onclick="window.STSmartNotify.sendClosedAppTest()" class="min-h-[42px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer">
                    ⏱️ ${hi ? '10s बंद-ऐप टेस्ट' : '10s Closed-App Test'}
                </button>
                <button type="button" onclick="window.navigateTo && window.navigateTo('clock')" class="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold cursor-pointer">
                    ⏰ ${hi ? 'Clock टैब खोलें' : 'Open Clock Tab'}
                </button>
            </div>

            <!-- Quiet Hours (10 PM - 6 AM) & Smart Anti-Spam Cap -->
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                    <input type="checkbox" ${prefs.quietHoursEnabled ? 'checked' : ''} onchange="window.STSmartNotify.updateField('quietHoursEnabled', this.checked)" class="w-5 h-5 accent-indigo-600 cursor-pointer">
                    <div>
                        <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">🌙 ${hi ? 'Quiet Hours (स्पैम-मुक्त रात का समय)' : 'Quiet Hours (No Spam)'}</div>
                        <div class="text-[11px] text-slate-500 dark:text-slate-400">${hi ? 'रात में स्मार्ट नोटिफिकेशन शांत रहेंगे (यूज़र अलार्म फिर भी बजेंगे)' : 'Smart nudges stay silent at night (your alarms still ring)'}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <input type="time" value="${esc(prefs.quietStart)}" onchange="window.STSmartNotify.updateField('quietStart', this.value)" class="min-h-[38px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold tabular-nums">
                    <span class="text-xs font-bold text-slate-400">to</span>
                    <input type="time" value="${esc(prefs.quietEnd)}" onchange="window.STSmartNotify.updateField('quietEnd', this.value)" class="min-h-[38px] px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold tabular-nums">
                </div>
            </div>

            <!-- All 6 Confirmed Categories -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                ${catRows.map(c => `
                    <label class="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 cursor-pointer">
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">${c.icon} ${c.title}</div>
                            <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${c.desc}</div>
                        </div>
                        <input type="checkbox" ${prefs.categories[c.k] !== false ? 'checked' : ''} onchange="window.STSmartNotify.toggleCategory('${c.k}', this.checked)" class="w-5 h-5 accent-indigo-600 shrink-0 cursor-pointer">
                    </label>
                `).join('')}
            </div>
        `;
    };

    window.STSmartNotify = {
        ensurePrefs: ensureSmartNotifPrefs,
        renderCenterCard: renderSmartNotifCenterCard,
        evaluate: evaluateSmartNotifications,
        notifyJobAdded(jobName, jobType) {
            const name = String(jobName || 'New Recruitment').trim();
            deliverSmartNotification(
                'newJobAdded',
                `job_${name}_${getTodayISO()}`,
                `📢 नई ${jobType || 'Govt/Private'} भर्ती जुड़ी: ${name}`,
                'Career टैब में योग्यता, अंतिम तिथि और आवेदन लिंक देखें।',
                { tab: 'exams' }
            );
        },
        notifyAiSync(summaryText) {
            deliverSmartNotification(
                'aiModelSync',
                `ai_sync_${Math.floor(Date.now() / 60000)}`,
                '🤖 AI / MCP मॉडल कनेक्ट व सिंक हुआ',
                String(summaryText || 'आपका AI Study Tracker डेटा AI मॉडल के साथ सफलतापूर्वक सिंक हो गया है।'),
                { tab: 'mcp' }
            );
        },
        toggleMaster(val) {
            ensureSmartNotifPrefs().enabled = Boolean(val);
            saveAppData();
            renderSmartNotifCenterCard();
        },
        toggleCategory(key, val) {
            ensureSmartNotifPrefs().categories[key] = Boolean(val);
            saveAppData();
        },
        updateField(key, val) {
            ensureSmartNotifPrefs()[key] = val;
            saveAppData();
        },
        requestPermission() {
            if (hasAndroidBridge() && typeof window.AndroidAlarm.requestNotificationSetup === 'function') {
                try {
                    window.AndroidAlarm.requestNotificationSetup();
                    setTimeout(renderSmartNotifCenterCard, 1200);
                    return;
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
            if (typeof Notification !== 'undefined') {
                Notification.requestPermission().then((perm) => {
                    toast(perm === 'granted' ? '✅ Notifications enabled!' : '⚠️ Permission not granted.', perm === 'granted' ? 'success' : 'error');
                    renderSmartNotifCenterCard();
                }).catch(() => {});
            } else {
                toast('📱 Install AI Study Tracker Android APK for native notifications.', 'info');
            }
        },
        sendTest() {
            const ok = deliverSmartNotification(
                'morningPlan',
                '',
                '✅ AI Study Tracker Smart Notification Test',
                'बधाई हो! आपके Android और AI Study Tracker नोटिफिकेशन बिल्कुल सही काम कर रहे हैं।',
                { force: true, tab: 'clock' }
            );
            previewTone(ensureClockData().settings.defaultTone, false);
            if (ok) toast(isHindi() ? '🔔 टेस्ट नोटिफिकेशन भेजा गया!' : '🔔 Test notification sent!', 'success');
        },
        sendClosedAppTest() {
            if (hasAndroidBridge() && typeof window.AndroidAlarm.scheduleTestSmartNotification === 'function') {
                try {
                    const ok = window.AndroidAlarm.scheduleTestSmartNotification(10);
                    if (ok) {
                        toast(isHindi() ? '⏱️ 10 सेकंड का टेस्ट शेड्यूल हुआ — अब ऐप पूरी तरह बंद कर दें, नोटिफिकेशन फिर भी आएगा!' : '⏱️ 10s closed-app alert scheduled — swipe app away now!', 'success');
                        return;
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
            setTimeout(() => {
                this.sendTest();
            }, 10000);
            toast(isHindi() ? '⏱️ 10 सेकंड में वेब टेस्ट नोटिफिकेशन आएगा।' : '⏱️ Web test notification will fire in 10 seconds.', 'info');
        },
        openFromClock() {
            if (typeof window.navigateTo === 'function') {
                window.navigateTo('settings');
                setTimeout(() => {
                    if (typeof window.openSettingsSubpageV219 === 'function') {
                        window.openSettingsSubpageV219('control-panel');
                    }
                    const el = document.getElementById('control-panel-smart-notif-card');
                    if (el && typeof el.scrollIntoView === 'function') {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 120);
            }
        }
    };

    // =========================================================================
    // 5. CLASSMATE PER-ITEM CUSTOM RINGTONE INTEGRATION (Reminders + Timer)
    // =========================================================================
    const patchClassMateCustomRingtones = () => {
        // 5A. Inject Per-Reminder Custom Ringtone picker inside #classmate-reminder-form
        const cmForm = document.getElementById('classmate-reminder-form');
        if (cmForm && !document.getElementById('cm-form-custom-tone-slot')) {
            const slot = document.createElement('div');
            slot.id = 'cm-form-custom-tone-slot';
            slot.innerHTML = renderTonePickerBlock('cm-rem', DEFAULT_TONE);
            const btnRow = cmForm.lastElementChild;
            if (btnRow) cmForm.insertBefore(slot, btnRow);
            else cmForm.appendChild(slot);
        }

        // Wrap openClassMateReminderModal to populate existing reminder's custom tone
        if (typeof window.openClassMateReminderModal === 'function' && !window.openClassMateReminderModal.__stTonePatched) {
            const origOpen = window.openClassMateReminderModal;
            window.openClassMateReminderModal = function (editId) {
                const res = origOpen.apply(this, arguments);
                try {
                    const cm = typeof window.ensureClassMateDataStructureV304 === 'function' ? window.ensureClassMateDataStructureV304() : null;
                    const existing = editId && cm && Array.isArray(cm.reminders) ? cm.reminders.find(r => r.id === editId) : null;
                    const tone = existing && existing.customTone
                        ? normalizeTone(existing.customTone)
                        : normalizeTone(cm && cm.settings && cm.settings.customTone ? cm.settings.customTone : DEFAULT_TONE);
                    writeToneToPicker('cm-rem', tone);
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return res;
            };
            window.openClassMateReminderModal.__stTonePatched = true;
        }

        // Wrap saveClassMateReminderFromModal to attach per-reminder customTone & sync Android
        if (typeof window.saveClassMateReminderFromModal === 'function' && !window.saveClassMateReminderFromModal.__stTonePatched) {
            const origSave = window.saveClassMateReminderFromModal;
            window.saveClassMateReminderFromModal = function (directPayload) {
                const saved = origSave.apply(this, arguments);
                try {
                    if (saved) {
                        saved.customTone = directPayload && directPayload.customTone
                            ? normalizeTone(directPayload.customTone)
                            : readToneFromPicker('cm-rem');
                        saveAppData();
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return saved;
            };
            window.saveClassMateReminderFromModal.__stTonePatched = true;
        }

        // Wrap triggerClassMateReminderDeliveryV304 so each ClassMate reminder plays its own custom ringtone!
        if (typeof window.triggerClassMateReminderDeliveryV304 === 'function' && !window.triggerClassMateReminderDeliveryV304.__stTonePatched) {
            const origDeliver = window.triggerClassMateReminderDeliveryV304;
            window.triggerClassMateReminderDeliveryV304 = function (reminder, options) {
                const res = origDeliver.apply(this, arguments);
                try {
                    if (reminder && reminder.customTone && res && res.delivered && res.mode !== 'quiet_hours_silent') {
                        previewTone(reminder.customTone, Number(reminder.level) === 3);
                    }
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return res;
            };
            window.triggerClassMateReminderDeliveryV304.__stTonePatched = true;
        }

        // 5B removed (Study Timer now has its own dedicated 'clock-timer' ringtone picker inside Clock -> Timer tab).

        // 5C. Also allow custom MP3 / Phone Ringtone inside ClassMate Settings Drawer (#cm-setting-tone)
        const cmToneSelect = document.getElementById('cm-setting-tone');
        if (cmToneSelect && !document.getElementById('cm-settings-custom-tone-wrap')) {
            const box = document.createElement('div');
            box.id = 'cm-settings-custom-tone-wrap';
            box.className = 'mt-2';
            const cm = typeof window.ensureClassMateDataStructureV304 === 'function' ? window.ensureClassMateDataStructureV304() : null;
            const cur = cm && cm.settings && cm.settings.customTone ? normalizeTone(cm.settings.customTone) : DEFAULT_TONE;
            box.innerHTML = renderTonePickerBlock('cm-default', cur);
            cmToneSelect.parentNode.appendChild(box);
            window.STRingtoneEngine.registerChangeHook('cm-default', (t) => {
                try {
                    const cmObj = window.ensureClassMateDataStructureV304();
                    cmObj.settings.customTone = normalizeTone(t);
                    saveAppData();
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            });
        }
    };

    // =========================================================================
    // 6. BOOTSTRAP & HOOKS
    // =========================================================================
    const initAll = () => {
        ensureClockData();
        ensureSmartNotifPrefs();
        patchClassMateCustomRingtones();
        renderSmartNotifCenterCard();
        syncAllToAndroid();

        // Hook Settings subpage & page renders so Smart Notification Card stays fresh on language/permission changes
        const origOpenSub = window.openSettingsSubpageV219;
        if (typeof origOpenSub === 'function' && !origOpenSub.__stSmartNotifPatched) {
            window.openSettingsSubpageV219 = function () {
                const r = origOpenSub.apply(this, arguments);
                try { renderSmartNotifCenterCard(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return r;
            };
            window.openSettingsSubpageV219.__stSmartNotifPatched = true;
        }
        const origRenderSettings = window.renderSettingsPage;
        if (typeof origRenderSettings === 'function' && !origRenderSettings.__stSmartNotifPatched) {
            window.renderSettingsPage = function () {
                const r = origRenderSettings.apply(this, arguments);
                try { renderSmartNotifCenterCard(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return r;
            };
            window.renderSettingsPage.__stSmartNotifPatched = true;
        }

        // Hook saveData so Android always receives updated clockData + smartNotifications
        const origSave = window.saveData;
        if (typeof origSave === 'function' && !origSave.__stClockSyncPatched) {
            window.saveData = function () {
                const r = origSave.apply(this, arguments);
                try { syncAllToAndroid(); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                return r;
            };
            window.saveData.__stClockSyncPatched = true;
        }

        // Load Clock Study Timer state + start foreground ticker cleanly
        loadTimerState();
        if (timerState.running) ensureTimerTicker();
        syncFloatingTimerPill();

        // Start foreground minute watcher + smart notification evaluation (visibility-aware to save battery)
        if (!clockTickInterval) {
            const runClockTick = () => {
                try { checkWebClockDue(); } catch (err) { console.warn('[clock] tick error:', err); }
            };
            clockTickInterval = (typeof window.registerInterval === 'function')
                ? window.registerInterval('clock_web_due_tick', runClockTick, 15000, { pauseWhenHidden: true })
                : setInterval(runClockTick, 15000);
        }
        setTimeout(() => { try { evaluateSmartNotifications(); } catch (err) { console.warn('[clock] smartNotif init:', err); } }, 3500);
        const runSmartEval = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            try { evaluateSmartNotifications(); } catch (err) { console.warn('[clock] smartNotif eval:', err); }
        };
        if (typeof window.registerInterval === 'function') {
            window.registerInterval('smart_notif_eval_15m', runSmartEval, 15 * 60 * 1000, { pauseWhenHidden: true });
        } else {
            setInterval(runSmartEval, 15 * 60 * 1000);
        }

        // v2.18.48: Consume URL deepLink query params (e.g. from PC PWA Desktop Notification click)
        try {
            const params = new URLSearchParams(window.location.search || '');
            const dl = params.get('deepLink');
            if (dl && typeof window.__stOpenDeepLinkV248 === 'function') {
                const stSub = params.get('subTab') || '';
                const stItem = params.get('itemId') || '';
                setTimeout(() => {
                    try { window.__stOpenDeepLinkV248(dl, stSub, stItem); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
                }, 450);
                try {
                    params.delete('deepLink');
                    params.delete('subTab');
                    params.delete('itemId');
                    const qs = params.toString();
                    window.history.replaceState({}, '', window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || ''));
                } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('clk', _e); }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(initAll, 300));
    } else {
        setTimeout(initAll, 300);
    }
})();
