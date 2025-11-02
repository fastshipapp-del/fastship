// public/js/auth_guard.js
(async function () {
  try {
    const res = await fetch('/api/auth/check', { credentials: 'include' });
    if (!res.ok) throw new Error('unauthorized');

    const user = await res.json();
    const badge = document.getElementById('userBadge');
    if (badge) badge.textContent = `${user.email} (${user.role})`;
  } catch {
    console.warn('Not logged in — redirecting...');
    window.location.replace('/login.html');
  }
})();
