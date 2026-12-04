import {
  API_BASE,
  addDraftItem,
  clearDraftItems,
  escapeHtml,
  getDraftItems,
  removeDraftItem,
  showToast,
} from "../state.js";
import { navigate } from "../router.js";

let loadedProducts = [];

function renderDraftSection(root) {
  const listEl = root.querySelector("#draft-list");
  const clearBtn = root.querySelector("#btn-clear-draft");
  if (!listEl) return;

  const items = getDraftItems();
  if (clearBtn) {
    clearBtn.classList.toggle("hidden", items.length === 0);
  }

  if (!items.length) {
    listEl.innerHTML = '<li class="muted">尚未加入任何產品，點擊上方「加入暫存清單」即可跨頁保留。</li>';
    return;
  }

  listEl.innerHTML = items
    .map(
      (item, idx) => `
      <li class="draft-item">
        <div>
          <strong>#${idx + 1} [${escapeHtml(item.id)}] ${escapeHtml(item.name)}</strong>
          <span class="muted"> · 單價 NT$ ${Number(item.price).toLocaleString()} × ${item.qty}</span>
        </div>
        <div class="draft-item-actions">
          <button type="button" class="btn btn-primary btn-sm" data-inquiry-id="${escapeHtml(item.id)}" data-inquiry-qty="${item.qty}">
            帶入詢價單
          </button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-remove-id="${escapeHtml(item.id)}">
            移除
          </button>
        </div>
      </li>
    `
    )
    .join("");
}

async function fetchAndRenderProducts(root) {
  const category = root.querySelector("#category-select").value;
  const keyword = root.querySelector("#keyword-input").value.trim();

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = root.querySelector("#product-grid");
  grid.innerHTML = '<div class="loading-state">載入產品中...</div>';

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    loadedProducts = await res.json();

    if (!loadedProducts.length) {
      grid.innerHTML = '<p class="muted">找不到符合條件的產品。</p>';
      return;
    }

    grid.innerHTML = loadedProducts
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-thumb">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span>${escapeHtml(p.id)}</span>
              <span class="category-pill">${escapeHtml(p.category)}</span>
            </div>
            <h3>${escapeHtml(p.name)}</h3>
            <p class="product-specs">${escapeHtml(p.specs)}</p>
            <div class="product-price">NT$ ${Number(p.price).toLocaleString()}</div>
            <div class="product-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-add-id="${escapeHtml(p.id)}">
                加入暫存清單
              </button>
              <button type="button" class="btn btn-primary btn-sm" data-direct-inquiry="${escapeHtml(p.id)}">
                立即詢價
              </button>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p class="form-feedback error">載入產品失敗：${escapeHtml(err.message)}</p>`;
  }
}

export async function renderProductsView(viewRoot) {
  viewRoot.innerHTML = `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>Aero 新品規格與產品展示</h1>
          <p>瀏覽最新輕量辦公周邊、篩選分類並將品項加入詢價暫存清單。</p>
        </div>
      </div>

      <section class="card">
        <div class="filter-bar">
          <select id="category-select" aria-label="產品分類">
            <option value="全部">全部分類</option>
            <option value="輸入裝置">輸入裝置</option>
            <option value="簡報配件">簡報配件</option>
            <option value="儲存裝置">儲存裝置</option>
            <option value="音訊裝置">音訊裝置</option>
            <option value="電腦主機">電腦主機</option>
          </select>
          <input type="text" id="keyword-input" class="search-input" placeholder="輸入產品名稱、編號或規格關鍵字..." />
          <button type="button" id="btn-search" class="btn btn-primary">篩選</button>
        </div>

        <div id="product-grid" class="product-grid"></div>
      </section>

      <section class="card">
        <div class="card-title">
          <span>詢價暫存清單</span>
          <button type="button" id="btn-clear-draft" class="btn btn-ghost btn-sm hidden">清空清單</button>
        </div>
        <ul id="draft-list" class="draft-list"></ul>
      </section>
    </div>
  `;

  viewRoot.querySelector("#btn-search").addEventListener("click", () => fetchAndRenderProducts(viewRoot));
  viewRoot.querySelector("#category-select").addEventListener("change", () => fetchAndRenderProducts(viewRoot));
  viewRoot.querySelector("#keyword-input").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      fetchAndRenderProducts(viewRoot);
    }
  });

  viewRoot.querySelector("#product-grid").addEventListener("click", (event) => {
    const addBtn = event.target.closest("[data-add-id]");
    if (addBtn) {
      const product = loadedProducts.find((p) => p.id === addBtn.dataset.addId);
      if (product) {
        addDraftItem(product);
        renderDraftSection(viewRoot);
        showToast(`已加入暫存清單：${product.name}`, "success");
      }
      return;
    }

    const inquiryBtn = event.target.closest("[data-direct-inquiry]");
    if (inquiryBtn) {
      navigate("/inquiry", `product=${encodeURIComponent(inquiryBtn.dataset.directInquiry)}`);
    }
  });

  viewRoot.querySelector("#draft-list").addEventListener("click", (event) => {
    const removeBtn = event.target.closest("[data-remove-id]");
    if (removeBtn) {
      removeDraftItem(removeBtn.dataset.removeId);
      renderDraftSection(viewRoot);
      showToast("已從暫存清單移除", "info");
      return;
    }

    const inquiryBtn = event.target.closest("[data-inquiry-id]");
    if (inquiryBtn) {
      const id = inquiryBtn.dataset.inquiryId;
      const qty = inquiryBtn.dataset.inquiryQty || "1";
      navigate("/inquiry", `product=${encodeURIComponent(id)}&qty=${encodeURIComponent(qty)}`);
    }
  });

  viewRoot.querySelector("#btn-clear-draft").addEventListener("click", () => {
    clearDraftItems();
    renderDraftSection(viewRoot);
    showToast("已清空詢價暫存清單", "info");
  });

  renderDraftSection(viewRoot);
  await fetchAndRenderProducts(viewRoot);
}
