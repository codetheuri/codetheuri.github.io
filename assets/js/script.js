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


  /* ---------- Working hours: live map + overlap chart ---------- */

  var CITIES = [
    { name: "London", code: "LDN", tz: "Europe/London", lat: 51.51, lon: -0.13, side: "l" },
    { name: "Berlin", code: "BER", tz: "Europe/Berlin", lat: 52.52, lon: 13.4, side: "r" },
    { name: "Dubai", code: "DXB", tz: "Asia/Dubai", lat: 25.2, lon: 55.27, side: "r", narrowSide: "t" },
    { name: "New York", code: "NYC", tz: "America/New_York", lat: 40.71, lon: -74.01, side: "l" }
  ];
  var HOME = { name: "Mombasa", code: "MBA", lat: -4.04, lon: 39.67, side: "b" };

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

  // Convert a local [start, end) window to segments within [0, 24) of another clock, `offset` hours behind it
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

  function fmtMin(min) {
    var m = ((Math.round(min) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }

  function listJoin(names) {
    if (names.length < 2) return names.join("");
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  // Where the sun is overhead at a given moment. Low-precision almanac formula, good to a fraction of a degree.
  function subsolar(date) {
    var rad = Math.PI / 180;
    var d = date.getTime() / 86400000 - 10957.5; // days since 2000-01-01 12:00 UTC
    var g = (357.529 + 0.98560028 * d) * rad;
    var L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    var e = (23.439 - 0.00000036 * d) * rad;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad / 15;
    var gmst = 18.697374558 + 24.06570982441908 * d;
    var lon = (((ra - gmst) * 15) % 360 + 540) % 360 - 180;
    return { lat: Math.asin(Math.sin(e) * Math.sin(L)) / rad, lon: lon };
  }

  function initOverlap() {
    var mount = document.getElementById("overlap");
    if (!mount) return;
    var SVGNS = "http://www.w3.org/2000/svg";
    var W = 360, H = 138, TOP_LAT = 80; // equirectangular: x = lon + 180, y = 80 - lat
    var rad = Math.PI / 180;

    function s(tag, attrs, children) {
      var node = document.createElementNS(SVGNS, tag);
      for (var k in attrs || {}) node.setAttribute(k, attrs[k]);
      (children || []).forEach(function (c) { node.appendChild(c); });
      return node;
    }
    function px(lon) { return lon + 180; }
    function py(lat) { return TOP_LAT - lat; }

    var myTz = P.timezone || "Africa/Nairobi";
    var myOff = tzOffsetHours(myTz);
    if (myOff == null) myOff = 3;
    var myHours = P.workHours || [8, 18];
    var cities = CITIES.map(function (c) {
      var off = tzOffsetHours(c.tz);
      return off == null ? null : Object.assign({ off: off }, c);
    }).filter(Boolean);

    /* --- clock: everything runs on minutes since midnight in Mombasa, today --- */

    function homeParts(date) {
      var o = {};
      new Intl.DateTimeFormat("en-GB", { timeZone: myTz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(date).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
      return o;
    }
    function nowMinutes() {
      var p = homeParts(new Date());
      return p.hour * 60 + p.minute;
    }
    function dateAt(min) {
      var p = homeParts(new Date());
      return new Date(Date.UTC(p.year, p.month - 1, p.day) - myOff * 3600000 + min * 60000);
    }
    function cityMinutes(c, min) { return min + (c.off - myOff) * 60; }
    function inMyHours(min) { var m = ((min % 1440) + 1440) % 1440; return m >= myHours[0] * 60 && m < myHours[1] * 60; }
    function inOffice(c, min) { var m = ((cityMinutes(c, min) % 1440) + 1440) % 1440; return m >= 540 && m < 1020; }

    /* --- map --- */

    var land = window.LAND_DOTS;
    var dots = [];
    if (land) {
      land.rows.forEach(function (hex, r) {
        var lat = land.top - r * land.step;
        for (var i = 0; i < hex.length; i++) {
          var nib = parseInt(hex[i], 16);
          for (var j = 0; j < 4; j++) {
            if (!(nib & (8 >> j))) continue;
            var lon = -180 + (i * 4 + j) * land.step + (r % 2 ? 2 : 1);
            dots.push({ d: "M" + px(lon) + " " + py(lat) + "h0", lon: lon * rad, sl: Math.sin(lat * rad), cl: Math.cos(lat * rad) });
          }
        }
      });
    }

    var nightShade = s("path", { class: "wm-night" });
    var dotPaths = { night: s("path", { class: "wm-dots wm-dots--night" }), dusk: s("path", { class: "wm-dots wm-dots--dusk" }), day: s("path", { class: "wm-dots wm-dots--day" }) };
    var hx = px(HOME.lon), hy = py(HOME.lat);
    var packets = [];

    var arcs = cities.map(function (c, i) {
      var cx = px(c.lon), cy = py(c.lat);
      var dist = Math.hypot(cx - hx, cy - hy);
      var d = "M" + hx + " " + hy + "Q" + ((hx + cx) / 2).toFixed(1) + " " + ((hy + cy) / 2 - dist * 0.32).toFixed(1) + " " + cx + " " + cy;
      var id = "wm-arc-" + i;
      var g = s("g", { class: "wm-link" }, [s("path", { class: "wm-arc", id: id, d: d })]);
      if (!reducedMotion.matches && "SVGAnimateMotionElement" in window) {
        // a request out and its reply back, offset by half a cycle
        [["0;1", "0s"], ["1;0", "1.4s"]].forEach(function (k) {
          var mp = s("mpath", { href: "#" + id });
          var anim = s("animateMotion", { dur: "2.8s", begin: k[1], repeatCount: "indefinite", keyPoints: k[0], keyTimes: "0;1", calcMode: "linear" }, [mp]);
          var dot = s("circle", { class: "wm-packet" + (k[0] === "1;0" ? " wm-packet--ack" : ""), r: "1.2" }, [anim]);
          packets.push(dot);
          g.appendChild(dot);
        });
      }
      return g;
    });

    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, "aria-hidden": "true", focusable: "false" },
      [nightShade, dotPaths.night, dotPaths.dusk, dotPaths.day, s("g", {}, arcs)]);

    function pin(place, extra) {
      var t = h("span", { class: "wm-t" });
      var el = h("span", {
        class: "wm-pin wm-pin--" + place.side + (extra || "")
      }, [
        h("i"),
        h("span", { class: "wm-tag" }, [h("b", { class: "wm-full", text: place.name }), h("b", { class: "wm-short", text: place.code }), " ", t])
      ]);
      return { el: el, t: t, place: place };
    }
    var homePin = pin(HOME, " wm-pin--home");
    var cityPins = cities.map(function (c) { return pin(c); });

    var map = h("div", { class: "wmap" }, [svg].concat(cityPins.map(function (p) { return p.el; }), [homePin.el]));
    var legend = h("p", { class: "wm-legend", "aria-hidden": "true" }, [
      h("span", null, [h("i", { class: "is-on" }), "At work"]),
      h("span", null, [h("i"), "Off hours"]),
      h("span", null, [h("i", { class: "is-night" }), "Night"]),
      h("span", null, [h("i", { class: "is-arc" }), "Working hours overlap"])
    ]);

    function drawSky(date) {
      var sun = subsolar(date);
      var sd = Math.sin(sun.lat * rad), cd = Math.cos(sun.lat * rad), sl = sun.lon * rad;
      var out = { night: [], dusk: [], day: [] };
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        var alt = p.sl * sd + p.cl * cd * Math.cos(p.lon - sl); // sine of the sun's altitude
        (alt > 0.04 ? out.day : alt > -0.14 ? out.dusk : out.night).push(p.d);
      }
      dotPaths.night.setAttribute("d", out.night.join(""));
      dotPaths.dusk.setAttribute("d", out.dusk.join(""));
      dotPaths.day.setAttribute("d", out.day.join(""));

      // terminator: where the sun's altitude is zero, closed off towards the pole in darkness
      var dec = Math.abs(sun.lat) < 0.3 ? (sun.lat < 0 ? -0.3 : 0.3) : sun.lat;
      var tanDec = Math.tan(dec * rad);
      var d = "";
      for (var lon = -180; lon <= 180; lon += 3) {
        var lat = Math.atan(-Math.cos((lon - sun.lon) * rad) / tanDec) / rad;
        d += (lon === -180 ? "M" : "L") + px(lon) + " " + py(lat).toFixed(1);
      }
      var edge = dec > 0 ? H : 0;
      nightShade.setAttribute("d", d + "L" + W + " " + edge + "L0 " + edge + "Z");
    }

    // Phones get a closer crop (New York to Asia) so the dots and pins stay readable
    var FULL = [0, 0, W, H], NARROW = [62, 8, 210, 112];
    var view = null;
    function layout() {
      var w = map.clientWidth;
      var v = w && w < 560 ? NARROW : FULL;
      if (v !== view) {
        view = v;
        svg.setAttribute("viewBox", v.join(" "));
        map.style.aspectRatio = v[2] + " / " + v[3];
        cityPins.concat([homePin]).forEach(function (p) {
          var side = v === NARROW && p.place.narrowSide || p.place.side;
          p.el.classList.remove("wm-pin--l", "wm-pin--r", "wm-pin--t", "wm-pin--b");
          p.el.classList.add("wm-pin--" + side);
          p.el.style.left = ((px(p.place.lon) - v[0]) / v[2] * 100).toFixed(2) + "%";
          p.el.style.top = ((py(p.place.lat) - v[1]) / v[3] * 100).toFixed(2) + "%";
        });
      }
      var k = svg.getBoundingClientRect().width / view[2];
      if (k) packets.forEach(function (p) { p.setAttribute("r", (2.4 / k).toFixed(2)); });
    }

    /* --- overlap chart, on Mombasa time --- */

    var mine = [[myHours[0], myHours[1]]];
    function track(segs, cls) {
      var t = h("div", { class: "ov-track" });
      for (var i = 6; i < 24; i += 6) t.appendChild(h("span", { class: "ov-grid", style: "left:" + (i / 24) * 100 + "%" }));
      segs.forEach(function (sg) {
        t.appendChild(h("span", { class: "ov-bar " + cls, style: "left:" + (sg[0] / 24) * 100 + "%;width:" + ((sg[1] - sg[0]) / 24) * 100 + "%" }));
      });
      return t;
    }
    function hh(n) { return String(n).padStart(2, "0") + ":00"; }

    var rows = [h("div", { class: "ov-row ov-row--me" }, [
      h("p", { class: "ov-label" }, [h("strong", { text: "Me · Mombasa" }), h("span", { text: fmtOffset(myOff) })]),
      track(mine, "ov-bar--me"),
      h("p", { class: "ov-value", text: hh(myHours[0]) + "–" + hh(myHours[1]) })
    ])];
    cities.forEach(function (c) {
      var segs = toUtcSegments(9, 17, c.off - myOff);
      var ov = overlapHours(mine, segs);
      rows.push(h("div", { class: "ov-row" }, [
        h("p", { class: "ov-label" }, [h("strong", { text: c.name }), h("span", { text: fmtOffset(c.off) })]),
        track(segs, ""),
        h("p", { class: "ov-value" }, [h("strong", { text: (Math.round(ov * 2) / 2) + " h" }), " overlap"])
      ]));
    });
    rows.push(h("div", { class: "ov-axis", "aria-hidden": "true" }, [
      h("span", { class: "ov-axis-name", text: "Mombasa time" }),
      h("div", { class: "ov-ticks" }, ["00", "06", "12", "18", "24"].map(function (t) { return h("span", null, [t, h("span", { class: "ov-min", text: ":00" })]); }))
    ]));

    var cursorTime = h("span", { class: "ov-cursor-time" });
    var cursor = h("span", { class: "ov-cursor", "aria-hidden": "true" }, [cursorTime]);
    var scrub = h("div", {
      class: "ov-scrub", role: "slider", tabindex: "0",
      "aria-label": "Time of day in Mombasa", "aria-valuemin": "0", "aria-valuemax": "1439"
    }, [cursor]);
    var body = h("div", { class: "ov-body" }, rows.concat([scrub]));

    var playBtn = h("button", { type: "button", class: "chip ov-play", "aria-pressed": "false" }, [h("span", { class: "ov-play-icon", "aria-hidden": "true" }), h("span", { class: "ov-play-text", text: "Play the day" })]);
    var nowBtn = h("button", { type: "button", class: "chip", text: "Back to now", hidden: "" });
    var readout = h("p", { class: "ov-readout" });

    mount.appendChild(map);
    mount.appendChild(legend);
    mount.appendChild(body);
    mount.appendChild(h("div", { class: "ov-controls" }, [playBtn, nowBtn, readout]));

    /* --- state --- */

    var minutes = nowMinutes();
    var live = true;
    var timer = null; // { raf: id } or { timeout: id } while the clock is animating

    function describe(min) {
      var at = fmtMin(min) + " in Mombasa";
      var on = cities.filter(function (c) { return inOffice(c, min); }).map(function (c) { return c.name; });
      if (!inMyHours(min)) return at + ". Outside my usual hours" + (on.length ? ", while " + listJoin(on) + (on.length > 1 ? " are" : " is") + " at work." : ".");
      if (!on.length) return at + ". I'm at work; none of these cities are yet.";
      return at + ". I'm at work, overlapping with " + listJoin(on) + ".";
    }

    function render(min) {
      minutes = ((min % 1440) + 1440) % 1440;
      drawSky(dateAt(minutes));
      var meOn = inMyHours(minutes);
      homePin.t.textContent = fmtMin(minutes);
      homePin.el.classList.toggle("is-on", meOn);
      cities.forEach(function (c, i) {
        var on = inOffice(c, minutes);
        cityPins[i].t.textContent = fmtMin(cityMinutes(c, minutes));
        cityPins[i].el.classList.toggle("is-on", on);
        arcs[i].classList.toggle("is-on", on && meOn);
      });
      var pct = (minutes / 1440) * 100;
      cursor.style.left = pct + "%";
      cursorTime.textContent = fmtMin(minutes);
      var text = describe(minutes);
      scrub.setAttribute("aria-valuenow", String(Math.round(minutes)));
      scrub.setAttribute("aria-valuetext", text);
      readout.textContent = "";
      if (live) readout.appendChild(h("span", { class: "ov-live", text: "Live" }));
      readout.appendChild(document.createTextNode(text));
      nowBtn.hidden = live;
    }

    function stopAnim() {
      if (timer) timer.raf ? cancelAnimationFrame(timer.raf) : clearTimeout(timer.timeout);
      timer = null;
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.classList.remove("is-playing");
      playBtn.querySelector(".ov-play-text").textContent = "Play the day";
    }

    function goLive() {
      stopAnim();
      live = true;
      render(nowMinutes());
    }

    function userSet(min) {
      stopAnim();
      live = false;
      render(Math.round(min / 5) * 5);
    }

    // Animate the clock from `from` to `to` minutes over `ms`
    function sweep(from, to, ms, ease, done) {
      stopAnim();
      var t0 = null;
      function frame(t) {
        if (t0 == null) t0 = t; // time from the first frame, not from the click
        var k = Math.min(1, (t - t0) / ms);
        render(from + (to - from) * ease(k));
        if (k < 1) timer = { raf: requestAnimationFrame(frame) };
        else { timer = null; if (done) done(); }
      }
      timer = { raf: requestAnimationFrame(frame) };
    }

    function play() {
      if (playBtn.classList.contains("is-playing")) { stopAnim(); return; }
      var wasLive = live;
      var from = minutes;
      function finish() { if (wasLive) goLive(); else stopAnim(); }
      if (reducedMotion.matches) {
        // step through the day half an hour at a time instead of a continuous sweep
        stopAnim();
        var step = 0;
        var tick = function () {
          step++;
          render(from + step * 30);
          if (step < 48) timer = { timeout: setTimeout(tick, 220) };
          else { timer = null; finish(); }
        };
        timer = { timeout: setTimeout(tick, 220) };
      } else {
        sweep(from, from + 1440, 9000, function (k) { return k; }, finish);
      }
      live = false;
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.classList.add("is-playing");
      playBtn.querySelector(".ov-play-text").textContent = "Pause";
    }

    /* --- input --- */

    function fromPointer(e) {
      var r = scrub.getBoundingClientRect();
      return Math.max(0, Math.min(1439, ((e.clientX - r.left) / r.width) * 1440));
    }
    scrub.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      scrub.setPointerCapture(e.pointerId);
      scrub.classList.add("is-dragging");
      userSet(fromPointer(e));
    });
    scrub.addEventListener("pointermove", function (e) {
      if (scrub.hasPointerCapture && scrub.hasPointerCapture(e.pointerId)) userSet(fromPointer(e));
    });
    function endDrag() { scrub.classList.remove("is-dragging"); }
    scrub.addEventListener("pointerup", endDrag);
    scrub.addEventListener("pointercancel", endDrag);
    scrub.addEventListener("keydown", function (e) {
      var steps = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60 };
      var next;
      if (e.key in steps) next = minutes + steps[e.key];
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 1435;
      else return;
      e.preventDefault();
      userSet(Math.max(0, Math.min(1435, next)));
    });
    playBtn.addEventListener("click", play);
    nowBtn.addEventListener("click", goLive);

    layout();
    render(minutes);
    var resizeTimer;
    window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

    // Follow the real clock while live, and only spend effort while the map is on screen
    var visible = false, introduced = false;
    setInterval(function () { if (live && visible && !timer) render(nowMinutes()); }, 20000);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (svg.pauseAnimations) visible ? svg.unpauseAnimations() : svg.pauseAnimations();
        if (visible && !introduced) {
          introduced = true;
          layout();
          // first look: let the last twelve hours of daylight sweep across, ending on now
          if (!reducedMotion.matches && live) {
            var now = nowMinutes();
            sweep(now - 720, now, 2600, function (k) { return 1 - Math.pow(1 - k, 3); }, function () { if (live) render(nowMinutes()); });
          }
        } else if (visible && live && !timer) {
          render(nowMinutes());
        }
      }, { threshold: 0.3 }).observe(map);
    } else {
      visible = true;
    }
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
  function link(text, href) { return { __link: href || text, text: text }; }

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

  // Edit distance, for "did you mean" on unknown routes
  function editDistance(a, b) {
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function visitorTimezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { return null; }
  }

  /* A small router over profile.js: route("GET", "/v1/projects?limit=2") -> { code, status, path, key, body } */
  function apiRoute(method, raw) {
    method = (method || "GET").toUpperCase();
    var path = String(raw || "").trim();
    if (/^https?:\/\//i.test(path)) {
      try { var u = new URL(path); path = u.pathname + u.search; } catch (e) { /* keep as typed */ }
    }
    if (path.charAt(0) !== "/") path = "/" + path;
    var qi = path.indexOf("?");
    var pathname = (qi < 0 ? path : path.slice(0, qi)).replace(/\/+$/, "") || "/";
    var q = {};
    (qi < 0 ? "" : path.slice(qi + 1)).split("&").forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf("=");
      try { q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = decodeURIComponent(i < 0 ? "" : kv.slice(i + 1)); } catch (e) { /* ignore bad escapes */ }
    });
    // be forgiving: "/joseph" means "/v1/joseph"
    if (!/^\/v1(\/|$)/.test(pathname)) pathname = "/v1" + (pathname === "/" ? "" : pathname);
    var parts = pathname.split("/").slice(2).map(function (p) { return p.toLowerCase(); });
    var search = qi < 0 ? "" : path.slice(qi);

    function res(code, status, key, body) { return { code: code, status: code + " " + status, key: key, method: method, path: pathname + search, body: body }; }
    function only(allowed, key, fn) {
      if (method !== allowed) {
        return res(405, "Method Not Allowed", key, {
          error: "method_not_allowed",
          message: method + " isn't supported on " + pathname + ".",
          allow: [allowed]
        });
      }
      return fn();
    }

    var hours = P.workHours || [8, 18];
    var myOffset = tzOffsetHours(P.timezone || "Africa/Nairobi");
    if (myOffset == null) myOffset = 3;
    var mine = toUtcSegments(hours[0], hours[1], myOffset);
    function pad2(n) { return String(n).padStart(2, "0") + ":00"; }
    function metricsOf(w, into) {
      (w.metrics || []).forEach(function (m) { into[snake(m.label)] = /^\d+$/.test(m.value) ? Number(m.value) : m.value; });
      return into;
    }
    function inUse(w) {
      return (w.category === "product" || w.category === "system") && w.slug !== "urizon" &&
        !/development|prototype|open source/i.test(w.status || "");
    }
    var CATS = ["product", "system", "website", "open-source"];
    var langs = (P.skills.filter(function (s) { return s.group === "Languages"; })[0] || { items: [] }).items;

    if (!parts.length) {
      return only("GET", "index", function () {
        return res(200, "OK", "index", {
          name: P.name + " API",
          version: "v1",
          routes: [link("/v1/joseph"), link("/v1/projects"), link("/v1/projects/{id}", "/v1/projects/salio"), link("/v1/stack"), link("/v1/availability"), "POST /v1/hire"],
          docs: "Every response is generated from the same data file as my CV."
        });
      });
    }

    if (parts[0] === "joseph" && parts.length === 1) {
      return only("GET", "joseph", function () {
        return res(200, "OK", "joseph", {
          name: P.name,
          role: P.headline,
          founder_of: link("Urizon Software", "https://urizon.co.ke/"),
          core: langs.slice(0, 4),
          good_at: ["offline sync", "payments", "APIs"],
          based: P.location,
          local_time: (localTime() || "") + " " + (P.utcOffsetLabel || ""),
          open_to: P.openTo,
          links: {
            projects: link("/v1/projects?in_use=true"),
            stack: link("/v1/stack"),
            availability: link("/v1/availability"),
            cv: link("/cv.html", "cv.html"),
            github: link("github.com/codetheuri", "https://github.com/codetheuri")
          }
        });
      });
    }

    if (parts[0] === "projects" && parts.length === 1) {
      return only("GET", "projects", function () {
        if (q.category && CATS.indexOf(q.category) < 0) {
          return res(400, "Bad Request", "projects", { error: "invalid_category", message: "Unknown category \"" + q.category + "\".", allowed: CATS });
        }
        var items = P.work.filter(function (w) {
          return (q.in_use !== "true" || inUse(w)) && (!q.category || w.category === q.category);
        });
        var limit = Math.max(1, Math.min(10, parseInt(q.limit, 10) || 4));
        var offset = Math.max(0, parseInt(q.offset, 10) || 0);
        function pageLink(o) {
          var parts = [];
          if (q.in_use === "true") parts.push("in_use=true");
          if (q.category) parts.push("category=" + encodeURIComponent(q.category));
          if (q.limit) parts.push("limit=" + limit);
          if (o) parts.push("offset=" + o);
          return link("/v1/projects" + (parts.length ? "?" + parts.join("&") : ""));
        }
        var body = {
          count: items.length,
          data: items.slice(offset, offset + limit).map(function (w) {
            return Object.assign(metricsOf(w, { id: w.slug, name: w.name, status: w.status }), { href: link("/v1/projects/" + w.slug) });
          })
        };
        if (offset + limit < items.length) body.next = pageLink(offset + limit);
        if (offset > 0) body.prev = pageLink(Math.max(0, offset - limit));
        body.filters = { in_use: "true", category: CATS.join(" | "), limit: "1–10", offset: "number" };
        return res(200, "OK", "projects", body);
      });
    }

    if (parts[0] === "projects" && parts.length === 2) {
      return only("GET", "project", function () {
        var w = P.work.filter(function (x) { return x.slug === parts[1]; })[0];
        if (!w) {
          var near = P.work.map(function (x) { return { s: x.slug, d: editDistance(parts[1], x.slug) }; })
            .sort(function (a, b) { return a.d - b.d; })[0];
          var body404 = { error: "not_found", message: "No project with id \"" + parts[1] + "\"." };
          if (near && near.d <= Math.max(2, Math.floor(parts[1].length / 3))) body404.did_you_mean = link("/v1/projects/" + near.s);
          body404.list = link("/v1/projects");
          return res(404, "Not Found", "project", body404);
        }
        var body = { id: w.slug, name: w.name, category: w.category, client: w.client, status: w.status, summary: w.cvSummary || w.summary };
        if (w.metrics) body.metrics = metricsOf(w, {});
        if (w.highlights || w.modules) body.features = w.highlights || w.modules;
        if (w.stack) body.stack = w.stack;
        if (w.url) body.url = link(hostOf(w.url), w.url);
        if (w.repo) body.repo = link(w.repo.replace(/^https?:\/\/(www\.)?/, ""), w.repo);
        body.all_projects = link("/v1/projects");
        return res(200, "OK", "project", body);
      });
    }

    if (parts[0] === "stack" && parts.length === 1) {
      return only("GET", "stack", function () {
        var body = {};
        P.skills.forEach(function (s) { body[snake(s.group)] = s.items; });
        return res(200, "OK", "stack", body);
      });
    }

    if (parts[0] === "availability" && parts.length === 1) {
      return only("GET", "availability", function () {
        var overlap = {};
        CITIES.forEach(function (c) {
          var off = tzOffsetHours(c.tz);
          if (off != null) overlap[c.name] = overlapHours(mine, toUtcSegments(9, 17, off)) + "h";
        });
        var body = {
          open_to: P.openTo,
          work_authorisation: P.workAuth,
          timezone: P.utcOffsetLabel,
          hours: pad2(hours[0]) + "–" + pad2(hours[1]) + " local",
          overlap_9_to_5: overlap
        };
        // the visitor's own day, worked out from their browser's time zone
        var vtz = visitorTimezone(), voff = vtz ? tzOffsetHours(vtz) : null;
        if (vtz && voff != null) body.you = { timezone: vtz, overlap: overlapHours(mine, toUtcSegments(9, 17, voff)) + "h of your 9–5" };
        body.languages = P.languages;
        body.email = link(P.email, "mailto:" + P.email);
        return res(200, "OK", "availability", body);
      });
    }

    if (parts[0] === "hire" && parts.length === 1) {
      return only("POST", "hire", function () {
        return res(202, "Accepted", "hire", { status: "accepted", message: "Opening your email app…", to: link(P.email, "mailto:" + P.email) });
      });
    }

    var known = ["/v1/joseph", "/v1/projects", "/v1/stack", "/v1/availability", "/v1/hire"].concat(P.work.map(function (w) { return "/v1/projects/" + w.slug; }));
    var best = known.map(function (k) { return { k: k, d: editDistance(pathname.toLowerCase(), k) }; }).sort(function (a, b) { return a.d - b.d; })[0];
    var body = { error: "not_found", message: "No route for " + method + " " + pathname + "." };
    if (best && best.d <= Math.max(2, Math.floor(pathname.length / 4))) body.did_you_mean = link(best.k);
    body.routes = link("/v1");
    return res(404, "Not Found", null, body);
  }

  function apiRoutesList() {
    return ["/v1", "/v1/joseph", "/v1/projects", "/v1/projects?in_use=true", "/v1/projects?category=product", "/v1/projects?category=system",
      "/v1/projects?category=website", "/v1/projects?category=open-source", "/v1/stack", "/v1/availability", "/v1/hire"]
      .concat(P.work.map(function (w) { return "/v1/projects/" + w.slug; }));
  }

  function initApi() {
    var root = document.getElementById("api");
    if (!root) return;
    var body = document.getElementById("apiBody");
    var form = document.getElementById("apiForm");
    var input = document.getElementById("apiPath");
    var methodEl = document.getElementById("apiMethod");
    var statusEl = document.getElementById("apiStatus");
    var metaEl = document.getElementById("apiMeta");
    var copyBtn = document.getElementById("apiCopy");
    var backBtn = document.getElementById("apiBack");
    var fwdBtn = document.getElementById("apiFwd");
    var navBtns = Array.prototype.slice.call(root.querySelectorAll(".api-nav [data-route]"));
    var datalist = document.getElementById("apiRoutes");
    var run = 0;
    var trail = [], at = -1; // past requests, for the back/forward buttons
    var current = null;

    apiRoutesList().forEach(function (r) { datalist.appendChild(h("option", { value: r })); });

    function plain(v) { return JSON.stringify(v, function (k, x) { return x && x.__link ? x.text : x; }, 2); }

    function lineNode(l) {
      var row = h("div", { class: "j-line" });
      var c = h("span", { class: "j-c", style: l.pad ? "padding-left:" + l.pad + "ch" : null });
      row.appendChild(c);
      l.tokens.forEach(function (t) {
        if (!t.href) return c.appendChild(h("span", { class: t.cls, text: t.text }));
        var a;
        if (t.href.indexOf("/v1") === 0) {
          a = h("a", { class: t.cls + " j-route", href: "#api", "data-route": t.href, text: t.text });
        } else {
          a = h("a", { class: t.cls, href: t.href, text: t.text });
          if (/^https?:/.test(t.href)) { a.target = "_blank"; a.rel = "noopener"; }
        }
        c.appendChild(a);
      });
      return row;
    }

    function render(res, instant, after) {
      var id = ++run;
      current = res;
      // Fit objects and arrays to the panel width: monospace glyphs are ~0.6em wide, minus the line-number gutter.
      var fs = parseFloat(getComputedStyle(body).fontSize) || 12;
      var fit = Math.floor((body.clientWidth - 4.4 * fs) / (fs * 0.6));
      var lines = jsonLines(res.body, Math.max(26, Math.min(64, fit)));
      var bytes = new Blob([JSON.stringify(JSON.parse(plain(res.body)))]).size;
      methodEl.value = res.method;
      methodEl.classList.toggle("is-post", res.method === "POST");
      input.value = res.path;
      statusEl.textContent = "···";
      statusEl.className = "api-status is-pending";
      metaEl.textContent = res.method + " " + res.path;
      body.textContent = "";
      var code = h("code");
      body.appendChild(h("pre", { class: "j" }, [code]));
      body.scrollTop = 0;
      navBtns.forEach(function (b) {
        var on = b.dataset.key === res.key;
        b.setAttribute("aria-current", on ? "true" : "false");
        // on phones the endpoint list is a horizontal strip: keep the active one in view
        var strip = b.closest(".api-nav");
        if (on && strip && strip.scrollWidth > strip.clientWidth) {
          var l = b.offsetLeft - strip.offsetLeft, r = l + b.offsetWidth;
          if (l < strip.scrollLeft || r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = l - 8;
        }
      });
      backBtn.disabled = at <= 0;
      fwdBtn.disabled = at >= trail.length - 1;

      function done() {
        statusEl.textContent = res.status;
        statusEl.className = "api-status" + (res.code >= 400 ? " is-error" : "");
        metaEl.textContent = "application/json · " + bytes + " B · " + (navigator.onLine ? "served locally" : "served offline");
        if (after) after();
      }
      if (instant || reducedMotion.matches) {
        lines.forEach(function (l) { code.appendChild(lineNode(l)); });
        return done();
      }
      // Stream lines in, like a response arriving; long responses stream faster.
      var gap = Math.max(8, Math.min(28, Math.round(700 / lines.length)));
      var i = 0;
      setTimeout(function step() {
        if (id !== run) return;
        if (i < lines.length) {
          code.appendChild(lineNode(lines[i++]));
          setTimeout(step, gap);
        } else done();
      }, 220);
    }

    function send(method, path, opts) {
      opts = opts || {};
      var res = apiRoute(method, path);
      if (!opts.fromHistory) {
        trail = trail.slice(0, at + 1);
        trail.push({ method: res.method, path: res.path });
        at = trail.length - 1;
      }
      var after = null;
      if (res.key === "hire" && res.code === 202) {
        after = function () {
          setTimeout(function () {
            window.location.href = "mailto:" + P.email + "?subject=" + encodeURIComponent("Role at your company");
          }, 500);
        };
      }
      render(res, opts.instant, after);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      send(methodEl.value, input.value);
    });
    methodEl.addEventListener("change", function () { methodEl.classList.toggle("is-post", methodEl.value === "POST"); });

    // Any element with data-route inside the client (sidebar, hint, links in a response) sends a GET
    root.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-route]") : null;
      if (!el || !root.contains(el)) return;
      e.preventDefault();
      send("GET", el.getAttribute("data-route"));
      if (el.classList.contains("j-route")) body.focus({ preventScroll: true });
    });

    backBtn.addEventListener("click", function () {
      if (at <= 0) return;
      at--;
      send(trail[at].method, trail[at].path, { fromHistory: true });
    });
    fwdBtn.addEventListener("click", function () {
      if (at >= trail.length - 1) return;
      at++;
      send(trail[at].method, trail[at].path, { fromHistory: true });
    });

    copyBtn.addEventListener("click", function () {
      if (!current) return;
      var text = plain(current.body);
      var ok = function () {
        copyBtn.textContent = "Copied";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1400);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, function () {});
      else {
        var ta = h("textarea", { style: "position:fixed;opacity:0" });
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); ok(); } catch (err) { /* nothing to do */ }
        ta.remove();
      }
    });

    document.getElementById("apiHire").addEventListener("click", function () { send("POST", "/v1/hire"); });

    window.addEventListener("online", function () { metaEl.textContent = metaEl.textContent.replace("served offline", "served locally"); });
    window.addEventListener("offline", function () { metaEl.textContent = metaEl.textContent.replace("served locally", "served offline"); });

    // Re-flow the JSON when the panel width changes (e.g. a phone is rotated).
    var lastW = body.clientWidth, rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (Math.abs(body.clientWidth - lastW) < 24 || !current) return;
        lastW = body.clientWidth;
        render(apiRoute(current.method, current.path), true);
      }, 200);
    });

    send("GET", "/v1/joseph");
  }

  /* ---------- Offline: service worker, network status, install ---------- */

  function initOffline() {
    // Empty while online; shows a note above the headline only when the visitor goes offline.
    var status = document.getElementById("netStatus");

    function update() {
      if (!status) return;
      status.innerHTML = navigator.onLine ? "" :
        '<p class="eyebrow is-offline"><span class="status-dot" aria-hidden="true"></span>' +
        "You're offline. This page still works. That's the point.</p>";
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
