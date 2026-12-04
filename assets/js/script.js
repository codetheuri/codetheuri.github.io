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

  /* ---------- Orbit figure ---------- */

  function initOrbits() {
    var canvas = document.getElementById("orbits");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");

    var bodies = [
      { a: 0.2, e: 0.2, w: 0.4, r: 2.5, m0: 0.0 },
      { a: 0.33, e: 0.06, w: 2.1, r: 3.5, m0: 2.0 },
      { a: 0.48, e: 0.1, w: 4.0, r: 4.5, m0: 4.1, accent: true },
      { a: 0.68, e: 0.24, w: 1.2, r: 6.5, m0: 1.0, ring: true },
      { a: 0.86, e: 0.05, w: 5.3, r: 3.5, m0: 3.3 }
    ];

    var colors = {}, size = 0, dpr = 1, running = false, visible = true;
    var start = performance.now();

    function readColors() {
      var cs = getComputedStyle(root);
      ["ink", "rule", "accent", "paper"].forEach(function (k) { colors[k] = cs.getPropertyValue("--" + k).trim(); });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.max(rect.width, 1);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }

    function eccentricAnomaly(M, e) {
      var E = M;
      for (var i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      return E;
    }

    function point(b, E, R) {
      var a = b.a * R, minor = a * Math.sqrt(1 - b.e * b.e);
      var x = a * (Math.cos(E) - b.e), y = minor * Math.sin(E);
      var c = Math.cos(b.w), s = Math.sin(b.w);
      return [x * c - y * s, x * s + y * c];
    }

    function draw(t) {
      var R = (size / 2) * 0.94;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.lineWidth = 1;

      ctx.strokeStyle = colors.rule;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(-R, 0); ctx.lineTo(R, 0);
      ctx.moveTo(0, -R); ctx.lineTo(0, R);
      ctx.stroke();
      ctx.setLineDash([]);

      bodies.forEach(function (b) {
        ctx.beginPath();
        for (var k = 0; k <= 120; k++) {
          var p = point(b, (k / 120) * Math.PI * 2, R);
          k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = colors.rule;
        ctx.stroke();
      });

      ctx.strokeStyle = colors.ink;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fillStyle = colors.ink; ctx.fill();

      bodies.forEach(function (b) {
        var period = 14 * Math.pow(b.a / 0.2, 1.5);
        var M = b.m0 + (t / period) * Math.PI * 2;
        var p = point(b, eccentricAnomaly(M % (Math.PI * 2), b.e), R);
        var stroke = b.accent ? colors.accent : colors.ink;

        ctx.beginPath();
        for (var k = 0; k <= 16; k++) {
          var q = point(b, eccentricAnomaly((M - k * 0.035) % (Math.PI * 2), b.e), R);
          k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
        }
        ctx.strokeStyle = stroke;
        ctx.globalAlpha = 0.45;
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(p[0], p[1], b.r, 0, Math.PI * 2);
        ctx.fillStyle = colors.paper;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.stroke();
        if (b.ring) {
          ctx.beginPath();
          ctx.ellipse(p[0], p[1], b.r * 2, b.r * 0.6, -0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
      });
      ctx.restore();
    }

    function frame(now) {
      if (!running) return;
      draw((now - start) / 1000);
      requestAnimationFrame(frame);
    }

    function update() {
      var shouldRun = visible && !document.hidden && !reducedMotion.matches;
      if (shouldRun && !running) {
        running = true;
        requestAnimationFrame(frame);
      } else if (!shouldRun) {
        running = false;
        draw((performance.now() - start) / 1000);
      }
    }

    readColors();
    resize();
    draw(0);
    window.addEventListener("resize", function () { resize(); draw((performance.now() - start) / 1000); });
    document.addEventListener("themechange", function () { readColors(); draw((performance.now() - start) / 1000); });
    document.addEventListener("visibilitychange", update);
    reducedMotion.addEventListener("change", update);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; update(); }).observe(canvas);
    }
    update();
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
  initOrbits();
})();
