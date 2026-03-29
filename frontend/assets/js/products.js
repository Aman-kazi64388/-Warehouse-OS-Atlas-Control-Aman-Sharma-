window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const canManage = window.appUi.can("inventory:manage") || window.appUi.isManagerOrAdmin();
  const summaryRoot = document.getElementById("productSummaryCards");
  const searchInput = document.getElementById("productSearch");
  const sortSelect = document.getElementById("productSort");
  const categoryFilter = document.getElementById("productCategoryFilter");
  const tableBody = document.getElementById("productTableBody");
  const summaryText = document.getElementById("productTableSummary");
  const paginationRoot = document.getElementById("productPagination");
  const openModalButton = document.getElementById("openProductModalButton");
  const modalId = "productModal";
  const form = document.getElementById("productForm");
  const submitButton = document.getElementById("productSubmitButton");
  const formError = document.getElementById("productFormError");
  const modalTitle = document.getElementById("productModalTitle");
  const locationSelect = document.getElementById("productLocation");

  if (!summaryRoot || !searchInput || !sortSelect || !categoryFilter || !tableBody || !summaryText || !paginationRoot || !openModalButton || !form || !submitButton || !formError || !modalTitle || !locationSelect) {
    console.error("Products page failed to initialize because expected nodes are missing.");
    return;
  }

  const state = {
    items: [],
    locations: [],
    search: "",
    sort: "name",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    editingId: null,
    filters: {
      category: "all",
    },
  };

  window.appUi.bindModal(modalId);
  if (canManage) {
    window.appUi.revealButton(openModalButton);
  } else {
    openModalButton.classList.add("hidden");
  }

  function populateLocations() {
    locationSelect.innerHTML = state.locations
      .map(
        (location) => `
          <option value="${location.id}">
            ${window.appUi.escapeHtml(location.name)} (${window.appUi.escapeHtml(location.warehouse_name)})
          </option>
        `
      )
      .join("");
  }

  function populateCategories() {
    const categories = [...new Set(state.items.map((item) => item.category))].sort();
    categoryFilter.innerHTML = `<option value="all">All categories</option>${categories
      .map((category) => `<option value="${window.appUi.escapeHtml(category)}">${window.appUi.escapeHtml(category)}</option>`)
      .join("")}`;
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    state.editingId = null;
    modalTitle.textContent = "Add product";
    if (state.locations[0]) {
      locationSelect.value = String(state.locations[0].id);
    }
  }

  function renderSummaryCards(items) {
    const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
    const lowStock = items.filter((item) => item.quantity <= item.reorder_level).length;
    const cards = [
      { label: "Total SKUs", value: items.length, icon: "bi-box-seam-fill", tone: "brand" },
      { label: "Units On Hand", value: totalUnits, icon: "bi-stack", tone: "clay" },
      { label: "Low Stock", value: lowStock, icon: "bi-exclamation-circle-fill", tone: "brand" },
      { label: "Categories", value: new Set(items.map((item) => item.category)).size, icon: "bi-tags-fill", tone: "clay" },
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

  function stockStatus(item) {
    return item.quantity <= item.reorder_level
      ? `<span class="inline-flex items-center rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">Low stock</span>`
      : `<span class="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Healthy</span>`;
  }

  function renderTable() {
    const result = window.appUi.applyTableState(state.items, state, {
      searchFields: ["sku", "product_name", "category", "warehouse_name", "location_name"],
      sorters: {
        name: (a, b) => a.product_name.localeCompare(b.product_name),
        quantity: (a, b) => b.quantity - a.quantity,
        reorder: (a, b) => b.reorder_level - a.reorder_level,
      },
      filters: {
        category: (item, value) => item.category === value,
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} products found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.sku)}</td>
              <td>${window.appUi.escapeHtml(item.product_name)}</td>
              <td>${window.appUi.escapeHtml(item.category)}</td>
              <td>${window.appUi.formatNumber(item.quantity)}</td>
              <td>${window.appUi.formatNumber(item.reorder_level)}</td>
              <td>${window.appUi.escapeHtml(item.warehouse_name)}</td>
              <td>${window.appUi.escapeHtml(item.location_name)}</td>
              <td>${stockStatus(item)}</td>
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
      `<tr><td colspan="9" class="px-4 py-8 text-sm text-slate-500">No products match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 9, 5);
    const [items, locations] = await Promise.all([apiFetch("/inventory"), apiFetch("/locations")]);
    state.items = items;
    state.locations = locations;
    populateLocations();
    populateCategories();
    renderSummaryCards(items);
    renderTable();
  }

  openModalButton.addEventListener("click", () => {
    if (!state.locations.length) {
      window.appUi.showToast("warning", "Location required", "Create a location before adding products.");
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

  categoryFilter.addEventListener("change", () => {
    state.filters.category = categoryFilter.value;
    state.page = 1;
    renderTable();
  });

  tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const item = state.items.find((product) => product.id === Number(button.dataset.id));
    if (!item) {
      return;
    }

    const action = button.dataset.action;
    if (action === "view") {
      window.appUi.showDetails({
        eyebrow: "Product",
        title: item.product_name,
        fields: [
          { label: "SKU", value: item.sku },
          { label: "Category", value: item.category },
          { label: "Quantity", value: item.quantity },
          { label: "Reorder Level", value: item.reorder_level },
          { label: "Warehouse", value: item.warehouse_name },
          { label: "Location", value: item.location_name },
          { label: "Stock Status", html: stockStatus(item) },
        ],
      });
      return;
    }
    if (action === "edit") {
      resetForm();
      state.editingId = item.id;
      modalTitle.textContent = "Edit product";
      form.sku.value = item.sku;
      form.productName.value = item.product_name;
      form.category.value = item.category;
      form.quantity.value = item.quantity;
      form.reorder.value = item.reorder_level;
      locationSelect.value = String(item.location_id);
      window.appUi.openModal(modalId);
      return;
    }
    if (action === "delete") {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete product?",
        description: `This will remove ${item.product_name} from inventory.`,
        confirmText: "Delete product",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/inventory/${item.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "Product deleted", `${item.product_name} was removed.`);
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
      sku: form.sku.value.trim(),
      product_name: form.productName.value.trim(),
      category: form.category.value.trim(),
      quantity: Number(form.quantity.value),
      reorder_level: Number(form.reorder.value),
      location_id: Number(locationSelect.value),
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, state.editingId ? "Updating" : "Saving");
      if (state.editingId) {
        await apiFetch(`/inventory/${state.editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Product updated", `${payload.product_name} is up to date.`);
      } else {
        await apiFetch("/inventory", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        window.appUi.showToast("success", "Product created", `${payload.product_name} has been added.`);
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
    tableBody.innerHTML = `<tr><td colspan="9" class="px-4 py-8 text-sm text-rose-600">${window.appUi.escapeHtml(error.message)}</td></tr>`;
    window.appUi.showToast("error", "Inventory load failed", error.message);
  }
});
