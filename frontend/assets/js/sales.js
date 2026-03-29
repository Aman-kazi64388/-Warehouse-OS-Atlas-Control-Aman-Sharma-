window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const metricsRoot = document.getElementById("salesMetrics");
  const salesInsights = document.getElementById("salesInsights");
  const tableBody = document.getElementById("salesTableBody");
  const salesWarehouseFilter = document.getElementById("salesWarehouseFilter");
  const salesFilterSummary = document.getElementById("salesFilterSummary");
  const downloadSalesButton = document.getElementById("downloadSalesPdf");
  const salesExportArea = document.getElementById("salesExportArea");
  const trendChartCanvas = document.getElementById("salesTrendChart");
  const paymentChartCanvas = document.getElementById("salesPaymentChart");
  const warehouseChartCanvas = document.getElementById("salesWarehouseChart");

  if (
    !metricsRoot ||
    !salesInsights ||
    !tableBody ||
    !salesWarehouseFilter ||
    !salesFilterSummary ||
    !downloadSalesButton ||
    !salesExportArea ||
    !trendChartCanvas ||
    !paymentChartCanvas ||
    !warehouseChartCanvas
  ) {
    console.error("Sales page failed to initialize because expected nodes are missing.");
    return;
  }

  window.appUi.applyChartTheme();

  const state = {
    data: null,
    filters: {
      warehouse: "all",
    },
    charts: {},
  };

  const palette = ["#3f7c61", "#5c9a79", "#88bf9f", "#df7b4e", "#e89d70", "#c8613a", "#24493a", "#7d3520"];

  metricsRoot.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
        <article class="module-card">
          <div class="skeleton-line h-4 w-20 rounded-full"></div>
          <div class="skeleton-line mt-5 h-10 w-24 rounded-full"></div>
        </article>
      `
    )
    .join("");

  salesInsights.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
        <article class="module-card">
          <div class="skeleton-line h-4 w-16 rounded-full"></div>
          <div class="skeleton-line mt-5 h-10 w-20 rounded-full"></div>
        </article>
      `
    )
    .join("");

  window.appUi.renderSkeletonRows(tableBody, 7, 4);

  function updateFilterSummary() {
    const label = state.filters.warehouse === "all" ? "All warehouses" : state.filters.warehouse;
    salesFilterSummary.textContent = `Filters: ${label}`;
  }

  function buildChart(key, ctx, config) {
    if (!window.Chart) {
      return;
    }
    if (state.charts[key]) {
      state.charts[key].destroy();
    }
    const baseOptions = { responsive: true, maintainAspectRatio: false };
    state.charts[key] = new window.Chart(ctx, {
      ...config,
      options: { ...baseOptions, ...(config.options || {}) },
    });
  }

  function computeMetrics(sales) {
    const totalRevenue = sales.reduce((sum, order) => sum + order.total_amount, 0);
    const salesCount = sales.length;
    const avgOrderValue = salesCount ? totalRevenue / salesCount : 0;
    const unitsSold = sales.reduce(
      (sum, order) => sum + (order.items || []).reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    );

    return [
      { label: "Total Revenue", value: totalRevenue },
      { label: "Sales Count", value: salesCount },
      { label: "Avg Order Value", value: avgOrderValue },
      { label: "Units Sold", value: unitsSold },
    ];
  }

  function renderMetrics(metrics) {
    metricsRoot.innerHTML = metrics
      .map(
        (metric, index) => `
          <article class="module-card">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">${window.appUi.escapeHtml(metric.label)}</p>
                <h3 class="mt-4 font-display text-4xl font-semibold text-slate-900">${
                  String(metric.label).toLowerCase().includes("revenue") ||
                  String(metric.label).toLowerCase().includes("avg")
                    ? window.appUi.formatCurrency(metric.value)
                    : window.appUi.formatNumber(metric.value)
                }</h3>
              </div>
              <span class="inline-flex h-12 w-12 items-center justify-center rounded-2xl ${index % 2 === 0 ? "bg-brand-100 text-brand-700" : "bg-clay-100 text-clay-700"}">
                <i class="bi ${["bi-cash-stack", "bi-bag-check-fill", "bi-graph-up", "bi-box-seam-fill"][index] || "bi-cash-stack"}"></i>
              </span>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderInsights(sales, metrics) {
    const warehouseRevenue = new Map();
    const paymentMix = new Map();
    sales.forEach((order) => {
      warehouseRevenue.set(order.warehouse_name, (warehouseRevenue.get(order.warehouse_name) || 0) + order.total_amount);
      paymentMix.set(order.payment_method, (paymentMix.get(order.payment_method) || 0) + order.total_amount);
    });

    const topWarehouse = Array.from(warehouseRevenue.entries()).sort((a, b) => b[1] - a[1])[0];
    const topPayment = Array.from(paymentMix.entries()).sort((a, b) => b[1] - a[1])[0];
    const avgOrderValue = metrics.find((metric) => metric.label === "Avg Order Value")?.value || 0;
    const totalRevenue = metrics.find((metric) => metric.label === "Total Revenue")?.value || 0;
    const globalRevenue = (state.data?.recent_sales || []).reduce((sum, order) => sum + order.total_amount, 0);
    const revenueShare = globalRevenue ? (totalRevenue / globalRevenue) * 100 : 0;

    const insights = [
      {
        label: "Top warehouse",
        value: topWarehouse ? topWarehouse[0] : "Unavailable",
        detail: topWarehouse ? window.appUi.formatCurrency(topWarehouse[1]) : "No revenue yet",
        icon: "warehouse",
      },
      {
        label: "Preferred payment",
        value: topPayment ? topPayment[0] : "Unavailable",
        detail: topPayment ? window.appUi.formatCurrency(topPayment[1]) : "No data",
        icon: "credit_card",
      },
      {
        label: "Avg order value",
        value: window.appUi.formatCurrency(avgOrderValue),
        detail: `${sales.length} orders in scope`,
        icon: "payments",
      },
      {
        label: "Revenue share",
        value: sales.length ? `${revenueShare.toFixed(0)}%` : "0%",
        detail: "Filtered revenue slice",
        icon: "percent",
      },
    ];

    salesInsights.innerHTML = insights
      .map(
        (insight, index) => `
          <article class="insight-card">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">${window.appUi.escapeHtml(insight.label)}</p>
                <h3 class="mt-4 insight-metric">${window.appUi.escapeHtml(insight.value)}</h3>
                <p class="mt-2 insight-detail">${window.appUi.escapeHtml(insight.detail)}</p>
              </div>
              <span class="insight-icon ${index % 2 === 0 ? "bg-brand-100 text-brand-700" : "bg-clay-100 text-clay-700"}">
                <span class="material-symbols-rounded">${insight.icon}</span>
              </span>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderCharts(sales) {
    if (!window.Chart) {
      return;
    }

    const dayMap = new Map();
    sales.forEach((order) => {
      const date = new Date(order.created_at);
      const key = date.toISOString().slice(0, 10);
      const label = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      const existing = dayMap.get(key) || { label, value: 0 };
      dayMap.set(key, { label, value: existing.value + order.total_amount });
    });
    const dayEntries = Array.from(dayMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    buildChart("trend", trendChartCanvas.getContext("2d"), {
      type: "line",
      data: {
        labels: dayEntries.map(([, entry]) => entry.label),
        datasets: [
          {
            label: "Revenue",
            data: dayEntries.map(([, entry]) => entry.value),
            borderColor: "#3f7c61",
            backgroundColor: "rgba(63, 124, 97, 0.15)",
            fill: true,
            tension: 0.35,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
      },
    });

    const paymentMap = new Map();
    sales.forEach((order) => {
      paymentMap.set(order.payment_method, (paymentMap.get(order.payment_method) || 0) + order.total_amount);
    });
    const paymentEntries = Array.from(paymentMap.entries());
    buildChart("payments", paymentChartCanvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: paymentEntries.map(([label]) => label),
        datasets: [
          {
            data: paymentEntries.map(([, value]) => value),
            backgroundColor: palette,
            borderWidth: 2,
            borderColor: "#f8fafc",
            hoverOffset: 8,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        cutout: "68%",
      },
    });

    const warehouseMap = new Map();
    sales.forEach((order) => {
      warehouseMap.set(order.warehouse_name, (warehouseMap.get(order.warehouse_name) || 0) + order.total_amount);
    });
    const warehouseEntries = Array.from(warehouseMap.entries());
    warehouseChartCanvas.style.height = `${Math.max(220, warehouseEntries.length * 32 + 140)}px`;
    buildChart("warehouse", warehouseChartCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: warehouseEntries.map(([label]) => label),
        datasets: [
          {
            label: "Revenue",
            data: warehouseEntries.map(([, value]) => value),
            backgroundColor: "#df7b4e",
            borderRadius: 10,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
      },
    });
  }

  function renderTable(sales) {
    tableBody.innerHTML =
      sales
        .map(
          (order) => `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(order.order_number)}</td>
              <td>${window.appUi.escapeHtml(order.customer_name)}</td>
              <td>${window.appUi.escapeHtml(order.warehouse_name)}</td>
              <td>${window.appUi.formatNumber(order.items?.length || 0)}</td>
              <td>${window.appUi.formatCurrency(order.total_amount)}</td>
              <td>${window.appUi.escapeHtml(order.payment_method)}</td>
              <td>${window.appUi.formatDate(order.created_at)}</td>
            </tr>
          `
        )
        .join("") ||
      `<tr><td colspan="7" class="px-4 py-8 text-sm text-slate-500">No sales have been completed yet.</td></tr>`;
  }

  function applyFilters() {
    updateFilterSummary();
    const sales =
      state.filters.warehouse === "all"
        ? state.data.recent_sales || []
        : (state.data.recent_sales || []).filter((order) => order.warehouse_name === state.filters.warehouse);

    const metrics = computeMetrics(sales);
    renderMetrics(metrics);
    renderCharts(sales);
    renderInsights(sales, metrics);
    renderTable(sales);
  }

  salesWarehouseFilter.addEventListener("change", () => {
    state.filters.warehouse = salesWarehouseFilter.value;
    applyFilters();
  });

  downloadSalesButton.addEventListener("click", () => {
    const stamp = new Date().toISOString().slice(0, 10);
    window.appUi.exportSectionToPdf(salesExportArea, `warehouse-sales-${stamp}.pdf`);
  });

  try {
    const data = await apiFetch("/sales");
    state.data = data;
    const warehouses = Array.from(new Set((data.recent_sales || []).map((order) => order.warehouse_name))).sort();
    salesWarehouseFilter.innerHTML = `<option value="all">All warehouses</option>${warehouses
      .map((warehouse) => `<option value="${window.appUi.escapeHtml(warehouse)}">${window.appUi.escapeHtml(warehouse)}</option>`)
      .join("")}`;

    applyFilters();
  } catch (error) {
    window.appUi.showToast("error", "Sales failed", error.message);
  }
});
