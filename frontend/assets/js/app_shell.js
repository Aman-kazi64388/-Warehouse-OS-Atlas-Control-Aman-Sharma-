window.appReady = window.authReady.then((user) => {
  const appRoot = document.getElementById("app");
  const template = document.getElementById("page-template");
  if (!appRoot || !template) {
    return user;
  }

  const bodyData = document.body.dataset;
  const currentPage = bodyData.page;
  const requiredPermission = bodyData.requiredPermission;
  const allowed = !requiredPermission || window.appUi.can(requiredPermission);
  const navItems = window.APP_CONFIG.NAV_ITEMS.filter((item) => window.appUi.can(item.permission));

  appRoot.innerHTML = `
    <div class="relative min-h-screen bg-slate-100 text-slate-900">
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div class="absolute -left-20 top-16 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl"></div>
        <div class="absolute right-0 top-0 h-80 w-80 rounded-full bg-clay-200/50 blur-3xl"></div>
        <div class="absolute inset-0 bg-soft-grid bg-[size:32px_32px] opacity-[0.05]"></div>
      </div>

      <div id="mobileSidebarBackdrop" class="fixed inset-0 z-40 hidden bg-slate-950/50 backdrop-blur-sm lg:hidden"></div>

      <aside id="sidebar" class="fixed inset-y-0 left-0 z-50 w-[290px] -translate-x-full overflow-y-auto max-h-screen border-r border-white/60 bg-white/90 px-5 py-6 shadow-2xl backdrop-blur-xl transition duration-300 lg:translate-x-0">
        <div class="flex items-center gap-3 px-2">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-clay-500 text-xl text-white shadow-glow">
            <i class="bi bi-boxes"></i>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.3em] text-brand-500">Warehouse OS</p>
            <h1 class="font-display text-xl font-semibold text-slate-900">Atlas Control</h1>
          </div>
        </div>

        <div class="mt-8 rounded-[24px] border border-slate-200/80 bg-slate-50/80 p-4">
          <p class="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Signed In</p>
          <div class="mt-4 flex items-center gap-3">
            <img src="${window.appUi.getAvatarUrl(user)}" alt="${window.appUi.escapeHtml(user.full_name)}" class="h-12 w-12 rounded-2xl object-cover ring-2 ring-white" />
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(user.full_name)}</p>
              <p class="truncate text-xs text-slate-500">${window.appUi.escapeHtml(user.email)}</p>
            </div>
          </div>
          <div class="mt-4">${window.appUi.roleBadge(user.role)}</div>
        </div>

        <nav class="mt-8 grid gap-2">
          ${navItems
            .map(
              (item) => `
                <a href="${item.href}" class="nav-pill ${item.key === currentPage ? "nav-pill-active" : ""}">
                  <i class="bi ${item.icon} text-lg"></i>
                  <span>${item.label}</span>
                </a>
              `
            )
            .join("")}
        </nav>

      </aside>

      <div class="relative min-h-screen lg:pl-[290px]">
        <header class="sticky top-0 z-30 border-b border-white/60 bg-white/80 backdrop-blur-xl transition">
          <div class="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div class="flex items-center gap-3">
              <button id="sidebarToggle" class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand-300 hover:text-brand-600 lg:hidden">
                <i class="bi bi-list text-2xl"></i>
              </button>
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.28em] text-brand-500">${window.appUi.escapeHtml(bodyData.section || "Operations")}</p>
                <h2 class="mt-1 font-display text-2xl font-semibold text-slate-900">${window.appUi.escapeHtml(bodyData.title || "Overview")}</h2>
                <p class="mt-1 text-sm text-slate-500">${window.appUi.escapeHtml(bodyData.description || "Warehouse command center")}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <div class="hidden items-center gap-2 rounded-full border border-brand-100 bg-white/90 px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm md:inline-flex">
                <span class="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.16)]"></span>
                Workspace synced
              </div>

              <div class="relative">
                <button id="profileMenuButton" class="inline-flex items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm transition hover:border-brand-300">
                  <img src="${window.appUi.getAvatarUrl(user)}" alt="${window.appUi.escapeHtml(user.full_name)}" class="h-10 w-10 rounded-full object-cover" />
                  <div class="hidden text-left sm:block">
                    <p class="text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(user.full_name)}</p>
                    <p class="text-xs text-slate-500">${window.appUi.escapeHtml(window.APP_CONFIG.ROLE_LABELS[user.role] || user.role)}</p>
                  </div>
                  <i class="bi bi-chevron-down text-xs text-slate-400"></i>
                </button>

                <div id="profileDropdown" class="absolute right-0 z-40 mt-3 hidden w-72 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-panel">
                  <div class="border-b border-slate-200 px-5 py-4">
                    <p class="text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(user.full_name)}</p>
                    <p class="mt-1 text-xs text-slate-500">${window.appUi.escapeHtml(user.email)}</p>
                    <div class="mt-3">${window.appUi.roleBadge(user.role)}</div>
                  </div>
                  <button data-profile-action="profile" class="profile-menu-item">
                    <i class="bi bi-person-badge"></i>
                    <span>View Profile</span>
                  </button>
                  <button data-profile-action="settings" class="profile-menu-item">
                    <i class="bi bi-sliders"></i>
                    <span>Settings</span>
                  </button>
                  <button data-profile-action="logout" class="profile-menu-item text-rose-600">
                    <i class="bi bi-box-arrow-right"></i>
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main class="relative mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          ${
            allowed
              ? template.innerHTML
              : `
                <section class="rounded-[32px] border border-slate-200 bg-white/90 p-10 text-center shadow-panel">
                  <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-100 text-rose-600">
                    <i class="bi bi-shield-lock-fill text-2xl"></i>
                  </div>
                  <h3 class="mt-6 font-display text-3xl font-semibold text-slate-900">Access restricted</h3>
                  <p class="mx-auto mt-3 max-w-xl text-sm text-slate-500">Your current role does not include permission for this page. Use the navigation items available to you or ask an administrator for access.</p>
                  <a href="./dashboard.html" class="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700">
                    <i class="bi bi-arrow-left-circle"></i>
                    Return to dashboard
                  </a>
                </section>
              `
          }
        </main>
      </div>

      <div id="dialogRoot"></div>
      <div id="globalLoader" class="fixed inset-0 z-[90] hidden items-center justify-center bg-slate-950/35 backdrop-blur-sm">
        <div class="flex items-center gap-3 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-2xl">
          <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white"></span>
          Syncing workspace
        </div>
      </div>
    </div>
  `;

  window.pageAllowed = allowed;

  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarBackdrop = document.getElementById("mobileSidebarBackdrop");
  const profileButton = document.getElementById("profileMenuButton");
  const profileDropdown = document.getElementById("profileDropdown");

  if (!sidebar || !sidebarToggle || !sidebarBackdrop || !profileButton || !profileDropdown) {
    console.error("App shell failed to initialize because one or more shell elements are missing.");
    return user;
  }

  function closeSidebar() {
    sidebar.classList.add("-translate-x-full");
    sidebarBackdrop.classList.add("hidden");
  }

  function openSidebar() {
    sidebar.classList.remove("-translate-x-full");
    sidebarBackdrop.classList.remove("hidden");
  }

  function closeDropdown() {
    profileDropdown.classList.add("hidden");
  }

  sidebarToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("-translate-x-full")) {
      openSidebar();
      return;
    }
    closeSidebar();
  });

  sidebarBackdrop.addEventListener("click", closeSidebar);

  profileButton.addEventListener("click", () => {
    profileDropdown.classList.toggle("hidden");
  });

  Array.from(document.querySelectorAll("[data-profile-action]")).forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.profileAction;
      closeDropdown();
      if (action === "logout") {
        logout();
        return;
      }
      if (action === "profile") {
        window.appUi.showDetails({
          eyebrow: "Profile",
          title: user.full_name,
          fields: [
            { label: "Email", value: user.email },
            { label: "Role", html: window.appUi.roleBadge(user.role) },
            { label: "Assigned Warehouses", value: (user.assigned_warehouses || []).join(", ") || "All available" },
            { label: "Permissions", value: (user.permissions || []).join(", ") },
          ],
        });
        return;
      }
      window.appUi.showDetails({
        eyebrow: "Settings",
        title: "Workspace Preferences",
        fields: [
          { label: "API Base URL", value: window.APP_CONFIG.API_BASE_URL },
          { label: "Role Scope", value: window.APP_CONFIG.ROLE_LABELS[user.role] || user.role },
          { label: "Navigation Access", value: navItems.map((item) => item.label).join(", ") },
          { label: "Visual Theme", value: "Atlas light workspace" },
        ],
      });
    });
  });

  document.addEventListener("click", (event) => {
    if (!profileButton.contains(event.target) && !profileDropdown.contains(event.target)) {
      closeDropdown();
    }
  });

  return user;
});
