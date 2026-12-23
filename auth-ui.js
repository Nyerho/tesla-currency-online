import { signOut } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth } from './firebase-client.js';

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-signout]').forEach((link) => link.addEventListener('click', async (event) => {
    event.preventDefault();
    const original = link.textContent;
    link.textContent = 'Signing out…';
    try { await signOut(auth); window.location.replace(link.getAttribute('href') || 'login.html'); }
    catch (error) { link.textContent = original; console.error('Sign out failed:', error); }
  }));
});
