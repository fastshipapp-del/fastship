// public/js/login.js
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const errorMsg = document.getElementById('errorMsg');

    if (!form) {
      console.error('Login form not found!');
      return;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorMsg.textContent = '';
      errorMsg.style.color = 'red';

      const email = emailInput.value.trim();
      const password = passwordInput.value.trim();

      if (!email || !password) {
        errorMsg.textContent = 'Please fill in all fields.';
        return;
      }

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          errorMsg.textContent = data.message || 'Invalid credentials';
          return;
        }

        errorMsg.style.color = 'green';
        errorMsg.textContent = 'Login successful! Redirecting...';
        setTimeout(() => {
          window.location.href = '/private-dashboard.html';
        }, 1000);
      } catch (err) {
        console.error('Login failed:', err);
        errorMsg.textContent = 'Server unreachable. Please try again.';
      }
    });
  });
})();
