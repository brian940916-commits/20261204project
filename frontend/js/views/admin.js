import { API_BASE, escapeHtml, getCurrentUser, showToast } from "../state.js";

async function loadAdminProducts(root) {
  const tbody = root.querySelector("#admin-products-tbody");
  tbody.innerHTML = '<tr><td colspan="6" class="muted">載入商品中...</td></tr>';

  try {
    const res = await fetch(`${API_BASE}/api/products`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const products = await res.json();

    tbody.innerHTML = products
      .map(
        (p) => `
        <tr>
          <td><strong>${escapeHtml(p.id)}</strong></td>
          <td>${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.category)}</td>
          <td>
            ${
              p.is_active
                ? '<span class="badge badge-on">上架中</span>'
                : '<span class="badge badge-off">已下架</span>'
            }
          </td>
          <td>
            <input type="number" id="price-${escapeHtml(p.id)}" value="${Number(p.price)}" min="0" style="width:110px;" />
          </td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" data-save-price="${escapeHtml(p.id)}">更新定價</button>
            <button type="button" class="btn btn-secondary btn-sm" data-toggle-id="${escapeHtml(p.id)}" data-next-active="${!p.is_active}">
              ${p.is_active ? "設為下架" : "重新上架"}
            </button>
          </td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="form-feedback error">載入失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

async function loadAdminInquiries(root) {
  const tbody = root.querySelector("#admin-inquiries-tbody");
  tbody.innerHTML = '<tr><td colspan="7" class="muted">載入詢價單中...</td></tr>';

  try {
    const res = await fetch(`${API_BASE}/api/inquiries`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">目前沒有詢價單。</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td><strong>#${escapeHtml(r.id)}</strong></td>
          <td>
            ${escapeHtml(r.customer_name)}
            <div class="muted">${escapeHtml(r.company)}</div>
            <div class="muted">${escapeHtml(r.email)}</div>
          </td>
          <td>
            ${escapeHtml(r.product_name)}
            <div class="muted">數量：${escapeHtml(r.quantity)}</div>
          </td>
          <td><strong>NT$ ${Number(r.estimated_total).toLocaleString()}</strong></td>
          <td>
            <select id="status-${escapeHtml(r.id)}">
              <option value="待處理" ${r.status === "待處理" ? "selected" : ""}>待處理</option>
              <option value="報價中" ${r.status === "報價中" ? "selected" : ""}>報價中</option>
              <option value="已回覆" ${r.status === "已回覆" ? "selected" : ""}>已回覆</option>
              <option value="已結案" ${r.status === "已結案" ? "selected" : ""}>已結案</option>
            </select>
          </td>
          <td>
            <textarea id="reply-${escapeHtml(r.id)}" rows="2" style="width:220px;">${escapeHtml(r.admin_reply || "")}</textarea>
          </td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" data-save-inquiry="${escapeHtml(r.id)}">儲存回覆</button>
          </td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="form-feedback error">載入失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

export async function renderAdminView(viewRoot) {
  const user = getCurrentUser();
  if (!user || user.role !== "admin") {
    viewRoot.innerHTML = `
      <div class="container">
        <div class="card auth-guard-card">
          <h2>需要管理員權限</h2>
          <p>請先於右上角 User Panel 登入管理員帳號（例如 <code>jack</code> / <code>aero123</code> 或 <code>merry</code> / <code>aero123</code>），即可管理商品定價與客戶詢價單。</p>
        </div>
      </div>
    `;
    return;
  }

  viewRoot.innerHTML = `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>共用後台管理</h1>
          <p>調整商品定價、切換上下架狀態，並回覆客戶詢價單（修改後立即同步至前台）。</p>
        </div>
      </div>

      <section class="card">
        <h2 class="card-title">商品定價與上下架管理</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>編號</th>
                <th>產品名稱</th>
                <th>分類</th>
                <th>目前狀態</th>
                <th>定價 (NT$)</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="admin-products-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">客戶詢價單管理</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>單號</th>
                <th>客戶 / 單位</th>
                <th>產品 / 數量</th>
                <th>預估總金額</th>
                <th>狀態</th>
                <th>回覆內容</th>
                <th>儲存</th>
              </tr>
            </thead>
            <tbody id="admin-inquiries-tbody"></tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  viewRoot.querySelector("#admin-products-tbody").addEventListener("click", async (event) => {
    const priceBtn = event.target.closest("[data-save-price]");
    if (priceBtn) {
      const productId = priceBtn.dataset.savePrice;
      const priceInput = viewRoot.querySelector(`#price-${CSS.escape(productId)}`);
      const price = Math.max(0, Math.floor(Number(priceInput.value) || 0));

      try {
        const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ price }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showToast(`已更新 ${productId} 定價為 NT$ ${price.toLocaleString()}`, "success");
        await loadAdminProducts(viewRoot);
      } catch (err) {
        showToast(`更新定價失敗：${err.message}`, "error");
      }
      return;
    }

    const toggleBtn = event.target.closest("[data-toggle-id]");
    if (toggleBtn) {
      const productId = toggleBtn.dataset.toggleId;
      const nextActive = toggleBtn.dataset.nextActive === "true";

      try {
        const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: nextActive }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showToast(`已將 ${productId} 狀態改為：${nextActive ? "上架中" : "已下架"}`, "success");
        await loadAdminProducts(viewRoot);
      } catch (err) {
        showToast(`切換上下架失敗：${err.message}`, "error");
      }
    }
  });

  viewRoot.querySelector("#admin-inquiries-tbody").addEventListener("click", async (event) => {
    const saveBtn = event.target.closest("[data-save-inquiry]");
    if (!saveBtn) return;

    const inquiryId = saveBtn.dataset.saveInquiry;
    const status = viewRoot.querySelector(`#status-${CSS.escape(inquiryId)}`).value;
    const adminReply = viewRoot.querySelector(`#reply-${CSS.escape(inquiryId)}`).value.trim();

    try {
      const res = await fetch(`${API_BASE}/api/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, admin_reply: adminReply }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      showToast(`已更新詢價單 #${inquiryId}`, "success");
      await loadAdminInquiries(viewRoot);
    } catch (err) {
      showToast(`更新詢價單失敗：${err.message}`, "error");
    }
  });

  await Promise.all([loadAdminProducts(viewRoot), loadAdminInquiries(viewRoot)]);
}
