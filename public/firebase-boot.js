import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail,
    sendEmailVerification,
    updateProfile,
    signOut,
    onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    onSnapshot
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyAooSUlFr0PYr8eKB1RZa9Ye8Clvdymmv4",
    authDomain: "luminous-proposal-hq6d2.firebaseapp.com",
    projectId: "luminous-proposal-hq6d2",
    storageBucket: "luminous-proposal-hq6d2.firebasestorage.app",
    messagingSenderId: "507115974967",
    appId: "1:507115974967:web:198004663d618d4ca1eab2"
};

const fbApp = initializeApp(firebaseConfig);
const fbAuth = getAuth(fbApp);
const fbFirestore = getFirestore(fbApp, "ai-studio-studytracker-e047c11d-5442-4316-9b63-6161e4195a3f");

window.firebaseApp = fbApp;
window.firebaseAuth = fbAuth;
window.fbAuth = fbAuth;
window.firestoreDb = fbFirestore;
window.GoogleAuthProvider = GoogleAuthProvider;
window.fbGoogleProvider = new GoogleAuthProvider();
window.fbSignInWithPopup = signInWithPopup;
window.fbSignInWithEmail = signInWithEmailAndPassword;
window.fbSignUpWithEmail = createUserWithEmailAndPassword;
window.fbSendPasswordReset = sendPasswordResetEmail;
window.fbSendEmailVerification = sendEmailVerification;
window.fbUpdateProfile = updateProfile;
window.fbSignOut = signOut;
window.fbDoc = doc;
window.fbGetDoc = getDoc;
window.fbSetDoc = setDoc;
window.fbOnSnapshot = onSnapshot;

window.firebaseSignOut = signOut;

onAuthStateChanged(fbAuth, (user) => {
    if (localStorage.getItem('study_tracker_force_login') === 'true') {
        if (user) {
            try { signOut(fbAuth).catch(() => {}); } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('fb', _e); }
        }
        window.currentUser = null;
        window._pendingAuthUser = null;
        if (typeof window.updateAuthUI === 'function') {
            window.updateAuthUI(null);
        }
        return;
    }
    if (user && user.emailVerified === true) {
        if (typeof window.handleAuthSuccess === 'function') {
            window.handleAuthSuccess(user);
        } else {
            window.currentUser = user;
            window._pendingAuthUser = user;
        }
    } else if (user && user.emailVerified !== true) {
        // Problem #2: Do NOT enter app or mark user logged-in before email verification link is clicked!
        window.currentUser = null;
        window._pendingAuthUser = null;
        window.__authFlowStateV300 = 'Unverified';
        if (typeof window.updateAuthUI === 'function') {
            window.updateAuthUI(null);
        }
    } else {
        let hasVerifiedServerSession = false;
        try {
            const isForcedOut = localStorage.getItem('study_tracker_force_login') === 'true';
            if (!isForcedOut) {
                if (window.currentUser && window.currentUser.emailVerified === true && (window.currentUser.uid || window.currentUser.userId)) {
                    hasVerifiedServerSession = true;
                } else {
                    const saved = JSON.parse(localStorage.getItem('study_tracker_auth_user') || 'null');
                    const savedTok = localStorage.getItem('study_tracker_session_token') || '';
                    if ((saved && (saved.uid || saved.userId) && saved.emailVerified === true) || savedTok) {
                        hasVerifiedServerSession = true;
                    }
                }
            }
        } catch (_e) { if (typeof window !== 'undefined' && window.__stLogSoftErr) window.__stLogSoftErr('fb', _e); }
        if (!hasVerifiedServerSession) {
            window.currentUser = null;
            if (typeof window.updateAuthUI === 'function') {
                window.updateAuthUI(null);
            }
        }
    }
});
