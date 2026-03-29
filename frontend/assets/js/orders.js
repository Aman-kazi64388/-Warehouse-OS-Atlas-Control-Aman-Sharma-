window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const canCreate = window.appUi.can("orders:create");
  const canManage = window.appUi.can("orders:manage");
  const summaryRoot = document.getElementById("orderSummaryCards");
  const searchInput = document.getElementById("orderSearch");
  const statusFilter = document.getElementById("orderStatusFilter");
  const sortSelect = document.getElementById("orderSort");
  const tableBody = document.getElementById("orderTableBody");
  const summaryText = document.getElementById("orderTableSummary");
  const paginationRoot = document.getElementById("orderPagination");
  const openModalButton = document.getElementById("openOrderModalButton");
  const modalId = "orderModal";
  const statusModalId = "orderStatusModal";
  const form = document.getElementById("orderForm");
  const submitButton = document.getElementById("orderSubmitButton");
  const formError = document.getElementById("orderFormError");
  const itemsRoot = document.getElementById("orderItems");
  const addItemButton = document.getElementById("addOrderItemButton");
  const orderStatusForm = document.getElementById("orderStatusForm");
  const orderStatusSelect = document.getElementById("orderStatusSelect");
  const orderStatusSubmitButton = document.getElementById("orderStatusSubmitButton");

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
    !itemsRoot ||
    !addItemButton ||
    !orderStatusForm ||
    !orderStatusSelect ||
    !orderStatusSubmitButton
  ) {
    console.error("Orders page failed to initialize because expected nodes are missing.");
    return;
  }

  const statusLabels = {
    pending: "Pending",
    processing: "Processing",
    picked: "Picked",
    packed: "Packed",
    shipped: "Shipped",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  const state = {
    orders: [],
    inventory: [],
    search: "",
    sort: "recent",
    page: 1,
    pageSize: window.APP_CONFIG.DEFAULT_PAGE_SIZE,
    filters: {
      status: "all",
    },
    editingStatusId: null,
  };

  window.appUi.bindModal(modalId);
  window.appUi.bindModal(statusModalId);
  openModalButton.classList.toggle("hidden", !canCreate);

  function statusPill(status) {
    const normalized = String(status || "pending").toLowerCase();
    const label = statusLabels[normalized] || normalized;
    return `<span class="status-pill status-pill-${normalized}">${window.appUi.escapeHtml(label)}</span>`;
  }

  function renderSummaryCards(items) {
    const total = items.length;
    const pending = items.filter((order) => order.status === "pending").length;
    const processing = items.filter((order) => ["processing", "picked", "packed", "shipped"].includes(order.status)).length;
    const completed = items.filter((order) => order.status === "completed").length;
    const cancelled = items.filter((order) => order.status === "cancelled").length;
    const cards = [
      { label: "Total Orders", value: total, icon: "bi-bag-check-fill", tone: "brand" },
      { label: "Pending", value: pending, icon: "bi-hourglass-split", tone: "clay" },
      { label: "In Progress", value: processing, icon: "bi-arrow-repeat", tone: "brand" },
      { label: "Completed", value: completed, icon: "bi-check-circle-fill", tone: "clay" },
      { label: "Cancelled", value: cancelled, icon: "bi-x-circle-fill", tone: "brand" },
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
    const result = window.appUi.applyTableState(state.orders, state, {
      searchFields: ["order_number", "customer_name", "warehouse_name", "payment_method"],
      sorters: {
        recent: (a, b) => new Date(b.created_at) - new Date(a.created_at),
        amount: (a, b) => b.total_amount - a.total_amount,
        status: (a, b) => String(a.status).localeCompare(String(b.status)),
      },
      filters: {
        status: (item, value) => String(item.status) === value,
      },
    });

    state.page = result.page;
    summaryText.textContent = `${result.total} orders found`;

    tableBody.innerHTML =
      result.items
        .map((order) => {
          const itemCount = order.items?.length || 0;
          return `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(order.order_number)}</td>
              <td>${window.appUi.escapeHtml(order.customer_name)}</td>
              <td>${window.appUi.escapeHtml(order.warehouse_name)}</td>
              <td>${window.appUi.formatNumber(itemCount)}</td>
              <td>${window.appUi.formatCurrency(order.total_amount)}</td>
              <td>${window.appUi.escapeHtml(order.payment_method)}</td>
              <td>${statusPill(order.status)}</td>
              <td>${window.appUi.formatDate(order.created_at)}</td>
              <td>
                <div class="table-actions">
                  <button class="action-btn" data-action="view" data-id="${order.id}">
                    <i class="bi bi-eye"></i> View
                  </button>
                  ${
                    canManage
                      ? `
                        <button class="action-btn" data-action="manage" data-id="${order.id}">
                          <i class="bi bi-pencil-square"></i> Update
                        </button>
                        <button class="action-btn action-btn-danger" data-action="delete" data-id="${order.id}">
                          <i class="bi bi-trash3"></i> Delete
                        </button>
                      `
                      : ""
                  }
                </div>
              </td>
            </tr>
          `;
        })
        .join("") ||
      `<tr><td colspan="9" class="px-4 py-8 text-sm text-slate-500">No orders match the current filters.</td></tr>`;

    window.appUi.renderPagination(paginationRoot, result.page, result.totalPages, (page) => {
      state.page = page;
      renderTable();
    });
  }

  function itemRowTemplate(item = {}) {
    const options = state.inventory
      .map(
        (inventory) => `
          <option value="${inventory.id}" ${inventory.id === item.inventory_item_id ? "selected" : ""}>
            ${window.appUi.escapeHtml(inventory.product_name)} • ${window.appUi.escapeHtml(inventory.warehouse_name)}
          </option>
        `
      )
      .join("");
    return `
      <div class="order-item-row">
        <select class="table-toolbar-select order-item-select">${options}</select>
        <input type="number" min="1" class="table-toolbar-input order-item-qty" placeholder="Qty" value="${item.quantity || 1}" />
        <input type="number" min="0" step="0.01" class="table-toolbar-input order-item-price" placeholder="Unit price" value="${item.unit_price || ""}" />
        <button type="button" class="order-item-remove">
          <i class="bi bi-x-circle"></i>
        </button>
      </div>
    `;
  }

  function resetForm() {
    form.reset();
    formError.classList.add("hidden");
    itemsRoot.innerHTML = "";
    itemsRoot.insertAdjacentHTML("beforeend", itemRowTemplate());
  }

  function collectItems() {
    const rows = Array.from(itemsRoot.querySelectorAll(".order-item-row"));
    const items = [];
    for (const row of rows) {
      const select = row.querySelector(".order-item-select");
      const qtyInput = row.querySelector(".order-item-qty");
      const priceInput = row.querySelector(".order-item-price");
      if (!select || !qtyInput || !priceInput) {
        continue;
      }
      const inventoryId = Number(select.value);
      const qty = Number(qtyInput.value);
      const price = Number(priceInput.value);
      if (!inventoryId || !qty || qty <= 0 || Number.isNaN(price)) {
        return null;
      }
      items.push({
        inventory_item_id: inventoryId,
        quantity: qty,
        unit_price: price,
      });
    }
    return items;
  }

  async function loadData() {
    window.appUi.renderSkeletonRows(tableBody, 9, 5);
    const [orders, inventory] = await Promise.all([apiFetch("/orders"), apiFetch("/inventory")]);
    state.orders = orders;
    state.inventory = inventory;
    renderSummaryCards(orders);
    renderTable();
  }

  addItemButton.addEventListener("click", () => {
    itemsRoot.insertAdjacentHTML("beforeend", itemRowTemplate());
  });

  itemsRoot.addEventListener("click", (event) => {
    const button = event.target.closest(".order-item-remove");
    if (!button) {
      return;
    }
    const row = button.closest(".order-item-row");
    if (!row) {
      return;
    }
    if (itemsRoot.children.length <= 1) {
      return;
    }
    row.remove();
  });

  openModalButton.addEventListener("click", () => {
    if (!state.inventory.length) {
      window.appUi.showToast("warning", "Inventory required", "Add inventory before creating orders.");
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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.classList.add("hidden");
    const payloadItems = collectItems();
    if (!payloadItems || !payloadItems.length) {
      formError.textContent = "Add at least one valid order line.";
      formError.classList.remove("hidden");
      return;
    }

    const payload = {
      customer_name: form.customerName.value.trim(),
      payment_method: form.paymentMethod.value,
      items: payloadItems,
    };

    try {
      window.appUi.setButtonLoading(submitButton, true, "Creating");
      await apiFetch("/orders", { method: "POST", body: JSON.stringify(payload) });
      window.appUi.showToast("success", "Order created", `${payload.customer_name} order was created.`);
      window.appUi.closeModal(modalId);
      await loadData();
    } catch (error) {
      formError.textContent = error.message;
      formError.classList.remove("hidden");
      window.appUi.showToast("error", "Order failed", error.message);
    } finally {
      window.appUi.setButtonLoading(submitButton, false);
    }
  });

  tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const order = state.orders.find((item) => item.id === Number(button.dataset.id));
    if (!order) {
      return;
    }

    const action = button.dataset.action;
    if (action === "view") {
      const itemsHtml = (order.items || [])
        .map(
          (item) => `
            <li class="flex items-center justify-between gap-3">
              <span>${window.appUi.escapeHtml(item.product_name)} (${window.appUi.escapeHtml(item.sku)})</span>
              <span class="text-sm text-slate-500">${window.appUi.formatNumber(item.quantity)} x ${window.appUi.formatCurrency(item.unit_price)}</span>
            </li>
          `
        )
        .join("");
      window.appUi.showDetails({
        eyebrow: "Order",
        title: order.order_number,
        fields: [
          { label: "Customer", value: order.customer_name },
          { label: "Warehouse", value: order.warehouse_name },
          { label: "Payment", value: order.payment_method },
          { label: "Status", html: statusPill(order.status) },
          { label: "Total", value: window.appUi.formatCurrency(order.total_amount) },
          { label: "Created", value: window.appUi.formatDate(order.created_at) },
          { label: "Items", html: `<ul class="mt-2 grid gap-2">${itemsHtml}</ul>` },
        ],
      });
      return;
    }
    if (action === "manage" && canManage) {
      state.editingStatusId = order.id;
      orderStatusSelect.value = order.status;
      window.appUi.openModal(statusModalId);
      return;
    }
    if (action === "delete" && canManage) {
      const confirmed = await window.appUi.confirmAction({
        title: "Delete order?",
        description: `This will remove ${order.order_number} from the workflow.`,
        confirmText: "Delete order",
      });
      if (!confirmed) {
        return;
      }
      try {
        await apiFetch(`/orders/${order.id}`, { method: "DELETE" });
        window.appUi.showToast("success", "Order deleted", `${order.order_number} was removed.`);
        await loadData();
      } catch (error) {
        window.appUi.showToast("error", "Delete failed", error.message);
      }
    }
  });

  orderStatusForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.editingStatusId) {
      return;
    }
    try {
      window.appUi.setButtonLoading(orderStatusSubmitButton, true, "Updating");
      await apiFetch(`/orders/${state.editingStatusId}`, {
        method: "PUT",
        body: JSON.stringify({ status: orderStatusSelect.value }),
      });
      window.appUi.showToast("success", "Order updated", "Status has been updated.");
      window.appUi.closeModal(statusModalId);
      state.editingStatusId = null;
      await loadData();
    } catch (error) {
      window.appUi.showToast("error", "Update failed", error.message);
    } finally {
      window.appUi.setButtonLoading(orderStatusSubmitButton, false);
    }
  });

  await loadData();
});
