(() => {
  const toggle = (button) => {
    const group = button.closest('.input-group');
    const input = group?.querySelector('input[data-bs-toggle="password"]');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    button.title = show ? 'Hide password' : 'Show password';
    const icon = button.querySelector('i');
    if (icon) {
      icon.classList.toggle('fa-eye', !show);
      icon.classList.toggle('fa-eye-slash', show);
    }
    input.focus();
  };
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[title*="password"], button[aria-label*="password"]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggle(button);
  }, true);
})();
