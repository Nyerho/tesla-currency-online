document.querySelector('#contact-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.querySelector('#contact-name')?.value.trim() || '';
  const email = form.querySelector('#contact-email')?.value.trim() || '';
  const topic = form.querySelector('#contact-topic')?.value || 'General question';
  const message = form.querySelector('#contact-message')?.value.trim() || '';
  const subject = encodeURIComponent(`Tesla support — ${topic}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
  window.location.href = `mailto:support@teslabroker.com?subject=${subject}&body=${body}`;
  const status = document.querySelector('#contact-status');
  if (status) status.textContent = 'Your email app is opening with the message prepared for support@teslabroker.com.';
});
