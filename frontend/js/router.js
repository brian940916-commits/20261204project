const routes = new Map();

export function registerRoute(path, renderer) {
  routes.set(path, renderer);
}

export function parseHash() {
  const raw = window.location.hash || "#/products";
  const cleaned = raw.startsWith("#") ? raw.slice(1) : raw;
  const [pathPart, queryPart] = cleaned.split("?");
  const path = routes.has(pathPart) ? pathPart : "/products";
  const query = new URLSearchParams(queryPart || "");
  return { path, query };
}

export function navigate(path, queryString = "") {
  const target = queryString ? `#${path}?${queryString}` : `#${path}`;
  if (window.location.hash === target) {
    renderCurrentRoute();
  } else {
    window.location.hash = target;
  }
}

export async function renderCurrentRoute() {
  const { path, query } = parseHash();

  document.querySelectorAll(".nav-link[data-route]").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === path);
  });

  const viewRoot = document.getElementById("app-view");
  const renderer = routes.get(path);
  if (!viewRoot || !renderer) return;

  await renderer(viewRoot, query);
}

export function startRouter() {
  window.addEventListener("hashchange", renderCurrentRoute);
  if (!window.location.hash) {
    window.location.replace("#/products");
  }
  renderCurrentRoute();
}
