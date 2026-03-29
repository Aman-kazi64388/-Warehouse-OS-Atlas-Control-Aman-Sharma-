function getLoginPath() {
  return window.location.pathname.includes("/pages/") ? "../index.html" : "./index.html";
}

function getDashboardPath() {
  return window.location.pathname.includes("/pages/") ? "./dashboard.html" : "./pages/dashboard.html";
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(window.APP_CONFIG.USER_KEY) || "null");
  } catch (error) {
    return null;
  }
}

function setStoredUser(user) {
  localStorage.setItem(window.APP_CONFIG.USER_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
  localStorage.removeItem(window.APP_CONFIG.USER_KEY);
}

function logout() {
  clearSession();
  window.location.href = getLoginPath();
}

window.getStoredUser = getStoredUser;
window.setStoredUser = setStoredUser;
window.clearSession = clearSession;
window.logout = logout;
window.getDashboardPath = getDashboardPath;

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (window.appUi && typeof window.appUi.setGlobalLoading === "function") {
    window.appUi.setGlobalLoading(true);
  }

  try {
    const response = await fetch(`${window.APP_CONFIG.API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null;
    }

    if (!response.ok) {
      if (response.status === 401) {
        logout();
      }
      const message =
        data?.detail?.[0]?.msg ||
        data?.detail ||
        data?.message ||
        "Request failed";
      throw new Error(message);
    }

    return data;
  } finally {
    if (window.appUi && typeof window.appUi.setGlobalLoading === "function") {
      window.appUi.setGlobalLoading(false);
    }
  }
}

window.apiFetch = apiFetch;
