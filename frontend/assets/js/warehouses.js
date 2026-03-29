window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const canManage = window.appUi.can("warehouses:manage") || window.appUi.isManagerOrAdmin();
  const summaryRoot = document.getElementById("warehouseSummaryCards");
  const searchInput = document.getElementById("warehouseSearch");
  const sortSelect = document.getElementById("warehouseSort");
  const tableBody = document.getElementById("warehouseTableBody");
  const paginationRoot = document.getElementById("warehousePagination");
  const summaryText = document.getElementById("warehouseTableSummary");
  const openModalButton = document.getElementById("openWarehouseModalButton");
  const modalId = "warehouseModal";
  const form = document.getElementById("warehouseForm");
  const submitButton = document.getElementById("warehouseSubmitButton");
  const formError = document.getElementById("warehouseFormError");
  const modalTitle = document.getElementById("warehouseModalTitle");

  if (!summaryRoot || !searchInput || !sortSelect || !tableBody || !paginationRoot || !summaryText || !openModalButton || !form || !submitButton || !formError || !modalTitle) {
    console.error("Warehouses page failed to initialize because expected nodes are missing.");
    return;
  }

  const state = {
    items: [],
    search: "",
    sort: "name",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    editingId: null,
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
    modalTitle.textContent = "Add warehouse";
    submitButton.dataset.defaultLabel = "";
  }

  function openCreateModal() {
    resetForm();
    window.appUi.openModal(modalId);
  }

  function openEditModal(item) {
    resetForm();
    state.editingId = item.id;
    modalTitle.textContent = "Edit warehouse";
    form.name.value = item.name;
    form.code.value = item.code;
    form.city.value = item.city;
    window.appUi.openModal(modalId);
  }

  function renderSummaryCards(items) {
    const totalLocations = items.reduce((sum, item) => sum + item.total_locations, 0);
    const cities = new Set(items.map((item) => item.city)).size;
    const cards = [
      { label: "Total Warehouses", value: items.length, icon: "bi-buildings-fill", tone: "brand" },
      { label: "Cities Covered", value: cities, icon: "bi-pin-map-fill", tone: "clay" },
      { label: "Storage Locations", value: totalLocations, icon: "bi-geo-alt-fill", tone: "brand" },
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
      searchFields: ["name", "code", "city"],
      sorters: {
        name: (a, b) => a.name.localeCompare(b.name),
        city: (a, b) => a.city.localeCompare(b.city),
        locations: (a, b) => b.total_locations - a.total_locations,
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} warehouses found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.name)}</p>
              </td>
              <td>${window.appUi.escapeHtml(item.code)}</td>
              <td>${window.appUi.escapeHtml(item.city)}</td>
              <td>${window.appUi.formatNumber(item.total_locations)}</td>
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
      `<tr><td colspan="5" class="px-4 py-8 text-sm text-slate-500">No warehouses match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  async function loadWarehouses() {
    window.appUi.renderSkeletonRows(tableBody, 5, 5);
    const items = await apiFetch("/warehouses");
    state.items = items;
    renderSummaryCards(items);
    renderTable();
  }

  openModalButton.addEventListener("click", openCreateModal);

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

  tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const item = state.items.find((warehouse) => warehouse.id === Number(button.dataset.id));
    if (!item) {
      return;
    }
    const action = button.dataset.action;
    if (action === "view") {
      window.appUi.showDetails({
        eyebrow: "Warehouse",
        title: item.name,
        fields: [
          { label: "Code", value: item.code },
          { label: "City", value: item.city },
          { label: "Locations", value: item.total_locations },
        ],
      });
      return;
    }
    if (action === "edit") {
      openEditModal(item);
      return;
    }
    if (action === "delete") {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete warehouse?",
        description: `This will permanently remove ${item.name} and its related locations.`,
        confirmText: "Delete warehouse",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/warehouses/${item.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "Warehouse deleted", `${item.name} was removed.`);
        await loadWarehouses();
      } catch (error) {
        window.appUi.showToast("error", "Delete failed", error.message);
      }
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.classList.add("hidden");

    const payload = {
      name: form.name.value.trim(),
      code: form.code.value.trim(),
      city: form.city.value.trim(),
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, state.editingId ? "Updating" : "Saving");
      if (state.editingId) {
        await apiFetch(`/warehouses/${state.editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Warehouse updated", `${payload.name} is up to date.`);
      } else {
        await apiFetch("/warehouses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Warehouse created", `${payload.name} has been added.`);
      }
      window.appUi.closeModal(modalId);
      await loadWarehouses();
    } catch (error) {
      formError.textContent = error.message;
      formError.classList.remove("hidden");
      window.appUi.showToast("error", "Save failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });

  try {
    await loadWarehouses();
  } catch (error) {
    tableBody.innerHTML = `<tr><td colspan="5" class="px-4 py-8 text-sm text-rose-600">${window.appUi.escapeHtml(error.message)}</td></tr>`;
    window.appUi.showToast("error", "Warehouse load failed", error.message);
  }
});
