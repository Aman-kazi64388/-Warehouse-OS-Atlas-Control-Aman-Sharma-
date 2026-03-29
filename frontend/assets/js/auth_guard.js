(function initAuthGuard() {
  const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
  const user = window.getStoredUser();

  if (!token || !user) {
    window.location.href = "../index.html";
    return;
  }

  window.authReady = (async () => {
    try {
      const profile = await apiFetch("/dashboard/me");
      const mergedUser = { ...user, ...profile };
      window.currentUser = mergedUser;
      window.setStoredUser(mergedUser);
      return mergedUser;
    } catch (error) {
      logout();
      throw error;
    }
  })();
})();
