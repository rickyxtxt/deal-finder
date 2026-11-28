// DealHunt app logic: renders window.DEALS (from deals.js), wires up live
// search, category / store / discount filters, sorting, the hero spotlight
// and a per-deal detail modal. Everything runs locally; no network calls.
(function () {
  "use strict";

  var deals = (window.DEALS || []).slice();

  // ---------- helpers ----------
  function money(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function pct(deal) {
    return Math.round((1 - deal.price / deal.usualPrice) * 100);
  }
  function saving(deal) {
    return Math.round((deal.usualPrice - deal.price) * 100) / 100;
  }
  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function byId(id) {
    for (var i = 0; i < deals.length; i++) if (deals[i].id === id) return deals[i];
    return null;
  }

  // Deal-quality signal: how strong the verified cut is, with a plain reason.
  function quality(deal) {
    var p = pct(deal);
    if (p >= 40) {
      return { key: "hot", tag: "HOT DEAL", reason: "Saves " + money(saving(deal)) + " versus the usual price — one of the deepest verified cuts in this list." };
    }
    if (p >= 30) {
      return { key: "great", tag: "GREAT", reason: p + "% below the usual price — a genuinely strong Black Friday cut, not a token markdown." };
    }
    if (p >= 20) {
      return { key: "good", tag: "GOOD", reason: "A solid " + p + "% off the usual price, worth taking before the weekend sales end." };
    }
    return { key: "ok", tag: "OK", reason: "Only " + p + "% off, but still a real saving of " + money(saving(deal)) + " versus the usual price." };
  }

  // Inline SVG art per category (stroke icons, no external images).
  var ART = {
    "TVs & Home Theater": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="12.5" rx="1.5"/><path d="M9 20.5h6M12 17v3.5"/></svg>',
    "Headphones & Audio": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14.5" width="4" height="6" rx="1.6"/><rect x="17" y="14.5" width="4" height="6" rx="1.6"/></svg>',
    "Phones & Tablets": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.8 18.8h2.4"/></svg>',
    "Gaming": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8h11a5 5 0 0 1 5 5c0 2.8-2.2 5-4.9 5-1.5 0-2.6-.6-3.6-1.7H10C9 17.4 7.9 18 6.4 18 3.7 18 1.5 15.8 1.5 13a5 5 0 0 1 5-5Z"/><path d="M7.5 11v4M5.5 13h4"/><circle cx="16" cy="11.6" r="0.9" fill="currentColor" stroke="none"/><circle cx="18.2" cy="14" r="0.9" fill="currentColor" stroke="none"/></svg>',
    "Smart Home": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11 12 3.8 20.5 11"/><path d="M5.5 9.8V20h13V9.8"/><path d="M9.2 14.6a4 4 0 0 1 5.6 0M7.4 12.4a7.2 7.2 0 0 1 9.2 0"/><circle cx="12" cy="17.4" r="1" fill="currentColor" stroke="none"/></svg>',
    "Laptops & Computers": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4.5" width="14" height="10" rx="1.2"/><path d="M2.8 18.5h18.4l-1.7 2H4.5Z"/></svg>',
    "Wearables": '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="11" height="11" rx="3"/><path d="M9.5 6.5 10.2 2.8h3.6l.7 3.7M9.5 17.5l.7 3.7h3.6l.7-3.7"/><path d="M12 9.8v2.4l1.8 1.2"/></svg>'
  };
  function art(category, size) {
    var svg = ART[category] || ART["Smart Home"];
    if (size) svg = svg.replace('width="34" height="34"', 'width="' + size + '" height="' + size + '"');
    return svg;
  }

  // ---------- header stats ----------
  function renderStats() {
    var stores = {};
    var totalPct = 0;
    var biggest = 0;
    deals.forEach(function (d) {
      stores[d.store] = true;
      totalPct += pct(d);
      if (saving(d) > biggest) biggest = saving(d);
    });
    var avg = deals.length ? Math.round(totalPct / deals.length) : 0;
    var cells = [
      [String(deals.length), "deals tracked"],
      [String(Object.keys(stores).length), "stores"],
      [avg + "%", "average discount"],
      [money(biggest), "biggest saving"],
      ["Nov 28, 2026", "prices checked"]
    ];
    document.getElementById("stats").innerHTML = cells.map(function (c) {
      return '<div class="stat"><b>' + esc(c[0]) + "</b><span>" + esc(c[1]) + "</span></div>";
    }).join("");
  }

  // ---------- hero spotlight (biggest dollar saving) ----------
  function renderHero() {
    var best = deals.slice().sort(function (a, b) { return saving(b) - saving(a); })[0];
    if (!best) return;
    var q = quality(best);
    document.getElementById("hero").innerHTML =
      '<div class="hero-card">' +
        '<div class="hero-art">' + art(best.category, 92) + "</div>" +
        "<div>" +
          '<p class="hero-kicker">Top deal · saves the most money</p>' +
          '<h2 class="hero-title">' + esc(best.product) + "</h2>" +
          '<p class="hero-meta">at <b>' + esc(best.store) + "</b> · " + esc(best.category) +
            " · " + '<span class="signal-tag ' + q.key + '">' + q.tag + "</span></p>" +
          '<div class="hero-cta"><button class="btn" type="button" data-open="' + esc(best.id) + '">See this deal</button></div>' +
        "</div>" +
        '<div class="hero-price">' +
          '<span class="now">' + money(best.price) + "</span>" +
          '<span class="was">' + money(best.usualPrice) + "</span>" +
          '<span class="save">Save ' + money(saving(best)) + " (" + pct(best) + "% off)</span>" +
        "</div>" +
      "</div>";
  }

  // ---------- filters ----------
  var state = { q: "", category: "all", store: "all", minDiscount: 0, sort: "discount" };

  function fillSelect(select, values, allLabel) {
    var html = '<option value="all">' + esc(allLabel) + "</option>";
    values.forEach(function (v) { html += '<option value="' + esc(v) + '">' + esc(v) + "</option>"; });
    select.innerHTML = html;
  }

  function visibleDeals() {
    var q = state.q.trim().toLowerCase();
    var list = deals.filter(function (d) {
      if (state.category !== "all" && d.category !== state.category) return false;
      if (state.store !== "all" && d.store !== state.store) return false;
      if (pct(d) < state.minDiscount) return false;
      if (q && (d.product + " " + d.store + " " + d.category).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var sorters = {
      "discount": function (a, b) { return pct(b) - pct(a) || saving(b) - saving(a); },
      "saving": function (a, b) { return saving(b) - saving(a); },
      "price-asc": function (a, b) { return a.price - b.price; },
      "price-desc": function (a, b) { return b.price - a.price; }
    };
    return list.sort(sorters[state.sort] || sorters.discount);
  }

  function cardHtml(d) {
    var q = quality(d);
    return '<article class="card" tabindex="0" data-open="' + esc(d.id) + '" aria-label="' + esc(d.product) + '">' +
      '<div class="card-top">' +
        '<span class="card-art">' + art(d.category) + "</span>" +
        '<span class="pct-badge">-' + pct(d) + "%</span>" +
      "</div>" +
      "<h3>" + esc(d.product) + "</h3>" +
      '<p class="store-line">at <b>' + esc(d.store) + "</b> · " + esc(d.category) + "</p>" +
      '<div class="price-row"><span class="price-now">' + money(d.price) + '</span><span class="price-was">' + money(d.usualPrice) + "</span></div>" +
      '<p class="save-line">You save ' + money(saving(d)) + "</p>" +
      '<div class="signal"><span class="signal-tag ' + q.key + '">' + q.tag + '</span><p>' + esc(q.reason) + "</p></div>" +
      '<p class="checked-line">Price checked ' + esc(d.checkedAt) + "</p>" +
      '<span class="details-hint">View details →</span>' +
    "</article>";
  }

  function renderGrid() {
    var list = visibleDeals();
    document.getElementById("grid").innerHTML = list.map(cardHtml).join("");
    document.getElementById("empty").hidden = list.length > 0;
    document.getElementById("result-count").innerHTML =
      "Showing <b>" + list.length + "</b> of <b>" + deals.length + "</b> hand-checked deals";
  }

  // ---------- detail modal ----------
  var backdrop = document.getElementById("modal-backdrop");
  var modal = document.getElementById("modal");
  var lastFocus = null;

  function openDeal(id, pushHash) {
    var d = byId(id);
    if (!d) return;
    var q = quality(d);
    lastFocus = document.activeElement;
    modal.innerHTML =
      '<div class="modal-head"><h2 id="modal-title">' + esc(d.product) + '</h2>' +
      '<button class="modal-close" type="button" data-close aria-label="Close">✕</button></div>' +
      '<div class="modal-art">' + art(d.category, 64) + "</div>" +
      '<div class="signal"><span class="signal-tag ' + q.key + '">' + q.tag + '</span><p>' + esc(q.reason) + "</p></div>" +
      "<dl>" +
        "<dt>Store</dt><dd>" + esc(d.store) + "</dd>" +
        "<dt>Category</dt><dd>" + esc(d.category) + "</dd>" +
        "<dt>Sale price</dt><dd>" + money(d.price) + "</dd>" +
        "<dt>Usual price</dt><dd>" + money(d.usualPrice) + "</dd>" +
        "<dt>You save</dt><dd>" + money(saving(d)) + " (" + pct(d) + "% off)</dd>" +
        "<dt>Price checked</dt><dd>" + esc(d.checkedAt) + "</dd>" +
        "<dt>Source</dt><dd>" + esc(d.source) + "</dd>" +
      "</dl>" +
      '<div class="bar" aria-hidden="true"><i style="width:' + pct(d) + '%"></i></div>' +
      '<p class="checked-line">The filled bar shows the discount depth: ' + pct(d) + "% off the usual price.</p>" +
      '<div class="modal-actions">' +
        '<a class="btn" href="' + esc(d.url) + '" target="_blank" rel="noopener">See it at ' + esc(d.store) + "</a>" +
        '<button class="btn btn-ghost" type="button" data-close>Keep browsing</button>' +
      "</div>" +
      '<p class="fineprint">DealHunt is independent of the stores listed. Prices and availability can change after the check time shown; the store page has the final price.</p>';
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = modal.querySelector("[data-close]");
    if (closeBtn) closeBtn.focus();
    if (pushHash !== false) {
      try { history.replaceState(null, "", "#" + d.id); } catch (e) { /* file:// safety */ }
    }
  }

  function closeDeal() {
    backdrop.hidden = true;
    document.body.style.overflow = "";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- wiring ----------
  function init() {
    renderStats();
    renderHero();
    var categories = [];
    var stores = [];
    deals.forEach(function (d) {
      if (categories.indexOf(d.category) === -1) categories.push(d.category);
      if (stores.indexOf(d.store) === -1) stores.push(d.store);
    });
    fillSelect(document.getElementById("filter-category"), categories.sort(), "All categories");
    fillSelect(document.getElementById("filter-store"), stores.sort(), "All stores");
    renderGrid();

    document.getElementById("search").addEventListener("input", function (e) {
      state.q = e.target.value;
      renderGrid();
    });
    document.getElementById("filter-category").addEventListener("change", function (e) {
      state.category = e.target.value;
      renderGrid();
    });
    document.getElementById("filter-store").addEventListener("change", function (e) {
      state.store = e.target.value;
      renderGrid();
    });
    document.getElementById("filter-discount").addEventListener("change", function (e) {
      state.minDiscount = Number(e.target.value) || 0;
      renderGrid();
    });
    document.getElementById("sort").addEventListener("change", function (e) {
      state.sort = e.target.value;
      renderGrid();
    });

    document.addEventListener("click", function (e) {
      var opener = e.target.closest ? e.target.closest("[data-open]") : null;
      if (opener) { openDeal(opener.getAttribute("data-open")); return; }
      if (e.target.closest && e.target.closest("[data-close]")) { closeDeal(); return; }
      if (e.target === backdrop) closeDeal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !backdrop.hidden) closeDeal();
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("card")) {
        e.preventDefault();
        openDeal(e.target.getAttribute("data-open"));
      }
    });

    if (location.hash && location.hash.length > 1) {
      openDeal(location.hash.slice(1), false);
    }
  }

  init();
})();
