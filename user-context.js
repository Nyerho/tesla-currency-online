import { collection, doc, getDoc, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';

const firstValue = (record, keys) => keys.map((key) => record[key]).find((value) => value !== undefined && value !== null && value !== '');
const initials = (name) => String(name || 'Investor').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

async function loadProfile(user) {
  let profile = {};
  try { const direct = await getDoc(doc(db, 'users', user.uid)); if (direct.exists()) profile = direct.data(); } catch (error) { console.warn('Direct user context lookup unavailable:', error.code || error.message); }
  if (!Object.keys(profile).length) {
    try { const result = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid))); if (!result.empty) profile = result.docs[0].data(); } catch (error) { console.warn('UID user context lookup unavailable:', error.code || error.message); }
  }
  const name = firstValue(profile, ['name', 'displayName', 'fullName', 'username']) || user.displayName || user.email?.split('@')[0] || 'Investor';
  document.querySelectorAll('[data-user-name], #top-user-name').forEach((element) => { element.textContent = name; });
  document.querySelectorAll('[data-user-avatar]').forEach((avatar) => { const photoURL = profile.photoURL || user.photoURL; if (photoURL) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${photoURL}")`; avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center'; } else avatar.textContent = initials(name); });
  document.querySelectorAll('[data-user-email]').forEach((element) => { element.textContent = profile.email || user.email || ''; });
}

function wireMobileSidebar() {
  const button = document.querySelector('[data-sidebar-toggle]');
  const sidebar = document.querySelector('#sidebar');
  if (!button || !sidebar || button.dataset.sidebarWired === 'true') return;
  button.dataset.sidebarWired = 'true';
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => { const open = sidebar.classList.toggle('is-open'); button.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('sidebar-open', open); });
  sidebar.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => { sidebar.classList.remove('is-open'); button.setAttribute('aria-expanded', 'false'); document.body.classList.remove('sidebar-open'); }));
}
document.addEventListener('DOMContentLoaded', wireMobileSidebar);
onAuthStateChanged(auth, (user) => { if (!user) window.location.replace('login.html'); else { wireMobileSidebar(); loadProfile(user).catch((error) => console.error('User context load failed:', error)); } });
