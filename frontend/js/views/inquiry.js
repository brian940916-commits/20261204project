import { API_BASE, escapeHtml, getDraftItems, showToast } from "../state.js";

const SHIPPING_FEE = 150;
let productList = [];

function getStatusBadgeClass(status) {
  switch (status) {
    case "待處理":
      return "badge-pending";
    case "報價中":
      return "badge-quoting";
    case "已回覆":
      return "badge-replied";
    case "已結案":
      return "badge-closed";
    default:
      return "badge-closed";
  }
}

function updateEstimate(root) {
  const select = root.querySelector("#product-select");
  const qtyInput = root.querySelector("#quantity");
  const unitPriceEl = root.querySelector("#unit-price");
  const totalEl = root.querySelector("#estimated-total");

  const selected = productList.find((p) => p.id === select.value);
  if (!selected) {
    unitPriceEl.textContent = "NT$ 0";
    totalEl.textContent = "NT$ 0";
    totalEl.dataset.rawTotal = "0";
    return;
  }

  const unitPrice = Number(selected.price);
  const rawQty = Number(qtyInput.value);
  const qty = Number.isFinite(rawQty) && rawQty >= 1 ? Math.floor(rawQty) : 1;
  const total = unitPrice * qty + SHIPPING_FEE;

  unitPriceEl.textContent = `NT$ ${unitPrice.toLocaleString()}`;
  totalEl.textContent = `NT$ ${total.toLocaleString()}`;
  totalEl.dataset.rawTotal = String(total);
}

async function loadProductOptions(root, query) {
  const select = root.querySelector("#product-select");
  const qtyInput = root.querySelector("#quantity");

  try {
    const res = await fetch(`${API_BASE}/api/products?active_only=true`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    productList = await res.json();

    if (!productList.length) {
      select.innerHTML = '<option value="">目前無上架商品</option>';
      updateEstimate(root);
      return;
    }

    select.innerHTML = productList
      .map(
        (p) =>
          `<option value="${escapeHtml(p.id)}">${escapeHtml(p.id)} - ${escapeHtml(p.name)} (NT$ ${Number(p.price).toLocaleString()})</option>`
      )
      .join("");

    const preselected = query.get("product");
    if (preselected && productList.some((p) => p.id === preselected)) {
      select.value = preselected;
    }

    const preQty = Number(query.get("qty"));
    if (Number.isFinite(preQty) && preQty >= 1) {
      qtyInput.value = String(Math.floor(preQty));
    }

    updateEstimate(root);
  } catch (err) {
    select.innerHTML = '<option value="">載入失敗</option>';
    showToast(`載入產品選項失敗：${err.message}`, "error");
  }
}

async function loadInquiries(root) {
  const tbody = root.querySelector("#inquiry-tbody");
  tbody.innerHTML = '<tr><td colspan="7" class="muted">載入詢價紀錄中...</td></tr>';

  try {
    const res = await fetch(`${API_BASE}/api/inquiries`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">目前沒有詢價紀錄。</td></tr>';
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
          </td>
          <td>
            ${escapeHtml(r.product_name)}
            <div class="muted">${escapeHtml(r.product_id)} · 數量 ${escapeHtml(r.quantity)}</div>
          </td>
          <td><strong>NT$ ${Number(r.estimated_total).toLocaleString()}</strong></td>
          <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></td>
          <td>${r.admin_reply ? escapeHtml(r.admin_reply) : '<span class="muted">尚未回覆</span>'}</td>
          <td class="muted">${escapeHtml(r.created_at)}</td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="form-feedback error">載入失敗：${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderDraftQuickBar(root) {
  const container = root.querySelector("#draft-quick-bar");
  const items = getDraftItems();
  if (!container || !items.length) {
    if (container) container.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");
  container.innerHTML = `
    <div><strong>從產品暫存清單快速帶入：</strong></div>
    <div class="draft-quick-chips">
      ${items
        .map(
          (item) => `
          <button type="button" class="btn btn-secondary btn-sm" data-pick-id="${escapeHtml(item.id)}" data-pick-qty="${item.qty}">
            ${escapeHtml(item.name)} × ${item.qty}
          </button>
        `
        )
        .join("")}
    </div>
  `;
}

export async function renderInquiryView(viewRoot, query) {
  viewRoot.innerHTML = `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>客戶詢價與報價追蹤</h1>
          <p>選擇產品與數量進行含運試算，送出後可即時追蹤業務回覆進度。</p>
        </div>
      </div>

      <div class="two-col-grid">
        <section class="card">
          <h2 class="card-title">產品詢價單</h2>
          <div id="draft-quick-bar" class="draft-quick-bar hidden"></div>

          <form id="inquiry-form" class="form-grid">
            <div class="form-group">
              <label for="customer-name">聯絡人姓名</label>
              <input type="text" id="customer-name" required placeholder="例如：王大明" />
            </div>
            <div class="form-group">
              <label for="company">公司 / 學校單位</label>
              <input type="text" id="company" required placeholder="例如：暨大資工系" />
            </div>
            <div class="form-group">
              <label for="email">聯絡 Email</label>
              <input type="email" id="email" required placeholder="name@example.com" />
            </div>
            <div class="form-group">
              <label for="product-select">詢價產品</label>
              <select id="product-select" required></select>
            </div>
            <div class="form-group">
              <label for="quantity">採購數量</label>
              <input type="number" id="quantity" min="1" step="1" value="2" required />
            </div>

            <div class="estimate-box">
              <div>單價：<span id="unit-price">NT$ 0</span></div>
              <div>固定物流處理費：NT$ ${SHIPPING_FEE}</div>
              <div class="estimate-total">
                <span>預估總金額（含運）</span>
                <span id="estimated-total">NT$ 0</span>
              </div>
            </div>

            <div class="form-group">
              <label for="notes">備註需求</label>
              <textarea id="notes" rows="3" placeholder="例如：交期需求、開立統編..."></textarea>
            </div>

            <div>
              <button type="submit" class="btn btn-primary">送出詢價單</button>
              <span id="form-message" class="form-feedback"></span>
            </div>
          </form>
        </section>

        <section class="card">
          <h2 class="card-title">詢價單狀態追蹤</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>單號</th>
                  <th>客戶 / 單位</th>
                  <th>產品與數量</th>
                  <th>預估總金額</th>
                  <th>狀態</th>
                  <th>業務回覆</th>
                  <th>建立時間</th>
                </tr>
              </thead>
              <tbody id="inquiry-tbody"></tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `;

  renderDraftQuickBar(viewRoot);

  viewRoot.querySelector("#draft-quick-bar").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-pick-id]");
    if (!btn) return;
    const select = viewRoot.querySelector("#product-select");
    const qtyInput = viewRoot.querySelector("#quantity");
    if (productList.some((p) => p.id === btn.dataset.pickId)) {
      select.value = btn.dataset.pickId;
      qtyInput.value = btn.dataset.pickQty || "1";
      updateEstimate(viewRoot);
      showToast("已帶入暫存清單品項", "info");
    } else {
      showToast("該產品目前已下架，無法加入詢價單", "error");
    }
  });

  viewRoot.querySelector("#product-select").addEventListener("change", () => updateEstimate(viewRoot));
  viewRoot.querySelector("#quantity").addEventListener("input", () => updateEstimate(viewRoot));
  viewRoot.querySelector("#quantity").addEventListener("blur", (event) => {
    const val = Number(event.target.value);
    if (!Number.isFinite(val) || val < 1) {
      event.target.value = "1";
      updateEstimate(viewRoot);
    }
  });

  viewRoot.querySelector("#inquiry-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = viewRoot.querySelector("#form-message");
    msg.className = "form-feedback";
    msg.textContent = "送出中...";

    const qtyInput = viewRoot.querySelector("#quantity");
    const qty = Math.max(1, Math.floor(Number(qtyInput.value) || 1));
    qtyInput.value = String(qty);
    updateEstimate(viewRoot);

    const rawTotal = viewRoot.querySelector("#estimated-total").dataset.rawTotal || "0";

    const payload = {
      customer_name: viewRoot.querySelector("#customer-name").value.trim(),
      company: viewRoot.querySelector("#company").value.trim(),
      email: viewRoot.querySelector("#email").value.trim(),
      product_id: viewRoot.querySelector("#product-select").value,
      quantity: qty,
      estimated_total: Number(rawTotal),
      notes: viewRoot.querySelector("#notes").value.trim(),
    };

    try {
      const res = await fetch(`${API_BASE}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        msg.className = "form-feedback error";
        msg.textContent = `送出失敗：${err.detail || res.status}`;
        showToast(msg.textContent, "error");
        return;
      }

      msg.className = "form-feedback success";
      msg.textContent = "詢價單已成功送出，我們將盡快與您聯繫！";
      showToast("詢價單已送出", "success");
      viewRoot.querySelector("#inquiry-form").reset();
      qtyInput.value = "2";
      updateEstimate(viewRoot);
      await loadInquiries(viewRoot);
    } catch (err) {
      msg.className = "form-feedback error";
      msg.textContent = `送出失敗：${err.message}`;
      showToast(msg.textContent, "error");
    }
  });

  await Promise.all([loadProductOptions(viewRoot, query), loadInquiries(viewRoot)]);
}
