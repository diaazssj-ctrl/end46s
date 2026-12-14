/* ============================================================
   LPF MANAGER 2027 RENEWED — APLICACIÓN
   Router por hash, barra superior, subnavegación, encabezado
   contextual, buscador global, notificaciones y atajos.
   Sin dependencias. Ejecutable en local (file://).
   ============================================================ */
(function () {
  "use strict";

  var LPFM = window.LPFM;
  if (!LPFM) return;

  var icon = LPFM.icon;
  var u = LPFM.u;
  var esc = u.esc;
  var ui = LPFM.ui;

  var screenEl = document.getElementById("screen");
  var bodyEl = document.getElementById("screen-body");
  var headEl = document.getElementById("screen-head");
  var toolbarEl = document.getElementById("screen-toolbar");
  var statusEl = document.getElementById("statusbar");
  var navEl = document.getElementById("mainnav");
  var subnavCatEl = document.getElementById("subnav-cat");
  var subnavItemsEl = document.getElementById("subnav-items");
  var subnavRightEl = document.getElementById("subnav-right");
  var overlayRoot = document.getElementById("overlay-root");
  var notifTrigger = document.getElementById("notif-trigger");
  var managerTrigger = document.getElementById("manager-trigger");
  var notifBadge = document.getElementById("notif-badge");
  var searchTrigger = document.getElementById("search-trigger");
  var helpTrigger = document.getElementById("help-trigger");
  var continueBtn = document.getElementById("continue-btn");
  var brandBtn = document.getElementById("brand");

  var routeHistory = [];
  var suppressPush = false;
  var notifState = { open: false, filter: "all" };
  var searchOpen = false;
  var searchState = { query: "", index: 0, flat: [], focusBefore: null };

  /* ============================================================
     AYUDANTES
     ============================================================ */
  function club() { return LPFM.state.ui.club; }

  function btn(label, act, arg, opts) {
    opts = opts || {};
    var cls = "btn" + (opts.tone ? " is-" + opts.tone : "") + (opts.cls ? " " + opts.cls : "");
    return '<button class="' + cls + '" type="button" data-act="' + esc(act) + '"' +
      (arg != null && arg !== "" ? ' data-arg="' + esc(arg) + '"' : "") +
      (opts.title ? ' title="' + esc(opts.title) + '"' : "") + ">" +
      (opts.icon ? icon(opts.icon) : "") + esc(label) + "</button>";
  }
  function crest(code, primary, secondary, cls) {
    var c1 = /^#[0-9a-fA-F]{6}$/.test(primary || "") ? primary : "#64b5e6";
    var c2 = /^#[0-9a-fA-F]{6}$/.test(secondary || "") ? secondary : "#d7b26a";
    return '<span class="crest ' + (cls || "") + '" style="background:linear-gradient(150deg,' + c1 + ' 0%,' + c1 + ' 48%,' + c2 + ' 52%,' + c2 + ' 100%);color:#071018" aria-hidden="true">' + esc(String(code || "LPF").slice(0, 4)) + "</span>";
  }
  function clockText() {
    var d = new Date();
    var h = d.getHours(), m = u.pad2(d.getMinutes());
    if (LPFM.state.settings.clock24) return u.pad2(h) + ":" + m;
    var suffix = h >= 12 ? "p. m." : "a. m.";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + m + " " + suffix;
  }
  function saveIndicatorHtml() {
    if (LPFM.dirty) {
      return '<span class="st-save is-dirty">' + icon("save") + ' Cambios sin guardar ' +
        '<button class="st-save-btn" type="button" data-act="data-save-now">Guardar</button></span>';
    }
    return '<span class="st-save">' + icon("checkCircle") + " Guardado " +
      esc(LPFM.lastSaved ? u.friendlyStamp(LPFM.lastSaved) : "localmente") + "</span>";
  }
  function norm(text) {
    return String(text == null ? "" : text).toLowerCase()
      .normalize ? String(text == null ? "" : text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") : String(text == null ? "" : text).toLowerCase();
  }
  function matches(text, q) { return norm(text).indexOf(norm(q)) !== -1; }
  function hl(text, q) {
    var src = String(text == null ? "" : text);
    var needle = String(q || "").toLowerCase();
    if (!needle) return esc(src);
    var lower = src.toLowerCase();
    var out = "", i = 0, idx;
    while ((idx = lower.indexOf(needle, i)) !== -1) {
      out += esc(src.slice(i, idx)) + "<mark>" + esc(src.slice(idx, idx + needle.length)) + "</mark>";
      i = idx + needle.length;
    }
    return out + esc(src.slice(i));
  }

  /* ============================================================
     RUTAS
     ============================================================ */
  function validRoute(route) {
    if (!route || typeof route !== "string") return false;
    var parts = route.split("/");
    if (parts.length !== 2) return false;
    var f = LPFM.findSection(parts[0], parts[1]);
    return !!f;
  }
  function parseHash() {
    var raw = String(window.location.hash || "").replace(/^#\/?/, "").split("?")[0];
    if (!raw) return null;
    var parts = raw.split("/").filter(Boolean).map(function (p) {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    if (!parts.length) return null;
    var cat = LPFM.findCategory(parts[0]);
    if (!cat) return null;
    var sec = cat.sections.filter(function (s) { return s.id === parts[1]; })[0] || cat.sections[0];
    if (!sec) return null;
    return {
      route: cat.id + "/" + sec.id,
      category: cat,
      section: sec,
      adjusted: sec.id !== parts[1]
    };
  }
  function initialRoute() {
    var s = LPFM.state.settings;
    if (s.startRoute && s.startRoute !== "__last" && validRoute(s.startRoute)) return s.startRoute;
    if (LPFM.state.meta && validRoute(LPFM.state.meta.lastRoute)) return LPFM.state.meta.lastRoute;
    return "portal/panel";
  }
  function currentTab(found) {
    var sec = found.section;
    var tabs = sec.tabs || [];
    var valid = function (id) { return id && (!tabs.length || tabs.some(function (t) { return t.id === id; })); };
    var t = null;
    if (typeof sec.getActiveTab === "function") {
      try { t = sec.getActiveTab(); } catch (e) { t = null; }
    }
    if (!valid(t)) t = LPFM.tabState[found.route];
    if (!valid(t)) t = tabs[0] ? tabs[0].id : null;
    return t;
  }
  function makeContext(found) {
    return {
      route: found.route,
      tab: currentTab(found),
      category: found.category,
      section: found.section
    };
  }

  /* ============================================================
     BARRA SUPERIOR
     ============================================================ */
  function renderMainNav() {
    if (!navEl) return;
    navEl.innerHTML = LPFM.NAV.map(function (cat) {
      return '<button class="nav-item" type="button" data-act="nav-go" data-arg="' + esc(cat.id) + '" title="' + esc(cat.label + " · " + cat.desc) + '">' +
        icon(cat.icon) + '<span class="nav-label">' + esc(cat.label) + "</span></button>";
    }).join("");
  }

  function syncChrome() {
    var s = LPFM.state.settings;
    var mName = document.getElementById("manager-name");
    var mRole = document.getElementById("manager-role");
    var mAvatar = document.getElementById("manager-avatar");
    if (mName) mName.textContent = s.userName;
    if (mRole) mRole.textContent = s.userRole;
    if (mAvatar) mAvatar.textContent = s.userInitials || LPFM.data.initials(s.userName) || "EN";
    if (notifBadge) {
      var unread = LPFM.data.notifUnread();
      notifBadge.textContent = String(unread);
      notifBadge.classList.toggle("is-zero", unread === 0);
    }
    if (navEl) {
      Array.prototype.forEach.call(navEl.querySelectorAll("[data-act='nav-go']"), function (b) {
        var active = LPFM.currentRoute && LPFM.currentRoute.split("/")[0] === b.getAttribute("data-arg");
        b.classList.toggle("is-active", !!active);
        if (active) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
      });
    }
    if (document.title) {
      var found = LPFM.currentRoute ? LPFM.findSection.apply(null, LPFM.currentRoute.split("/")) : null;
      document.title = found ? found.section.label + " · " + found.category.label + " — LPF Manager 2027 Renewed" : "LPF Manager 2027 Renewed — Fase 1";
    }
    if (notifState.open) refreshNotifPanel();
  }
  LPFM.syncChrome = syncChrome;

  /* ============================================================
     SUBNAVEGACIÓN
     ============================================================ */
  function subCount(cat, sec) {
    if (cat.id === "portal" && sec.id === "bandeja") return LPFM.data.inboxUnread();
    if (cat.id === "portal" && sec.id === "tareas") {
      var tc = LPFM.data.taskCounts();
      return tc.total - tc.done;
    }
    return 0;
  }

  function renderSubnav(found) {
    if (!subnavCatEl || !subnavItemsEl || !subnavRightEl) return;
    var cat = found.category, current = found.section;
    subnavCatEl.innerHTML = icon(cat.icon) + "<span>" + esc(cat.label) + "</span>";
    subnavItemsEl.innerHTML = cat.sections.map(function (sec) {
      var active = sec.id === current.id;
      var count = subCount(cat, sec);
      return '<button class="subnav-item' + (active ? " is-active" : "") + '" type="button" data-act="go" data-arg="' + esc(cat.id + "/" + sec.id) + '"' +
        (active ? ' aria-current="page"' : "") + ' title="' + esc(sec.label + " · " + sec.context) + '">' +
        esc(sec.label) +
        (count ? '<span class="sub-count">' + count + "</span>" : "") +
        (sec.phase > 1 ? '<span class="sub-phase">F' + sec.phase + "</span>" : "") +
        "</button>";
    }).join("");

    var c = club();
    var tc = LPFM.data.taskCounts();
    subnavRightEl.innerHTML =
      '<button class="club-chip" type="button" data-act="go" data-arg="club/identidad" title="' + esc(c.name + " · " + c.stadium) + '">' +
      crest(c.short, c.primary, c.secondary) +
      '<span class="club-name"><b>' + esc(c.short) + "</b> · " + esc(c.name) + "</span></button>" +
      '<span class="phase-pill" title="Fase 1: interfaz y menú">Fase ' + LPFM.PHASE + " · Interfaz</span>" +
      '<span class="sr-only" data-sub-status>' + (tc.total - tc.done) + " tareas abiertas</span>";
  }

  /* ============================================================
     ENCABEZADO CONTEXTUAL
     ============================================================ */
  function actionButton(a) {
    return btn(a.label, a.act, a.arg, { icon: a.icon, tone: a.tone, cls: "is-sm" });
  }

  function renderHead(found) {
    if (!headEl) return;
    var cat = found.category, sec = found.section;
    var tabs = sec.tabs || [];
    var active = currentTab(found);
    var isHome = cat.id === "portal" && sec.id === "panel";
    var tabsHtml = tabs.length ? '<div class="sh-tabs" role="tablist" aria-label="Vistas de ' + esc(sec.label) + '">' +
      tabs.map(function (t) {
        return '<button class="sh-tab' + (t.id === active ? " is-active" : "") + '" type="button" role="tab" aria-selected="' + (t.id === active ? "true" : "false") + '" data-tab="' + esc(t.id) + '">' + esc(t.label) + "</button>";
      }).join("") + "</div>" : "";
    var actions = (sec.actions || []).map(actionButton).join("");
    var more = '<button class="btn is-icon is-sm" type="button" data-act="section-menu" data-menu-trigger title="Más opciones" aria-label="Más opciones de la sección">' + icon("more") + "</button>";
    headEl.innerHTML =
      '<div class="sh-main">' +
      (isHome ? "" : '<button class="sh-back" type="button" data-act="back" title="Volver a la sección anterior" aria-label="Volver">' + icon("arrowLeft") + "</button>") +
      '<div class="sh-titles">' +
      '<span class="sh-eyebrow"><span class="cat">' + esc(cat.label) + '</span><span class="sep">/</span><span>' + esc(sec.label) + "</span></span>" +
      '<h1 class="sh-title">' + esc(sec.label) + "</h1>" +
      '<span class="sh-context">' + esc(sec.context || cat.desc || "") +
      '<span class="dot-sep"></span><b>Fase ' + (sec.phase || 1) + "</b>" +
      (sec.phase > 1 ? '<span class="phase-badge phase-' + sec.phase + '">' + icon("lock") + "F" + sec.phase + "</span>" : '<span class="tag ok">Disponible</span>') +
      "</span></div></div>" +
      tabsHtml +
      '<div class="sh-actions">' + actions + more + "</div>";
  }

  /* ============================================================
     BARRA DE HERRAMIENTAS Y CUERPO
     ============================================================ */
  function renderToolbar(found, ctx) {
    if (!toolbarEl) return;
    var html = "";
    if (typeof found.section.toolbar === "function") {
      try { html = found.section.toolbar(ctx) || ""; }
      catch (e) {
        if (window.console && console.error) console.error("[LPFM] Error en toolbar:", found.route, e);
        html = '<div class="toolbar-group toolbar-note">' + icon("alert") + " No se pudo construir la barra de herramientas.</div>";
      }
    }
    toolbarEl.innerHTML = html;
    // Las acciones principales ya están en el encabezado contextual. Para no
    // duplicar botones a pocos píxeles de distancia, se quitan de la barra de
    // herramientas los que repiten una acción del encabezado.
    var headerKeys = {};
    (found.section.actions || []).forEach(function (a) {
      if (!a || !a.act) return;
      headerKeys[a.act + "|" + (a.arg || "")] = true;
    });
    if (Object.keys(headerKeys).length) {
      Array.prototype.forEach.call(toolbarEl.querySelectorAll("[data-act]"), function (el) {
        var key = (el.getAttribute("data-act") || "") + "|" + (el.getAttribute("data-arg") || "");
        if (headerKeys[key]) el.parentNode.removeChild(el);
      });
      // Limpiar grupos y separadores que quedaron sin contenido útil.
      Array.prototype.forEach.call(toolbarEl.querySelectorAll(".toolbar-group"), function (g) {
        if (!g.textContent.trim() && !g.querySelector("button, input, select, a")) g.parentNode.removeChild(g);
      });
      var seps = toolbarEl.querySelectorAll(".toolbar-sep");
      for (var i = seps.length - 1; i >= 0; i--) {
        var s = seps[i];
        var prev = s.previousElementSibling, next = s.nextElementSibling;
        if (!prev || !next) s.parentNode.removeChild(s);
      }
      if (!toolbarEl.querySelector("button, input, select, a")) {
        toolbarEl.innerHTML = "";
      }
    }
    toolbarEl.classList.toggle("is-empty", !toolbarEl.innerHTML.trim());
  }

  function errorPanel(found, err) {
    return '<div class="stack">' + ui.callout("Esta vista no pudo dibujarse. Es un problema de la interfaz, no de tus datos. Probá recargar la página.", "bad", "xCircle") +
      ui.panel({
        title: "Detalle técnico", icon: "alert",
        body: '<div class="fs-10 muted">Sección: <b class="num">' + esc(found.route) + "</b><br>Error: <span class=\"num\">" + esc(err && err.message ? err.message : String(err)) + "</span></div>",
        foot: '<button class="btn is-sm" type="button" data-act="refresh-interface">' + icon("refresh") + " Reintentar</button>"
      }) + "</div>";
  }

  function renderBody(found, ctx) {
    if (!bodyEl) return;
    var html = "";
    try {
      html = found.section.render(ctx) || "";
    } catch (e) {
      if (window.console && console.error) console.error("[LPFM] Error al renderizar:", found.route, e);
      html = errorPanel(found, e);
    }
    bodyEl.innerHTML = html;
    bodyEl.classList.toggle("is-flush", !!found.section.flush);
    if (typeof found.section.mount === "function") {
      try { found.section.mount(bodyEl, ctx); }
      catch (e2) {
        if (window.console && console.error) console.error("[LPFM] Error al montar:", found.route, e2);
      }
    }
  }

  function renderStatus(found) {
    if (!statusEl) return;
    var c = club();
    statusEl.innerHTML =
      '<span class="st-brand"><i></i>LPF MANAGER 2027 RENEWED</span>' +
      '<span class="st-sep">|</span>' +
      '<span class="st-route">' + icon("route") + ' <b>' + esc(found.category.label) + "</b> / " + esc(found.section.label) +
      ' <span class="dim num">#/' + esc(found.route) + "</span></span>" +
      '<span class="st-right">' +
      '<span class="st-item" title="Club de demostración">' + icon("shield") + ' <span data-st-club>' + esc(c.short) + "</span></span>" +
      '<span class="st-item" title="Persistencia local">' + icon("database") + " " + (LPFM.store.available() ? "localStorage" : "memoria") + "</span>" +
      '<span class="st-item">' + icon("layers") + " Fase " + LPFM.PHASE + " · Interfaz y menú</span>" +
      '<span data-st-save-wrap>' + saveIndicatorHtml() + "</span>" +
      '<span class="st-item">' + icon("clock") + ' <span data-st-clock>' + esc(clockText()) + "</span></span>" +
      "</span>";
  }

  LPFM.syncStatusBar = function () {
    if (!statusEl) return;
    var wrap = statusEl.querySelector("[data-st-save-wrap]");
    if (wrap) wrap.innerHTML = saveIndicatorHtml();
    var clock = statusEl.querySelector("[data-st-clock]");
    if (clock) clock.textContent = clockText();
    var clubShort = statusEl.querySelector("[data-st-club]");
    if (clubShort) clubShort.textContent = club().short;
    if (notifBadge) {
      var unread = LPFM.data.notifUnread();
      notifBadge.textContent = String(unread);
      notifBadge.classList.toggle("is-zero", unread === 0);
    }
  };

  /* ============================================================
     PINTADO DE RUTA
     ============================================================ */
  function closeTransientLayers() {
    if (notifState.open) closeNotifs();
    if (searchOpen) closeSearch(false);
    try { if (LPFM.menu.isOpen && LPFM.menu.isOpen()) LPFM.menu.close(); } catch (e) { /* noop */ }
    try { if (LPFM.modal.count && LPFM.modal.count()) LPFM.modal.closeAll(); } catch (e2) { /* noop */ }
  }

  function paint(found, opts) {
    opts = opts || {};
    var previousRoute = LPFM.currentRoute;
    // Al cambiar de sección, cualquier capa flotante (modal, menú, buscador o
    // notificaciones) pertenece a la vista anterior y debe cerrarse.
    if (previousRoute && previousRoute !== found.route) closeTransientLayers();
    LPFM.currentRoute = found.route;
    if (!suppressPush) {
      if (previousRoute && previousRoute !== found.route) {
        if (routeHistory[routeHistory.length - 1] !== previousRoute) routeHistory.push(previousRoute);
      }
      if (routeHistory[routeHistory.length - 1] !== found.route) routeHistory.push(found.route);
    }
    suppressPush = false;

    LPFM.catLast = LPFM.catLast || {};
    LPFM.catLast[found.category.id] = found.section.id;
    if (LPFM.state.meta) LPFM.state.meta.lastRoute = found.route;
    if (LPFM.state.settings.autosave) LPFM.store.save(true);

    var ctx = makeContext(found);
    renderSubnav(found);
    renderHead(found);
    renderToolbar(found, ctx);
    if (opts.keepScroll !== true && bodyEl) {
      bodyEl.style.scrollBehavior = "auto";
      bodyEl.scrollTop = 0;
      bodyEl.style.scrollBehavior = "";
    }
    renderBody(found, ctx);
    renderStatus(found);
    syncChrome();
    if (LPFM.syncStatusBar) LPFM.syncStatusBar();
  }

  LPFM.renderRoute = function (route) {
    var parts = String(route || "").split("/");
    var found = parts.length === 2 ? LPFM.findSection(parts[0], parts[1]) : null;
    if (!found) { window.location.hash = "#/" + initialRoute(); return; }
    paint(found);
  };

  LPFM.rerender = function (opts) {
    opts = opts || {};
    if (!LPFM.currentRoute) return;
    var parts = LPFM.currentRoute.split("/");
    var found = LPFM.findSection(parts[0], parts[1]);
    if (!found) return;

    var active = document.activeElement;
    var filterKey = active && active.getAttribute ? active.getAttribute("data-filter-key") : null;
    var sel = null;
    if (filterKey && typeof active.selectionStart === "number") sel = [active.selectionStart, active.selectionEnd];
    var scrollTop = bodyEl ? bodyEl.scrollTop : 0;

    paint(found, { keepScroll: true });

    if (bodyEl) bodyEl.scrollTop = scrollTop;
    if (filterKey) {
      var input = bodyEl ? bodyEl.querySelector('[data-filter-key="' + filterKey.replace(/"/g, '\\"') + '"]') : null;
      if (input) {
        try {
          input.focus({ preventScroll: true });
          if (sel) input.setSelectionRange(sel[0], sel[1]);
        } catch (e) { /* noop */ }
      }
    }
  };

  function handleHash() {
    var found = parseHash();
    if (!found) {
      var fallback = initialRoute();
      try { window.history.replaceState(null, "", "#/" + fallback); }
      catch (e) { window.location.hash = "#/" + fallback; return; }
      found = parseHash();
      if (!found) return;
    }
    if (found.adjusted) {
      try { window.history.replaceState(null, "", "#/" + found.route); }
      catch (e) { window.location.hash = "#/" + found.route; return; }
    }
    paint(found);
  }

  function goBack() {
    if (routeHistory.length > 1) {
      routeHistory.pop();
      var target = routeHistory[routeHistory.length - 1];
      suppressPush = true;
      LPFM.navigate(target);
    } else {
      suppressPush = true;
      LPFM.navigate("portal/panel");
    }
  }

  /* ============================================================
     ACCIONES DE APLICACIÓN
     ============================================================ */
  LPFM.actions["nav-go"] = function (arg) {
    // Si la categoría cambia, abrir la última sección vista dentro de ella.
    var cat = LPFM.findCategory(arg);
    if (!cat) return;
    var last = LPFM.catLast && LPFM.catLast[arg];
    var sec = last ? cat.sections.filter(function (x) { return x.id === last; })[0] : null;
    LPFM.navigate(arg + "/" + (sec ? sec.id : cat.sections[0].id));
  };
  LPFM.actions["brand-home"] = function () {
    var s = LPFM.state.settings;
    var target = s.startRoute && s.startRoute !== "__last" && validRoute(s.startRoute) ? s.startRoute : initialRoute();
    LPFM.navigate(target);
  };
  LPFM.actions["back"] = goBack;
  LPFM.actions["refresh-interface"] = function () {
    LPFM.rerender();
    LPFM.toast("Interfaz actualizada", "La vista se volvió a dibujar sin recargar la página.", "ok");
  };
  LPFM.actions["tab"] = function (arg) {
    var current = LPFM.currentRoute;
    var targetRoute = current;
    var tabId = String(arg || "");
    if (tabId.indexOf("|") !== -1) {
      var p = tabId.split("|");
      targetRoute = p[0];
      tabId = p[1];
    }
    var parts = String(targetRoute || "").split("/");
    var found = parts.length === 2 ? LPFM.findSection(parts[0], parts[1]) : null;
    if (!found || !tabId) return;
    var tabs = found.section.tabs || [];
    if (tabs.length && !tabs.some(function (t) { return t.id === tabId; })) return;
    LPFM.tabState[targetRoute] = tabId;
    if (typeof found.section.onTab === "function") {
      try { found.section.onTab(tabId); } catch (e) { if (window.console) console.warn(e); }
    }
    if (targetRoute !== LPFM.currentRoute) LPFM.navigate(targetRoute);
    else LPFM.rerender();
  };
  LPFM.actions["continue"] = function () {
    LPFM.modal.phase("Continuar · avance de calendario", 3,
      "La acción Continuar no simula partidos, días ni temporadas en la Fase 1. El avance de calendario y el motor de simulación se habilitan en la Fase 3.");
  };
  LPFM.actions["copy-route"] = function () {
    LPFM.copyText("#/" + (LPFM.currentRoute || "portal/panel"));
  };
  LPFM.actions["copy-link"] = function () {
    var base = window.location.href.split("#")[0];
    LPFM.copyText(base + "#/" + (LPFM.currentRoute || "portal/panel"));
  };
  LPFM.actions["section-menu"] = function (arg, el) {
    if (!el) return;
    LPFM.menu.fromAnchor(el, {
      align: "right",
      head: { title: "Sección actual", sub: LPFM.currentRoute || "" },
      items: [
        { heading: "Opciones de interfaz" },
        { label: "Copiar enlace de la sección", icon: "link", act: "copy-link" },
        { label: "Copiar ruta interna", icon: "route", act: "copy-route" },
        { label: "Abrir buscador", icon: "search", act: "open-search", hint: "/" },
        { sep: true },
        { label: "Hoja de ruta", icon: "route", act: "go", arg: "sistema/acerca" },
        { label: "Atajos de teclado", icon: "keyboard", act: "go", arg: "sistema/atajos" },
        { label: "Exportar configuración", icon: "export", act: "export-data" }
      ]
    });
  };
  LPFM.actions["open-help"] = function () { openHelp(); };
  LPFM.actions["open-search"] = function () { openSearch(); };
  LPFM.actions["open-notifs"] = function () { toggleNotifs(true); };

  /* ============================================================
     BUSCADOR GLOBAL
     ============================================================ */
  var QUICK_ACTIONS = [
    { title: "Nueva tarea", sub: "Crear una tarea local en el Portal", icon: "tasks", act: "task-new" },
    { title: "Nuevo evento", sub: "Agendar un evento en el calendario local", icon: "calendarPlus", act: "cal-new" },
    { title: "Nueva nota del club", sub: "Guardar una nota de planificación", icon: "edit", act: "note-new" },
    { title: "Exportar configuración", sub: "Descargar un JSON local con todo el estado", icon: "export", act: "export-data" },
    { title: "Notificaciones", sub: "Abrir el centro de notificaciones", icon: "bell", act: "open-notifs" },
    { title: "Ayuda y atajos", sub: "Ver el resumen de la Fase 1 y las teclas activas", icon: "help", act: "open-help" },
    { title: "Preferencias", sub: "Perfil, pantalla de inicio y comportamiento", icon: "settings", act: "go", arg: "sistema/preferencias" },
    { title: "Apariencia", sub: "Acento, densidad y vista previa", icon: "palette", act: "go", arg: "sistema/apariencia" },
    { title: "Hoja de ruta", sub: "Las cinco fases del proyecto", icon: "route", act: "go", arg: "sistema/acerca" }
  ];

  function searchGroups(q) {
    var groups = [];
    var query = String(q || "").trim();

    var sectionItems = [];
    LPFM.NAV.forEach(function (cat) {
      cat.sections.forEach(function (sec) {
        if (!query || matches(cat.label + " " + sec.label + " " + sec.context + " " + cat.desc, query)) {
          sectionItems.push({
            icon: sec.icon || cat.icon,
            title: sec.label,
            sub: cat.label + " · " + (sec.context || cat.desc),
            route: cat.id + "/" + sec.id,
            hint: sec.phase > 1 ? "Fase " + sec.phase : "Abrir"
          });
        }
      });
    });
    if (query) sectionItems = sectionItems.slice(0, 12); else sectionItems = sectionItems.slice(0, 8);
    if (sectionItems.length) groups.push({ label: query ? "Secciones" : "Secciones sugeridas", icon: "layers", items: sectionItems });

    var actions = QUICK_ACTIONS.filter(function (a) { return !query || matches(a.title + " " + a.sub, query); });
    if (actions.length) groups.push({ label: "Acciones rápidas", icon: "sparkles", items: actions.slice(0, query ? 7 : 5) });

    if (query) {
      var items = [];
      LPFM.state.ui.tasks.forEach(function (t) {
        if (matches(t.title + " " + t.detail + " " + t.owner, query)) {
          items.push({
            icon: "tasks", title: t.title, sub: "Tarea · " + t.status + " · vence " + u.fmtDate(t.due),
            route: "portal/tareas", hint: "Abrir",
            apply: function () { LPFM.tabState["portal/tareas"] = "lista"; }
          });
        }
      });
      LPFM.state.ui.notes.forEach(function (n) {
        if (matches(n.title + " " + n.body + " " + n.tag, query)) {
          items.push({
            icon: "edit", title: n.title, sub: "Nota del club · " + n.tag,
            route: "club/notas", hint: "Abrir",
            apply: function () { LPFM.filters.noteQ = n.title; LPFM.filters.noteTag = "all"; }
          });
        }
      });
      LPFM.state.ui.calEvents.forEach(function (e) {
        if (matches(e.title + " " + e.note + " " + e.type, query)) {
          items.push({
            icon: "calendar", title: e.title, sub: "Evento · " + u.fmtDate(e.date) + " · " + e.type,
            route: "portal/calendario", hint: "Abrir",
            apply: function () {
              LPFM.filters.calAnchor = e.date;
              LPFM.filters.calView = "agenda";
              LPFM.viewState.calSel = e.id;
            }
          });
        }
      });
      LPFM.data.news().forEach(function (n) {
        if (matches(n.title + " " + n.excerpt + " " + n.category, query)) {
          items.push({
            icon: "news", title: n.title, sub: "Noticia · " + n.category + " · " + u.fmtDate(n.date),
            route: "portal/noticias", hint: "Abrir",
            apply: function () { LPFM.viewState.newsSel = n.id; LPFM.filters.newsTab = "todas"; }
          });
        }
      });
      LPFM.data.inbox().forEach(function (m) {
        if (matches(m.subject + " " + m.from + " " + m.preview, query)) {
          items.push({
            icon: "inbox", title: m.subject, sub: "Mensaje · " + m.from,
            route: "portal/bandeja", hint: "Abrir",
            apply: function () { LPFM.filters.inboxFolder = "recibidos"; LPFM.viewState.inboxSel = m.id; }
          });
        }
      });
      LPFM.state.ui.activity.forEach(function (a) {
        if (matches(a.title + " " + a.detail + " " + a.type, query)) {
          items.push({
            icon: a.icon || "activity", title: a.title, sub: "Actividad · " + u.fmtDate(a.time) + " · " + a.type,
            route: "portal/actividad", hint: "Abrir",
            apply: function () { LPFM.filters.actQ = a.title; LPFM.filters.actType = "all"; }
          });
        }
      });
      if (items.length) groups.push({ label: "Tus elementos", icon: "database", items: items.slice(0, 9) });
    }

    if (!query && LPFM.state.ui.savedSearches && LPFM.state.ui.savedSearches.length) {
      groups.push({
        label: "Búsquedas guardadas", icon: "star",
        items: LPFM.state.ui.savedSearches.slice(0, 6).map(function (s) {
          return {
            icon: "search", title: s.q, sub: "Guardada " + u.fmtRelative(s.date), hint: "Quitar",
            apply: function () { searchState.query = s.q; var input = document.getElementById("global-search"); if (input) { input.value = s.q; input.focus(); } searchState.index = 0; renderSearchResults(); },
            keepOpen: true, del: true, id: s.id
          };
        })
      });
    }
    return groups;
  }

  function searchEmptyHtml(q) {
    return '<div class="search-empty">' + icon("search") +
      "<div><b>Sin coincidencias para «" + esc(q) + "»</b></div>" +
      '<div class="mt-4 fs-10">Probá con «calendario», «tarea», «apariencia» o el nombre de una sección.</div></div>';
  }

  function renderSearchResults() {
    var host = document.getElementById("search-results");
    var saveBtn = document.querySelector("[data-search-save]");
    if (!host) return;
    var q = searchState.query;
    var groups = searchGroups(q);
    var flat = [];
    var html = "";
    groups.forEach(function (g) {
      if (!g.items.length) return;
      html += '<div class="search-group-label">' + icon(g.icon) + "<span>" + esc(g.label) + '</span><span class="count">' + g.items.length + "</span></div>";
      g.items.forEach(function (it) {
        var idx = flat.length;
        flat.push(it);
        html += '<button class="search-item' + (idx === searchState.index ? " is-focused" : "") + '" type="button" data-sr-idx="' + idx + '">' +
          '<span class="si-icon">' + icon(it.icon || "circle") + "</span>" +
          '<span class="si-body"><span class="si-title">' + hl(it.title, q) + "</span><span class=\"si-sub\">" + esc(it.sub || "") + "</span></span>" +
          (it.del ? '<span class="si-go" data-saved-del="' + esc(it.id) + '" title="Quitar búsqueda guardada">×</span>' : '<span class="si-go">' + esc(it.hint || "Abrir") + "</span>") +
          "</button>";
      });
    });
    if (!flat.length) html = searchEmptyHtml(q);
    host.innerHTML = html;
    searchState.flat = flat;
    if (searchState.index >= flat.length) searchState.index = Math.max(0, flat.length - 1);
    if (saveBtn) saveBtn.disabled = !q.trim() || (LPFM.state.ui.savedSearches || []).some(function (s) { return norm(s.q) === norm(q); });
    focusSearchItem();
  }

  function focusSearchItem() {
    var host = document.getElementById("search-results");
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll(".search-item"), function (el) {
      el.classList.toggle("is-focused", Number(el.getAttribute("data-sr-idx")) === searchState.index);
    });
    var active = host.querySelector(".search-item.is-focused");
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: "nearest" }); } catch (e) { /* noop */ }
    }
  }

  function chooseSearchItem(idx) {
    var item = searchState.flat[idx];
    if (!item) return;
    if (item.apply) { try { item.apply(); } catch (e) { if (window.console) console.warn(e); } }
    // Las búsquedas guardadas sólo rellenan la consulta y mantienen el
    // buscador abierto; el resto de resultados navega o ejecuta una acción.
    if (item.keepOpen) return;
    closeSearch(false);
    if (item.act && item.act !== "open-search") LPFM.dispatch(item.act, item.arg);
    else if (item.route) LPFM.navigate(item.route);
  }

  function removeSavedSearch(id) {
    LPFM.state.ui.savedSearches = (LPFM.state.ui.savedSearches || []).filter(function (s) { return s.id !== id; });
    LPFM.store.save(true);
    LPFM.toast("Búsqueda eliminada", "Se quitó de las búsquedas guardadas.", "ok");
    renderSearchResults();
  }

  function saveSearch() {
    var q = searchState.query.trim();
    if (!q) return;
    var list = LPFM.state.ui.savedSearches = LPFM.state.ui.savedSearches || [];
    if (list.some(function (s) { return norm(s.q) === norm(q); })) {
      LPFM.toast("Ya estaba guardada", "Esa búsqueda ya existe en tu lista local.", "info");
      return;
    }
    list.unshift({ id: u.uid("search"), q: q, date: u.todayISO() });
    if (list.length > 12) list.length = 12;
    LPFM.store.save(true);
    LPFM.toast("Búsqueda guardada", "«" + q + "» quedó en la lista local.", "ok");
    renderSearchResults();
  }

  function openSearch() {
    if (searchOpen) {
      var existing = document.getElementById("global-search");
      if (existing) { existing.focus(); existing.select(); }
      return;
    }
    if (notifState.open) closeNotifs();
    LPFM.menu.close();
    if (LPFM.modal.count()) LPFM.modal.closeAll();
    searchOpen = true;
    searchState.focusBefore = document.activeElement;
    searchState.query = "";
    searchState.index = 0;
    if (!overlayRoot) return;

    var layer = document.createElement("div");
    layer.className = "search-layer";
    layer.setAttribute("data-search-layer", "");
    layer.innerHTML =
      '<div class="search-panel" role="dialog" aria-modal="true" aria-label="Buscador global">' +
      '<div class="search-input-row">' + icon("search") +
      '<input id="global-search" type="text" autocomplete="off" spellcheck="false" placeholder="Buscar secciones, acciones, tareas, notas y eventos…" aria-label="Buscar en toda la interfaz" aria-controls="search-results">' +
      '<span class="kbd">Esc</span></div>' +
      '<div class="search-scope"><span>Ámbito: <b>toda la interfaz</b></span><span>·</span><span>' + LPFM.NAV.length + ' categorías · ' + countSections() + ' subsecciones</span><span class="spacer"></span><span class="scope-hint">' + icon("keyboard") + ' ↑ ↓ mover · Enter abrir</span></div>' +
      '<div class="search-results" id="search-results" role="listbox" aria-label="Resultados"></div>' +
      '<div class="search-foot"><span class="hint"><span class="kbd">↑</span><span class="kbd">↓</span> mover</span><span class="hint"><span class="kbd">Enter</span> abrir</span><span class="hint"><span class="kbd">Esc</span> cerrar</span><span class="spacer"></span>' +
      '<button class="btn is-ghost is-sm" type="button" data-search-save disabled>' + icon("star") + " Guardar búsqueda</button></div></div>";
    overlayRoot.appendChild(layer);

    var input = document.getElementById("global-search");
    layer.addEventListener("mousedown", function (ev) { if (ev.target === layer) closeSearch(); });
    layer.addEventListener("click", function (ev) {
      var save = ev.target.closest ? ev.target.closest("[data-search-save]") : null;
      if (save && !save.disabled) { ev.preventDefault(); saveSearch(); return; }
      var del = ev.target.closest ? ev.target.closest("[data-saved-del]") : null;
      if (del) { ev.preventDefault(); ev.stopPropagation(); removeSavedSearch(del.getAttribute("data-saved-del")); return; }
      var item = ev.target.closest ? ev.target.closest("[data-sr-idx]") : null;
      if (item) { ev.preventDefault(); chooseSearchItem(Number(item.getAttribute("data-sr-idx"))); }
    });
    layer.addEventListener("mouseover", function (ev) {
      var item = ev.target.closest ? ev.target.closest("[data-sr-idx]") : null;
      if (!item) return;
      var idx = Number(item.getAttribute("data-sr-idx"));
      if (idx !== searchState.index) { searchState.index = idx; focusSearchItem(); }
    });
    if (input) {
      input.addEventListener("input", function () {
        searchState.query = input.value;
        searchState.index = 0;
        renderSearchResults();
      });
      input.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          if (searchState.flat.length) { searchState.index = (searchState.index + 1) % searchState.flat.length; focusSearchItem(); }
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          if (searchState.flat.length) { searchState.index = (searchState.index - 1 + searchState.flat.length) % searchState.flat.length; focusSearchItem(); }
        } else if (ev.key === "Enter") {
          ev.preventDefault();
          chooseSearchItem(searchState.index);
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          closeSearch();
        }
      });
      setTimeout(function () { try { input.focus(); } catch (e) { /* noop */ } }, 20);
    }
    renderSearchResults();
  }

  function closeSearch(restoreFocus) {
    if (!searchOpen) return;
    var layer = document.querySelector("[data-search-layer]");
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    searchOpen = false;
    searchState.flat = [];
    if (restoreFocus !== false && searchState.focusBefore && searchState.focusBefore.isConnected) {
      try { searchState.focusBefore.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
  }

  function countSections() {
    var n = 0;
    LPFM.NAV.forEach(function (c) { n += c.sections.length; });
    return n;
  }

  /* ============================================================
     NOTIFICACIONES
     ============================================================ */
  function notifListHtml() {
    var all = LPFM.data.notifications();
    var list = notifState.filter === "unread" ? all.filter(function (n) { return n.unread; }) : all;
    if (!list.length) {
      return '<div class="notif-empty">' + icon("bell") + "<div><b>Sin notificaciones" + (notifState.filter === "unread" ? " sin leer" : "") + "</b></div><div class=\"mt-4 fs-10\">Los avisos de la Fase 1 son internos y locales.</div></div>";
    }
    return list.map(function (n) {
      return '<button class="notif-item' + (n.unread ? " is-unread" : "") + '" type="button" data-notif-id="' + esc(n.id) + '" data-notif-route="' + esc(n.route || "") + '">' +
        '<span class="ni-icon">' + icon(n.icon || "bell") + "</span>" +
        '<span class="ni-body"><span class="ni-title">' + esc(n.title) + (n.unread ? '<span class="dot-status"></span>' : "") + "</span>" +
        '<span class="ni-desc">' + esc(n.desc) + "</span>" +
        '<span class="ni-time">' + esc(n.time || "") + "</span></span></button>";
    }).join("");
  }

  function bindNotifPanel(layer) {
    var panel = layer.querySelector(".notif-panel");
    if (!panel) return;
    Array.prototype.forEach.call(panel.querySelectorAll("[data-notif-filter]"), function (b) {
      b.addEventListener("click", function () {
        notifState.filter = b.getAttribute("data-notif-filter");
        refreshNotifPanel();
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll("[data-notif-id]"), function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-notif-id");
        var route = b.getAttribute("data-notif-route");
        markNotifRead(id);
        closeNotifs();
        if (route) LPFM.navigate(route);
      });
    });
    var all = panel.querySelector("[data-notif-all]");
    if (all) all.addEventListener("click", function () {
      LPFM.data.notifications().forEach(function (n) {
        if (LPFM.state.ui.notifRead.indexOf(n.id) === -1) LPFM.state.ui.notifRead.push(n.id);
      });
      LPFM.store.save(true);
      syncChrome();
      refreshNotifPanel();
      LPFM.toast("Notificaciones leídas", "Todos los avisos se marcaron como leídos.", "ok");
    });
    var settings = panel.querySelector("[data-notif-settings]");
    if (settings) settings.addEventListener("click", function () { closeNotifs(); LPFM.navigate("sistema/preferencias"); });
    var close = panel.querySelector("[data-notif-close]");
    if (close) close.addEventListener("click", function () { closeNotifs(); });
  }

  function renderNotifPanel() {
    if (!notifState.open || !overlayRoot) return;
    var layer = overlayRoot.querySelector("[data-notif-layer]");
    if (!layer) return;
    var all = LPFM.data.notifications();
    var unread = all.filter(function (n) { return n.unread; }).length;
    layer.innerHTML =
      '<div class="notif-panel" role="dialog" aria-modal="false" aria-label="Centro de notificaciones">' +
      '<div class="notif-head"><span class="mh-icon" style="display:grid;place-items:center;width:26px;height:26px;border-radius:3px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent-line)">' + icon("bell") + '</span>' +
      '<span class="nh-title"><b>Notificaciones</b><span>' + unread + " sin leer · " + all.length + " avisos locales</span></span>" +
      '<button class="btn is-icon is-sm is-ghost" type="button" data-notif-close title="Cerrar" aria-label="Cerrar notificaciones">' + icon("close") + "</button></div>" +
      '<div class="notif-tabs"><button type="button" data-notif-filter="all" class="' + (notifState.filter === "all" ? "is-active" : "") + '">Todas <span class="count">' + all.length + '</span></button>' +
      '<button type="button" data-notif-filter="unread" class="' + (notifState.filter === "unread" ? "is-active" : "") + '">No leídas <span class="count">' + unread + "</span></button></div>" +
      '<div class="notif-list">' + notifListHtml() + "</div>" +
      '<div class="notif-foot"><button class="btn is-ghost" type="button" data-notif-all>' + icon("check") + " Marcar todo leído</button><span class=\"spacer\"></span>" +
      '<button class="btn is-ghost" type="button" data-notif-settings>' + icon("settings") + " Preferencias</button></div></div>";
    bindNotifPanel(layer);
  }

  function refreshNotifPanel() {
    if (notifState.open) renderNotifPanel();
  }

  function markNotifRead(id) {
    if (!id) return;
    if (LPFM.state.ui.notifRead.indexOf(id) === -1) {
      LPFM.state.ui.notifRead.push(id);
      LPFM.store.save(true);
      if (LPFM.syncStatusBar) LPFM.syncStatusBar();
    }
  }

  function openNotifs() {
    if (notifState.open) return;
    closeSearch(false);
    LPFM.menu.close();
    notifState.open = true;
    notifState.filter = "all";
    if (!overlayRoot) return;
    var layer = document.createElement("div");
    layer.className = "notif-layer";
    layer.setAttribute("data-notif-layer", "");
    layer.addEventListener("mousedown", function (ev) { if (ev.target === layer) closeNotifs(); });
    overlayRoot.appendChild(layer);
    renderNotifPanel();
    if (notifTrigger) { notifTrigger.classList.add("is-open"); notifTrigger.setAttribute("aria-expanded", "true"); }
  }

  function closeNotifs() {
    if (!notifState.open) return;
    var layer = overlayRoot ? overlayRoot.querySelector("[data-notif-layer]") : null;
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    notifState.open = false;
    if (notifTrigger) { notifTrigger.classList.remove("is-open"); notifTrigger.setAttribute("aria-expanded", "false"); }
  }

  function toggleNotifs(forceOpen) {
    if (notifState.open && forceOpen !== true) closeNotifs();
    else if (forceOpen === true && notifState.open) { /* ya abierto */ }
    else openNotifs();
  }

  /* ============================================================
     MENÚ DEL ENTRENADOR Y AYUDA
     ============================================================ */
  function openManagerMenu() {
    if (!managerTrigger) return;
    if (notifState.open) closeNotifs();
    LPFM.menu.fromAnchor(managerTrigger, {
      align: "right",
      head: {
        initials: LPFM.state.settings.userInitials || LPFM.data.initials(LPFM.state.settings.userName),
        title: LPFM.state.settings.userName,
        sub: LPFM.state.settings.userRole + " · " + club().name
      },
      items: [
        { heading: "Sesión local" },
        { label: "Perfil del entrenador", icon: "user", act: "profile-open" },
        { label: "Preferencias", icon: "settings", act: "go", arg: "sistema/preferencias" },
        { label: "Apariencia", icon: "palette", act: "go", arg: "sistema/apariencia" },
        { sep: true },
        { label: "Datos y copia de seguridad", icon: "database", act: "go", arg: "sistema/datos" },
        { label: "Atajos de teclado", icon: "keyboard", act: "go", arg: "sistema/atajos" },
        { label: "Ayuda", icon: "help", act: "open-help", hint: "F1" },
        { sep: true },
        { label: "Acerca del proyecto", icon: "route", act: "go", arg: "sistema/acerca" }
      ]
    });
  }

  function openHelp() {
    if (notifState.open) closeNotifs();
    closeSearch(false);
    var shortcuts = [
      ["/", "Abrir el buscador global"],
      ["Ctrl", "K", "Buscador global (alternativa)"],
      ["F1", "Abrir esta ayuda"],
      ["Mayús", "N", "Centro de notificaciones"],
      ["Esc", "Cerrar la capa superior"],
      ["Alt", "1…8", "Saltar a una categoría"],
      ["↑", "↓", "Recorrer resultados del buscador"],
      ["Enter", "Abrir el resultado seleccionado"]
    ];
    var grid = shortcuts.map(function (s) {
      var keys = s.slice(0, s.length - 1).map(function (k) { return '<span class="kbd">' + esc(k) + "</span>"; }).join("");
      return '<div class="shortcut-row"><span>' + esc(s[s.length - 1]) + '</span><span class="keys">' + keys + "</span></div>";
    }).join("");
    var body =
      '<div class="split-60">' +
      '<div class="stack">' +
      ui.panel({ title: "Cómo moverte", icon: "keyboard", sub: "Atajos activos", body: '<div class="shortcut-grid">' + grid + "</div>" }) +
      ui.panel({ title: "La Fase 1 en una frase", icon: "info", body: '<div class="fs-11 muted" style="line-height:1.55">Toda la interfaz y los menús están disponibles para recorrerlos. Los módulos deportivos muestran su estructura y explican en qué fase se habilitan, sin datos de jugadores, equipos, partidos ni resultados.</div>' }) +
      "</div>" +
      '<div class="stack">' +
      ui.panel({ title: "Qué podés hacer ahora", icon: "checkCircle", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Navegar por 8 categorías y 52 subsecciones con su propia vista.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Usar el Portal: panel, bandeja, noticias, calendario, tareas y actividad.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Probar la pizarra táctica, el planificador semanal, las listas y las notas.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Ajustar apariencia, accesibilidad y exportar o importar la configuración.</span></div>" +
        "</div>" }) +
      ui.panel({ title: "Lo que no existe todavía", icon: "lock", cls: "is-gold", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("lock") + "<span>Jugadores, plantillas, atributos, contratos y mercado de pases.</span></div>" +
        '<div class="insight-row">' + icon("lock") + "<span>Equipos reales, competiciones, resultados, clasificaciones y estadísticas.</span></div>" +
        '<div class="insight-row">' + icon("lock") + "<span>Partidos, simulador, motor de partido y avance de calendario.</span></div>" +
        "</div>" }) +
      ui.callout("El botón <b>Continuar</b> no simula nada: abre un aviso que indica que el avance pertenece a la Fase 3.", "", "shield") +
      "</div></div>";
    LPFM.modal.open({
      title: "Ayuda y atajos",
      eyebrow: "Sistema · Fase 1 · Interfaz y menú",
      icon: "help",
      size: "lg",
      body: body,
      foot: '<span class="foot-note">Todo se guarda sólo en este navegador.</span><span class="spacer"></span>' +
        '<button class="btn" type="button" data-act="go" data-arg="sistema/acerca">' + icon("route") + " Hoja de ruta</button>" +
        '<button class="btn" type="button" data-act="open-search">' + icon("search") + " Buscar</button>" +
        '<button class="btn is-primary" type="button" data-close-modal>Entendido</button>'
    });
  }

  /* ============================================================
     EVENTOS GLOBALES
     ============================================================ */
  function isTyping(ev) {
    var t = ev.target;
    if (!t) return false;
    var tag = (t.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
  }

  function bindEvents() {
    if (brandBtn) brandBtn.addEventListener("click", function () { LPFM.actions["brand-home"](); });
    if (searchTrigger) searchTrigger.addEventListener("click", function () { openSearch(); });
    if (helpTrigger) helpTrigger.addEventListener("click", function () { openHelp(); });
    if (notifTrigger) {
      notifTrigger.setAttribute("data-menu-trigger", "");
      notifTrigger.addEventListener("click", function (ev) { ev.preventDefault(); toggleNotifs(); });
    }
    if (managerTrigger) {
      managerTrigger.setAttribute("data-menu-trigger", "");
      managerTrigger.addEventListener("click", function (ev) { ev.preventDefault(); openManagerMenu(); });
    }
    if (continueBtn) continueBtn.addEventListener("click", function () { LPFM.actions["continue"](); });

    document.addEventListener("click", function (ev) {
      var tab = ev.target.closest ? ev.target.closest("[data-tab]") : null;
      if (tab) {
        ev.preventDefault();
        LPFM.actions["tab"](tab.getAttribute("data-tab"));
        return;
      }
      var act = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (act && !act.disabled) {
        ev.preventDefault();
        LPFM.dispatch(act.getAttribute("data-act"), act.getAttribute("data-arg"), act);
      }
    });

    document.addEventListener("input", function (ev) {
      var input = ev.target.closest ? ev.target.closest("[data-filter-key]") : null;
      if (!input) return;
      LPFM.filters[input.getAttribute("data-filter-key")] = input.value;
      LPFM.rerender({ preserveFocus: true });
    });

    document.addEventListener("keydown", function (ev) {
      var key = ev.key;

      if (key === "Escape") {
        if (LPFM.modal.count()) { ev.preventDefault(); LPFM.modal.close(); return; }
        if (searchOpen) { ev.preventDefault(); closeSearch(); return; }
        if (notifState.open) { ev.preventDefault(); closeNotifs(); return; }
        if (LPFM.menu.isOpen()) { ev.preventDefault(); LPFM.menu.close(); }
        return;
      }

      if ((ev.ctrlKey || ev.metaKey) && key.toLowerCase() === "k") {
        ev.preventDefault();
        openSearch();
        return;
      }
      if (key === "F1") {
        ev.preventDefault();
        openHelp();
        return;
      }
      if (isTyping(ev)) return;

      if (key === "/") {
        ev.preventDefault();
        openSearch();
        return;
      }
      if (ev.shiftKey && key.toLowerCase() === "n") {
        ev.preventDefault();
        toggleNotifs();
        return;
      }
      if (ev.altKey && /^[1-8]$/.test(key)) {
        ev.preventDefault();
        var cat = LPFM.NAV[Number(key) - 1];
        if (cat) LPFM.actions["nav-go"](cat.id);
        return;
      }
      if ((key === "Enter" || key === " ") && ev.target && ev.target.getAttribute && ev.target.getAttribute("data-act") && ev.target.getAttribute("role") === "button") {
        ev.preventDefault();
        LPFM.dispatch(ev.target.getAttribute("data-act"), ev.target.getAttribute("data-arg"), ev.target);
      }
    });

    document.addEventListener("contextmenu", function (ev) {
      var row = ev.target.closest ? ev.target.closest(".data-table tbody tr") : null;
      if (!row || row.classList.contains("empty-row")) return;
      ev.preventDefault();
      var cells = Array.prototype.map.call(row.querySelectorAll("td"), function (td) { return td.innerText.trim(); }).filter(Boolean);
      var text = cells.join(" · ");
      if (text.length > 220) text = text.slice(0, 217) + "…";
      // Para el buscador se usa el texto más representativo de la fila
      // (normalmente el nombre o el detalle), no la primera columna.
      var needle = cells.slice().sort(function (a, b) { return b.length - a.length; })[0] || "";
      LPFM.menu.context(ev.clientX, ev.clientY, {
        head: { title: "Fila de tabla", sub: "Contenido de la interfaz" },
        items: [
          { label: "Copiar contenido de la fila", icon: "copy", act: "ctx-copy", arg: text },
          { label: "Buscar texto en la interfaz", icon: "search", act: "ctx-search", arg: needle },
          { sep: true },
          { label: "Copiar enlace de la sección", icon: "link", act: "copy-link" }
        ]
      });
    });

    window.addEventListener("hashchange", handleHash);
    window.addEventListener("error", function (ev) {
      if (window.console && console.error) console.error("[LPFM] Error no controlado:", ev.error || ev.message);
    });
  }

  LPFM.actions["ctx-copy"] = function (arg) {
    if (arg) LPFM.copyText(arg);
  };
  LPFM.actions["ctx-search"] = function (arg) {
    openSearch();
    var input = document.getElementById("global-search");
    if (input) { input.value = arg || ""; searchState.query = arg || ""; searchState.index = 0; renderSearchResults(); input.focus(); }
  };

  function tickClock() {
    var clock = document.querySelector("[data-st-clock]");
    if (clock) clock.textContent = clockText();
  }

  /* ============================================================
     ARRANQUE
     ============================================================ */
  function boot() {
    LPFM.store.load();
    LPFM.store.apply();
    renderMainNav();
    bindEvents();
    LPFM.syncChrome();
    handleHash();
    if (LPFM.state.settings.autosave) LPFM.store.save(true);
    if (LPFM.syncStatusBar) LPFM.syncStatusBar();
    setInterval(tickClock, 20000);
    if (window.console && console.info) {
      console.info("%cLPF Manager 2027 Renewed", "color:#64b5e6;font-weight:700", "Fase 1 · interfaz y menú ·", countSections(), "subsecciones");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
