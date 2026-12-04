(() => {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = { data: null, productId: "moyin", filter: "全部" };

  function sourceLink(src, className = "link-arrow") {
    if (!src) return "";
    if (src.status === "live") {
      return `<a class="${className}" href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.label)} <span>↗</span></a>`;
    }
    return `<span class="source-pending" title="商店认证中，认证通过后开放">${esc(src.label)} · 认证中</span>`;
  }

  function primaryDownload(product) {
    const links = product.links || {};
    const live = Object.values(links).find((x) => x && x.status === "live");
    if (!live) return `<span class="source-pending">开发中</span>`;
    return `<a class="btn btn-solid btn-small" href="${esc(live.url)}" target="_blank" rel="noopener">下载${esc(product.name)} <span>↗</span></a>`;
  }

  function productCard(p) {
    const tags = (p.tags || []).map((t) => `<li>${esc(t)}</li>`).join("");
    if (p.flagship) {
      const features = (p.features || []).map((f) => `<article class="feature"><b>${esc(f.title)}</b><p>${esc(f.desc)}</p></article>`).join("");
      const details = (p.detail || []).map((d) => `<li>${esc(d)}</li>`).join("");
      return `<article class="product flagship" id="product-${esc(p.id)}">
        <div class="product-main">
          <div class="product-top"><span class="product-kicker"><i>01</i> ${esc(p.badge)}</span><span class="live-pill">LIVE</span></div>
          <h3>${esc(p.name)} <small>${esc(p.latin)}</small></h3>
          <p class="product-position">${esc(p.positioning)}</p>
          <p class="product-desc">${esc(p.summary)}</p>
          <ul class="tags">${tags}</ul>
          <div class="feature-grid">${features}</div>
          <div class="product-actions">
            <button class="btn btn-ghost btn-small" type="button" data-toggle-detail="${esc(p.id)}" aria-expanded="false">了解${esc(p.name)} <span>↓</span></button>
            ${primaryDownload(p)}
          </div>
          <div class="product-sources">
            ${sourceLink((p.links || {}).store)}
            ${sourceLink((p.links || {}).github)}
            ${sourceLink((p.links || {}).gitee)}
            ${sourceLink((p.links || {}).web)}
          </div>
          <div class="product-detail" id="detail-${esc(p.id)}" hidden><ul>${details}</ul></div>
        </div>
        <div class="product-visual">
          <a class="product-shot" href="https://moyin.moyitech.top" target="_blank" rel="noopener" aria-label="打开墨引网页版">
            <img src="assets/moyin-shelf.jpg" alt="墨引书架界面" loading="lazy" />
            <span class="shot-badge">LOCAL FIRST</span>
            <span class="shot-cta">查看网页版 ↗</span>
          </a>
        </div>
      </article>`;
    }
    return `<article class="product future">
      <div class="future-glow"></div>
      <div class="product-top"><span class="product-kicker">${esc(p.badge)}</span><span class="pending-pill">SOON</span></div>
      <h3>${esc(p.name)} <small>${esc(p.latin)}</small></h3>
      <p class="product-position">${esc(p.positioning)}</p>
      <p class="product-desc">${esc(p.summary)}</p>
      <ul class="tags">${tags}</ul>
      <div class="future-line"></div>
      <span class="future-note">STAY TUNED / 敬请期待</span>
    </article>`;
  }

  function renderProducts() {
    const grid = $("#product-grid");
    if (!grid || !state.data) return;
    grid.innerHTML = state.data.products.map(productCard).join("");
    $$("[data-toggle-detail]").forEach((btn) => btn.addEventListener("click", () => {
      const detail = document.getElementById("detail-" + btn.dataset.toggleDetail);
      if (!detail) return;
      const open = detail.hidden;
      detail.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.innerHTML = (open ? "收起" : "了解" + (state.data.products.find((p) => p.id === btn.dataset.toggleDetail) || {}).name) + ' <span>' + (open ? "↑" : "↓") + "</span>";
    }));
  }

  function renderChangelogSelect() {
    const select = $("#changelog-product");
    if (!select || !state.data) return;
    const ids = [...new Set(state.data.changelog.map((x) => x.productId))];
    select.innerHTML = ids.map((id) => {
      const p = state.data.products.find((x) => x.id === id) || { name: id };
      return `<option value="${esc(id)}">${esc(p.name)}</option>`;
    }).join("");
    select.value = state.productId;
    select.addEventListener("change", () => { state.productId = select.value; renderChangelog(); });
  }

  function renderFilters() {
    const row = $("#changelog-filters");
    if (!row) return;
    const cats = ["全部", ...new Set(state.data.changelog.flatMap((x) => x.categories || []))];
    row.innerHTML = cats.map((c) => `<button class="filter${c === state.filter ? " active" : ""}" type="button" data-filter="${esc(c)}">${esc(c)}</button>`).join("");
    $$("[data-filter]", row).forEach((b) => b.addEventListener("click", () => {
      state.filter = b.dataset.filter;
      renderFilters();
      renderChangelog();
    }));
  }

  function renderChangelog() {
    const list = $("#changelog-list");
    if (!list || !state.data) return;
    const rows = state.data.changelog
      .filter((x) => x.productId === state.productId)
      .filter((x) => state.filter === "全部" || (x.categories || []).includes(state.filter));
    if (!rows.length) {
      list.innerHTML = `<li class="empty-log">暂时没有符合筛选的记录。</li>`;
      return;
    }
    list.innerHTML = rows.map((x, i) => `<li>
      <div class="log-meta"><time>${esc(x.version)}</time><span>${esc(x.date)}</span></div>
      <div class="log-main"><strong>${esc(x.title)}</strong><p>${esc(x.version)} · ${(x.categories || []).map(esc).join(" / ")}</p>
        <ul>${(x.items || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>
      <span class="tag">${i === 0 ? "LATEST" : (x.categories || [])[0] || "LOG"}</span>
    </li>`).join("");
  }

  function applyHero() {
    const h = state.data.hero;
    $("#hero-eyebrow").innerHTML = '<span class="dot"></span> ' + esc(h.eyebrow);
    $("#hero-title").innerHTML = esc(h.title)
      .replace("真正属于创作者", "真正属于<br><em>创作者")
      .replace("的生产力工具。", "的生产力工具。</em>");
    $("#hero-sub").textContent = h.subtitle;
  }

  async function load() {
    try {
      const res = await fetch("./products.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("products.json 加载失败");
      state.data = await res.json();
      state.productId = state.data.changelog[0] ? state.data.changelog[0].productId : (state.data.products[0] || {}).id;
      applyHero();
      renderProducts();
      renderChangelogSelect();
      renderFilters();
      renderChangelog();
    } catch (err) {
      const grid = $("#product-grid");
      if (grid) grid.innerHTML = `<div class="site-error">产品数据加载失败：${esc(err.message)}</div>`;
    }
  }

  function bindNav() {
    const menu = $(".nav-menu");
    const links = $(".nav-links");
    if (menu && links) {
      menu.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        menu.setAttribute("aria-expanded", String(open));
      });
      $$(".nav-links a").forEach((a) => a.addEventListener("click", () => {
        links.classList.remove("open");
        menu.setAttribute("aria-expanded", "false");
      }));
    }
    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  }

  function bindCopy() {
    const toast = $("#toast");
    let timer = null;
    function show(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove("show"), 1800);
    }
    $$("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); show("邮箱已复制"); }
      catch { show(btn.dataset.copy); }
    }));
  }

  bindNav();
  bindCopy();
  load();
})();
