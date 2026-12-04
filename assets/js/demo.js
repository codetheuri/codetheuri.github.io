/* "Pull the plug": a small, honest model of an offline-first outbox.
   Sales are written locally first, queued with an idempotency key, sent one at a time,
   retried with exponential backoff, and de-duplicated by the (simulated) server.
   State lives in localStorage, so the queue survives a reload. */
(function () {
  "use strict";

  var root = document.getElementById("syncDemo");
  if (!root) return;

  var PRODUCTS = [
    { id: "bread", name: "Bread", price: 65 },
    { id: "milk", name: "Milk 500 ml", price: 60 },
    { id: "sugar", name: "Sugar 1 kg", price: 180 },
    { id: "rice", name: "Rice 2 kg", price: 340 },
    { id: "soap", name: "Bar soap", price: 120 },
    { id: "airtime", name: "Airtime", price: 100 }
  ];
  var STORE = "salio-demo-v1";
  var LEG_MS = 650; // one-way trip
  var MAX_BACKOFF = 8000;
  var LOG_SIZE = 6;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function $(id) { return document.getElementById(id); }
  var el = {
    products: $("demoProducts"), cart: $("demoCart"), clear: $("demoClear"), charge: $("demoCharge"),
    toast: $("demoToast"), devTotal: $("demoDevTotal"), wire: $("demoWire"), outbox: $("demoOutbox"),
    outCount: $("demoOutCount"), log: $("demoLog"), srvTotal: $("demoSrvTotal"), dupes: $("demoDupes"),
    status: $("demoStatus"), netInd: $("demoNetInd"), rush: $("demoRush"), reset: $("demoReset")
  };

  var state = load();
  var cart = {};
  var inflight = null;
  var gen = 0; // bumps on reset so callbacks from an old run do nothing
  var timer = null;

  function fresh() {
    return { seq: 0, net: "online", sales: [], outbox: [], server: { keys: {}, count: 0, total: 0, dupes: 0, log: [] } };
  }

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE));
      if (s && s.server && Array.isArray(s.outbox)) {
        // A request that was in flight when the page closed never got an answer: queue it again.
        s.outbox.forEach(function (o) { if (o.status === "sending") { o.status = "queued"; o.next = 0; } });
        s.outbox = s.outbox.filter(function (o) { return o.status !== "synced"; });
        return s;
      }
    } catch (e) { /* storage blocked or corrupt: start clean */ }
    return fresh();
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function kes(n) { return "KES " + n.toLocaleString("en-US"); }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function key() { return Math.random().toString(16).slice(2, 6); }
  function pending() { return state.outbox.filter(function (o) { return o.status !== "synced"; }); }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function after(ms, fn) {
    var g = gen;
    setTimeout(function () { if (g === gen) fn(); }, ms);
  }

  /* ---------- Announcements (one live region, discrete events only) ---------- */

  function summary() {
    var p = pending().length;
    if (!p) return state.sales.length ? "All sales synced. Phone and server match." : "Tap a product to start a sale.";
    if (state.net === "offline") return plural(p, "sale") + " waiting for the network.";
    return plural(p, "sale") + " syncing" + (state.net === "flaky" ? " over a flaky network." : ".");
  }

  function announce(prefix) {
    el.status.textContent = (prefix ? prefix + " " : "") + summary();
    el.status.classList.toggle("is-ok", !pending().length && state.sales.length > 0);
  }

  var toastTimer;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove("is-on"); }, 1800);
  }

  /* ---------- Phone ---------- */

  function renderProducts() {
    PRODUCTS.forEach(function (p) {
      var b = h("button", "product");
      b.type = "button";
      b.setAttribute("aria-label", "Add " + p.name + ", " + kes(p.price));
      b.appendChild(h("span", "product-name", p.name));
      b.appendChild(h("span", "product-price", kes(p.price)));
      b.addEventListener("click", function () { add(p.id); });
      el.products.appendChild(b);
    });
  }

  function add(id) {
    cart[id] = (cart[id] || 0) + 1;
    renderCart();
  }

  function cartLines() {
    return PRODUCTS.filter(function (p) { return cart[p.id]; }).map(function (p) {
      return { p: p, qty: cart[p.id], sum: p.price * cart[p.id] };
    });
  }

  function renderCart() {
    var lines = cartLines();
    var total = lines.reduce(function (a, l) { return a + l.sum; }, 0);
    el.cart.textContent = "";
    if (!lines.length) el.cart.appendChild(h("li", "cart-empty", "No items yet"));
    lines.forEach(function (l) {
      var li = h("li");
      li.appendChild(h("span", null, l.qty + " × " + l.p.name));
      li.appendChild(h("span", "cart-sum", l.sum.toLocaleString("en-US")));
      el.cart.appendChild(li);
    });
    el.clear.hidden = !lines.length;
    el.charge.disabled = !lines.length;
    el.charge.textContent = lines.length ? "Charge " + kes(total) : "Charge";
  }

  function charge(silent) {
    var lines = cartLines();
    if (!lines.length) return;
    var total = lines.reduce(function (a, l) { return a + l.sum; }, 0);
    state.seq += 1;
    var id = "S-" + String(state.seq).padStart(4, "0");
    state.sales.push({ id: id, total: total });
    state.outbox.push({ id: id, key: key(), total: total, attempts: 0, next: 0, status: "queued" });
    cart = {};
    save();
    renderCart();
    renderTotals();
    renderOutbox();
    toast("Saved on this phone · " + id);
    if (!silent) announce(id + " saved on the phone.");
    kick();
  }

  /* ---------- Sync engine ---------- */

  function kick() {
    if (!timer) timer = setInterval(tick, 200);
    tick();
  }

  function tick() {
    var now = Date.now();
    renderCountdowns(now);
    var waiting = pending();
    if (!waiting.length || (state.net === "offline" && !inflight)) {
      clearInterval(timer);
      timer = null;
      return;
    }
    if (inflight || state.net === "offline") return;
    for (var i = 0; i < waiting.length; i++) {
      if (waiting[i].next <= now) { send(waiting[i]); return; }
    }
  }

  function send(item) {
    inflight = item;
    item.status = "sending";
    item.attempts += 1;
    renderOutbox();

    // Flaky network: some requests never arrive, some arrive but the reply is lost.
    var r = Math.random();
    var outcome = state.net === "flaky" ? (r < 0.45 ? "ok" : r < 0.72 ? "lost-request" : "lost-reply") : "ok";
    var leg = reduceMotion.matches ? 300 : LEG_MS;

    packet(item.id, "out", outcome === "lost-request", leg);
    after(leg, function () {
      if (state.net === "offline") outcome = "lost-request"; // cable pulled mid-flight
      if (outcome === "lost-request") return fail(item, "no response");
      var created = receive(item);
      packet(created ? "201" : "200", "back", outcome === "lost-reply", leg);
      after(leg, function () {
        if (state.net === "offline" || outcome === "lost-reply") return fail(item, "reply lost");
        succeed(item);
      });
    });
  }

  // The server stores a sale once per idempotency key.
  function receive(item) {
    var s = state.server;
    if (s.keys[item.key]) {
      s.dupes += 1;
      s.log.unshift({ t: "dup", id: item.id });
    } else {
      s.keys[item.key] = 1;
      s.count += 1;
      s.total += item.total;
      s.log.unshift({ t: "ok", id: item.id, total: item.total });
    }
    s.log = s.log.slice(0, LOG_SIZE);
    save();
    renderServer();
    return s.log[0].t === "ok";
  }

  function fail(item, why) {
    var backoff = Math.min(MAX_BACKOFF, 1000 * Math.pow(2, item.attempts - 1));
    item.status = "retry";
    item.why = why;
    item.next = Date.now() + backoff + Math.floor(Math.random() * 300);
    inflight = null;
    save();
    renderOutbox();
  }

  function succeed(item) {
    item.status = "synced";
    inflight = null;
    save();
    renderOutbox();
    after(900, function () {
      state.outbox = state.outbox.filter(function (o) { return o !== item; });
      save();
      renderOutbox();
      if (!pending().length) announce();
    });
  }

  function packet(label, dir, drop, ms) {
    if (reduceMotion.matches) return;
    var line = el.wire.querySelector(".wire-line");
    var p = h("span", "packet" + (dir === "back" ? " packet--ack" : ""), label);
    line.appendChild(p);
    var span = Math.max(0, line.clientWidth - p.offsetWidth);
    var from = dir === "out" ? 0 : span;
    var to = dir === "out" ? span : 0;
    var mid = (from + to) / 2;
    var frames = drop
      ? [
          { transform: "translate(" + from + "px, -50%)", opacity: 1 },
          { transform: "translate(" + mid + "px, -50%)", opacity: 1, offset: 0.55 },
          { transform: "translate(" + mid + "px, 60%)", opacity: 0 }
        ]
      : [{ transform: "translate(" + from + "px, -50%)" }, { transform: "translate(" + to + "px, -50%)" }];
    var a = p.animate(frames, { duration: ms, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" });
    a.onfinish = function () { p.remove(); };
  }

  /* ---------- Rendering ---------- */

  function stateText(o, now) {
    if (o.status === "synced") return "synced";
    if (o.status === "sending") return o.attempts > 1 ? "sending, try " + o.attempts : "sending";
    if (state.net === "offline") return "waiting for network";
    if (o.status === "retry") {
      var s = Math.max(0, Math.ceil((o.next - now) / 1000));
      return o.why + " · retry in " + s + "s";
    }
    return "queued";
  }

  function renderOutbox() {
    var now = Date.now();
    el.outbox.textContent = "";
    var p = pending().length;
    el.outCount.textContent = p ? "(" + p + ")" : "";
    renderMatch();
    if (!state.outbox.length) {
      el.outbox.appendChild(h("li", "outbox-empty", "Empty. Sales wait here until the server confirms them."));
      return;
    }
    state.outbox.forEach(function (o) {
      var idle = state.net === "offline" && (o.status === "queued" || o.status === "retry");
      var li = h("li", "ob ob--" + (idle ? "waiting" : o.status));
      var idc = h("span", "ob-id", o.id);
      idc.appendChild(h("small", null, "key " + o.key));
      li.appendChild(idc);
      li.appendChild(h("span", "ob-amt", kes(o.total)));
      var st = h("span", "ob-state", stateText(o, now));
      st.dataset.id = o.id;
      li.appendChild(st);
      el.outbox.appendChild(li);
    });
  }

  function renderCountdowns(now) {
    state.outbox.forEach(function (o) {
      var n = el.outbox.querySelector('.ob-state[data-id="' + o.id + '"]');
      if (n) n.textContent = stateText(o, now);
    });
  }

  function renderServer() {
    var s = state.server;
    el.log.textContent = "";
    if (!s.log.length) el.log.appendChild(h("li", "log-empty", "No requests yet."));
    s.log.forEach(function (e, i) {
      var li = h("li", "log log--" + e.t + (i === 0 ? " is-new" : ""));
      li.appendChild(h("span", "log-code", e.t === "ok" ? "201" : "200"));
      li.appendChild(h("span", null, e.t === "ok" ? e.id + " stored" : e.id + " duplicate, ignored"));
      if (e.total) li.appendChild(h("span", "log-amt", e.total.toLocaleString("en-US")));
      el.log.appendChild(li);
    });
    el.srvTotal.textContent = plural(s.count, "sale") + " · " + kes(s.total);
    el.dupes.textContent = s.dupes;
    renderMatch();
  }

  function renderTotals() {
    var total = state.sales.reduce(function (a, x) { return a + x.total; }, 0);
    el.devTotal.textContent = plural(state.sales.length, "sale") + " · " + kes(total);
    renderMatch();
  }

  function renderMatch() {
    var match = state.sales.length > 0 && !pending().length && state.server.count === state.sales.length;
    root.classList.toggle("is-matched", match);
  }

  function renderNet() {
    var label = { online: "Online", flaky: "Flaky", offline: "Offline" }[state.net];
    el.netInd.className = "net-ind net-ind--" + state.net;
    el.netInd.lastElementChild.textContent = label;
    el.wire.className = "wire wire--" + state.net;
    root.querySelectorAll('input[name="demoNet"]').forEach(function (r) { r.checked = r.value === state.net; });
  }

  function renderAll() {
    renderNet();
    renderCart();
    renderTotals();
    renderOutbox();
    renderServer();
    announce();
  }

  /* ---------- Controls ---------- */

  root.querySelectorAll('input[name="demoNet"]').forEach(function (r) {
    r.addEventListener("change", function () {
      if (!r.checked) return;
      state.net = r.value;
      // Coming back online flushes the queue straight away instead of waiting out the backoff.
      if (state.net !== "offline") state.outbox.forEach(function (o) { if (o.status !== "sending") o.next = 0; });
      save();
      renderNet();
      renderOutbox();
      announce(state.net === "offline" ? "Network off. Sales still save on the phone." : state.net === "flaky" ? "Network is flaky." : "Back online.");
      kick();
    });
  });

  el.charge.addEventListener("click", function () { charge(false); });
  el.clear.addEventListener("click", function () { cart = {}; renderCart(); });

  el.rush.addEventListener("click", function () {
    el.rush.disabled = true;
    var n = 0;
    var g = gen;
    (function ring() {
      if (g !== gen) { el.rush.disabled = false; return; }
      var items = 1 + Math.floor(Math.random() * 3);
      for (var i = 0; i < items; i++) add(PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)].id);
      charge(true);
      if (++n < 5) setTimeout(ring, 380);
      else { el.rush.disabled = false; announce("5 sales rung up."); }
    })();
  });

  el.reset.addEventListener("click", function () {
    gen += 1;
    clearInterval(timer);
    timer = null;
    inflight = null;
    cart = {};
    var net = state.net;
    state = fresh();
    state.net = net;
    el.wire.querySelectorAll(".packet").forEach(function (p) { p.remove(); });
    save();
    renderAll();
  });

  renderProducts();
  renderAll();
  if (pending().length) kick();
})();
