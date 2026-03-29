const authScene = document.getElementById("authScene");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginError = document.getElementById("loginError");
const registerError = document.getElementById("registerError");
const authModeButtons = Array.from(document.querySelectorAll("[data-auth-mode-target]"));

if (!authScene || !loginForm || !registerForm || !loginError || !registerError) {
  console.error("Auth pages failed to initialize because expected nodes are missing.");
} else {
  if (localStorage.getItem(window.APP_CONFIG.TOKEN_KEY) && window.getStoredUser()) {
    window.location.href = window.getDashboardPath();
  }

  function showError(container, message) {
    container.textContent = message;
    container.classList.remove("hidden");
  }

  function hideErrors() {
    loginError.classList.add("hidden");
    registerError.classList.add("hidden");
  }

  function setMode(mode, options = {}) {
    const resolvedMode = mode === "register" ? "register" : "login";
    authScene.classList.toggle("is-flipped", resolvedMode === "register");
    document.body.dataset.authMode = resolvedMode;
    hideErrors();

    if (options.updateHash === false) {
      return;
    }

    const hash = resolvedMode === "register" ? "#register" : "";
    const { pathname, search } = window.location;
    window.history.replaceState({}, "", `${pathname}${search}${hash}`);
  }

  authModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setMode(button.dataset.authModeTarget);
    });
  });

  const initialMode = window.location.hash === "#register" || document.body.dataset.authMode === "register" ? "register" : "login";
  setMode(initialMode, { updateHash: false });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.classList.add("hidden");

    const submitButton = loginForm.querySelector("button[type='submit']");
    const payload = {
      email: loginForm.elements.email.value.trim(),
      password: loginForm.elements.password.value,
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, "Signing in");
      const response = await fetch(`${window.APP_CONFIG.API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Unable to login");
      }

      localStorage.setItem(window.APP_CONFIG.TOKEN_KEY, data.token.access_token);
      window.setStoredUser(data.user);
      window.appUi.showToast("success", "Welcome back", "You are now signed in.");
      window.location.href = window.getDashboardPath();
    } catch (error) {
      showError(loginError, error.message);
      window.appUi.showToast("error", "Login failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    registerError.classList.add("hidden");

    const submitButton = registerForm.querySelector("button[type='submit']");
    const password = registerForm.elements.password.value;
    const confirmPassword = registerForm.elements.confirmPassword.value;

    if (password !== confirmPassword) {
      showError(registerError, "Passwords do not match.");
      window.appUi.showToast("warning", "Validation", "Passwords do not match.");
      return;
    }

    const payload = {
      full_name: registerForm.elements.fullName.value.trim(),
      email: registerForm.elements.email.value.trim(),
      password,
      role: registerForm.elements.role.value || "user",
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, "Creating");
      const response = await fetch(`${window.APP_CONFIG.API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Unable to create account");
      }

      localStorage.setItem(window.APP_CONFIG.TOKEN_KEY, data.token.access_token);
      window.setStoredUser(data.user);
      window.appUi.showToast("success", "Account created", "Your workspace access is ready.");
      window.location.href = window.getDashboardPath();
    } catch (error) {
      showError(registerError, error.message);
      window.appUi.showToast("error", "Registration failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });
}
