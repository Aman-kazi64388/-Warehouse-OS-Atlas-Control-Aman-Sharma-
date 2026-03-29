window.APP_CONFIG = {
  API_BASE_URL: "http://127.0.0.1:8000/api/v1",
  TOKEN_KEY: "warehouse_access_token",
  USER_KEY: "warehouse_user",
  DEFAULT_PAGE_SIZE: 6,
  ROLE_LABELS: {
    admin: "Admin",
    manager: "Manager",
    user: "User",
  },
  ROLE_PERMISSIONS: {
    admin: ["*"],
    manager: [
      "dashboard:view",
      "warehouses:view",
      "warehouses:manage",
      "inventory:view",
      "inventory:manage",
      "suppliers:view",
      "suppliers:manage",
      "locations:view",
      "locations:manage",
      "orders:view",
      "orders:create",
      "orders:manage",
      "sales:view",
      "transfers:view",
      "transfers:manage",
      "reports:view",
    ],
    user: [
      "dashboard:view",
      "warehouses:view",
      "inventory:view",
      "suppliers:view",
      "locations:view",
      "orders:view",
      "orders:create",
      "transfers:view",
    ],
  },
  NAV_ITEMS: [
    { key: "dashboard", label: "Dashboard", href: "./dashboard.html", icon: "bi-grid-1x2-fill", permission: "dashboard:view" },
    { key: "warehouses", label: "Warehouses", href: "./warehouses.html", icon: "bi-buildings-fill", permission: "warehouses:view" },
    { key: "products", label: "Products", href: "./products.html", icon: "bi-box-seam-fill", permission: "inventory:view" },
    { key: "suppliers", label: "Suppliers", href: "./suppliers.html", icon: "bi-truck-flatbed", permission: "suppliers:view" },
    { key: "locations", label: "Locations", href: "./locations.html", icon: "bi-geo-alt-fill", permission: "locations:view" },
    { key: "orders", label: "Orders", href: "./orders.html", icon: "bi-basket-fill", permission: "orders:view" },
    { key: "sales", label: "Sales", href: "./sales.html", icon: "bi-receipt-cutoff", permission: "sales:view" },
    { key: "transfers", label: "Transfers", href: "./transfers.html", icon: "bi-arrow-left-right", permission: "transfers:view" },
    { key: "users", label: "Users", href: "./users.html", icon: "bi-people-fill", permission: "users:view" },
    { key: "reports", label: "Reports", href: "./reports.html", icon: "bi-bar-chart-line-fill", permission: "reports:view" },
  ],
};

window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        display: ["Sora", "sans-serif"],
        sans: ["Plus Jakarta Sans", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#f6faf8",
          100: "#dcebe2",
          200: "#b8d8c4",
          300: "#88bf9f",
          400: "#5c9a79",
          500: "#3f7c61",
          600: "#2f5f4b",
          700: "#24493a",
          800: "#1b362b",
          900: "#13261f",
        },
        clay: {
          50: "#fdf6f1",
          100: "#f6ddc9",
          200: "#efbf9f",
          300: "#e89d70",
          400: "#df7b4e",
          500: "#c8613a",
          600: "#a3492a",
          700: "#7d3520",
          800: "#582418",
          900: "#35150f",
        },
        ink: "#0f172a",
      },
      boxShadow: {
        panel: "0 22px 60px rgba(15, 23, 42, 0.12)",
        glow: "0 18px 40px rgba(63, 124, 97, 0.18)",
      },
      backgroundImage: {
        "soft-grid":
          "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
      },
      animation: {
        float: "float 10s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
        rise: "rise 0.35s ease-out forwards",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        rise: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
};
