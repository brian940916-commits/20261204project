export const API_BASE = "";

const USER_STORAGE_KEY = "aero_user";
const DRAFT_STORAGE_KEY = "aero_draft_items";
const listeners = new Set();

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify() {
  listeners.forEach((fn) => fn());
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  notify();
}

export function clearCurrentUser() {
  localStorage.removeItem(USER_STORAGE_KEY);
  notify();
}

export function getDraftItems() {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveDraftItems(items) {
  localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(items));
  notify();
}

export function addDraftItem(product) {
  const items = getDraftItems();
  const existing = items.find((item) => item.id === product.id);
  if (existing) {
    existing.qty = (existing.qty || 1) + 1;
  } else {
    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty: 1,
    });
  }
  saveDraftItems(items);
}

export function removeDraftItem(productId) {
  const items = getDraftItems().filter((item) => item.id !== productId);
  saveDraftItems(items);
}

export function clearDraftItems() {
  saveDraftItems([]);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}
