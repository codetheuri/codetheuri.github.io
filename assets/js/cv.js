(function () {
  "use strict";

  /*
    Single-column CV rendered from assets/data/profile.js.
    One column, standard section names and plain text order keep it readable
    by applicant-tracking systems (ATS) as well as people.
  */

  var P = window.PROFILE;
  var mount = document.getElementById("cv");
  if (!P || !mount) return;

  function h(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] == null) continue;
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

  function host(url) {
    try {
      var u = new URL(url);
      return (u.host + u.pathname).replace(/^www\./, "").replace(/\/$/, "");
    } catch (e) {
      return url;
    }
  }

  function link(url, text) {
    return h("a", { href: url, text: text || host(url) });
  }

  function section(title, children) {
    return h("section", { class: "cv-section" }, [h("h2", { text: title })].concat(children));
  }

  // Join nodes with a visible separator, e.g. "a · b · c"
  function joined(nodes, sep) {
    var out = [];
    nodes.forEach(function (n, i) {
      if (i) out.push(h("span", { class: "dot", text: sep || " · " }));
      out.push(n);
    });
    return out;
  }

  function bullets(items, cls) {
    return h("ul", { class: cls || "cv-points" }, items.map(function (t) { return h("li", { text: t }); }));
  }

  function row(label, value) {
    return h("div", { class: "cv-row" }, [h("h3", { text: label }), h("p", null, [].concat(value))]);
  }

  /* ---- Header ---- */
  var contact = [
    P.location + (P.utcOffsetLabel ? " (" + P.utcOffsetLabel + ")" : ""),
    link("mailto:" + P.email, P.email),
    link(P.phoneHref, P.phone),
    link(P.site)
  ].concat(
    P.links
      .filter(function (l) { return l.label !== "X"; })
      .map(function (l) { return link(l.url, l.text); })
  );

  var header = h("header", { class: "cv-header" }, [
    h("h1", { text: P.name }),
    h("p", { class: "cv-role", text: (P.headline || P.role) + " · Founder, Urizon Software" }),
    h("p", { class: "cv-contact" }, joined(contact)),
    P.openTo || P.workAuth
      ? h("p", { class: "cv-open" }, joined([
          P.openTo ? h("span", null, [h("strong", { text: "Open to: " }), P.openTo]) : null,
          P.workAuth ? h("span", null, [h("strong", { text: "Work authorisation: " }), P.workAuth]) : null
        ].filter(Boolean)))
      : null
  ]);

  /* ---- Experience ---- */
  var experience = P.experience.map(function (e) {
    return h("article", { class: "cv-item" }, [
      h("div", { class: "cv-item-head" }, [
        h("h3", null, [e.role, h("span", { class: "at", text: ", " }), e.url ? link(e.url, e.org) : e.org]),
        h("span", { class: "cv-date", text: (e.start ? e.start + " – " : "") + e.end })
      ]),
      e.place ? h("p", { class: "cv-meta", text: e.place }) : null,
      bullets(e.points)
    ]);
  });

  /* ---- Projects (cv: true): products, then systems, websites, open source ---- */
  var order = { product: 0, system: 1, website: 2, "open-source": 3 };
  var projects = P.work
    .filter(function (w) { return w.cv; })
    .map(function (w, i) { return { w: w, i: i }; })
    .sort(function (a, b) { return order[a.w.category] - order[b.w.category] || a.i - b.i; })
    .map(function (x) {
      var w = x.w;
      var url = w.url || w.repo;
      return h("article", { class: "cv-project" }, [
        h("div", { class: "cv-item-head" }, [
          h("h3", null, [w.name, h("span", { class: "cv-client", text: ", " + w.client })]),
          url ? h("span", { class: "cv-date" }, [link(url)]) : null
        ]),
        h("p", { text: w.cvSummary || w.summary }),
        h("p", { class: "cv-stack", text: (w.stack || []).join(" · ") })
      ]);
    });

  /* ---- Skills, education, languages as label/value rows ---- */
  var skills = P.skills.map(function (s) { return row(s.group, s.items.join(", ")); });

  var education = P.education.map(function (ed) {
    return h("div", { class: "cv-item-head cv-edu" }, [
      h("h3", null, [ed.title, h("span", { class: "cv-client", text: ", " + ed.org })]),
      h("span", { class: "cv-date", text: (ed.note ? ed.note + " " : "") + ed.year })
    ]);
  });

  var today = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  mount.textContent = "";
  mount.appendChild(header);
  mount.appendChild(section("Summary", [h("p", { class: "cv-summary", text: P.summary })]));
  if (P.strengths) mount.appendChild(section("Core strengths", [bullets(P.strengths, "cv-points cv-strengths")]));
  mount.appendChild(section("Experience", experience));
  mount.appendChild(section("Selected projects", projects));
  mount.appendChild(section("Skills", skills));
  mount.appendChild(section("Education", education));
  mount.appendChild(section("Languages", [h("p", { class: "cv-plain", text: P.languages.join(", ") })]));
  mount.appendChild(
    h("footer", { class: "cv-foot" }, ["Updated " + today + " · Portfolio and live projects: ", link(P.site)])
  );

  var btn = document.getElementById("printBtn");
  if (btn) btn.addEventListener("click", function () { window.print(); });
  document.title = "CV — " + P.name;

  // Same service worker as the home page, so the CV also opens offline.
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
