const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function getApiBaseUrl() {
  return API_URL;
}

export function getStaffKey() {
  return localStorage.getItem("cafe_staff_key") || "";
}

export function setStaffKey(key) {
  localStorage.setItem("cafe_staff_key", key);
}

export function clearStaffKey() {
  localStorage.removeItem("cafe_staff_key");
}

export async function verifyStaffKey(key) {
  return request("/api/staff/verify", {
    headers: { "x-staff-key": key },
  });
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (options.staffAuth) {
    headers["x-staff-key"] = getStaffKey();
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || "Something went wrong");
    err.status = response.status;
    err.code = data.code;
    err.unavailableItems = data.unavailableItems;
    err.serverTotal = data.serverTotal;
    err.preparedItems = data.preparedItems;
    throw err;
  }

  return data;
}

// Public endpoints
export const fetchTables = () => request("/api/tables");
export const rotateTableCode = (tableNumber) =>
  request(`/api/tables/${encodeURIComponent(tableNumber)}/rotate-code`, {
    method: "POST",
    staffAuth: true,
  });
export const fetchCategories = () => request("/api/categories");

export const fetchMenu = (params = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.isVeg !== undefined && params.isVeg !== "") query.set("isVeg", params.isVeg);
  if (params.sort) query.set("sort", params.sort);
  if (params.includeUnavailable) query.set("includeUnavailable", "true");
  const qs = query.toString();
  return request(`/api/menu${qs ? `?${qs}` : ""}`);
};

export const createOrder = (orderPayload) =>
  request("/api/orders", {
    method: "POST",
    body: JSON.stringify(orderPayload),
  });

export const fetchOrder = (orderNumber, token) =>
  request(`/api/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(token)}`);

// Staff / Admin endpoints
export const fetchAllOrders = (status = "ALL") => {
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/api/orders${qs}`, { staffAuth: true });
};

export const updateOrderStatus = (orderId, status, version) =>
  request(`/api/orders/${orderId}/status`, {
    method: "PATCH",
    staffAuth: true,
    body: JSON.stringify({ status, version }),
  });

export const createCategory = (payload) =>
  request("/api/categories", {
    method: "POST",
    staffAuth: true,
    body: JSON.stringify(payload),
  });

export const deleteCategory = (id) =>
  request(`/api/categories/${id}`, {
    method: "DELETE",
    staffAuth: true,
  });

export const createMenuItem = (payload) =>
  request("/api/menu", {
    method: "POST",
    staffAuth: true,
    body: JSON.stringify(payload),
  });

export const updateMenuItem = (id, payload) =>
  request(`/api/menu/${id}`, {
    method: "PATCH",
    staffAuth: true,
    body: JSON.stringify(payload),
  });

export const deleteMenuItem = (id) =>
  request(`/api/menu/${id}`, {
    method: "DELETE",
    staffAuth: true,
  });

export const addAddon = (menuItemId, payload) =>
  request(`/api/menu/${menuItemId}/addons`, {
    method: "POST",
    staffAuth: true,
    body: JSON.stringify(payload),
  });

export const updateAddon = (addonId, payload) =>
  request(`/api/addons/${addonId}`, {
    method: "PATCH",
    staffAuth: true,
    body: JSON.stringify(payload),
  });

export const deleteAddon = (addonId) =>
  request(`/api/addons/${addonId}`, {
    method: "DELETE",
    staffAuth: true,
  });
