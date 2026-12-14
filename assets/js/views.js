/* ============================================================
   LPF MANAGER 2027 RENEWED — VISTAS Y NAVEGACIÓN
   Registro de las 8 categorías y 52 subsecciones.
   Funcionalidad de Fase 1: interfaz, navegación y estado local.
   Ningún módulo deportivo está implementado en esta fase.
   ============================================================ */
(function () {
  "use strict";

  var LPFM = window.LPFM;
  var icon = LPFM.icon;
  var u = LPFM.u;
  var esc = u.esc;
  var ui = LPFM.ui;
  var NAV = LPFM.NAV = LPFM.NAV || [];
  LPFM.viewState = LPFM.viewState || {};

  /* ============================================================
     AYUDANTES DE VISTA
     ============================================================ */
  function btn(label, act, arg, o) {
    o = o || {};
    var cls = "btn " + (o.tone ? "is-" + o.tone + " " : "") + (o.cls || "");
    return '<button class="' + cls.trim() + '" type="button" data-act="' + esc(act) + '"' +
      (arg != null && arg !== "" ? ' data-arg="' + esc(arg) + '"' : "") +
      (o.title ? ' title="' + esc(o.title) + '"' : "") +
      (o.attrs || "") + ">" + (o.icon ? icon(o.icon) : "") + (o.html || esc(label)) + "</button>";
  }
  function iconBtn(iconName, act, arg, title, cls) {
    return '<button class="btn is-icon is-sm ' + (cls || "") + '" type="button" data-act="' + esc(act) + '"' +
      (arg != null && arg !== "" ? ' data-arg="' + esc(arg) + '"' : "") +
      ' title="' + esc(title) + '" aria-label="' + esc(title) + '">' + icon(iconName) + "</button>";
  }
  function safeColor(c, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(String(c || "")) ? c : (fallback || "#64b5e6");
  }
  function crestHtml(code, primary, secondary, cls) {
    var c1 = safeColor(primary), c2 = safeColor(secondary);
    return '<span class="crest ' + (cls || "") + '" style="background:linear-gradient(150deg,' + c1 + ' 0%,' + c1 + ' 48%,' + c2 + ' 52%,' + c2 + ' 100%);color:#071018;text-shadow:none" aria-hidden="true">' + esc(String(code || "LPF").slice(0, 4)) + "</span>";
  }
  function field(label, control, hint) {
    return '<div class="field"><label>' + esc(label) + "</label>" + control + (hint ? '<span class="hint">' + esc(hint) + "</span>" : "") + "</div>";
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }
  function reRender() { if (LPFM.rerender) LPFM.rerender(); }
  function persist() { LPFM.store.save(true); if (LPFM.syncStatusBar) LPFM.syncStatusBar(); }
  function go(route) { LPFM.navigate(route); }
  function todayLabel() { return u.fmtDate(u.todayISO(), "long"); }

  LPFM.actions["go"] = function (arg) { go(arg); };
  LPFM.actions["phase"] = function (arg) {
    var parts = String(arg || "").split("|");
    LPFM.modal.phase(parts[1] || "Función", parseInt(parts[0], 10) || 2, parts[2] || "");
  };
  LPFM.actions["notify-me"] = function (arg) {
    LPFM.logActivity("Aviso anotado", "Se registró interés en: " + arg + ". No se envían notificaciones externas en Fase 1.", "bell", "info");
    LPFM.toast("Aviso anotado", arg + ": queda registrado en la actividad local. No se envían avisos externos.", "ok");
    reRender();
  };
  LPFM.actions["export-data"] = function () { exportConfig(); };

  /* ============================================================
     PORTAL · PANEL GENERAL
     ============================================================ */
  function panelToolbar() {
    return '<div class="toolbar-group">' + icon("calendar") + '<span class="toolbar-note"><b>Hoy</b> · ' + esc(todayLabel()) + "</span></div>" +
      '<div class="toolbar-sep"></div>' +
      '<div class="toolbar-group"><span class="toolbar-note">' + icon("layers") + ' Fase 1 · <b>Interfaz y menú</b></span></div>' +
      '<span class="toolbar-spacer"></span>' +
      btn("Exportar configuración", "export-data", null, { icon: "export", cls: "is-sm" }) +
      btn("Ayuda", "open-help", null, { icon: "help", cls: "is-sm" });
  }

  function viewPanel(ctx) {
    var s = LPFM.state, club = s.ui.club;
    if (ctx.tab === "alcance") return panelScopeTab();
    if (ctx.tab === "sesion") return panelSessionTab();

    var tc = LPFM.data.taskCounts();
    var ne = LPFM.data.nextEvent();
    var openTasks = tc.total - tc.done;
    var inbox = LPFM.data.inbox().filter(function (m) { return !m.archived; }).slice(0, 4);
    var unread = LPFM.data.inboxUnread();
    var events = LPFM.data.upcomingEvents(4);
    var acts = s.ui.activity.slice(0, 4);
    var activeTasks = s.ui.tasks.filter(function (t) { return t.status !== "done"; }).slice(0, 3);
    var totalSections = countSections();

    var hero = '<div class="dash-hero">' +
      '<span class="dh-crest">' + crestHtml(club.short, club.primary, club.secondary, "is-lg") + "</span>" +
      '<div class="dh-body">' +
      '<span class="dh-kicker">' + icon("sparkles") + " LPF Manager 2027 Renewed · Fase 1</span>" +
      '<span class="dh-title">' + esc(club.name) + "</span>" +
      '<span class="dh-sub">Identidad de demostración. Recorrido completo de la interfaz: <b>' + totalSections + " subsecciones</b> en <b>8 categorías</b>. Los módulos deportivos siguen bloqueados hasta su fase.</span>" +
      "</div>" +
      '<div class="dh-actions">' +
      btn("Editar identidad", "go", "club/identidad", { icon: "edit", tone: "soft" }) +
      btn("Hoja de ruta", "go", "sistema/acerca", { icon: "route" }) +
      "</div></div>";

    var kpis = '<div class="dash-kpis">' +
      ui.kpi({ label: "Fase actual", value: "1", unit: "de 5", sub: "Interfaz y menú", tone: "accent", icon: "route" }) +
      ui.kpi({ label: "Subsecciones", value: String(totalSections), unit: "navegables", sub: "8 categorías principales", tone: "ok", icon: "layers" }) +
      ui.kpi({ label: "Módulos bloqueados", value: "5", unit: "áreas", sub: "Fases 2 a 5", tone: "warn", icon: "lock" }) +
      ui.kpi({ label: "Tareas abiertas", value: String(openTasks), unit: "de " + tc.total, sub: tc.progress + " en curso · " + tc.review + " en revisión", tone: "gold", icon: "tasks" }) +
      ui.kpi({ label: "Próximo hito", value: ne ? u.fmtDate(ne.date, "short") : "—", sub: ne ? ne.title : "Sin eventos próximos", tone: "accent", icon: "calendar" }) +
      "</div>";

    var progressRows = [
      ["Estructura y navegación", 100, "ok", "100%"],
      ["Vistas de interfaz (" + totalSections + ")", 100, "ok", "100%"],
      ["Componentes e interacciones", 100, "ok", "100%"],
      ["Datos y plantillas · Fase 2", 0, "gold", "0%"],
      ["Simulación · Fase 3", 0, "gold", "0%"]
    ].map(function (r) { return ui.progress(r[0], r[1], r[2], r[3]); }).join("");

    var moduleMap = LPFM.NAV.map(function (c) {
      var first = c.sections[0];
      var phases = c.sections.map(function (x) { return x.phase; });
      var open = phases.filter(function (p) { return p === 1; }).length;
      return '<button class="quick-btn" type="button" data-act="go" data-arg="' + esc(c.id + "/" + first.id) + '">' +
        '<span class="qb-icon">' + icon(c.icon) + "</span>" +
        "<span class=\"qb-body\"><b>" + esc(c.label) + "</b><span>" + c.sections.length + " secciones · " + (open === c.sections.length ? "Fase 1" : open ? open + " activas · " + (c.sections.length - open) + " en Fase 2+" : "Fase 2+") + "</span></span>" +
        "</button>";
    }).join("");

    var activityRows = acts.length ? acts.map(function (a) {
      return '<div class="activity-row"><span class="ar-icon">' + icon(a.icon || "info") + '</span><span class="ar-body"><span class="ar-title">' + esc(a.title) + '</span><span class="ar-detail">' + esc(a.detail) + '</span></span><span class="ar-time">' + esc(u.fmtRelative(a.time)) + "</span></div>";
    }).join("") : ui.empty({ icon: "activity", title: "Sin movimientos", desc: "Las acciones que realices quedarán registradas aquí.", cls: "is-compact" });

    var inboxRows = inbox.length ? inbox.map(function (m) {
      return '<button class="inbox-mini-row' + (m.unread ? " is-unread" : "") + '" type="button" data-act="inbox-open" data-arg="' + esc(m.id) + '">' +
        '<span class="im-body"><span class="im-from">' + esc(m.from) + '</span><span class="im-subject">' + esc(m.subject) + '</span></span><span class="im-date">' + esc(u.fmtRelative(m.date)) + "</span></button>";
    }).join("") : ui.empty({ icon: "inbox", title: "Bandeja vacía", desc: "No hay mensajes recientes.", cls: "is-compact" });

    var eventRows = events.length ? '<div class="timeline">' + events.map(function (e, i) {
      return '<div class="timeline-item ' + (i === 0 ? "is-next" : "") + '"><span class="timeline-dot">' + icon(i === 0 ? "flag" : "clock") + '</span><span class="timeline-body"><span class="timeline-title">' + esc(e.title) + '</span><span class="timeline-sub">' + esc(u.fmtRelative(e.date)) + " · " + esc(u.fmtDate(e.date)) + "</span></span></div>";
    }).join("") + "</div>" : ui.empty({ icon: "calendar", title: "Sin hitos próximos", desc: "Agregá eventos desde el calendario.", cls: "is-compact" });

    var taskRows = activeTasks.length ? activeTasks.map(function (t) {
      var prio = t.priority === "alta" ? "bad" : t.priority === "media" ? "warn" : "neutral";
      return '<div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--line-soft)"><span class="truncate"><b class="fs-11">' + esc(t.title) + '</b><br><span class="fs-10 muted">' + esc(t.owner) + " · vence " + esc(u.fmtRelative(t.due)) + '</span></span><span class="tag ' + prio + '">' + esc(t.priority) + "</span></div>";
    }).join("") : ui.empty({ icon: "tasks", title: "Todo al día", desc: "No hay tareas abiertas.", cls: "is-compact" });

    var left =
      '<div class="dash-col">' +
      ui.panel({ title: "Preparación de la Fase 1", icon: "chart", sub: "Estado declarado del proyecto", actions: '<span class="phase-badge phase-1">' + icon("checkCircle") + "Fase 1</span>", body: '<div class="bar-list">' + progressRows + "</div>" }) +
      ui.panel({ title: "Mapa de módulos", icon: "grid", sub: "Ocho categorías principales", body: '<div class="quick-grid">' + moduleMap + "</div>" }) +
      ui.panel({ title: "Últimos movimientos", icon: "activity", actions: btn("Ver registro", "go", "portal/actividad", { icon: "arrowRight", cls: "is-ghost is-sm" }), body: activityRows }) +
      "</div>";

    var right =
      '<div class="dash-col">' +
      ui.panel({ title: "Bandeja de entrada", icon: "inbox", sub: unread + " sin leer", actions: btn("Abrir", "go", "portal/bandeja", { icon: "arrowRight", cls: "is-ghost is-sm" }), body: inboxRows, bodyCls: "is-tight" }) +
      ui.panel({ title: "Próximos hitos", icon: "calendar", actions: btn("Calendario", "go", "portal/calendario", { icon: "arrowRight", cls: "is-ghost is-sm" }), body: eventRows }) +
      ui.panel({ title: "Tareas en curso", icon: "tasks", sub: openTasks + " abiertas", actions: btn("Tablero", "go", "portal/tareas", { icon: "arrowRight", cls: "is-ghost is-sm" }), body: taskRows }) +
      "</div>";

    return '<div class="dash">' + hero + kpis + '<div class="dash-grid">' + left + right + "</div></div>";
  }

  function panelScopeTab() {
    var incl = [
      "Shell de escritorio con barra superior, subnavegación, encabezado contextual, barra de herramientas y barra de estado.",
      "Ocho categorías principales y 52 subsecciones navegables con rutas propias.",
      "Buscador global, centro de notificaciones, modales, menús y avisos internos.",
      "Estados vacíos honestos con la fase en la que llegará cada módulo.",
      "Preferencias persistentes: acento, densidad, contraste, movimiento y escala de texto."
    ];
    var excl = [
      "Jugadores, plantillas, posiciones reales, contratos o desarrollo de futbolistas.",
      "Estadísticas deportivas, clasificaciones con datos reales o comparadores con valores.",
      "Mercado de pases funcional, ofertas, negociaciones o presupuesto real.",
      "Partidos, resultados, simulador, motor de partido o avance de calendario.",
      "Equipos reales: la identidad del club es un marcador de posición editable."
    ];
    var listRow = function (items, ico, cls) {
      return items.map(function (t) {
        return '<div class="insight-row">' + icon(ico, cls || "") + "<span>" + esc(t) + "</span></div>";
      }).join("");
    };
    var phases = [1, 2, 3, 4, 5].map(function (n) {
      var p = LPFM.phases[n];
      return '<div class="roadmap-row"><span class="rm-badge">' + ui.phaseBadge(n, true) + '</span><span class="rm-body"><span class="rm-title">' + esc(p.name) + ' <span class="tag ' + (n === 1 ? "ok" : "neutral") + '">' + esc(n === 1 ? "En desarrollo" : "Planificada") + '</span></span><span class="rm-desc">' + esc(p.desc) + "</span></span></div>";
    }).join("");

    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("target") + '</span><div class="mh-body"><div class="mh-title">Alcance de la Fase 1 ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">Esta entrega construye la interfaz y los menús. Todo lo que aparece bloqueado pertenece a una fase posterior y se muestra sólo como estructura visual.</div></div><div class="mh-actions">' + btn("Ver hoja de ruta", "go", "sistema/acerca", { icon: "route", cls: "is-sm" }) + "</div></div>" +
      '<div class="split-half">' +
      ui.panel({ title: "Incluido en esta fase", icon: "checkCircle", cls: "is-accent", body: '<div class="insight-list">' + listRow(incl, "checkCircle") + "</div>" }) +
      ui.panel({ title: "Excluido deliberadamente", icon: "lock", cls: "is-gold", body: '<div class="insight-list">' + listRow(excl, "lock") + "</div>" }) +
      "</div>" +
      ui.panel({ title: "Las cinco fases", icon: "layers", sub: "Hoja de ruta del proyecto", body: '<div class="roadmap-list">' + phases + "</div>" }) +
      "</div>";
  }

  function panelSessionTab() {
    var s = LPFM.state, tc = LPFM.data.taskCounts();
    var bytes = LPFM.store.estimateSize();
    var rows =
      '<dl class="def-list">' +
      "<dt>Almacenamiento</dt><dd>" + (LPFM.store.available() ? '<span class="tag ok">Disponible</span>' : '<span class="tag warn">Sólo en memoria</span>') + "</dd>" +
      "<dt>Clave local</dt><dd class=\"num\">" + esc(LPFM.STORAGE_KEY) + "</dd>" +
      "<dt>Tamaño de la configuración</dt><dd>" + esc(LPFM.data.formatBytes(bytes)) + "</dd>" +
      "<dt>Visitas registradas</dt><dd>" + esc(String(s.meta.visits)) + "</dd>" +
      "<dt>Último guardado</dt><dd>" + esc(LPFM.lastSaved ? u.friendlyStamp(LPFM.lastSaved) : "Sin guardados en esta sesión") + "</dd>" +
      "<dt>Tareas registradas</dt><dd>" + tc.total + " (" + (tc.total - tc.done) + " abiertas)</dd>" +
      "<dt>Notas del club</dt><dd>" + s.ui.notes.length + "</dd>" +
      "<dt>Eventos de calendario</dt><dd>" + s.ui.calEvents.length + "</dd>" +
      "<dt>Acento actual</dt><dd>" + esc(s.settings.accent) + "</dd>" +
      "<dt>Densidad actual</dt><dd>" + esc(s.settings.density) + "</dd>" +
      "</dl>";
    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("database") + '</span><div class="mh-body"><div class="mh-title">Sesión local ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">Todo lo que ves funciona en tu navegador. No hay servidor, cuentas ni envío de datos al exterior.</div></div><div class="mh-actions">' + btn("Exportar JSON", "export-data", null, { icon: "export", cls: "is-sm" }) + btn("Gestionar datos", "go", "sistema/datos", { icon: "database", cls: "is-sm" }) + "</div></div>" +
      '<div class="split-60">' +
      ui.panel({ title: "Estado de la sesión", icon: "database", body: rows, foot: '<span class="panel-note">Los datos se guardan en localStorage si el navegador lo permite.</span>' }) +
      '<div class="stack">' +
      ui.callout("<b>Sin conexión.</b> La interfaz no carga fuentes, scripts ni imágenes externas. Se abre directamente desde el archivo HTML.", "", "info") +
      ui.callout("<b>Privacidad.</b> La configuración nunca sale de este equipo. Exportar descarga un archivo JSON local.", "ok", "shield") +
      "</div></div></div>";
  }

  function countSections() {
    var n = 0;
    LPFM.NAV.forEach(function (c) { n += c.sections.length; });
    return n;
  }

  /* ============================================================
     PORTAL · BANDEJA DE ENTRADA
     ============================================================ */
  var INBOX_TABS = [
    { id: "recibidos", label: "Recibidos" },
    { id: "unread", label: "No leídos" },
    { id: "starred", label: "Destacados" },
    { id: "archived", label: "Archivados" }
  ];
  var INBOX_FOLDER_OF = {
    recibidos: function (m) { return !m.archived; },
    unread: function (m) { return !m.archived && m.unread; },
    starred: function (m) { return !m.archived && m.starred; },
    archived: function (m) { return m.archived; }
  };

  function inboxFolder() {
    var f = LPFM.filters.inboxFolder || "recibidos";
    return INBOX_FOLDER_OF[f] ? f : "recibidos";
  }

  function inboxFiltered() {
    var folder = inboxFolder();
    var q = String(LPFM.filters.inboxQ || "").trim().toLowerCase();
    return LPFM.data.inbox().filter(function (m) {
      if (!INBOX_FOLDER_OF[folder](m)) return false;
      if (!q) return true;
      return (m.subject + " " + m.from + " " + m.preview + " " + m.tag).toLowerCase().indexOf(q) !== -1;
    });
  }

  LPFM.actions["inbox-open"] = function (arg) {
    LPFM.viewState.inboxSel = arg;
    if (LPFM.state.ui.inboxRead.indexOf(arg) === -1) LPFM.state.ui.inboxRead.push(arg);
    persist();
    if (LPFM.currentRoute === "portal/bandeja") reRender(); else go("portal/bandeja");
  };
  LPFM.actions["inbox-select"] = function (arg) {
    LPFM.viewState.inboxSel = arg;
    if (LPFM.state.ui.inboxRead.indexOf(arg) === -1) LPFM.state.ui.inboxRead.push(arg);
    persist();
    reRender();
  };
  LPFM.actions["inbox-star"] = function (arg) {
    var arr = LPFM.state.ui.starredMail, i = arr.indexOf(arg);
    if (i === -1) { arr.push(arg); LPFM.toast("Marcado como destacado", "El mensaje se agregó a Destacados.", "ok"); }
    else { arr.splice(i, 1); LPFM.toast("Destacado quitado", "", "info"); }
    persist(); reRender();
  };
  LPFM.actions["inbox-archive"] = function (arg) {
    var arr = LPFM.state.ui.archivedMail, i = arr.indexOf(arg);
    if (i === -1) { arr.push(arg); LPFM.toast("Mensaje archivado", "Podés recuperarlo desde la pestaña Archivados.", "ok"); }
    else { arr.splice(i, 1); LPFM.toast("Mensaje restaurado", "Volvió a Recibidos.", "ok"); }
    persist(); reRender();
  };
  LPFM.actions["inbox-unread"] = function (arg) {
    var arr = LPFM.state.ui.inboxRead, i = arr.indexOf(arg);
    if (i === -1) { arr.push(arg); LPFM.toast("Marcado como leído", "", "info"); }
    else { arr.splice(i, 1); LPFM.toast("Marcado como no leído", "El mensaje vuelve a contar como pendiente.", "info"); }
    persist(); reRender();
  };
  LPFM.actions["inbox-read-all"] = function () {
    LPFM.data.inbox().forEach(function (m) {
      if (!m.archived && LPFM.state.ui.inboxRead.indexOf(m.id) === -1) LPFM.state.ui.inboxRead.push(m.id);
    });
    persist(); LPFM.toast("Bandeja al día", "Todos los mensajes recibidos se marcaron como leídos.", "ok");
    if (LPFM.syncChrome) LPFM.syncChrome();
    reRender();
  };
  LPFM.actions["inbox-refresh"] = function () {
    LPFM.toast("Bandeja actualizada", "No hay mensajes nuevos: la bandeja es local.", "info");
  };
  LPFM.actions["inbox-reply"] = function () {
    LPFM.modal.phase("Responder mensajes", 4, "El envío de respuestas y la mensajería interna pertenecen a una fase posterior. En Fase 1 la bandeja es de lectura y organización local.");
  };
  LPFM.actions["inbox-compose"] = function () {
    LPFM.modal.phase("Redactar mensaje", 4, "La redacción y el envío de mensajes no forman parte de la Fase 1.");
  };

  function viewInbox(ctx) {
    var folder = inboxFolder();
    var list = inboxFiltered();
    var selId = LPFM.viewState.inboxSel;
    var sel = list.filter(function (m) { return m.id === selId; })[0];
    if (!sel && list.length) {
      sel = list[0];
      LPFM.viewState.inboxSel = sel.id;
      if (LPFM.state.ui.inboxRead.indexOf(sel.id) === -1) { LPFM.state.ui.inboxRead.push(sel.id); persist(); }
      sel.unread = false;
    }
    var totalAll = LPFM.data.inbox().length;

    var listHtml = list.length ? list.map(function (m) {
      return '<button class="ib-item' + (sel && sel.id === m.id ? " is-active" : "") + (m.unread ? " is-unread" : "") + '" type="button" data-act="inbox-select" data-arg="' + esc(m.id) + '">' +
        '<span class="ib-top">' + (m.unread ? '<span class="ib-dot"></span>' : "") +
        (m.starred ? '<span style="color:var(--gold)">' + icon("star") + "</span>" : "") +
        '<span class="ib-from">' + esc(m.from) + '</span><span class="ib-date">' + esc(u.fmtRelative(m.date)) + "</span></span>" +
        '<span class="ib-subject">' + esc(m.subject) + "</span>" +
        '<span class="ib-preview">' + esc(m.preview) + "</span></button>";
    }).join("") : ui.empty({ icon: "inbox", title: "Nada por aquí", desc: folder === "archived" ? "No hay mensajes archivados." : "Ningún mensaje coincide con la búsqueda o el filtro actual.", cls: "is-compact", actions: btn("Quitar filtros", "inbox-clear-filters", null, { icon: "refresh", cls: "is-sm" }) });

    var readerHtml = "";
    if (!sel) {
      readerHtml = '<div class="inbox-reader" style="flex:1">' + ui.empty({ icon: "mailOpen", title: "Seleccioná un mensaje", desc: "Elegí un mensaje de la lista para leerlo. Si la vista está vacía, probá con otra carpeta o quitá la búsqueda.", cls: "is-tall" }) + "</div>";
    } else {
      var archived = sel.archived;
      readerHtml = '<div class="inbox-reader">' +
        '<div class="inbox-reader-head">' +
        '<div class="irh-meta"><span class="avatar is-sm">' + esc(LPFM.data.initials(sel.from)) + "</span><b>" + esc(sel.from) + "</b><span>" + esc(sel.role) + '</span><span>·</span><span>' + esc(u.fmtDate(sel.date, "long")) + " · " + esc(sel.time) + '</span><span class="tag neutral">' + esc(sel.tag) + "</span></div>" +
        "<h2>" + esc(sel.subject) + "</h2>" +
        '<div class="irh-actions">' +
        btn(sel.starred ? "Quitar destacado" : "Destacar", "inbox-star", sel.id, { icon: "star", cls: "is-sm" + (sel.starred ? " is-soft" : "") }) +
        btn(archived ? "Restaurar" : "Archivar", "inbox-archive", sel.id, { icon: "archive", cls: "is-sm" }) +
        btn("Marcar como no leído", "inbox-unread", sel.id, { icon: "mail", cls: "is-sm" }) +
        btn("Responder", "inbox-reply", sel.id, { icon: "reply", tone: "soft", cls: "is-sm" }) +
        "</div></div>" +
        '<div class="inbox-reader-body">' + sel.body + "</div>" +
        "</div>";
    }

    var metaHtml = sel ? '<aside class="inbox-meta-col">' +
      ui.panel({ title: "Remitente", icon: "user", body: '<div class="inbox-avatar-row"><span class="avatar is-lg">' + esc(LPFM.data.initials(sel.from)) + '</span><span class="ia-body"><b>' + esc(sel.from) + "</b><span>" + esc(sel.role) + "</span></span></div>" +
        '<dl class="def-list"><dt>Para</dt><dd>' + esc(LPFM.state.settings.userName) + "</dd><dt>Fecha</dt><dd>" + esc(u.fmtDate(sel.date)) + " · " + esc(sel.time) + "</dd><dt>Etiqueta</dt><dd>" + esc(sel.tag) + "</dd><dt>Estado</dt><dd>" + (sel.unread ? '<span class="tag accent">No leído</span>' : '<span class="tag neutral">Leído</span>') + "</dd><dt>Carpeta</dt><dd>" + (sel.archived ? "Archivados" : "Recibidos") + "</dd></dl>" }) +
      ui.panel({ title: "Acciones", icon: "sliders", body: '<div class="stack gap-4">' +
        btn(sel.starred ? "Quitar de destacados" : "Agregar a destacados", "inbox-star", sel.id, { icon: "star", cls: "w-100 is-sm" }) +
        btn(archived ? "Restaurar a recibidos" : "Archivar mensaje", "inbox-archive", sel.id, { icon: "archive", cls: "w-100 is-sm" }) +
        btn("Marcar como no leído", "inbox-unread", sel.id, { icon: "mail", cls: "w-100 is-sm" }) +
        btn("Copiar asunto", "inbox-copy", sel.id, { icon: "copy", cls: "w-100 is-sm" }) +
        "</div>" }) +
      ui.callout("La bandeja es local y de lectura. No se envían ni reciben correos reales.", "", "info") +
      "</aside>" : "";

    return '<div class="inbox-layout">' +
      '<section class="inbox-list" aria-label="Lista de mensajes">' +
      '<div class="inbox-list-head">' +
      '<div class="input" style="display:flex;align-items:center;gap:6px;padding:0 7px;background:var(--bg-0)">' + icon("search") +
      '<input type="text" data-filter-key="inboxQ" value="' + esc(LPFM.filters.inboxQ || "") + '" placeholder="Buscar en la bandeja…" aria-label="Buscar mensajes" style="flex:1;min-width:0;height:24px;border:0;background:transparent;outline:none">' +
      (LPFM.filters.inboxQ ? '<button type="button" class="btn is-ghost is-icon is-sm" data-act="inbox-clear-q" title="Limpiar búsqueda" aria-label="Limpiar búsqueda">' + icon("close") + "</button>" : "") +
      "</div>" +
      '<div class="row-between"><span class="fs-10 muted">' + list.length + " de " + totalAll + ' mensajes</span><span class="fs-10 muted">' + LPFM.data.inboxUnread() + " sin leer</span></div>" +
      "</div>" +
      '<div class="inbox-list-scroll">' + listHtml + "</div>" +
      "</section>" +
      readerHtml + metaHtml +
      "</div>";
  }

  function inboxToolbar() {
    var folder = inboxFolder();
    return '<div class="toolbar-group"><span class="toolbar-label">Carpeta</span><span class="tag accent">' + esc((INBOX_TABS.filter(function (t) { return t.id === folder; })[0] || {}).label || "") + "</span></div>" +
      '<div class="toolbar-sep"></div>' +
      '<div class="toolbar-group toolbar-note">' + icon("lock") + " Mensajería local de demostración · sin envío real</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Marcar todo como leído", "inbox-read-all", null, { icon: "check", cls: "is-sm" }) +
      btn("Redactar", "inbox-compose", null, { icon: "edit", cls: "is-sm" }) +
      btn("Actualizar", "inbox-refresh", null, { icon: "refresh", cls: "is-sm is-icon", title: "Actualizar bandeja" });
  }

  LPFM.actions["inbox-clear-q"] = function () { LPFM.filters.inboxQ = ""; reRender(); };
  LPFM.actions["inbox-clear-filters"] = function () { LPFM.filters.inboxQ = ""; LPFM.filters.inboxFolder = "recibidos"; LPFM.viewState.inboxSel = null; reRender(); };
  LPFM.actions["inbox-copy"] = function (arg) {
    var m = LPFM.data.inbox().filter(function (x) { return x.id === arg; })[0];
    if (m) LPFM.copyText(m.subject + " — " + m.from + " (" + u.fmtDate(m.date) + ")");
  };

  /* ============================================================
     PORTAL · NOTICIAS
     ============================================================ */
  var NEWS_TABS = [
    { id: "todas", label: "Todas" },
    { id: "destacadas", label: "Destacadas" },
    { id: "noleidas", label: "No leídas" }
  ];
  var NEWS_CATS = ["Proyecto", "Diseño", "Producto", "Accesibilidad", "Técnico", "Roadmap"];

  function newsTab() {
    var t = LPFM.filters.newsTab || "todas";
    return NEWS_TABS.some(function (x) { return x.id === t; }) ? t : "todas";
  }
  function newsFiltered() {
    var tab = newsTab();
    var cat = LPFM.filters.newsCat || "all";
    var q = String(LPFM.filters.newsQ || "").trim().toLowerCase();
    return LPFM.data.news().filter(function (n) {
      if (tab === "destacadas" && !n.starred) return false;
      if (tab === "noleidas" && n.read) return false;
      if (cat !== "all" && n.category !== cat) return false;
      if (!q) return true;
      return (n.title + " " + n.excerpt + " " + n.category + " " + n.author).toLowerCase().indexOf(q) !== -1;
    });
  }

  LPFM.actions["news-select"] = function (arg) {
    LPFM.viewState.newsSel = arg;
    if (LPFM.state.ui.newsRead.indexOf(arg) === -1) LPFM.state.ui.newsRead.push(arg);
    persist(); reRender();
  };
  LPFM.actions["news-star"] = function (arg) {
    var arr = LPFM.state.ui.starredNews, i = arr.indexOf(arg);
    if (i === -1) { arr.push(arg); LPFM.toast("Nota destacada", "Se agregó a la pestaña Destacadas.", "ok"); }
    else { arr.splice(i, 1); LPFM.toast("Destacado quitado", "", "info"); }
    persist(); reRender();
  };
  LPFM.actions["news-read-all"] = function () {
    LPFM.data.news().forEach(function (n) {
      if (LPFM.state.ui.newsRead.indexOf(n.id) === -1) LPFM.state.ui.newsRead.push(n.id);
    });
    persist(); LPFM.toast("Todo leído", "Las seis notas del proyecto quedaron como leídas.", "ok");
    if (LPFM.syncChrome) LPFM.syncChrome();
    reRender();
  };
  LPFM.actions["news-refresh"] = function () {
    LPFM.toast("Contenido local", "No hay servidor de noticias: las notas vienen incluidas en la aplicación.", "info");
  };
  LPFM.actions["news-cat"] = function (arg) {
    LPFM.filters.newsCat = arg || "all";
    reRender();
  };
  LPFM.actions["news-clear"] = function () {
    LPFM.filters.newsQ = ""; LPFM.filters.newsCat = "all"; LPFM.filters.newsTab = "todas"; reRender();
  };
  LPFM.actions["news-copy"] = function (arg) {
    var n = LPFM.data.news().filter(function (x) { return x.id === arg; })[0];
    if (n) LPFM.copyText(n.title + " — " + n.author + " · LPF Manager 2027 Renewed");
  };
  LPFM.actions["news-prev"] = function () {
    var list = newsFiltered(), id = LPFM.viewState.newsSel;
    var i = list.findIndex(function (n) { return n.id === id; });
    if (i > 0) { LPFM.actions["news-select"](list[i - 1].id); }
  };
  LPFM.actions["news-next"] = function () {
    var list = newsFiltered(), id = LPFM.viewState.newsSel;
    var i = list.findIndex(function (n) { return n.id === id; });
    if (i > -1 && i < list.length - 1) { LPFM.actions["news-select"](list[i + 1].id); }
  };

  function viewNews(ctx) {
    var list = newsFiltered();
    var selId = LPFM.viewState.newsSel;
    var sel = list.filter(function (n) { return n.id === selId; })[0];
    if (!sel && list.length) {
      sel = list[0];
      LPFM.viewState.newsSel = sel.id;
      if (LPFM.state.ui.newsRead.indexOf(sel.id) === -1) { LPFM.state.ui.newsRead.push(sel.id); persist(); }
      sel.read = true;
    }

    var chips = '<button class="chip' + ((LPFM.filters.newsCat || "all") === "all" ? " is-active" : "") + '" type="button" data-act="news-cat" data-arg="all">Todas</button>' +
      NEWS_CATS.map(function (c) {
        return '<button class="chip' + (LPFM.filters.newsCat === c ? " is-active" : "") + '" type="button" data-act="news-cat" data-arg="' + esc(c) + '">' + esc(c) + "</button>";
      }).join("");

    var sideItems = list.length ? list.map(function (n) {
      return '<button class="news-item' + (sel && sel.id === n.id ? " is-active" : "") + '" type="button" data-act="news-select" data-arg="' + esc(n.id) + '">' +
        '<span class="ni-top">' + esc(n.category) + " · " + esc(u.fmtRelative(n.date)) + '<span class="ni-star' + (n.starred ? " is-on" : "") + '">' + icon("star") + "</span></span>" +
        '<span class="ni-title">' + esc(n.title) + "</span>" +
        '<span class="ni-excerpt">' + esc(n.excerpt) + "</span>" +
        '<span class="ni-foot">' + esc(n.author) + " · " + n.read + " min" + (n.read ? "" : " · nueva") + "</span>" +
        "</button>";
    }).join("") : ui.empty({ icon: "news", title: "Sin notas", desc: "No hay artículos que coincidan con el filtro o la búsqueda.", cls: "is-compact", actions: btn("Quitar filtros", "news-clear", null, { icon: "refresh", cls: "is-sm" }) });

    var reader = sel ? '<div class="news-reader"><article class="article">' +
      '<header class="article-head">' +
      '<div class="article-kicker">' + icon("news") + esc(sel.category) + '<span class="dot-status accent"></span><span class="muted">Nota del proyecto</span></div>' +
      "<h1>" + esc(sel.title) + "</h1>" +
      '<div class="article-meta"><span>' + esc(sel.author) + "</span><span>·</span><span>" + esc(u.fmtDate(sel.date, "long")) + "</span><span>·</span><span>" + sel.read + " min de lectura</span>" +
      (sel.starred ? '<span class="tag gold">' + icon("star") + "Destacada</span>" : "") + "</div>" +
      "</header>" +
      '<div class="article-body">' + sel.body + "</div>" +
      '<footer class="article-foot">' +
      btn(sel.starred ? "Quitar destacado" : "Destacar", "news-star", sel.id, { icon: "star", cls: "is-sm" + (sel.starred ? " is-soft" : "") }) +
      btn("Copiar referencia", "news-copy", sel.id, { icon: "copy", cls: "is-sm" }) +
      '<span class="article-nav">' +
      iconBtn("chevronLeft", "news-prev", null, "Nota anterior") +
      iconBtn("chevronRight", "news-next", null, "Nota siguiente") +
      "</span></footer></article></div>" :
      '<div class="news-reader" style="flex:1">' + ui.empty({ icon: "news", title: "Sin nota seleccionada", desc: "Elegí un artículo de la lista. Las notas son contenido local de demostración del proyecto.", cls: "is-tall" }) + "</div>";

    return '<div class="news-layout">' +
      '<section class="news-side">' +
      '<div class="news-side-head">' +
      '<div class="input" style="display:flex;align-items:center;gap:6px;padding:0 7px;background:var(--bg-0)">' + icon("search") +
      '<input type="text" data-filter-key="newsQ" value="' + esc(LPFM.filters.newsQ || "") + '" placeholder="Buscar notas…" aria-label="Buscar noticias" style="flex:1;min-width:0;height:24px;border:0;background:transparent;outline:none">' +
      (LPFM.filters.newsQ ? '<button type="button" class="btn is-ghost is-icon is-sm" data-act="news-clear" title="Limpiar filtros" aria-label="Limpiar filtros">' + icon("close") + "</button>" : "") +
      "</div>" +
      '<div class="pill-row">' + chips + "</div>" +
      "</div>" +
      '<div class="news-side-scroll">' + sideItems + "</div>" +
      "</section>" + reader + "</div>";
  }

  function newsToolbar() {
    var list = newsFiltered();
    return '<div class="toolbar-group"><span class="toolbar-label">Vista</span><span class="tag accent">' + esc((NEWS_TABS.filter(function (t) { return t.id === newsTab(); })[0] || {}).label || "") + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("file") + " " + list.length + " notas · contenido local incluido en la aplicación</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Marcar todas como leídas", "news-read-all", null, { icon: "check", cls: "is-sm" }) +
      btn("Actualizar", "news-refresh", null, { icon: "refresh", cls: "is-sm is-icon", title: "Actualizar notas" });
  }

  /* ============================================================
     PORTAL · TAREAS
     ============================================================ */
  var TASK_STATUS = [
    { id: "backlog", label: "Por hacer", icon: "circle" },
    { id: "progress", label: "En curso", icon: "clock" },
    { id: "review", label: "En revisión", icon: "eye" },
    { id: "done", label: "Completadas", icon: "checkCircle" }
  ];
  var TASK_PRIO = { alta: "bad", media: "warn", baja: "neutral" };
  var TASK_TABS = [
    { id: "tablero", label: "Tablero" },
    { id: "lista", label: "Lista" },
    { id: "resumen", label: "Resumen" }
  ];

  function taskPriority() { return LPFM.filters.taskPriority || "all"; }
  function visibleTasks() {
    var p = taskPriority();
    return LPFM.state.ui.tasks.filter(function (t) { return p === "all" || t.priority === p; });
  }

  function openTaskModal(task) {
    var isEdit = !!task;
    var t = task || { title: "", detail: "", status: "backlog", priority: "media", owner: "", due: u.offsetISO(7) };
    var statusOpts = TASK_STATUS.map(function (s) { return '<option value="' + s.id + '"' + (t.status === s.id ? " selected" : "") + ">" + s.label + "</option>"; }).join("");
    var prioOpts = ["alta", "media", "baja"].map(function (p) { return '<option value="' + p + '"' + (t.priority === p ? " selected" : "") + ">" + p.charAt(0).toUpperCase() + p.slice(1) + "</option>"; }).join("");
    var body = '<div class="form-stack">' +
      field("Título", '<input id="t-title" class="input" maxlength="80" value="' + esc(t.title) + '" placeholder="Ej.: Revisar encabezado contextual">') +
      field("Detalle", '<textarea id="t-detail" class="textarea" maxlength="260" placeholder="Qué hay que hacer y cómo se valida">' + esc(t.detail) + "</textarea>") +
      '<div class="field-row-3">' +
      field("Estado", '<select id="t-status" class="select">' + statusOpts + "</select>") +
      field("Prioridad", '<select id="t-priority" class="select">' + prioOpts + "</select>") +
      field("Responsable", '<input id="t-owner" class="input" maxlength="30" value="' + esc(t.owner) + '" placeholder="Equipo">') +
      "</div>" +
      field("Vence", '<input id="t-due" class="input" type="date" value="' + esc(t.due) + '">') +
      '<div class="callout">' + icon("info") + "<div>Las tareas son un tablero de trabajo local del proyecto. No representan entrenamientos ni partidos.</div></div>" +
      "</div>";
    var foot = (isEdit ? '<button class="btn is-danger" type="button" id="t-delete">' + icon("trash") + " Eliminar</button>" : "") +
      '<span class="foot-note">Se guarda en el navegador.</span><span class="spacer"></span>' +
      '<button class="btn" type="button" data-close-modal>Cancelar</button>' +
      '<button class="btn is-primary" type="button" id="t-save">' + icon("save") + " Guardar tarea</button>";
    LPFM.modal.open({
      title: isEdit ? "Editar tarea" : "Nueva tarea",
      eyebrow: "Planificación de la Fase 1",
      icon: "tasks",
      size: "md",
      body: body,
      foot: foot,
      onMount: function (api) {
        var save = api.el.querySelector("#t-save");
        var del = api.el.querySelector("#t-delete");
        if (save) save.addEventListener("click", function () {
          var title = val("t-title");
          if (!title) { LPFM.toast("Falta el título", "Escribí un título breve para la tarea.", "warn"); var el = document.getElementById("t-title"); if (el) el.focus(); return; }
          var due = val("t-due") || u.offsetISO(7);
          if (isEdit) {
            t.title = title; t.detail = val("t-detail"); t.status = val("t-status"); t.priority = val("t-priority"); t.owner = val("t-owner") || "Sin asignar"; t.due = due;
          } else {
            LPFM.state.ui.tasks.unshift({ id: u.uid("task"), title: title, detail: val("t-detail"), status: val("t-status"), priority: val("t-priority"), owner: val("t-owner") || "Sin asignar", due: due });
          }
          LPFM.store.markDirty(true);
          LPFM.logActivity(isEdit ? "Tarea actualizada" : "Tarea creada", title, "tasks", "info");
          api.close(); reRender();
          LPFM.toast(isEdit ? "Tarea actualizada" : "Tarea creada", title, "ok");
        });
        if (del) del.addEventListener("click", function () {
          api.close();
          LPFM.modal.confirm({
            title: "Eliminar tarea", message: "Se quitará «" + t.title + "» del tablero. Esta acción no se puede deshacer.", tone: "bad", confirmLabel: "Eliminar", icon: "trash",
            onConfirm: function () {
              LPFM.state.ui.tasks = LPFM.state.ui.tasks.filter(function (x) { return x.id !== t.id; });
              LPFM.store.markDirty(true); reRender(); LPFM.toast("Tarea eliminada", t.title, "ok");
            }
          });
        });
      }
    });
  }

  LPFM.actions["task-new"] = function () { openTaskModal(null); };
  LPFM.actions["task-edit"] = function (arg) {
    var t = LPFM.state.ui.tasks.filter(function (x) { return x.id === arg; })[0];
    if (t) openTaskModal(t);
  };
  LPFM.actions["task-delete"] = function (arg) {
    var t = LPFM.state.ui.tasks.filter(function (x) { return x.id === arg; })[0];
    if (!t) return;
    LPFM.modal.confirm({
      title: "Eliminar tarea", message: "Se quitará «" + t.title + "» del tablero.", tone: "bad", confirmLabel: "Eliminar", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.tasks = LPFM.state.ui.tasks.filter(function (x) { return x.id !== arg; });
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Tarea eliminada", t.title, "ok");
      }
    });
  };
  LPFM.actions["task-move"] = function (arg) {
    var parts = String(arg || "").split("|");
    var id = parts[0], dir = parts[1];
    var t = LPFM.state.ui.tasks.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var idx = TASK_STATUS.findIndex(function (s) { return s.id === t.status; });
    if (dir === "next") idx = Math.min(TASK_STATUS.length - 1, idx + 1);
    else if (dir === "prev") idx = Math.max(0, idx - 1);
    else {
      var dest = TASK_STATUS.findIndex(function (s) { return s.id === dir; });
      if (dest > -1) idx = dest;
    }
    t.status = TASK_STATUS[idx].id;
    LPFM.store.markDirty(true);
    if (t.status === "done") LPFM.logActivity("Tarea completada", t.title, "checkCircle", "ok");
    reRender();
  };
  LPFM.actions["task-priority"] = function (arg) {
    LPFM.filters.taskPriority = arg || "all";
    reRender();
  };
  LPFM.actions["task-clear-done"] = function () {
    var done = LPFM.state.ui.tasks.filter(function (t) { return t.status === "done"; });
    if (!done.length) { LPFM.toast("No hay completadas", "El tablero no tiene tareas en ese estado.", "info"); return; }
    LPFM.modal.confirm({
      title: "Limpiar completadas", message: "Se eliminarán " + done.length + " tareas completadas del tablero.", tone: "warn", confirmLabel: "Limpiar", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.tasks = LPFM.state.ui.tasks.filter(function (t) { return t.status !== "done"; });
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Tablero limpio", "Se quitaron las tareas completadas.", "ok");
      }
    });
  };

  function taskCard(t) {
    var prio = TASK_PRIO[t.priority] || "neutral";
    var idx = TASK_STATUS.findIndex(function (s) { return s.id === t.status; });
    return '<div class="planning-need is-' + esc(t.priority) + '">' +
      '<div class="pn-top"><b class="truncate">' + esc(t.title) + '</b><span class="tag ' + prio + '">' + esc(t.priority) + '</span>' +
      '<button class="pn-del" type="button" data-act="task-delete" data-arg="' + esc(t.id) + '" title="Eliminar tarea" aria-label="Eliminar tarea">' + icon("trash") + "</button></div>" +
      '<div class="pn-note">' + esc(t.detail || "Sin detalle.") + "</div>" +
      '<div class="row fs-9 muted" style="margin-top:3px;gap:6px;flex-wrap:wrap">' + icon("calendar") + "<span>" + esc(u.fmtRelative(t.due)) + "</span><span>·</span>" + icon("user") + "<span>" + esc(t.owner) + "</span></div>" +
      '<div class="row gap-2" style="margin-top:4px">' +
      (idx > 0 ? '<button class="btn is-icon is-sm is-ghost" type="button" data-act="task-move" data-arg="' + esc(t.id + "|prev") + '" title="Mover a la columna anterior" aria-label="Mover a la columna anterior">' + icon("arrowLeft") + "</button>" : "") +
      '<button class="btn is-icon is-sm is-ghost" type="button" data-act="task-edit" data-arg="' + esc(t.id) + '" title="Editar tarea" aria-label="Editar tarea">' + icon("edit") + "</button>" +
      (idx < TASK_STATUS.length - 1 ? '<button class="btn is-icon is-sm is-ghost" type="button" data-act="task-move" data-arg="' + esc(t.id + "|next") + '" title="Mover a la columna siguiente" aria-label="Mover a la columna siguiente">' + icon("arrowRight") + "</button>" : "") +
      "</div></div>";
  }

  function taskBoard() {
    var tasks = visibleTasks();
    return '<div class="planning-grid">' + TASK_STATUS.map(function (s) {
      var list = tasks.filter(function (t) { return t.status === s.id; });
      return '<div class="planning-col"><div class="pl-head">' + icon(s.icon) + "<b>" + s.label + '</b><span class="count">' + list.length + "</span></div>" +
        (list.length ? list.map(taskCard).join("") : '<div class="planning-empty">Sin tareas en este estado</div>') +
        "</div>";
    }).join("") + "</div>";
  }

  function taskList() {
    var tasks = visibleTasks();
    var rows = tasks.map(function (t) {
      var st = TASK_STATUS.filter(function (s) { return s.id === t.status; })[0] || TASK_STATUS[0];
      return "<tr>" +
        '<td class="name">' + esc(t.title) + '<div class="sub">' + esc(t.detail || "") + "</div></td>" +
        '<td><span class="tag ' + (t.status === "done" ? "ok" : t.status === "review" ? "accent" : "neutral") + '">' + esc(st.label) + "</span></td>" +
        '<td><span class="tag ' + (TASK_PRIO[t.priority] || "neutral") + '">' + esc(t.priority) + "</span></td>" +
        "<td>" + esc(t.owner) + "</td>" +
        '<td class="num">' + esc(u.fmtRelative(t.due)) + "</td>" +
        '<td class="ctr"><span class="row gap-2" style="justify-content:center">' + iconBtn("edit", "task-edit", t.id, "Editar tarea") + iconBtn("trash", "task-delete", t.id, "Eliminar tarea") + "</span></td>" +
        "</tr>";
    }).join("");
    return ui.table([{ label: "Tarea", width: "38%" }, { label: "Estado", width: "12%" }, { label: "Prioridad", width: "10%" }, { label: "Responsable", width: "14%" }, { label: "Vence", width: "12%" }, { label: "Acciones", cls: "ctr", width: "14%" }], rows || ui.emptyRow(6, { icon: "tasks", title: "Sin tareas", desc: "No hay tareas que coincidan con la prioridad seleccionada.", cls: "is-compact" }));
  }

  function taskSummary() {
    var tc = LPFM.data.taskCounts();
    var total = tc.total || 1;
    var rows = TASK_STATUS.map(function (s) {
      return ui.progress(s.label, Math.round((tc[s.id] || 0) / total * 100), s.id === "done" ? "ok" : "accent", String(tc[s.id] || 0));
    }).join("");
    var prio = ["alta", "media", "baja"].map(function (p) {
      var n = LPFM.state.ui.tasks.filter(function (t) { return t.priority === p; }).length;
      return '<div class="row-between"><span class="tag ' + TASK_PRIO[p] + '">' + p + '</span><b class="num">' + n + "</b></div>";
    }).join("");
    return '<div class="module-shell"><div class="metric-strip">' +
      '<div class="metric-box"><span class="mb-label">Total</span><span class="mb-value">' + tc.total + '</span><span class="mb-sub">tareas registradas</span></div>' +
      '<div class="metric-box"><span class="mb-label">Abiertas</span><span class="mb-value">' + (tc.total - tc.done) + '</span><span class="mb-sub">sin completar</span></div>' +
      '<div class="metric-box"><span class="mb-label">En curso</span><span class="mb-value">' + tc.progress + '</span><span class="mb-sub">trabajándose</span></div>' +
      '<div class="metric-box"><span class="mb-label">Completadas</span><span class="mb-value">' + tc.done + '</span><span class="mb-sub">cerradas</span></div>' +
      "</div>" +
      '<div class="split-half">' +
      ui.panel({ title: "Distribución por estado", icon: "chart", body: '<div class="bar-list">' + rows + "</div>" }) +
      ui.panel({ title: "Prioridades", icon: "flag", body: '<div class="stack gap-6">' + prio + "</div>" + '<div class="mt-8">' + ui.callout("Las tareas son locales y sirven para organizar la revisión de la interfaz. No hay jugadores ni sesiones de entrenamiento asociadas.", "", "info") + "</div>" }) +
      "</div></div>";
  }

  function viewTasks(ctx) {
    var tab = ctx.tab || "tablero";
    if (tab === "lista") return taskList();
    if (tab === "resumen") return taskSummary();
    return taskBoard();
  }

  function tasksToolbar() {
    var p = taskPriority();
    var opts = [["all", "Todas"], ["alta", "Alta"], ["media", "Media"], ["baja", "Baja"]];
    return '<div class="toolbar-group"><span class="toolbar-label">Prioridad</span><div class="segmented is-sm">' +
      opts.map(function (o) {
        return '<button type="button" data-act="task-priority" data-arg="' + o[0] + '" class="' + (p === o[0] ? "is-active" : "") + '">' + o[1] + "</button>";
      }).join("") + "</div></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("tasks") + " " + visibleTasks().length + " tareas visibles · tablero local</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Nueva tarea", "task-new", null, { icon: "plus", cls: "is-sm" }) +
      btn("Limpiar completadas", "task-clear-done", null, { icon: "trash", cls: "is-sm" });
  }

  /* ============================================================
     PORTAL · ACTIVIDAD
     ============================================================ */
  var ACT_TYPES = [["all", "Todo"], ["ok", "Logros"], ["info", "Información"], ["warn", "Avisos"], ["bad", "Errores"]];

  function activityFiltered() {
    var type = LPFM.filters.actType || "all";
    var q = String(LPFM.filters.actQ || "").trim().toLowerCase();
    return LPFM.state.ui.activity.filter(function (a) {
      if (type !== "all" && a.type !== type) return false;
      if (!q) return true;
      return (a.title + " " + a.detail).toLowerCase().indexOf(q) !== -1;
    });
  }

  LPFM.actions["act-export"] = function () {
    var txt = LPFM.state.ui.activity.map(function (a) {
      return u.fmtDate(a.time) + " · " + a.title + " · " + a.detail;
    }).join("\n");
    if (LPFM.download("lpfm-2027-registro.txt", txt, "text/plain;charset=utf-8")) {
      LPFM.toast("Registro exportado", "Se descargó un archivo de texto.", "ok");
    }
  };
  LPFM.actions["act-clear"] = function () {
    LPFM.modal.confirm({
      title: "Limpiar registro", message: "Se eliminarán todos los movimientos guardados en esta sesión. Las preferencias y los datos del proyecto no se tocan.", tone: "warn", confirmLabel: "Limpiar registro", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.activity = [];
        LPFM.logActivity("Registro limpiado", "Se eliminaron los movimientos anteriores.", "trash", "warn");
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Registro limpiado", "", "ok");
      }
    });
  };

  function viewActivity() {
    var list = activityFiltered();
    var rows = list.map(function (a) {
      var tone = a.type === "ok" ? "ok" : a.type === "warn" ? "warn" : a.type === "bad" ? "bad" : "info";
      return "<tr>" +
        '<td class="num" style="width:110px">' + esc(u.fmtDate(a.time)) + "</td>" +
        '<td style="width:120px"><span class="tag ' + tone + '">' + icon(a.icon || "info") + esc(a.type === "ok" ? "Logro" : a.type === "warn" ? "Aviso" : a.type === "bad" ? "Error" : "Info") + "</span></td>" +
        '<td class="name">' + esc(a.title) + "</td>" +
        '<td class="muted">' + esc(a.detail) + "</td>" +
        "</tr>";
    }).join("");
    return '<div class="stack">' +
      ui.panel({ title: "Registro de actividad", icon: "activity", sub: list.length + " movimientos", body: ui.table([{ label: "Fecha", width: "110px" }, { label: "Tipo", width: "120px" }, { label: "Movimiento", width: "26%" }, { label: "Detalle" }], rows || ui.emptyRow(4, { icon: "activity", title: "Sin movimientos", desc: "No hay actividad que coincida con el filtro actual. Las acciones de la interfaz se registran automáticamente.", actions: btn("Limpiar filtros", "act-clear-filters", null, { icon: "refresh", cls: "is-sm" }) })) }) +
      "</div>";
  }

  LPFM.actions["act-clear-filters"] = function () { LPFM.filters.actType = "all"; LPFM.filters.actQ = ""; reRender(); };

  function activityToolbar() {
    var type = LPFM.filters.actType || "all";
    return '<div class="toolbar-group"><span class="toolbar-label">Tipo</span><div class="segmented is-sm">' +
      ACT_TYPES.map(function (t) {
        return '<button type="button" data-act="act-type" data-arg="' + t[0] + '" class="' + (type === t[0] ? "is-active" : "") + '">' + t[1] + "</button>";
      }).join("") + "</div></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group"><div class="input" style="display:flex;align-items:center;gap:6px;padding:0 7px;background:var(--bg-0)">' + icon("search") +
      '<input type="text" data-filter-key="actQ" value="' + esc(LPFM.filters.actQ || "") + '" placeholder="Buscar en el registro…" aria-label="Buscar en el registro" style="width:200px;height:22px;border:0;background:transparent;outline:none"></div></div>' +
      '<span class="toolbar-spacer"></span><span class="toolbar-note">' + activityFiltered().length + " de " + LPFM.state.ui.activity.length + " movimientos</span>" +
      btn("Exportar", "act-export", null, { icon: "export", cls: "is-sm" }) +
      btn("Limpiar", "act-clear", null, { icon: "trash", cls: "is-sm is-danger" });
  }
  LPFM.actions["act-type"] = function (arg) { LPFM.filters.actType = arg || "all"; reRender(); };

  /* ============================================================
     PORTAL · CATEGORÍA
     ============================================================ */
  function navPortal() {
    return {
      id: "portal",
      label: "Portal",
      icon: "home",
      desc: "Panel general, comunicación interna y planificación diaria.",
      sections: [
        {
          id: "panel", label: "Panel general", icon: "grid", phase: 1,
          context: "Resumen del proyecto, preparación de la fase y accesos directos",
          tabs: [{ id: "resumen", label: "Resumen" }, { id: "alcance", label: "Alcance" }, { id: "sesion", label: "Sesión local" }],
          actions: [
            { label: "Personalizar", icon: "palette", act: "go", arg: "sistema/apariencia", tone: "soft" },
            { label: "Hoja de ruta", icon: "route", act: "go", arg: "sistema/acerca" }
          ],
          toolbar: panelToolbar,
          render: viewPanel
        },
        {
          id: "bandeja", label: "Bandeja de entrada", icon: "inbox", phase: 1,
          context: "Mensajes internos de demostración · lectura y organización local",
          tabs: INBOX_TABS,
          getActiveTab: inboxFolder,
          onTab: function (id) { LPFM.filters.inboxFolder = id; LPFM.viewState.inboxSel = null; },
          actions: [
            { label: "Marcar todo leído", icon: "check", act: "inbox-read-all", tone: "soft" },
            { label: "Actualizar", icon: "refresh", act: "inbox-refresh" }
          ],
          toolbar: inboxToolbar,
          render: viewInbox,
          flush: true
        },
        {
          id: "noticias", label: "Noticias", icon: "news", phase: 1,
          context: "Notas del proyecto y registro de decisiones de la Fase 1",
          tabs: NEWS_TABS,
          getActiveTab: newsTab,
          onTab: function (id) { LPFM.filters.newsTab = id; },
          actions: [
            { label: "Marcar todas leídas", icon: "check", act: "news-read-all", tone: "soft" },
            { label: "Actualizar", icon: "refresh", act: "news-refresh" }
          ],
          toolbar: newsToolbar,
          render: viewNews,
          flush: true
        },
        {
          id: "calendario", label: "Calendario", icon: "calendar", phase: 1,
          context: "Planificación local de hitos, revisiones y entregas del proyecto",
          tabs: [{ id: "month", label: "Mes" }, { id: "week", label: "Semana" }, { id: "agenda", label: "Agenda" }],
          getActiveTab: function () { return LPFM.filters.calView || "month"; },
          onTab: function (id) { LPFM.filters.calView = id; },
          actions: [
            { label: "Hoy", icon: "pin", act: "cal-today", tone: "soft" },
            { label: "Nuevo evento", icon: "calendarPlus", act: "cal-new", arg: "", tone: "primary" }
          ],
          toolbar: calendarToolbar,
          render: viewCalendar,
          flush: true
        },
        {
          id: "tareas", label: "Tareas", icon: "tasks", phase: 1,
          context: "Tablero local de trabajo para la revisión de la interfaz",
          tabs: TASK_TABS,
          actions: [
            { label: "Nueva tarea", icon: "plus", act: "task-new", tone: "primary" },
            { label: "Limpiar completadas", icon: "trash", act: "task-clear-done" }
          ],
          toolbar: tasksToolbar,
          render: viewTasks
        },
        {
          id: "actividad", label: "Actividad", icon: "activity", phase: 1,
          context: "Historial local de acciones realizadas dentro de la interfaz",
          actions: [
            { label: "Exportar registro", icon: "export", act: "act-export", tone: "soft" },
            { label: "Limpiar registro", icon: "trash", act: "act-clear" }
          ],
          toolbar: activityToolbar,
          render: viewActivity
        }
      ]
    };
  }

  /* ============================================================
     PORTAL · CALENDARIO
     ============================================================ */
  var EVENT_TYPES = [
    { id: "milestone", label: "Hito", icon: "flag" },
    { id: "release", label: "Entrega", icon: "sparkles" },
    { id: "qa", label: "Pruebas", icon: "checkCircle" },
    { id: "phase", label: "Fase", icon: "layers" },
    { id: "reminder", label: "Recordatorio", icon: "bell" }
  ];

  function eventType(id) {
    return EVENT_TYPES.filter(function (t) { return t.id === id; })[0] || EVENT_TYPES[0];
  }
  function calAnchor() {
    var a = LPFM.filters.calAnchor;
    return u.parseISO(a) ? a : u.todayISO();
  }
  function calView() {
    var v = LPFM.filters.calView || "month";
    return ["month", "week", "agenda"].indexOf(v) !== -1 ? v : "month";
  }
  function calTypeFilter() { return LPFM.filters.calType || "all"; }
  function shiftMonth(iso, delta) {
    var d = u.parseISO(iso);
    var day = d.getDate();
    var target = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    var last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, last));
    return u.toISO(target);
  }
  function weekStartOf(iso) {
    var d = u.parseISO(iso);
    var dow = (d.getDay() + 6) % 7;
    return u.addDays(iso, -dow);
  }
  function eventsOn(iso) {
    var type = calTypeFilter();
    return LPFM.state.ui.calEvents.filter(function (e) {
      return e.date === iso && (type === "all" || e.type === type);
    }).sort(function (a, b) { return a.title.localeCompare(b.title); });
  }
  function eventsBetween(startIso, endIso) {
    var type = calTypeFilter();
    return LPFM.state.ui.calEvents.filter(function (e) {
      return e.date >= startIso && e.date <= endIso && (type === "all" || e.type === type);
    });
  }
  function allUpcoming(limit) {
    var today = u.todayISO();
    return LPFM.state.ui.calEvents.filter(function (e) { return e.date >= today; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
      .slice(0, limit || 5);
  }

  function openEventModal(event, presetDate) {
    var isEdit = !!event;
    var ev = event || { title: "", date: presetDate || u.todayISO(), type: "milestone", note: "" };
    var typeOpts = EVENT_TYPES.map(function (t) {
      return '<option value="' + t.id + '"' + (ev.type === t.id ? " selected" : "") + ">" + t.label + "</option>";
    }).join("");
    var body = '<div class="form-stack">' +
      field("Título del evento", '<input id="ev-title" class="input" maxlength="80" value="' + esc(ev.title) + '" placeholder="Ej.: Revisión de la vista de plantel">') +
      '<div class="field-row">' +
      field("Fecha", '<input id="ev-date" class="input" type="date" value="' + esc(ev.date) + '">') +
      field("Tipo", '<select id="ev-type" class="select">' + typeOpts + "</select>") +
      "</div>" +
      field("Nota (opcional)", '<textarea id="ev-note" class="textarea" maxlength="260" placeholder="Detalle breve del evento">' + esc(ev.note || "") + "</textarea>") +
      ui.callout("Los eventos son recordatorios locales de planificación. No crean partidos, entrenamientos ni sesiones simuladas.", "", "info") +
      "</div>";
    var foot = (isEdit ? '<button class="btn is-danger" type="button" id="ev-del">' + icon("trash") + " Eliminar</button>" : "") +
      '<span class="foot-note">' + (isEdit ? "Editando un evento existente." : "Se agregará al calendario local.") + '</span><span class="spacer"></span>' +
      '<button class="btn" type="button" data-close-modal>Cancelar</button>' +
      '<button class="btn is-primary" type="button" id="ev-save">' + icon("save") + " Guardar evento</button>";
    LPFM.modal.open({
      title: isEdit ? "Editar evento" : "Nuevo evento",
      eyebrow: "Calendario · Planificación local",
      icon: "calendarPlus",
      size: "md",
      body: body,
      foot: foot,
      onMount: function (api) {
        var save = api.el.querySelector("#ev-save");
        var del = api.el.querySelector("#ev-del");
        if (save) save.addEventListener("click", function () {
          var title = val("ev-title");
          var date = val("ev-date");
          if (!title) { LPFM.toast("Falta el título", "Escribí un nombre breve para el evento.", "warn"); var t = document.getElementById("ev-title"); if (t) t.focus(); return; }
          if (!u.parseISO(date)) { LPFM.toast("Fecha inválida", "Elegí una fecha válida en el calendario.", "warn"); var d = document.getElementById("ev-date"); if (d) d.focus(); return; }
          var type = val("ev-type") || "milestone";
          var note = val("ev-note");
          if (isEdit) {
            ev.title = title; ev.date = date; ev.type = type; ev.note = note;
          } else {
            var created = { id: u.uid("cal"), title: title, date: date, type: type, note: note };
            LPFM.state.ui.calEvents.push(created);
            LPFM.viewState.calSel = created.id;
          }
          LPFM.store.markDirty(true);
          LPFM.logActivity(isEdit ? "Evento editado" : "Evento creado", title + " · " + u.fmtDate(date), "calendar", "info");
          api.close(); reRender();
          LPFM.toast(isEdit ? "Evento actualizado" : "Evento creado", title + " · " + u.fmtDate(date), "ok");
        });
        if (del) del.addEventListener("click", function () {
          api.close();
          LPFM.actions["cal-delete"](ev.id);
        });
      }
    });
  }

  function removeEvent(id) {
    var ev = LPFM.state.ui.calEvents.filter(function (x) { return x.id === id; })[0];
    LPFM.state.ui.calEvents = LPFM.state.ui.calEvents.filter(function (x) { return x.id !== id; });
    LPFM.store.markDirty(true);
    if (ev) LPFM.logActivity("Evento eliminado", ev.title + " · " + u.fmtDate(ev.date), "trash", "warn");
    reRender();
    if (ev) LPFM.toast("Evento eliminado", ev.title, "ok");
  }

  function openEventDetail(id) {
    var ev = LPFM.state.ui.calEvents.filter(function (x) { return x.id === id; })[0];
    if (!ev) { LPFM.toast("El evento ya no existe", "", "warn"); reRender(); return; }
    var t = eventType(ev.type);
    LPFM.viewState.calSel = id;
    var body = '<div class="modal-icon-big">' + icon(t.icon) + "</div>" +
      '<div class="modal-copy text-center"><p>' + esc(ev.note || "Sin nota adicional.") + "</p></div>" +
      '<dl class="def-list mt-12">' +
      "<dt>Tipo</dt><dd>" + esc(t.label) + "</dd>" +
      "<dt>Fecha</dt><dd>" + esc(u.fmtDate(ev.date, "long")) + "</dd>" +
      "<dt>Relación</dt><dd>" + esc(u.fmtRelative(ev.date)) + "</dd>" +
      "<dt>Origen</dt><dd>Calendario local</dd>" +
      "</dl>";
    var foot = '<button class="btn is-danger" type="button" id="ev-detail-del">' + icon("trash") + " Eliminar</button>" +
      '<span class="spacer"></span>' +
      '<button class="btn" type="button" data-close-modal>Cerrar</button>' +
      '<button class="btn is-primary" type="button" id="ev-detail-edit">' + icon("edit") + " Editar evento</button>";
    LPFM.modal.open({
      title: ev.title,
      eyebrow: t.label + " · " + u.fmtDate(ev.date, "long"),
      icon: t.icon,
      size: "sm",
      body: body,
      foot: foot,
      onMount: function (api) {
        var edit = api.el.querySelector("#ev-detail-edit");
        var del = api.el.querySelector("#ev-detail-del");
        if (edit) edit.addEventListener("click", function () { api.close(); openEventModal(ev); });
        if (del) del.addEventListener("click", function () { api.close(); LPFM.actions["cal-delete"](ev.id); });
      }
    });
  }

  function openDayModal(iso) {
    var list = eventsOn(iso);
    var body = list.length ? '<div class="timeline">' + list.map(function (e) {
      var t = eventType(e.type);
      return '<div class="timeline-item is-next"><span class="timeline-dot">' + icon(t.icon) + '</span><span class="timeline-body"><span class="timeline-title">' + esc(e.title) + '</span><span class="timeline-sub">' + esc(t.label) + (e.note ? " · " + esc(e.note) : "") + "</span></span>" +
        iconBtn("chevronRight", "cal-open", e.id, "Abrir evento") + "</div>";
    }).join("") + "</div>" : ui.empty({ icon: "calendar", title: "Día sin eventos", desc: "No hay eventos cargados para esta fecha con el filtro actual.", cls: "is-compact" });
    LPFM.modal.open({
      title: u.fmtDate(iso, "weekday"),
      eyebrow: "Calendario · " + list.length + " evento" + (list.length === 1 ? "" : "s"),
      icon: "calendar",
      size: "sm",
      body: body,
      foot: '<span class="spacer"></span><button class="btn" type="button" data-close-modal>Cerrar</button>' +
        '<button class="btn is-primary" type="button" data-modal-new-day>' + icon("plus") + " Nuevo evento</button>",
      onMount: function (api) {
        var nb = api.el.querySelector("[data-modal-new-day]");
        if (nb) nb.addEventListener("click", function () { api.close(); openEventModal(null, iso); });
      }
    });
  }

  LPFM.actions["cal-new"] = function (arg) {
    if (LPFM.modal.count && LPFM.modal.count() > 0) LPFM.modal.closeAll();
    openEventModal(null, arg || calAnchor());
  };
  LPFM.actions["cal-open"] = function (arg) { openEventDetail(arg); };
  LPFM.actions["cal-edit"] = function (arg) {
    var ev = LPFM.state.ui.calEvents.filter(function (x) { return x.id === arg; })[0];
    if (ev) openEventModal(ev);
  };
  LPFM.actions["cal-delete"] = function (arg) {
    var ev = LPFM.state.ui.calEvents.filter(function (x) { return x.id === arg; })[0];
    if (!ev) return;
    LPFM.modal.confirm({
      title: "Eliminar evento", message: "Se quitará «" + ev.title + "» del " + u.fmtDate(ev.date) + " del calendario.", tone: "bad", confirmLabel: "Eliminar", icon: "trash",
      onConfirm: function () { LPFM.modal.closeAll(); removeEvent(arg); }
    });
  };
  LPFM.actions["cal-day"] = function (arg) { openDayModal(arg); };
  LPFM.actions["cal-today"] = function () {
    LPFM.filters.calAnchor = u.todayISO();
    reRender();
  };
  LPFM.actions["cal-prev"] = function () {
    var view = calView();
    LPFM.filters.calAnchor = view === "week" ? u.addDays(calAnchor(), -7) : shiftMonth(calAnchor(), -1);
    reRender();
  };
  LPFM.actions["cal-next"] = function () {
    var view = calView();
    LPFM.filters.calAnchor = view === "week" ? u.addDays(calAnchor(), 7) : shiftMonth(calAnchor(), 1);
    reRender();
  };
  LPFM.actions["cal-clear-filter"] = function () { LPFM.filters.calType = "all"; LPFM.filters.calAnchor = u.todayISO(); reRender(); };

  function renderMonthView(anchor) {
    var d = u.parseISO(anchor);
    var cells = u.monthMatrix(d.getFullYear(), d.getMonth());
    var today = u.todayISO();
    var html = '<div class="cal-grid">';
    u.DOW.forEach(function (x) { html += '<div class="cal-dow">' + x + "</div>"; });
    cells.forEach(function (c) {
      var evs = eventsOn(c.iso);
      var shown = evs.slice(0, 3);
      html += '<div class="cal-cell' + (c.outside ? " is-other" : "") + (c.iso === today ? " is-today" : "") + '" role="button" tabindex="0" data-act="cal-new" data-arg="' + c.iso + '" aria-label="' + esc("Agregar evento el " + u.fmtDate(c.iso, "long")) + '">' +
        '<span class="cal-day">' + c.day + (c.iso === today ? '<span class="today-tag">Hoy</span>' : "") + '<span class="cal-add" aria-hidden="true">+</span></span>' +
        shown.map(function (e) {
          return '<button class="cal-event type-' + esc(e.type) + '" type="button" data-act="cal-open" data-arg="' + esc(e.id) + '" title="' + esc(e.title) + '">' + esc(e.title) + "</button>";
        }).join("") +
        (evs.length > 3 ? '<button class="cal-more btn is-ghost is-sm" type="button" data-act="cal-day" data-arg="' + c.iso + '" style="height:16px;padding:0 3px;font-size:8px;justify-content:flex-start">+' + (evs.length - 3) + " más</button>" : "") +
        "</div>";
    });
    html += "</div>";
    return html;
  }

  function renderWeekView(anchor) {
    var start = weekStartOf(anchor);
    var today = u.todayISO();
    var html = '<div class="week-grid">';
    for (var i = 0; i < 7; i++) {
      var iso = u.addDays(start, i);
      var d = u.parseISO(iso);
      var evs = eventsOn(iso);
      html += '<div class="week-col' + (iso === today ? " is-today" : "") + '">' +
        '<div class="week-col-head"><span>' + u.DOW[i] + "</span><b>" + d.getDate() + "</b></div>" +
        '<div class="week-col-body">' +
        evs.map(function (e) {
          var t = eventType(e.type);
          return '<button class="week-card type-' + esc(e.type) + '" type="button" data-act="cal-open" data-arg="' + esc(e.id) + '"><b>' + esc(e.title) + "</b><span>" + icon(t.icon) + " " + esc(t.label) + (e.note ? " · " + esc(e.note) : "") + "</span></button>";
        }).join("") +
        '<button class="week-add" type="button" data-act="cal-new" data-arg="' + iso + '">' + icon("plus") + " Agregar</button>" +
        "</div></div>";
    }
    html += "</div>";
    return html;
  }

  function renderAgendaView() {
    var type = calTypeFilter();
    var today = u.todayISO();
    var list = LPFM.state.ui.calEvents.filter(function (e) { return e.date >= today && (type === "all" || e.type === type); })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title); });
    if (!list.length) {
      return ui.empty({ icon: "calendar", title: "Agenda sin eventos próximos", desc: "No hay eventos futuros con el filtro actual. Creá uno nuevo o cambiá el tipo de evento.", cls: "is-tall", actions: btn("Nuevo evento", "cal-new", "", { icon: "calendarPlus", tone: "primary" }) + btn("Quitar filtro", "cal-clear-filter", null, { icon: "refresh" }) });
    }
    var groups = {};
    var order = [];
    list.forEach(function (e) {
      if (!groups[e.date]) { groups[e.date] = []; order.push(e.date); }
      groups[e.date].push(e);
    });
    return '<div class="agenda-list">' + order.map(function (iso) {
      var d = u.parseISO(iso);
      return '<div class="agenda-day">' +
        '<div class="agenda-date' + (iso === today ? " is-today" : "") + '"><b>' + d.getDate() + "</b><span>" + u.MONTHS_SHORT[d.getMonth()] + " · " + u.DOW[(d.getDay() + 6) % 7] + "</span></div>" +
        '<div class="agenda-events">' + groups[iso].map(function (e) {
          var t = eventType(e.type);
          return '<button class="agenda-event type-' + esc(e.type) + '" type="button" data-act="cal-open" data-arg="' + esc(e.id) + '">' +
            '<span class="ae-body"><b>' + esc(e.title) + "</b><span>" + esc(t.label) + " · " + esc(e.note || "Sin nota") + '</span></span><span class="tag neutral">' + esc(u.fmtRelative(e.date)) + "</span></button>";
        }).join("") + "</div></div>";
    }).join("") + "</div>";
  }

  function viewCalendar(ctx) {
    var view = calView();
    var anchor = calAnchor();
    var d = u.parseISO(anchor);
    var today = u.todayISO();
    var titleLabel, subLabel;
    if (view === "month") {
      titleLabel = u.MONTHS[d.getMonth()].charAt(0).toUpperCase() + u.MONTHS[d.getMonth()].slice(1) + " " + d.getFullYear();
      subLabel = "Vista mensual · " + eventsBetween(u.toISO(new Date(d.getFullYear(), d.getMonth(), 1)), u.toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))).length + " eventos en el mes";
    } else if (view === "week") {
      var ws = weekStartOf(anchor), we = u.addDays(ws, 6);
      titleLabel = "Semana del " + u.fmtDate(ws, "short") + " al " + u.fmtDate(we, "short");
      subLabel = "Vista semanal · " + eventsBetween(ws, we).length + " eventos";
    } else {
      titleLabel = "Agenda de próximos eventos";
      subLabel = "Desde " + u.fmtDate(today, "long");
    }
    var mainBody = view === "month" ? renderMonthView(anchor) : view === "week" ? renderWeekView(anchor) : renderAgendaView();
    var mainPad = view === "week" ? "padding:8px;display:flex;flex-direction:column;min-height:0;flex:1" : "display:flex;flex-direction:column;min-height:0;flex:1";

    var next = allUpcoming(5);
    var nextHtml = next.length ? next.map(function (e) {
      var t = eventType(e.type);
      return '<button class="token-slot-row" type="button" data-act="cal-open" data-arg="' + esc(e.id) + '" style="height:auto;padding:5px 6px;align-items:flex-start">' +
        '<span class="pos-mini" style="background:var(--bg-4)">' + esc(u.fmtDate(e.date, "short").replace(/ \d{4}$/, "")) + "</span>" +
        '<span class="slot-name" style="color:var(--tx-1)"><b class="fs-10">' + esc(e.title) + '</b><br><span class="fs-9 muted">' + esc(t.label) + " · " + esc(u.fmtRelative(e.date)) + "</span></span></button>";
    }).join("") : '<div class="planning-empty">Sin eventos próximos</div>';

    var counts = EVENT_TYPES.map(function (t) {
      var n = LPFM.state.ui.calEvents.filter(function (e) { return e.type === t.id; }).length;
      return '<div class="legend-row ' + t.id + '"><i></i><span>' + t.label + '</span><b class="num" style="margin-left:auto">' + n + "</b></div>";
    }).join("");

    return '<div class="calendar-layout">' +
      '<section class="calendar-main panel">' +
      '<div class="panel-head"><span class="ph-icon">' + icon("calendar") + '</span><span class="panel-title">' + esc(titleLabel) + '</span><span class="panel-sub">' + esc(subLabel) + '</span><span class="spacer"></span>' +
      '<div class="panel-actions">' +
      (view !== "agenda" ? iconBtn("chevronLeft", "cal-prev", null, view === "week" ? "Semana anterior" : "Mes anterior") + iconBtn("chevronRight", "cal-next", null, view === "week" ? "Semana siguiente" : "Mes siguiente") : "") +
      btn("Hoy", "cal-today", null, { icon: "pin", cls: "is-sm" }) +
      "</div></div>" +
      '<div class="panel-body" style="' + mainPad + '">' + mainBody + "</div>" +
      "</section>" +
      '<aside class="calendar-side">' +
      ui.panel({ title: "Próximos eventos", icon: "clock", sub: next.length + " en agenda", actions: btn("Nuevo", "cal-new", "", { icon: "plus", cls: "is-ghost is-sm" }), body: '<div class="token-slot-list">' + nextHtml + "</div>", bodyCls: "is-tight" }) +
      ui.panel({ title: "Tipos de evento", icon: "filter", body: '<div class="legend-list">' + counts + "</div>" }) +
      ui.callout("Calendario de <b>planificación local</b>. No representa fixture, partidos ni sesiones de entrenamiento.", "", "info") +
      "</aside></div>";
  }

  function calendarToolbar() {
    var view = calView();
    var anchor = calAnchor();
    var d = u.parseISO(anchor);
    var label;
    if (view === "month") label = u.MONTHS[d.getMonth()] + " " + d.getFullYear();
    else if (view === "week") {
      var ws = weekStartOf(anchor), we = u.addDays(ws, 6);
      label = u.fmtDate(ws, "short") + " – " + u.fmtDate(we, "short");
    } else label = "Próximos 30 eventos";
    var type = calTypeFilter();
    var opts = '<option value="all"' + (type === "all" ? " selected" : "") + ">Todos los tipos</option>" +
      EVENT_TYPES.map(function (t) { return '<option value="' + t.id + '"' + (type === t.id ? " selected" : "") + ">" + t.label + "</option>"; }).join("");
    return '<div class="toolbar-group">' +
      (view !== "agenda" ? iconBtn("chevronLeft", "cal-prev", null, "Anterior") + iconBtn("chevronRight", "cal-next", null, "Siguiente") : "") +
      '<span class="toolbar-note"><b>' + esc(label) + "</b></span></div>" +
      '<div class="toolbar-sep"></div>' +
      '<div class="toolbar-group"><span class="toolbar-label">Tipo</span><select class="select" data-filter-key="calType" aria-label="Filtrar por tipo de evento" style="height:24px">' + opts + "</select></div>" +
      '<span class="toolbar-spacer"></span>' +
      '<div class="toolbar-group toolbar-note">' + icon("calendar") + " " + u.fmtDate(u.todayISO(), "long") + " · " + LPFM.state.ui.calEvents.length + " eventos guardados</div>";
  }

  /* ============================================================
     FÁBRICA DE MÓDULOS BLOQUEADOS (SÓLO INTERFAZ)
     ============================================================ */
  function shellTab(id, label, desc) {
    return { id: id, label: label, desc: desc };
  }

  function shellTabs(list, fallbackDesc) {
    if (!list || !list.length) return [{ id: "resumen", label: "Resumen", desc: fallbackDesc }];
    return list.map(function (t) {
      return { id: t[0], label: t[1], desc: t[2] || fallbackDesc };
    });
  }

  function tile(iconName, label, value, desc, phase) {
    return '<div class="placeholder-tile">' +
      '<div class="pt-head"><span class="pt-icon">' + icon(iconName) + "</span><b>" + esc(label) + "</b></div>" +
      '<span class="pt-val">' + esc(value) + "</span>" +
      '<span class="pt-desc">' + esc(desc) + "</span>" +
      '<div class="pt-foot">' + ui.phaseBadge(phase || 2, true) + "</div></div>";
  }

  function phaseArg(feature, phase, detail) {
    return (phase || 2) + "|" + feature + "|" + (detail || "");
  }

  function renderShell(o, ctx) {
    var tab = null;
    for (var i = 0; i < o.tabs.length; i++) if (o.tabs[i].id === ctx.tab) tab = o.tabs[i];
    if (!tab) tab = o.tabs[0];
    var phase = o.phase || 2;
    var desc = tab.desc || o.desc;
    var cols = o.cols || [{ label: "Registro" }, { label: "Estado" }, { label: "Fase" }];
    var emptyTitle = o.emptyTitle || "Módulo sin datos en esta fase";
    var tabsList = o.tabs.map(function (t) { return t.label; }).join(" · ");

    var hero = '<div class="module-hero">' +
      '<span class="mh-icon">' + icon(o.icon) + "</span>" +
      '<div class="mh-body"><div class="mh-title">' + esc(o.heroTitle || o.label) + " " + ui.phaseBadge(phase, true) + ' <span class="tag neutral">Sólo interfaz</span></div>' +
      '<div class="mh-desc">' + esc(desc) + "</div></div>" +
      '<div class="mh-actions">' +
      btn("¿Cuándo estará?", "phase", phaseArg(o.label, phase, o.detail), { icon: "lock", cls: "is-sm is-soft" }) +
      btn("Hoja de ruta", "go", "sistema/acerca", { icon: "route", cls: "is-sm" }) +
      "</div></div>";

    var tiles = '<div class="placeholder-grid">' + (o.tiles || []).map(function (t) {
      return tile(t[0], t[1], t[2], t[3], phase);
    }).join("") + "</div>";

    var tableBody = ui.table(cols, ui.emptyRow(cols.length, {
      icon: o.emptyIcon || "lock",
      title: emptyTitle + " · " + tab.label,
      desc: o.empty || "La estructura de esta pantalla está lista, pero los datos deportivos no se implementan en la Fase 1.",
      meta: ui.phaseBadge(phase, true) + '<span class="tag neutral">0 registros</span><span class="tag neutral">Sin datos inventados</span>',
      actions: btn("Avisarme", "notify-me", o.label + " · " + tab.label, { icon: "bell", cls: "is-sm" }) + btn("Ver hoja de ruta", "go", "sistema/acerca", { icon: "route", cls: "is-sm" })
    }), { cls: "is-flush" });

    var tablePanel = '<section class="panel module-table-wrap">' +
      '<div class="panel-head"><span class="ph-icon">' + icon(o.icon) + '</span><span class="panel-title">' + esc(tab.label) + '</span><span class="panel-sub">' + cols.length + ' columnas · 0 registros</span><span class="spacer"></span>' +
      '<div class="panel-actions">' +
      btn("Filtros", "phase", phaseArg("Filtros · " + o.label, phase, "Los filtros se conectarán al modelo de datos en la Fase " + phase + "."), { icon: "filter", cls: "is-sm is-ghost" }) +
      btn("Columnas", "phase", phaseArg("Columnas · " + o.label, phase, "La configuración de columnas se habilitará junto con los datos."), { icon: "sliders", cls: "is-sm is-ghost" }) +
      "</div></div>" +
      '<div class="panel-body is-flush" style="display:flex;flex-direction:column;min-height:0">' + tableBody + "</div>" +
      '<div class="panel-foot"><span class="panel-note">' + icon("info") + " " + esc(tabsList) + " · sólo estructura visual</span><span class=\"spacer\"></span>" + ui.phaseBadge(phase, false) + "</div>" +
      "</section>";

    var timeline = '<div class="timeline">' +
      '<div class="timeline-item is-done"><span class="timeline-dot">' + icon("check") + '</span><span class="timeline-body"><span class="timeline-title">Fase 1 · Estructura visual</span><span class="timeline-sub">Navegación, encabezado, pestañas, tabla y estado vacío disponibles.</span></span></div>' +
      '<div class="timeline-item is-next"><span class="timeline-dot">' + icon("lock") + '</span><span class="timeline-body"><span class="timeline-title">' + esc(LPFM.phases[phase].short) + " · " + esc(LPFM.phases[phase].name) + '</span><span class="timeline-sub">' + esc(LPFM.phases[phase].desc) + " Este módulo se habilita aquí.</span></span></div>" +
      "</div>";

    var notes = (o.notes || [
      "No se muestran jugadores, equipos, resultados ni estadísticas inventadas.",
      "Las acciones de la tabla abren un aviso de fase en lugar de modificar datos.",
      "La pantalla conserva su lugar en la navegación y en la búsqueda global."
    ]).map(function (n) { return '<div class="insight-row">' + icon("info") + "<span>" + esc(n) + "</span></div>"; }).join("");

    var side = '<div class="stack">' +
      ui.panel({ title: "Disponibilidad", icon: "clock", body: timeline }) +
      ui.panel({ title: "Notas de alcance", icon: "clipboard", body: '<div class="insight-list">' + notes + "</div>" }) +
      ui.callout("Esta pantalla es un <b>armazón de interfaz</b>. No hay datos deportivos cargados ni conectados.", "", "lock") +
      "</div>";

    return '<div class="module-shell">' + hero + tiles + '<div class="split-60">' + tablePanel + side + "</div></div>";
  }

  function shellToolbar(o, ctx) {
    var tab = null;
    for (var i = 0; i < o.tabs.length; i++) if (o.tabs[i].id === ctx.tab) tab = o.tabs[i];
    if (!tab) tab = o.tabs[0];
    var phase = o.phase || 2;
    return '<div class="toolbar-group"><span class="toolbar-label">Vista</span><span class="tag accent">' + esc(tab.label) + "</span></div>" +
      '<div class="toolbar-sep"></div>' +
      '<div class="toolbar-group toolbar-note">' + icon("lock") + " Estructura visual · <b>0 registros</b> · Fase " + phase + "</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Filtros", "phase", phaseArg("Filtros · " + o.label, phase, "Los filtros se conectarán al modelo de datos en la Fase " + phase + "."), { icon: "filter", cls: "is-sm" }) +
      btn("Ordenar", "phase", phaseArg("Ordenar · " + o.label, phase, "La ordenación necesita registros reales."), { icon: "sort", cls: "is-sm" }) +
      btn("Exportar", "phase", phaseArg("Exportar · " + o.label, phase, "La exportación de datos deportivos no existe en la Fase 1."), { icon: "export", cls: "is-sm" });
  }

  function makeShell(o) {
    o.tabs = shellTabs(o.tabDefs, o.desc);
    o.toolbar = function (ctx) { return shellToolbar(o, ctx); };
    o.render = function (ctx) { return renderShell(o, ctx); };
    return o;
  }

  /* ============================================================
     PLANTEL
     ============================================================ */
  function navPlantel() {
    return {
      id: "plantel", label: "Plantel", icon: "users",
      desc: "Estructura del plantel y gestión de futbolistas.",
      sections: [
        makeShell({
          id: "resumen", label: "Resumen del plantel", icon: "users", phase: 2,
          context: "Panorama general de la plantilla · datos disponibles en Fase 2",
          desc: "Vista de conjunto del plantel: cantidad de futbolistas, posiciones cubiertas y estado de los contratos. En Fase 1 sólo existe la estructura visual.",
          detail: "El resumen se alimenta del modelo de jugadores y contratos que se implementa en la Fase 2.",
          tabDefs: [["resumen", "Resumen", "Indicadores generales del plantel, sin cifras inventadas."], ["estado", "Estado", "Altas, bajas y disponibilidad del grupo."], ["historial", "Historial", "Evolución del plantel a lo largo de las temporadas."]],
          cols: [{ label: "Jugador", width: "30%" }, { label: "Posición", width: "14%" }, { label: "Edad", cls: "num", width: "9%" }, { label: "Contrato", width: "18%" }, { label: "Estado", width: "15%" }, { label: "Fase", width: "14%" }],
          tiles: [["users", "Jugadores registrados", "0", "El plantel se cargará en la Fase 2."], ["target", "Posiciones cubiertas", "0 de 0", "Mapa de cobertura sin datos todavía."], ["file", "Contratos activos", "0", "Vencimientos y renovaciones en Fase 2."]],
          empty: "No hay futbolistas cargados. La tabla muestra sus columnas definitivas, pero no inventa nombres, edades ni contratos.",
          notes: ["Cada fila representará a un futbolista real del modelo local en Fase 2.", "No se podrá acceder a perfiles ni comparativas desde aquí en Fase 1."]
        }),
        makeShell({
          id: "jugadores", label: "Jugadores", icon: "user", phase: 2,
          context: "Listado y perfil de futbolistas · previsto para Fase 2",
          desc: "Buscador, listado y ficha individual de futbolistas. La interfaz está preparada, pero no hay jugadores ni atributos reales.",
          detail: "La ficha de jugador, los atributos y el historial se incorporan con el modelo de datos de la Fase 2.",
          tabDefs: [["lista", "Lista", "Tabla densa de futbolistas con filtros por posición y estado."], ["perfil", "Perfil", "Ficha individual con datos personales y deportivos."], ["comparar", "Comparar", "Lectura lado a lado de dos fichas."]],
          cols: [{ label: "Jugador", width: "28%" }, { label: "Pos.", width: "8%" }, { label: "Edad", cls: "num", width: "8%" }, { label: "Nacionalidad", width: "16%" }, { label: "Altura", cls: "num", width: "9%" }, { label: "Pie", width: "9%" }, { label: "Contrato", width: "12%" }, { label: "Estado", width: "10%" }],
          tiles: [["user", "Futbolistas", "0", "Sin fichas cargadas en esta fase."], ["search", "Búsqueda avanzada", "Preparada", "Filtros visuales listos, sin datos."], ["clipboard", "Fichas disponibles", "0", "El perfil individual llega en Fase 2."]],
          empty: "La tabla de jugadores está vacía a propósito. En Fase 1 no se permite crear, editar ni consultar futbolistas.",
          notes: ["No hay acceso a perfiles ni atributos desde esta pantalla.", "Los filtros y la búsqueda se conectarán al modelo de datos.", "La identidad del club es ficticia y editable; los jugadores no existen."]
        }),
        makeShell({
          id: "posiciones", label: "Posiciones", icon: "pitch", phase: 2,
          context: "Mapa de posiciones y cobertura del plantel",
          desc: "Distribución de puestos, cobertura por línea y necesidades detectadas. Sin jugadores no hay mapa que calcular.",
          detail: "La cobertura por posición requiere el plantel cargado. Se habilitará en la Fase 2.",
          tabDefs: [["mapa", "Mapa", "Vista por líneas y puestos del esquema base."], ["cobertura", "Cobertura", "Cantidad de alternativas por posición."], ["necesidades", "Necesidades", "Puestos prioritarios según el plantel."]],
          cols: [{ label: "Posición", width: "16%" }, { label: "Línea", width: "14%" }, { label: "Jugadores", cls: "num", width: "10%" }, { label: "Cobertura", width: "18%" }, { label: "Prioridad", width: "14%" }, { label: "Nota", width: "28%" }],
          tiles: [["pitch", "Puestos del esquema", "11", "Estructura del 4-3-3 base."], ["layers", "Líneas", "4", "Arco, defensa, medio y ataque."], ["target", "Cobertura calculada", "0%", "Sin jugadores asignados."]],
          empty: "Sin plantel no se puede calcular la cobertura. La pantalla conserva el mapa de puestos como referencia visual.",
          notes: ["El mapa táctico de la sección Tácticas sí muestra posiciones vacías.", "La cobertura y las necesidades dependen de datos reales."]
        }),
        makeShell({
          id: "contratos", label: "Contratos", icon: "file", phase: 2,
          context: "Vencimientos, salarios y renovaciones · previsto para Fase 2",
          desc: "Control de contratos, fechas de finalización y estado de renovación. La estructura está lista; no hay contratos cargados.",
          detail: "Los contratos y salarios forman parte del modelo de datos de la Fase 2.",
          tabDefs: [["activos", "Activos", "Contratos vigentes y su duración."], ["vencimientos", "Vencimientos", "Fechas próximas de finalización."], ["renovaciones", "Renovaciones", "Seguimiento de negociaciones internas."]],
          cols: [{ label: "Jugador", width: "30%" }, { label: "Inicio", width: "12%" }, { label: "Fin", width: "12%" }, { label: "Salario", cls: "num", width: "14%" }, { label: "Cláusula", cls: "num", width: "14%" }, { label: "Estado", width: "18%" }],
          tiles: [["file", "Contratos registrados", "0", "No hay documentos cargados."], ["clock", "Vencen en 6 meses", "0", "Sin fechas que calcular."], ["refresh", "Renovaciones abiertas", "0", "La gestión llega en Fase 2."]],
          empty: "La tabla de contratos no contiene datos. No se muestran salarios, cláusulas ni fechas inventadas.",
          notes: ["Los importes son parte del modelo económico de Fase 2.", "En Fase 1 no se puede negociar ni renovar."]
        }),
        makeShell({
          id: "lesiones", label: "Lesiones y sanciones", icon: "alert", phase: 3,
          context: "Disponibilidad médica y disciplinaria · relacionada con la simulación",
          desc: "Seguimiento de lesiones, tiempos de recuperación y sanciones. Sin partidos ni jugadores no hay estados que mostrar.",
          detail: "La disponibilidad médica y disciplinaria se conecta con la simulación de la Fase 3.",
          tabDefs: [["actuales", "Actuales", "Bajas médicas y sanciones vigentes."], ["historial", "Historial", "Registro de recuperaciones anteriores."], ["sanciones", "Sanciones", "Acumulación de tarjetas y suspensiones."]],
          cols: [{ label: "Jugador", width: "28%" }, { label: "Tipo", width: "16%" }, { label: "Inicio", width: "12%" }, { label: "Retorno", width: "12%" }, { label: "Días", cls: "num", width: "8%" }, { label: "Estado", width: "12%" }, { label: "Origen", width: "12%" }],
          tiles: [["alert", "Lesionados", "0", "Sin estados médicos cargados."], ["clock", "Días de baja", "0", "No hay recuperaciones en curso."], ["flag", "Sancionados", "0", "Las tarjetas llegan con los partidos."]],
          empty: "No hay lesiones ni sanciones registradas. Los estados de disponibilidad se habilitan con la simulación.",
          notes: ["Los tiempos de recuperación dependen del motor de simulación.", "En Fase 1 no hay partidos que generen sanciones."]
        }),
        makeShell({
          id: "desarrollo", label: "Desarrollo", icon: "chart", phase: 2,
          context: "Progresión individual y planes de desarrollo",
          desc: "Evolución de atributos, planes de crecimiento y seguimiento por jugador. La vista existe; los datos no.",
          detail: "La progresión de atributos requiere fichas de jugador y entrenamiento, disponibles desde la Fase 2.",
          tabDefs: [["progreso", "Progreso", "Cambios de atributos por período."], ["planes", "Planes", "Objetivos individuales de desarrollo."], ["historial", "Historial", "Evolución acumulada del plantel."]],
          cols: [{ label: "Jugador", width: "26%" }, { label: "Atributo", width: "18%" }, { label: "Actual", cls: "num", width: "10%" }, { label: "Potencial", cls: "num", width: "10%" }, { label: "Cambio", cls: "num", width: "10%" }, { label: "Plan", width: "26%" }],
          tiles: [["chart", "Atributos monitoreados", "0", "Sin fichas que analizar."], ["target", "Planes activos", "0", "El desarrollo individual llega en Fase 2."], ["activity", "Progreso registrado", "0%", "No hay evolución que calcular."]],
          empty: "La pantalla de desarrollo está preparada, pero no hay atributos ni progresión que mostrar en la Fase 1.",
          notes: ["Los planes individuales se apoyan en el plantel y el entrenamiento.", "No se muestran valores ni potenciales inventados."]
        }),
        makeShell({
          id: "comparador", label: "Comparador", icon: "sliders", phase: 2,
          context: "Comparación visual de futbolistas · sin datos en Fase 1",
          desc: "Selección de dos o más jugadores para comparar atributos, edad y contrato. Estructura disponible, sin fichas reales.",
          detail: "El comparador necesita al menos dos jugadores cargados en el modelo de datos de la Fase 2.",
          tabDefs: [["comparacion", "Comparación", "Vista lado a lado de dos fichas."], ["promedios", "Promedios", "Referencias medias del plantel."], ["informe", "Informe", "Resumen exportable de la comparación."]],
          cols: [{ label: "Jugador", width: "30%" }, { label: "Edad", cls: "num", width: "10%" }, { label: "Posición", width: "14%" }, { label: "Valoración", cls: "num", width: "12%" }, { label: "Tendencia", width: "16%" }, { label: "Fase", width: "18%" }],
          tiles: [["sliders", "Jugadores disponibles", "0", "No hay fichas para comparar."], ["chart", "Atributos comparables", "0", "La matriz se define en Fase 2."], ["file", "Informes generados", "0", "Sin datos que exportar."]],
          empty: "No hay jugadores para comparar. En Fase 1 el comparador sólo muestra su estructura y su estado vacío.",
          notes: ["No se admiten valores de mercado ni valoraciones inventadas.", "La exportación de informes se habilitará con datos reales."]
        })
      ]
    };
  }

  /* ============================================================
     TÁCTICAS · PIZARRA
     ============================================================ */
  var FORMATIONS = {
    "4-3-3": [
      ["POR", "Arquero", 50, 6], ["LI", "Lateral izq.", 12, 24], ["DFC", "Central", 36, 19], ["DFC", "Central", 64, 19], ["LD", "Lateral der.", 88, 24],
      ["MC", "Mediocampista", 28, 47], ["MC", "Mediocampista", 50, 41], ["MC", "Mediocampista", 72, 47],
      ["EI", "Extremo izq.", 14, 71], ["DC", "Delantero", 50, 80], ["ED", "Extremo der.", 86, 71]
    ],
    "4-4-2": [
      ["POR", "Arquero", 50, 6], ["LI", "Lateral izq.", 12, 24], ["DFC", "Central", 36, 19], ["DFC", "Central", 64, 19], ["LD", "Lateral der.", 88, 24],
      ["MI", "Interior izq.", 12, 51], ["MC", "Mediocampista", 38, 46], ["MC", "Mediocampista", 62, 46], ["MD", "Interior der.", 88, 51],
      ["DC", "Delantero", 39, 78], ["DC", "Delantero", 61, 78]
    ],
    "4-2-3-1": [
      ["POR", "Arquero", 50, 6], ["LI", "Lateral izq.", 12, 24], ["DFC", "Central", 36, 19], ["DFC", "Central", 64, 19], ["LD", "Lateral der.", 88, 24],
      ["MCD", "Contención", 37, 39], ["MCD", "Contención", 63, 39], ["MI", "Interior izq.", 14, 62], ["MP", "Enganche", 50, 62], ["MD", "Interior der.", 86, 62],
      ["DC", "Delantero", 50, 82]
    ],
    "3-5-2": [
      ["POR", "Arquero", 50, 6], ["DFC", "Central", 24, 19], ["DFC", "Central", 50, 17], ["DFC", "Central", 76, 19],
      ["MI", "Carrilero izq.", 8, 49], ["MC", "Mediocampista", 32, 46], ["MC", "Mediocampista", 50, 42], ["MC", "Mediocampista", 68, 46], ["MD", "Carrilero der.", 92, 49],
      ["DC", "Delantero", 39, 78], ["DC", "Delantero", 61, 78]
    ],
    "5-3-2": [
      ["POR", "Arquero", 50, 6], ["LI", "Carrilero izq.", 8, 33], ["DFC", "Central", 28, 19], ["DFC", "Central", 50, 17], ["DFC", "Central", 72, 19], ["LD", "Carrilero der.", 92, 33],
      ["MC", "Mediocampista", 30, 51], ["MC", "Mediocampista", 50, 46], ["MC", "Mediocampista", 70, 51],
      ["DC", "Delantero", 39, 78], ["DC", "Delantero", 61, 78]
    ],
    "4-1-4-1": [
      ["POR", "Arquero", 50, 6], ["LI", "Lateral izq.", 12, 24], ["DFC", "Central", 36, 19], ["DFC", "Central", 64, 19], ["LD", "Lateral der.", 88, 24],
      ["MCD", "Contención", 50, 38], ["MI", "Interior izq.", 12, 57], ["MC", "Mediocampista", 38, 54], ["MC", "Mediocampista", 62, 54], ["MD", "Interior der.", 88, 57],
      ["DC", "Delantero", 50, 82]
    ],
    "3-4-3": [
      ["POR", "Arquero", 50, 6], ["DFC", "Central", 24, 19], ["DFC", "Central", 50, 17], ["DFC", "Central", 76, 19],
      ["MI", "Carrilero izq.", 10, 47], ["MC", "Mediocampista", 38, 44], ["MC", "Mediocampista", 62, 44], ["MD", "Carrilero der.", 90, 47],
      ["EI", "Extremo izq.", 18, 73], ["DC", "Delantero", 50, 82], ["ED", "Extremo der.", 82, 73]
    ]
  };
  var MENTALITIES = ["Muy defensivo", "Defensivo", "Equilibrado", "Ofensivo", "Muy ofensivo"];
  var TACTIC_INSTR = [
    { id: "presionAlta", label: "Presión alta", desc: "Presionar la salida rival en campo contrario.", group: "Sin balón" },
    { id: "lineaAdelantada", label: "Línea adelantada", desc: "Mantener la defensa cerca del mediocampo.", group: "Sin balón" },
    { id: "contraPresion", label: "Contra presión", desc: "Recuperar de inmediato tras la pérdida.", group: "Transición" },
    { id: "paseCorto", label: "Pase corto", desc: "Priorizar la construcción con pases cercanos.", group: "Con balón" },
    { id: "amplitud", label: "Amplitud", desc: "Abrir extremos para ocupar todo el ancho.", group: "Con balón" },
    { id: "juegoDirecto", label: "Juego directo", desc: "Buscar el envío largo con frecuencia.", group: "Con balón" }
  ];

  function formationKey() {
    var f = LPFM.state.ui.formation || "4-3-3";
    return FORMATIONS[f] ? f : "4-3-3";
  }
  function mentality() {
    var m = LPFM.state.ui.mentality || "Equilibrado";
    return MENTALITIES.indexOf(m) !== -1 ? m : "Equilibrado";
  }
  function tacticInstr() {
    if (!LPFM.state.ui.tacticInstr) {
      LPFM.state.ui.tacticInstr = { presionAlta: true, lineaAdelantada: false, contraPresion: false, paseCorto: true, amplitud: false, juegoDirecto: false };
    }
    return LPFM.state.ui.tacticInstr;
  }
  function tacticName() {
    return LPFM.state.ui.tacticName || "Base " + formationKey();
  }
  function activeInstrCount() {
    var i = tacticInstr(), n = 0;
    TACTIC_INSTR.forEach(function (x) { if (i[x.id]) n++; });
    return n;
  }

  LPFM.actions["tactic-formation"] = function (arg) {
    if (!FORMATIONS[arg]) return;
    LPFM.state.ui.formation = arg;
    if (!LPFM.state.ui.tacticName || /^Base /.test(LPFM.state.ui.tacticName)) LPFM.state.ui.tacticName = "Base " + arg;
    persist(); reRender();
  };
  LPFM.actions["tactic-mentality"] = function (arg) {
    if (MENTALITIES.indexOf(arg) === -1) return;
    LPFM.state.ui.mentality = arg;
    persist(); reRender();
  };
  LPFM.actions["tactic-instr"] = function (arg) {
    if (!TACTIC_INSTR.some(function (x) { return x.id === arg; })) return;
    var i = tacticInstr();
    i[arg] = !i[arg];
    persist(); reRender();
  };
  LPFM.actions["tactic-slot"] = function (arg) {
    LPFM.modal.phase("Asignar jugador · " + arg, 2, "La asignación de futbolistas a la pizarra requiere el plantel y el modelo de datos de la Fase 2. En Fase 1 los once puestos se muestran vacíos.");
  };
  LPFM.actions["tactic-rename"] = function () {
    var body = '<div class="form-stack">' +
      field("Nombre de la táctica", '<input id="tac-name" class="input" maxlength="40" value="' + esc(tacticName()) + '" placeholder="Ej.: Presión alta 4-3-3">', "Se guarda junto con la formación y la mentalidad.") +
      "</div>";
    LPFM.modal.open({
      title: "Renombrar táctica", eyebrow: "Pizarra · Interfaz local", icon: "edit", size: "sm",
      body: body,
      foot: '<span class="spacer"></span><button class="btn" type="button" data-close-modal>Cancelar</button><button class="btn is-primary" type="button" id="tac-name-save">' + icon("save") + " Guardar</button>",
      onMount: function (api) {
        var b = api.el.querySelector("#tac-name-save");
        if (b) b.addEventListener("click", function () {
          var n = val("tac-name");
          if (!n) { LPFM.toast("Nombre vacío", "Escribí un nombre para la táctica.", "warn"); return; }
          LPFM.state.ui.tacticName = n;
          persist(); api.close(); reRender(); LPFM.toast("Táctica renombrada", n, "ok");
        });
      }
    });
  };
  LPFM.actions["tactic-save"] = function () {
    LPFM.store.save(true);
    LPFM.logActivity("Táctica guardada", tacticName() + " · " + formationKey() + " · " + mentality(), "pitch", "ok");
    LPFM.toast("Táctica guardada", tacticName() + " · " + formationKey() + " · " + mentality(), "ok");
    if (LPFM.syncStatusBar) LPFM.syncStatusBar();
    reRender();
  };
  LPFM.actions["tactic-reset"] = function () {
    LPFM.modal.confirm({
      title: "Restablecer pizarra", message: "Se volverá al 4-3-3, mentalidad equilibrada y las instrucciones por defecto. La alineación ya está vacía.", tone: "warn", confirmLabel: "Restablecer", icon: "refresh",
      onConfirm: function () {
        LPFM.state.ui.formation = "4-3-3";
        LPFM.state.ui.mentality = "Equilibrado";
        LPFM.state.ui.tacticName = "Base 4-3-3";
        LPFM.state.ui.tacticInstr = { presionAlta: true, lineaAdelantada: false, contraPresion: false, paseCorto: true, amplitud: false, juegoDirecto: false };
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Pizarra restablecida", "Formación e instrucciones volvieron al estado inicial.", "ok");
      }
    });
  };

  function pitchHtml() {
    var slots = FORMATIONS[formationKey()];
    return '<div class="pitch-wrap"><div class="pitch">' +
      '<div class="pitch-line pitch-border"></div><div class="pitch-line pitch-half"></div>' +
      '<div class="pitch-line pitch-circle"></div><div class="pitch-spot"></div>' +
      '<div class="pitch-line pitch-box-top"></div><div class="pitch-line pitch-box-bot"></div>' +
      '<div class="pitch-line pitch-six-top"></div><div class="pitch-line pitch-six-bot"></div>' +
      '<div class="pitch-line pitch-goal-top"></div><div class="pitch-line pitch-goal-bot"></div>' +
      '<div class="pitch-line pitch-arc-top"></div><div class="pitch-line pitch-arc-bot"></div>' +
      slots.map(function (s, idx) {
        return '<button class="player-token is-empty' + (s[0] === "POR" ? " is-gk" : "") + '" type="button" data-act="tactic-slot" data-arg="' + esc(s[1] + " (" + s[0] + ")") + '" style="--x:' + s[2] + '%;--y:' + s[3] + '%" title="Puesto vacío · asignar jugador en Fase 2" aria-label="' + esc(s[1] + " vacío") + '">' +
          '<span class="player-dot">' + esc(s[0]) + '</span><span class="player-label">' + esc(s[0]) + "</span></button>";
      }).join("") +
      "</div></div>";
  }

  function tacticInstructions(_full) {
    var instr = tacticInstr();
    var groups = {};
    TACTIC_INSTR.forEach(function (x) {
      if (!groups[x.group]) groups[x.group] = [];
      groups[x.group].push(x);
    });
    var html = Object.keys(groups).map(function (g) {
      return '<div class="instruction-group-title">' + icon("sliders") + esc(g) + "</div>" +
        groups[g].map(function (x) {
          return '<div class="instruction-row"><span class="ins-body"><span class="ins-title">' + esc(x.label) + '</span><span class="ins-desc">' + esc(x.desc) + "</span></span>" +
            '<button class="switch' + (instr[x.id] ? " is-on" : "") + '" type="button" role="switch" aria-checked="' + (instr[x.id] ? "true" : "false") + '" data-act="tactic-instr" data-arg="' + x.id + '" aria-label="' + esc(x.label) + '"></button></div>';
        }).join("");
    }).join("");
    return html;
  }

  function tacticSummary() {
    var n = activeInstrCount();
    return '<dl class="def-list">' +
      "<dt>Táctica</dt><dd>" + esc(tacticName()) + "</dd>" +
      "<dt>Formación</dt><dd>" + esc(formationKey()) + "</dd>" +
      "<dt>Mentalidad</dt><dd>" + esc(mentality()) + "</dd>" +
      "<dt>Puestos</dt><dd>11</dd>" +
      "<dt>Asignados</dt><dd><span class=\"tag warn\">0 de 11</span></dd>" +
      "<dt>Instrucciones</dt><dd>" + n + " de " + TACTIC_INSTR.length + "</dd>" +
      "<dt>Jugadores</dt><dd><span class=\"tag neutral\">No disponibles</span></dd>" +
      "</dl>";
  }

  function viewTactic(ctx) {
    var formation = formationKey();
    var ment = mentality();
    var slots = FORMATIONS[formation];

    if (ctx.tab === "instrucciones") {
      return '<div class="module-shell"><div class="module-hero"><span class="mh-icon">' + icon("sliders") + '</span><div class="mh-body"><div class="mh-title">Instrucciones de equipo ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">Ajustes de estilo guardados en el navegador. La interfaz es funcional; el efecto sobre el juego llegará con el motor de simulación.</div></div><div class="mh-actions">' + btn("Volver a la pizarra", "go", "tacticas/pizarra", { icon: "pitch", cls: "is-sm" }) + "</div></div>" +
        '<div class="split-60">' +
        ui.panel({ title: "Instrucciones disponibles", icon: "sliders", sub: activeInstrCount() + " activas", body: tacticInstructions(true) }) +
        '<div class="stack">' + ui.panel({ title: "Resumen táctico", icon: "clipboard", body: tacticSummary() }) +
        ui.callout("Las instrucciones no modifican ningún partido en la Fase 1. Se guardan como preferencia de interfaz.", "", "info") + "</div></div></div>";
    }

    var formationList = Object.keys(FORMATIONS).map(function (f) {
      return '<button class="formation-chip' + (f === formation ? " is-active" : "") + '" type="button" data-act="tactic-formation" data-arg="' + f + '"><span>' + f + '</span><span class="fc-check">' + icon("check") + "</span></button>";
    }).join("");

    var mentalityList = MENTALITIES.map(function (m, i) {
      return '<button class="mentality-btn' + (m === ment ? " is-active" : "") + '" type="button" data-level="' + (i + 1) + '" data-act="tactic-mentality" data-arg="' + esc(m) + '"><span>' + esc(m) + '</span><span class="m-bar"><i></i><i></i><i></i><i></i><i></i></span></button>';
    }).join("");

    return '<div class="tactic-layout">' +
      '<aside class="tactic-side">' +
      ui.panel({ title: "Táctica", icon: "edit", actions: iconBtn("edit", "tactic-rename", null, "Renombrar táctica"), body: '<div class="row-between"><b class="fs-11 truncate">' + esc(tacticName()) + '</b><span class="tag accent">Fase 1</span></div><div class="fs-10 muted mt-4">Los cambios se guardan al instante en este navegador.</div>', bodyCls: "is-tight" }) +
      ui.panel({ title: "Formación", icon: "pitch", sub: formation, body: '<div class="formation-chip-list">' + formationList + "</div>", bodyCls: "is-tight" }) +
      ui.panel({ title: "Mentalidad", icon: "activity", sub: ment, body: '<div class="mentality-list">' + mentalityList + "</div>", bodyCls: "is-tight" }) +
      "</aside>" +
      '<div class="pitch-stage">' +
      '<div class="pitch-caption"><span><b>' + esc(tacticName()) + "</b> · " + esc(formation) + " · " + esc(ment) + '</span><span class="tag warn">' + icon("lock") + " Alineación vacía</span></div>" +
      pitchHtml() +
      '<div class="pitch-caption"><div class="pitch-legend"><span><i class="legend-dot"></i>Puesto de campo</span><span><i class="legend-dot is-gk"></i>Arquero</span><span><i class="legend-dot is-empty"></i>Sin jugador asignado</span></div><span><b>0</b> / 11 asignados</span></div>' +
      "</div>" +
      '<aside class="tactic-side">' +
      ui.panel({ title: "Instrucciones", icon: "sliders", sub: activeInstrCount() + " activas", body: tacticInstructions() }) +
      ui.panel({ title: "Resumen", icon: "clipboard", body: tacticSummary() }) +
      ui.callout("Los once puestos se muestran <b>vacíos</b>. No hay futbolistas reales en esta fase.", "", "lock") +
      "</aside></div>";
  }

  function tacticToolbar() {
    return '<div class="toolbar-group"><span class="toolbar-label">Formación</span><span class="tag accent">' + formationKey() + '</span><span class="tag neutral">' + esc(mentality()) + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("users") + " 0 de 11 puestos asignados · sin jugadores reales</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Alinear automáticamente", "phase", phaseArg("Alineación automática", 2, "Requiere el plantel cargado y el modelo de datos de la Fase 2."), { icon: "sparkles", cls: "is-sm" }) +
      btn("Guardar táctica", "tactic-save", null, { icon: "save", cls: "is-sm is-primary" });
  }

  /* ============================================================
     TÁCTICAS · CATEGORÍA
     ============================================================ */
  function navTacticas() {
    return {
      id: "tacticas", label: "Tácticas", icon: "pitch",
      desc: "Pizarra, formaciones e instrucciones del equipo.",
      sections: [
        {
          id: "pizarra", label: "Pizarra táctica", icon: "pitch", phase: 1,
          context: "Formación, mentalidad e instrucciones · alineación vacía",
          tabs: [{ id: "campo", label: "Campo" }, { id: "instrucciones", label: "Instrucciones" }],
          toolbar: tacticToolbar,
          actions: [
            { label: "Restablecer", icon: "refresh", act: "tactic-reset", tone: "soft" },
            { label: "Guardar táctica", icon: "save", act: "tactic-save", tone: "primary" }
          ],
          render: viewTactic
        },
        makeShell({
          id: "formaciones", label: "Formaciones", icon: "layers", phase: 2,
          context: "Catálogo de esquemas disponibles · estructura sin datos",
          desc: "Biblioteca de formaciones con descripciones, fortalezas y compatibilidad. La pizarra ya permite previsualizar siete esquemas con puestos vacíos.",
          detail: "La compatibilidad entre formaciones y plantel necesita jugadores y se habilitará en la Fase 2.",
          tabDefs: [["catalogo", "Catálogo", "Listado de esquemas con estructura y estilo."], ["detalle", "Detalle", "Puntos fuertes y débiles de cada formación."], ["compatibilidad", "Compatibilidad", "Ajuste del esquema al plantel disponible."]],
          cols: [{ label: "Formación", width: "14%" }, { label: "Líneas", width: "12%" }, { label: "Estilo", width: "20%" }, { label: "Uso sugerido", width: "26%" }, { label: "Compatibilidad", width: "16%" }, { label: "Estado", width: "12%" }],
          tiles: [["pitch", "Esquemas en pizarra", "7", "Disponibles como vista previa vacía."], ["layers", "Formaciones documentadas", "0", "El catálogo detallado llega en Fase 2."], ["target", "Compatibilidad calculada", "—", "Sin plantel no se puede evaluar."]],
          empty: "La pizarra ya permite probar siete formaciones. El catálogo extendido, la compatibilidad y las recomendaciones se habilitan en Fase 2.",
          notes: ["La pizarra de Fase 1 funciona sin jugadores.", "No se muestran formaciones de equipos reales."]
        }),
        makeShell({
          id: "instrucciones", label: "Instrucciones", icon: "sliders", phase: 2,
          context: "Instrucciones avanzadas por línea y contexto",
          desc: "Configuración detallada de instrucciones individuales y colectivas. La pizarra ya guarda seis instrucciones básicas.",
          detail: "Las instrucciones avanzadas por línea requieren roles y futbolistas del modelo de Fase 2.",
          tabDefs: [["equipo", "Equipo", "Instrucciones colectivas y de bloque."], ["lineas", "Líneas", "Ajustes específicos por defensa, medio y ataque."], ["balonparado", "Balón parado", "Configuración de jugadas ensayadas."]],
          cols: [{ label: "Instrucción", width: "30%" }, { label: "Nivel", width: "12%" }, { label: "Contexto", width: "22%" }, { label: "Efecto esperado", width: "26%" }, { label: "Estado", width: "10%" }],
          tiles: [["sliders", "Instrucciones básicas", "6", "Disponibles en la pizarra."], ["layers", "Niveles por línea", "0", "La configuración avanzada llega en Fase 2."], ["target", "Efectos simulados", "0", "El motor no existe en Fase 1."]],
          empty: "La pizarra ya ofrece seis instrucciones básicas. Las instrucciones avanzadas por línea y su efecto se implementan en Fase 2.",
          notes: ["Las instrucciones guardadas son preferencias de interfaz.", "No modifican partidos ni entrenamientos en esta fase."]
        }),
        makeShell({
          id: "roles", label: "Roles y tareas", icon: "clipboard", phase: 2,
          context: "Funciones por puesto y tareas dentro del esquema",
          desc: "Definición de roles, tareas asociadas y compatibilidad con cada puesto. La estructura está lista para recibir el modelo táctico.",
          detail: "Los roles se asignan a jugadores concretos; eso requiere el plantel de la Fase 2.",
          tabDefs: [["funciones", "Funciones", "Rol esperado para cada puesto del esquema."], ["compatibilidad", "Compatibilidad", "Ajuste entre jugador y rol."], ["matriz", "Matriz", "Cruce de roles y tareas por línea."]],
          cols: [{ label: "Rol", width: "22%" }, { label: "Posición", width: "14%" }, { label: "Tareas", width: "34%" }, { label: "Compatibilidad", width: "16%" }, { label: "Fase", width: "14%" }],
          tiles: [["clipboard", "Roles definidos", "0", "La biblioteca se carga en Fase 2."], ["users", "Jugadores compatibles", "0", "Sin fichas disponibles."], ["sliders", "Tareas por rol", "0", "La matriz aún no tiene datos."]],
          empty: "No hay roles cargados. La tabla muestra la estructura prevista, sin nombres de futbolistas ni valoraciones inventadas.",
          notes: ["La pizarra muestra puestos, no roles asignados.", "La compatibilidad se calcula con atributos reales en Fase 2."]
        }),
        makeShell({
          id: "balonparado", label: "Balón parado", icon: "target", phase: 2,
          context: "Córneres, tiros libres y penales · jugadas por diseñar",
          desc: "Diseño de jugadas ensayadas y asignación de ejecutantes. Sin jugadores no hay ejecutantes ni rutinas que probar.",
          detail: "Las jugadas de balón parado necesitan futbolistas y el motor de partido; se habilitan a partir de la Fase 2, con efecto en Fase 3.",
          tabDefs: [["corneres", "Córneres", "Jugadas desde las cuatro esquinas."], ["libres", "Tiros libres", "Rutinas directas e indirectas."], ["penales", "Penales", "Orden de ejecutantes y variantes."]],
          cols: [{ label: "Jugada", width: "26%" }, { label: "Zona", width: "16%" }, { label: "Ejecutante", width: "18%" }, { label: "Variante", width: "22%" }, { label: "Estado", width: "18%" }],
          tiles: [["target", "Jugadas guardadas", "0", "El diseñador llega en Fase 2."], ["users", "Ejecutantes", "0", "No hay jugadores asignados."], ["pitch", "Rutinas probadas", "0", "El motor de partido es Fase 3."]],
          empty: "No hay jugadas de balón parado. El diseñador y la asignación de ejecutantes se habilitan en la Fase 2.",
          notes: ["No se muestran rutinas de equipos reales.", "La efectividad sólo puede medirse con simulación."]
        }),
        makeShell({
          id: "once", label: "Once ideal", icon: "star", phase: 2,
          context: "Alineación titular sugerida · sin futbolistas en Fase 1",
          desc: "Selección del once inicial según rol, estado y compatibilidad. La pizarra muestra los puestos, pero no hay jugadores que elegir.",
          detail: "El once ideal requiere el plantel cargado y el cálculo de compatibilidad de la Fase 2.",
          tabDefs: [["once", "Once ideal", "Alineación sugerida para el próximo partido."], ["suplentes", "Suplentes", "Banco y alternativas por puesto."], ["rotacion", "Rotación", "Descanso y carga de minutos."]],
          cols: [{ label: "Puesto", width: "12%" }, { label: "Jugador", width: "26%" }, { label: "Rol", width: "20%" }, { label: "Estado", width: "14%" }, { label: "Valoración", cls: "num", width: "12%" }, { label: "Fase", width: "16%" }],
          tiles: [["star", "Titulares elegidos", "0 de 11", "No hay jugadores disponibles."], ["users", "Alternativas", "0", "El banco se define en Fase 2."], ["activity", "Minutos planificados", "0", "La rotación necesita partidos."]],
          empty: "El once ideal está vacío. En Fase 1 no hay futbolistas ni partidos; sólo existe la estructura de la alineación.",
          notes: ["La pizarra permite ver los once puestos sin nombres.", "No se inventan alineaciones ni valoraciones."]
        }),
        makeShell({
          id: "biblioteca", label: "Biblioteca táctica", icon: "book", phase: 2,
          context: "Tácticas guardadas y versiones anteriores",
          desc: "Historial de tácticas guardadas, comparación de versiones y plantillas reutilizables. La pizarra guarda un estado local simple.",
          detail: "La biblioteca con versiones y plantillas múltiples se incorpora en la Fase 2.",
          tabDefs: [["guardadas", "Guardadas", "Tácticas disponibles en este navegador."], ["plantillas", "Plantillas", "Esquemas base para empezar rápido."], ["historial", "Historial", "Cambios y versiones anteriores."]],
          cols: [{ label: "Táctica", width: "28%" }, { label: "Formación", width: "14%" }, { label: "Mentalidad", width: "18%" }, { label: "Instrucciones", cls: "num", width: "12%" }, { label: "Actualizada", width: "14%" }, { label: "Estado", width: "14%" }],
          tiles: [["book", "Tácticas guardadas", "1", "La pizarra mantiene un estado local."], ["layers", "Plantillas base", "0", "El catálogo llega en Fase 2."], ["clock", "Versiones anteriores", "0", "El historial aún no existe."]],
          empty: "La biblioteca completa se habilita en Fase 2. Mientras tanto, la pizarra conserva una única táctica local editable.",
          notes: ["La táctica actual se puede renombrar y restablecer.", "No se cargan tácticas de equipos reales."]
        })
      ]
    };
  }

  /* ============================================================
     RECLUTAMIENTO
     ============================================================ */
  var LIST_COLORS = ["#64b5e6", "#d7b26a", "#4fc08a", "#e08aa2", "#6aa9d6"];

  function openListModal(list) {
    var isEdit = !!list;
    var l = list || { name: "", desc: "", color: LIST_COLORS[0] };
    var colors = LIST_COLORS.map(function (c) {
      return '<button type="button" class="theme-swatch' + (l.color === c ? " is-active" : "") + '" data-list-color="' + c + '" style="padding:5px" title="Color ' + c + '"><span class="ts-colors"><i style="background:' + c + ';height:11px"></i></span></button>';
    }).join("");
    var body = '<div class="form-stack">' +
      field("Nombre de la lista", '<input id="list-name" class="input" maxlength="50" value="' + esc(l.name) + '" placeholder="Ej.: Laterales zurdos">') +
      field("Descripción", '<textarea id="list-desc" class="textarea" maxlength="220" placeholder="Para qué sirve esta lista">' + esc(l.desc) + "</textarea>") +
      '<div class="field"><label>Color de la lista</label><div class="theme-grid" style="grid-template-columns:repeat(5,1fr)">' + colors + "</div></div>" +
      ui.callout("La lista organiza criterios de búsqueda. <b>No se pueden agregar jugadores</b> hasta la Fase 2.", "", "info") +
      "</div>";
    var foot = (isEdit ? '<button class="btn is-danger" type="button" id="list-del">' + icon("trash") + " Eliminar</button>" : "") +
      '<span class="spacer"></span><button class="btn" type="button" data-close-modal>Cancelar</button>' +
      '<button class="btn is-primary" type="button" id="list-save">' + icon("save") + " Guardar lista</button>";
    LPFM.modal.open({
      title: isEdit ? "Editar lista" : "Nueva lista de seguimiento",
      eyebrow: "Reclutamiento · Organización local",
      icon: "clipboard",
      size: "md",
      body: body,
      foot: foot,
      onMount: function (api) {
        var selectedColor = l.color || LIST_COLORS[0];
        api.el.querySelectorAll("[data-list-color]").forEach(function (b) {
          b.addEventListener("click", function () {
            selectedColor = b.getAttribute("data-list-color");
            api.el.querySelectorAll("[data-list-color]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
          });
        });
        var save = api.el.querySelector("#list-save");
        if (save) save.addEventListener("click", function () {
          var name = val("list-name");
          if (!name) { LPFM.toast("Falta el nombre", "Escribí un nombre para la lista.", "warn"); return; }
          if (isEdit) {
            l.name = name; l.desc = val("list-desc"); l.color = selectedColor; l.updated = u.todayISO();
          } else {
            LPFM.state.ui.lists.unshift({ id: u.uid("list"), name: name, desc: val("list-desc"), color: selectedColor, count: 0, updated: u.todayISO() });
          }
          LPFM.store.markDirty(true);
          LPFM.logActivity(isEdit ? "Lista actualizada" : "Lista creada", name, "clipboard", "info");
          api.close(); reRender(); LPFM.toast(isEdit ? "Lista actualizada" : "Lista creada", name, "ok");
        });
        var del = api.el.querySelector("#list-del");
        if (del) del.addEventListener("click", function () {
          api.close();
          LPFM.actions["list-delete"](l.id);
        });
      }
    });
  }

  LPFM.actions["list-new"] = function () { openListModal(null); };
  LPFM.actions["list-edit"] = function (arg) {
    var l = LPFM.state.ui.lists.filter(function (x) { return x.id === arg; })[0];
    if (l) openListModal(l);
  };
  LPFM.actions["list-delete"] = function (arg) {
    var l = LPFM.state.ui.lists.filter(function (x) { return x.id === arg; })[0];
    if (!l) return;
    LPFM.modal.confirm({
      title: "Eliminar lista", message: "Se quitará «" + l.name + "» de las listas de seguimiento.", tone: "bad", confirmLabel: "Eliminar", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.lists = LPFM.state.ui.lists.filter(function (x) { return x.id !== arg; });
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Lista eliminada", l.name, "ok");
      }
    });
  };
  LPFM.actions["list-open"] = function (arg) {
    var l = LPFM.state.ui.lists.filter(function (x) { return x.id === arg; })[0];
    LPFM.modal.phase("Agregar objetivos a «" + (l ? l.name : "lista") + "»", 2, "Las listas ya se pueden crear y organizar. Agregar futbolistas requiere el modelo de datos y el buscador de la Fase 2.");
  };
  LPFM.actions["list-clear"] = function () {
    if (!LPFM.state.ui.lists.length) { LPFM.toast("No hay listas", "Creá una lista para organizar criterios de búsqueda.", "info"); return; }
    LPFM.modal.confirm({
      title: "Quitar todas las listas", message: "Se eliminarán " + LPFM.state.ui.lists.length + " listas locales. No hay jugadores asociados.", tone: "warn", confirmLabel: "Quitar listas", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.lists = [];
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Listas eliminadas", "No quedan listas de seguimiento.", "ok");
      }
    });
  };

  function viewLists(ctx) {
    var lists = LPFM.state.ui.lists;
    if (ctx.tab === "resumen") {
      return '<div class="module-shell"><div class="metric-strip">' +
        '<div class="metric-box"><span class="mb-label">Listas</span><span class="mb-value">' + lists.length + '</span><span class="mb-sub">guardadas localmente</span></div>' +
        '<div class="metric-box"><span class="mb-label">Objetivos</span><span class="mb-value">0</span><span class="mb-sub">disponibles en Fase 2</span></div>' +
        '<div class="metric-box"><span class="mb-label">Búsquedas guardadas</span><span class="mb-value">' + LPFM.state.ui.savedSearches.length + '</span><span class="mb-sub">desde el buscador global</span></div>' +
        "</div>" +
        '<div class="split-half">' + ui.panel({ title: "Cómo funcionan", icon: "info", body: '<div class="insight-list">' +
          '<div class="insight-row">' + icon("checkCircle") + "<span>Podés crear, editar y eliminar listas con nombre, descripción y color.</span></div>" +
          '<div class="insight-row">' + icon("checkCircle") + "<span>Las listas se guardan en el navegador y sobreviven a la recarga.</span></div>" +
          '<div class="insight-row">' + icon("lock") + "<span>Agregar futbolistas, ver informes o enviar ojeadores no está disponible en Fase 1.</span></div>" +
          "</div>" }) +
          ui.callout("Las listas son <b>contenedores vacíos</b>. No hay jugadores, valores de mercado ni informes asociados.", "", "lock") + "</div></div>";
    }
    var cards = lists.length ? '<div class="grid-2">' + lists.map(function (l) {
      return '<div class="list-card"><span class="lc-color" style="background:' + safeColor(l.color) + '"></span>' +
        '<span class="lc-body"><span class="lc-title">' + esc(l.name) + '<span class="tag neutral">' + (l.count || 0) + ' elementos</span></span>' +
        '<span class="lc-desc">' + esc(l.desc || "Sin descripción.") + "</span>" +
        '<span class="lc-meta">' + icon("clock") + " Actualizada " + esc(u.fmtRelative(l.updated)) + '<span>·</span><span class="tag neutral">Creada en Fase 1</span></span></span>' +
        '<span class="lc-actions">' + iconBtn("plus", "list-open", l.id, "Agregar objetivos (Fase 2)") + iconBtn("edit", "list-edit", l.id, "Editar lista") + iconBtn("trash", "list-delete", l.id, "Eliminar lista") + "</span></div>";
    }).join("") + "</div>" : ui.empty({ icon: "clipboard", title: "Sin listas de seguimiento", desc: "Creá una lista para organizar criterios de búsqueda. Los jugadores se podrán agregar en la Fase 2.", cls: "is-tall", actions: btn("Nueva lista", "list-new", null, { icon: "plus", tone: "primary" }) });
    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("clipboard") + '</span><div class="mh-body"><div class="mh-title">Listas de seguimiento ' + ui.phaseBadge(1, true) + ' <span class="tag neutral">Sin jugadores</span></div><div class="mh-desc">Organizá criterios de búsqueda en listas con nombre y color. La incorporación de futbolistas y los informes llegan en la Fase 2.</div></div>' +
      '<div class="mh-actions">' + btn("Nueva lista", "list-new", null, { icon: "plus", cls: "is-sm is-primary" }) + btn("Limpiar", "list-clear", null, { icon: "trash", cls: "is-sm" }) + "</div></div>" +
      '<div class="section-heading"><span class="sh-text">' + lists.length + ' listas locales</span><span class="sh-line"></span><span class="tag accent">Se guardan en el navegador</span></div>' +
      cards + "</div>";
  }

  function listsToolbar(ctx) {
    return '<div class="toolbar-group"><span class="toolbar-label">Vista</span><span class="tag accent">' + esc(ctx.tab === "resumen" ? "Resumen" : "Listas") + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("clipboard") + " " + LPFM.state.ui.lists.length + " listas · <b>0 jugadores</b> · Fase 1</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Nueva lista", "list-new", null, { icon: "plus", cls: "is-sm" }) +
      btn("Limpiar listas", "list-clear", null, { icon: "trash", cls: "is-sm" });
  }

  function navReclutamiento() {
    return {
      id: "reclutamiento", label: "Reclutamiento", icon: "binoculars",
      desc: "Búsqueda, seguimiento y planificación de incorporaciones.",
      sections: [
        makeShell({
          id: "centro", label: "Centro de reclutamiento", icon: "binoculars", phase: 2,
          context: "Panel general del área · sin futbolistas en Fase 1",
          desc: "Resumen de necesidades, listas activas e informes pendientes. La estructura está lista para conectar el modelo de datos.",
          detail: "El centro reúne listas, ojeadores e informes; todos dependen del modelo de jugadores de la Fase 2.",
          tabDefs: [["resumen", "Resumen", "Indicadores del área de reclutamiento."], ["necesidades", "Necesidades", "Puestos prioritarios según el plantel."], ["seguimiento", "Seguimiento", "Listas e informes en curso."]],
          cols: [{ label: "Área", width: "24%" }, { label: "Estado", width: "18%" }, { label: "Elementos", cls: "num", width: "12%" }, { label: "Responsable", width: "20%" }, { label: "Fase", width: "12%" }, { label: "Nota", width: "14%" }],
          tiles: [["binoculars", "Objetivos seguidos", "0", "No hay jugadores cargados."], ["clipboard", "Listas activas", "2", "Las listas locales ya funcionan."], ["file", "Informes disponibles", "0", "Los informes llegan en Fase 2."]],
          empty: "No hay objetivos ni informes. Podés crear listas locales desde la sección Listas de seguimiento.",
          notes: ["El centro se alimenta de listas, ojeadores e informes.", "No se muestran futbolistas ni valores de mercado."]
        }),
        makeShell({
          id: "busqueda", label: "Búsqueda", icon: "search", phase: 2,
          context: "Buscador avanzado de futbolistas · previsto para Fase 2",
          desc: "Filtros por posición, edad, contrato y atributos. La interfaz existe; el índice de jugadores todavía no.",
          detail: "El buscador necesita el modelo de jugadores y el motor de consultas de la Fase 2.",
          tabDefs: [["filtros", "Filtros", "Criterios combinables de búsqueda."], ["resultados", "Resultados", "Listado de coincidencias."], ["guardadas", "Guardadas", "Búsquedas reutilizables."]],
          cols: [{ label: "Jugador", width: "28%" }, { label: "Posición", width: "14%" }, { label: "Edad", cls: "num", width: "8%" }, { label: "Club", width: "20%" }, { label: "Contrato", width: "14%" }, { label: "Lista", width: "16%" }],
          tiles: [["search", "Criterios disponibles", "12", "Filtros visuales preparados."], ["users", "Coincidencias", "0", "El índice de jugadores no existe."], ["bookmark", "Búsquedas guardadas", "0", "Se guardan desde el buscador global."]],
          empty: "La búsqueda avanzada no tiene datos para consultar. Los criterios visuales se conectarán al modelo de jugadores en Fase 2.",
          notes: ["No se inventan futbolistas ni resultados.", "Las búsquedas de la interfaz global sí funcionan sobre las pantallas."]
        }),
        {
          id: "listas", label: "Listas de seguimiento", icon: "clipboard", phase: 1,
          context: "Listas locales de criterios · sin jugadores asociados",
          tabs: [{ id: "listas", label: "Listas" }, { id: "resumen", label: "Resumen" }],
          actions: [
            { label: "Nueva lista", icon: "plus", act: "list-new", tone: "primary" },
            { label: "Limpiar listas", icon: "trash", act: "list-clear" }
          ],
          toolbar: listsToolbar,
          render: viewLists
        },
        makeShell({
          id: "informes", label: "Informes", icon: "file", phase: 2,
          context: "Informes de ojeadores y análisis de objetivos",
          desc: "Documentos de seguimiento con valoraciones y recomendaciones. Sin jugadores no hay informes que redactar.",
          detail: "Los informes requieren futbolistas, ojeadores asignados y el modelo de datos de la Fase 2.",
          tabDefs: [["recientes", "Recientes", "Últimos informes cargados."], ["pendientes", "Pendientes", "Informes solicitados y no entregados."], ["plantillas", "Plantillas", "Estructura de un informe tipo."]],
          cols: [{ label: "Informe", width: "30%" }, { label: "Objetivo", width: "18%" }, { label: "Ojeador", width: "18%" }, { label: "Fecha", width: "12%" }, { label: "Recomendación", width: "14%" }, { label: "Estado", width: "8%" }],
          tiles: [["file", "Informes cargados", "0", "Sin documentos en esta fase."], ["edit", "Borradores", "0", "La redacción llega en Fase 2."], ["star", "Recomendaciones", "0", "Sin valoraciones inventadas."]],
          empty: "No hay informes. En Fase 1 no se pueden redactar ni consultar informes de futbolistas.",
          notes: ["No se muestran valoraciones ni comparaciones ficticias.", "Los informes se vincularán a listas y ojeadores."]
        }),
        makeShell({
          id: "ojeadores", label: "Ojeadores", icon: "users", phase: 2,
          context: "Equipo de captación y asignaciones de seguimiento",
          desc: "Gestión de ojeadores, cobertura geográfica y tareas asignadas. La estructura está disponible sin personal real.",
          detail: "Los ojeadores y sus asignaciones se incorporan en la Fase 2.",
          tabDefs: [["equipo", "Equipo", "Ojeadores disponibles y su especialidad."], ["asignaciones", "Asignaciones", "Tareas activas por región o competición."], ["historial", "Historial", "Informes entregados por ojeador."]],
          cols: [{ label: "Ojeador", width: "26%" }, { label: "Especialidad", width: "20%" }, { label: "Región", width: "16%" }, { label: "Asignaciones", cls: "num", width: "12%" }, { label: "Informes", cls: "num", width: "10%" }, { label: "Estado", width: "16%" }],
          tiles: [["users", "Ojeadores contratados", "0", "El equipo se define en Fase 2."], ["pin", "Regiones cubiertas", "0", "Sin cobertura asignada."], ["file", "Informes entregados", "0", "No hay seguimiento activo."]],
          empty: "No hay ojeadores registrados. La gestión de personal de captación se habilita en la Fase 2.",
          notes: ["No se muestran personas ni equipos reales.", "Las asignaciones se conectarán con las listas."]
        }),
        makeShell({
          id: "presupuesto", label: "Presupuesto", icon: "coins", phase: 2,
          context: "Fondos disponibles y planificación de gastos",
          desc: "Presupuesto de incorporaciones, salarios y límites internos. Sin mercado ni contratos no hay cifras que mostrar.",
          detail: "El presupuesto de reclutamiento depende del modelo económico de la Fase 2.",
          tabDefs: [["resumen", "Resumen", "Fondos asignados y gastados."], ["objetivos", "Objetivos", "Costo estimado por incorporación."], ["movimientos", "Movimientos", "Historial de gastos del área."]],
          cols: [{ label: "Concepto", width: "30%" }, { label: "Asignado", cls: "num", width: "16%" }, { label: "Comprometido", cls: "num", width: "16%" }, { label: "Disponible", cls: "num", width: "16%" }, { label: "Estado", width: "22%" }],
          tiles: [["coins", "Presupuesto asignado", "—", "El modelo económico llega en Fase 2."], ["chart", "Comprometido", "—", "Sin operaciones registradas."], ["target", "Disponible", "—", "No hay cifras inventadas."]],
          empty: "No hay presupuesto cargado. La tabla muestra la estructura contable, sin importes ficticios.",
          notes: ["Los importes pertenecen al modelo económico de Fase 2.", "En Fase 1 no se realizan ofertas ni gastos."]
        }),
        makeShell({
          id: "ventana", label: "Ventana de pases", icon: "calendarPlus", phase: 4,
          context: "Mercado de incorporaciones y salidas · Fase 4",
          desc: "Seguimiento de la ventana de transferencias, ofertas y negociaciones. El mercado funcional no forma parte de la Fase 1.",
          detail: "La ventana de pases funcional, las ofertas y las negociaciones se implementan en la Fase 4.",
          tabDefs: [["actual", "Actual", "Operaciones abiertas en la ventana."], ["ofertas", "Ofertas", "Propuestas enviadas y recibidas."], ["historial", "Historial", "Operaciones cerradas."]],
          cols: [{ label: "Operación", width: "26%" }, { label: "Tipo", width: "14%" }, { label: "Importe", cls: "num", width: "14%" }, { label: "Estado", width: "16%" }, { label: "Vence", width: "14%" }, { label: "Fase", width: "16%" }],
          tiles: [["calendarPlus", "Ventana abierta", "No", "El calendario de mercado no existe."], ["refresh", "Ofertas activas", "0", "Sin mercado funcional."], ["file", "Operaciones cerradas", "0", "No hay negociaciones."]],
          empty: "La ventana de pases se habilita en la Fase 4. En Fase 1 no hay ofertas, negociaciones ni fichajes.",
          notes: ["No se simulan transferencias ni rumores.", "La identidad del club es un marcador de posición."]
        })
      ]
    };
  }

  /* ============================================================
     ENTRENAMIENTO · PLANIFICADOR SEMANAL
     ============================================================ */
  var TRAIN_BLOCKS = [
    { id: "manana", label: "Mañana", sub: "Sesión principal" },
    { id: "tarde", label: "Tarde", sub: "Complementaria" }
  ];
  var TRAIN_TYPES = [
    { id: "rest", label: "Descanso", icon: "minus", load: 0, cls: "rest", desc: "Día sin carga de entrenamiento." },
    { id: "fisico", label: "Físico", icon: "dumbbell", load: 3, cls: "fisico", desc: "Trabajo de fuerza y resistencia." },
    { id: "tactico", label: "Táctico", icon: "pitch", load: 2, cls: "tactico", desc: "Conceptos y movimientos colectivos." },
    { id: "tecnico", label: "Técnico", icon: "target", load: 2, cls: "tecnico", desc: "Control, pase y finalización." },
    { id: "recuperacion", label: "Recuperación", icon: "heart", load: 1, cls: "recuperacion", desc: "Movilidad y trabajo regenerativo." },
    { id: "velocidad", label: "Velocidad", icon: "activity", load: 3, cls: "velocidad", desc: "Sprints y aceleraciones." },
    { id: "balonparado", label: "Balón parado", icon: "flag", load: 1, cls: "balonparado", desc: "Córneres, tiros libres y saques." }
  ];
  var TRAIN_TEMPLATES = [
    { id: "pre", name: "Pretemporada", icon: "dumbbell", desc: "Cargas altas para construir base física con introducción táctica.", rows: [["fisico", "fisico"], ["fisico", "tactico"], ["recuperacion", "tecnico"], ["fisico", "fisico"], ["tactico", "balonparado"], ["velocidad", "tecnico"], ["rest", "rest"]] },
    { id: "comp", name: "Semana competitiva", icon: "trophy", desc: "Cargas moderadas con activación, trabajo táctico y descanso previo.", rows: [["rest", "tecnico"], ["fisico", "tactico"], ["recuperacion", "balonparado"], ["tactico", "tactico"], ["velocidad", "balonparado"], ["rest", "rest"], ["rest", "rest"]] },
    { id: "reco", name: "Semana de recuperación", icon: "heart", desc: "Volumen bajo para bajar la fatiga acumulada del grupo.", rows: [["recuperacion", "rest"], ["tecnico", "recuperacion"], ["recuperacion", "rest"], ["tactico", "recuperacion"], ["recuperacion", "rest"], ["rest", "rest"], ["rest", "rest"]] }
  ];

  function trainType(id) {
    return TRAIN_TYPES.filter(function (t) { return t.id === id; })[0] || TRAIN_TYPES[1];
  }
  function trainOffset() {
    var n = parseInt(LPFM.filters.trainingWeekOffset, 10);
    return isNaN(n) ? 0 : n;
  }
  function trainingWeekStart() {
    return u.addDays(weekStartOf(u.todayISO()), trainOffset() * 7);
  }
  function trainingPlan(weekStart) {
    if (!LPFM.state.ui.training || typeof LPFM.state.ui.training !== "object") LPFM.state.ui.training = {};
    if (!LPFM.state.ui.training[weekStart]) LPFM.state.ui.training[weekStart] = {};
    return LPFM.state.ui.training[weekStart];
  }
  function trainingLoads() {
    if (!LPFM.state.ui.trainingLoad) LPFM.state.ui.trainingLoad = { intensidad: 60, volumen: 55, recuperacion: 60 };
    return LPFM.state.ui.trainingLoad;
  }
  function planCount(plan) {
    var n = 0;
    Object.keys(plan).forEach(function (k) { if (plan[k] && plan[k] !== "rest") n++; });
    return n;
  }
  function planTotalLoad(plan) {
    var total = 0;
    Object.keys(plan).forEach(function (k) { if (plan[k] && plan[k] !== "rest") total += trainType(plan[k]).load; });
    return total;
  }
  function dayLoad(plan, dayIdx) {
    var n = 0;
    TRAIN_BLOCKS.forEach(function (b) {
      var t = plan[b.id + "-" + dayIdx];
      if (t && t !== "rest") n += trainType(t).load;
    });
    return n;
  }
  function planFromTemplate(tpl) {
    var plan = {};
    TRAIN_BLOCKS.forEach(function (b, bi) {
      tpl.rows.forEach(function (row, di) {
        if (row[bi] && row[bi] !== "rest") plan[b.id + "-" + di] = row[bi];
      });
    });
    return plan;
  }

  function loadMeter(value) {
    var html = '<div class="load-meter"><span class="lm-track">';
    for (var i = 1; i <= 6; i++) {
      var cls = i <= value ? "is-on" + (value >= 5 ? " max" : value >= 4 ? " hi" : "") : "";
      html += '<i class="' + cls + '"></i>';
    }
    return html + '</span><span class="lm-val">' + value + " / 6</span></div>";
  }

  function openSessionPicker(key) {
    var plan = trainingPlan(trainingWeekStart());
    var current = plan[key] || "none";
    var dIdx = parseInt(key.split("-")[1], 10) || 0;
    var block = TRAIN_BLOCKS.filter(function (b) { return key.indexOf(b.id) === 0; })[0] || TRAIN_BLOCKS[0];
    var dayIso = u.addDays(trainingWeekStart(), dIdx);
    var options = TRAIN_TYPES.map(function (t) {
      return '<button class="list-card" type="button" data-act="train-pick" data-arg="' + esc(key + "|" + t.id) + '" style="width:100%;text-align:left;align-items:center;cursor:pointer' + (current === t.id ? ";border-color:var(--accent);background:var(--accent-soft)" : "") + '">' +
        '<span class="lc-color" style="background:var(--line-strong)"></span>' +
        '<span class="lc-body"><span class="lc-title">' + icon(t.icon) + esc(t.label) + (current === t.id ? '<span class="tag accent">Actual</span>' : "") + '</span><span class="lc-desc">' + esc(t.desc) + "</span></span>" +
        '<span class="tag ' + (t.load >= 3 ? "bad" : t.load === 2 ? "warn" : "ok") + '">Carga ' + t.load + "</span></button>";
    }).join("");
    var body = '<div class="stack gap-6">' + options +
      '<button class="btn w-100" type="button" data-act="train-pick" data-arg="' + esc(key + "|none") + '">' + icon("close") + " Quitar planificación de este bloque</button></div>";
    LPFM.modal.open({
      title: block.label + " · " + u.fmtDate(dayIso, "weekday"),
      eyebrow: "Planificador semanal · Sin jugadores",
      icon: "dumbbell",
      size: "md",
      body: body
    });
  }

  LPFM.actions["train-cell"] = function (arg) { openSessionPicker(arg); };
  LPFM.actions["train-pick"] = function (arg) {
    var parts = String(arg || "").split("|");
    var key = parts[0], type = parts[1];
    var plan = trainingPlan(trainingWeekStart());
    if (type === "none") delete plan[key]; else plan[key] = type;
    LPFM.store.markDirty(true);
    LPFM.modal.closeAll();
    reRender();
  };
  LPFM.actions["train-apply"] = function (arg) {
    var tpl = TRAIN_TEMPLATES.filter(function (t) { return t.id === arg; })[0];
    if (!tpl) return;
    var ws = trainingWeekStart();
    var apply = function () {
      LPFM.state.ui.training[ws] = planFromTemplate(tpl);
      LPFM.store.markDirty(true);
      LPFM.logActivity("Plantilla de entrenamiento aplicada", tpl.name + " · semana del " + u.fmtDate(ws, "short"), "dumbbell", "info");
      LPFM.viewState.trainTab = "planificador";
      LPFM.tabState["entrenamiento/semana"] = "planificador";
      reRender();
      LPFM.toast("Plantilla aplicada", tpl.name + " se cargó en la semana visible.", "ok");
    };
    if (planCount(trainingPlan(ws)) > 0) {
      LPFM.modal.confirm({
        title: "Reemplazar planificación", message: "La semana ya tiene sesiones. ¿Reemplazarlas por la plantilla «" + tpl.name + "»?", tone: "warn", confirmLabel: "Aplicar plantilla", icon: "dumbbell",
        onConfirm: apply
      });
    } else apply();
  };
  LPFM.actions["train-clear"] = function () {
    var ws = trainingWeekStart();
    if (planCount(trainingPlan(ws)) === 0) { LPFM.toast("Semana vacía", "No hay sesiones planificadas en esta semana.", "info"); return; }
    LPFM.modal.confirm({
      title: "Limpiar semana", message: "Se quitarán todas las sesiones planificadas de la semana del " + u.fmtDate(ws, "short") + ".", tone: "warn", confirmLabel: "Limpiar semana", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.training[ws] = {};
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Semana limpia", "No quedan sesiones planificadas.", "ok");
      }
    });
  };
  LPFM.actions["train-week-prev"] = function () { LPFM.filters.trainingWeekOffset = trainOffset() - 1; reRender(); };
  LPFM.actions["train-week-next"] = function () { LPFM.filters.trainingWeekOffset = trainOffset() + 1; reRender(); };
  LPFM.actions["train-week-current"] = function () { LPFM.filters.trainingWeekOffset = 0; reRender(); };
  LPFM.actions["train-open-templates"] = function () {
    LPFM.tabState["entrenamiento/semana"] = "plantillas"; reRender();
  };

  function trainingPlannerTab() {
    var ws = trainingWeekStart();
    var plan = trainingPlan(ws);
    var today = u.todayISO();
    var cells = '<div class="train-corner">' + icon("layers") + " Bloque</div>";
    for (var d = 0; d < 7; d++) {
      var iso = u.addDays(ws, d);
      cells += '<div class="train-dow' + (iso === today ? " is-today" : "") + '"><span>' + u.DOW[d].toUpperCase() + "</span><small>" + u.parseISO(iso).getDate() + "</small></div>";
    }
    TRAIN_BLOCKS.forEach(function (b) {
      cells += '<div class="train-block-label">' + esc(b.label) + "<span>" + esc(b.sub) + "</span></div>";
      for (var i = 0; i < 7; i++) {
        var key = b.id + "-" + i;
        var typeId = plan[key];
        var t = typeId ? trainType(typeId) : null;
        cells += '<button class="session-cell ' + (t ? "type-" + t.cls : "is-rest") + '" type="button" data-act="train-cell" data-arg="' + key + '" title="' + esc(t ? t.label + " · " + t.desc : "Sin sesión · clic para planificar") + '">' +
          '<span class="sess-name"><i class="sess-dot"></i>' + (t ? esc(t.label) : "Sin sesión") + "</span>" +
          '<span class="sess-meta">' + (t ? "Carga " + t.load + " · " + (t.load >= 2 ? "intensa" : "suave") : "Clic para planificar") + "</span></button>";
      }
    });

    var dayMeters = "";
    for (var j = 0; j < 7; j++) {
      var diso = u.addDays(ws, j);
      dayMeters += '<div class="range-row" style="padding:4px 0;gap:3px"><div class="rr-head"><span>' + u.DOW[j].charAt(0).toUpperCase() + u.DOW[j].slice(1) + " " + u.parseISO(diso).getDate() + (diso === today ? ' <span class="tag accent">Hoy</span>' : "") + "</span></div>" + loadMeter(dayLoad(plan, j)) + "</div>";
    }
    var loads = trainingLoads();
    var range = function (key, label, hint) {
      return '<div class="range-row"><div class="rr-head"><span>' + label + ' <span class="dim">' + hint + '</span></span><b data-load-out="' + key + '">' + loads[key] + "%</b></div>" +
        '<input type="range" min="0" max="100" step="5" value="' + loads[key] + '" data-load-range="' + key + '" aria-label="' + esc(label) + '"></div>';
    };
    var sessions = planCount(plan), totalLoad = planTotalLoad(plan);

    return '<div class="training-layout">' +
      '<div class="training-main">' +
      '<div class="train-grid">' + cells + "</div>" +
      '<div class="pitch-caption"><span><b>' + sessions + "</b> sesiones planificadas · carga total <b>" + totalLoad + "</b> / 42</span>" +
      '<div class="pitch-legend"><span><i class="legend-dot" style="background:var(--bad)"></i>Físico</span><span><i class="legend-dot"></i>Táctico</span><span><i class="legend-dot" style="background:var(--ok)"></i>Recuperación</span><span><i class="legend-dot" style="background:var(--warn)"></i>Velocidad</span><span>Hacé clic en una celda para cambiarla</span></div></div>' +
      "</div>" +
      '<aside class="training-side">' +
      ui.panel({ title: "Carga semanal", icon: "chart", sub: sessions + " sesiones", body: dayMeters, bodyCls: "is-tight" }) +
      ui.panel({ title: "Ajustes de planificación", icon: "sliders", sub: "Sin efecto simulado", body: range("intensidad", "Intensidad", "· base") + range("volumen", "Volumen", "· base") + range("recuperacion", "Recuperación", "· base"), bodyCls: "is-tight" }) +
      ui.callout("Planificador de <b>interfaz</b>: guarda sesiones por semana, sin jugadores ni efecto sobre partidos.", "", "info") +
      "</aside></div>";
  }

  function trainingTemplatesTab() {
    var ws = trainingWeekStart();
    var cards = TRAIN_TEMPLATES.map(function (tpl) {
      var p = planFromTemplate(tpl);
      return '<div class="template-card"><div class="tc-head"><span class="ph-icon">' + icon(tpl.icon) + "</span><b>" + esc(tpl.name) + '</b><span class="tag neutral" style="margin-left:auto">' + planCount(p) + " sesiones</span></div>" +
        '<span class="tc-desc">' + esc(tpl.desc) + "</span>" +
        '<div class="tc-foot">' + ui.phaseBadge(1, false) + '<span class="fs-9 muted">Carga total ' + planTotalLoad(p) + " / 42</span></div>" +
        btn("Aplicar a la semana visible", "train-apply", tpl.id, { icon: "check", cls: "is-sm is-soft mt-4" }) + "</div>";
    }).join("");
    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("layers") + '</span><div class="mh-body"><div class="mh-title">Plantillas semanales ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">Cargá una distribución de sesiones en la semana visible (' + esc(u.fmtDate(ws, "short")) + " – " + esc(u.fmtDate(u.addDays(ws, 6), "short")) + "). Podés editar cada bloque después.</div></div>" +
      '<div class="mh-actions">' + btn("Volver al planificador", "go", "entrenamiento/semana", { icon: "calendar", cls: "is-sm" }) + "</div></div>" +
      '<div class="template-grid">' + cards + "</div>" +
      ui.callout("Las plantillas sólo organizan bloques de sesión. No asignan ejercicios a jugadores ni simulan cargas reales.", "", "info") +
      "</div>";
  }

  function trainingLoadsTab() {
    var ws = trainingWeekStart();
    var plan = trainingPlan(ws);
    var sessions = planCount(plan), total = planTotalLoad(plan);
    var daysWith = 0, peak = 0, peakDay = "—";
    for (var d = 0; d < 7; d++) {
      var l = dayLoad(plan, d);
      if (l > 0) daysWith++;
      if (l > peak) { peak = l; peakDay = u.DOW[d].charAt(0).toUpperCase() + u.DOW[d].slice(1) + " " + u.parseISO(u.addDays(ws, d)).getDate(); }
    }
    var byType = TRAIN_TYPES.filter(function (t) { return t.id !== "rest"; }).map(function (t) {
      var n = Object.keys(plan).filter(function (k) { return plan[k] === t.id; }).length;
      return { t: t, n: n };
    }).sort(function (a, b) { return b.n - a.n; });
    var maxN = Math.max.apply(null, byType.map(function (x) { return x.n; }).concat([1]));
    var bars = byType.map(function (x) {
      return ui.progress(x.t.label, Math.round(x.n / maxN * 100), x.t.load >= 3 ? "bad" : "accent", String(x.n));
    }).join("");
    var rows = "";
    for (var j = 0; j < 7; j++) {
      var iso = u.addDays(ws, j);
      var dd = dayLoad(plan, j);
      rows += "<tr><td>" + u.DOW_LONG[j].charAt(0).toUpperCase() + u.DOW_LONG[j].slice(1) + " " + u.parseISO(iso).getDate() + "</td><td class='num'>" + dayLoad(plan, j) + "</td><td style='width:42%'>" + ui.progress(null, Math.round(dd / 6 * 100), dd >= 5 ? "bad" : dd >= 4 ? "warn" : "accent", dd + " / 6") + "</td><td class='muted'>" + (dd === 0 ? "Sin carga" : dd <= 1 ? "Suave" : dd <= 3 ? "Moderada" : dd === 4 ? "Alta" : "Muy alta") + "</td></tr>";
    }
    return '<div class="module-shell">' +
      '<div class="metric-strip">' +
      '<div class="metric-box"><span class="mb-label">Sesiones</span><span class="mb-value">' + sessions + '</span><span class="mb-sub">en la semana visible</span></div>' +
      '<div class="metric-box"><span class="mb-label">Carga total</span><span class="mb-value">' + total + '</span><span class="mb-sub">sobre 42 puntos</span></div>' +
      '<div class="metric-box"><span class="mb-label">Días con trabajo</span><span class="mb-value">' + daysWith + '</span><span class="mb-sub">de 7 días</span></div>' +
      '<div class="metric-box"><span class="mb-label">Pico de carga</span><span class="mb-value">' + peak + '</span><span class="mb-sub">' + esc(peakDay) + "</span></div>" +
      "</div>" +
      '<div class="split-60">' + ui.panel({ title: "Carga por día", icon: "chart", sub: "Semana del " + u.fmtDate(ws, "short"), body: ui.table([{ label: "Día", width: "24%" }, { label: "Puntos", cls: "num", width: "12%" }, { label: "Intensidad", width: "42%" }, { label: "Nivel" }], rows), bodyCls: "is-flush" }) +
      '<div class="stack">' + ui.panel({ title: "Distribución por tipo", icon: "sliders", body: '<div class="bar-list">' + bars + "</div>" }) +
      ui.callout("La carga es una <b>estimación de interfaz</b> basada en el tipo de sesión (0 a 3 puntos por bloque). No hay jugadores ni fatiga simulada.", "", "info") + "</div></div></div>";
  }

  function viewTraining(ctx) {
    var tab = ctx.tab || "planificador";
    if (tab === "plantillas") return trainingTemplatesTab();
    if (tab === "cargas") return trainingLoadsTab();
    return trainingPlannerTab();
  }

  function trainingMount(root) {
    root.querySelectorAll("[data-load-range]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var key = inp.getAttribute("data-load-range");
        trainingLoads()[key] = parseInt(inp.value, 10) || 0;
        var out = root.querySelector('[data-load-out="' + key + '"]');
        if (out) out.textContent = inp.value + "%";
      });
      inp.addEventListener("change", function () { LPFM.store.save(true); });
    });
  }

  function trainingToolbar(ctx) {
    var ws = trainingWeekStart();
    var plan = trainingPlan(ws);
    var sessions = planCount(plan), total = planTotalLoad(plan);
    var off = trainOffset();
    return '<div class="toolbar-group">' +
      iconBtn("chevronLeft", "train-week-prev", null, "Semana anterior") +
      '<span class="toolbar-note"><b>' + (off === 0 ? "Semana actual" : off > 0 ? "Semana +" + off : "Semana " + off) + "</b> · " + esc(u.fmtDate(ws, "short")) + " – " + esc(u.fmtDate(u.addDays(ws, 6), "short")) + "</span>" +
      iconBtn("chevronRight", "train-week-next", null, "Semana siguiente") +
      (off !== 0 ? btn("Ir a la actual", "train-week-current", null, { icon: "pin", cls: "is-sm is-ghost" }) : "") +
      "</div>" +
      '<div class="toolbar-sep"></div>' +
      '<div class="toolbar-group toolbar-note">' + icon("dumbbell") + " " + sessions + " sesiones · carga <b>" + total + "</b> / 42 · sin jugadores</div>";
  }

  /* ============================================================
     ENTRENAMIENTO · CATEGORÍA
     ============================================================ */
  function navEntrenamiento() {
    return {
      id: "entrenamiento", label: "Entrenamiento", icon: "dumbbell",
      desc: "Planificación de sesiones, cargas y desarrollo.",
      sections: [
        {
          id: "semana", label: "Plan semanal", icon: "calendar", phase: 1,
          context: "Planificador de sesiones por bloque y día · sin futbolistas",
          tabs: [{ id: "planificador", label: "Planificador" }, { id: "plantillas", label: "Plantillas" }, { id: "cargas", label: "Cargas" }],
          actions: [
            { label: "Plantillas", icon: "layers", act: "train-open-templates", tone: "soft" },
            { label: "Limpiar semana", icon: "trash", act: "train-clear" }
          ],
          toolbar: trainingToolbar,
          render: viewTraining,
          mount: trainingMount,
          flush: false
        },
        makeShell({
          id: "sesiones", label: "Sesiones", icon: "clipboard", phase: 2,
          context: "Catálogo de ejercicios y sesiones tipo",
          desc: "Biblioteca de sesiones con objetivos, duración e intensidad. El plan semanal ya permite asignar tipos de sesión sin ejercicios concretos.",
          detail: "El catálogo de ejercicios y su relación con futbolistas se incorpora en la Fase 2.",
          tabDefs: [["catalogo", "Catálogo", "Ejercicios y sesiones disponibles."], ["favoritas", "Favoritas", "Sesiones marcadas para reutilizar."], ["diseno", "Diseño", "Constructor de sesiones por bloques."]],
          cols: [{ label: "Sesión", width: "28%" }, { label: "Objetivo", width: "24%" }, { label: "Duración", cls: "num", width: "12%" }, { label: "Intensidad", width: "14%" }, { label: "Categoría", width: "12%" }, { label: "Fase", width: "10%" }],
          tiles: [["clipboard", "Sesiones de catálogo", "0", "La biblioteca llega en Fase 2."], ["dumbbell", "Tipos disponibles en el plan", "7", "Ya utilizables como bloques."], ["star", "Sesiones favoritas", "0", "Sin ejercicios cargados."]],
          empty: "El catálogo de ejercicios está vacío. En Fase 1 sólo se planifican tipos de sesión por bloque y día.",
          notes: ["El plan semanal funciona sin ejercicios detallados.", "No se asignan tareas a jugadores reales."]
        }),
        makeShell({
          id: "cargas", label: "Cargas", icon: "activity", phase: 3,
          context: "Fatiga, carga acumulada y disponibilidad física",
          desc: "Seguimiento de carga individual y fatiga del grupo. La pestaña Cargas del plan semanal ya resume la planificación, sin jugadores.",
          detail: "La fatiga y la carga individual dependen del modelo de jugadores y de la simulación de la Fase 3.",
          tabDefs: [["equipo", "Equipo", "Carga media y distribución del grupo."], ["individual", "Individual", "Seguimiento por futbolista."], ["alertas", "Alertas", "Riesgo de sobrecarga."]],
          cols: [{ label: "Jugador", width: "28%" }, { label: "Carga semanal", cls: "num", width: "14%" }, { label: "Fatiga", width: "16%" }, { label: "Riesgo", width: "14%" }, { label: "Tendencia", width: "14%" }, { label: "Estado", width: "14%" }],
          tiles: [["activity", "Jugadores monitoreados", "0", "El seguimiento individual llega en Fase 3."], ["chart", "Carga media del grupo", "—", "Sin datos físicos."], ["alert", "Alertas de sobrecarga", "0", "No hay fatiga simulada."]],
          empty: "No hay cargas individuales. El resumen semanal del planificador sólo suma puntos por tipo de sesión planificada.",
          notes: ["La fatiga requiere simulación y jugadores.", "La pestaña Cargas del planificador sigue disponible."]
        }),
        makeShell({
          id: "individual", label: "Entrenamiento individual", icon: "user", phase: 2,
          context: "Planes personales y enfoque por futbolista",
          desc: "Asignación de trabajo específico por jugador y seguimiento de su cumplimiento. Sin fichas individuales no hay planes.",
          detail: "Los planes individuales necesitan jugadores y atributos del modelo de Fase 2.",
          tabDefs: [["planes", "Planes", "Trabajo específico asignado por jugador."], ["progreso", "Progreso", "Evolución de los objetivos individuales."], ["historial", "Historial", "Planes anteriores."]],
          cols: [{ label: "Jugador", width: "26%" }, { label: "Foco", width: "22%" }, { label: "Frecuencia", width: "14%" }, { label: "Intensidad", width: "12%" }, { label: "Progreso", width: "14%" }, { label: "Estado", width: "12%" }],
          tiles: [["user", "Planes individuales", "0", "No hay jugadores ni planes."], ["target", "Focos definidos", "0", "El catálogo llega en Fase 2."], ["chart", "Progreso medio", "—", "Sin seguimiento."]],
          empty: "No hay planes individuales. La asignación de trabajo por futbolista se habilita en la Fase 2.",
          notes: ["No se muestran objetivos ni progreso inventados.", "El plan semanal cubre sólo bloques colectivos."]
        }),
        makeShell({
          id: "desarrollo", label: "Desarrollo", icon: "chart", phase: 3,
          context: "Progresión de atributos ligada al entrenamiento",
          desc: "Evolución de atributos por efecto del trabajo planificado. La progresión real requiere simulación y jugadores.",
          detail: "El desarrollo de atributos por entrenamiento se calcula en la Fase 3 junto al modelo de progresión.",
          tabDefs: [["progreso", "Progreso", "Cambios de atributos por período."], ["objetivos", "Objetivos", "Metas de desarrollo por jugador."], ["historial", "Historial", "Registro acumulado de mejoras."]],
          cols: [{ label: "Jugador", width: "26%" }, { label: "Atributo", width: "18%" }, { label: "Inicial", cls: "num", width: "10%" }, { label: "Actual", cls: "num", width: "10%" }, { label: "Potencial", cls: "num", width: "10%" }, { label: "Plan", width: "26%" }],
          tiles: [["chart", "Atributos en seguimiento", "0", "Sin jugadores cargados."], ["target", "Objetivos activos", "0", "El desarrollo llega en Fase 3."], ["activity", "Mejoras registradas", "0", "No hay simulación."]],
          empty: "No hay progreso que mostrar. El desarrollo de atributos se habilita con la simulación de la Fase 3.",
          notes: ["No se muestran valores ni potenciales ficticios.", "La sección Plantel → Desarrollo cubre la ficha individual."]
        }),
        makeShell({
          id: "instalaciones", label: "Instalaciones", icon: "building", phase: 2,
          context: "Instalaciones de entrenamiento y su nivel",
          desc: "Nivel de las instalaciones deportivas y su impacto en el entrenamiento. La estructura está lista; el club todavía no tiene instalaciones modeladas.",
          detail: "El modelo de instalaciones y mejoras se incorpora en la Fase 2 y se comparte con Club → Instalaciones.",
          tabDefs: [["niveles", "Niveles", "Estado actual de cada instalación."], ["mejoras", "Mejoras", "Ampliaciones disponibles y su costo."], ["impacto", "Impacto", "Efecto previsto sobre el entrenamiento."]],
          cols: [{ label: "Instalación", width: "26%" }, { label: "Nivel", cls: "num", width: "10%" }, { label: "Estado", width: "16%" }, { label: "Mejora disponible", width: "22%" }, { label: "Costo", cls: "num", width: "12%" }, { label: "Fase", width: "14%" }],
          tiles: [["building", "Instalaciones modeladas", "0", "El modelo llega en Fase 2."], ["wrench", "Mejoras disponibles", "0", "Sin niveles definidos."], ["chart", "Impacto en entrenamiento", "—", "No hay efecto simulado."]],
          empty: "No hay instalaciones de entrenamiento cargadas. La gestión de niveles y mejoras se habilita en la Fase 2.",
          notes: ["No se muestran costos ni niveles inventados.", "El club de demostración no tiene instalaciones reales."]
        }),
        makeShell({
          id: "informes", label: "Informes", icon: "file", phase: 3,
          context: "Resúmenes de carga, asistencia y evolución",
          desc: "Informes periódicos del trabajo realizado, asistencia y evolución del grupo. Sin sesiones impartidas ni jugadores no hay datos.",
          detail: "Los informes de entrenamiento se generan a partir de la simulación diaria de la Fase 3.",
          tabDefs: [["semanal", "Semanal", "Resumen de la semana de trabajo."], ["mensual", "Mensual", "Evolución acumulada del mes."], ["alertas", "Alertas", "Avisos de carga y asistencia."]],
          cols: [{ label: "Informe", width: "28%" }, { label: "Período", width: "16%" }, { label: "Sesiones", cls: "num", width: "12%" }, { label: "Asistencia", cls: "num", width: "12%" }, { label: "Generado", width: "16%" }, { label: "Estado", width: "16%" }],
          tiles: [["file", "Informes generados", "0", "No hay sesiones impartidas."], ["calendar", "Períodos cerrados", "0", "El avance de calendario es Fase 3."], ["bell", "Alertas activas", "0", "Sin fatiga ni asistencia."]],
          empty: "No hay informes de entrenamiento. Se generarán cuando existan sesiones impartidas y jugadores en la Fase 3.",
          notes: ["La pestaña Cargas del plan semanal ya ofrece un resumen de planificación.", "No se muestran asistencias ni métricas inventadas."]
        })
      ]
    };
  }

  /* ============================================================
     CLUB · IDENTIDAD Y NOTAS (FUNCIONALES EN FASE 1)
     ============================================================ */
  var CLUB_PRESETS = [
    { name: "Renewed", primary: "#64b5e6", secondary: "#d7b26a" },
    { name: "Bosque", primary: "#4fc08a", secondary: "#d7b26a" },
    { name: "Cobre", primary: "#d98a5f", secondary: "#64b5e6" },
    { name: "Malva", primary: "#b08ad9", secondary: "#d7b26a" }
  ];
  var NOTE_TAGS = ["Producto", "Diseño", "QA", "Reunión", "Idea", "Club"];

  function defaultClub() {
    var c = LPFM.DEFAULT_STATE.ui.club;
    return { name: c.name, short: c.short, nickname: c.nickname, city: c.city, stadium: c.stadium, founded: c.founded, primary: c.primary, secondary: c.secondary, motto: c.motto };
  }
  function club() { return LPFM.state.ui.club; }

  LPFM.actions["identity-save"] = function () {
    var name = val("club-name");
    var shortCode = val("club-short").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    var primary = val("club-primary").toLowerCase();
    var secondary = val("club-secondary").toLowerCase();
    if (!name) { LPFM.toast("Falta el nombre", "El club necesita un nombre para mostrar.", "warn"); var n = document.getElementById("club-name"); if (n) n.focus(); return; }
    if (shortCode.length < 2) { LPFM.toast("Código demasiado corto", "Usá entre 2 y 4 letras o números para el escudo.", "warn"); var s = document.getElementById("club-short"); if (s) s.focus(); return; }
    if (!/^#[0-9a-f]{6}$/.test(primary) || !/^#[0-9a-f]{6}$/.test(secondary)) { LPFM.toast("Color inválido", "Los colores deben tener formato hexadecimal de 6 dígitos.", "warn"); return; }
    var c = club();
    c.name = name.slice(0, 50);
    c.short = shortCode;
    c.nickname = val("club-nickname").slice(0, 40);
    c.founded = val("club-founded").slice(0, 4);
    c.city = val("club-city").slice(0, 40);
    c.stadium = val("club-stadium").slice(0, 50);
    c.primary = primary;
    c.secondary = secondary;
    c.motto = val("club-motto").slice(0, 90);
    LPFM.logActivity("Identidad del club actualizada", c.name + " (" + c.short + ")", "shield", "ok");
    if (LPFM.syncChrome) LPFM.syncChrome();
    reRender();
    LPFM.toast("Identidad guardada", c.name + " · " + c.short, "ok");
  };
  LPFM.actions["identity-reset"] = function () {
    LPFM.modal.confirm({
      title: "Restablecer identidad", message: "Se volverán a los datos de demostración: Club Atlético Meridiano, colores celeste y oro.", tone: "warn", confirmLabel: "Restablecer", icon: "refresh",
      onConfirm: function () {
        var d = defaultClub();
        LPFM.state.ui.club = d;
        LPFM.logActivity("Identidad restablecida", d.name, "refresh", "info");
        if (LPFM.syncChrome) LPFM.syncChrome();
        reRender(); LPFM.toast("Identidad restablecida", d.name, "ok");
      }
    });
  };
  LPFM.actions["identity-preset"] = function (arg) {
    var p = CLUB_PRESETS.filter(function (x) { return x.name === arg; })[0];
    if (!p) return;
    var pri = document.getElementById("club-primary"), sec = document.getElementById("club-secondary");
    if (pri) pri.value = p.primary;
    if (sec) sec.value = p.secondary;
    updateIdentityPreview();
  };
  LPFM.actions["identity-copy"] = function () {
    var c = club();
    LPFM.copyText(c.name + " (" + c.short + ") · " + c.city + " · " + c.stadium + " · Fundado en " + c.founded);
  };

  function updateIdentityPreview() {
    var c = {
      name: val("club-name") || "Nombre del club",
      short: (val("club-short") || "CLU").toUpperCase().slice(0, 4),
      nickname: val("club-nickname") || "Sin apodo",
      city: val("club-city") || "Ciudad",
      stadium: val("club-stadium") || "Estadio",
      founded: val("club-founded") || "—",
      primary: safeColor(val("club-primary")),
      secondary: safeColor(val("club-secondary")),
      motto: val("club-motto") || "Sin leyenda"
    };
    var root = document.getElementById("identity-preview");
    if (!root) return;
    var crest = root.querySelector(".crest");
    if (crest) {
      crest.textContent = c.short;
      crest.style.background = "linear-gradient(150deg," + c.primary + " 0%," + c.primary + " 48%," + c.secondary + " 52%," + c.secondary + " 100%)";
    }
    var set = function (sel, text) { var el = root.querySelector(sel); if (el) el.textContent = text; };
    set("[data-pv='name']", c.name);
    set("[data-pv='nickname']", c.nickname);
    set("[data-pv='city']", c.city);
    set("[data-pv='stadium']", c.stadium);
    set("[data-pv='founded']", c.founded);
    set("[data-pv='motto']", c.motto);
    var dots = root.querySelectorAll(".color-dots i");
    if (dots[0]) dots[0].style.background = c.primary;
    if (dots[1]) dots[1].style.background = c.secondary;
  }
  function refreshIdentityPreview() { updateIdentityPreview(); }

  function identityMount(root) {
    root.querySelectorAll("[data-club-field]").forEach(function (inp) {
      inp.addEventListener("input", updateIdentityPreview);
    });
  }

  function viewIdentity() {
    var c = club();
    var presets = CLUB_PRESETS.map(function (p) {
      return '<button class="theme-swatch" type="button" data-act="identity-preset" data-arg="' + esc(p.name) + '" title="Aplicar colores ' + esc(p.name) + '"><span class="ts-colors"><i style="background:' + p.primary + '"></i><i style="background:' + p.secondary + '"></i></span><span class="ts-name">' + esc(p.name) + "</span></button>";
    }).join("");
    var form = '<div class="form-stack">' +
      '<div class="field-row">' +
      field("Nombre del club", '<input id="club-name" class="input" data-club-field maxlength="50" value="' + esc(c.name) + '" placeholder="Nombre completo">') +
      field("Código (2 a 4)", '<input id="club-short" class="input" data-club-field maxlength="4" value="' + esc(c.short) + '" placeholder="MER" style="text-transform:uppercase">') +
      "</div>" +
      '<div class="field-row">' +
      field("Apodo", '<input id="club-nickname" class="input" data-club-field maxlength="40" value="' + esc(c.nickname) + '" placeholder="Ej.: Los del Parque">') +
      field("Fundación", '<input id="club-founded" class="input" data-club-field maxlength="4" value="' + esc(c.founded) + '" placeholder="1947" inputmode="numeric">') +
      "</div>" +
      '<div class="field-row">' +
      field("Ciudad", '<input id="club-city" class="input" data-club-field maxlength="40" value="' + esc(c.city) + '" placeholder="Ciudad">') +
      field("Estadio", '<input id="club-stadium" class="input" data-club-field maxlength="50" value="' + esc(c.stadium) + '" placeholder="Nombre del estadio">') +
      "</div>" +
      field("Leyenda", '<input id="club-motto" class="input" data-club-field maxlength="90" value="' + esc(c.motto) + '" placeholder="Frase breve del club">') +
      '<div class="field-row">' +
      field("Color primario", '<div class="row gap-6"><input id="club-primary" type="color" data-club-field value="' + safeColor(c.primary) + '" aria-label="Color primario" style="width:38px;height:28px;padding:2px;background:var(--bg-0);border:1px solid var(--line);border-radius:3px"><input class="input" readonly value="' + safeColor(c.primary) + '" tabindex="-1" style="flex:1" data-color-mirror="club-primary"></div>') +
      field("Color secundario", '<div class="row gap-6"><input id="club-secondary" type="color" data-club-field value="' + safeColor(c.secondary) + '" aria-label="Color secundario" style="width:38px;height:28px;padding:2px;background:var(--bg-0);border:1px solid var(--line);border-radius:3px"><input class="input" readonly value="' + safeColor(c.secondary) + '" tabindex="-1" style="flex:1" data-color-mirror="club-secondary"></div>') +
      "</div>" +
      '<div class="field"><label>Combinaciones rápidas</label><div class="theme-grid">' + presets + "</div></div>" +
      '<div class="callout">' + icon("info") + "<div>Este club es un <b>marcador de posición editable</b>. No representa a un equipo real ni participa en competiciones o partidos.</div></div>" +
      "</div>";
    var preview = '<div id="identity-preview" class="stack">' +
      '<div class="club-banner" style="margin-bottom:0">' +
      '<span class="cb-crest">' + crestHtml(c.short, c.primary, c.secondary, "is-xl") + "</span>" +
      '<div class="cb-body"><span class="cb-name" data-pv="name">' + esc(c.name) + "</span>" +
      '<span class="cb-meta"><b data-pv="nickname">' + esc(c.nickname) + '</b><span>·</span><span data-pv="city">' + esc(c.city) + '</span><span>·</span><span data-pv="stadium">' + esc(c.stadium) + "</span></span>" +
      '<span class="cb-meta"><span>Fundado en <b data-pv="founded">' + esc(c.founded) + '</b></span><span class="color-dots"><i style="background:' + safeColor(c.primary) + '"></i><i style="background:' + safeColor(c.secondary) + '"></i></span></span>' +
      '<span class="cb-tags"><span class="tag accent">Fase 1 · Identidad editable</span><span class="tag gold">Marcador de posición</span></span></div></div>' +
      ui.panel({ title: "Vista previa en contexto", icon: "eye", sub: "Cambia en tiempo real", body:
        '<div class="preview-box"><div class="pb-head">' + icon("shield") + "Ficha rápida</div>" +
        '<div class="pb-row"><span class="pb-name">Club</span><span data-pv="name">' + esc(c.name) + "</span></div>" +
        '<div class="pb-row"><span class="pb-name">Leyenda</span><span data-pv="motto">' + esc(c.motto) + "</span></div>" +
        '<div class="pb-row"><span class="pb-name">Sede</span><span><span data-pv="stadium">' + esc(c.stadium) + "</span>, <span data-pv=\"city\">" + esc(c.city) + "</span></span></div>" +
        "</div>" +
        '<div class="mt-8">' + ui.callout("Los cambios se aplican a la barra superior, la barra de estado y el panel general al guardar.", "", "sparkles") + "</div>" }) +
      ui.panel({ title: "Buenas prácticas", icon: "clipboard", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Usá un código corto de 2 a 4 caracteres: se muestra en el escudo.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Elegí colores con contraste suficiente sobre texto oscuro.</span></div>" +
        '<div class="insight-row">' + icon("info") + "<span>Podés restablecer la identidad original en cualquier momento.</span></div>" +
        "</div>" }) +
      "</div>";
    return '<div class="settings-layout"><div class="settings-col">' +
      ui.panel({ title: "Datos de identidad", icon: "edit", sub: "Marcador de posición local", body: form }) +
      "</div><div class=\"settings-col\">" + preview + "</div></div>";
  }
  function identityToolbar() {
    return '<div class="toolbar-group"><span class="toolbar-label">Edición</span><span class="tag accent">Identidad local</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("shield") + " Los cambios se guardan en el navegador y no afectan a ningún equipo real</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Copiar ficha", "identity-copy", null, { icon: "copy", cls: "is-sm" }) +
      btn("Restablecer", "identity-reset", null, { icon: "refresh", cls: "is-sm" }) +
      btn("Guardar cambios", "identity-save", null, { icon: "save", cls: "is-sm is-primary" });
  }

  function clubToolbar(ctx) {
    var c = club();
    return '<div class="toolbar-group"><span class="toolbar-label">Club</span><span class="tag accent">' + esc(c.short) + '</span><span class="tag gold">Demostración</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("shield") + " " + esc(c.name) + " · " + esc(c.city) + "</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Editar identidad", "go", "club/identidad", { icon: "edit", cls: "is-sm" }) +
      btn("Nueva nota", "note-new", null, { icon: "plus", cls: "is-sm" });
  }

  function viewClubHome(ctx) {
    var c = club();
    var fields = [c.name, c.short, c.nickname, c.city, c.stadium, c.founded, c.motto];
    var filled = fields.filter(function (x) { return String(x || "").trim().length > 0; }).length;
    var completeness = Math.round(filled / fields.length * 100);
    if (ctx.tab === "datos") {
      return '<div class="module-shell">' +
        '<div class="club-banner"><span class="cb-crest">' + crestHtml(c.short, c.primary, c.secondary, "is-xl") + '</span><div class="cb-body"><span class="cb-name">' + esc(c.name) + '</span><span class="cb-meta"><b>' + esc(c.nickname) + "</b><span>·</span><span>" + esc(c.city) + "</span><span>·</span><span>" + esc(c.stadium) + "</span></span></div></div>" +
        '<div class="split-60">' + ui.panel({ title: "Ficha institucional", icon: "clipboard", sub: "Datos locales editables", body: '<dl class="def-list">' +
          "<dt>Nombre</dt><dd>" + esc(c.name) + "</dd><dt>Código</dt><dd class=\"num\">" + esc(c.short) + "</dd><dt>Apodo</dt><dd>" + esc(c.nickname) + "</dd><dt>Ciudad</dt><dd>" + esc(c.city) + "</dd><dt>Estadio</dt><dd>" + esc(c.stadium) + "</dd><dt>Fundación</dt><dd class=\"num\">" + esc(c.founded) + "</dd><dt>Leyenda</dt><dd>" + esc(c.motto) + "</dd><dt>Colores</dt><dd><span class=\"color-dots\"><i style=\"background:" + safeColor(c.primary) + "\"></i><i style=\"background:" + safeColor(c.secondary) + "\"></i></span> <span class=\"num\">" + safeColor(c.primary) + " / " + safeColor(c.secondary) + "</span></dd></dl>", foot: '<span class="panel-note">Podés modificar estos datos en Club → Identidad.</span>' }) +
          '<div class="stack">' + ui.panel({ title: "Naturaleza del dato", icon: "info", body: '<div class="insight-list"><div class="insight-row">' + icon("checkCircle") + "<span>Es un <b>marcador de posición</b> para evaluar la interfaz.</span></div><div class=\"insight-row\">" + icon("lock") + "<span>No hay escudo, estadio ni historia real detrás de estos valores.</span></div><div class=\"insight-row\">" + icon("edit") + "<span>Podés reemplazarlos por cualquier identidad ficticia propia.</span></div></div>" }) + ui.callout("El club no participa en competiciones, no tiene plantilla y no disputa partidos en la Fase 1.", "", "lock") + "</div></div></div>";
    }
    if (ctx.tab === "proyecto") {
      return '<div class="module-shell">' +
        '<div class="module-hero"><span class="mh-icon">' + icon("route") + '</span><div class="mh-body"><div class="mh-title">El club dentro del proyecto ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">La identidad del club es la única información institucional activa. Todo lo deportivo pertenece a fases posteriores.</div></div><div class="mh-actions">' + btn("Hoja de ruta", "go", "sistema/acerca", { icon: "route", cls: "is-sm" }) + "</div></div>" +
        '<div class="split-half">' + ui.panel({ title: "Disponible en Fase 1", icon: "checkCircle", body: '<div class="insight-list"><div class="insight-row">' + icon("checkCircle") + "<span>Identidad editable: nombre, código, ciudad, estadio, fundación, colores y leyenda.</span></div><div class=\"insight-row\">" + icon("checkCircle") + "<span>Notas locales del club con búsqueda, edición y eliminación.</span></div><div class=\"insight-row\">" + icon("checkCircle") + "<span>Instalaciones como estructura visual sin niveles ni costos.</span></div></div>" }) +
        ui.panel({ title: "Pendiente en otras fases", icon: "lock", cls: "is-gold", body: '<div class="insight-list"><div class="insight-row">' + icon("lock") + "<span>Fase 2 · Economía, personal e instalaciones modeladas.</span></div><div class=\"insight-row\">" + icon("lock") + "<span>Fase 3 · Avance de calendario y simulación.</span></div><div class=\"insight-row\">" + icon("lock") + "<span>Fase 4 · Competiciones, mercado y estadísticas.</span></div></div>" }) + "</div>" +
        ui.callout("La identidad de demostración es <b>Club Atlético Meridiano</b>. No se reutiliza ningún club, dato ni diseño de proyectos anteriores.", "", "info") + "</div>";
    }
    var left = '<div class="stack">' +
      '<div class="club-banner">' +
      '<span class="cb-crest">' + crestHtml(c.short, c.primary, c.secondary, "is-xl") + "</span>" +
      '<div class="cb-body"><span class="cb-name">' + esc(c.name) + "</span>" +
      '<span class="cb-meta"><b>' + esc(c.nickname) + "</b><span>·</span><span>" + icon("pin") + " " + esc(c.city) + "</span><span>·</span><span>" + esc(c.stadium) + "</span><span>·</span><span>Fundado en " + esc(c.founded) + "</span></span>" +
      '<span class="cb-tags"><span class="tag accent">Identidad editable</span><span class="tag gold">Marcador de posición</span><span class="tag neutral">Sin datos deportivos</span></span></div>' +
      '<div class="cb-actions">' + btn("Editar identidad", "go", "club/identidad", { icon: "edit", tone: "soft" }) + "</div></div>" +
      '<div class="placeholder-grid">' +
      tile("shield", "Identidad completada", completeness + "%", filled + " de " + fields.length + " campos con valor.", 1) +
      tile("building", "Instalaciones modeladas", "0", "El modelo de instalaciones llega en Fase 2.", 2) +
      tile("edit", "Notas del club", String(LPFM.state.ui.notes.length), "Notas locales guardadas en el navegador.", 1) +
      "</div>" +
      ui.panel({ title: "Ficha rápida", icon: "clipboard", actions: btn("Ver datos", "tab", "club/resumen|datos", { icon: "arrowRight", cls: "is-ghost is-sm" }), body: '<dl class="def-list">' +
        "<dt>Nombre</dt><dd>" + esc(c.name) + "</dd><dt>Código</dt><dd class=\"num\">" + esc(c.short) + "</dd><dt>Ciudad</dt><dd>" + esc(c.city) + "</dd><dt>Estadio</dt><dd>" + esc(c.stadium) + "</dd><dt>Fundación</dt><dd class=\"num\">" + esc(c.founded) + "</dd><dt>Leyenda</dt><dd>" + esc(c.motto) + "</dd></dl>" }) +
      "</div>";
    var right = '<div class="stack">' +
      ui.panel({ title: "Estado de la identidad", icon: "chart", sub: completeness + "% completo", body: '<div class="bar-list">' +
        ui.progress("Datos institucionales", completeness, completeness >= 80 ? "ok" : "accent", filled + " / " + fields.length) +
        ui.progress("Colores definidos", 100, "ok", "2 / 2") +
        ui.progress("Datos deportivos", 0, "gold", "Fase 2") +
        "</div>" + '<div class="mt-8">' + ui.callout("Completar la identidad sólo mejora la demostración visual: no habilita funciones deportivas.", "", "info") + "</div>" }) +
      ui.panel({ title: "Accesos del club", icon: "grid", body: '<div class="quick-grid">' +
        '<button class="quick-btn" type="button" data-act="go" data-arg="club/identidad"><span class="qb-icon">' + icon("palette") + '</span><span class="qb-body"><b>Identidad</b><span>Nombre, escudo, colores y sede</span></span></button>' +
        '<button class="quick-btn" type="button" data-act="go" data-arg="club/instalaciones"><span class="qb-icon">' + icon("building") + '</span><span class="qb-body"><b>Instalaciones</b><span>Estructura visual sin niveles</span></span></button>' +
        '<button class="quick-btn" type="button" data-act="go" data-arg="club/notas"><span class="qb-icon">' + icon("edit") + '</span><span class="qb-body"><b>Notas del club</b><span>' + LPFM.state.ui.notes.length + ' notas locales</span></span></button>' +
        '<button class="quick-btn" type="button" data-act="go" data-arg="club/economia"><span class="qb-icon">' + icon("coins") + '</span><span class="qb-body"><b>Economía</b><span>Fase 2 · sin cifras</span></span></button>' +
        "</div>" }) +
      ui.callout("Este club es una <b>identidad de demostración</b>. No hay jugadores, cuerpo técnico ni partidos asociados.", "", "shield") +
      "</div>";
    return '<div class="dash-grid">' + '<div class="dash-col">' + left + '</div><div class="dash-col">' + right + "</div></div>";
  }

  /* Instalaciones: estructura visual honesta, sin niveles ni costos */
  var FACILITY_PLACEHOLDERS = [
    { icon: "pitch", name: "Estadio principal", sub: "Sede de partidos", desc: "Capacidad, césped y estado general se modelan en Fase 2." },
    { icon: "dumbbell", name: "Ciudad deportiva", sub: "Entrenamiento", desc: "Campos, gimnasio y áreas de recuperación sin datos." },
    { icon: "users", name: "Cantera", sub: "Formación juvenil", desc: "Categorías, residencia y desarrollo llegarán en Fase 2." },
    { icon: "building", name: "Sede administrativa", sub: "Oficinas del club", desc: "Dirección, prensa y administración sin modelar." }
  ];
  function viewFacilities(ctx) {
    var tab = ctx.tab || "estado";
    var cards = FACILITY_PLACEHOLDERS.map(function (f) {
      return '<div class="facility-card"><div class="fac-head"><span class="fac-icon">' + icon(f.icon) + '</span><span class="fac-title"><b>' + esc(f.name) + "</b><span>" + esc(f.sub) + '</span></span>' + ui.phaseBadge(2, true) + "</div>" +
        '<span class="hint-line">' + icon("info") + " " + esc(f.desc) + "</span>" +
        '<div class="fac-level"><span>Nivel</span><span class="track"><i style="width:0%"></i></span><span class="num">—</span></div>' +
        '<div class="fac-foot">' + btn("Sin datos en Fase 1", "phase", phaseArg("Instalaciones · " + f.name, 2, "Los niveles, la capacidad y el estado de las instalaciones se modelan en la Fase 2."), { icon: "lock", cls: "is-sm is-ghost" }) + "</div></div>";
    }).join("");
    if (tab === "mejoras") {
      return '<div class="module-shell">' +
        '<div class="module-hero"><span class="mh-icon">' + icon("wrench") + '</span><div class="mh-body"><div class="mh-title">Mejoras de instalaciones ' + ui.phaseBadge(2, true) + '</div><div class="mh-desc">Ampliaciones, costos y tiempos de obra se habilitan con el modelo económico de la Fase 2. No hay cifras inventadas.</div></div><div class="mh-actions">' + btn("Volver al estado", "tab", "club/instalaciones|estado", { icon: "building", cls: "is-sm" }) + "</div></div>" +
        ui.callout("No se muestran costos, plazos ni niveles de mejora porque el club todavía no tiene un modelo económico.", "", "lock") +
        ui.table([{ label: "Mejora", width: "28%" }, { label: "Instalación", width: "20%" }, { label: "Costo", cls: "num", width: "16%" }, { label: "Tiempo", width: "14%" }, { label: "Fase", width: "22%" }], ui.emptyRow(5, { icon: "wrench", title: "Sin mejoras disponibles", desc: "Las mejoras de instalaciones se habilitan en la Fase 2 junto con la economía del club.", meta: ui.phaseBadge(2, true) + '<span class="tag neutral">0 registros</span>', cls: "is-compact", actions: btn("Avisarme", "notify-me", "Mejoras de instalaciones", { icon: "bell", cls: "is-sm" }) })) + "</div>";
    }
    if (tab === "mantenimiento") {
      return '<div class="module-shell">' +
        '<div class="module-hero"><span class="mh-icon">' + icon("wrench") + '</span><div class="mh-body"><div class="mh-title">Mantenimiento ' + ui.phaseBadge(3, true) + '</div><div class="mh-desc">El estado y desgaste de las instalaciones depende del avance del calendario y la simulación de la Fase 3.</div></div><div class="mh-actions">' + btn("Volver al estado", "tab", "club/instalaciones|estado", { icon: "building", cls: "is-sm" }) + "</div></div>" +
        ui.table([{ label: "Instalación", width: "26%" }, { label: "Estado", width: "18%" }, { label: "Última revisión", width: "18%" }, { label: "Próxima tarea", width: "22%" }, { label: "Fase", width: "16%" }], ui.emptyRow(5, { icon: "wrench", title: "Sin mantenimiento registrado", desc: "No hay instalaciones modeladas ni calendario simulado en la Fase 1.", meta: ui.phaseBadge(3, true) + '<span class="tag neutral">0 registros</span>', cls: "is-compact" })) + "</div>";
    }
    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("building") + '</span><div class="mh-body"><div class="mh-title">Instalaciones del club ' + ui.phaseBadge(2, true) + ' <span class="tag neutral">Sólo interfaz</span></div><div class="mh-desc">Cuatro instalaciones previstas como estructura visual. No tienen nivel, capacidad, costo ni estado asignado.</div></div><div class="mh-actions">' + btn("¿Cuándo estará?", "phase", phaseArg("Instalaciones del club", 2, "El modelo de instalaciones, niveles y mejoras se incorpora en la Fase 2."), { icon: "lock", cls: "is-sm is-soft" }) + btn("Notas del club", "go", "club/notas", { icon: "edit", cls: "is-sm" }) + "</div></div>" +
      '<div class="section-heading"><span class="sh-text">Instalaciones previstas</span><span class="sh-line"></span><span class="tag gold">Niveles sin definir</span></div>' +
      '<div class="facility-grid">' + cards + "</div>" +
      ui.callout("Las instalaciones son <b>contenedores visuales</b>. No afectan al entrenamiento ni a la economía en la Fase 1.", "", "info") + "</div>";
  }
  function facilitiesToolbar(ctx) {
    var tab = ctx.tab || "estado";
    return '<div class="toolbar-group"><span class="toolbar-label">Vista</span><span class="tag accent">' + (tab === "mejoras" ? "Mejoras" : tab === "mantenimiento" ? "Mantenimiento" : "Estado") + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("building") + " 4 instalaciones previstas · <b>0 modeladas</b> · sin niveles ni costos</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Editar identidad", "go", "club/identidad", { icon: "shield", cls: "is-sm" });
  }

  /* Notas del club */
  function noteTags() { return NOTE_TAGS; }
  function noteFiltered() {
    var q = String(LPFM.filters.noteQ || "").trim().toLowerCase();
    var tag = LPFM.filters.noteTag || "all";
    return LPFM.state.ui.notes.filter(function (n) {
      if (tag !== "all" && n.tag !== tag) return false;
      if (!q) return true;
      return (n.title + " " + n.body + " " + n.tag).toLowerCase().indexOf(q) !== -1;
    });
  }
  function openNoteModal(note) {
    var isEdit = !!note;
    var n = note || { title: "", body: "", tag: "Producto" };
    var tagOpts = NOTE_TAGS.map(function (t) { return '<option value="' + esc(t) + '"' + (n.tag === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("");
    var body = '<div class="form-stack">' +
      field("Título", '<input id="note-title" class="input" maxlength="70" value="' + esc(n.title) + '" placeholder="Ej.: Idea para la ceremonia de apertura">') +
      field("Etiqueta", '<select id="note-tag" class="select">' + tagOpts + "</select>") +
      field("Contenido", '<textarea id="note-body" class="textarea" rows="5" maxlength="600" placeholder="Escribí la nota. Se guarda sólo en este navegador.">' + esc(n.body) + "</textarea>") +
      ui.callout("Las notas son locales y de planificación del proyecto. No se envían a ningún servicio ni se asocian a jugadores o partidos.", "", "info") + "</div>";
    var foot = (isEdit ? '<button class="btn is-danger" type="button" id="note-del">' + icon("trash") + " Eliminar</button>" : "") +
      '<span class="foot-note">Se guarda en el navegador.</span><span class="spacer"></span>' +
      '<button class="btn" type="button" data-close-modal>Cancelar</button>' +
      '<button class="btn is-primary" type="button" id="note-save">' + icon("save") + " Guardar nota</button>";
    LPFM.modal.open({
      title: isEdit ? "Editar nota" : "Nueva nota del club",
      eyebrow: "Club · Notas locales",
      icon: "edit",
      size: "md",
      body: body,
      foot: foot,
      onMount: function (api) {
        var save = api.el.querySelector("#note-save");
        var del = api.el.querySelector("#note-del");
        if (save) save.addEventListener("click", function () {
          var title = val("note-title");
          var text = val("note-body");
          if (!title) { LPFM.toast("Falta el título", "Escribí un título breve para la nota.", "warn"); var el = document.getElementById("note-title"); if (el) el.focus(); return; }
          if (!text) { LPFM.toast("Nota vacía", "Escribí el contenido de la nota.", "warn"); var b = document.getElementById("note-body"); if (b) b.focus(); return; }
          var tag = val("note-tag") || "Producto";
          if (isEdit) { n.title = title; n.body = text; n.tag = tag; n.updated = u.todayISO(); }
          else LPFM.state.ui.notes.unshift({ id: u.uid("note"), title: title, body: text, tag: tag, updated: u.todayISO() });
          LPFM.logActivity(isEdit ? "Nota actualizada" : "Nota creada", title, "edit", "info");
          api.close(); reRender(); LPFM.toast(isEdit ? "Nota actualizada" : "Nota creada", title, "ok");
        });
        if (del) del.addEventListener("click", function () { api.close(); LPFM.actions["note-delete"](n.id); });
      }
    });
  }
  LPFM.actions["note-new"] = function () { openNoteModal(null); };
  LPFM.actions["note-edit"] = function (arg) {
    var n = LPFM.state.ui.notes.filter(function (x) { return x.id === arg; })[0];
    if (n) openNoteModal(n);
  };
  LPFM.actions["note-delete"] = function (arg) {
    var n = LPFM.state.ui.notes.filter(function (x) { return x.id === arg; })[0];
    if (!n) return;
    LPFM.modal.confirm({
      title: "Eliminar nota", message: "Se quitará «" + n.title + "» de las notas del club. Esta acción no se puede deshacer.", tone: "bad", confirmLabel: "Eliminar", icon: "trash",
      onConfirm: function () {
        LPFM.state.ui.notes = LPFM.state.ui.notes.filter(function (x) { return x.id !== arg; });
        LPFM.store.markDirty(true); reRender(); LPFM.toast("Nota eliminada", n.title, "ok");
      }
    });
  };
  LPFM.actions["note-tag-filter"] = function (arg) { LPFM.filters.noteTag = arg || "all"; reRender(); };

  function viewNotes() {
    var list = noteFiltered();
    var tag = LPFM.filters.noteTag || "all";
    var chips = '<button class="chip' + (tag === "all" ? " is-active" : "") + '" type="button" data-act="note-tag-filter" data-arg="all">Todas</button>' +
      NOTE_TAGS.map(function (t) {
        var count = LPFM.state.ui.notes.filter(function (n) { return n.tag === t; }).length;
        return '<button class="chip' + (tag === t ? " is-active" : "") + '" type="button" data-act="note-tag-filter" data-arg="' + esc(t) + '">' + esc(t) + " · " + count + "</button>";
      }).join("");
    var rows = list.length ? '<div class="note-list">' + list.map(function (n) {
      return '<div class="note-row"><span class="avatar is-sm">' + icon("edit") + '</span><span class="nr-body"><span class="nr-title">' + esc(n.title) + ' <span class="tag neutral">' + esc(n.tag) + '</span></span><span class="nr-desc">' + esc(n.body) + '</span><span class="nr-meta">' + icon("clock") + " Actualizada " + esc(u.fmtRelative(n.updated)) + " · " + esc(u.fmtDate(n.updated)) + "</span></span>" +
        '<span class="lc-actions">' + iconBtn("edit", "note-edit", n.id, "Editar nota") + iconBtn("trash", "note-delete", n.id, "Eliminar nota") + "</span></div>";
    }).join("") + "</div>" : ui.empty({ icon: "edit", title: LPFM.state.ui.notes.length ? "Sin notas con ese filtro" : "Sin notas del club", desc: LPFM.state.ui.notes.length ? "Probá con otra etiqueta o limpiá la búsqueda." : "Escribí la primera nota para guardar ideas, acuerdos o pendientes de la Fase 1.", cls: "is-tall", actions: btn("Nueva nota", "note-new", null, { icon: "plus", tone: "primary" }) + (LPFM.state.ui.notes.length ? btn("Quitar filtros", "notes-clear", null, { icon: "refresh" }) : "") });

    var left = ui.panel({
      title: "Notas guardadas", icon: "edit", sub: list.length + " de " + LPFM.state.ui.notes.length,
      actions: btn("Nueva nota", "note-new", null, { icon: "plus", cls: "is-sm is-soft" }),
      body: '<div class="pill-row mb-8">' + chips + "</div>" + rows
    });
    var tagsSummary = NOTE_TAGS.map(function (t) {
      var count = LPFM.state.ui.notes.filter(function (n) { return n.tag === t; }).length;
      return '<div class="row-between"><span class="row gap-6">' + icon("dot") + esc(t) + '</span><b class="num">' + count + "</b></div>";
    }).join("");
    var right = '<div class="stack">' +
      ui.panel({ title: "Resumen", icon: "chart", body: '<div class="metric-strip" style="grid-template-columns:repeat(2,1fr)"><div class="metric-box"><span class="mb-label">Notas</span><span class="mb-value">' + LPFM.state.ui.notes.length + '</span><span class="mb-sub">guardadas localmente</span></div><div class="metric-box"><span class="mb-label">Visibles</span><span class="mb-value">' + list.length + '</span><span class="mb-sub">con el filtro actual</span></div></div><div class="stack gap-6 mt-10">' + tagsSummary + "</div>" }) +
      ui.callout("Las notas son <b>contenido local</b> de organización del proyecto. No son mensajes, informes de ojeadores ni datos deportivos.", "", "info") +
      "</div>";
    return '<div class="split-60">' + left + right + "</div>";
  }
  function notesToolbar() {
    var n = LPFM.state.ui.notes.length;
    return '<div class="toolbar-group"><span class="toolbar-label">Notas</span><span class="tag accent">' + n + ' guardadas</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group"><div class="input" style="display:flex;align-items:center;gap:6px;padding:0 7px;background:var(--bg-0)">' + icon("search") +
      '<input type="text" data-filter-key="noteQ" value="' + esc(LPFM.filters.noteQ || "") + '" placeholder="Buscar en las notas…" aria-label="Buscar notas" style="width:210px;height:22px;border:0;background:transparent;outline:none"></div></div>' +
      '<span class="toolbar-spacer"></span>' +
      btn("Quitar filtros", "notes-clear", null, { icon: "refresh", cls: "is-sm" }) +
      btn("Nueva nota", "note-new", null, { icon: "plus", cls: "is-sm is-primary" });
  }
  LPFM.actions["notes-clear"] = function () { LPFM.filters.noteQ = ""; LPFM.filters.noteTag = "all"; reRender(); };

  function navClub() {
    return {
      id: "club", label: "Club", icon: "shield",
      desc: "Identidad institucional, instalaciones, economía, personal y notas.",
      sections: [
        {
          id: "resumen", label: "Resumen del club", icon: "shield", phase: 1,
          context: "Identidad de demostración, estado institucional y accesos del club",
          tabs: [{ id: "vision", label: "Visión general" }, { id: "datos", label: "Datos" }, { id: "proyecto", label: "Proyecto" }],
          actions: [
            { label: "Editar identidad", icon: "edit", act: "go", arg: "club/identidad", tone: "soft" },
            { label: "Nueva nota", icon: "plus", act: "note-new", tone: "primary" }
          ],
          toolbar: clubToolbar, render: viewClubHome
        },
        {
          id: "identidad", label: "Identidad", icon: "palette", phase: 1,
          context: "Nombre, escudo, colores, sede y leyenda · marcador de posición editable",
          actions: [
            { label: "Restablecer", icon: "refresh", act: "identity-reset", tone: "soft" },
            { label: "Guardar cambios", icon: "save", act: "identity-save", tone: "primary" }
          ],
          toolbar: identityToolbar, render: viewIdentity, mount: identityMount
        },
        {
          id: "instalaciones", label: "Instalaciones", icon: "building", phase: 2,
          context: "Estadio, ciudad deportiva, cantera y sede · estructura sin datos",
          tabs: [{ id: "estado", label: "Estado" }, { id: "mejoras", label: "Mejoras" }, { id: "mantenimiento", label: "Mantenimiento" }],
          actions: [
            { label: "Ver notas", icon: "edit", act: "go", arg: "club/notas", tone: "soft" },
            { label: "¿Cuándo estará?", icon: "lock", act: "phase", arg: "2|Instalaciones del club|El modelo de instalaciones, niveles y mejoras se incorpora en la Fase 2." }
          ],
          toolbar: facilitiesToolbar, render: viewFacilities
        },
        makeShell({
          id: "economia", label: "Economía", icon: "coins", phase: 2,
          context: "Ingresos, gastos, presupuesto y balance · sin cifras en Fase 1",
          desc: "Estructura contable del club: presupuesto, ingresos, gastos y balance. No hay importes ni moneda definidos en esta fase.",
          detail: "El modelo económico del club se diseña en la Fase 2 y se conecta con el mercado en la Fase 4.",
          tabDefs: [["resumen", "Resumen", "Panorama de ingresos, gastos y disponible."], ["movimientos", "Movimientos", "Registro de operaciones económicas."], ["presupuesto", "Presupuesto", "Límites y partidas asignadas."]],
          cols: [{ label: "Concepto", width: "30%" }, { label: "Tipo", width: "14%" }, { label: "Importe", cls: "num", width: "16%" }, { label: "Fecha", width: "14%" }, { label: "Estado", width: "14%" }, { label: "Fase", width: "12%" }],
          tiles: [["coins", "Presupuesto disponible", "—", "Sin moneda ni cifras en Fase 1."], ["chart", "Ingresos registrados", "0", "El modelo económico llega en Fase 2."], ["file", "Movimientos", "0", "No hay operaciones cargadas."]],
          empty: "No hay datos económicos. La tabla muestra su estructura sin importes, moneda ni saldos inventados.",
          notes: ["La economía se conecta con contratos, instalaciones y mercado.", "En Fase 1 no se realizan compras, ventas ni cobros."]
        }),
        makeShell({
          id: "personal", label: "Personal", icon: "briefcase", phase: 2,
          context: "Cuerpo técnico, staff y organización del club",
          desc: "Estructura del personal: cuerpo técnico, área médica, análisis y administración. No hay personas ni contratos cargados.",
          detail: "El personal del club, sus roles e idoneidad se incorporan con el modelo de datos de la Fase 2.",
          tabDefs: [["organigrama", "Organigrama", "Áreas y puestos del club."], ["contratos", "Contratos", "Vínculos y vencimientos del personal."], ["tareas", "Tareas", "Responsabilidades por área."]],
          cols: [{ label: "Puesto", width: "24%" }, { label: "Área", width: "16%" }, { label: "Persona", width: "20%" }, { label: "Contrato", width: "14%" }, { label: "Estado", width: "14%" }, { label: "Fase", width: "12%" }],
          tiles: [["briefcase", "Puestos cubiertos", "0", "El staff se carga en Fase 2."], ["users", "Áreas definidas", "0", "Sin organigrama modelado."], ["file", "Contratos activos", "0", "No hay vínculos registrados."]],
          empty: "No hay personal registrado. El organigrama y los contratos del staff se habilitan en la Fase 2.",
          notes: ["No se muestran nombres ni sueldos de personas reales.", "El único usuario activo es el perfil local del entrenador."]
        }),
        {
          id: "notas", label: "Notas del club", icon: "edit", phase: 1,
          context: "Notas locales de planificación · crear, editar, filtrar y eliminar",
          actions: [
            { label: "Quitar filtros", icon: "refresh", act: "notes-clear", tone: "soft" },
            { label: "Nueva nota", icon: "plus", act: "note-new", tone: "primary" }
          ],
          toolbar: notesToolbar, render: viewNotes
        }
      ]
    };
  }

  /* ============================================================
     COMPETICIONES · ESTRUCTURA VISUAL (FASES 3 Y 4)
     ============================================================ */
  function viewCup(ctx) {
    var tab = ctx.tab || "cuadro";
    var hero = '<div class="module-hero"><span class="mh-icon">' + icon("trophy") + '</span><div class="mh-body"><div class="mh-title">Copa nacional ' + ui.phaseBadge(4, true) + ' <span class="tag neutral">Sólo interfaz</span></div><div class="mh-desc">Cuadro eliminatorio de demostración. Todos los cruces están vacíos: no hay equipos, sorteo ni resultados.</div></div><div class="mh-actions">' + btn("¿Cuándo estará?", "phase", phaseArg("Copa nacional", 4, "El cuadro eliminatorio, el sorteo y los cruces reales se habilitan con las competiciones de la Fase 4."), { icon: "lock", cls: "is-sm is-soft" }) + btn("Hoja de ruta", "go", "sistema/acerca", { icon: "route", cls: "is-sm" }) + "</div></div>";

    if (tab === "cruces") {
      return '<div class="module-shell">' + hero +
        ui.table([{ label: "Ronda", width: "16%" }, { label: "Local", width: "22%" }, { label: "Visitante", width: "22%" }, { label: "Ida", cls: "num", width: "10%" }, { label: "Vuelta", cls: "num", width: "10%" }, { label: "Estado", width: "20%" }], ui.emptyRow(6, { icon: "trophy", title: "Sin cruces definidos", desc: "Los emparejamientos de copa se generan en la Fase 4. No se muestran equipos ni resultados inventados.", meta: ui.phaseBadge(4, true) + '<span class="tag neutral">0 cruces</span>', cls: "is-compact", actions: btn("Avisarme", "notify-me", "Cruces de copa", { icon: "bell", cls: "is-sm" }) })) + "</div>";
    }
    if (tab === "final") {
      return '<div class="module-shell">' + hero +
        '<div class="split-60">' + ui.panel({ title: "Final", icon: "trophy", sub: "Sede y fecha por definir", body: '<div class="bracket-match" style="max-width:420px"><div class="bracket-team is-empty"><span class="bt-crest"></span><span class="bt-name">Finalista por definir</span><span class="bt-score">—</span></div><div class="bracket-team is-empty"><span class="bt-crest"></span><span class="bt-name">Finalista por definir</span><span class="bt-score">—</span></div></div><div class="mt-8">' + ui.callout("La final no tiene sede, fecha, árbitro ni entradas asignadas. Esos datos pertenecen a la Fase 4.", "", "lock") + "</div>" }) +
        ui.panel({ title: "Palmarés", icon: "star", body: '<div class="stat-leaderboard"><div class="planning-empty">Sin campeones registrados</div></div>' + '<div class="mt-8 fs-10 muted">El palmarés se escribe cuando existan competiciones simuladas.</div>' }) + "</div></div>";
    }
    var round = function (title, count, ico) {
      var matches = "";
      for (var i = 0; i < count; i++) {
        matches += '<div class="bracket-match"><div class="bracket-team is-empty"><span class="bt-crest"></span><span class="bt-name">Equipo por definir</span><span class="bt-score">—</span></div><div class="bracket-team is-empty"><span class="bt-crest"></span><span class="bt-name">Equipo por definir</span><span class="bt-score">—</span></div></div>';
      }
      return '<div class="bracket-round"><div class="bracket-round-title">' + icon(ico) + esc(title) + '<span style="margin-left:auto">' + count + ' cruces</span></div><div class="bracket-matches">' + matches + "</div></div>";
    };
    return '<div class="module-shell">' + hero +
      '<section class="panel"><div class="panel-head"><span class="ph-icon">' + icon("trophy") + '</span><span class="panel-title">Cuadro eliminatorio</span><span class="panel-sub">Cuartos · Semifinal · Final</span><span class="spacer"></span><span class="panel-actions"><span class="tag neutral">' + icon("lock") + ' 7 cruces vacíos</span></span></div>' +
      '<div class="panel-body"><div class="bracket">' + round("Cuartos de final", 4, "layers") + round("Semifinal", 2, "layers") + round("Final", 1, "trophy") + "</div></div>" +
      '<div class="panel-foot"><span class="panel-note">' + icon("info") + " Los equipos, marcadores y avances se completan en la Fase 4. No hay datos reales ni ficticios cargados.</span></div></section>" +
      ui.callout("Este cuadro es una <b>plantilla visual</b>. No simula rondas, sorteos ni eliminatorias.", "", "lock") + "</div>";
  }
  function cupToolbar(ctx) {
    var tab = ctx.tab || "cuadro";
    return '<div class="toolbar-group"><span class="toolbar-label">Vista</span><span class="tag accent">' + (tab === "cuadro" ? "Cuadro" : tab === "cruces" ? "Cruces" : "Final") + '</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("lock") + " Copa nacional · <b>0 equipos</b> · <b>0 resultados</b> · Fase 4</div>" +
      '<span class="toolbar-spacer"></span>' +
      btn("Sorteo", "phase", phaseArg("Sorteo de copa", 4, "El sorteo y los emparejamientos se implementan en la Fase 4."), { icon: "sparkles", cls: "is-sm" }) +
      btn("Ver llaves", "tab", "competiciones/copa|cuadro", { icon: "trophy", cls: "is-sm" });
  }

  function navCompeticiones() {
    return {
      id: "competiciones", label: "Competiciones", icon: "trophy",
      desc: "Torneos, fixture, clasificaciones, resultados y estadísticas.",
      sections: [
        makeShell({
          id: "resumen", label: "Resumen", icon: "trophy", phase: 4,
          context: "Panorama de la temporada · sin competiciones activas en Fase 1",
          desc: "Estado de la temporada, próximos partidos y objetivos competitivos. No hay torneos, rivales ni calendario deportivo cargados.",
          detail: "Las competiciones, el calendario deportivo y los objetivos se habilitan en la Fase 4 sobre el motor de simulación de la Fase 3.",
          tabDefs: [["temporada", "Temporada", "Estado general de la temporada."], ["proximos", "Próximos", "Partidos y compromisos futuros."], ["objetivos", "Objetivos", "Metas competitivas del club."]],
          cols: [{ label: "Competición", width: "24%" }, { label: "Estado", width: "16%" }, { label: "Participantes", cls: "num", width: "12%" }, { label: "Jornada", cls: "num", width: "10%" }, { label: "Posición", cls: "num", width: "10%" }, { label: "Fase", width: "28%" }],
          tiles: [["trophy", "Competiciones activas", "0", "El calendario competitivo no existe."], ["calendar", "Próximo partido", "—", "Sin fixture ni rivales."], ["target", "Objetivos de temporada", "0", "Se definen en Fase 4."]],
          empty: "No hay competiciones activas. El club de demostración no participa en ningún torneo durante la Fase 1.",
          notes: ["No hay equipos reales ni ficticios en las tablas.", "Los resultados y clasificaciones llegan en la Fase 4."]
        }),
        makeShell({
          id: "calendario", label: "Calendario", icon: "calendar", phase: 3,
          context: "Fixture de partidos y jornadas · avance de calendario en Fase 3",
          desc: "Calendario deportivo con jornadas, fechas y horarios de partidos. El calendario local del Portal sólo organiza hitos del proyecto.",
          detail: "El avance de calendario y la generación de jornadas pertenecen al motor de simulación de la Fase 3.",
          tabDefs: [["fixture", "Fixture", "Listado de partidos por jornada."], ["mes", "Mes", "Vista mensual del calendario deportivo."], ["sede", "Sedes", "Estadios y viajes programados."]],
          cols: [{ label: "Jornada", cls: "num", width: "10%" }, { label: "Fecha", width: "14%" }, { label: "Local", width: "22%" }, { label: "Visitante", width: "22%" }, { label: "Competición", width: "18%" }, { label: "Estado", width: "14%" }],
          tiles: [["calendar", "Partidos programados", "0", "No hay fixture generado."], ["clock", "Jornadas disputadas", "0", "La simulación es Fase 3."], ["pin", "Próxima fecha", "—", "Sin calendario deportivo."]],
          empty: "El fixture está vacío. En Fase 1 no existen partidos, jornadas ni fechas deportivas; sólo el calendario local de planificación del Portal.",
          notes: ["El calendario de planificación del Portal sí funciona en Fase 1.", "Los partidos y sus fechas son parte de la simulación."]
        }),
        makeShell({
          id: "clasificacion", label: "Clasificación", icon: "sort", phase: 4,
          context: "Tabla de posiciones del torneo · sin equipos ni puntos reales",
          desc: "Clasificación con partidos jugados, victorias, empates, derrotas y puntos. La tabla existe como estructura, sin filas inventadas.",
          detail: "La clasificación se calcula con los resultados simulados de la Fase 4. No hay equipos ni puntos en Fase 1.",
          tabDefs: [["general", "General", "Tabla acumulada de la competición."], ["local", "Local", "Rendimiento como local."], ["visitante", "Visitante", "Rendimiento como visitante."]],
          cols: [{ label: "Pos.", cls: "num", width: "8%" }, { label: "Equipo", width: "28%" }, { label: "PJ", cls: "num", width: "8%" }, { label: "G", cls: "num", width: "8%" }, { label: "E", cls: "num", width: "8%" }, { label: "P", cls: "num", width: "8%" }, { label: "DG", cls: "num", width: "10%" }, { label: "Pts", cls: "num", width: "10%" }, { label: "Estado", width: "12%" }],
          tiles: [["sort", "Equipos en la tabla", "0", "Sin participantes cargados."], ["chart", "Partidos computados", "0", "No hay resultados que sumar."], ["trophy", "Líder", "—", "La tabla está vacía."]],
          empty: "La clasificación no tiene equipos. No se muestran clubes reales, puntos, goles ni posiciones inventadas.",
          notes: ["La tabla se ordena con resultados simulados.", "No hay acceso a equipos rivales en la Fase 1."]
        }),
        makeShell({
          id: "resultados", label: "Resultados", icon: "clipboard", phase: 4,
          context: "Partidos finalizados y actas · sin encuentros en Fase 1",
          desc: "Resultados por jornada, actas y detalle de cada partido. No existen encuentros disputados ni por disputar.",
          detail: "Los resultados surgen del motor de partido y la simulación de la Fase 3-4. En Fase 1 no hay partidos.",
          tabDefs: [["recientes", "Recientes", "Últimos resultados registrados."], ["actas", "Actas", "Detalle de eventos y alineaciones."], ["historico", "Histórico", "Resultados de jornadas anteriores."]],
          cols: [{ label: "Fecha", width: "12%" }, { label: "Local", width: "24%" }, { label: "Marcador", cls: "num", width: "10%" }, { label: "Visitante", width: "24%" }, { label: "Competición", width: "16%" }, { label: "Acta", width: "14%" }],
          tiles: [["clipboard", "Partidos jugados", "0", "No hay encuentros disputados."], ["file", "Actas disponibles", "0", "El detalle llega con el motor de partido."], ["flag", "Goles registrados", "0", "Sin eventos que contar."]],
          empty: "No hay resultados ni actas. La Fase 1 no incluye partidos, simulador ni motor de encuentro.",
          notes: ["No se muestran marcadores ni goleadores inventados.", "El botón Continuar tampoco simula partidos."]
        }),
        {
          id: "copa", label: "Copa nacional", icon: "trophy", phase: 4,
          context: "Cuadro eliminatorio de demostración · cruces vacíos por definir",
          tabs: [{ id: "cuadro", label: "Cuadro" }, { id: "cruces", label: "Cruces" }, { id: "final", label: "Final" }],
          actions: [
            { label: "Sorteo", icon: "sparkles", act: "phase", arg: "4|Sorteo de copa|El sorteo y los emparejamientos se implementan en la Fase 4." },
            { label: "¿Cuándo estará?", icon: "lock", act: "phase", arg: "4|Copa nacional|El cuadro eliminatorio, el sorteo y los cruces reales se habilitan con las competiciones de la Fase 4." }
          ],
          toolbar: cupToolbar, render: viewCup
        },
        makeShell({
          id: "estadisticas", label: "Estadísticas", icon: "chart", phase: 4,
          context: "Goleadores, asistencias y rendimiento · sin datos deportivos",
          desc: "Rankings y tablas estadísticas de la competición. La estructura está lista; no hay jugadores, partidos ni métricas reales.",
          detail: "Las estadísticas individuales y colectivas requieren partidos simulados y el modelo de jugadores de la Fase 4.",
          tabDefs: [["equipos", "Equipos", "Métricas colectivas por equipo."], ["jugadores", "Jugadores", "Rankings individuales."], ["comparativa", "Comparativa", "Contraste de métricas entre equipos."]],
          cols: [{ label: "Pos.", cls: "num", width: "8%" }, { label: "Jugador", width: "28%" }, { label: "Equipo", width: "20%" }, { label: "Partidos", cls: "num", width: "10%" }, { label: "Goles", cls: "num", width: "10%" }, { label: "Asistencias", cls: "num", width: "12%" }, { label: "Fase", width: "12%" }],
          tiles: [["chart", "Métricas disponibles", "0", "Sin partidos ni jugadores."], ["star", "Máximo goleador", "—", "No hay tabla de goleadores."], ["users", "Jugadores monitoreados", "0", "Las fichas llegan en Fase 2."]],
          empty: "No hay estadísticas deportivas. En Fase 1 no existen jugadores, partidos ni métricas que mostrar.",
          notes: ["No se muestran rankings ni valores ficticios.", "La sección se alimenta de partidos simulados en la Fase 4."]
        })
      ]
    };
  }

  /* ============================================================
     SISTEMA · CONFIGURACIÓN FUNCIONAL
     ============================================================ */
  var ACCENTS = [
    { id: "celeste", name: "Celeste", colors: ["#64b5e6", "#2f7fa8", "#d7b26a"] },
    { id: "gold", name: "Oro", colors: ["#d7b26a", "#b8914a", "#64b5e6"] },
    { id: "mint", name: "Menta", colors: ["#5fd0b0", "#3ca88b", "#d7b26a"] },
    { id: "rose", name: "Rosa", colors: ["#e08aa2", "#b96680", "#64b5e6"] }
  ];
  var DENSITIES = [
    { id: "compact", name: "Compacta", desc: "Filas de 23–27 px. Recomendada para 1920×1080." },
    { id: "standard", name: "Estándar", desc: "Más aire entre filas y controles." },
    { id: "wide", name: "Amplia", desc: "Pensada para pantallas grandes o descanso visual." }
  ];

  function setSetting(key, value, opts) {
    opts = opts || {};
    if (!Object.prototype.hasOwnProperty.call(LPFM.state.settings, key)) return;
    LPFM.state.settings[key] = value;
    LPFM.store.save(true);
    LPFM.store.apply();
    if (LPFM.syncChrome) LPFM.syncChrome();
    if (opts.rerender !== false) reRender();
    if (opts.toast) LPFM.toast(opts.toast, opts.desc || "", "ok");
  }
  LPFM.setSetting = setSetting;

  LPFM.actions["setting-accent"] = function (arg) {
    if (!ACCENTS.some(function (a) { return a.id === arg; })) return;
    setSetting("accent", arg, { toast: "Acento actualizado", desc: "Tema " + arg + " aplicado a toda la interfaz." });
  };
  LPFM.actions["setting-density"] = function (arg) {
    if (!DENSITIES.some(function (d) { return d.id === arg; })) return;
    setSetting("density", arg, { toast: "Densidad actualizada", desc: "Densidad " + arg + " aplicada." });
  };
  LPFM.actions["setting-reset-appearance"] = function () {
    LPFM.modal.confirm({
      title: "Restablecer apariencia", message: "Se volverá al acento celeste, densidad compacta y movimiento normal. No se modifican tus datos.", tone: "warn", confirmLabel: "Restablecer", icon: "refresh",
      onConfirm: function () {
        var s = LPFM.state.settings;
        s.accent = "celeste"; s.density = "compact"; s.motion = "full";
        LPFM.store.save(true); LPFM.store.apply(); reRender(); LPFM.toast("Apariencia restablecida", "Acento celeste y densidad compacta.", "ok");
      }
    });
  };
  LPFM.actions["a11y-reset"] = function () {
    LPFM.modal.confirm({
      title: "Restablecer accesibilidad", message: "Se desactivarán el alto contraste, la escala ampliada y el movimiento reducido.", tone: "warn", confirmLabel: "Restablecer", icon: "accessibility",
      onConfirm: function () {
        var s = LPFM.state.settings;
        s.contrast = "normal"; s.fontScale = "normal"; s.motion = "full";
        LPFM.store.save(true); LPFM.store.apply(); reRender(); LPFM.toast("Accesibilidad restablecida", "Contraste, texto y movimiento volvieron a los valores normales.", "ok");
      }
    });
  };

  function settingToggle(key, label, desc, iconName) {
    var on = !!LPFM.state.settings[key];
    return '<div class="settings-row"><span class="sr-body"><span class="sr-title">' + (iconName ? icon(iconName) + " " : "") + esc(label) + '</span><span class="sr-desc">' + esc(desc) + '</span></span>' +
      '<span class="sr-control"><button class="switch' + (on ? " is-on" : "") + '" type="button" role="switch" aria-checked="' + (on ? "true" : "false") + '" data-setting-toggle="' + esc(key) + '" aria-label="' + esc(label) + '"></button></span></div>';
  }
  function settingSelect(key, label, desc, options) {
    var cur = LPFM.state.settings[key];
    return '<div class="settings-row"><span class="sr-body"><span class="sr-title">' + esc(label) + '</span><span class="sr-desc">' + esc(desc) + '</span></span>' +
      '<span class="sr-control"><select class="select" data-setting-select="' + esc(key) + '" aria-label="' + esc(label) + '">' +
      options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></span></div>";
  }

  function settingsMount(root) {
    root.querySelectorAll("[data-setting-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-setting-toggle");
        var next = !LPFM.state.settings[key];
        setSetting(key, next);
        var labels = { autosave: "Guardado automático", confirmLeave: "Confirmar al salir", showTooltips: "Ayudas visuales", showPhaseBadges: "Insignias de fase", clock24: "Formato de 24 horas" };
        LPFM.toast((labels[key] || "Preferencia") + (next ? " activado" : " desactivado"), "La preferencia quedó guardada.", "ok");
      });
    });
    root.querySelectorAll("[data-setting-select]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var key = sel.getAttribute("data-setting-select");
        setSetting(key, sel.value);
      });
    });
  }

  function viewPreferences() {
    var s = LPFM.state.settings, c = club();
    var startRoutes = [];
    LPFM.NAV.forEach(function (cat) {
      cat.sections.forEach(function (sec) {
        startRoutes.push([cat.id + "/" + sec.id, cat.label + " · " + sec.label]);
      });
    });
    var startOpts = startRoutes.map(function (r) { return '<option value="' + esc(r[0]) + '"' + (s.startRoute === r[0] ? " selected" : "") + ">" + esc(r[1]) + "</option>"; }).join("");
    var profile = '<div class="form-stack">' +
      '<div class="row gap-10"><span class="avatar is-lg" id="profile-avatar-preview" style="width:44px;height:44px;font-size:14px">' + esc(s.userInitials || "HM") + '</span><div class="grow"><b class="fs-12" id="profile-name-preview">' + esc(s.userName) + '</b><br><span class="fs-10 muted" id="profile-role-preview">' + esc(s.userRole) + " · " + esc(c.name) + "</span></div>" + ui.phaseBadge(1, true) + "</div>" +
      '<div class="field-row">' + field("Nombre visible", '<input id="profile-name" class="input" maxlength="40" value="' + esc(s.userName) + '" placeholder="Tu nombre">') + field("Rol", '<input id="profile-role" class="input" maxlength="30" value="' + esc(s.userRole) + '" placeholder="Entrenador">') + "</div>" +
      '<div class="field-row">' + field("Iniciales (2)", '<input id="profile-initials" class="input" maxlength="2" value="' + esc(s.userInitials) + '" placeholder="HM" style="text-transform:uppercase">') + '<div class="field"><label>Vista previa</label><div class="hint-line" style="height:28px">' + icon("info") + " Se muestra en la barra superior</div></div>" + "</div>" +
      '<div class="row gap-6">' + btn("Guardar perfil", "profile-save", null, { icon: "save", tone: "primary", cls: "is-sm" }) + btn("Abrir en ventana", "profile-open", null, { icon: "user", cls: "is-sm" }) + "</div>" +
      '<div class="callout">' + icon("info") + "<div>El perfil es local y de demostración. No hay cuentas, contraseñas ni inicio de sesión.</div></div></div>";
    var prefs = settingSelect("startRoute", "Pantalla de inicio", "Se abre al hacer clic en el escudo de la marca. Con «Última visitada» se retoma la sección anterior.", [["__last", "Última sección visitada"]].concat(startRoutes)) +
      settingToggle("autosave", "Guardado automático", "Cada cambio de interfaz se guarda al instante en este navegador.", "save") +
      settingToggle("confirmLeave", "Confirmar acciones destructivas", "Pide confirmación interna antes de eliminar tareas, notas, eventos o listas.", "shield") +
      settingToggle("showTooltips", "Ayudas visuales", "Muestra notas contextuales y textos de ayuda en botones de la interfaz.", "info") +
      settingToggle("showPhaseBadges", "Insignias de fase", "Resalta la fase a la que pertenece cada módulo bloqueado.", "layers") +
      settingToggle("clock24", "Formato de 24 horas", "Usa 24 horas en relojes y marcas de tiempo cuando esté disponible.", "clock");
    if (s.startRoute === "portal/panel") { /* default stored route already valid */ }
    return '<div class="settings-layout"><div class="settings-col">' +
      ui.panel({ title: "Perfil del entrenador", icon: "user", sub: "Identidad local de demostración", body: profile }) +
      ui.panel({ title: "Preferencias de la aplicación", icon: "settings", sub: "Se guardan en el navegador", body: prefs }) +
      "</div><div class=\"settings-col\">" +
      ui.panel({ title: "Preferencias activas", icon: "sliders", body: '<dl class="def-list">' +
        "<dt>Perfil</dt><dd>" + esc(s.userName) + "</dd><dt>Rol</dt><dd>" + esc(s.userRole) + "</dd><dt>Inicio</dt><dd>" + esc(s.startRoute === "__last" ? "Última sección visitada" : (startRoutes.filter(function (r) { return r[0] === s.startRoute; })[0] || ["", "Portal · Panel general"])[1]) + "</dd>" +
        "<dt>Guardado automático</dt><dd>" + (s.autosave ? '<span class="tag ok">Activo</span>' : '<span class="tag neutral">Inactivo</span>') + "</dd><dt>Confirmaciones</dt><dd>" + (s.confirmLeave ? '<span class="tag ok">Activas</span>' : '<span class="tag warn">Desactivadas</span>') + "</dd>" +
        "<dt>Ayudas visuales</dt><dd>" + (s.showTooltips ? "Visibles" : "Ocultas") + "</dd><dt>Insignias de fase</dt><dd>" + (s.showPhaseBadges ? "Visibles" : "Ocultas") + "</dd><dt>Reloj</dt><dd>" + (s.clock24 ? "24 horas" : "12 horas") + "</dd></dl>", foot: '<span class="panel-note">' + icon("info") + " Algunas preferencias son visuales y no alteran el comportamiento de Fase 1.</span>" }) +
      ui.callout("Las preferencias se aplican al instante y sobreviven a la recarga. Podés restaurar todo desde <b>Sistema → Datos</b>.", "", "shield") +
      "</div></div>";
  }
  function preferencesToolbar() {
    return '<div class="toolbar-group"><span class="toolbar-label">Configuración</span><span class="tag accent">Perfil y preferencias</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("user") + " " + esc(LPFM.state.settings.userName) + " · " + esc(LPFM.state.settings.userRole) + " · sesión local</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Apariencia", "go", "sistema/apariencia", { icon: "palette", cls: "is-sm" }) + btn("Abrir perfil", "profile-open", null, { icon: "edit", cls: "is-sm" });
  }

  function readProfileFrom(prefix) {
    var s = LPFM.state.settings;
    var name = val(prefix + "-name");
    if (!name) { LPFM.toast("Falta el nombre", "Escribí un nombre visible para el perfil.", "warn"); return false; }
    var initials = val(prefix + "-initials").toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ0-9]/g, "").slice(0, 2);
    s.userName = name.slice(0, 40);
    s.userRole = (val(prefix + "-role") || "Entrenador").slice(0, 30);
    s.userInitials = initials || LPFM.data.initials(s.userName) || "EN";
    return true;
  }
  LPFM.actions["profile-save"] = function () {
    if (!readProfileFrom("profile")) return;
    LPFM.store.save(true);
    LPFM.logActivity("Perfil actualizado", LPFM.state.settings.userName + " · " + LPFM.state.settings.userRole, "user", "info");
    if (LPFM.syncChrome) LPFM.syncChrome();
    reRender();
    LPFM.toast("Perfil guardado", LPFM.state.settings.userName + " · " + LPFM.state.settings.userRole, "ok");
  };
  LPFM.actions["profile-open"] = function () {
    var s = LPFM.state.settings;
    var body = '<div class="form-stack">' +
      '<div class="row gap-10"><span class="avatar is-lg" style="width:44px;height:44px;font-size:14px" id="pm-avatar">' + esc(s.userInitials) + '</span><div class="grow"><b class="fs-12">Perfil de demostración</b><br><span class="fs-10 muted">Sólo se guarda en este navegador.</span></div></div>' +
      '<div class="field-row">' + field("Nombre visible", '<input id="pm-name" class="input" maxlength="40" value="' + esc(s.userName) + '">') + field("Rol", '<input id="pm-role" class="input" maxlength="30" value="' + esc(s.userRole) + '">') + "</div>" +
      field("Iniciales (2)", '<input id="pm-initials" class="input" maxlength="2" value="' + esc(s.userInitials) + '" style="text-transform:uppercase;width:90px">') +
      ui.callout("No hay cuentas reales, correo ni contraseña. El perfil sólo personaliza la barra superior y el menú del entrenador.", "", "info") + "</div>";
    LPFM.modal.open({
      title: "Perfil del entrenador", eyebrow: "Sistema · Sesión local", icon: "user", size: "md", body: body,
      foot: '<span class="spacer"></span><button class="btn" type="button" data-close-modal>Cancelar</button><button class="btn is-primary" type="button" id="pm-save">' + icon("save") + " Guardar perfil</button>",
      onMount: function (api) {
        var b = api.el.querySelector("#pm-save");
        if (b) b.addEventListener("click", function () {
          if (!readProfileFrom("pm")) return;
          LPFM.store.save(true);
          LPFM.logActivity("Perfil actualizado", LPFM.state.settings.userName + " · " + LPFM.state.settings.userRole, "user", "info");
          if (LPFM.syncChrome) LPFM.syncChrome();
          api.close(); reRender(); LPFM.toast("Perfil guardado", LPFM.state.settings.userName, "ok");
        });
      }
    });
  };

  function viewAppearance() {
    var s = LPFM.state.settings;
    var themes = ACCENTS.map(function (a) {
      return '<button class="theme-swatch' + (s.accent === a.id ? " is-active" : "") + '" type="button" data-act="setting-accent" data-arg="' + a.id + '"><span class="ts-colors"><i style="background:' + a.colors[0] + '"></i><i style="background:' + a.colors[1] + '"></i><i style="background:' + a.colors[2] + '"></i></span><span class="ts-name">' + (s.accent === a.id ? icon("check") : "") + esc(a.name) + "</span></button>";
    }).join("");
    var dens = DENSITIES.map(function (d) {
      var lines = "";
      var count = d.id === "compact" ? 5 : d.id === "standard" ? 4 : 3;
      for (var i = 0; i < count; i++) lines += '<i style="height:' + (d.id === "wide" ? 5 : d.id === "standard" ? 4 : 3) + 'px;margin-bottom:' + (d.id === "wide" ? 3 : d.id === "standard" ? 2 : 1) + 'px"></i>';
      return '<button class="density-opt' + (s.density === d.id ? " is-active" : "") + '" type="button" data-act="setting-density" data-arg="' + d.id + '"><span class="do-lines">' + lines + '</span><b>' + esc(d.name) + "</b><span>" + esc(d.desc) + "</span></button>";
    }).join("");
    var left = '<div class="stack">' +
      ui.panel({ title: "Acento de la interfaz", icon: "palette", sub: ACCENTS.filter(function (a) { return a.id === s.accent; })[0].name + " · " + s.accent, body: '<div class="theme-grid">' + themes + "</div>" + '<div class="mt-8">' + ui.callout("El acento celeste es la identidad Renewed. El resto de los temas cambian sólo el color de énfasis, no la estructura.", "", "info") + "</div>" }) +
      ui.panel({ title: "Densidad de la interfaz", icon: "sliders", sub: "DENSIDAD " + s.density.toUpperCase(), body: '<div class="density-grid">' + dens + "</div>" + '<div class="mt-8">' + ui.callout("La densidad compacta está pensada para 1920×1080 al 90% de zoom. Si el texto se ve pequeño, probá <b>Accesibilidad → Escala de texto</b>.", "", "sparkles") + "</div>" }) +
      "</div>";
    var right = '<div class="stack">' +
      ui.panel({ title: "Vista previa de componentes", icon: "eye", sub: "Se actualiza con el tema", body: '<div class="preview-box"><div class="pb-head">' + icon("eye") + 'Muestra de interfaz</div>' +
        '<div class="pill-row mb-8"><span class="tag accent">Acento</span><span class="tag ok">Éxito</span><span class="tag gold">Oro</span><span class="tag warn">Aviso</span><span class="tag bad">Riesgo</span></div>' +
        '<div class="pb-row"><span class="pb-name">Panel general</span><span class="phase-badge phase-1">' + icon("checkCircle") + 'Fase 1</span></div>' +
        '<div class="pb-row"><span class="pb-name">Plantel</span><span class="phase-badge phase-2">' + icon("lock") + 'Fase 2</span></div>' +
        '<div class="pb-row"><span class="pb-name">Competiciones</span><span class="phase-badge phase-4">' + icon("lock") + 'Fase 4</span></div>' +
        '<div class="mt-8">' + ui.progress("Progreso de muestra", 72, "accent", "72%") + "</div>" +
        '<div class="row gap-6 mt-8"><button class="btn is-primary is-sm" type="button" data-act="setting-preview-toast">' + icon("play") + 'Probar botón</button><button class="btn is-sm" type="button" data-act="setting-preview-toast">' + icon("bell") + " Probar aviso</button></div>" +
        "</div>" }) +
      ui.panel({ title: "Restablecer apariencia", icon: "refresh", body: '<div class="fs-10 muted mb-8">Vuelve al acento celeste, densidad compacta y movimiento normal. No borra tareas, notas, eventos ni identidad del club.</div>' + btn("Restablecer apariencia", "setting-reset-appearance", null, { icon: "refresh", cls: "is-sm" }) }) +
      "</div>";
    return '<div class="settings-layout"><div class="settings-col">' + left + '</div><div class="settings-col">' + right + "</div></div>";
  }
  LPFM.actions["setting-preview-toast"] = function () {
    LPFM.toast("Aviso de prueba", "Así se ven los avisos internos con el tema actual.", "ok");
  };
  function appearanceToolbar() {
    var s = LPFM.state.settings;
    return '<div class="toolbar-group"><span class="toolbar-label">Tema</span><span class="tag accent">' + esc(ACCENTS.filter(function (a) { return a.id === s.accent; })[0].name) + '</span><span class="tag neutral">' + esc(s.density) + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("palette") + " Los cambios se aplican y guardan al instante</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Accesibilidad", "go", "sistema/accesibilidad", { icon: "accessibility", cls: "is-sm" }) + btn("Restablecer", "setting-reset-appearance", null, { icon: "refresh", cls: "is-sm" });
  }

  function viewAccessibility() {
    var s = LPFM.state.settings;
    var opts = function (key, list, current) {
      return list.map(function (o) {
        return '<button class="density-opt' + (current === o[0] ? " is-active" : "") + '" type="button" data-act="a11y-set" data-arg="' + key + "|" + o[0] + '"><b>' + esc(o[1]) + "</b><span>" + esc(o[2]) + "</span></button>";
      }).join("");
    };
    var left = '<div class="stack">' +
      ui.panel({ title: "Contraste", icon: "contrast", sub: s.contrast === "high" ? "Alto" : "Normal", body: '<div class="density-grid" style="grid-template-columns:repeat(2,1fr)">' + opts("contrast", [["normal", "Normal", "Superficies de grafito con el contraste estándar de Renewed."], ["high", "Alto", "Fondo negro puro, bordes más claros y texto blanco."]], s.contrast) + "</div>" }) +
      ui.panel({ title: "Escala de texto", icon: "type", sub: s.fontScale === "large" ? "Ampliada" : "Normal", body: '<div class="density-grid" style="grid-template-columns:repeat(2,1fr)">' + opts("fontScale", [["normal", "Normal", "Tamaños base del sistema para 1920×1080."], ["large", "Ampliada", "Aumenta la tipografía y reduce levemente las filas."]], s.fontScale) + "</div>" }) +
      ui.panel({ title: "Movimiento", icon: "activity", sub: s.motion === "reduced" ? "Reducido" : "Normal", body: '<div class="density-grid" style="grid-template-columns:repeat(2,1fr)">' + opts("motion", [["full", "Normal", "Transiciones y animaciones suaves de la interfaz."], ["reduced", "Reducido", "Desactiva animaciones y desplazamientos."]], s.motion) + "</div>" }) +
      "</div>";
    var right = '<div class="stack">' +
      ui.panel({ title: "Foco y teclado", icon: "keyboard", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Foco visible:</b> contorno celeste de 2 px en botones, campos, pestañas y tarjetas activas.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Navegación:</b> Tab y Shift+Tab recorren los controles; Enter y Espacio activan botones.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Escape:</b> cierra la capa superior (menú, panel, buscador o modal).</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Región anunciada:</b> los avisos internos usan aria-live para lectores de pantalla.</span></div>" +
        "</div>" + '<div class="mt-8">' + btn("Ver todos los atajos", "go", "sistema/atajos", { icon: "keyboard", cls: "is-sm" }) + "</div>" }) +
      ui.panel({ title: "Vista previa de accesibilidad", icon: "eye", body: '<div class="preview-box"><div class="pb-head">' + icon("eye") + 'Muestra de texto y foco</div>' +
        '<div class="pb-row"><span class="pb-name">Título de panel</span><span class="fs-10 muted">Texto secundario de ejemplo</span></div>' +
        '<div class="pb-row"><span class="pb-name">Fila compacta</span><span class="tag accent">Etiqueta</span></div>' +
        '<div class="row gap-6 mt-8"><button class="btn is-primary is-sm" type="button" data-act="a11y-sample">' + icon("check") + 'Botón enfocable</button><button class="btn is-sm" type="button" data-act="a11y-sample">' + icon("info") + " Segundo botón</button></div>" +
        "</div>" + '<div class="mt-8">' + ui.progress("Ejemplo de barra", 64, "accent", "64%") + "</div>" }) +
      ui.panel({ title: "Restablecer accesibilidad", icon: "refresh", body: '<div class="fs-10 muted mb-8">Contraste normal, escala normal y movimiento completo.</div>' + btn("Restablecer accesibilidad", "a11y-reset", null, { icon: "refresh", cls: "is-sm" }) }) +
      "</div>";
    return '<div class="settings-layout"><div class="settings-col">' + left + '</div><div class="settings-col">' + right + "</div></div>";
  }
  LPFM.actions["a11y-set"] = function (arg) {
    var parts = String(arg || "").split("|");
    var key = parts[0], value = parts[1];
    if (["contrast", "fontScale", "motion"].indexOf(key) === -1) return;
    var allowed = { contrast: ["normal", "high"], fontScale: ["normal", "large"], motion: ["full", "reduced"] };
    if (allowed[key].indexOf(value) === -1) return;
    setSetting(key, value);
    var names = { contrast: "Contraste", fontScale: "Escala de texto", motion: "Movimiento" };
    LPFM.toast(names[key] + " actualizado", value === "high" ? "Alto contraste activado." : value === "large" ? "Escala ampliada activada." : value === "reduced" ? "Movimiento reducido activado." : "Valor normal restaurado.", "ok");
  };
  LPFM.actions["a11y-sample"] = function () {
    LPFM.toast("Botón de muestra", "El foco y los avisos funcionan con la configuración actual.", "info");
  };
  function a11yToolbar() {
    var s = LPFM.state.settings;
    return '<div class="toolbar-group"><span class="toolbar-label">Accesibilidad</span><span class="tag ' + (s.contrast === "high" ? "ok" : "neutral") + '">Contraste ' + (s.contrast === "high" ? "alto" : "normal") + '</span><span class="tag ' + (s.fontScale === "large" ? "ok" : "neutral") + '">Texto ' + (s.fontScale === "large" ? "ampliado" : "normal") + '</span><span class="tag ' + (s.motion === "reduced" ? "ok" : "neutral") + '">Movimiento ' + (s.motion === "reduced" ? "reducido" : "normal") + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("accessibility") + " Preferencias guardadas en el navegador</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Restablecer", "a11y-reset", null, { icon: "refresh", cls: "is-sm" });
  }

  function exportConfig() {
    var data = JSON.stringify(LPFM.state, null, 2);
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0");
    if (LPFM.download("lpfm-2027-renewed-config-" + stamp + ".json", data, "application/json;charset=utf-8")) {
      LPFM.logActivity("Configuración exportada", "Archivo JSON local · " + LPFM.data.formatBytes(data.length), "export", "ok");
      LPFM.toast("Configuración exportada", "Se descargó el archivo JSON con todo el estado local.", "ok");
      if (LPFM.currentRoute === "sistema/datos") reRender();
    }
  }

  function applyImportedState(parsed) {
    var base = LPFM.store.seed();
    var next = u.deepMerge(base, parsed);
    next.settings = u.deepMerge(base.settings, parsed.settings || {});
    next.ui = u.deepMerge(base.ui, parsed.ui || {});
    next.meta = u.deepMerge(base.meta, parsed.meta || {});
    next.meta.lastVisit = Date.now();
    if (!Array.isArray(next.ui.tasks)) next.ui.tasks = base.ui.tasks;
    if (!Array.isArray(next.ui.notes)) next.ui.notes = base.ui.notes;
    if (!Array.isArray(next.ui.calEvents)) next.ui.calEvents = base.ui.calEvents;
    if (!Array.isArray(next.ui.lists)) next.ui.lists = base.ui.lists;
    if (!Array.isArray(next.ui.activity)) next.ui.activity = base.ui.activity;
    LPFM.state = next;
    LPFM.store.save(true);
    LPFM.store.apply();
    LPFM.viewState = {};
    if (LPFM.syncChrome) LPFM.syncChrome();
    reRender();
  }

  LPFM.actions["data-import"] = function () {
    var body = '<div class="form-stack">' +
      ui.callout("Importar reemplaza <b>toda la configuración actual</b> (apariencia, tareas, notas, calendario, listas, identidad del club y perfil) por el contenido del archivo JSON exportado por Renewed.", "", "warn") +
      '<div class="field"><label>Archivo de configuración (.json)</label><input id="import-file" class="input" type="file" accept="application/json,.json"></div>' +
      '<div class="hint-line">' + icon("shield") + " El archivo se lee en este equipo. No se envía a ningún servidor.</div>" +
      '<div id="import-error" class="callout is-bad" style="display:none"></div>' +
      "</div>";
    LPFM.modal.open({
      title: "Importar configuración", eyebrow: "Sistema · Datos locales", icon: "import", size: "md", body: body,
      foot: '<span class="foot-note">Formato: JSON exportado por esta aplicación.</span><span class="spacer"></span><button class="btn" type="button" data-close-modal>Cancelar</button><button class="btn is-primary" type="button" id="import-choose">' + icon("import") + " Elegir archivo e importar</button>",
      onMount: function (api) {
        var btn = api.el.querySelector("#import-choose");
        var input = api.el.querySelector("#import-file");
        var err = api.el.querySelector("#import-error");
        var showErr = function (msg) { if (err) { err.style.display = "flex"; err.innerHTML = icon("xCircle") + "<div>" + esc(msg) + "</div>"; } };
        if (btn && input) btn.addEventListener("click", function () { input.click(); });
        if (input) input.addEventListener("change", function () {
          var file = input.files && input.files[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) { showErr("El archivo supera los 2 MB permitidos para una configuración de interfaz."); input.value = ""; return; }
          var reader = new FileReader();
          reader.onerror = function () { showErr("No se pudo leer el archivo. Probá nuevamente."); input.value = ""; };
          reader.onload = function () {
            var parsed;
            try { parsed = JSON.parse(String(reader.result || "")); } catch (e) { showErr("El archivo no es un JSON válido."); input.value = ""; return; }
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !parsed.settings || !parsed.ui) { showErr("El JSON no parece una configuración de LPF Manager 2027 Renewed: faltan las secciones settings y ui."); input.value = ""; return; }
            var snapshot = parsed;
            api.close();
            LPFM.modal.confirm({
              title: "Reemplazar configuración", message: "Se importará «" + file.name + "» y se reemplazará todo el estado local actual. Esta acción no se puede deshacer.", tone: "warn", confirmLabel: "Importar y reemplazar", icon: "import",
              onConfirm: function () {
                try {
                  applyImportedState(snapshot);
                  LPFM.logActivity("Configuración importada", file.name, "import", "ok");
                  LPFM.toast("Configuración importada", "Se aplicaron los datos de " + file.name + ".", "ok");
                } catch (e) {
                  LPFM.toast("No se pudo importar", "El archivo tiene una estructura incompatible.", "bad");
                }
              }
            });
          };
          reader.readAsText(file);
        });
      }
    });
  };
  LPFM.actions["data-copy-summary"] = function () {
    var s = LPFM.state, tc = LPFM.data.taskCounts();
    var txt = "LPF Manager 2027 Renewed · Resumen de configuración\n" +
      "Club: " + s.ui.club.name + " (" + s.ui.club.short + ")\n" +
      "Perfil: " + s.settings.userName + " · " + s.settings.userRole + "\n" +
      "Acento: " + s.settings.accent + " · Densidad: " + s.settings.density + " · Contraste: " + s.settings.contrast + "\n" +
      "Tareas: " + tc.total + " (" + (tc.total - tc.done) + " abiertas) · Notas: " + s.ui.notes.length + " · Eventos: " + s.ui.calEvents.length + " · Listas: " + s.ui.lists.length + "\n" +
      "Tamaño: " + LPFM.data.formatBytes(LPFM.store.estimateSize());
    LPFM.copyText(txt);
  };
  LPFM.actions["data-reset"] = function () {
    LPFM.modal.confirm({
      title: "Restablecer toda la configuración", message: "Se borrarán todas las tareas, notas, eventos, listas, ajustes, perfil, identidad editada y registro de actividad. La aplicación vuelve a su estado inicial de demostración.", tone: "bad", confirmLabel: "Borrar todo y restablecer", icon: "trash",
      onConfirm: function () {
        LPFM.store.reset();
        LPFM.viewState = {};
        LPFM.filters = {};
        LPFM.tabState = {};
        if (LPFM.syncChrome) LPFM.syncChrome();
        reRender();
        LPFM.toast("Configuración restablecida", "La aplicación volvió a su estado inicial.", "ok");
      }
    });
  };
  LPFM.actions["data-save-now"] = function () {
    var ok = LPFM.store.save(false);
    reRender();
    LPFM.toast(ok ? "Configuración guardada" : "Guardado en memoria", ok ? "El estado local quedó escrito en el navegador." : "El navegador bloqueó localStorage; los cambios viven sólo en esta pestaña.", ok ? "ok" : "warn");
  };
  LPFM.actions["data-clear-activity"] = function () { LPFM.actions["act-clear"](); };

  function viewData() {
    var s = LPFM.state, bytes = LPFM.store.estimateSize();
    var pct = Math.min(100, Math.max(2, bytes / (5 * 1024 * 1024) * 100));
    var tc = LPFM.data.taskCounts();
    var left = '<div class="stack">' +
      ui.panel({ title: "Almacenamiento local", icon: "database", sub: LPFM.store.available() ? "localStorage disponible" : "Sólo memoria", body:
        '<dl class="def-list"><dt>Clave</dt><dd class="num">' + esc(LPFM.STORAGE_KEY) + '</dd><dt>Estado</dt><dd>' + (LPFM.store.available() ? '<span class="tag ok">Guardando en el navegador</span>' : '<span class="tag warn">Sólo en memoria</span>') + '</dd><dt>Tamaño usado</dt><dd class="num">' + esc(LPFM.data.formatBytes(bytes)) + ' <span class="dim">de ~5 MB</span></dd><dt>Último guardado</dt><dd>' + esc(LPFM.lastSaved ? u.friendlyStamp(LPFM.lastSaved) : "Sin guardados en esta sesión") + '</dd><dt>Visitas</dt><dd class="num">' + esc(String(s.meta.visits)) + '</dd><dt>Versión del formato</dt><dd class="num">v' + esc(String(s.version || 1)) + "</dd></dl>" +
        '<div class="storage-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div><div class="row-between fs-9 muted"><span>Uso estimado del espacio local</span><span class="num">' + pct.toFixed(1) + '%</span></div>' +
        '<div class="mt-8">' + btn("Guardar ahora", "data-save-now", null, { icon: "save", cls: "is-sm is-soft" }) + "</div>" }) +
      ui.panel({ title: "Contenido de la configuración", icon: "clipboard", sub: "Todo local", body: '<div class="metric-strip" style="grid-template-columns:repeat(4,1fr)">' +
        '<div class="metric-box"><span class="mb-label">Tareas</span><span class="mb-value">' + tc.total + '</span><span class="mb-sub">' + (tc.total - tc.done) + ' abiertas</span></div>' +
        '<div class="metric-box"><span class="mb-label">Notas</span><span class="mb-value">' + s.ui.notes.length + '</span><span class="mb-sub">del club</span></div>' +
        '<div class="metric-box"><span class="mb-label">Eventos</span><span class="mb-value">' + s.ui.calEvents.length + '</span><span class="mb-sub">calendario local</span></div>' +
        '<div class="metric-box"><span class="mb-label">Listas</span><span class="mb-value">' + s.ui.lists.length + '</span><span class="mb-sub">sin jugadores</span></div></div>' +
        '<div class="mt-8">' + btn("Copiar resumen", "data-copy-summary", null, { icon: "copy", cls: "is-sm" }) + "</div>" }) +
      "</div>";
    var right = '<div class="stack">' +
      ui.panel({ title: "Copia de seguridad", icon: "export", body:
        '<div class="insight-list mb-8"><div class="insight-row">' + icon("export") + "<span><b>Exportar:</b> descarga un archivo JSON con apariencia, perfil, tareas, notas, calendario, listas, actividad e identidad del club.</span></div><div class=\"insight-row\">" + icon("import") + "<span><b>Importar:</b> reemplaza el estado actual por el de un archivo exportado por esta aplicación.</span></div></div>" +
        '<div class="row gap-6">' + btn("Exportar JSON", "export-data", null, { icon: "export", tone: "primary", cls: "is-sm" }) + btn("Importar JSON", "data-import", null, { icon: "import", cls: "is-sm" }) + "</div>" }) +
      ui.panel({ title: "Zona de riesgo", icon: "alert", cls: "is-gold", body: '<div class="fs-10 muted mb-8">Restablecer borra <b>todo</b> el estado local y devuelve la aplicación a su configuración inicial de demostración. Exportá primero si querés conservar tus datos.</div>' +
        '<div class="row gap-6">' + btn("Limpiar actividad", "data-clear-activity", null, { icon: "trash", cls: "is-sm" }) + btn("Restablecer todo", "data-reset", null, { icon: "trash", tone: "danger", cls: "is-sm" }) + "</div>" }) +
      ui.callout("Si abrís el archivo HTML directamente, algunos navegadores bloquean localStorage. En ese caso la aplicación sigue funcionando en memoria y lo indica aquí.", "", "shield") +
      "</div>";
    return '<div class="settings-layout"><div class="settings-col">' + left + '</div><div class="settings-col">' + right + "</div></div>";
  }
  function dataToolbar() {
    return '<div class="toolbar-group"><span class="toolbar-label">Datos</span><span class="tag ' + (LPFM.store.available() ? "ok" : "warn") + '">' + (LPFM.store.available() ? "localStorage" : "memoria") + '</span><span class="tag neutral">' + esc(LPFM.data.formatBytes(LPFM.store.estimateSize())) + "</span></div>" +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("shield") + " Nada sale de este equipo · sin servidores ni cuentas</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Importar", "data-import", null, { icon: "import", cls: "is-sm" }) + btn("Exportar", "export-data", null, { icon: "export", cls: "is-sm is-primary" });
  }

  var SHORTCUTS = [
    { keys: ["/"], label: "Abrir el buscador global" },
    { keys: ["Ctrl", "K"], label: "Abrir el buscador global (alternativa)" },
    { keys: ["F1"], label: "Abrir ayuda y atajos" },
    { keys: ["Mayús", "N"], label: "Abrir el centro de notificaciones" },
    { keys: ["Esc"], label: "Cerrar la capa superior abierta" },
    { keys: ["Alt", "1…8"], label: "Saltar a una categoría principal" },
    { keys: ["↑", "↓"], label: "Recorrer resultados del buscador" },
    { keys: ["Enter"], label: "Abrir el resultado seleccionado" },
    { keys: ["Tab"], label: "Avanzar al siguiente control enfocable" },
    { keys: ["Mayús", "Tab"], label: "Retroceder al control anterior" }
  ];
  function shortcutsGrid() {
    return '<div class="shortcut-grid">' + SHORTCUTS.map(function (s) {
      return '<div class="shortcut-row"><span>' + esc(s.label) + '</span><span class="keys">' + s.keys.map(function (k) { return '<span class="kbd">' + esc(k) + "</span>"; }).join("") + "</span></div>";
    }).join("") + "</div>";
  }
  function viewShortcuts() {
    return '<div class="module-shell">' +
      '<div class="module-hero"><span class="mh-icon">' + icon("keyboard") + '</span><div class="mh-body"><div class="mh-title">Atajos de teclado ' + ui.phaseBadge(1, true) + '</div><div class="mh-desc">Todos los atajos listados están activos en esta entrega. Funcionan cuando el foco no está escribiendo en un campo de texto, salvo Escape.</div></div><div class="mh-actions">' + btn("Abrir ayuda", "open-help", null, { icon: "help", cls: "is-sm" }) + btn("Probar buscador", "open-search", null, { icon: "search", cls: "is-sm is-primary" }) + "</div></div>" +
      '<div class="split-60">' + ui.panel({ title: "Lista completa de atajos", icon: "keyboard", sub: SHORTCUTS.length + " atajos activos", body: shortcutsGrid() }) +
      '<div class="stack">' + ui.panel({ title: "Cómo funcionan", icon: "info", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("checkCircle") + "<span>Los atajos de una sola tecla (como <b>/</b>) se ignoran mientras escribís en un campo.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Alt+1…8</b> recorre las ocho categorías en el orden de la barra superior.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span><b>Escape</b> cierra primero el modal, luego el buscador o panel, y por último el menú flotante.</span></div>" +
        '<div class="insight-row">' + icon("checkCircle") + "<span>El buscador se maneja con flechas y Enter; Escape cierra y devuelve el foco.</span></div>" +
        "</div>" }) + ui.callout("No hay atajos ocultos ni combinaciones para simular partidos o avanzar el calendario.", "", "lock") + "</div></div></div>";
  }
  function shortcutsToolbar() {
    return '<div class="toolbar-group"><span class="toolbar-label">Teclado</span><span class="tag accent">' + SHORTCUTS.length + ' atajos</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("keyboard") + " Activos en toda la aplicación</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Abrir ayuda (F1)", "open-help", null, { icon: "help", cls: "is-sm" });
  }

  function navSistema() {
    return {
      id: "sistema", label: "Sistema", icon: "settings",
      desc: "Perfil, apariencia, accesibilidad, datos, atajos y hoja de ruta.",
      sections: [
        {
          id: "preferencias", label: "Preferencias", icon: "settings", phase: 1,
          context: "Perfil local, pantalla de inicio y comportamiento de la interfaz",
          actions: [
            { label: "Abrir perfil", icon: "user", act: "profile-open", tone: "soft" },
            { label: "Guardar perfil", icon: "save", act: "profile-save", tone: "primary" }
          ],
          toolbar: preferencesToolbar, render: viewPreferences, mount: function (root) {
            ["profile-name", "profile-role", "profile-initials"].forEach(function (id) {
              var el = root.querySelector("#" + id);
              if (!el) return;
              el.addEventListener("input", function () {
                var name = val("profile-name") || "Sin nombre";
                var role = val("profile-role") || "Sin rol";
                var initials = (val("profile-initials") || LPFM.data.initials(name) || "EN").toUpperCase().slice(0, 2);
                var np = root.querySelector("#profile-name-preview"), rp = root.querySelector("#profile-role-preview"), av = root.querySelector("#profile-avatar-preview");
                if (np) np.textContent = name;
                if (rp) rp.textContent = role + " · " + club().name;
                if (av) av.textContent = initials;
              });
            });
            settingsMount(root);
          }
        },
        {
          id: "apariencia", label: "Apariencia", icon: "palette", phase: 1,
          context: "Acento, densidad y vista previa de componentes · cambios persistentes",
          actions: [
            { label: "Restablecer", icon: "refresh", act: "setting-reset-appearance", tone: "soft" },
            { label: "Accesibilidad", icon: "accessibility", act: "go", arg: "sistema/accesibilidad" }
          ],
          toolbar: appearanceToolbar, render: viewAppearance
        },
        {
          id: "accesibilidad", label: "Accesibilidad", icon: "accessibility", phase: 1,
          context: "Contraste alto, escala de texto ampliada y movimiento reducido",
          actions: [
            { label: "Restablecer", icon: "refresh", act: "a11y-reset", tone: "soft" },
            { label: "Ver atajos", icon: "keyboard", act: "go", arg: "sistema/atajos" }
          ],
          toolbar: a11yToolbar, render: viewAccessibility
        },
        {
          id: "datos", label: "Datos", icon: "database", phase: 1,
          context: "Almacenamiento local, copia de seguridad JSON y restablecimiento",
          actions: [
            { label: "Importar JSON", icon: "import", act: "data-import", tone: "soft" },
            { label: "Exportar JSON", icon: "export", act: "export-data", tone: "primary" }
          ],
          toolbar: dataToolbar, render: viewData
        },
        {
          id: "atajos", label: "Atajos", icon: "keyboard", phase: 1,
          context: "Teclas activas para navegar, buscar y cerrar capas",
          actions: [
            { label: "Probar buscador", icon: "search", act: "open-search", tone: "soft" },
            { label: "Abrir ayuda", icon: "help", act: "open-help", tone: "primary" }
          ],
          toolbar: shortcutsToolbar, render: viewShortcuts
        },
        {
          id: "acerca", label: "Acerca del proyecto", icon: "route", phase: 1,
          context: "Identidad Renewed, alcance de la Fase 1 y hoja de ruta completa",
          tabs: [{ id: "proyecto", label: "Proyecto" }, { id: "fases", label: "Fases" }, { id: "tecnico", label: "Técnico" }],
          actions: [
            { label: "Exportar configuración", icon: "export", act: "export-data", tone: "soft" },
            { label: "Ayuda y atajos", icon: "help", act: "open-help" }
          ],
          toolbar: aboutToolbar, render: viewAbout
        }
      ]
    };
  }

  function viewAbout(ctx) {
    var tab = ctx.tab || "proyecto";
    var total = countSections();
    var hero = '<div class="about-hero"><span class="mh-icon" style="display:grid;place-items:center;width:46px;height:46px;border-radius:4px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent-line)">' + icon("sparkles") + '</span><div class="ah-body"><span class="ah-title">LPF Manager 2027 Renewed</span><span class="ah-sub">Interfaz de gestión de fútbol · identidad propia, local y sin dependencias externas.</span><span class="ah-version">Versión ' + esc(LPFM.VERSION) + " · build " + esc(LPFM.BUILD) + " · Fase " + LPFM.PHASE + "</span></div>" +
      '<div class="cb-actions">' + ui.phaseBadge(1, true) + btn("Hoja de ruta", "tab", "sistema/acerca|fases", { icon: "route", cls: "is-sm" }) + "</div></div>";

    if (tab === "fases") {
      var phases = [1, 2, 3, 4, 5].map(function (n) {
        var p = LPFM.phases[n];
        var label = n === 1 ? "En desarrollo" : "Planificada";
        return '<div class="roadmap-row"><span class="rm-badge">' + ui.phaseBadge(n, true) + '</span><span class="rm-body"><span class="rm-title">' + esc(p.name) + ' <span class="tag ' + (n === 1 ? "ok" : "neutral") + '">' + label + '</span></span><span class="rm-desc">' + esc(p.desc) + "</span></span></div>";
      }).join("");
      var phaseCounts = [1, 2, 3, 4, 5].map(function (n) {
        var count = 0, open = 0;
        LPFM.NAV.forEach(function (c) { c.sections.forEach(function (s) { if (s.phase === n) count++; if (s.phase === 1) open++; }); });
        if (n === 1) count = open;
        return { n: n, count: count };
      });
      var max = Math.max.apply(null, phaseCounts.map(function (p) { return p.count; }).concat([1]));
      var phaseBars = phaseCounts.map(function (p) {
        return ui.progress("Fase " + p.n + " · " + LPFM.phases[p.n].name, Math.round(p.count / max * 100), p.n === 1 ? "ok" : "gold", String(p.count));
      }).join("");
      var catRows = LPFM.NAV.map(function (c) {
        var active = c.sections.filter(function (s) { return s.phase === 1; }).length;
        return "<tr><td class=\"name\"><span class=\"team-crest-row\">" + icon(c.icon) + "<b>" + esc(c.label) + "</b></span></td><td class=\"num\">" + c.sections.length + "</td><td class=\"num\">" + active + "</td><td class=\"num\">" + (c.sections.length - active) + "</td><td>" + esc([2, 3, 4].filter(function (n) { return c.sections.some(function (s) { return s.phase === n; }); }).map(function (n) { return "F" + n; }).join(" · ")) + "</td></tr>";
      }).join("");
      return '<div class="module-shell">' + hero +
        '<div class="split-60">' + ui.panel({ title: "Las cinco fases", icon: "route", sub: "Hoja de ruta del proyecto", body: '<div class="roadmap-list">' + phases + "</div>" }) +
        '<div class="stack">' + ui.panel({ title: "Subsecciones por fase", icon: "layers", sub: total + " en total", body: '<div class="bar-list">' + phaseBars + "</div>" }) + ui.callout("La Fase 1 entrega la interfaz completa. Los módulos deportivos se muestran bloqueados y explican en qué fase se habilitan.", "", "info") + "</div></div>" +
        ui.panel({ title: "Cobertura por categoría", icon: "grid", body: ui.table([{ label: "Categoría", width: "34%" }, { label: "Subsecciones", cls: "num", width: "14%" }, { label: "Fase 1", cls: "num", width: "12%" }, { label: "Bloqueadas", cls: "num", width: "14%" }, { label: "Fases futuras" }], catRows), bodyCls: "is-flush" }) + "</div>";
    }

    if (tab === "tecnico") {
      return '<div class="module-shell">' + hero +
        '<div class="split-60">' + ui.panel({ title: "Arquitectura local", icon: "database", body: '<div class="insight-list">' +
          '<div class="insight-row">' + icon("checkCircle") + "<span><b>HTML, CSS y JavaScript sin framework.</b> Los scripts se cargan en orden clásico para funcionar con <b>file://</b>.</span></div>" +
          '<div class="insight-row">' + icon("checkCircle") + "<span><b>Sin dependencias externas:</b> no hay fuentes, imágenes, CDN ni llamadas de red.</span></div>" +
          '<div class="insight-row">' + icon("checkCircle") + "<span><b>Estado local:</b> localStorage con clave <span class=\"num\">" + esc(LPFM.STORAGE_KEY) + "</span> y reserva en memoria si el navegador lo bloquea.</span></div>" +
          '<div class="insight-row">' + icon("checkCircle") + "<span><b>NAV declarativo:</b> rutas <span class=\"num\">#/categoria/subseccion</span> con 8 categorías y 52 subsecciones.</span></div>" +
          '<div class="insight-row">' + icon("checkCircle") + "<span><b>Acciones delegadas:</b> los botones usan data-act y un registro central; el bus global usa data-filter-key.</span></div>" +
          "</div>" }) +
        '<div class="stack">' + ui.panel({ title: "Ficha técnica", icon: "clipboard", body: '<dl class="def-list"><dt>Nombre</dt><dd>LPF Manager 2027 Renewed</dd><dt>Versión</dt><dd class="num">' + esc(LPFM.VERSION) + " (" + esc(LPFM.BUILD) + ")</dd><dt>Fase</dt><dd>1 · Interfaz y menú</dd><dt>Categorías</dt><dd>8</dd><dt>Subsecciones</dt><dd>" + total + '</dd><dt>Almacenamiento</dt><dd><span class="num">localStorage</span></dd><dt>Dependencias</dt><dd>Ninguna</dd><dt>Idioma</dt><dd>Español (es-AR)</dd></dl>' }) +
        ui.callout("Proyecto nuevo desde cero. No reutiliza código, bases de datos, diseños ni componentes de proyectos anteriores.", "", "shield") + "</div></div>" +
        ui.panel({ title: "Archivos de la entrega", icon: "file", body: ui.table([{ label: "Archivo", width: "34%" }, { label: "Rol" }, { label: "Tipo", width: "16%" }],
          [["LPF_MANAGER_2027_RENEWED_MENU.html", "Documento de entrada, shell y capas de superposición", "HTML"],
           ["assets/css/tokens.css", "Tokens de color, tipografía, métricas, temas y densidades", "CSS"],
           ["assets/css/base.css", "Rejilla de escritorio, barra superior, subnavegación, encabezado y estado", "CSS"],
           ["assets/css/components.css", "Botones, formularios, paneles, tablas, modales, menús y avisos", "CSS"],
           ["assets/css/views.css", "Estilos de las vistas funcionales y módulos", "CSS"],
           ["assets/js/core.js", "Utilidades, iconos, estado, persistencia, modales y componentes", "JS"],
           ["assets/js/views.js", "Registro NAV, 52 vistas, acciones y configuración", "JS"],
           ["assets/js/app.js", "Router, barra superior, buscador, notificaciones y arranque", "JS"]].map(function (r) { return "<tr><td class=\"num\">" + esc(r[0]) + "</td><td class=\"muted\">" + esc(r[1]) + "</td><td><span class=\"tag neutral\">" + esc(r[2]) + "</span></td></tr>"; })), bodyCls: "is-flush" }) + "</div>";
    }

    var incl = [
      "Interfaz completa: 8 categorías, 52 subsecciones y rutas propias.",
      "Buscador global con teclado, notificaciones internas y ayuda.",
      "Portal funcional: panel, bandeja, noticias, calendario, tareas y actividad.",
      "Pizarra táctica, planificador semanal, listas, identidad del club y notas.",
      "Sistema: preferencias, apariencia, accesibilidad, datos, atajos y hoja de ruta.",
      "Modales, menús, avisos internos y estados vacíos honestos."
    ];
    var excl = [
      "Jugadores, plantillas, fichas, atributos o contratos.",
      "Equipos reales, estadísticas, clasificaciones o competiciones.",
      "Mercado de pases, ofertas, negociaciones o presupuesto real.",
      "Partidos, resultados, simulador, motor de partido o avance de calendario."
    ];
    var list = function (arr, ic, cls) { return arr.map(function (t) { return '<div class="insight-row ' + (cls || "") + '">' + icon(ic) + "<span>" + esc(t) + "</span></div>"; }).join(""); };
    return '<div class="module-shell">' + hero +
      '<div class="split-half">' + ui.panel({ title: "Qué incluye la Fase 1", icon: "checkCircle", body: '<div class="insight-list">' + list(incl, "checkCircle") + "</div>" }) +
      ui.panel({ title: "Qué queda fuera de la Fase 1", icon: "lock", cls: "is-gold", body: '<div class="insight-list">' + list(excl, "lock") + "</div>" }) + "</div>" +
      '<div class="split-60">' + ui.panel({ title: "Identidad Renewed", icon: "palette", body: '<div class="insight-list">' +
        '<div class="insight-row">' + icon("palette") + "<span><b>Grafito, celeste y oro.</b> Superficies profundas, bordes finos y acentos medidos; verde reservado a la acción principal.</span></div>" +
        '<div class="insight-row">' + icon("type") + "<span><b>Segoe UI y Consolas.</b> Texto compacto, cifras tabulares y radios de 3 píxeles.</span></div>" +
        '<div class="insight-row">' + icon("layers") + "<span><b>Inspiración estructural.</b> Se analizó la referencia HTML para adoptar la densidad y la jerarquía de capas, con identidad y código completamente nuevos.</span></div>" +
        "</div>" }) +
        '<div class="stack">' + ui.panel({ title: "Estado del proyecto", icon: "flag", body: '<div class="bar-list">' + ui.progress("Interfaz y menú · Fase 1", 100, "ok", "Completa") + ui.progress("Datos y plantillas · Fase 2", 0, "gold", "Pendiente") + ui.progress("Simulación · Fase 3", 0, "gold", "Pendiente") + ui.progress("Mercado y competición · Fase 4", 0, "gold", "Pendiente") + ui.progress("Pulido y equilibrio · Fase 5", 0, "gold", "Pendiente") + "</div>" }) + ui.callout("La acción <b>Continuar</b> de la barra superior no simula nada: explica que el avance pertenece a la Fase 3.", "", "info") + "</div></div></div>";
  }
  function aboutToolbar(ctx) {
    var tab = ctx.tab || "proyecto";
    return '<div class="toolbar-group"><span class="toolbar-label">Sección</span><span class="tag accent">' + (tab === "fases" ? "Fases" : tab === "tecnico" ? "Técnico" : "Proyecto") + '</span></div>' +
      '<div class="toolbar-sep"></div><div class="toolbar-group toolbar-note">' + icon("sparkles") + " LPF Manager 2027 Renewed · v" + esc(LPFM.VERSION) + " · build " + esc(LPFM.BUILD) + "</div>" +
      '<span class="toolbar-spacer"></span>' + btn("Atajos", "go", "sistema/atajos", { icon: "keyboard", cls: "is-sm" }) + btn("Ayuda", "open-help", null, { icon: "help", cls: "is-sm" });
  }

  /* ============================================================
     REGISTRO FINAL DE NAVEGACIÓN · 8 CATEGORÍAS · 52 SUBSECCIONES
     ============================================================ */
  LPFM.NAV.length = 0;
  [
    navPortal(), navPlantel(), navTacticas(), navReclutamiento(),
    navEntrenamiento(), navClub(), navCompeticiones(), navSistema()
  ].forEach(function (cat) { LPFM.NAV.push(cat); });

  LPFM.findCategory = function (catId) {
    return LPFM.NAV.filter(function (c) { return c.id === catId; })[0] || null;
  };
  LPFM.findSection = function (catId, secId) {
    var c = LPFM.findCategory(catId);
    if (!c) return null;
    var s = c.sections.filter(function (x) { return x.id === secId; })[0] || null;
    return s ? { category: c, section: s, route: c.id + "/" + s.id } : null;
  };
})();
