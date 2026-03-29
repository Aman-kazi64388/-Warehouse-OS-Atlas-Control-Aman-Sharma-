window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const canManage = window.appUi.can("locations:manage") || window.appUi.isManagerOrAdmin();
  const summaryRoot = document.getElementById("locationSummaryCards");
  const searchInput = document.getElementById("locationSearch");
  const sortSelect = document.getElementById("locationSort");
  const statusFilter = document.getElementById("locationStatusFilter");
  const tableBody = document.getElementById("locationTableBody");
  const summaryText = document.getElementById("locationTableSummary");
  const paginationRoot = document.getElementById("locationPagination");
  const openModalButton = document.getElementById("openLocationModalButton");
  const modalId = "locationModal";
  const form = document.getElementById("locationForm");
  const submitButton = document.getElementById("locationSubmitButton");
  const formError = document.getElementById("locationFormError");
  const modalTitle = document.getElementById("locationModalTitle");
  const warehouseSelect = document.getElementById("locationWarehouse");

  if (!summaryRoot || !searchInput || !sortSelect || !statusFilter || !tableBody || !summaryText || !paginationRoot || !openModalButton || !form || !submitButton || !formError || !modalTitle || !warehouseSelect) {
    console.error("Locations page failed to initialize because expected nodes are missing.");
    return;
  }

  const state = {
    items: [],
    warehouses: [],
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

  function populateWarehouses() {
    warehouseSelect.innerHTML = state.warehouses
      .map((warehouse) => `<option value="${warehouse.id}">${window.appUi.escapeHtml(warehouse.name)} (${window.appUi.escapeHtml(warehouse.city)})</option>`)
      .join("");
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    state.editingId = null;
    modalTitle.textContent = "Add location";
    document.getElementById("locationStatus").value = "Active";
    if (state.warehouses[0]) {
      warehouseSelect.value = String(state.warehouses[0].id);
    }
  }

  function renderSummaryCards(items) {
    const activeLocations = items.filter((item) => item.status.toLowerCase() === "active").length;
    const countries = new Set(items.map((item) => item.country)).size;
    const cards = [
      { label: "Total Locations", value: items.length, icon: "bi-geo-alt-fill", tone: "brand" },
      { label: "Active Locations", value: activeLocations, icon: "bi-check-circle-fill", tone: "clay" },
      { label: "Countries", value: countries, icon: "bi-globe-central-south-asia", tone: "brand" },
      { label: "Warehouses Covered", value: new Set(items.map((item) => item.warehouse_name)).size, icon: "bi-buildings-fill", tone: "clay" },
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
      searchFields: ["name", "address", "city", "country", "warehouse_name"],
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
    summaryText.textContent = `${result.total} locations found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.name)}</p>
                <p class="mt-1 text-xs text-slate-400">#${item.id}</p>
              </td>
              <td>${window.appUi.escapeHtml(item.address)}</td>
              <td>${window.appUi.escapeHtml(item.city)}</td>
              <td>${window.appUi.escapeHtml(item.country)}</td>
              <td>${window.appUi.escapeHtml(item.warehouse_name)}</td>
              <td>${window.appUi.statusBadge(item.status)}</td>
              <td>${window.appUi.formatDate(item.created_date)}</td>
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
      `<tr><td colspan="8" class="px-4 py-8 text-sm text-slate-500">No locations match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 8, 5);
    const [locations, warehouses] = await Promise.all([apiFetch("/locations"), apiFetch("/warehouses")]);
    state.items = locations;
    state.warehouses = warehouses;
    populateWarehouses();
    renderSummaryCards(locations);
    renderTable();
  }

  openModalButton.addEventListener("click", () => {
    if (!state.warehouses.length) {
      window.appUi.showToast("warning", "Warehouse required", "Create a warehouse before adding locations.");
      return;
    }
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
    const item = state.items.find((location) => location.id === Number(button.dataset.id));
    if (!item) {
      return;
    }
    const action = button.dataset.action;
    if (action === "view") {
      window.appUi.showDetails({
        eyebrow: "Location",
        title: item.name,
        fields: [
          { label: "Warehouse", value: item.warehouse_name },
          { label: "Address", value: item.address },
          { label: "City", value: item.city },
          { label: "State", value: item.state },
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
      modalTitle.textContent = "Edit location";
      form.name.value = item.name;
      form.address.value = item.address;
      form.city.value = item.city;
      form.state.value = item.state;
      form.country.value = item.country;
      form.status.value = item.status;
      warehouseSelect.value = String(item.warehouse_id);
      window.appUi.openModal(modalId);
      return;
    }
    if (action === "delete") {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete location?",
        description: `This will remove ${item.name} from the storage map.`,
        confirmText: "Delete location",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/locations/${item.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "Location deleted", `${item.name} was removed.`);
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
      warehouse_id: Number(warehouseSelect.value),
      name: form.name.value.trim(),
      address: form.address.value.trim(),
      city: form.city.value.trim(),
      state: form.state.value.trim(),
      country: form.country.value.trim(),
      status: form.status.value,
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, state.editingId ? "Updating" : "Saving");
      if (state.editingId) {
        await apiFetch(`/locations/${state.editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Location updated", `${payload.name} is up to date.`);
      } else {
        await apiFetch("/locations", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Location created", `${payload.name} has been added.`);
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
    tableBody.innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-sm text-rose-600">${window.appUi.escapeHtml(error.message)}</td></tr>`;
    window.appUi.showToast("error", "Location load failed", error.message);
  }
});
