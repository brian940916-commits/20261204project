import {
  API_BASE,
  clearCurrentUser,
  escapeHtml,
  getCurrentUser,
  getDraftItems,
  setCurrentUser,
  showToast,
  subscribe,
} from "./state.js";
import { registerRoute, renderCurrentRoute, startRouter } from "./router.js";
import { renderProductsView } from "./views/products.js";
import { renderInquiryView } from "./views/inquiry.js";
import { renderAdminView } from "./views/admin.js";

function updateDraftBadge() {
  const badge = document.getElementById("nav-draft-badge");
  if (!badge) return;
  const totalCount = getDraftItems().reduce((sum, item) => sum + (item.qty || 1), 0);
  badge.textContent = String(totalCount);
  badge.classList.toggle("hidden", totalCount === 0);
}

function renderUserPanel() {
  const container = document.getElementById("user-panel");
  if (!container) return;

  const user = getCurrentUser();
  if (user) {
    const roleClass = user.role === "admin" ? "" : "customer";
    container.innerHTML = `
      <div class="user-chip">
        <span><strong>${escapeHtml(user.display_name)}</strong></span>
        <span class="role-tag ${roleClass}">${escapeHtml(user.role)}</span>
      </div>
      <button type="button" id="btn-logout" class="btn btn-secondary btn-sm">登出</button>
    `;
    document.getElementById("btn-logout").addEventListener("click", () => {
      clearCurrentUser();
      showToast("已登出帳號", "info");
      renderCurrentRoute();
    });
    return;
  }

  container.innerHTML = `
    <form id="login-form" class="user-login-form">
      <input type="text" id="login-user" placeholder="帳號" value="jack" aria-label="帳號" required />
      <input type="password" id="login-pass" placeholder="密碼" value="aero123" aria-label="密碼" required />
      <button type="submit" id="btn-login" class="btn btn-primary btn-sm">登入</button>
    </form>
  `;

  document.getElementById("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("login-user").value.trim();
    const password = document.getElementById("login-pass").value;

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.detail || `登入失敗 (${res.status})`, "error");
        return;
      }

      const userData = await res.json();
      setCurrentUser(userData);
      showToast(`歡迎回來，${userData.display_name}`, "success");
      renderCurrentRoute();
    } catch (err) {
      showToast(`連線失敗：${err.message}`, "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  registerRoute("/products", renderProductsView);
  registerRoute("/inquiry", renderInquiryView);
  registerRoute("/admin", renderAdminView);

  subscribe(() => {
    renderUserPanel();
    updateDraftBadge();
  });

  renderUserPanel();
  updateDraftBadge();
  startRouter();
});
