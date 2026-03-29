window.appReady.then(async () => {
  if (!window.pageAllowed) {
    return;
  }

  const metricsRoot = document.getElementById("dashboardMetrics");
  const warehouseTable = document.getElementById("dashboardWarehouses");
  const lowStockRoot = document.getElementById("dashboardLowStock");
  const topProductsTable = document.getElementById("dashboardTopProducts");
  const categoriesRoot = document.getElementById("dashboardCategories");
  const locationLoadRoot = document.getElementById("dashboardLocationLoad");
  const activityRoot = document.getElementById("dashboardActivity");

  if (!metricsRoot || !warehouseTable || !lowStockRoot || !topProductsTable || !categoriesRoot || !locationLoadRoot || !activityRoot) {
    console.error("Dashboard page failed to initialize because expected nodes are missing.");
    return;
  }

  metricsRoot.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
        <article class="rounded-[28px] border border-slate-200 bg-white/90 p-6 shadow-panel">
          <div class="skeleton-line h-4 w-24 rounded-full"></div>
          <div class="skeleton-line mt-5 h-10 w-28 rounded-full"></div>
        </article>
      `
    )
    .join("");

  window.appUi.renderSkeletonRows(warehouseTable, 4, 3);
  window.appUi.renderSkeletonRows(topProductsTable, 5, 3);

  lowStockRoot.innerHTML = categoriesRoot.innerHTML = locationLoadRoot.innerHTML = activityRoot.innerHTML =
    Array.from({ length: 3 })
      .map(
        () => `
          <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
            <div class="skeleton-line h-4 w-2/3 rounded-full"></div>
            <div class="skeleton-line mt-4 h-3 w-full rounded-full"></div>
          </div>
        `
      )
      .join("");

  try {
    const data = await apiFetch("/dashboard");

    metricsRoot.innerHTML = (data.metrics || [])
      .map(
        (metric, index) => `
          <article class="rounded-[28px] border border-slate-200 bg-white/90 p-6 shadow-panel transition hover:-translate-y-1">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">${window.appUi.escapeHtml(metric.label)}</p>
                <h3 class="mt-4 font-display text-4xl font-semibold text-slate-900">${window.appUi.formatNumber(metric.value)}</h3>
              </div>
              <span class="inline-flex h-12 w-12 items-center justify-center rounded-2xl ${index % 2 === 0 ? "bg-brand-100 text-brand-700" : "bg-clay-100 text-clay-700"}">
                <i class="bi ${["bi-buildings-fill", "bi-geo-alt-fill", "bi-box-seam-fill", "bi-exclamation-triangle-fill"][index] || "bi-graph-up"}"></i>
              </span>
            </div>
          </article>
        `
      )
      .join("");

    warehouseTable.innerHTML = (data.warehouses || [])
      .map(
        (warehouse) => `
          <tr>
            <td>
              <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(warehouse.name)}</p>
            </td>
            <td>${window.appUi.escapeHtml(warehouse.code)}</td>
            <td>${window.appUi.escapeHtml(warehouse.city)}</td>
            <td>${window.appUi.formatNumber(warehouse.total_locations)}</td>
          </tr>
        `
      )
      .join("") || `<tr><td colspan="4" class="px-4 py-6 text-sm text-slate-500">No warehouses assigned.</td></tr>`;

    topProductsTable.innerHTML = (data.top_products || [])
      .map(
        (item) => `
          <tr>
            <td class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.sku)}</td>
            <td>${window.appUi.escapeHtml(item.product_name)}</td>
            <td>${window.appUi.formatNumber(item.quantity)}</td>
            <td>${window.appUi.escapeHtml(item.warehouse_name)}</td>
            <td>${window.appUi.escapeHtml(item.location_name)}</td>
          </tr>
        `
      )
      .join("") || `<tr><td colspan="5" class="px-4 py-6 text-sm text-slate-500">No product movement to report yet.</td></tr>`;

    lowStockRoot.innerHTML = (data.low_stock_items || [])
      .map(
        (item) => `
          <div class="rounded-[26px] border border-clay-200 bg-clay-50 p-5">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.product_name)}</p>
                <p class="mt-1 text-sm text-slate-500">${window.appUi.escapeHtml(item.sku)} • ${window.appUi.escapeHtml(item.warehouse_name)}</p>
              </div>
              <span class="rounded-full bg-clay-200 px-3 py-1 text-xs font-semibold text-clay-800">${window.appUi.formatNumber(item.quantity)} left</span>
            </div>
          </div>
        `
      )
      .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No low stock alerts right now.</div>`;

    const categoryTotal = (data.categories || []).reduce((sum, item) => sum + item.total_units, 0);
    categoriesRoot.innerHTML = (data.categories || [])
      .map((item) => {
        const width = categoryTotal ? Math.max(8, Math.round((item.total_units / categoryTotal) * 100)) : 0;
        return `
          <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
            <div class="flex items-center justify-between gap-3">
              <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.name)}</p>
              <span class="text-sm text-slate-500">${window.appUi.formatNumber(item.total_units)} units</span>
            </div>
            <div class="mt-4 h-2 rounded-full bg-slate-200">
              <div class="h-2 rounded-full bg-gradient-to-r from-brand-500 to-clay-500" style="width:${width}%"></div>
            </div>
          </div>
        `;
      })
      .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No category data available.</div>`;

    locationLoadRoot.innerHTML = (data.location_load || [])
      .map(
        (item) => `
          <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.location_name)}</p>
                <p class="mt-1 text-sm text-slate-500">${window.appUi.escapeHtml(item.warehouse_name)}</p>
              </div>
              <span class="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">${window.appUi.formatNumber(item.item_count)} items</span>
            </div>
          </div>
        `
      )
      .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No location data available.</div>`;

    activityRoot.innerHTML = (data.recent_activity || [])
      .map(
        (item) => `
          <div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5">
            <div class="flex items-start gap-4">
              <span class="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <i class="bi bi-lightning-charge-fill"></i>
              </span>
              <div>
                <p class="font-semibold text-slate-900">${window.appUi.escapeHtml(item.title)}</p>
                <p class="mt-2 text-sm text-slate-500">${window.appUi.escapeHtml(item.detail)}</p>
              </div>
            </div>
          </div>
        `
      )
      .join("") || `<div class="rounded-[26px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No recent activity detected.</div>`;
  } catch (error) {
    window.appUi.showToast("error", "Dashboard failed", error.message);
  }
});
