import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { auth } from './firebase-client.js';

const form = document.getElementById('forgotPasswordForm');

const showStatus = (text, isError = false) => {
  const el = document.getElementById('forgot-status');
  if (!el) return;
  el.textContent = text;
  el.style.color = isError ? '#b3132b' : '#156b3a';
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const email = (new FormData(form).get('email') || '').toString().trim();
    if (!email) { showStatus('Enter the email address of your account.', true); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Sending…'; }
    try {
      await sendPasswordResetEmail(auth, email);
      showStatus(`A password reset link was sent to ${email}. Check the inbox and the spam folder.`);
      form.reset();
    } catch (error) {
      const code = error.code || '';
      if (code.includes('user-not-found')) showStatus('No account uses this email address.', true);
      else if (code.includes('network-request-failed')) showStatus('No internet connection. Check your network and try again.', true);
      else if (code.includes('invalid-email')) showStatus('Enter a valid email address.', true);
      else if (code.includes('too-many-requests')) showStatus('Too many attempts. Try again later.', true);
      else if (code.includes('unauthorized-domain')) showStatus('This website address is not allowed for password resets. Contact support.', true);
      else showStatus(error.message || 'The reset email could not be sent. Please try again.', true);
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Send reset link'; }
    }
  });
}
