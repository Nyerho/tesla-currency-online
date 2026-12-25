import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, deleteUser, sendEmailVerification } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";
import { requestEmailNotification } from './email-notifications.js';

const runtimeConfig = globalThis.TESLA_RUNTIME_CONFIG || {};
const firebaseConfig = {
  apiKey: runtimeConfig.firebaseApiKey || "AIzaSyALAIX_74JqIeRQBMjxqHFtKO6PsT4Msdw",
  authDomain: runtimeConfig.firebaseAuthDomain || "tsproject-9a830.firebaseapp.com",
  projectId: runtimeConfig.firebaseProjectId || "tsproject-9a830",
  storageBucket: runtimeConfig.firebaseStorageBucket || "tsproject-9a830.firebasestorage.app",
  messagingSenderId: runtimeConfig.firebaseMessagingSenderId || "829203458086",
  appId: runtimeConfig.firebaseAppId || "1:829203458086:web:b7273af016c534682ddee7",
  measurementId: runtimeConfig.firebaseMeasurementId || "G-PK3KBVKV8L"
};
const GOD_ADMIN_UID = runtimeConfig.firebaseGodAdminUid || "";
const GOD_ADMIN_EMAIL = runtimeConfig.firebaseGodAdminEmail || "";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const formData = (form) => Object.fromEntries(new FormData(form).entries());
const showMessage = (text, isError = false) => {
  const form = document.querySelector('form');
  let el = document.querySelector('[data-firebase-message]');
  if (!el) {
    el = document.createElement('p');
    el.dataset.firebaseMessage = 'true';
    el.setAttribute('role', 'alert');
    el.style.cssText = 'margin:12px 0;padding:10px 12px;border-radius:10px;background:#f6f3ee;color:#191919';
    const submit = form?.querySelector('[type="submit"]');
    if (submit?.parentNode) submit.parentNode.insertBefore(el, submit);
    else if (form) form.prepend(el);
    else document.body.prepend(el);
  }
  el.textContent = text;
  el.style.color = isError ? '#b3132b' : '#156b3a';
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

async function provisionUser(user, profile = {}) {
  return setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    email: user.email || '',
    ...(profile.name || profile.fullName ? { name: profile.name || profile.fullName } : {}),
    username: profile.username || '',
    phone: profile.phone || '',
    gender: profile.gender || '',
    country: profile.country || '',
    accountType: profile.accountType || '',
    role: 'user',
    status: 'active',
    kycStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function bootstrapGodAdmin(user) {
  if (!GOD_ADMIN_UID || user.uid !== GOD_ADMIN_UID || (GOD_ADMIN_EMAIL && user.email?.toLowerCase() !== GOD_ADMIN_EMAIL)) return false;
  await setDoc(doc(db, 'admins', GOD_ADMIN_UID), {
    uid: GOD_ADMIN_UID, email: GOD_ADMIN_EMAIL, role: 'god_admin', active: true,
    permissions: ['*'], firstName: 'God', lastName: 'Admin',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }, { merge: true });
  return true;
}

async function getAdminRecord(user) {
  const snapshot = await getDoc(doc(db, 'admins', user.uid));
  if (!snapshot.exists()) return null;
  const admin = snapshot.data();
  const matchesUser = admin.uid === user.uid || snapshot.id === user.uid;
  return admin.active === true && matchesUser ? { id: snapshot.id, ...admin } : null;
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = loginForm.querySelector('[type="submit"]');
    const data = formData(loginForm);
    if (submit) { submit.disabled = true; submit.textContent = 'Signing in…'; }
    try {
      const credential = await signInWithEmailAndPassword(auth, data.email.trim(), data.password);
      let admin = null;
      try {
        admin = await getAdminRecord(credential.user);
        if (!admin) {
          const bootstrapped = await bootstrapGodAdmin(credential.user);
          if (bootstrapped) admin = await getAdminRecord(credential.user);
        }
        if (!admin) await provisionUser(credential.user);
      } catch (profileError) {
        console.warn('Profile bootstrap deferred:', profileError.code || profileError.message);
      }
      await requestEmailNotification(credential.user, 'sign_in');
      window.location.replace(admin ? 'admin.html' : 'dashboard.html');
    } catch (error) {
      if (submit) { submit.disabled = false; submit.textContent = 'Sign In'; }
      const code = error.code || '';
      const text = code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found') ? 'Invalid email or password.'
        : code.includes('too-many-requests') ? 'Too many attempts. Try again later.'
        : code.includes('unauthorized-domain') ? 'This website address is not allowed to sign in. Contact support.'
        : code.includes('network-request-failed') ? 'No internet connection. Check your network and try again.'
        : error.message || 'Sign in failed. Please try again.';
      showMessage(text, true);
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = registerForm.querySelector('[type="submit"]');
    const data = formData(registerForm);
    if (data.password !== data.password_confirmation) { showMessage('Passwords do not match.', true); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Creating account…'; }
    let credential = null;
    try {
      credential = await createUserWithEmailAndPassword(auth, (data.email || '').trim(), data.password);
      try {
        await updateProfile(credential.user, { displayName: data.username || '' });
        await provisionUser(credential.user, data);
      } catch (profileError) {
        console.warn('Profile bootstrap deferred:', profileError.code || profileError.message);
      }
      try {
        await sendEmailVerification(credential.user, { url: `${location.origin}/login.html` });
      } catch (verificationError) {
        console.warn('Firebase verification email could not be sent:', verificationError.code || verificationError.message);
      }
      await requestEmailNotification(credential.user, 'account_created');
      window.location.replace('dashboard.html');
    } catch (error) {
      try { if (auth.currentUser?.uid === credential?.user?.uid) await deleteUser(credential.user); } catch (rollbackError) { console.warn('Registration rollback failed:', rollbackError.code || rollbackError.message); }
      const code = error.code || '';
      const text = code.includes('email-already-in-use') ? 'An account with this email already exists. Log in instead.'
        : code.includes('weak-password') ? 'Use a password with at least 6 characters.'
        : code.includes('invalid-email') ? 'Enter a valid email address.'
        : code.includes('unauthorized-domain') ? 'This website address is not allowed to create accounts. Contact support.'
        : code.includes('operation-not-allowed') ? 'Email sign-up is disabled for this project. Contact support.'
        : code.includes('network-request-failed') ? 'No internet connection. Check your network and try again.'
        : error.message || 'Registration failed. Please try again.';
      showMessage(text, true);
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Register'; }
    }
  });
}

if (location.pathname.endsWith('/admin.html') || location.pathname === '/admin.html') {
  onAuthStateChanged(auth, async (user) => {
    if (!user) { window.location.replace('login.html'); return; }
    try {
      const adminSnapshot = await getDoc(doc(db, 'admins', user.uid));
      const admin = adminSnapshot.exists() ? adminSnapshot.data() : null;
      const allowed = admin?.active === true && (admin.uid === user.uid || adminSnapshot.id === user.uid);
      if (!allowed) window.location.replace('login.html');
      else document.querySelectorAll('[data-admin-identity]').forEach((element) => { element.textContent = admin.displayName || `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || admin.email || user.email; });
    } catch (error) {
      console.error('Admin Firestore identity check failed:', error);
      window.location.replace('login.html');
    }
  });
}

export { auth, db, storage, GOD_ADMIN_UID };
window.TeslaBrokerAuth = { auth, db, storage, GOD_ADMIN_UID };
