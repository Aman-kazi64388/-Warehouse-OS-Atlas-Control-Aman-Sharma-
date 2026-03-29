window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const canManage = window.appUi.can("suppliers:manage") || window.appUi.isManagerOrAdmin();
  const summaryRoot = document.getElementById("supplierSummaryCards");
  const searchInput = document.getElementById("supplierSearch");
  const sortSelect = document.getElementById("supplierSort");
  const statusFilter = document.getElementById("supplierStatusFilter");
  const tableBody = document.getElementById("supplierTableBody");
  const summaryText = document.getElementById("supplierTableSummary");
  const paginationRoot = document.getElementById("supplierPagination");
  const openModalButton = document.getElementById("openSupplierModalButton");
  const modalId = "supplierModal";
  const form = document.getElementById("supplierForm");
  const submitButton = document.getElementById("supplierSubmitButton");
  const formError = document.getElementById("supplierFormError");
  const modalTitle = document.getElementById("supplierModalTitle");

  if (!summaryRoot || !searchInput || !sortSelect || !statusFilter || !tableBody || !summaryText || !paginationRoot || !openModalButton || !form || !submitButton || !formError || !modalTitle) {
    console.error("Suppliers page failed to initialize because expected nodes are missing.");
    return;
  }

  const state = {
    items: [],
    search: "",
    sort: "name",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    editingId: null,
    filters: {
      status: "all",
    },
  };

  window.appUi.bindModal(modalId);
  if (canManage) {
    window.appUi.revealButton(openModalButton);
  } else {
    openModalButton.classList.add("hidden");
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    state.editingId = null;
    modalTitle.textContent = "Add supplier";
    document.getElementById("supplierStatus").value = "Active";
  }

  function renderSummaryCards(items) {
    const active = items.filter((item) => item.status.toLowerCase() === "active").length;
    const countries = new Set(items.map((item) => item.country)).size;
    const cards = [
      { label: "Total Suppliers", value: items.length, icon: "bi-truck-flatbed", tone: "brand" },
      { label: "Active Suppliers", value: active, icon: "bi-check-circle-fill", tone: "clay" },
      { label: "Countries", value: countries, icon: "bi-globe-central-south-asia", tone: "brand" },
      { label: "Cities", value: new Set(items.map((item) => item.city)).size, icon: "bi-geo-fill", tone: "clay" },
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
      searchFields: ["name", "contact_person", "city", "country", "email"],
      sorters: {
        name: (a, b) => a.name.localeCompare(b.name),
        city: (a, b) => a.city.localeCompare(b.city),
        created: (a, b) => new Date(b.created_date) - new Date(a.created_date),
      },
      filters: {
        status: (item, value) => item.status.toLowerCase() === value.toLowerCase(),
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} suppliers found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.name)}</p>
                <p class="mt-1 text-xs text-slate-400">Added ${window.appUi.formatDate(item.created_date)}</p>
              </td>
              <td>${window.appUi.escapeHtml(item.contact_person)}</td>
              <td>${window.appUi.escapeHtml(item.email)}</td>
              <td>${window.appUi.escapeHtml(item.phone)}</td>
              <td>${window.appUi.escapeHtml(item.city)}, ${window.appUi.escapeHtml(item.country)}</td>
              <td>${window.appUi.statusBadge(item.status)}</td>
              <td>
                <div class="table-actions">
                  <button class="action-btn" data-action="view" data-id="${item.id}">
                    <i class="bi bi-eye"></i> View
                  </button>
                  ${
                    canManage
                      ? `
                        <button class="action-btn" data-action="edit" data-id="${item.id}">
                          <i class="bi bi-pencil-square"></i> Edit
                        </button>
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
      `<tr><td colspan="7" class="px-4 py-8 text-sm text-slate-500">No suppliers match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 7, 5);
    const suppliers = await apiFetch("/suppliers");
    state.items = suppliers;
    renderSummaryCards(suppliers);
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

  statusFilter.addEventListener("change", () => {
    state.filters.status = statusFilter.value;
    state.page = 1;
    renderTable();
  });

  tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const item = state.items.find((supplier) => supplier.id === Number(button.dataset.id));
    if (!item) {
      return;
    }

    const action = button.dataset.action;
    if (action === "view") {
      window.appUi.showDetails({
        eyebrow: "Supplier",
        title: item.name,
        fields: [
          { label: "Contact", value: item.contact_person },
          { label: "Email", value: item.email },
          { label: "Phone", value: item.phone },
          { label: "City", value: item.city },
          { label: "Country", value: item.country },
          { label: "Status", html: window.appUi.statusBadge(item.status) },
          { label: "Created", value: window.appUi.formatDate(item.created_date) },
        ],
      });
      return;
    }
    if (action === "edit") {
      resetForm();
      state.editingId = item.id;
      modalTitle.textContent = "Edit supplier";
      document.getElementById("supplierName").value = item.name;
      document.getElementById("supplierContact").value = item.contact_person;
      document.getElementById("supplierEmail").value = item.email;
      document.getElementById("supplierPhone").value = item.phone;
      document.getElementById("supplierCity").value = item.city;
      document.getElementById("supplierCountry").value = item.country;
      document.getElementById("supplierStatus").value = item.status;
      window.appUi.openModal(modalId);
      return;
    }
    if (action === "delete") {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete supplier?",
        description: `This will remove ${item.name} from the supplier directory.`,
        confirmText: "Delete supplier",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/suppliers/${item.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "Supplier deleted", `${item.name} was removed.`);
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
      name: document.getElementById("supplierName").value.trim(),
      contact_person: document.getElementById("supplierContact").value.trim(),
      email: document.getElementById("supplierEmail").value.trim(),
      phone: document.getElementById("supplierPhone").value.trim(),
      city: document.getElementById("supplierCity").value.trim(),
      country: document.getElementById("supplierCountry").value.trim(),
      status: document.getElementById("supplierStatus").value,
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, state.editingId ? "Updating" : "Saving");
      if (state.editingId) {
        await apiFetch(`/suppliers/${state.editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Supplier updated", `${payload.name} is up to date.`);
      } else {
        await apiFetch("/suppliers", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Supplier created", `${payload.name} has been added.`);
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
    tableBody.innerHTML = `<tr><td colspan="7" class="px-4 py-8 text-sm text-rose-600">${window.appUi.escapeHtml(error.message)}</td></tr>`;
    window.appUi.showToast("error", "Supplier load failed", error.message);
  }
});
