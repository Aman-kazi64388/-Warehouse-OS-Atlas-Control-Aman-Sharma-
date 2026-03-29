window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const summaryRoot = document.getElementById("transferSummaryCards");
  const searchInput = document.getElementById("transferSearch");
  const statusFilter = document.getElementById("transferStatusFilter");
  const sortSelect = document.getElementById("transferSort");
  const tableBody = document.getElementById("transferTableBody");
  const summaryText = document.getElementById("transferTableSummary");
  const paginationRoot = document.getElementById("transferPagination");
  const openModalButton = document.getElementById("openTransferModalButton");
  const modalId = "transferModal";
  const form = document.getElementById("transferForm");
  const submitButton = document.getElementById("transferSubmitButton");
  const formError = document.getElementById("transferFormError");
  const sourceSelect = document.getElementById("transferSource");
  const destinationSelect = document.getElementById("transferDestination");
  const quantityInput = document.getElementById("transferQuantity");
  const noteInput = document.getElementById("transferNote");
  const preview = document.getElementById("transferPreview");

  if (
    !summaryRoot ||
    !searchInput ||
    !statusFilter ||
    !sortSelect ||
    !tableBody ||
    !summaryText ||
    !paginationRoot ||
    !openModalButton ||
    !form ||
    !submitButton ||
    !formError ||
    !sourceSelect ||
    !destinationSelect ||
    !quantityInput ||
    !noteInput ||
    !preview
  ) {
    console.error("Transfers page failed to initialize because expected nodes are missing.");
    return;
  }

  const canManage = window.appUi.can("transfers:manage");

  const state = {
    transfers: [],
    inventory: [],
    locations: [],
    search: "",
    sort: "recent",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    filters: {
      status: "all",
    },
  };

  window.appUi.bindModal(modalId);
  openModalButton.classList.toggle("hidden", !canManage);

  function statusPill(status) {
    const normalized = String(status || "completed").toLowerCase();
    const map = {
      completed: "status-pill status-pill-completed",
      cancelled: "status-pill status-pill-cancelled",
    };
    const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
    return `<span class="${map[normalized] || "status-pill status-pill-completed"}">${label}</span>`;
  }

  function populateSources() {
    sourceSelect.innerHTML = state.inventory
      .map(
        (item) =>
          `<option value="${item.id}">${window.appUi.escapeHtml(item.sku)} • ${window.appUi.escapeHtml(
            item.product_name
          )} (${window.appUi.escapeHtml(item.warehouse_name)} / ${window.appUi.escapeHtml(item.location_name)})</option>`
      )
      .join("");
  }

  function populateDestinations() {
    const sourceItem = state.inventory.find((item) => String(item.id) === sourceSelect.value);
    destinationSelect.innerHTML = state.locations
      .filter((location) => !sourceItem || location.id !== sourceItem.location_id)
      .map(
        (location) =>
          `<option value="${location.id}">${window.appUi.escapeHtml(location.name)} • ${window.appUi.escapeHtml(
            location.warehouse_name
          )}</option>`
      )
      .join("");
  }

  function updatePreview() {
    const sourceItem = state.inventory.find((item) => String(item.id) === sourceSelect.value);
    const destination = state.locations.find((location) => String(location.id) === destinationSelect.value);
    if (!sourceItem || !destination) {
      preview.textContent = "Select a source item and destination to preview the transfer.";
      return;
    }

    preview.innerHTML = `
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">From</p>
          <p class="mt-1 text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(sourceItem.location_name)} • ${window.appUi.escapeHtml(
      sourceItem.warehouse_name
    )}</p>
          <p class="mt-1 text-xs text-slate-500">Available: ${window.appUi.formatNumber(sourceItem.quantity)} units</p>
        </div>
        <div class="text-slate-400">→</div>
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">To</p>
          <p class="mt-1 text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(destination.name)} • ${window.appUi.escapeHtml(
      destination.warehouse_name
    )}</p>
          <p class="mt-1 text-xs text-slate-500">Destination ready for inbound stock</p>
        </div>
      </div>
    `;
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    if (state.inventory[0]) {
      sourceSelect.value = String(state.inventory[0].id);
    }
    populateDestinations();
    updatePreview();
  }

  function renderSummaryCards(transfers) {
    const totalUnits = transfers.reduce((sum, transfer) => sum + transfer.quantity, 0);
    const completed = transfers.filter((transfer) => transfer.status === "completed").length;
    const routes = new Set(transfers.map((transfer) => `${transfer.from_warehouse_name}->${transfer.to_warehouse_name}`)).size;
    const cards = [
      { label: "Transfers Logged", value: transfers.length, icon: "bi-arrow-left-right", tone: "brand" },
      { label: "Units Moved", value: totalUnits, icon: "bi-box-seam-fill", tone: "clay" },
      { label: "Completed Moves", value: completed, icon: "bi-check-circle-fill", tone: "brand" },
      { label: "Active Routes", value: routes, icon: "bi-diagram-3-fill", tone: "clay" },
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
    const result = window.appUi.applyTableState(state.transfers, state, {
      searchFields: [
        "transfer_number",
        "sku",
        "product_name",
        "from_warehouse_name",
        "to_warehouse_name",
        "from_location_name",
        "to_location_name",
      ],
      sorters: {
        recent: (a, b) => new Date(b.created_at) - new Date(a.created_at),
        quantity: (a, b) => b.quantity - a.quantity,
      },
      filters: {
        status: (item, value) => item.status === value,
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} transfers found`;

    tableBody.innerHTML =
      result.items
        .map(
          (item) => `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.transfer_number)}</td>
              <td>${window.appUi.escapeHtml(item.sku)}</td>
              <td>${window.appUi.escapeHtml(item.product_name)}</td>
              <td>${window.appUi.formatNumber(item.quantity)}</td>
              <td>${window.appUi.escapeHtml(item.from_location_name)} • ${window.appUi.escapeHtml(item.from_warehouse_name)}</td>
              <td>${window.appUi.escapeHtml(item.to_location_name)} • ${window.appUi.escapeHtml(item.to_warehouse_name)}</td>
              <td>${statusPill(item.status)}</td>
              <td>${window.appUi.formatDate(item.created_at)}</td>
              <td>
                <div class="table-actions">
                  <button class="action-btn" data-action="view" data-id="${item.id}">
                    <i class="bi bi-eye"></i> View
                  </button>
                  ${
                    canManage && item.status !== "cancelled"
                      ? `
                        <button class="action-btn action-btn-danger" data-action="cancel" data-id="${item.id}">
                          <i class="bi bi-x-circle"></i> Cancel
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
      `<tr><td colspan="9" class="px-4 py-8 text-sm text-slate-500">No transfers match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  function showDetails(item) {
    window.appUi.showDetails({
      eyebrow: "Transfer details",
      title: item.transfer_number,
      fields: [
        { label: "SKU", value: item.sku },
        { label: "Product", value: item.product_name },
        { label: "Quantity", value: window.appUi.formatNumber(item.quantity) },
        { label: "Status", html: statusPill(item.status) },
        { label: "From", value: `${item.from_location_name} • ${item.from_warehouse_name}` },
        { label: "To", value: `${item.to_location_name} • ${item.to_warehouse_name}` },
        { label: "Created By", value: item.created_by },
        { label: "Note", value: item.note || "—" },
      ],
    });
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 7, 5);
    const [transfers, inventory, locations] = await Promise.all([apiFetch("/transfers"), apiFetch("/inventory"), apiFetch("/locations")]);
    state.transfers = transfers;
    state.inventory = inventory;
    state.locations = locations;
    populateSources();
    populateDestinations();
    updatePreview();
    renderSummaryCards(transfers);
    renderTable();
    openModalButton.disabled = canManage && !state.inventory.length;
  }

  openModalButton.addEventListener("click", () => {
    if (!state.inventory.length) {
      window.appUi.showToast("warning", "Inventory required", "Create inventory items before transferring stock.");
      return;
    }
    resetForm();
    window.appUi.openModal(modalId);
  });

  sourceSelect.addEventListener("change", () => {
    populateDestinations();
    updatePreview();
  });

  destinationSelect.addEventListener("change", updatePreview);

  searchInput.addEventListener("input", () => {
    state.search = searchInput.value;
    state.page = 1;
    renderTable();
  });

  statusFilter.addEventListener("change", () => {
    state.filters.status = statusFilter.value;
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
    const transferId = Number(button.dataset.id);
    const action = button.dataset.action;
    const item = state.transfers.find((transfer) => transfer.id === transferId);
    if (!item) {
      return;
    }

    if (action === "view") {
      showDetails(item);
      return;
    }

    if (action === "cancel" && canManage) {
      const confirmed = await window.appUi.confirmAction({
        title: "Cancel transfer?",
        description: `This will reverse ${window.appUi.escapeHtml(item.product_name)} units back to the source.`,
        confirmText: "Cancel transfer",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/transfers/${transferId}`, {
          method: "PUT",
          body: JSON.stringify({ status: "cancelled" }),
        });
        window.appUi.showToast("success", "Transfer cancelled", `${item.transfer_number} was cancelled.`);
        await loadData();
      } catch (error) {
        window.appUi.showToast("error", "Cancel failed", error.message);
      }
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.classList.add("hidden");

    const sourceItem = state.inventory.find((item) => String(item.id) === sourceSelect.value);
    const destination = state.locations.find((location) => String(location.id) === destinationSelect.value);
    if (!sourceItem || !destination) {
      formError.textContent = "Select a source item and destination location.";
      formError.classList.remove("hidden");
      return;
    }

    const quantity = Number(quantityInput.value);
    if (!quantity || quantity <= 0) {
      formError.textContent = "Enter a valid quantity.";
      formError.classList.remove("hidden");
      return;
    }

    if (quantity > sourceItem.quantity) {
      formError.textContent = "Quantity exceeds available stock.";
      formError.classList.remove("hidden");
      return;
    }

    const payload = {
      inventory_item_id: Number(sourceSelect.value),
      to_location_id: Number(destinationSelect.value),
      quantity,
      note: noteInput.value.trim() || null,
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, "Transferring");
      await apiFetch("/transfers", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      window.appUi.showToast("success", "Transfer created", `${sourceItem.product_name} moved to ${destination.name}.`);
      window.appUi.closeModal(modalId);
      await loadData();
    } catch (error) {
      formError.textContent = error.message;
      formError.classList.remove("hidden");
      window.appUi.showToast("error", "Transfer failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });

  await loadData();
});
