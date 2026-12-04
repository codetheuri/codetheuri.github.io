(function () {
  "use strict";

  var P = window.PROFILE || { work: [], experience: [], skills: [], education: [] };
  var root = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  var CATEGORIES = [
    { id: "all", label: "All" },
    { id: "system", label: "Systems" },
    { id: "website", label: "Websites" },
    { id: "product", label: "Products" },
    { id: "open-source", label: "Open source" }
  ];

  /* ---------- tiny DOM helper ---------- */

  function h(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] == null || attrs[k] === false) continue;
        if (k === "class") node.className = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      }
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function hostOf(url) {
    try {
      return new URL(url).host.replace(/^www\./, "");
    } catch (e) {
      return url;
    }
  }

  function linkLabel(item) {
    if (item.url) return "Visit " + hostOf(item.url);
    return "Source on " + item.repo.replace(/^https?:\/\/(www\.)?/, "");
  }

  function linkOf(item) {
    return item.url || item.repo || null;
  }

  /* ---------- Theme ---------- */

  function currentTheme() {
    return root.dataset.theme || (darkQuery.matches ? "dark" : "light");
  }

  function setTheme(next) {
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
    syncToggle();
    document.dispatchEvent(new Event("themechange"));
  }

  function toggleTheme() {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  }

  function syncToggle() {
    var btn = document.getElementById("themeToggle");
    if (btn) btn.setAttribute("aria-label", "Switch to " + (currentTheme() === "dark" ? "light" : "dark") + " theme");
  }

  function initTheme() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    syncToggle();
    btn.addEventListener("click", toggleTheme);
    darkQuery.addEventListener("change", function () {
      syncToggle();
      document.dispatchEvent(new Event("themechange"));
    });
  }

  /* ---------- Small bits ---------- */

  function initYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function initClock() {
    var el = document.getElementById("localTime");
    if (!el) return;
    var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: P.timezone || "Africa/Nairobi" });
    function tick() {
      var now = new Date();
      el.textContent = fmt.format(now);
      el.dateTime = now.toISOString();
    }
    tick();
    setInterval(tick, 30000);
  }

  function copyEmail(btn) {
    var email = P.email;
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function () {
        btn.textContent = old;
      }, 1600);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(email).then(done, function () {});
  }

  function initCopy() {
    var btn = document.getElementById("copyEmail");
    if (btn) btn.addEventListener("click", function () { copyEmail(btn); });
  }

  /* ---------- Building (featured) ---------- */

  function browserFrame(item, eager) {
    return h("a", { class: "frame", href: item.url, tabindex: "-1", "aria-hidden": "true" }, [
      h("span", { class: "frame-bar" }, [
        h("span", { class: "frame-dots" }, [h("i"), h("i"), h("i")]),
        h("span", { class: "frame-url", text: hostOf(item.url) })
      ]),
      h("img", { src: item.image, alt: "", width: "1200", height: "750", loading: eager ? "eager" : "lazy", decoding: "async" })
    ]);
  }

  function metricsList(item, cls) {
    if (!item.metrics || !item.metrics.length) return null;
    return h("dl", { class: cls || "metrics" }, item.metrics.map(function (m) {
      return h("div", null, [h("dt", { text: m.label }), h("dd", { text: m.value })]);
    }));
  }

  // For products without a public screenshot: a panel of real numbers and modules
  function metricsFrame(item) {
    return h("div", { class: "frame frame--metrics" }, [
      h("span", { class: "frame-bar", "aria-hidden": "true" }, [
        h("span", { class: "frame-dots" }, [h("i"), h("i"), h("i")]),
        h("span", { class: "frame-url", text: item.slug + " · " + item.status.toLowerCase() })
      ]),
      h("div", { class: "mf-body" }, [
        h("p", { class: "mf-tenant" }, [h("span", { class: "status-dot", "aria-hidden": "true" }), item.client]),
        metricsList(item, "mf-metrics"),
        item.modules ? h("ul", { class: "mf-modules", "aria-label": "Modules" }, item.modules.map(function (m) { return h("li", { text: m }); })) : null
      ])
    ]);
  }

  function stackList(stack, cls) {
    return h("ul", { class: cls || "stack", "aria-label": "Built with" }, (stack || []).map(function (s) { return h("li", { text: s }); }));
  }

  function renderVentures() {
    var mount = document.getElementById("ventures");
    if (!mount) return;

    var featured = P.work.filter(function (w) { return w.featured; });
    featured.forEach(function (item, i) {
      var link = linkOf(item);
      mount.appendChild(
        h("article", { class: "venture" + (i % 2 ? " venture--flip" : "") }, [
          item.image ? browserFrame(item, i === 0) : metricsFrame(item),
          h("div", { class: "venture-body" }, [
            h("p", { class: "venture-kicker" }, [item.client, h("span", { class: "sep", "aria-hidden": "true", text: "/" }), item.status]),
            h("h3", null, [h("a", { href: link, text: item.name })]),
            h("p", { class: "venture-summary", text: item.summary }),
            item.image ? metricsList(item) : null,
            item.highlights
              ? h("ul", { class: "ticks" }, item.highlights.map(function (t) { return h("li", { text: t }); }))
              : null,
            stackList(item.stack),
            h("p", { class: "venture-link" }, [h("a", { href: link }, [linkLabel(item) + " ", h("span", { "aria-hidden": "true", text: "↗" })])])
          ])
        ])
      );
    });

    var others = P.work.filter(function (w) { return w.category === "product" && !w.featured; });
    if (others.length) {
      mount.appendChild(
        h("ul", { class: "mini-products" }, others.map(function (item) {
          var link = linkOf(item);
          return h("li", null, [
            h("p", { class: "mini-status", text: item.status }),
            h("h3", null, [link ? h("a", { href: link, text: item.name }) : item.name]),
            h("p", { text: item.summary }),
            metricsList(item, "metrics metrics--mini")
          ]);
        }))
      );
    }
  }

  /* ---------- Work index with filters ---------- */

  var activeFilter = "all";

  function renderFilters() {
    var mount = document.getElementById("filters");
    if (!mount) return;
    CATEGORIES.forEach(function (c) {
      var count = c.id === "all" ? P.work.length : P.work.filter(function (w) { return w.category === c.id; }).length;
      var btn = h("button", { type: "button", class: "filter", "data-filter": c.id, "aria-pressed": String(c.id === activeFilter) }, [
        c.label,
        h("span", { class: "count", text: String(count) })
      ]);
      btn.addEventListener("click", function () { setFilter(c.id); });
      mount.appendChild(btn);
    });
  }

  function setFilter(id) {
    activeFilter = id;
    document.querySelectorAll(".filter").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === id));
    });
    renderIndex();
  }

  var CATEGORY_LABEL = { system: "System", website: "Website", product: "Product", "open-source": "Open source" };

  function renderIndex() {
    var mount = document.getElementById("workIndex");
    if (!mount) return;
    mount.textContent = "";
    // Client work first: products already have their own section above.
    var order = { system: 0, website: 1, product: 2, "open-source": 3 };
    var items = P.work
      .filter(function (w) { return activeFilter === "all" || w.category === activeFilter; })
      .map(function (w, i) { return { w: w, i: i }; })
      .sort(function (a, b) { return order[a.w.category] - order[b.w.category] || a.i - b.i; })
      .map(function (x) { return x.w; });

    items.forEach(function (item, i) {
      var link = linkOf(item);
      var title = link
        ? h("a", { href: link, class: "row-link" }, [item.name])
        : h("span", { class: "row-link" }, [item.name]);

      var row = h("li", { class: "row", id: "work-" + item.slug, "data-image": item.image || null }, [
        h("span", { class: "row-num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
        h("div", { class: "row-main" }, [
          h("h3", { class: "row-title" }, [title, h("span", { class: "row-cat", text: CATEGORY_LABEL[item.category] })]),
          h("p", { class: "row-summary", text: item.summary }),
          item.image ? h("img", { class: "row-thumb", src: item.image, alt: "", loading: "lazy", decoding: "async", width: "1200", height: "750" }) : null
        ]),
        h("p", { class: "row-client" }, [item.client, h("span", { class: "row-status", text: item.status })]),
        stackList(item.stack, "row-stack"),
        h("span", { class: "row-arrow", "aria-hidden": "true", text: link ? (item.repo && !item.url ? "{ }" : "↗") : "·" })
      ]);
      mount.appendChild(row);
    });
  }

  /* Cursor-following preview, desktop only */
  function initPreview() {
    var box = document.getElementById("preview");
    var img = document.getElementById("previewImg");
    var list = document.getElementById("workIndex");
    if (!box || !img || !list) return;

    var x = 0, y = 0, cx = 0, cy = 0, raf = 0, shown = false;

    function loop() {
      var k = reducedMotion.matches ? 1 : 0.18;
      cx += (x - cx) * k;
      cy += (y - cy) * k;
      box.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      raf = shown ? requestAnimationFrame(loop) : 0;
    }

    function show(src) {
      if (img.getAttribute("src") !== src) img.src = src;
      if (!shown) {
        cx = x;
        cy = y;
        shown = true;
        box.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(loop);
      }
    }

    function hide() {
      shown = false;
      box.classList.remove("is-on");
    }

    list.addEventListener("pointermove", function (e) {
      if (!finePointer.matches) return;
      var row = e.target.closest(".row");
      var src = row && row.getAttribute("data-image");
      // keep preview inside the viewport
      var w = box.offsetWidth || 360, hgt = box.offsetHeight || 225;
      x = Math.min(e.clientX + 24, window.innerWidth - w - 16);
      y = Math.min(Math.max(e.clientY - hgt / 2, 72), window.innerHeight - hgt - 16);
      if (src) show(src);
      else hide();
    });
    list.addEventListener("pointerleave", hide);
    window.addEventListener("scroll", hide, { passive: true });
  }

  /* ---------- About: timeline + toolbox ---------- */

  function renderAbout() {
    var tl = document.getElementById("timeline");
    if (tl) {
      P.experience.forEach(function (e) {
        tl.appendChild(h("div", null, [
          h("dt", { text: (e.start ? e.start + " — " : "") + e.end }),
          h("dd", null, [
            h("strong", { text: e.role }),
            e.url ? h("a", { href: e.url, text: e.org }) : e.org,
            e.place ? ", " + e.place : ""
          ])
        ]));
      });
      P.education.forEach(function (ed) {
        tl.appendChild(h("div", null, [
          h("dt", { text: ed.year }),
          h("dd", null, [h("strong", { text: ed.title }), ed.org + (ed.note ? " (" + ed.note.toLowerCase() + ")" : "")])
        ]));
      });
    }

    var tb = document.getElementById("toolbox");
    if (tb) {
      P.skills.forEach(function (s) {
        tb.appendChild(h("div", null, [h("dt", { text: s.group }), h("dd", { text: s.items.join(", ") })]));
      });
    }
  }

  /* ---------- Recently pushed repos ---------- */

  var HIDDEN_REPOS = ["codetheuri", "codetheuri.github.io", "hello-world"];

  function relativeTime(iso) {
    var diff = (new Date(iso).getTime() - Date.now()) / 1000;
    var units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    var rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    for (var i = 0; i < units.length; i++) {
      if (Math.abs(diff) >= units[i][1] || units[i][0] === "minute") return rtf.format(Math.round(diff / units[i][1]), units[i][0]);
    }
  }

  function initActivity() {
    var list = document.getElementById("activity");
    if (!list) return;
    fetch("https://api.github.com/users/codetheuri/repos?sort=pushed&per_page=30")
      .then(function (res) {
        if (!res.ok) throw new Error("GitHub " + res.status);
        return res.json();
      })
      .then(function (repos) {
        var items = repos.filter(function (r) { return !r.fork && !r.archived && HIDDEN_REPOS.indexOf(r.name) === -1; }).slice(0, 5);
        list.textContent = "";
        if (!items.length) {
          list.appendChild(h("li", { class: "activity-empty", text: "Nothing public right now." }));
          return;
        }
        items.forEach(function (r) {
          list.appendChild(h("li", null, [
            h("a", { href: r.html_url, text: r.name }),
            h("span", { class: "desc", text: r.description || (r.language ? r.language : "Repository") }),
            h("time", { class: "date", datetime: r.pushed_at, text: relativeTime(r.pushed_at) })
          ]));
        });
      })
      .catch(function () {
        list.textContent = "";
        list.appendChild(h("li", { class: "activity-empty", text: "Couldn't reach GitHub just now. The full list is linked below." }));
      });
  }


  /* ---------- Timezone overlap chart ---------- */

  function tzOffsetHours(tz) {
    try {
      var parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(new Date());
      var name = parts.filter(function (p) { return p.type === "timeZoneName"; })[0].value; // "GMT+3", "GMT-5", "GMT"
      var m = name.match(/GMT([+-]\d+)(?::(\d+))?/);
      if (!m) return 0;
      var hrs = parseInt(m[1], 10), mins = m[2] ? parseInt(m[2], 10) / 60 : 0;
      return hrs + (hrs < 0 ? -mins : mins);
    } catch (e) {
      return null;
    }
  }

  // Convert a local [start, end) window to UTC segments within [0, 24)
  function toUtcSegments(start, end, offset) {
    var s = (((start - offset) % 24) + 24) % 24;
    var len = end - start;
    return s + len <= 24 ? [[s, s + len]] : [[s, 24], [0, s + len - 24]];
  }

  function overlapHours(a, b) {
    var total = 0;
    a.forEach(function (x) {
      b.forEach(function (y) {
        total += Math.max(0, Math.min(x[1], y[1]) - Math.max(x[0], y[0]));
      });
    });
    return total;
  }

  function fmtOffset(o) {
    if (o === 0) return "UTC";
    var sign = o > 0 ? "+" : "−";
    var abs = Math.abs(o);
    var hh = Math.floor(abs), mm = Math.round((abs - hh) * 60);
    return "UTC" + sign + hh + (mm ? ":" + String(mm).padStart(2, "0") : "");
  }

  function initOverlap() {
    var mount = document.getElementById("overlap");
    if (!mount) return;
    var myTz = P.timezone || "Africa/Nairobi";
    var myOffset = tzOffsetHours(myTz);
    if (myOffset == null) myOffset = 3;
    var myHours = P.workHours || [8, 18];
    var mine = toUtcSegments(myHours[0], myHours[1], myOffset);

    var cities = [
      { name: "London", tz: "Europe/London" },
      { name: "Berlin", tz: "Europe/Berlin" },
      { name: "Dubai", tz: "Asia/Dubai" },
      { name: "New York", tz: "America/New_York" }
    ];

    var now = new Date();
    var nowUtc = now.getUTCHours() + now.getUTCMinutes() / 60;

    function track(segs, cls) {
      var t = h("div", { class: "ov-track" });
      for (var i = 6; i < 24; i += 6) t.appendChild(h("span", { class: "ov-grid", style: "left:" + (i / 24) * 100 + "%" }));
      segs.forEach(function (sg) {
        t.appendChild(h("span", { class: "ov-bar " + cls, style: "left:" + (sg[0] / 24) * 100 + "%;width:" + ((sg[1] - sg[0]) / 24) * 100 + "%" }));
      });
      t.appendChild(h("span", { class: "ov-now", style: "left:" + (nowUtc / 24) * 100 + "%" }));
      return t;
    }

    function pad(n) { return String(n).padStart(2, "0") + ":00"; }

    mount.appendChild(h("div", { class: "ov-row ov-row--me" }, [
      h("p", { class: "ov-label" }, [h("strong", { text: "Me · Mombasa" }), h("span", { text: fmtOffset(myOffset) })]),
      track(mine, "ov-bar--me"),
      h("p", { class: "ov-value", text: pad(myHours[0]) + "–" + pad(myHours[1]) })
    ]));

    cities.forEach(function (c) {
      var off = tzOffsetHours(c.tz);
      if (off == null) return;
      var segs = toUtcSegments(9, 17, off);
      var ov = overlapHours(mine, segs);
      mount.appendChild(h("div", { class: "ov-row" }, [
        h("p", { class: "ov-label" }, [h("strong", { text: c.name }), h("span", { text: fmtOffset(off) })]),
        track(segs, ""),
        h("p", { class: "ov-value" }, [h("strong", { text: (Math.round(ov * 2) / 2) + " h" }), " overlap"])
      ]));
    });

    mount.appendChild(h("div", { class: "ov-axis", "aria-hidden": "true" }, [
      h("span", { text: "00:00 UTC" }), h("span", { text: "06" }), h("span", { text: "12" }), h("span", { text: "18" }), h("span", { text: "24" })
    ]));
  }

  /* ---------- Command menu ---------- */

  function initCommandMenu() {
    var dialog = document.getElementById("cmdk");
    var input = document.getElementById("cmdkInput");
    var list = document.getElementById("cmdkList");
    var trigger = document.getElementById("cmdkOpen");
    if (!dialog || !input || !list || typeof dialog.showModal !== "function") {
      if (trigger) trigger.hidden = true;
      return;
    }

    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var keyLabel = document.getElementById("cmdkKey");
    if (keyLabel) keyLabel.textContent = isMac ? "⌘K" : "Ctrl K";

    function go(hash) {
      return function () {
        var el = document.querySelector(hash);
        if (el) {
          el.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
          history.replaceState(null, "", hash);
        }
      };
    }
    function open(url) {
      return function () { window.location.href = url; };
    }

    var commands = [
      { group: "Go to", label: "Live demo: pull the plug", hint: "Section", run: go("#demo") },
      { group: "Go to", label: "What I'm building", hint: "Section", run: go("#building") },
      { group: "Go to", label: "Engineering, up close", hint: "Section", run: go("#engineering") },
      { group: "Go to", label: "Index of work", hint: "Section", run: go("#work") },
      { group: "Go to", label: "About & experience", hint: "Section", run: go("#about") },
      { group: "Go to", label: "Contact", hint: "Section", run: go("#contact") },
      { group: "Actions", label: "Open CV (save as PDF)", hint: "cv.html", run: open("cv.html") },
      { group: "Actions", label: "Copy email address", hint: P.email, run: function () { copyEmail(null); } },
      { group: "Actions", label: "Send an email", hint: "mailto", run: open("mailto:" + P.email) },
      { group: "Actions", label: "Toggle light / dark theme", hint: "Theme", run: toggleTheme },
      { group: "Actions", label: "GitHub profile", hint: "github.com/codetheuri", run: open("https://github.com/codetheuri") }
    ];
    CATEGORIES.slice(1).forEach(function (c) {
      commands.push({ group: "Filter", label: "Show " + c.label.toLowerCase(), hint: "Work index", run: function () { setFilter(c.id); go("#work")(); } });
    });
    P.work.forEach(function (w) {
      var link = linkOf(w);
      commands.push({
        group: "Projects",
        label: w.name,
        hint: w.client,
        keywords: (w.stack || []).join(" ") + " " + w.category,
        run: link ? open(link) : function () { setFilter("all"); go("#work-" + w.slug)(); }
      });
    });

    var results = [];
    var active = 0;

    function score(cmd, q) {
      if (!q) return 1;
      var hay = (cmd.label + " " + (cmd.hint || "") + " " + (cmd.keywords || "") + " " + cmd.group).toLowerCase();
      var label = cmd.label.toLowerCase();
      if (label.indexOf(q) === 0) return 100;
      if (label.indexOf(q) > -1) return 60;
      if (hay.indexOf(q) > -1) return 30;
      // subsequence match on label
      var j = 0;
      for (var i = 0; i < label.length && j < q.length; i++) if (label[i] === q[j]) j++;
      return j === q.length ? 10 : 0;
    }

    function render() {
      var q = input.value.trim().toLowerCase();
      results = commands
        .map(function (c, i) { return { c: c, s: score(c, q), i: i }; })
        .filter(function (r) { return r.s > 0; })
        .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
        .map(function (r) { return r.c; });
      active = Math.min(active, Math.max(results.length - 1, 0));
      list.textContent = "";

      if (!results.length) {
        list.appendChild(h("li", { class: "cmdk-empty", role: "presentation", text: "No matches." }));
        input.removeAttribute("aria-activedescendant");
        return;
      }

      var lastGroup = null;
      results.forEach(function (c, i) {
        if (c.group !== lastGroup) {
          list.appendChild(h("li", { class: "cmdk-group", role: "presentation", text: c.group }));
          lastGroup = c.group;
        }
        var li = h("li", { id: "cmdk-opt-" + i, role: "option", class: "cmdk-item", "aria-selected": String(i === active) }, [
          h("span", { text: c.label }),
          h("span", { class: "cmdk-hint", text: c.hint || "" })
        ]);
        li.addEventListener("click", function () { choose(i); });
        li.addEventListener("pointermove", function () { if (active !== i) { active = i; highlight(); } });
        list.appendChild(li);
      });
      highlight();
    }

    function highlight() {
      list.querySelectorAll(".cmdk-item").forEach(function (li, i) {
        var on = i === active;
        li.setAttribute("aria-selected", String(on));
        if (on) {
          input.setAttribute("aria-activedescendant", li.id);
          li.scrollIntoView({ block: "nearest" });
        }
      });
    }

    function choose(i) {
      var c = results[i];
      if (!c) return;
      close();
      c.run();
    }

    function show() {
      if (dialog.open) return;
      input.value = "";
      active = 0;
      render();
      dialog.showModal();
      input.focus();
    }

    function close() {
      if (dialog.open) dialog.close();
    }

    input.addEventListener("input", function () { active = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % results.length; highlight(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + results.length) % results.length; highlight(); }
      else if (e.key === "Enter") { e.preventDefault(); choose(active); }
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    if (trigger) trigger.addEventListener("click", show);

    document.addEventListener("keydown", function (e) {
      var t = e.target;
      var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        dialog.open ? close() : show();
      } else if (e.key === "/" && !typing && !dialog.open) {
        e.preventDefault();
        show();
      }
    });
  }

  /* ---------- Hero: the portfolio as an API ---------- */

  // A tiny JSON renderer. Values can be plain JSON or link(text, href), which renders as a clickable string.
  function link(text, href) { return { __link: href, text: text }; }

  function jsonLines(value, maxChars) {
    var lines = [];
    var INLINE_MAX = maxChars || 50;

    function isLink(v) { return v && typeof v === "object" && v.__link; }

    function scalar(v) {
      if (isLink(v)) return [{ cls: "j-str", text: JSON.stringify(v.text), href: v.__link }];
      if (typeof v === "string") return [{ cls: "j-str", text: JSON.stringify(v) }];
      if (typeof v === "number") return [{ cls: "j-num", text: String(v) }];
      if (typeof v === "boolean" || v === null) return [{ cls: "j-lit", text: String(v) }];
      return null;
    }

    function textLen(tokens) { return tokens.reduce(function (n, t) { return n + t.text.length; }, 0); }

    // Try to print a value on one line; returns tokens or null if it does not fit.
    function inline(v) {
      var sc = scalar(v);
      if (sc) return sc;
      var out = [];
      var arr = Array.isArray(v);
      out.push({ cls: "j-p", text: arr ? "[" : "{ " });
      var keys = arr ? v.map(function (_, i) { return i; }) : Object.keys(v);
      for (var i = 0; i < keys.length; i++) {
        if (i) out.push({ cls: "j-p", text: ", " });
        if (!arr) out.push({ cls: "j-key", text: JSON.stringify(keys[i]) }, { cls: "j-p", text: ": " });
        var inner = inline(v[keys[i]]);
        if (!inner) return null;
        out = out.concat(inner);
      }
      out.push({ cls: "j-p", text: arr ? "]" : " }" });
      if (!arr && !keys.length) out = [{ cls: "j-p", text: "{}" }];
      return out;
    }

    function emit(depth, prefix, v, comma) {
      var pad = depth * 2;
      var one = inline(v);
      // Scalars always stay on one line (CSS wraps them); objects and arrays break when too wide.
      if (one && (scalar(v) || pad + textLen(prefix) + textLen(one) <= INLINE_MAX)) {
        lines.push({ pad: pad, tokens: prefix.concat(one, comma ? [{ cls: "j-p", text: "," }] : []) });
        return;
      }
      var arr = Array.isArray(v);
      lines.push({ pad: pad, tokens: prefix.concat([{ cls: "j-p", text: arr ? "[" : "{" }]) });
      var keys = arr ? v.map(function (_, i) { return i; }) : Object.keys(v);
      keys.forEach(function (k, i) {
        var pre = arr ? [] : [{ cls: "j-key", text: JSON.stringify(k) }, { cls: "j-p", text: ": " }];
        emit(depth + 1, pre, v[k], i < keys.length - 1);
      });
      lines.push({ pad: pad, tokens: [{ cls: "j-p", text: (arr ? "]" : "}") + (comma ? "," : "") }] });
    }

    emit(0, [], value, false);
    return lines;
  }

  function snake(label) { return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); }

  function localTime() {
    try {
      return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: P.timezone || "Africa/Nairobi" }).format(new Date());
    } catch (e) { return null; }
  }

  function apiResponses() {
    var langs = (P.skills.filter(function (s) { return s.group === "Languages"; })[0] || { items: [] }).items;
    var hours = P.workHours || [8, 18];
    var myOffset = tzOffsetHours(P.timezone || "Africa/Nairobi");
    if (myOffset == null) myOffset = 3;
    var mine = toUtcSegments(hours[0], hours[1], myOffset);
    var overlap = {};
    [["London", "Europe/London"], ["Berlin", "Europe/Berlin"], ["Dubai", "Asia/Dubai"], ["New York", "America/New_York"]].forEach(function (c) {
      var off = tzOffsetHours(c[1]);
      if (off != null) overlap[c[0]] = overlapHours(mine, toUtcSegments(9, 17, off)) + "h";
    });
    function pad2(n) { return String(n).padStart(2, "0") + ":00"; }

    // Products and systems that real people use today
    var inUse = P.work.filter(function (w) {
      return (w.category === "product" || w.category === "system") && w.slug !== "urizon" &&
        !/development|prototype|open source/i.test(w.status || "");
    });

    return {
      joseph: {
        path: "/v1/joseph",
        body: {
          name: P.name,
          role: P.headline,
          founder_of: link("Urizon Software", "https://urizon.co.ke/"),
          core: langs.slice(0, 4),
          good_at: ["offline sync", "payments", "APIs"],
          based: P.location,
          local_time: (localTime() || "") + " " + (P.utcOffsetLabel || ""),
          open_to: P.openTo,
          links: { cv: link("/cv.html", "cv.html"), github: link("github.com/codetheuri", "https://github.com/codetheuri") }
        }
      },
      projects: {
        path: "/v1/projects?in_use=true&limit=4",
        body: {
          count: inUse.length,
          data: inUse.slice(0, 4).map(function (w) {
            var href = w.url || w.repo;
            var o = { name: href ? link(w.name, href) : w.name, status: w.status };
            (w.metrics || []).forEach(function (m) { o[snake(m.label)] = /^\d+$/.test(m.value) ? Number(m.value) : m.value; });
            if (!w.metrics) o.client = w.client;
            return o;
          }),
          all_work: link("#work", "#work")
        }
      },
      availability: {
        path: "/v1/availability",
        body: {
          open_to: P.openTo,
          work_authorisation: P.workAuth,
          timezone: P.utcOffsetLabel,
          hours: pad2(hours[0]) + "–" + pad2(hours[1]) + " local",
          overlap_9_to_5: overlap,
          languages: P.languages,
          email: link(P.email, "mailto:" + P.email)
        }
      },
      hire: {
        method: "POST",
        path: "/v1/hire",
        status: "202 Accepted",
        body: { status: "accepted", message: "Opening your email app…", to: link(P.email, "mailto:" + P.email) }
      }
    };
  }

  function initApi() {
    var root = document.getElementById("api");
    if (!root) return;
    var body = document.getElementById("apiBody");
    var statusEl = document.getElementById("apiStatus");
    var pathEl = document.getElementById("apiPath");
    var methodEl = document.getElementById("apiMethod");
    var metaEl = document.getElementById("apiMeta");
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    var run = 0;

    function lineNode(l) {
      var row = h("div", { class: "j-line" });
      var c = h("span", { class: "j-c", style: l.pad ? "padding-left:" + l.pad + "ch" : null });
      row.appendChild(c);
      l.tokens.forEach(function (t) {
        if (t.href) {
          var a = h("a", { class: t.cls, href: t.href, text: t.text });
          if (/^https?:/.test(t.href)) { a.target = "_blank"; a.rel = "noopener"; }
          c.appendChild(a);
        } else c.appendChild(h("span", { class: t.cls, text: t.text }));
      });
      return row;
    }

    function show(key, after, instant) {
      var res = apiResponses()[key];
      var id = ++run;
      // Fit objects and arrays to the panel width: monospace glyphs are ~0.6em wide, minus the line-number gutter.
      var fs = parseFloat(getComputedStyle(body).fontSize) || 11.5;
      var fit = Math.floor((body.clientWidth - 4.2 * fs) / (fs * 0.6));
      var lines = jsonLines(res.body, Math.max(26, Math.min(56, fit)));
      var bytes = new Blob([JSON.stringify(res.body, function (k, v) { return v && v.__link ? v.text : v; })]).size;
      methodEl.textContent = res.method || "GET";
      methodEl.classList.toggle("is-post", res.method === "POST");
      pathEl.textContent = res.path;
      statusEl.textContent = "···";
      statusEl.className = "api-status is-pending";
      body.textContent = "";
      var pre = h("pre", { class: "j" });
      var code = h("code");
      pre.appendChild(code);
      body.appendChild(pre);
      body.scrollTop = 0;

      function done() {
        statusEl.textContent = res.status || "200 OK";
        statusEl.className = "api-status";
        metaEl.textContent = "application/json · " + bytes + " B · " + (navigator.onLine ? "served locally" : "served offline");
        if (after) after();
      }

      if (instant || reducedMotion.matches) {
        lines.forEach(function (l) { code.appendChild(lineNode(l)); });
        return done();
      }
      // Stream lines in, like a response arriving.
      var i = 0;
      setTimeout(function step() {
        if (id !== run) return;
        if (i < lines.length) {
          code.appendChild(lineNode(lines[i++]));
          setTimeout(step, 28);
        } else done();
      }, 260);
    }

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      body.setAttribute("aria-labelledby", tab ? tab.id : "apiHire");
      if (tab && focus) tab.focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); show(t.dataset.ep); });
      t.addEventListener("keydown", function (e) {
        var j = null;
        if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = tabs.length - 1;
        if (j == null) return;
        e.preventDefault();
        select(tabs[j], true);
        show(tabs[j].dataset.ep);
      });
    });

    document.getElementById("apiHire").addEventListener("click", function () {
      select(null);
      show("hire", function () {
        setTimeout(function () {
          window.location.href = "mailto:" + P.email + "?subject=" + encodeURIComponent("Role at your company");
        }, 500);
      });
    });

    window.addEventListener("online", function () { metaEl.textContent = metaEl.textContent.replace("served offline", "served locally"); });
    window.addEventListener("offline", function () { metaEl.textContent = metaEl.textContent.replace("served locally", "served offline"); });

    // Re-flow the JSON when the panel width changes (e.g. a phone is rotated).
    var lastW = body.clientWidth, rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (Math.abs(body.clientWidth - lastW) < 24) return;
        lastW = body.clientWidth;
        var sel = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0];
        if (sel) show(sel.dataset.ep, null, true);
      }, 200);
    });

    show("joseph");
  }

  /* ---------- Offline: service worker, network status, install ---------- */

  function initOffline() {
    var text = document.getElementById("netEyebrowText");
    var eyebrow = document.getElementById("netEyebrow");
    var normal = text ? text.textContent : "";

    function update() {
      if (!text) return;
      var off = !navigator.onLine;
      text.textContent = off ? "You're offline. This page still works. That's the point." : normal;
      eyebrow.classList.toggle("is-offline", off);
    }
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();

    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* offline support is a bonus */ });
      });
    }

    var btn = document.getElementById("installBtn");
    var deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      if (btn) btn.hidden = false;
    });
    window.addEventListener("appinstalled", function () { deferred = null; if (btn) btn.hidden = true; });
    if (btn) btn.addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred = null;
      btn.hidden = true;
    });
  }

  /* ---------- Boot ---------- */

  initTheme();
  initYear();
  initClock();
  initCopy();
  renderVentures();
  renderFilters();
  renderIndex();
  initPreview();
  renderAbout();
  initActivity();
  initOverlap();
  initCommandMenu();
  initApi();
  initOffline();
})();
