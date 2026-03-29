window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const summaryRoot = document.getElementById("userSummaryCards");
  const searchInput = document.getElementById("userSearch");
  const sortSelect = document.getElementById("userSort");
  const roleFilter = document.getElementById("userRoleFilter");
  const tableBody = document.getElementById("userTableBody");
  const summaryText = document.getElementById("userTableSummary");
  const paginationRoot = document.getElementById("userPagination");
  const openModalButton = document.getElementById("openUserModalButton");
  const modalId = "userModal";
  const form = document.getElementById("userForm");
  const submitButton = document.getElementById("userSubmitButton");
  const formError = document.getElementById("userFormError");
  const modalTitle = document.getElementById("userModalTitle");
  const roleSelect = document.getElementById("userRole");
  const warehouseOptions = document.getElementById("userWarehouseOptions");
  const activeToggle = document.getElementById("userIsActive");
  const canCreate = window.appUi.can("users:create") || window.appUi.isManagerOrAdmin();
  const canUpdate = window.appUi.can("users:update") || window.appUi.isManagerOrAdmin();
  const canDelete = window.appUi.can("users:delete") || window.appUi.isManagerOrAdmin();
  const role = String(window.appUi.getCurrentUser()?.role || "user").toLowerCase();

  if (!summaryRoot || !searchInput || !sortSelect || !roleFilter || !tableBody || !summaryText || !paginationRoot || !openModalButton || !form || !submitButton || !formError || !modalTitle || !roleSelect || !warehouseOptions || !activeToggle) {
    console.error("Users page failed to initialize because expected nodes are missing.");
    return;
  }

  const state = {
    items: [],
    roles: [],
    warehouses: [],
    search: "",
    sort: "name",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    editingId: null,
    filters: {
      role: "all",
    },
  };

  window.appUi.bindModal(modalId);
  openModalButton.classList.toggle("hidden", !canCreate);

  function selectedWarehouseIds() {
    return Array.from(warehouseOptions.querySelectorAll("input[type='checkbox']:checked")).map((input) => Number(input.value));
  }

  function renderWarehouseOptions(selectedIds = []) {
    warehouseOptions.innerHTML = state.warehouses
      .map(
        (warehouse) => `
          <label class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <div>
              <p class="text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(warehouse.name)}</p>
              <p class="text-xs text-slate-400">${window.appUi.escapeHtml(warehouse.city)} • ${window.appUi.escapeHtml(warehouse.code)}</p>
            </div>
            <input type="checkbox" value="${warehouse.id}" class="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" ${selectedIds.includes(warehouse.id) ? "checked" : ""} />
          </label>
        `
      )
      .join("");
  }

  function populateRoles() {
    const allowedRoles =
      role === "admin"
        ? state.roles
        : state.roles.filter((r) => r.name !== "admin" && r.name !== "manager");
    roleSelect.innerHTML = allowedRoles
      .map((role) => `<option value="${role.name}">${window.appUi.escapeHtml(role.label)}</option>`)
      .join("");
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    state.editingId = null;
    modalTitle.textContent = "Add user";
    activeToggle.checked = true;
    if (state.roles[0]) {
      roleSelect.value = state.roles[0].name;
    }
    renderWarehouseOptions(state.warehouses.map((warehouse) => warehouse.id));
  }

  function renderSummaryCards(items) {
    const cards = [
      { label: "Total Users", value: items.length, icon: "bi-people-fill", tone: "brand" },
      { label: "Admins", value: items.filter((item) => item.role === "admin").length, icon: "bi-shield-fill-check", tone: "clay" },
      { label: "Managers", value: items.filter((item) => item.role === "manager").length, icon: "bi-person-workspace", tone: "brand" },
      { label: "Active Accounts", value: items.filter((item) => item.is_active).length, icon: "bi-person-check-fill", tone: "clay" },
    ];

    summaryRoot.innerHTML = cards
      .map(
        (card) => `
          <article class="module-card">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">${card.label}</p>
                <h3 class="mt-4 font-display text-4xl font-semibold">${window.appUi.formatNumber(card.value)}</h3>
              </div>
              <span class="inline-flex h-12 w-12 items-center justify-center rounded-2xl ${card.tone === "brand" ? "bg-brand-100 text-brand-700" : "bg-clay-100 text-clay-700"}">
                <i class="bi ${card.icon}"></i>
              </span>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderTable() {
    const result = window.appUi.applyTableState(state.items, state, {
      searchFields: ["full_name", "email", (item) => item.assigned_warehouses.join(", ")],
      sorters: {
        name: (a, b) => a.full_name.localeCompare(b.full_name),
        email: (a, b) => a.email.localeCompare(b.email),
        role: (a, b) => a.role.localeCompare(b.role),
      },
      filters: {
        role: (item, value) => item.role === value,
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} users found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td>
                <div class="flex items-center gap-3">
                  <img src="${window.appUi.getAvatarUrl(item)}" alt="${window.appUi.escapeHtml(item.full_name)}" class="h-11 w-11 rounded-2xl object-cover" />
                  <div>
                    <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.full_name)}</p>
                    <p class="mt-1 text-xs text-slate-400">${window.appUi.formatNumber(item.permissions.length)} permissions</p>
                  </div>
                </div>
              </td>
              <td>${window.appUi.escapeHtml(item.email)}</td>
              <td>${window.appUi.roleBadge(item.role)}</td>
              <td>${window.appUi.statusBadge(item.is_active ? "active" : "inactive")}</td>
              <td>${window.appUi.escapeHtml(item.assigned_warehouses.join(", ") || "All warehouses")}</td>
              <td>
                <div class="table-actions">
                  <button class="action-btn" data-action="view" data-id="${item.id}">
                    <i class="bi bi-eye"></i> View
                  </button>
                  ${
                    canUpdate
                      ? `
                        <button class="action-btn" data-action="edit" data-id="${item.id}">
                          <i class="bi bi-pencil-square"></i> Edit
                        </button>
                      `
                      : ""
                  }
                  ${
                    canDelete
                      ? `
                        <button class="action-btn action-btn-danger" data-action="delete" data-id="${item.id}">
                          <i class="bi bi-trash3"></i> Delete
                        </button>
                      `
                      : ""
                  }
                </div>
              </td>
            </tr>
          `
        )
        .join("") ||
      `<tr><td colspan="6" class="px-4 py-8 text-sm text-slate-500">No users match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 6, 5);
    const [users, roles, warehouses] = await Promise.all([apiFetch("/users"), apiFetch("/roles"), apiFetch("/warehouses")]);
    state.items = users;
    state.roles = roles;
    state.warehouses = warehouses;
    populateRoles();
    renderSummaryCards(users);
    renderTable();
  }

  openModalButton.addEventListener("click", () => {
    resetForm();
    window.appUi.openModal(modalId);
  });

  searchInput.addEventListener("input", () => {
    state.search = searchInput.value;
    state.page = 1;
    renderTable();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    state.page = 1;
    renderTable();
  });

  roleFilter.addEventListener("change", () => {
    state.filters.role = roleFilter.value;
    state.page = 1;
    renderTable();
  });

  tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const item = state.items.find((user) => user.id === Number(button.dataset.id));
    if (!item) {
      return;
    }
    const action = button.dataset.action;
    if (action === "view") {
      window.appUi.showDetails({
        eyebrow: "User",
        title: item.full_name,
        fields: [
          { label: "Email", value: item.email },
          { label: "Role", html: window.appUi.roleBadge(item.role) },
          { label: "Status", html: window.appUi.statusBadge(item.is_active ? "active" : "inactive") },
          { label: "Warehouses", value: item.assigned_warehouses.join(", ") || "All warehouses" },
          { label: "Permissions", value: item.permissions.join(", ") },
        ],
      });
      return;
    }
    if (action === "edit") {
      resetForm();
      state.editingId = item.id;
      modalTitle.textContent = "Edit user";
      form.fullName.value = item.full_name;
      form.email.value = item.email;
      form.password.value = "";
      roleSelect.value = item.role;
      activeToggle.checked = Boolean(item.is_active);
      renderWarehouseOptions(item.assigned_warehouse_ids);
      window.appUi.openModal(modalId);
      return;
    }
    if (action === "delete") {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete user?",
        description: `This will permanently remove ${item.full_name}.`,
        confirmText: "Delete user",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/users/${item.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "User deleted", `${item.full_name} was removed.`);
        await loadData();
      } catch (error) {
        window.appUi.showToast("error", "Delete failed", error.message);
      }
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.classList.add("hidden");

    const payload = {
      full_name: form.fullName.value.trim(),
      email: form.email.value.trim(),
      role: roleSelect.value,
      assigned_warehouse_ids: selectedWarehouseIds(),
      is_active: activeToggle.checked,
    };
    if (form.password.value.trim()) {
      payload.password = form.password.value.trim();
    }

    if (!state.editingId && !payload.password) {
      formError.textContent = "Password is required for new users.";
      formError.classList.remove("hidden");
      return;
    }

    try {
      window.appUi.setButtonLoading(submitButton, true, state.editingId ? "Updating" : "Saving");
      if (state.editingId) {
        await apiFetch(`/users/${state.editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "User updated", `${payload.full_name} is up to date.`);
      } else {
        await apiFetch("/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "User created", `${payload.full_name} has been added.`);
      }
      window.appUi.closeModal(modalId);
      await loadData();
    } catch (error) {
      formError.textContent = error.message;
      formError.classList.remove("hidden");
      window.appUi.showToast("error", "Save failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });

  try {
    await loadData();
  } catch (error) {
    tableBody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-sm text-rose-600">${window.appUi.escapeHtml(error.message)}</td></tr>`;
    window.appUi.showToast("error", "User load failed", error.message);
  }
});
