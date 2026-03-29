window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const reportMetrics = document.getElementById("reportMetrics");
  const reportCategories = document.getElementById("reportCategories");
  const reportProducts = document.getElementById("reportProducts");
  const reportLowStockBody = document.getElementById("reportLowStockBody");
  const reportLocationLoad = document.getElementById("reportLocationLoad");
  const reportWarehouseBody = document.getElementById("reportWarehouseBody");
  const reportActivity = document.getElementById("reportActivity");
  const reportInsights = document.getElementById("reportInsights");
  const reportWarehouseFilter = document.getElementById("reportWarehouseFilter");
  const reportLocationFilter = document.getElementById("reportLocationFilter");
  const reportFilterSummary = document.getElementById("reportFilterSummary");
  const downloadSummaryButton = document.getElementById("downloadSummaryPdf");
  const downloadProductsButton = document.getElementById("downloadProductsPdf");
  const downloadNetworkButton = document.getElementById("downloadNetworkPdf");
  const reportExportArea = document.getElementById("reportExportArea");
  const reportProductsExport = document.getElementById("reportProductsExport");
  const reportNetworkExport = document.getElementById("reportNetworkExport");
  const categoryChartCanvas = document.getElementById("reportCategoryChart");
  const warehouseChartCanvas = document.getElementById("reportWarehouseChart");
  const productChartCanvas = document.getElementById("reportProductChart");
  const lowStockChartCanvas = document.getElementById("reportLowStockChart");

  if (
    !reportMetrics ||
    !reportCategories ||
    !reportProducts ||
    !reportLowStockBody ||
    !reportLocationLoad ||
    !reportWarehouseBody ||
    !reportActivity ||
    !reportInsights ||
    !reportWarehouseFilter ||
    !reportLocationFilter ||
    !reportFilterSummary ||
    !downloadSummaryButton ||
    !downloadProductsButton ||
    !downloadNetworkButton ||
    !reportExportArea ||
    !reportProductsExport ||
    !reportNetworkExport ||
    !categoryChartCanvas ||
    !warehouseChartCanvas ||
    !productChartCanvas ||
    !lowStockChartCanvas
  ) {
    console.error("Reports page failed to initialize because expected nodes are missing.");
    return;
  }

  window.appUi.applyChartTheme();

  const state = {
    data: null,
    filters: {
      warehouse: "all",
      location: "all",
    },
    locationOptions: [],
    charts: {},
  };

  const palette = ["#3f7c61", "#5c9a79", "#88bf9f", "#df7b4e", "#e89d70", "#c8613a", "#24493a", "#7d3520"];

  reportMetrics.innerHTML = Array.from({ length: 6 })
    .map(
      () => `
        <article class="module-card">
          <div class="skeleton-line h-4 w-20 rounded-full"></div>
          <div class="skeleton-line mt-5 h-10 w-24 rounded-full"></div>
        </article>
      `
    )
    .join("");

  reportCategories.innerHTML = reportProducts.innerHTML = Array.from({ length: 3 })
    .map(
      () => `
        <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
          <div class="skeleton-line h-4 w-2/3 rounded-full"></div>
          <div class="skeleton-line mt-4 h-3 w-full rounded-full"></div>
        </div>
      `
    )
    .join("");

  reportInsights.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
        <article class="module-card">
          <div class="skeleton-line h-4 w-16 rounded-full"></div>
          <div class="skeleton-line mt-5 h-10 w-20 rounded-full"></div>
        </article>
      `
    )
    .join("");

  window.appUi.renderSkeletonRows(reportLowStockBody, 5, 4);

  reportLocationLoad.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
        <div class="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
          <div class="skeleton-line h-4 w-1/2 rounded-full"></div>
          <div class="skeleton-line mt-4 h-2 w-full rounded-full"></div>
        </div>
      `
    )
    .join("");

  window.appUi.renderSkeletonRows(reportWarehouseBody, 4, 3);

  reportActivity.innerHTML = Array.from({ length: 3 })
    .map(
      () => `
        <div class="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
          <div class="skeleton-line h-4 w-2/3 rounded-full"></div>
          <div class="skeleton-line mt-3 h-3 w-full rounded-full"></div>
        </div>
      `
    )
    .join("");

  function updateFilterSummary() {
    const warehouseLabel = state.filters.warehouse === "all" ? "All warehouses" : state.filters.warehouse;
    const locationLabel = state.filters.location === "all" ? "All locations" : state.filters.location;
    reportFilterSummary.textContent = `Filters: ${warehouseLabel} · ${locationLabel}`;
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

  function populateFilters(data) {
    const warehouses = data.warehouses || [];
    reportWarehouseFilter.innerHTML = `<option value="all">All warehouses</option>${warehouses
      .map((warehouse) => `<option value="${window.appUi.escapeHtml(warehouse.name)}">${window.appUi.escapeHtml(warehouse.name)}</option>`)
      .join("")}`;

    state.locationOptions = (data.location_load || []).map((location) => ({
      name: location.location_name,
      warehouse: location.warehouse_name,
    }));
    updateLocationOptions();
  }

  function updateLocationOptions() {
    const filteredLocations = state.locationOptions.filter(
      (location) => state.filters.warehouse === "all" || location.warehouse === state.filters.warehouse
    );
    reportLocationFilter.innerHTML = `<option value="all">All locations</option>${filteredLocations
      .map(
        (location) =>
          `<option value="${window.appUi.escapeHtml(location.name)}">${window.appUi.escapeHtml(location.name)} • ${window.appUi.escapeHtml(location.warehouse)}</option>`
      )
      .join("")}`;

    const hasSelection = filteredLocations.some((location) => location.name === state.filters.location);
    if (!hasSelection) {
      state.filters.location = "all";
    }
    reportLocationFilter.value = state.filters.location;
  }

  function getFilteredData() {
    const warehouse = state.filters.warehouse;
    const location = state.filters.location;

    const filterLocation = (item) => location === "all" || item.location_name === location;
    const filterWarehouse = (item) => warehouse === "all" || item.warehouse_name === warehouse;

    return {
      lowStock: (state.data.low_stock_items || []).filter((item) => filterWarehouse(item) && filterLocation(item)),
      locationLoad: (state.data.location_load || []).filter((item) => filterWarehouse(item) && filterLocation(item)),
      topProducts: (state.data.top_products || []).filter((item) => filterWarehouse(item) && filterLocation(item)),
      warehouses:
        warehouse === "all"
          ? state.data.warehouses || []
          : (state.data.warehouses || []).filter((item) => item.name === warehouse),
    };
  }

  function renderMetrics(data) {
    const totalSkus = (data.categories || []).reduce((sum, category) => sum + category.total_items, 0);
    const lowStockCount = (data.low_stock_items || []).length;
    const healthySkus = Math.max(totalSkus - lowStockCount, 0);
    const metrics = [
      ...(data.metrics || []),
      { label: "Active Categories", value: (data.categories || []).length },
      { label: "Healthy SKUs", value: healthySkus },
    ];

    reportMetrics.innerHTML = metrics
      .map(
        (metric, index) => `
          <article class="module-card">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">${window.appUi.escapeHtml(metric.label)}</p>
                <h3 class="mt-4 font-display text-4xl font-semibold text-slate-900">${window.appUi.formatNumber(metric.value)}</h3>
              </div>
              <span class="inline-flex h-12 w-12 items-center justify-center rounded-2xl ${index % 2 === 0 ? "bg-brand-100 text-brand-700" : "bg-clay-100 text-clay-700"}">
                <i class="bi ${["bi-clipboard-data-fill", "bi-geo-alt-fill", "bi-box-seam-fill", "bi-bell-fill", "bi-tags-fill", "bi-shield-check"][index] || "bi-bar-chart-fill"}"></i>
              </span>
            </div>
          </article>
        `
      )
      .join("");
  }

  function renderCategories(categories) {
    const totalUnits = categories.reduce((sum, category) => sum + category.total_units, 0);
    reportCategories.innerHTML =
      categories
        .map((category) => {
          const width = totalUnits ? Math.max(8, Math.round((category.total_units / totalUnits) * 100)) : 0;
          return `
            <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(category.name)}</p>
                  <p class="mt-1 text-sm text-slate-500">${window.appUi.formatNumber(category.total_items)} SKUs</p>
                </div>
                <span class="text-sm font-semibold text-slate-500">${window.appUi.formatNumber(category.total_units)} units</span>
              </div>
              <div class="mt-4 h-2 rounded-full bg-slate-200">
                <div class="h-2 rounded-full bg-gradient-to-r from-brand-500 to-clay-500" style="width:${width}%"></div>
              </div>
            </div>
          `;
        })
        .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No category reporting available.</div>`;
  }

  function renderProducts(products) {
    reportProducts.innerHTML =
      products
        .map(
          (product) => `
            <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(product.product_name)}</p>
                  <p class="mt-1 text-sm text-slate-500">${window.appUi.escapeHtml(product.sku)} • ${window.appUi.escapeHtml(product.warehouse_name)}</p>
                </div>
                <span class="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">${window.appUi.formatNumber(product.quantity)} units</span>
              </div>
              <p class="mt-3 text-xs uppercase tracking-[0.18em] text-slate-400">Location</p>
              <p class="mt-1 text-sm text-slate-600">${window.appUi.escapeHtml(product.location_name)}</p>
            </div>
          `
        )
        .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No product reporting available.</div>`;
  }

  function renderLowStock(items) {
    reportLowStockBody.innerHTML =
      items
        .slice(0, 6)
        .map(
          (item) => `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.sku)}</td>
              <td>${window.appUi.escapeHtml(item.product_name)}</td>
              <td><span class="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">${window.appUi.formatNumber(item.quantity)}</span></td>
              <td>${window.appUi.escapeHtml(item.warehouse_name)}</td>
              <td>${window.appUi.escapeHtml(item.location_name)}</td>
            </tr>
          `
        )
        .join("") || `<tr><td colspan="5" class="px-4 py-8 text-sm text-slate-500">No low stock alerts right now.</td></tr>`;
  }

  function renderLocationLoad(items) {
    const maxLoad = Math.max(...items.map((item) => item.item_count), 1);
    reportLocationLoad.innerHTML =
      items
        .slice(0, 6)
        .map((item) => {
          const width = Math.max(8, Math.round((item.item_count / maxLoad) * 100));
          return `
            <div class="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.location_name)}</p>
                  <p class="mt-1 text-xs text-slate-500">${window.appUi.escapeHtml(item.warehouse_name)}</p>
                </div>
                <span class="text-sm font-semibold text-slate-600">${window.appUi.formatNumber(item.item_count)} items</span>
              </div>
              <div class="report-bar mt-4">
                <div class="report-bar-fill" style="width:${width}%"></div>
              </div>
            </div>
          `;
        })
        .join("") || `<div class="rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">No location load data available.</div>`;
  }

  function renderWarehouses(items) {
    reportWarehouseBody.innerHTML =
      items
        .map(
          (warehouse) => `
            <tr>
              <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(warehouse.name)}</td>
              <td>${window.appUi.escapeHtml(warehouse.code)}</td>
              <td>${window.appUi.escapeHtml(warehouse.city)}</td>
              <td>${window.appUi.formatNumber(warehouse.total_locations)}</td>
            </tr>
          `
        )
        .join("") || `<tr><td colspan="4" class="px-4 py-8 text-sm text-slate-500">No warehouse coverage data available.</td></tr>`;
  }

  function renderActivity(items) {
    reportActivity.innerHTML =
      items
        .map(
          (activity) => `
            <div class="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <p class="text-sm font-semibold text-slate-900">${window.appUi.escapeHtml(activity.title)}</p>
              <p class="mt-2 text-xs text-slate-500">${window.appUi.escapeHtml(activity.detail)}</p>
            </div>
          `
        )
        .join("") || `<div class="rounded-[22px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">No activity signals available.</div>`;
  }

  function renderInsights(data, filtered) {
    const categories = data.categories || [];
    const totalSkus = categories.reduce((sum, category) => sum + category.total_items, 0);
    const totalUnits = categories.reduce((sum, category) => sum + category.total_units, 0);
    const topCategory = [...categories].sort((a, b) => b.total_units - a.total_units)[0];
    const lowStockRate = totalSkus ? (filtered.lowStock.length / totalSkus) * 100 : 0;
    const topCategoryShare = topCategory && totalUnits ? (topCategory.total_units / totalUnits) * 100 : 0;
    const totalLocations = (data.warehouses || []).reduce((sum, warehouse) => sum + warehouse.total_locations, 0);
    const warehouseCount = (data.warehouses || []).length || 1;
    const avgLocations = totalLocations / warehouseCount;

    const insights = [
      {
        label: "Low stock rate",
        value: `${lowStockRate.toFixed(1)}%`,
        detail: `${filtered.lowStock.length} items below reorder`,
        icon: "speed",
      },
      {
        label: "Category concentration",
        value: `${topCategoryShare.toFixed(1)}%`,
        detail: topCategory ? `${topCategory.name} share` : "No category data",
        icon: "donut_small",
      },
      {
        label: "Active locations",
        value: window.appUi.formatNumber(filtered.locationLoad.length),
        detail: `${warehouseCount} warehouse network`,
        icon: "location_on",
      },
      {
        label: "Avg locations/warehouse",
        value: avgLocations.toFixed(1),
        detail: "Coverage benchmark",
        icon: "hub",
      },
    ];

    reportInsights.innerHTML = insights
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

  function renderCharts(data, filtered) {
    if (!window.Chart) {
      return;
    }

    const categoryData = [...(data.categories || [])].sort((a, b) => b.total_units - a.total_units).slice(0, 6);
    buildChart("category", categoryChartCanvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: categoryData.map((item) => item.name),
        datasets: [
          {
            data: categoryData.map((item) => item.total_units),
            backgroundColor: palette,
            borderWidth: 2,
            borderColor: "#f8fafc",
            hoverOffset: 8,
            spacing: 2,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        cutout: "68%",
      },
    });

    const warehouseData = filtered.warehouses;
    warehouseChartCanvas.style.height = `${Math.max(220, warehouseData.length * 32 + 140)}px`;
    buildChart("warehouse", warehouseChartCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: warehouseData.map((item) => item.name),
        datasets: [
          {
            label: "Locations",
            data: warehouseData.map((item) => item.total_locations),
            backgroundColor: "#3f7c61",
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

    const topProducts = filtered.topProducts.slice(0, 7);
    productChartCanvas.style.height = `${Math.max(220, topProducts.length * 34 + 140)}px`;
    buildChart("products", productChartCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: topProducts.map((item) => item.product_name),
        datasets: [
          {
            label: "Units",
            data: topProducts.map((item) => item.quantity),
            backgroundColor: "#df7b4e",
            borderRadius: 10,
          },
        ],
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
      },
    });

    const lowStockMap = new Map();
    filtered.lowStock.forEach((item) => {
      const key = item.warehouse_name || "Unassigned";
      lowStockMap.set(key, (lowStockMap.get(key) || 0) + 1);
    });
    const lowStockEntries = Array.from(lowStockMap.entries());
    buildChart("lowStock", lowStockChartCanvas.getContext("2d"), {
      type: "pie",
      data: {
        labels: lowStockEntries.map(([label]) => label),
        datasets: [
          {
            data: lowStockEntries.map(([, value]) => value),
            backgroundColor: palette,
            borderWidth: 2,
            borderColor: "#f8fafc",
            hoverOffset: 8,
            spacing: 2,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
      },
    });
  }

  function applyFilters() {
    updateFilterSummary();
    const filtered = getFilteredData();
    renderCategories(state.data.categories || []);
    renderProducts(filtered.topProducts);
    renderLowStock(filtered.lowStock);
    renderLocationLoad(filtered.locationLoad);
    renderWarehouses(filtered.warehouses);
    renderActivity(state.data.recent_activity || []);
    renderInsights(state.data, filtered);
    renderCharts(state.data, filtered);
  }

  reportWarehouseFilter.addEventListener("change", () => {
    state.filters.warehouse = reportWarehouseFilter.value;
    updateLocationOptions();
    applyFilters();
  });

  reportLocationFilter.addEventListener("change", () => {
    state.filters.location = reportLocationFilter.value;
    applyFilters();
  });

  downloadSummaryButton.addEventListener("click", () => {
    const stamp = new Date().toISOString().slice(0, 10);
    window.appUi.exportSectionToPdf(reportExportArea, `warehouse-summary-${stamp}.pdf`);
  });

  downloadProductsButton.addEventListener("click", () => {
    const stamp = new Date().toISOString().slice(0, 10);
    window.appUi.exportSectionToPdf(reportProductsExport, `warehouse-products-${stamp}.pdf`);
  });

  downloadNetworkButton.addEventListener("click", () => {
    const stamp = new Date().toISOString().slice(0, 10);
    window.appUi.exportSectionToPdf(reportNetworkExport, `warehouse-network-${stamp}.pdf`);
  });

  try {
    const data = await apiFetch("/dashboard");
    state.data = data;
    populateFilters(data);
    renderMetrics(data);
    applyFilters();
  } catch (error) {
    window.appUi.showToast("error", "Reports failed", error.message);
  }
});
