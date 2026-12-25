const loginPage = document.querySelector('[data-page="student-login"]');

if (loginPage) {
  const passwordInput = loginPage.querySelector('#login-password');
  const passwordToggle = loginPage.querySelector('[data-password-toggle]');

  if (passwordInput && passwordToggle) {
    const passwordIcon = passwordToggle.querySelector('i');

    passwordToggle.addEventListener('click', () => {
      const showPassword = passwordInput.type === 'password';

      passwordInput.type = showPassword ? 'text' : 'password';
      passwordToggle.setAttribute('aria-pressed', String(showPassword));
      passwordToggle.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
      passwordIcon?.classList.toggle('fa-eye', showPassword);
      passwordIcon?.classList.toggle('fa-eye-slash', !showPassword);
    });
  }
}
