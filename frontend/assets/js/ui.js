window.appUi = (function createUiHelpers() {
  let pendingRequests = 0;

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getCurrentUser() {
    return window.currentUser || window.getStoredUser() || { permissions: [] };
  }

  function isManagerOrAdmin() {
    const role = String(getCurrentUser()?.role || "user").toLowerCase();
    return role === "admin" || role === "manager";
  }

  function revealButton(button) {
    if (!button) return;
    button.classList.remove("hidden", "invisible");
    button.style.display = "inline-flex";
    button.style.visibility = "visible";
  }

  function getRoleFallbackPermissions(user) {
    const fallback = window.APP_CONFIG?.ROLE_PERMISSIONS || {};
    const role = String(user?.role || "user").toLowerCase();
    return fallback[role] || [];
  }

  function getEffectivePermissions(user) {
    const fallback = getRoleFallbackPermissions(user);
    const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
    return Array.from(new Set([...fallback, ...permissions]));
  }

  function can(permission) {
    if (!permission) {
      return true;
    }
    const user = getCurrentUser();
    const role = String(user?.role || "user").toLowerCase();
    if (role === "admin") {
      return true;
    }
    const permissions = getEffectivePermissions(user);
    if (permissions.includes("*")) {
      return true;
    }
    return permissions.includes(permission);
  }

  function setGlobalLoading(isLoading) {
    pendingRequests += isLoading ? 1 : -1;
    pendingRequests = Math.max(0, pendingRequests);
    const loader = document.getElementById("globalLoader");
    if (!loader) {
      return;
    }
    const shouldShow = pendingRequests > 0;
    loader.classList.toggle("hidden", !shouldShow);
    loader.classList.toggle("flex", shouldShow);
  }

  function formatDate(value) {
    if (!value) {
      return "Unavailable";
    }
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("en-US").format(Number(value || 0));
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency: "AUD",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  }

  function initToastr() {
    if (!window.toastr) {
      return;
    }
    window.toastr.options = {
      closeButton: true,
      progressBar: true,
      newestOnTop: true,
      timeOut: 3200,
      extendedTimeOut: 1200,
      positionClass: "toast-bottom-right",
      showDuration: 220,
      hideDuration: 180,
      showMethod: "fadeIn",
      hideMethod: "fadeOut",
      preventDuplicates: true,
    };
  }

  function emphasizeValue(message, title) {
    if (!message) {
      return "";
    }
    const rawTitle = String(title || "").toLowerCase();
    const shouldHighlight = ["created", "updated", "deleted", "removed", "saved", "added"].some((keyword) => rawTitle.includes(keyword));
    const safeMessage = String(message);
    if (!shouldHighlight) {
      return `<span class="toast-text">${escapeHtml(safeMessage)}</span>`;
    }
    const markers = [" was ", " has ", " is ", " were "];
    for (const marker of markers) {
      const index = safeMessage.indexOf(marker);
      if (index > 0) {
        const value = safeMessage.slice(0, index).trim();
        const rest = safeMessage.slice(index).trim();
        return `<span class="toast-value">${escapeHtml(value)}</span><span class="toast-text"> ${escapeHtml(rest)}</span>`;
      }
    }
    return `<span class="toast-text">${escapeHtml(safeMessage)}</span>`;
  }

  function showToast(type, title, message) {
    initToastr();
    if (!window.toastr) {
      return;
    }
    const toastType = ["success", "info", "warning", "error"].includes(type) ? type : "info";
    const safeTitle = escapeHtml(title || "");
    const formattedMessage = emphasizeValue(message, title);
    window.toastr[toastType](formattedMessage, safeTitle);
  }

  function applyChartTheme() {
    if (!window.Chart || window.__atlasChartThemeApplied) {
      return;
    }
    window.__atlasChartThemeApplied = true;
    window.Chart.defaults.font.family = '"Plus Jakarta Sans", sans-serif';
    window.Chart.defaults.color = "#475569";
    window.Chart.defaults.plugins.legend.labels.usePointStyle = true;
    window.Chart.defaults.plugins.legend.labels.boxWidth = 10;
    window.Chart.defaults.plugins.legend.position = "bottom";
    window.Chart.defaults.plugins.tooltip.backgroundColor = "rgba(15, 23, 42, 0.9)";
    window.Chart.defaults.plugins.tooltip.titleFont = { weight: "600" };
    window.Chart.defaults.plugins.tooltip.bodyFont = { weight: "500" };
    window.Chart.defaults.scale.grid.color = "rgba(148, 163, 184, 0.2)";
    window.Chart.defaults.scale.ticks.backdropColor = "transparent";
  }

  async function exportSectionToPdf(element, filename) {
    initToastr();
    if (!element) {
      showToast("error", "Export failed", "Unable to find the report section.");
      return;
    }
    if (!window.html2canvas || !window.jspdf) {
      showToast("error", "Export failed", "PDF export libraries are missing.");
      return;
    }
    try {
      const { jsPDF } = window.jspdf;
      const canvas = await window.html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#f8fafc",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? "l" : "p",
        unit: "px",
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(filename || "report.pdf");
      showToast("success", "Report ready", "Your PDF download has started.");
    } catch (error) {
      showToast("error", "Export failed", error.message || "Unable to generate the PDF.");
    }
  }

  function setButtonLoading(button, isLoading, loadingText) {
    if (!button) {
      return;
    }
    if (!button.dataset.defaultLabel) {
      button.dataset.defaultLabel = button.innerHTML;
    }
    button.disabled = isLoading;
    button.classList.toggle("opacity-70", isLoading);
    button.classList.toggle("cursor-wait", isLoading);
    button.innerHTML = isLoading
      ? `<span class="inline-flex items-center gap-2"><span class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>${escapeHtml(loadingText || "Working...")}</span>`
      : button.dataset.defaultLabel;
  }

  function getAvatarUrl(user) {
    return user?.avatar_url || `https://i.pravatar.cc/120?img=${(Number(user?.id || 1) % 70) + 1}`;
  }

  function roleBadge(role) {
    const normalizedRole = String(role || "user").toLowerCase();
    const classes = {
      admin: "bg-clay-100 text-clay-800",
      manager: "bg-brand-100 text-brand-800",
      user: "bg-slate-100 text-slate-700",
    };
    const label = window.APP_CONFIG.ROLE_LABELS[normalizedRole] || normalizedRole;
    return `<span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${classes[normalizedRole] || classes.user}">${escapeHtml(label)}</span>`;
  }

  function statusBadge(status) {
    const normalizedStatus = String(status || "Active").toLowerCase();
    const active = normalizedStatus === "active" || normalizedStatus === "true";
    return `<span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}">${active ? "Active" : "Inactive"}</span>`;
  }

  function matchesSearch(item, searchFields, term) {
    if (!term) {
      return true;
    }
    return searchFields.some((field) => {
      const value = typeof field === "function" ? field(item) : item[field];
      return String(value ?? "").toLowerCase().includes(term);
    });
  }

  function applyTableState(items, state, config) {
    const searchTerm = String(state.search || "").trim().toLowerCase();
    const searchFields = config.searchFields || [];
    const sorters = config.sorters || {};
    const filters = config.filters || {};

    let result = [...items].filter((item) => matchesSearch(item, searchFields, searchTerm));

    Object.entries(state.filters || {}).forEach(([key, value]) => {
      if (!value || value === "all") {
        return;
      }
      const matcher = filters[key];
      if (typeof matcher === "function") {
        result = result.filter((item) => matcher(item, value));
        return;
      }
      result = result.filter((item) => String(item[key] ?? "").toLowerCase() === String(value).toLowerCase());
    });

    const sorter = sorters[state.sort];
    if (sorter) {
      result = [...result].sort(sorter);
    }

    const total = result.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    const page = Math.min(state.page || 1, totalPages);
    const pageStart = (page - 1) * state.pageSize;
    const pageItems = result.slice(pageStart, pageStart + state.pageSize);

    return {
      items: pageItems,
      total,
      totalPages,
      page,
      all: result,
    };
  }

  function renderPagination(container, currentPage, totalPages, onPageChange) {
    if (!container) {
      return;
    }
    if (totalPages <= 1) {
      container.innerHTML = "";
      return;
    }

    const pages = [];
    for (let page = 1; page <= totalPages; page += 1) {
      pages.push(page);
    }

    container.innerHTML = `
      <button class="pagination-pill" data-page="${Math.max(1, currentPage - 1)}" ${currentPage === 1 ? "disabled" : ""}>
        <i class="bi bi-arrow-left"></i>
      </button>
      ${pages
        .map(
          (page) => `
            <button class="pagination-pill ${page === currentPage ? "pagination-pill-active" : ""}" data-page="${page}">
              ${page}
            </button>
          `
        )
        .join("")}
      <button class="pagination-pill" data-page="${Math.min(totalPages, currentPage + 1)}" ${currentPage === totalPages ? "disabled" : ""}>
        <i class="bi bi-arrow-right"></i>
      </button>
    `;

    Array.from(container.querySelectorAll("[data-page]")).forEach((button) => {
      button.addEventListener("click", () => {
        if (button.disabled) {
          return;
        }
        onPageChange(Number(button.dataset.page));
      });
    });
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      return;
    }
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.classList.add("overflow-hidden");
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      return;
    }
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.classList.remove("overflow-hidden");
  }

  function bindModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal || modal.dataset.bound === "true") {
      return;
    }
    modal.dataset.bound = "true";
    Array.from(modal.querySelectorAll("[data-modal-close]")).forEach((button) => {
      button.addEventListener("click", () => closeModal(modalId));
    });
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal(modalId);
      }
    });
  }

  function showDetails(config) {
    const root = document.getElementById("dialogRoot");
    if (!root) {
      return;
    }
    root.innerHTML = `
      <div id="detailDialog" class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
        <div class="w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-panel">
          <div class="flex items-start justify-between border-b border-slate-200 px-6 py-5">
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.28em] text-brand-500">${escapeHtml(config.eyebrow || "Details")}</p>
              <h3 class="mt-2 text-2xl font-semibold text-slate-900">${escapeHtml(config.title || "Record details")}</h3>
            </div>
            <button id="detailDialogClose" class="rounded-full border border-slate-200 px-3 py-2 text-slate-500 transition hover:border-brand-300 hover:text-brand-600">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <div class="grid gap-4 px-6 py-6 sm:grid-cols-2">
            ${config.fields
              .map(
                (field) => `
                  <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p class="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">${escapeHtml(field.label)}</p>
                    <div class="mt-2 text-sm text-slate-700">${field.html || escapeHtml(field.value ?? "Unavailable")}</div>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    const closeDialog = () => {
      root.innerHTML = "";
    };

    root.querySelector("#detailDialogClose").addEventListener("click", closeDialog);
    root.querySelector("#detailDialog").addEventListener("click", (event) => {
      if (event.target.id === "detailDialog") {
        closeDialog();
      }
    });
  }

  function confirmAction(config) {
    return new Promise((resolve) => {
      const root = document.getElementById("dialogRoot");
      if (!root) {
        resolve(false);
        return;
      }

      root.innerHTML = `
        <div id="confirmDialog" class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div class="w-full max-w-lg rounded-[28px] border border-white/70 bg-white p-6 shadow-panel">
            <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <i class="bi bi-exclamation-triangle-fill"></i>
            </div>
            <h3 class="mt-5 text-2xl font-semibold text-slate-900">${escapeHtml(config.title || "Confirm action")}</h3>
            <p class="mt-3 text-sm text-slate-500">${escapeHtml(config.description || "This action cannot be undone.")}</p>
            <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button id="confirmCancel" class="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900">Cancel</button>
              <button id="confirmAccept" class="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700">${escapeHtml(config.confirmText || "Confirm")}</button>
            </div>
          </div>
        </div>
      `;

      const close = (result) => {
        root.innerHTML = "";
        resolve(result);
      };

      root.querySelector("#confirmCancel").addEventListener("click", () => close(false));
      root.querySelector("#confirmAccept").addEventListener("click", () => close(true));
      root.querySelector("#confirmDialog").addEventListener("click", (event) => {
        if (event.target.id === "confirmDialog") {
          close(false);
        }
      });
    });
  }

  function renderSkeletonRows(container, columnCount, rowCount) {
    container.innerHTML = Array.from({ length: rowCount })
      .map(
        () => `
          <tr>
            ${Array.from({ length: columnCount })
              .map(
                () => `
                  <td class="px-4 py-4">
                    <div class="skeleton-line h-4 w-full rounded-full"></div>
                  </td>
                `
              )
              .join("")}
          </tr>
        `
      )
      .join("");
  }

  return {
    applyTableState,
    bindModal,
    can,
    closeModal,
    confirmAction,
    escapeHtml,
    formatDate,
    formatCurrency,
    formatNumber,
    getAvatarUrl,
    getCurrentUser,
    isManagerOrAdmin,
    openModal,
    renderPagination,
    renderSkeletonRows,
    roleBadge,
    setButtonLoading,
    setGlobalLoading,
    applyChartTheme,
    exportSectionToPdf,
    showDetails,
    showToast,
    statusBadge,
    revealButton,
  };
})();
