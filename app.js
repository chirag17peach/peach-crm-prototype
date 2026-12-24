/* Peach CRM prototype. Static, no build step, no server. Everything renders from data.js in the browser. */
(function () {
  "use strict";
  const D = window.PEACH;
  const $ = (s, el) => (el || document).querySelector(s);

  /* ------------------------------------------------------------------ state */
  const state = {
    role: localStorage.getItem("peachcrm.role") || "partner",
    boardMode: localStorage.getItem("peachcrm.board") || "board",
    ask: []
  };
  if (!D.ROLES[state.role]) state.role = "partner";
  const role = () => D.ROLES[state.role];
  const me = () => D.TEAM.find(t => t.id === role().who);
  const canMoney = () => role().money;

  /* ------------------------------------------------------------------ dates */
  const TZ = "America/Moncton";
  const TODAY = new Date(D.TODAY + "T12:00:00-04:00");
  const parse = d => (d.length === 10 ? new Date(d + "T12:00:00-04:00") : new Date(d));
  const dayStart = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
  const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / 86400000);
  const daysAgo = d => daysBetween(parse(d), TODAY);
  const daysUntil = d => daysBetween(TODAY, parse(d));
  const isPast = d => parse(d) <= new Date(D.TODAY + "T23:59:59-04:00");
  const fmtDate = (d, withYear) => parse(d).toLocaleDateString("en-CA", Object.assign({ month: "short", day: "numeric", timeZone: TZ }, withYear ? { year: "numeric" } : {}));
  const fmtTime = d => parse(d).toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit", timeZone: TZ });
  const fmtWeekday = d => parse(d).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", timeZone: TZ });
  function rel(d) {
    const n = daysAgo(d);
    if (n === 0) return "today";
    if (n === 1) return "yesterday";
    if (n === -1) return "tomorrow";
    if (n > 1) return n + " days ago";
    return "in " + (-n) + " days";
  }
  function when(d) {
    const n = daysAgo(d);
    if (n === 0) return "Today, " + fmtTime(d);
    if (n === 1) return "Yesterday, " + fmtTime(d);
    if (n === -1) return "Tomorrow, " + fmtTime(d);
    if (n < 0) return fmtWeekday(d) + ", " + fmtTime(d);
    if (n < 7) return fmtWeekday(d);
    return fmtDate(d, parse(d).getFullYear() !== TODAY.getFullYear());
  }

  /* ------------------------------------------------------------------ format */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  const money = n => "$" + Math.round(n).toLocaleString("en-CA");
  const moneyK = n => (n >= 1000 ? "$" + (Math.round(n / 100) / 10).toLocaleString("en-CA") + "k" : money(n));
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const plural = (n, one, many) => n + " " + (n === 1 ? one : (many || one + "s"));
  const initials = name => name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const langTag = l => `<span class="lang" title="${l === "fr" ? "French" : l === "bi" ? "Bilingual" : "English"}">${l === "bi" ? "EN·FR" : l.toUpperCase()}</span>`;

  /* ------------------------------------------------------------------ lookups */
  const byId = (arr, id) => arr.find(x => x.id === id);
  const company = id => byId(D.COMPANIES, id);
  const contact = id => byId(D.CONTACTS, id);
  const deal = id => byId(D.DEALS, id);
  const person = id => byId(D.TEAM, id);
  const stage = id => byId(D.STAGES, id);
  const CLOSED = ["won", "lost", "no_answer"];
  const isOpen = d => !CLOSED.includes(d.stage) && !d.spam;
  const openDeals = () => D.DEALS.filter(isOpen);
  const companyDeals = cid => D.DEALS.filter(d => d.company === cid);
  const companyContacts = cid => D.CONTACTS.filter(c => c.company === cid);
  const companyActivities = cid => D.ACTIVITIES.filter(a => a.company === cid).sort((a, b) => parse(b.at) - parse(a.at));
  const dealActivities = did => D.ACTIVITIES.filter(a => a.deal === did).sort((a, b) => parse(b.at) - parse(a.at));
  const CONTACT_TYPES = ["form", "email_in", "email_out", "call", "meeting", "sms", "quote_sent", "quote_signed"];
  function lastContact(cid) {
    return companyActivities(cid).find(a => CONTACT_TYPES.includes(a.type) && isPast(a.at)) || null;
  }
  function nextMeeting(cid) {
    return D.ACTIVITIES.filter(a => a.company === cid && a.type === "meeting" && !isPast(a.at)).sort((a, b) => parse(a.at) - parse(b.at))[0] || null;
  }
  const mine = c => c.owner === me().id;
  const myCompanies = () => D.COMPANIES.filter(mine);
  const visibleCompanies = () => D.COMPANIES.filter(c => !c.spam);
  const who = id => { const p = person(id); if (p) return p; const c = contact(id); if (c) return { name: c.name, first: c.name.split(" ")[0], kind: "client" }; return { name: "Automation", first: "Automation", kind: "auto" }; };

  /* Account health flags, computed from the data the connections already feed. */
  function flags(c) {
    const out = [];
    if (c.hours && c.hours.budget) {
      const p = pct(c.hours.used, c.hours.budget);
      if (p >= 100) out.push({ k: "hours", level: "bad", text: `Hours over budget (${c.hours.used} of ${c.hours.budget})` });
      else if (p >= 85) out.push({ k: "hours", level: "warn", text: `Hours at ${p}% of budget` });
    }
    if (c.ads && c.ads.plan) {
      const p = pct(c.ads.spent, c.ads.plan);
      if (p < 85) out.push({ k: "ads", level: "warn", text: `Ad spend ${100 - p}% under plan` });
      else if (p > 110) out.push({ k: "ads", level: "bad", text: `Ad spend ${p - 100}% over plan` });
    }
    if (c.retainer) {
      const n = daysUntil(c.retainer.renews);
      if (n <= 60) out.push({ k: "renewal", level: n <= 30 ? "bad" : "warn", text: `Retainer renews in ${n} days` });
    }
    const lc = lastContact(c.id);
    const quietDays = lc ? daysAgo(lc.at) : 999;
    const quietText = quietDays === 999 ? "no contact recorded" : `${quietDays} days`;
    if ((c.status === "active" || c.status === "retainer") && quietDays > 30) out.push({ k: "quiet", level: "warn", text: quietDays === 999 ? "No contact recorded" : `No contact in ${quietDays} days` });
    if (c.status === "past" && quietDays > 90) out.push({ k: "quiet", level: "info", text: `Past client, ${quietText === "no contact recorded" ? quietText : "quiet " + quietText}` });
    if (canMoney()) {
      const od = D.INVOICES.filter(i => i.company === c.id && i.status === "overdue");
      if (od.length) out.push({ k: "invoice", level: "bad", text: `Overdue invoice: ${money(od.reduce((s, i) => s + i.amount, 0))}` });
    }
    return out;
  }

  /* ------------------------------------------------------------------ icons */
  const I = {
    home: "<path d='M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-7h-6v7H5a2 2 0 0 1-2-2z'/>",
    pipeline: "<rect x='3' y='4' width='5' height='16' rx='1'/><rect x='10' y='4' width='5' height='11' rx='1'/><rect x='17' y='4' width='4' height='7' rx='1'/>",
    followups: "<circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/>",
    clients: "<path d='M3 21V8l7-4v17M10 21V12l8-3v12M3 21h18'/>",
    contacts: "<circle cx='9' cy='8' r='3.5'/><path d='M2.5 20a6.5 6.5 0 0 1 13 0'/><path d='M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a6 6 0 0 1 3.5 6.5'/>",
    activity: "<path d='M3 12h4l3-8 4 16 3-8h4'/>",
    reports: "<path d='M4 20V10M10 20V4M16 20v-7M22 20H2'/>",
    settings: "<circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'/>",
    about: "<circle cx='12' cy='12' r='9'/><path d='M12 11v5M12 8h.01'/>",
    mail: "<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 7l9 6 9-6'/>",
    phone: "<path d='M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z'/>",
    meeting: "<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M3 10h18M8 3v4M16 3v4'/>",
    quote: "<path d='M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z'/><path d='M14 3v6h6M8 13h8M8 17h5'/>",
    eye: "<path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z'/><circle cx='12' cy='12' r='3'/>",
    sign: "<path d='M20 6L9 17l-5-5'/>",
    auto: "<path d='M13 2L4 14h7l-1 8 9-12h-7z'/>",
    sms: "<path d='M21 12a8 8 0 0 1-8 8H6l-3 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z'/>",
    note: "<path d='M12 20h9'/><path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'/>",
    form: "<path d='M22 12h-6l-2 3h-4l-2-3H2'/><path d='M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z'/>",
    task: "<path d='M9 11l3 3L22 4'/><path d='M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'/>",
    proposal: "<path d='M4 4h16v16H4z'/><path d='M8 9h8M8 13h8M8 17h5'/>",
    alert: "<path d='M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'/><path d='M12 9v4M12 17h.01'/>",
    send: "<path d='M22 2L11 13'/><path d='M22 2l-7 20-4-9-9-4z'/>"
  };
  const ic = (name, cls) => `<svg class="${cls || "ic"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || I.note}</svg>`;
  const TYPE_META = {
    form: { icon: "form", label: "Website form" }, email_in: { icon: "mail", label: "Email received" }, email_out: { icon: "send", label: "Email sent" },
    email_draft: { icon: "mail", label: "Draft written" }, meeting: { icon: "meeting", label: "Meeting" }, call: { icon: "phone", label: "Call" },
    note: { icon: "note", label: "Note" }, quote_sent: { icon: "quote", label: "Quote sent" }, quote_viewed: { icon: "eye", label: "Quote viewed" },
    quote_signed: { icon: "sign", label: "Quote signed" }, proposal: { icon: "proposal", label: "Proposal" }, task: { icon: "task", label: "Progress" },
    sms: { icon: "sms", label: "Text message" }, system: { icon: "auto", label: "Automation" }
  };

  /* ------------------------------------------------------------------ small components */
  const stageBadge = s => {
    const map = { inbound: "badge-info", qualified: "", discovery: "badge-primary", quoted: "badge-warn", won: "badge-ok", lost: "badge-bad", no_answer: "" };
    return `<span class="badge ${map[s] || ""}">${esc(stage(s).label)}</span>`;
  };
  const statusBadge = c => {
    const map = { prospect: ["", "Prospect"], active: ["badge-ok", "Active project"], retainer: ["badge-primary", "Retainer"], past: ["", "Past client"] };
    const m = map[c.status];
    return `<span class="badge ${m[0]}">${m[1]}</span>`;
  };
  const flagBadge = f => `<span class="badge badge-${f.level === "info" ? "info" : f.level}">${ic("alert", "ic-sm")}${esc(f.text)}</span>`;
  const avatar = (p, cls) => `<span class="avatar ${cls || ""} ${p.kind || ""}" title="${esc(p.name)}">${p.kind === "auto" ? "⚡" : esc(initials(p.name))}</span>`;
  const link = (href, text, cls) => `<a href="${href}" class="${cls || ""}">${text}</a>`;
  const coLink = (c, cls) => link(`#/clients/${c.id}`, esc(c.name), cls);
  const dealLink = (d, cls) => link(`#/deals/${d.id}`, esc(d.title), cls);
  const meter = (used, budget, labelL, labelR) => {
    const p = pct(used, budget); const cls = p >= 100 ? "over" : p >= 85 ? "warn" : "ok";
    return `<div class="meter-row"><span>${labelL}</span><span class="num">${labelR}</span><div class="bar ${cls}" role="img" aria-label="${p}%"><span style="width:${Math.min(100, p)}%"></span></div></div>`;
  };
  const empty = (title, text) => `<div class="empty"><strong>${esc(title)}</strong>${esc(text || "")}</div>`;
  const offNote = "In Peach CRM this saves to the server. Saving is off in this preview.";
  const off = (label, cls, note) => `<button type="button" class="btn ${cls || "btn-ghost"} btn-sm" data-action="off" data-note="${esc(note || offNote)}">${label}</button>`;

  /* Horizontal bar chart: one series, one hue. Values in text tokens, hover tooltip, table view below. */
  function hbars(rows, opts) {
    opts = opts || {};
    const max = Math.max(1, ...rows.map(r => r.v));
    const fmt = opts.fmt || (v => String(v));
    const body = rows.map(r => `<div class="hbar ${r.muted ? "muted-row" : ""}" title="${esc(r.label)}: ${esc(fmt(r.v))}${r.tip ? " · " + esc(r.tip) : ""}">
        <span class="lbl">${esc(r.label)}</span>
        <span class="trk"><span style="width:${(r.v / max) * 100}%"></span></span>
        <span class="val">${esc(fmt(r.v))}</span></div>`).join("");
    const table = `<details class="tbl"><summary>Show as a table</summary><div class="table-wrap" style="margin-top:.5rem"><table class="table"><thead><tr><th>${esc(opts.head || "Item")}</th><th class="num">${esc(opts.valueHead || "Value")}</th>${opts.tipHead ? `<th>${esc(opts.tipHead)}</th>` : ""}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(fmt(r.v))}</td>${opts.tipHead ? `<td>${esc(r.tip || "")}</td>` : ""}</tr>`).join("")}</tbody></table></div></details>`;
    return `<div class="chart">${body}</div>${table}`;
  }
  /* Column chart for change over time: one series, one hue. */
  function columns(points, opts) {
    const max = Math.max(1, ...points.map(p => p.v));
    const fmt = opts.fmt || (v => String(v));
    return `<div class="cols-chart" role="img" aria-label="${esc(opts.aria || "")}">${points.map(p => `<div class="c ${p.open ? "open" : ""}" tabindex="0"><span class="tip">${esc(p.label)}: ${esc(fmt(p.v))}${p.tip ? " · " + esc(p.tip) : ""}</span><span class="fill" style="height:${(p.v / max) * 100}%"></span></div>`).join("")}</div>
      <div class="cols-x">${points.map(p => `<span>${esc(p.label)}</span>`).join("")}</div>
      <details class="tbl"><summary>Show as a table</summary><div class="table-wrap" style="margin-top:.5rem"><table class="table"><thead><tr><th>Month</th><th class="num">${esc(opts.valueHead || "Value")}</th><th>Note</th></tr></thead><tbody>${points.map(p => `<tr><td>${esc(p.label)}</td><td class="num">${esc(fmt(p.v))}</td><td class="muted">${esc(p.tip || "")}</td></tr>`).join("")}</tbody></table></div></details>`;
  }

  /* ------------------------------------------------------------------ routing */
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, "");
    const [pathPart, queryPart] = h.split("?");
    const path = pathPart.split("/").filter(Boolean);
    const query = {};
    if (queryPart) queryPart.split("&").forEach(kv => { const [k, v] = kv.split("="); query[decodeURIComponent(k)] = decodeURIComponent(v || ""); });
    return { path: path.length ? path : ["home"], query };
  }
  function withQuery(path, q) {
    const qs = Object.entries(q).filter(([, v]) => v !== "" && v != null).map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");
    return "#/" + path + (qs ? "?" + qs : "");
  }

  const NAV = [
    { id: "home", label: "Home", icon: "home" },
    { id: "pipeline", label: "Pipeline", icon: "pipeline", count: () => D.DEALS.filter(d => d.stage === "inbound" && !d.spam).length },
    { id: "followups", label: "Follow-ups", icon: "followups", count: () => myFollowups().filter(f => f.status === "ready").length },
    { id: "clients", label: "Clients", icon: "clients" },
    { id: "contacts", label: "Contacts", icon: "contacts" },
    { id: "activity", label: "Activity", icon: "activity" },
    { id: "reports", label: "Reports", icon: "reports", roles: ["partner", "am"] },
    { id: "settings", label: "Settings", icon: "settings" },
    { id: "about", label: "About this prototype", icon: "about", group: "Prototype" }
  ];
  function myFollowups() {
    if (role().scope === "mine") return D.FOLLOWUPS.filter(f => mine(company(f.company)));
    if (state.role === "ops") return [];
    return D.FOLLOWUPS;
  }

  function renderShell(current) {
    const nav = $("#nav");
    let html = ""; let lastGroup = null;
    NAV.filter(n => !n.roles || n.roles.includes(state.role)).forEach(n => {
      if (n.group && n.group !== lastGroup) { html += `<div class="nav-group">${n.group}</div>`; lastGroup = n.group; }
      const cnt = n.count ? n.count() : 0;
      html += `<a href="#/${n.id}" ${current === n.id ? 'aria-current="page"' : ""}>${ic(n.icon)}${n.label}${cnt ? `<span class="cnt">${cnt}</span>` : ""}</a>`;
    });
    nav.innerHTML = html;
    const p = me();
    $("#me").innerHTML = `${avatar(p)}<div class="who"><strong>${esc(p.name)}</strong><span>${esc(p.title)} · ${esc(role().label)} view</span></div>`;
    const sel = $("#role-select");
    if (!sel.options.length) {
      Object.values(D.ROLES).forEach(r => { const o = document.createElement("option"); o.value = r.id; o.textContent = `${r.label} (${person(r.who).first})`; sel.appendChild(o); });
    }
    sel.value = state.role;
  }

  function render() {
    const { path, query } = parseHash();
    const view = $("#view");
    let html = "";
    let current = path[0];
    try {
      switch (path[0]) {
        case "home": html = viewHome(); break;
        case "pipeline": html = viewPipeline(query); break;
        case "deals": html = viewDeal(path[1]); current = "pipeline"; break;
        case "clients": html = path[1] ? viewClient(path[1], query) : viewClients(query); break;
        case "contacts": html = viewContacts(query); break;
        case "followups": html = viewFollowups(query); break;
        case "activity": html = viewActivity(query); break;
        case "reports": html = (state.role === "partner" || state.role === "am") ? viewReports() : viewNoAccess("Reports"); break;
        case "settings": html = viewSettings(query); break;
        case "about": html = viewAbout(); break;
        default: html = empty("Not in this preview", "That screen is not part of the prototype."); current = "";
      }
    } catch (e) { console.error(e); html = empty("Something went wrong rendering this screen", String(e.message || e)); }
    view.innerHTML = html;
    renderShell(current);
    document.title = (titleFor(path) ? titleFor(path) + " · " : "") + "Peach CRM · prototype";
    window.scrollTo({ top: 0 });
  }
  function titleFor(path) {
    if (path[0] === "deals") { const d = deal(path[1]); return d ? d.title : "Deal"; }
    if (path[0] === "clients" && path[1]) { const c = company(path[1]); return c ? c.name : "Client"; }
    const n = NAV.find(n => n.id === path[0]); return n ? n.label : "";
  }
  function viewNoAccess(what) {
    return `<div class="page-head"><div><h1>${esc(what)}</h1><p class="lead">The ${esc(role().label.toLowerCase())} view does not include fees, so the reports stay with partners and accounts. Switch the view in the top bar to see them.</p></div></div>`;
  }

  /* ------------------------------------------------------------------ HOME */
  function viewHome() {
    const p = me();
    const r = state.role;
    const scopeCos = (r === "coord" ? myCompanies() : visibleCompanies());
    const myTasks = D.TASKS.filter(t => !t.done && (r === "coord" || r === "ops" ? t.owner === p.id : (t.owner === p.id || (r === "am" && mine(company(t.company)))))).sort((a, b) => parse(a.due) - parse(b.due));
    const todayTasks = myTasks.filter(t => daysUntil(t.due) <= 0);
    const weekTasks = myTasks.filter(t => daysUntil(t.due) > 0 && daysUntil(t.due) <= 7);
    const meetings = D.ACTIVITIES.filter(a => a.type === "meeting" && !isPast(a.at) && daysUntil(a.at) <= 7 && (r === "coord" ? a.by === p.id || mine(company(a.company)) : true)).sort((a, b) => parse(a.at) - parse(b.at));
    const watch = scopeCos.map(c => ({ c, f: flags(c) })).filter(x => x.f.length).sort((a, b) => (b.f.some(f => f.level === "bad") ? 1 : 0) - (a.f.some(f => f.level === "bad") ? 1 : 0));
    const ready = myFollowups().filter(f => f.status === "ready" || f.status === "suggested").filter(f => r === "coord" ? mine(company(f.company)) : true);
    const open = openDeals();
    const openValue = open.reduce((s, d) => s + d.value, 0);
    const monthWon = D.DEALS.filter(d => d.stage === "won" && d.won && d.won.slice(0, 7) === D.TODAY.slice(0, 7));
    const inbound = D.DEALS.filter(d => d.stage === "inbound" && !d.spam);
    const quotesOut = open.filter(d => d.quote);
    const proposalsDue = open.filter(d => d.proposal && d.proposal.decision === "Bid" && !d.proposal.sent);

    let stats = "";
    if (r === "partner") {
      stats = `
        <div class="stat"><div class="label">Open pipeline</div><div class="value">${moneyK(openValue)}</div><div class="sub">${plural(open.length, "deal")} · ${moneyK(open.reduce((s, d) => s + d.value * d.probability / 100, 0))} weighted</div></div>
        <div class="stat"><div class="label">Signed this month</div><div class="value">${moneyK(monthWon.reduce((s, d) => s + d.value, 0))}</div><div class="sub">${plural(monthWon.length, "deal")} · ${moneyK(D.COMPANIES.filter(c => c.retainer).reduce((s, c) => s + c.retainer.monthly, 0))}/mo in retainers</div></div>
        <div class="stat ${ready.length ? "warn" : ""}"><div class="label">Follow-ups waiting</div><div class="value">${ready.filter(f => f.status === "ready").length}</div><div class="sub">${plural(ready.filter(f => f.status === "ready").length, "draft")} to review · ${plural(ready.filter(f => f.status === "suggested").length, "suggestion")}</div></div>
        <div class="stat"><div class="label">Quotes and proposals out</div><div class="value">${quotesOut.length + proposalsDue.length}</div><div class="sub">${plural(quotesOut.length, "quote")} · ${plural(proposalsDue.length, "proposal")} due</div></div>`;
    } else if (r === "am") {
      const accounts = D.COMPANIES.filter(c => c.status === "retainer" || c.status === "active");
      const overdue = D.INVOICES.filter(i => i.status === "overdue");
      stats = `
        <div class="stat"><div class="label">Accounts</div><div class="value">${accounts.length}</div><div class="sub">${D.COMPANIES.filter(c => c.status === "retainer").length} retainers · ${D.COMPANIES.filter(c => c.status === "active").length} projects</div></div>
        <div class="stat"><div class="label">Renewing in 90 days</div><div class="value">${D.COMPANIES.filter(c => c.retainer && daysUntil(c.retainer.renews) <= 90).length}</div><div class="sub">${D.COMPANIES.filter(c => c.retainer && daysUntil(c.retainer.renews) <= 90).map(c => c.name.split(" ").slice(0, 2).join(" ")).join(", ") || "none"}</div></div>
        <div class="stat ${watch.some(x => x.f.some(f => f.k === "hours")) ? "warn" : ""}"><div class="label">Hours alerts</div><div class="value">${watch.filter(x => x.f.some(f => f.k === "hours")).length}</div><div class="sub">from Peach Time, this month</div></div>
        <div class="stat ${overdue.length ? "bad" : ""}"><div class="label">Overdue invoices</div><div class="value">${money(overdue.reduce((s, i) => s + i.amount, 0))}</div><div class="sub">${plural(overdue.length, "invoice")} · books side</div></div>`;
    } else if (r === "coord") {
      stats = `
        <div class="stat"><div class="label">My clients</div><div class="value">${scopeCos.length}</div><div class="sub">${scopeCos.filter(c => c.status === "retainer").length} retainers · ${scopeCos.filter(c => c.status === "active").length} projects</div></div>
        <div class="stat"><div class="label">Due this week</div><div class="value">${todayTasks.length + weekTasks.length}</div><div class="sub">${plural(todayTasks.length, "task")} today or overdue</div></div>
        <div class="stat"><div class="label">Meetings this week</div><div class="value">${meetings.length}</div><div class="sub">from MeetPeach and the Peach app</div></div>
        <div class="stat ${watch.length ? "warn" : ""}"><div class="label">Clients to watch</div><div class="value">${watch.length}</div><div class="sub">hours, spend, renewals, quiet</div></div>`;
    } else {
      const live = D.INTEGRATIONS.filter(i => i.state === "live").length;
      stats = `
        <div class="stat"><div class="label">Connections live</div><div class="value">${live}<span class="muted" style="font-size:1rem"> / ${D.INTEGRATIONS.length}</span></div><div class="sub">${D.INTEGRATIONS.filter(i => i.state === "beta").length} in beta · ${D.INTEGRATIONS.filter(i => i.state === "planned").length} planned</div></div>
        <div class="stat"><div class="label">Inbound this week</div><div class="value">${D.DEALS.filter(d => daysAgo(d.created) <= 7 && d.source === "Website form").length}</div><div class="sub">${D.DEALS.filter(d => d.spam).length} flagged as spam and hidden</div></div>
        <div class="stat"><div class="label">Automations today</div><div class="value">${D.ACTIVITIES.filter(a => a.by === "auto" && daysAgo(a.at) === 0).length}</div><div class="sub">drafts, alerts, syncs</div></div>
        <div class="stat"><div class="label">Last Orchard sync</div><div class="value" style="font-size:1.1rem">06:00</div><div class="sub">nightly · all feeds green</div></div>`;
    }

    const todayList = [
      ...meetings.filter(m => daysUntil(m.at) <= 1).map(m => ({ at: m.at, html: `<li>${ic("meeting", "ic")}<div class="body"><div class="title">${esc(m.summary)} · ${coLink(company(m.company))}</div><div class="meta">${when(m.at)} · ${esc(m.via)}${m.deal ? " · " + dealLink(deal(m.deal)) : ""}</div></div></li>` })),
      ...todayTasks.map(t => ({ at: t.due, html: `<li>${ic("task", "ic")}<div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${daysUntil(t.due) < 0 ? `<span class="badge badge-bad">Overdue</span> ` : ""}${coLink(company(t.company))}${t.deal ? " · " + dealLink(deal(t.deal)) : ""} · ${esc(person(t.owner).first)}</div></div><div class="side">${daysUntil(t.due) < 0 ? fmtDate(t.due) : "Today"}</div></li>` }))
    ];
    const laterList = [
      ...meetings.filter(m => daysUntil(m.at) > 1).map(m => ({ at: m.at, html: `<li>${ic("meeting", "ic")}<div class="body"><div class="title">${esc(m.summary)} · ${coLink(company(m.company))}</div><div class="meta">${when(m.at)} · ${esc(m.via)}</div></div></li>` })),
      ...weekTasks.map(t => ({ at: t.due + "T09:00:00-04:00", html: `<li>${ic("task", "ic")}<div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${coLink(company(t.company))} · ${esc(person(t.owner).first)}</div></div><div class="side">${fmtWeekday(t.due)}</div></li>` }))
    ].sort((a, b) => parse(a.at) - parse(b.at));

    const decide = r === "partner" || r === "am" ? `
      <section class="card">
        <div class="card-head"><h2>Needs a decision</h2><a class="more" href="#/pipeline">Pipeline</a></div>
        <ul class="list compact">
          ${inbound.map(d => `<li>${ic("form", "ic")}<div class="body"><div class="title">${dealLink(d)} · ${coLink(company(d.company))}</div><div class="meta">New ${rel(d.created)} from the ${esc(d.source.toLowerCase())} · ${esc(d.triage.fit)} · ${esc(d.triage.budget)} · reply draft waiting</div></div><div class="side">${canMoney() ? money(d.value) : ""}</div></li>`).join("")}
          ${proposalsDue.map(d => `<li>${ic("proposal", "ic")}<div class="body"><div class="title">${dealLink(d)} · ${coLink(company(d.company))}</div><div class="meta">Proposal due ${fmtWeekday(d.proposal.due)} (${plural(daysUntil(d.proposal.due), "day")}) · ${esc(person(d.owner).first)}</div></div><div class="side">${canMoney() ? money(d.value) : ""}</div></li>`).join("")}
          ${open.filter(d => d.quote && daysUntil(d.quote.expires) <= 7).map(d => `<li>${ic("quote", "ic")}<div class="body"><div class="title">${dealLink(d)} · ${coLink(company(d.company))}</div><div class="meta">Quote ${esc(d.quote.id)} expires ${fmtWeekday(d.quote.expires)} · ${d.quote.views} client ${d.quote.views === 1 ? "view" : "views"}</div></div><div class="side">${canMoney() ? money(d.value) : ""}</div></li>`).join("")}
        </ul>
      </section>` : "";

    const followCard = r === "ops" ? `
      <section class="card">
        <div class="card-head"><h2>Connections</h2><a class="more" href="#/settings">All connections</a></div>
        <ul class="list compact">${D.INTEGRATIONS.filter(i => i.state !== "planned").map(i => `<li><div class="body"><div class="title">${esc(i.name)}</div><div class="meta">${esc(i.feeds)}</div></div><div class="side">${intBadge(i.state)}<br>${i.last ? when(i.last) : ""}</div></li>`).join("")}</ul>
      </section>` : `
      <section class="card">
        <div class="card-head"><h2>Follow-ups ${r === "coord" ? "on my clients" : "waiting for a person"}</h2><a class="more" href="#/followups">Queue</a></div>
        ${ready.length ? `<ul class="list compact">${ready.map(f => `<li>${ic(f.status === "ready" ? "mail" : "followups", "ic")}<div class="body"><div class="title">${coLink(company(f.company))}${f.deal ? " · " + dealLink(deal(f.deal)) : ""}</div><div class="meta">${triggerLabel(f.trigger)} · ${esc(f.why)}</div></div><div class="side">${f.status === "ready" ? `<span class="badge badge-primary">Draft ready</span>` : `<span class="badge badge-warn">Suggested</span>`}</div></li>`).join("")}</ul>` : empty("Nothing waiting", "The agent found nothing to chase today.")}
        <p class="tiny muted" style="margin:.6rem 0 0">Every draft waits in your own Gmail. Nothing sends itself.</p>
      </section>`;

    const watchCard = `
      <section class="card">
        <div class="card-head"><h2>${r === "coord" ? "My clients to watch" : "Accounts to watch"}</h2><a class="more" href="#/clients">All clients</a></div>
        ${watch.length ? `<ul class="list compact">${watch.map(x => `<li>${avatar({ name: x.c.name, kind: "client" }, "sm")}<div class="body"><div class="title">${coLink(x.c)} ${langTag(x.c.lang)}</div><div class="meta chips" style="margin-top:.25rem">${x.f.map(flagBadge).join("")}</div></div><div class="side">${esc(person(x.c.owner).first)}</div></li>`).join("")}</ul>` : empty("All quiet", "No hours, spend, renewal or contact flags.")}
      </section>`;

    const recent = D.ACTIVITIES.filter(a => isPast(a.at) && (r === "coord" ? mine(company(a.company)) : true)).sort((a, b) => parse(b.at) - parse(a.at)).slice(0, 8);

    return `
      <div class="page-head">
        <div><h1>Good morning, ${esc(p.first)}</h1><p class="lead">${fmtWeekday(D.TODAY)}, ${parse(D.TODAY).getFullYear()} · ${esc(role().blurb)}</p></div>
        <div class="page-actions">${off("Log an activity", "btn-ghost")}${(r === "partner" || r === "am") ? off("New deal", "btn-primary") : ""}</div>
      </div>
      <div class="stats">${stats}</div>
      <div class="grid grid-main">
        <div class="stack">
          <section class="card">
            <div class="card-head"><h2>Today</h2><span class="small muted">${plural(todayList.length, "item")}</span></div>
            ${todayList.length ? `<ul class="list compact">${todayList.sort((a, b) => parse(a.at) - parse(b.at)).map(x => x.html).join("")}</ul>` : empty("Nothing due today", "")}
            ${laterList.length ? `<h3 style="margin:1rem 0 .25rem" class="small muted">Later this week</h3><ul class="list compact">${laterList.map(x => x.html).join("")}</ul>` : ""}
          </section>
          ${decide}
          ${watchCard}
        </div>
        <div class="stack">
          ${followCard}
          <section class="card">
            <div class="card-head"><h2>Recent activity</h2><a class="more" href="#/activity">All activity</a></div>
            <ul class="list compact">${recent.map(a => `<li>${ic(TYPE_META[a.type].icon, "ic")}<div class="body"><div class="title">${esc(a.summary)}</div><div class="meta">${coLink(company(a.company))} · ${esc(who(a.by).first)} · ${esc(a.via)}</div></div><div class="side">${when(a.at)}</div></li>`).join("")}</ul>
          </section>
        </div>
      </div>`;
  }
  const triggerLabel = t => ({ quote_viewed: "Quote viewed, not signed", quote_expiring: "Quote about to expire", lead_quiet: "Lead gone quiet", client_quiet: "Client gone quiet", renewal: "Retainer renewal", no_answer: "Quote expired" }[t] || t);
  const intBadge = s => ({ live: '<span class="badge badge-ok"><span class="dot"></span>Live</span>', beta: '<span class="badge badge-info"><span class="dot"></span>Beta</span>', planned: '<span class="badge">Planned</span>', retire: '<span class="badge badge-warn">Being retired</span>' }[s]);

  /* ------------------------------------------------------------------ PIPELINE */
  function viewPipeline(q) {
    const owner = q.owner || (state.role === "coord" ? "mine" : "");
    const kind = q.kind || "";
    const service = q.service || "";
    const lang = q.lang || "";
    const show = q.show || "open";
    let deals = D.DEALS.filter(d => !d.spam);
    if (owner === "mine") deals = deals.filter(d => mine(company(d.company)) || d.owner === me().id);
    else if (owner) deals = deals.filter(d => d.owner === owner);
    if (kind) deals = deals.filter(d => d.kind === kind);
    if (service) deals = deals.filter(d => d.services.includes(service));
    if (lang) deals = deals.filter(d => d.lang === lang);
    if (show === "open") deals = deals.filter(d => !CLOSED.includes(d.stage) || (d.stageChanged && daysAgo(d.stageChanged) <= 45));
    const spam = D.DEALS.filter(d => d.spam);
    const total = deals.filter(isOpen).reduce((s, d) => s + d.value, 0);
    const sel = (name, label, options, value) => `<select name="${name}" data-filter aria-label="${label}"><option value="">${label}</option>${options.map(o => `<option value="${esc(o.v)}" ${o.v === value ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
    const owners = D.TEAM.filter(t => D.DEALS.some(d => d.owner === t.id)).map(t => ({ v: t.id, l: t.first }));
    const filters = `<div class="filters" data-filters data-path="pipeline">
        ${sel("owner", "Everyone", [{ v: "mine", l: "Mine" }, ...owners], owner)}
        ${sel("kind", "New and existing", [{ v: "new", l: "New business" }, { v: "existing", l: "Existing clients" }], kind)}
        ${sel("service", "All services", D.SERVICES.map(s => ({ v: s, l: s })), service)}
        ${sel("lang", "Any language", [{ v: "en", l: "English" }, { v: "fr", l: "French" }, { v: "bi", l: "Bilingual" }], lang)}
        ${sel("show", "Open and recent", [{ v: "all", l: "Everything" }], show === "all" ? "all" : "")}
        <span class="spacer"></span>
        <span class="count">${plural(deals.filter(isOpen).length, "open deal")}${canMoney() ? " · " + money(total) : ""}</span>
        <div class="seg" role="group" aria-label="Layout"><button type="button" data-action="board" data-mode="board" aria-pressed="${state.boardMode === "board"}">Board</button><button type="button" data-action="board" data-mode="list" aria-pressed="${state.boardMode === "list"}">List</button></div>
      </div>`;

    const card = d => {
      const c = company(d.company);
      const f = dealFlag(d);
      return `<a class="dcard ${CLOSED.includes(d.stage) ? "closed" : ""}" href="#/deals/${d.id}">
        <div class="co"><span>${esc(c.name)}</span>${langTag(d.lang)}</div>
        <div class="what">${esc(d.title)}</div>
        <div class="chips" style="margin-top:.4rem">${d.services.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        ${f ? `<span class="flag ${f.level}">${esc(f.text)}</span>` : ""}
        <div class="foot"><span>${avatar(person(d.owner), "sm")} ${esc(person(d.owner).first)} · ${plural(daysAgo(d.stageChanged), "day")} here</span>${canMoney() ? `<span class="value">${money(d.value)}</span>` : ""}</div>
      </a>`;
    };
    let body;
    if (state.boardMode === "board") {
      const stages = show === "all" ? D.STAGES : D.STAGES.filter(s => !["lost", "no_answer"].includes(s.id) || deals.some(d => d.stage === s.id));
      body = `<div class="board">${stages.map(s => {
        const ds = deals.filter(d => d.stage === s.id).sort((a, b) => parse(a.stageChanged) - parse(b.stageChanged));
        const sum = ds.reduce((x, d) => x + d.value, 0);
        return `<div class="col"><div class="col-head"><h2>${esc(s.label)} <span class="muted">${ds.length}</span></h2>${canMoney() && sum ? `<span class="sum">${moneyK(sum)}</span>` : ""}</div><div class="col-help">${esc(s.help)}</div>${ds.map(card).join("") || `<div class="col-spam">Nothing here</div>`}${s.id === "inbound" && spam.length ? `<div class="col-spam">${plural(spam.length, "submission")} flagged as spam and hidden · <a href="#/deals/${spam[0].id}">see it</a></div>` : ""}</div>`;
      }).join("")}</div>`;
    } else {
      const sorted = deals.slice().sort((a, b) => D.STAGES.findIndex(s => s.id === a.stage) - D.STAGES.findIndex(s => s.id === b.stage) || parse(a.stageChanged) - parse(b.stageChanged));
      body = `<div class="table-wrap"><table class="table"><thead><tr><th>Company</th><th>Deal</th><th>Stage</th><th>Services</th><th>Owner</th><th>Source</th><th>Last contact</th><th>Next step</th>${canMoney() ? '<th class="num">Value</th>' : ""}</tr></thead><tbody>
        ${sorted.map(d => { const c = company(d.company); const lc = lastContact(c.id); return `<tr><td>${coLink(c, "strong")} ${langTag(d.lang)}<span class="sub">${esc(c.city)}</span></td><td>${dealLink(d, "strong")}<span class="sub">${esc(d.kind === "existing" ? "Existing client" : "New business")}</span></td><td>${stageBadge(d.stage)}<span class="sub">${plural(daysAgo(d.stageChanged), "day")}</span></td><td><div class="chips">${d.services.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div></td><td class="nowrap">${esc(person(d.owner).first)}</td><td>${esc(d.source)}</td><td class="nowrap">${lc ? rel(lc.at) : "<span class='muted'>never</span>"}</td><td>${esc(d.nextStep || (d.lostReason ? d.lostReason : d.won ? "Signed " + fmtDate(d.won) : ""))}</td>${canMoney() ? `<td class="num">${money(d.value)}</td>` : ""}</tr>`; }).join("")}
      </tbody></table></div>`;
    }
    return `
      <div class="page-head">
        <div><h1>Pipeline</h1><p class="lead">New business and growth on existing accounts, in one place. Inbound lands here on its own; people move the rest.</p></div>
        <div class="page-actions">${(state.role === "partner" || state.role === "am") ? off("New deal", "btn-primary") : ""}</div>
      </div>
      ${filters}${body}
      <p class="tiny muted" style="margin-top:.5rem">Signed, lost and no-answer deals stay visible for 45 days, then move to the client's record and the reports. A quote that expires counts as no answer, never as a loss.</p>`;
  }
  function dealFlag(d) {
    if (d.stage === "inbound") return { level: "ok", text: "Reply draft waiting for review" };
    if (d.quote && isOpen(d)) {
      const n = daysUntil(d.quote.expires);
      if (n <= 7) return { level: "bad", text: `Quote expires ${n === 0 ? "today" : "in " + plural(n, "day")}` };
      if (d.quote.lastView && daysAgo(d.quote.lastView) >= 7) return { level: "warn", text: `Viewed ${plural(daysAgo(d.quote.lastView), "day")} ago, not signed` };
      if (d.quote.lastView) return { level: "ok", text: `Client opened it ${rel(d.quote.lastView)}` };
    }
    if (d.proposal && isOpen(d)) return { level: daysUntil(d.proposal.due) <= 10 ? "warn" : "ok", text: `Proposal due ${fmtWeekday(d.proposal.due)}` };
    if (d.meeting && !isPast(d.meeting.at)) return { level: "ok", text: `Call ${when(d.meeting.at)}` };
    const lc = lastContact(d.company);
    if (isOpen(d) && lc && daysAgo(lc.at) >= 14) return { level: "warn", text: `Quiet for ${plural(daysAgo(lc.at), "day")}` };
    if (d.stage === "won") return { level: "ok", text: `Signed ${fmtDate(d.won)}` };
    if (d.stage === "lost") return { level: "bad", text: d.lostReason || "Lost" };
    if (d.stage === "no_answer") return { level: "warn", text: "Quote expired without a reply" };
    return null;
  }

  /* ------------------------------------------------------------------ DEAL */
  function viewDeal(id) {
    const d = deal(id);
    if (!d) return empty("No such deal", "");
    const c = company(d.company);
    const acts = dealActivities(d.id);
    const fus = D.FOLLOWUPS.filter(f => f.deal === d.id);
    const tasks = D.TASKS.filter(t => t.deal === d.id && !t.done);
    const contacts = companyContacts(c.id);
    const f = dealFlag(d);
    const facts = `<dl class="facts">
        <div><dt>Stage</dt><dd>${stageBadge(d.stage)}</dd></div>
        ${canMoney() ? `<div><dt>Value</dt><dd class="big">${money(d.value)}</dd></div><div><dt>Probability</dt><dd>${d.probability}%${canMoney() ? ` · ${money(d.value * d.probability / 100)} weighted` : ""}</dd></div>` : ""}
        <div><dt>Owner</dt><dd>${esc(person(d.owner).name)}</dd></div>
        <div><dt>Source</dt><dd>${esc(d.source)}</dd></div>
        <div><dt>Kind</dt><dd>${d.kind === "existing" ? "Existing client" : "New business"}</dd></div>
        <div><dt>Language</dt><dd>${langTag(d.lang)} ${d.lang === "fr" ? "French" : d.lang === "bi" ? "Bilingual" : "English"}</dd></div>
        <div><dt>Created</dt><dd>${fmtDate(d.created, true)}</dd></div>
        <div><dt>In this stage</dt><dd>${plural(daysAgo(d.stageChanged), "day")}</dd></div>
        ${d.expectedClose && isOpen(d) ? `<div><dt>Expected close</dt><dd>${fmtDate(d.expectedClose, true)}</dd></div>` : ""}
      </dl>`;
    const quoteCard = d.quote ? `<section class="card"><div class="card-head"><h2>Quote ${esc(d.quote.id)}</h2>${d.quote.signed ? '<span class="badge badge-ok">Signed</span>' : isOpen(d) ? `<span class="badge ${daysUntil(d.quote.expires) <= 7 ? "badge-bad" : "badge-warn"}">Expires ${fmtDate(d.quote.expires)}</span>` : '<span class="badge">Expired</span>'}</div>
        <dl class="facts">
          <div><dt>Sent</dt><dd>${fmtDate(d.quote.sent, true)}</dd></div>
          <div><dt>Options</dt><dd>${d.quote.options}</dd></div>
          <div><dt>Client views</dt><dd>${d.quote.views}${d.quote.lastView ? ` · last ${rel(d.quote.lastView)}` : ""}</dd></div>
          <div><dt>Internal views</dt><dd>${d.quote.internalViews} <span class="muted small">flagged, not counted</span></dd></div>
          ${d.quote.signed ? `<div><dt>Signed</dt><dd>${fmtDate(d.quote.signed, true)}</dd></div>` : ""}
        </dl>
        <div class="row" style="margin-top:.75rem">${off("Open the quote page (team preview)", "btn-ghost", "In Peach CRM this opens the client quote page's team preview. Links are off in this preview.")}${d.quote.signed ? off("Signed PDF", "btn-ghost", "In Peach CRM this opens the signed PDF filed in Drive.") : off("Refresh or correct the quote", "btn-ghost", "In Peach CRM this calls the peach-quote skill (Custom Quote Update).")}</div>
        <p class="tiny muted" style="margin:.6rem 0 0">Quotes are still made with the peach-quote skill. The CRM reads sent, viewed, expiring and signed events and shows them here.</p></section>` : "";
    const proposalCard = d.proposal ? `<section class="card"><div class="card-head"><h2>Proposal ${esc(d.proposal.id)}</h2><span class="badge ${d.proposal.decision === "Bid" ? "badge-ok" : ""}">${esc(d.proposal.decision)}</span></div>
        <dl class="facts"><div><dt>Due</dt><dd>${fmtDate(d.proposal.due, true)}${isOpen(d) ? ` · ${plural(daysUntil(d.proposal.due), "day")}` : ""}</dd></div><div><dt>Decided by</dt><dd>${esc(person(d.proposal.decidedBy).first)}, ${fmtDate(d.proposal.decidedOn)}</dd></div><div><dt>Sent</dt><dd>${d.proposal.sent ? fmtDate(d.proposal.sent) : "Not yet"}</dd></div></dl>
        <p class="tiny muted" style="margin:.6rem 0 0">Same record as the Sales screen in PeachOS. One entry, two views.</p></section>` : "";
    const meetingCard = d.meeting ? `<section class="card"><div class="card-head"><h2>${isPast(d.meeting.at) ? "Last meeting" : "Next meeting"}</h2><span class="badge badge-primary">${esc(d.meeting.via)}</span></div><p><strong>${when(d.meeting.at)}</strong> with ${esc(d.meeting.with)}</p><div class="row">${off("Pre-call brief", "btn-ghost", "In Peach CRM the pre-call brief skill writes this the morning of the call, from the record you see here.")}${off("Reschedule", "btn-ghost", "In Peach CRM this opens MeetPeach.")}</div></section>` : "";
    const triageCard = d.triage ? `<section class="card"><div class="card-head"><h2>Inbound triage</h2><span class="badge ${d.spam ? "badge-bad" : d.triage.fit === "Strong fit" ? "badge-ok" : "badge-warn"}">${esc(d.triage.fit)}</span></div>
        ${d.spam ? `<p>Flagged as spam by the inbound automation: <em>${esc(d.triage.spamReason)}</em>. Kept for the record, hidden from the board. ${off("Not spam", "btn-ghost btn-sm", "In Peach CRM this moves it to Inbound and writes the reply draft.")}</p>` : `<dl class="facts"><div><dt>Budget band</dt><dd>${esc(d.triage.budget)}</dd></div><div><dt>Timeline</dt><dd>${esc(d.triage.timeline)}</dd></div><div><dt>Urgency</dt><dd>${esc(d.triage.urgency)}</dd></div></dl><p class="tiny muted" style="margin:.6rem 0 0">Spam check, triage and the research brief come from the inbound automation that already runs on the website form.</p>`}</section>` : "";
    const next = d.nextStep && isOpen(d) ? `<div class="callout"><strong>Next step:</strong> ${esc(d.nextStep)}${d.nextDue ? ` <span class="muted">· ${daysUntil(d.nextDue) < 0 ? "was due " + fmtDate(d.nextDue) : daysUntil(d.nextDue) === 0 ? "today" : fmtWeekday(d.nextDue)}</span>` : ""}</div>` : "";
    const stageButtons = isOpen(d) ? `<div class="row">${D.STAGES.filter(s => s.id !== d.stage && !["inbound"].includes(s.id)).map(s => off(`→ ${esc(s.label)}`, "btn-ghost", `In Peach CRM this moves the deal to ${s.label} and records who did it and when.`)).join("")}</div>` : "";
    return `
      <div class="crumbs"><a href="#/pipeline">Pipeline</a> › ${coLink(c)}</div>
      <div class="page-head">
        <div><h1>${esc(d.title)}</h1><p class="lead">${coLink(c, "strong")} · ${esc(c.city)}${c.prov ? ", " + esc(c.prov) : ""} · ${c.orchard ? `Orchard <code>${esc(c.orchard)}</code>` : "no Orchard id yet"}</p>
          <div class="chips" style="margin-top:.4rem">${d.services.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div></div>
        <div class="page-actions">${off("Log an activity", "btn-ghost")}${off("Add a task", "btn-ghost")}${isOpen(d) && !d.quote && !d.spam ? off("New quote", "btn-primary", "In Peach CRM this hands the deal to the peach-quote skill with the client, contacts and scope already filled in.") : ""}</div>
      </div>
      ${f ? `<p>${f.level === "bad" ? '<span class="badge badge-bad">' : f.level === "warn" ? '<span class="badge badge-warn">' : '<span class="badge badge-ok">'}${esc(f.text)}</span></p>` : ""}
      <div class="grid grid-main">
        <div class="stack">
          <section class="card">${facts}${next}${stageButtons}</section>
          ${quoteCard}${proposalCard}${meetingCard}${triageCard}
          <section class="card"><div class="card-head"><h2>Timeline</h2><span class="small muted">${plural(acts.length, "entry", "entries")}</span></div>${timeline(acts)}</section>
        </div>
        <div class="stack">
          <section class="card"><div class="card-head"><h2>People at ${esc(c.name)}</h2><a class="more" href="#/clients/${c.id}?tab=contacts">All</a></div>
            <ul class="list compact">${contacts.map(p => `<li>${avatar({ name: p.name, kind: "client" }, "sm")}<div class="body"><div class="title">${esc(p.name)} ${langTag(p.lang)}</div><div class="meta">${esc(p.title)} · ${esc(kindLabel(p.kind))} · prefers ${esc(p.channel.toLowerCase())}</div></div></li>`).join("")}</ul></section>
          ${fus.length ? `<section class="card"><div class="card-head"><h2>Follow-ups</h2><a class="more" href="#/followups">Queue</a></div><ul class="list compact">${fus.map(fu => `<li>${ic("followups", "ic")}<div class="body"><div class="title">${esc(triggerLabel(fu.trigger))}</div><div class="meta">${esc(fu.why)}</div></div><div class="side">${fuBadge(fu.status)}</div></li>`).join("")}</ul></section>` : ""}
          ${tasks.length ? `<section class="card"><div class="card-head"><h2>Open tasks</h2></div><ul class="list compact">${tasks.map(t => `<li>${ic("task", "ic")}<div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${esc(person(t.owner).first)}</div></div><div class="side">${fmtWeekday(t.due)}</div></li>`).join("")}</ul></section>` : ""}
          <section class="card"><div class="card-head"><h2>About ${esc(c.name)}</h2><a class="more" href="#/clients/${c.id}">Open the account</a></div>
            <dl class="facts"><div><dt>Status</dt><dd>${statusBadge(c)}</dd></div><div><dt>Account owner</dt><dd>${esc(person(c.owner).first)}</dd></div><div><dt>Industry</dt><dd>${esc(c.industry || "")}</dd></div><div><dt>Other deals</dt><dd>${companyDeals(c.id).length - 1}</dd></div></dl></section>
        </div>
      </div>`;
  }
  const kindLabel = k => ({ decides: "Decides", "day-to-day": "Day to day", billing: "Billing" }[k] || k);
  const fuBadge = s => ({ ready: '<span class="badge badge-primary">Draft ready</span>', suggested: '<span class="badge badge-warn">Suggested</span>', held: '<span class="badge">Held</span>', done: '<span class="badge badge-ok">Done</span>' }[s]);
  function timeline(acts) {
    if (!acts.length) return empty("No activity yet", "");
    const future = acts.filter(a => !isPast(a.at)).sort((a, b) => parse(a.at) - parse(b.at));
    const past = acts.filter(a => isPast(a.at));
    const item = a => { const w = who(a.by); const cls = w.kind === "auto" ? "auto" : w.kind === "client" ? "client" : "team"; return `<li><div class="tl-ic ${cls} ${isPast(a.at) ? "" : "future"}">${ic(TYPE_META[a.type].icon)}</div><div class="tl-body"><div class="tl-head"><span class="t">${esc(a.summary)}</span><span class="when">${when(a.at)}</span></div><div class="tl-meta">${esc(TYPE_META[a.type].label)} · ${esc(w.name)} · ${esc(a.via)}${a.deal && !location.hash.includes("/deals/") ? " · " + dealLink(deal(a.deal)) : ""}</div>${a.detail ? `<div class="tl-detail">${esc(a.detail)}</div>` : ""}</div></li>`; };
    return `<ul class="timeline">${future.map(item).join("")}${past.map(item).join("")}</ul>`;
  }

  /* ------------------------------------------------------------------ CLIENTS */
  function viewClients(q) {
    const status = q.status || "";
    const owner = q.owner || (state.role === "coord" ? "mine" : "");
    const lang = q.lang || "";
    const search = (q.q || "").toLowerCase();
    let cos = visibleCompanies();
    if (status) cos = cos.filter(c => c.status === status);
    if (owner === "mine") cos = cos.filter(mine); else if (owner) cos = cos.filter(c => c.owner === owner);
    if (lang) cos = cos.filter(c => c.lang === lang);
    if (search) cos = cos.filter(c => (c.name + " " + c.city + " " + c.industry).toLowerCase().includes(search));
    cos = cos.slice().sort((a, b) => a.name.localeCompare(b.name, "fr-CA"));
    const sel = (name, label, options, value) => `<select name="${name}" data-filter aria-label="${label}"><option value="">${label}</option>${options.map(o => `<option value="${esc(o.v)}" ${o.v === value ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
    const owners = D.TEAM.filter(t => D.COMPANIES.some(c => c.owner === t.id)).map(t => ({ v: t.id, l: t.first }));
    return `
      <div class="page-head"><div><h1>Clients</h1><p class="lead">One record per organization, with the same id the rest of Orchard uses. Prospects and past clients live here too, so nothing is retyped when a lead signs.</p></div>
        <div class="page-actions">${off("New client", "btn-primary")}</div></div>
      <div class="filters" data-filters data-path="clients">
        <input type="search" name="q" value="${esc(q.q || "")}" placeholder="Search name, city or industry" data-filter aria-label="Search">
        ${sel("status", "Any status", [{ v: "retainer", l: "Retainer" }, { v: "active", l: "Active project" }, { v: "prospect", l: "Prospect" }, { v: "past", l: "Past client" }], status)}
        ${sel("owner", "Everyone", [{ v: "mine", l: "Mine" }, ...owners], owner)}
        ${sel("lang", "Any language", [{ v: "en", l: "English" }, { v: "fr", l: "French" }, { v: "bi", l: "Bilingual" }], lang)}
        <span class="spacer"></span><span class="count">${plural(cos.length, "client")}</span>
      </div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Client</th><th>Status</th><th>What we do</th><th>Owner</th><th>Last contact</th><th>Open deals</th>${canMoney() ? '<th class="num">Monthly</th>' : ""}<th>Watch</th></tr></thead><tbody>
        ${cos.map(c => { const lc = lastContact(c.id); const od = companyDeals(c.id).filter(isOpen); const fl = flags(c); const services = c.retainer ? c.retainer.services : [...new Set(companyDeals(c.id).filter(d => d.stage === "won" || isOpen(d)).flatMap(d => d.services))]; return `<tr>
          <td>${coLink(c, "strong")} ${langTag(c.lang)}<span class="sub">${esc(c.city)}${c.prov ? ", " + esc(c.prov) : ""} · ${esc(c.industry)}</span></td>
          <td>${statusBadge(c)}${c.since ? `<span class="sub">since ${fmtDate(c.since, true)}</span>` : ""}</td>
          <td><div class="chips">${services.slice(0, 3).map(s => `<span class="chip">${esc(s)}</span>`).join("")}${services.length > 3 ? `<span class="chip">+${services.length - 3}</span>` : ""}</div></td>
          <td class="nowrap">${esc(person(c.owner).first)}</td>
          <td class="nowrap">${lc ? `${rel(lc.at)}<span class="sub">${esc(TYPE_META[lc.type].label)}</span>` : '<span class="muted">none</span>'}</td>
          <td>${od.length ? od.map(d => dealLink(d)).join("<br>") : '<span class="muted">none</span>'}</td>
          ${canMoney() ? `<td class="num">${c.retainer ? money(c.retainer.monthly) : '<span class="muted">·</span>'}</td>` : ""}
          <td><div class="chips">${fl.map(flagBadge).join("") || '<span class="muted small">·</span>'}</div></td></tr>`; }).join("")}
      </tbody></table></div>`;
  }

  function viewClient(id, q) {
    const c = company(id);
    if (!c) return empty("No such client", "");
    const tab = q.tab || "overview";
    const deals = companyDeals(c.id).sort((a, b) => parse(b.created) - parse(a.created));
    const open = deals.filter(isOpen);
    const contacts = companyContacts(c.id);
    const acts = companyActivities(c.id);
    const lc = lastContact(c.id);
    const nm = nextMeeting(c.id);
    const fl = flags(c);
    const tasks = D.TASKS.filter(t => t.company === c.id && !t.done).sort((a, b) => parse(a.due) - parse(b.due));
    const invoices = D.INVOICES.filter(i => i.company === c.id);
    const fus = D.FOLLOWUPS.filter(f => f.company === c.id && f.status !== "done");
    const tabs = [["overview", "Overview"], ["contacts", `Contacts (${contacts.length})`], ["deals", `Deals (${deals.length})`], ["activity", `Activity (${acts.length})`]];
    if (canMoney()) tabs.push(["money", "Money"]);
    const tabNav = `<nav class="tabs" aria-label="Client sections">${tabs.map(([k, l]) => `<a href="#/clients/${c.id}?tab=${k}" ${tab === k ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;

    let body = "";
    if (tab === "overview") {
      const health = `<section class="card"><div class="card-head"><h2>Health</h2><span class="small muted">from Peach Time, Orchard and the agent</span></div>
        ${c.hours ? meter(c.hours.used, c.hours.budget, c.retainer ? "Hours this month" : "Hours on the project", `${c.hours.used} of ${c.hours.budget} h · ${pct(c.hours.used, c.hours.budget)}%`) : ""}
        ${c.ads ? `<div style="margin-top:.6rem">${meter(c.ads.spent, c.ads.plan, "Ad spend vs approved plan, month to date", canMoney() ? `${money(c.ads.spent)} of ${money(c.ads.plan)} · ${pct(c.ads.spent, c.ads.plan)}%` : `${pct(c.ads.spent, c.ads.plan)}% of plan`)}</div>` : ""}
        <dl class="facts" style="margin-top:.9rem">
          <div><dt>Last contact</dt><dd>${lc ? `${rel(lc.at)}<span class="muted small"> · ${esc(TYPE_META[lc.type].label)}</span>` : "None recorded"}</dd></div>
          <div><dt>Next meeting</dt><dd>${nm ? when(nm.at) : "None booked"}</dd></div>
          ${c.retainer ? `<div><dt>Retainer renews</dt><dd>${fmtDate(c.retainer.renews, true)} <span class="muted small">· ${plural(daysUntil(c.retainer.renews), "day")}</span></dd></div>` : ""}
          <div><dt>Open deals</dt><dd>${open.length}</dd></div>
        </dl>
        ${fl.length ? `<div class="chips" style="margin-top:.75rem">${fl.map(flagBadge).join("")}</div>` : `<p class="small muted" style="margin:.75rem 0 0">No flags.</p>`}</section>`;
      const about = `<section class="card"><div class="card-head"><h2>About</h2>${off("Edit", "btn-quiet")}</div>
        <dl class="facts">
          <div><dt>Status</dt><dd>${statusBadge(c)}</dd></div>
          <div><dt>Account owner</dt><dd>${esc(person(c.owner).name)}</dd></div>
          <div><dt>Language</dt><dd>${c.lang === "fr" ? "French" : c.lang === "bi" ? "Bilingual" : "English"}</dd></div>
          <div><dt>Industry</dt><dd>${esc(c.industry || "")}</dd></div>
          <div><dt>Website</dt><dd>${c.site ? esc(c.site) : ""}</dd></div>
          <div><dt>Client since</dt><dd>${c.since ? fmtDate(c.since, true) : "Not yet a client"}</dd></div>
          <div><dt>Orchard id</dt><dd>${c.orchard ? `<code>${esc(c.orchard)}</code>` : "none"}</dd></div>
          ${c.retainer ? `<div><dt>Retainer</dt><dd>${c.retainer.hours} h/month · ${c.retainer.services.join(", ")}${canMoney() ? ` · ${money(c.retainer.monthly)}/mo` : ""}</dd></div>` : ""}
        </dl>
        <p class="tiny muted" style="margin:.75rem 0 0">The same id links this record to Harvest, monday.com, QuickBooks and the ad platforms, so hours, spend and invoices arrive here without matching on names.</p></section>`;
      const dealsCard = `<section class="card"><div class="card-head"><h2>Deals</h2><a class="more" href="#/clients/${c.id}?tab=deals">All ${deals.length}</a></div>
        ${open.length ? `<ul class="list compact">${open.map(d => { const f = dealFlag(d); return `<li>${ic("pipeline", "ic")}<div class="body"><div class="title">${dealLink(d)}</div><div class="meta">${stageBadge(d.stage)} ${f ? `· ${esc(f.text)}` : ""}</div></div><div class="side">${canMoney() ? money(d.value) : ""}</div></li>`; }).join("")}</ul>` : `<p class="muted small">No open deals.${c.status !== "prospect" ? " " + off("Start one", "btn-quiet btn-sm") : ""}</p>`}</section>`;
      const peopleCard = `<section class="card"><div class="card-head"><h2>People</h2><a class="more" href="#/clients/${c.id}?tab=contacts">All</a></div><ul class="list compact">${contacts.map(p => `<li>${avatar({ name: p.name, kind: "client" }, "sm")}<div class="body"><div class="title">${esc(p.name)} ${langTag(p.lang)}</div><div class="meta">${esc(p.title)} · ${esc(kindLabel(p.kind))} · prefers ${esc(p.channel.toLowerCase())}</div></div></li>`).join("")}</ul></section>`;
      const tasksCard = tasks.length || fus.length ? `<section class="card"><div class="card-head"><h2>To do</h2></div><ul class="list compact">
          ${fus.map(f => `<li>${ic("followups", "ic")}<div class="body"><div class="title">${esc(triggerLabel(f.trigger))}</div><div class="meta">${esc(f.why)}</div></div><div class="side">${fuBadge(f.status)}</div></li>`).join("")}
          ${tasks.map(t => `<li>${ic("task", "ic")}<div class="body"><div class="title">${esc(t.title)}</div><div class="meta">${esc(person(t.owner).first)}</div></div><div class="side">${daysUntil(t.due) < 0 ? '<span class="badge badge-bad">Overdue</span>' : fmtWeekday(t.due)}</div></li>`).join("")}</ul></section>` : "";
      const recent = `<section class="card"><div class="card-head"><h2>Recent activity</h2><a class="more" href="#/clients/${c.id}?tab=activity">Full timeline</a></div>${timeline(acts.slice(0, 5))}</section>`;
      body = `<div class="grid grid-main"><div class="stack">${health}${dealsCard}${recent}</div><div class="stack">${about}${peopleCard}${tasksCard}</div></div>`;
    } else if (tab === "contacts") {
      body = `<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Role</th><th>Language</th><th>Prefers</th><th>Email</th><th>Phone</th><th>Last contact</th></tr></thead><tbody>${contacts.map(p => { const last = acts.find(a => a.contact === p.id && CONTACT_TYPES.includes(a.type) && isPast(a.at)); return `<tr><td><strong>${esc(p.name)}</strong><span class="sub">${esc(p.title)}</span></td><td><span class="badge">${esc(kindLabel(p.kind))}</span></td><td>${langTag(p.lang)}</td><td>${esc(p.channel)}</td><td>${esc(p.email)}</td><td class="nowrap">${esc(p.phone)}</td><td class="nowrap">${last ? rel(last.at) : '<span class="muted">none</span>'}</td></tr>`; }).join("")}</tbody></table></div><p style="margin-top:.75rem">${off("Add a person", "btn-ghost")}</p>`;
    } else if (tab === "deals") {
      body = `<div class="table-wrap"><table class="table"><thead><tr><th>Deal</th><th>Stage</th><th>Services</th><th>Owner</th><th>Source</th><th>Created</th><th>Outcome</th>${canMoney() ? '<th class="num">Value</th>' : ""}</tr></thead><tbody>${deals.map(d => `<tr><td>${dealLink(d, "strong")}<span class="sub">${d.kind === "existing" ? "Existing client" : "New business"}</span></td><td>${stageBadge(d.stage)}</td><td><div class="chips">${d.services.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div></td><td>${esc(person(d.owner).first)}</td><td>${esc(d.source)}</td><td class="nowrap">${fmtDate(d.created, true)}</td><td>${d.won ? "Signed " + fmtDate(d.won, true) : d.lostReason ? esc(d.lostReason) : d.stage === "no_answer" ? "Quote expired" : esc(d.nextStep || "")}</td>${canMoney() ? `<td class="num">${money(d.value)}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
    } else if (tab === "activity") {
      body = `<section class="card"><div class="card-head"><h2>Everything on this account</h2><div class="row">${off("Log a call", "btn-ghost btn-sm")}${off("Add a note", "btn-ghost btn-sm")}</div></div>${timeline(acts)}</section>`;
    } else if (tab === "money" && canMoney()) {
      const won = deals.filter(d => d.stage === "won");
      body = `<div class="grid grid-2">
        <section class="card"><div class="card-head"><h2>Invoices</h2><span class="small muted">QuickBooks, books side</span></div>${invoices.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Invoice</th><th>For</th><th>Due</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${invoices.map(i => `<tr><td>${esc(i.id)}</td><td>${esc(i.label)}</td><td class="nowrap">${fmtDate(i.due, true)}</td><td><span class="badge ${i.status === "paid" ? "badge-ok" : i.status === "overdue" ? "badge-bad" : ""}">${esc(i.status)}</span></td><td class="num">${money(i.amount)}</td></tr>`).join("")}</tbody></table></div>` : empty("No invoices", "")}</section>
        <section class="card"><div class="card-head"><h2>Value</h2></div><dl class="facts">
          ${c.retainer ? `<div><dt>Retainer</dt><dd class="big">${money(c.retainer.monthly)}/mo</dd></div><div><dt>Per year</dt><dd>${money(c.retainer.monthly * 12)}</dd></div>` : ""}
          <div><dt>Signed, all time</dt><dd class="big">${money(won.reduce((s, d) => s + d.value, 0))}</dd></div>
          <div><dt>Open pipeline</dt><dd>${money(open.reduce((s, d) => s + d.value, 0))}</dd></div>
          ${c.ads ? `<div><dt>Ad spend this month</dt><dd>${money(c.ads.spent)} of ${money(c.ads.plan)}</dd></div>` : ""}
        </dl><p class="tiny muted" style="margin:.75rem 0 0">Fees come from quotes and billing, never typed here twice. Margins stay on the books side.</p></section></div>`;
    }
    return `
      <div class="crumbs"><a href="#/clients">Clients</a></div>
      <div class="page-head">
        <div><h1>${esc(c.name)} ${langTag(c.lang)}</h1><p class="lead">${statusBadge(c)} · ${esc(c.city)}${c.prov ? ", " + esc(c.prov) : ""} · ${esc(person(c.owner).first)} owns the account${c.orchard ? ` · Orchard <code>${esc(c.orchard)}</code>` : ""}</p></div>
        <div class="page-actions">${off("Log an activity", "btn-ghost")}${(state.role === "partner" || state.role === "am") ? off("New deal", "btn-primary") : ""}</div>
      </div>
      ${tabNav}${body}`;
  }

  /* ------------------------------------------------------------------ CONTACTS */
  function viewContacts(q) {
    const search = (q.q || "").toLowerCase();
    const kind = q.kind || "";
    const owner = q.owner || (state.role === "coord" ? "mine" : "");
    let people = D.CONTACTS.filter(p => !company(p.company).spam);
    if (owner === "mine") people = people.filter(p => mine(company(p.company))); else if (owner) people = people.filter(p => company(p.company).owner === owner);
    if (kind) people = people.filter(p => p.kind === kind);
    if (search) people = people.filter(p => (p.name + " " + p.title + " " + company(p.company).name).toLowerCase().includes(search));
    people = people.slice().sort((a, b) => a.name.localeCompare(b.name, "fr-CA"));
    const owners = D.TEAM.filter(t => D.COMPANIES.some(c => c.owner === t.id)).map(t => ({ v: t.id, l: t.first }));
    const sel = (name, label, options, value) => `<select name="${name}" data-filter aria-label="${label}"><option value="">${label}</option>${options.map(o => `<option value="${esc(o.v)}" ${o.v === value ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
    return `
      <div class="page-head"><div><h1>Contacts</h1><p class="lead">The people behind each account, with the language they write in and the channel they prefer. Drafts follow both.</p></div><div class="page-actions">${off("Add a person", "btn-primary")}</div></div>
      <div class="filters" data-filters data-path="contacts">
        <input type="search" name="q" value="${esc(q.q || "")}" placeholder="Search people or companies" data-filter aria-label="Search">
        ${sel("kind", "Any role", [{ v: "decides", l: "Decides" }, { v: "day-to-day", l: "Day to day" }, { v: "billing", l: "Billing" }], kind)}
        ${sel("owner", "Everyone's accounts", [{ v: "mine", l: "My accounts" }, ...owners], owner)}
        <span class="spacer"></span><span class="count">${plural(people.length, "person", "people")}</span></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Company</th><th>Role</th><th>Prefers</th><th>Email</th><th>Phone</th><th>Last contact</th><th>Owner</th></tr></thead><tbody>
        ${people.map(p => { const c = company(p.company); const last = D.ACTIVITIES.filter(a => a.contact === p.id && CONTACT_TYPES.includes(a.type) && isPast(a.at)).sort((a, b) => parse(b.at) - parse(a.at))[0]; return `<tr><td><strong>${esc(p.name)}</strong> ${langTag(p.lang)}<span class="sub">${esc(p.title)}</span></td><td>${coLink(c)}</td><td><span class="badge">${esc(kindLabel(p.kind))}</span></td><td>${esc(p.channel)}</td><td>${esc(p.email)}</td><td class="nowrap">${esc(p.phone)}</td><td class="nowrap">${last ? `${rel(last.at)}<span class="sub">${esc(TYPE_META[last.type].label)}</span>` : '<span class="muted">none</span>'}</td><td>${esc(person(c.owner).first)}</td></tr>`; }).join("")}
      </tbody></table></div>`;
  }

  /* ------------------------------------------------------------------ FOLLOW-UPS */
  function viewFollowups(q) {
    const all = myFollowups();
    if (state.role === "ops") return `<div class="page-head"><div><h1>Follow-ups</h1><p class="lead">The queue holds client email, so it stays with partners, accounts and the coordinators. Ops sees the agent's health in <a href="#/settings">Settings</a>.</p></div></div>`;
    const groups = [["ready", "Drafts ready for review", "Read it, fix it, send it from your own Gmail. Or discard it."], ["suggested", "Suggested, no draft", "The agent noticed something but a conversation beats an email here."], ["held", "Held", "Something is in motion. The agent waits."], ["done", "Done recently", "Closed by a person, with the reason."]];
    const item = f => { const c = company(f.company); const d = f.deal ? deal(f.deal) : null; const p = f.contact ? contact(f.contact) : null; return `
      <section class="card fu-item ${f.status}">
        <div class="card-head"><div><h3>${coLink(c)}${d ? ` · ${dealLink(d)}` : ""}</h3><div class="small muted">${esc(triggerLabel(f.trigger))} · ${p ? "to " + esc(p.name) + " " + langTag(p.lang) : ""} · for ${esc(person(f.owner).first)} · noticed ${rel(f.detected)}</div></div>${fuBadge(f.status)}</div>
        <p class="small"><strong>Why:</strong> ${esc(f.why)}</p>
        ${f.subject ? `<div class="draft"><div class="subj">${esc(f.subject)}</div><div class="from">Draft in ${esc(f.draftIn)} · from ${esc(person(f.owner).name)} · ${f.lang === "fr" ? "French" : f.lang === "bi" ? "French first, English below" : "English"}${f.lang !== "en" ? ' · tagged "[FR – à relire]"' : ""}</div>${esc(f.preview)}</div>` : `<div class="draft">${esc(f.preview)}${f.holdUntil ? ` <span class="muted">Re-checked ${fmtWeekday(f.holdUntil)}.</span>` : ""}</div>`}
        ${f.status === "ready" ? `<div class="row" style="margin-top:.75rem">${off("Open the draft in Gmail", "btn-primary", "In Peach CRM this opens the Gmail draft in your own mailbox. You read, edit and press send there. Links are off in this preview.")}${off("Mark as sent", "btn-ghost", "In Peach CRM this logs the email on the timeline and resets the clock. Saving is off in this preview.")}${off("Hold a week", "btn-ghost")}${off("Discard", "btn-ghost")}</div>` : f.status === "suggested" ? `<div class="row" style="margin-top:.75rem">${off("Add a task", "btn-ghost")}${off("Write a draft for me", "btn-ghost", "In Peach CRM the agent writes the draft in the contact's language and puts it in your Gmail. Nothing sends itself.")}${off("Dismiss", "btn-ghost")}</div>` : f.status === "held" ? `<div class="row" style="margin-top:.75rem">${off("Release now", "btn-ghost")}</div>` : `<p class="tiny muted" style="margin:.5rem 0 0">Closed ${fmtDate(f.doneOn, true)} by ${esc(person(f.owner).first)}.</p>`}
      </section>`; };
    const counts = { ready: all.filter(f => f.status === "ready").length, suggested: all.filter(f => f.status === "suggested").length, held: all.filter(f => f.status === "held").length, done: all.filter(f => f.status === "done").length };
    return `
      <div class="page-head"><div><h1>Follow-ups</h1><p class="lead">The agent scans the pipeline and the accounts every business morning and writes the first draft. A person reads, edits and sends. Nothing sends itself.</p></div>
        <div class="page-actions"><span class="badge badge-primary">${counts.ready} ready</span><span class="badge badge-warn">${counts.suggested} suggested</span><span class="badge">${counts.held} held</span></div></div>
      <div class="fu">
        <div class="stack">${groups.map(([s, title, help]) => { const items = all.filter(f => f.status === s); return items.length ? `<div><h2 style="margin:.25rem 0 .1rem">${title}</h2><p class="small muted">${help}</p><div class="stack">${items.map(item).join("")}</div></div>` : ""; }).join("")}</div>
        <div class="stack">
          <div class="rule"><h3>The rule</h3><p><strong>Nothing sends itself.</strong> Every message lands as a Gmail draft in the sender's own mailbox. A workflow that resolves to send instead of draft fails on the spot. The only automatic client emails are the signed-quote confirmation and MeetPeach's booking emails.</p></div>
          <section class="card"><div class="card-head"><h3>What it watches</h3></div><ul class="list compact">
            <li><div class="body"><div class="title">Quote viewed, not signed</div><div class="meta">A real client view, 7 days, no signature. Internal views never count.</div></div></li>
            <li><div class="body"><div class="title">Quote about to expire</div><div class="meta">Unsigned and 3 days from expiry. The strongest trigger: a real deadline.</div></div></li>
            <li><div class="body"><div class="title">Lead gone quiet</div><div class="meta">An open lead with no contact in 14 days.</div></div></li>
            <li><div class="body"><div class="title">Client gone quiet</div><div class="meta">An active account with no contact in 30 days; a past client in 90.</div></div></li>
            <li><div class="body"><div class="title">Retainer renewal</div><div class="meta">60 days out. Suggests a conversation, not an email.</div></div></li>
          </ul><p class="tiny muted" style="margin:.6rem 0 0">Thresholds are a partner's to confirm. They live in Settings, not in anyone's memory.</p></section>
          <section class="card"><div class="card-head"><h3>When it stays quiet</h3></div><ul class="list compact">
            <li><div class="body"><div class="title">We viewed our own quote</div><div class="meta">Internal views are flagged on the quote page and ignored.</div></div></li>
            <li><div class="body"><div class="title">A human wrote recently</div><div class="meta">If anyone at Peach emailed them this week, no draft.</div></div></li>
            <li><div class="body"><div class="title">Deal closed offline</div><div class="meta">Signed, declined or handled by phone are hard stops.</div></div></li>
            <li><div class="body"><div class="title">Two triggers, one client</div><div class="meta">One draft. The quote wins.</div></div></li>
            <li><div class="body"><div class="title">No confident recipient</div><div class="meta">Flagged for a person instead of guessing.</div></div></li>
          </ul></section>
          <section class="card"><div class="card-head"><h3>Last 30 days</h3></div><dl class="facts"><div><dt>Drafts written</dt><dd class="big">11</dd></div><div><dt>Sent by a person</dt><dd class="big">7</dd></div><div><dt>Discarded</dt><dd class="big">3</dd></div><div><dt>Replies within a week</dt><dd class="big">4</dd></div></dl><p class="tiny muted" style="margin:.6rem 0 0">Honest numbers or none: a draft counts as sent only when Gmail says so.</p></section>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ ACTIVITY */
  function viewActivity(q) {
    const group = q.group || "";
    const co = q.company || "";
    const GROUPS = { client: ["form", "email_in", "sms", "quote_viewed", "quote_signed"], team: ["email_out", "call", "meeting", "note", "task"], quotes: ["quote_sent", "quote_viewed", "quote_signed", "proposal"], auto: ["system", "email_draft"] };
    let acts = D.ACTIVITIES.slice();
    if (state.role === "coord") acts = acts.filter(a => mine(company(a.company)));
    if (group) acts = acts.filter(a => GROUPS[group].includes(a.type));
    if (co) acts = acts.filter(a => a.company === co);
    acts.sort((a, b) => parse(b.at) - parse(a.at));
    const cos = visibleCompanies().filter(c => D.ACTIVITIES.some(a => a.company === c.id)).sort((a, b) => a.name.localeCompare(b.name, "fr-CA"));
    const sel = (name, label, options, value) => `<select name="${name}" data-filter aria-label="${label}"><option value="">${label}</option>${options.map(o => `<option value="${esc(o.v)}" ${o.v === value ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
    return `
      <div class="page-head"><div><h1>Activity</h1><p class="lead">Everything that happened with every client, from every connection, in one timeline. Most of it was never typed by anyone.</p></div><div class="page-actions">${off("Log an activity", "btn-primary")}</div></div>
      <div class="filters" data-filters data-path="activity">
        ${sel("group", "Everything", [{ v: "client", l: "From clients" }, { v: "team", l: "From the team" }, { v: "quotes", l: "Quotes and proposals" }, { v: "auto", l: "Automations" }], group)}
        ${sel("company", "Any client", cos.map(c => ({ v: c.id, l: c.name })), co)}
        <span class="spacer"></span><span class="count">${plural(acts.length, "entry", "entries")}</span></div>
      <section class="card">${timeline(acts)}</section>`;
  }

  /* ------------------------------------------------------------------ REPORTS */
  function viewReports() {
    const open = openDeals();
    const openValue = open.reduce((s, d) => s + d.value, 0);
    const weighted = open.reduce((s, d) => s + d.value * d.probability / 100, 0);
    const closed90 = D.DEALS.filter(d => CLOSED.includes(d.stage) && d.stageChanged && daysAgo(d.stageChanged) <= 90);
    const won90 = closed90.filter(d => d.stage === "won");
    const winRate = closed90.length ? Math.round(won90.length / closed90.length * 100) : 0;
    const wonAll = D.DEALS.filter(d => d.stage === "won" && d.won);
    const avgDays = wonAll.length ? Math.round(wonAll.reduce((s, d) => s + daysBetween(parse(d.created), parse(d.won)), 0) / wonAll.length) : 0;
    const mrr = D.COMPANIES.filter(c => c.retainer).reduce((s, c) => s + c.retainer.monthly, 0);
    const newLeads30 = D.DEALS.filter(d => !d.spam && d.kind === "new" && daysAgo(d.created) <= 30);

    const byStage = D.STAGES.filter(s => !CLOSED.includes(s.id)).map(s => { const ds = open.filter(d => d.stage === s.id); return { label: s.label, v: ds.reduce((x, d) => x + d.value, 0), tip: plural(ds.length, "deal") }; });
    const months = []; for (let i = 5; i >= 0; i--) { const dt = new Date(TODAY); dt.setMonth(dt.getMonth() - i, 1); months.push(dt); }
    const byMonth = months.map(m => { const key = m.toISOString().slice(0, 7); const ds = D.DEALS.filter(d => d.stage === "won" && d.won && d.won.slice(0, 7) === key); return { label: m.toLocaleDateString("en-CA", { month: "short", timeZone: TZ }), v: ds.reduce((s, d) => s + d.value, 0), tip: plural(ds.length, "deal signed", "deals signed"), open: key === D.TODAY.slice(0, 7) }; });
    const last90 = D.DEALS.filter(d => !d.spam && d.kind === "new" && daysAgo(d.created) <= 90);
    const bySource = D.SOURCES.map(s => ({ label: s, v: last90.filter(d => d.source === s).length })).filter(r => r.v).sort((a, b) => b.v - a.v);
    const fyStart = "2026-10-01";
    const fyWon = D.DEALS.filter(d => d.stage === "won" && d.won && d.won >= fyStart);
    const byService = D.SERVICES.map(s => ({ label: s, v: fyWon.filter(d => d.services[0] === s).reduce((x, d) => x + d.value, 0), tip: plural(fyWon.filter(d => d.services[0] === s).length, "deal") })).filter(r => r.v).sort((a, b) => b.v - a.v);
    const byOwner = D.TEAM.filter(t => open.some(d => d.owner === t.id)).map(t => ({ label: t.first, v: open.filter(d => d.owner === t.id).length, tip: money(open.filter(d => d.owner === t.id).reduce((s, d) => s + d.value, 0)) + " open" })).sort((a, b) => b.v - a.v);
    const byLang = [["en", "English"], ["fr", "French"], ["bi", "Bilingual"]].map(([k, l]) => ({ label: l, v: D.DEALS.filter(d => !d.spam && daysAgo(d.created) <= 180 && d.lang === k).length }));
    const lostReasons = D.DEALS.filter(d => d.stage === "lost" || d.stage === "no_answer");

    return `
      <div class="page-head"><div><h1>Reports</h1><p class="lead">The pipeline, what signed and where leads come from. Fees are read from quotes and billing; margins stay on the books side.</p></div><div class="page-actions">${off("Export CSV", "btn-ghost", "In Peach CRM exports come from the API, so Claude and a spreadsheet get the same numbers. Off in this preview.")}</div></div>
      <div class="stats">
        <div class="stat"><div class="label">Open pipeline</div><div class="value">${moneyK(openValue)}</div><div class="sub">${plural(open.length, "deal")} · ${moneyK(weighted)} weighted</div></div>
        <div class="stat"><div class="label">Win rate, 90 days</div><div class="value">${winRate}%</div><div class="sub">${won90.length} signed of ${closed90.length} decided · expired quotes count as no answer</div></div>
        <div class="stat"><div class="label">Days to sign</div><div class="value">${avgDays}</div><div class="sub">average, created to signed</div></div>
        <div class="stat"><div class="label">Retainers</div><div class="value">${moneyK(mrr)}<span class="muted" style="font-size:.9rem">/mo</span></div><div class="sub">${plural(D.COMPANIES.filter(c => c.retainer).length, "account")} · ${moneyK(mrr * 12)} a year</div></div>
        <div class="stat"><div class="label">New leads, 30 days</div><div class="value">${newLeads30.length}</div><div class="sub">${newLeads30.filter(d => d.source === "Website form").length} from the website form</div></div>
      </div>
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><h2>Open pipeline by stage</h2><span class="small muted">value, CAD</span></div>${hbars(byStage, { fmt: money, head: "Stage", valueHead: "Value", tipHead: "Deals" })}</section>
        <section class="card"><div class="card-head"><h2>Signed by month</h2><span class="small muted">last 6 months · current month in grey</span></div>${columns(byMonth, { fmt: money, valueHead: "Signed", aria: "Signed value by month" })}</section>
        <section class="card"><div class="card-head"><h2>New leads by source</h2><span class="small muted">last 90 days</span></div>${hbars(bySource, { head: "Source", valueHead: "Leads" })}</section>
        <section class="card"><div class="card-head"><h2>Signed by service</h2><span class="small muted">this fiscal year, from Oct 1 · by lead service</span></div>${hbars(byService, { fmt: money, head: "Service", valueHead: "Signed", tipHead: "Deals" })}</section>
        <section class="card"><div class="card-head"><h2>Open deals by owner</h2></div>${hbars(byOwner, { head: "Owner", valueHead: "Open deals", tipHead: "Value" })}</section>
        <section class="card"><div class="card-head"><h2>Leads by language</h2><span class="small muted">last 6 months</span></div>${hbars(byLang, { head: "Language", valueHead: "Leads" })}<p class="tiny muted" style="margin:.6rem 0 0">Drafts, quotes and reports follow the lead's language, so this also says how much French the follow-up agent writes.</p></section>
      </div>
      <section class="card" style="margin-top:1rem"><div class="card-head"><h2>Why we lost or heard nothing</h2><span class="small muted">every reason is recorded when a deal closes</span></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Company</th><th>Deal</th><th>Outcome</th><th>Reason</th><th>When</th><th class="num">Value</th></tr></thead><tbody>${lostReasons.map(d => `<tr><td>${coLink(company(d.company))}</td><td>${dealLink(d)}</td><td>${stageBadge(d.stage)}</td><td>${esc(d.lostReason || "Quote expired without a reply")}</td><td class="nowrap">${fmtDate(d.stageChanged, true)}</td><td class="num">${money(d.value)}</td></tr>`).join("")}</tbody></table></div></section>`;
  }

  /* ------------------------------------------------------------------ SETTINGS */
  function viewSettings(q) {
    const tab = q.tab || "connections";
    const tabs = [["connections", "Connections"], ["pipeline", "Pipeline and rules"], ["team", "Team and access"], ["lists", "Services and sources"]];
    const nav = `<nav class="tabs" aria-label="Settings sections">${tabs.map(([k, l]) => `<a href="#/settings?tab=${k}" ${tab === k ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
    let body = "";
    if (tab === "connections") {
      body = `<div class="table-wrap"><table class="table"><thead><tr><th>Connection</th><th>State</th><th>What it feeds</th><th>Last event</th><th>Looked after by</th></tr></thead><tbody>${D.INTEGRATIONS.map(i => `<tr><td><strong>${esc(i.name)}</strong></td><td>${intBadge(i.state)}</td><td>${esc(i.feeds)}</td><td class="nowrap">${i.last ? when(i.last) : '<span class="muted">·</span>'}</td><td>${esc(i.owner)}</td></tr>`).join("")}</tbody></table></div>
        <p class="small muted" style="margin-top:.75rem">Nothing here is new plumbing. Each connection already exists in the Ops estate and already lands in Orchard or n8n; the CRM reads from them. Two are new: the books-side invoice feed and the Claude connector.</p>`;
    } else if (tab === "pipeline") {
      body = `<div class="grid grid-2">
        <section class="card"><div class="card-head"><h2>Stages</h2>${off("Edit", "btn-quiet")}</div><ul class="list compact">${D.STAGES.map(s => `<li>${stageBadge(s.id)}<div class="body"><div class="meta">${esc(s.help)}</div></div></li>`).join("")}</ul><p class="tiny muted" style="margin:.6rem 0 0">Seven stages on purpose. The monday.com board had four groups and the rest lived in people's heads.</p></section>
        <section class="card"><div class="card-head"><h2>Follow-up thresholds</h2>${off("Edit", "btn-quiet")}</div><dl class="facts">
          <div><dt>Quote viewed, not signed</dt><dd>7 days</dd></div><div><dt>Quote about to expire</dt><dd>3 days before</dd></div><div><dt>Lead gone quiet</dt><dd>14 days</dd></div><div><dt>Client gone quiet</dt><dd>30 days (past clients 90)</dd></div><div><dt>Retainer renewal</dt><dd>60 days before</dd></div><div><dt>Cooldown per client</dt><dd>10 days</dd></div><div><dt>Draft expires</dt><dd>72 hours, re-checked first</dd></div><div><dt>Never chase</dt><dd>Signed · Declined · Handled by phone</dd></div></dl></section>
        <section class="card"><div class="card-head"><h2>What moves a deal on its own</h2></div><ul class="list compact">
          <li><div class="body"><div class="title">Form, info@ email or booking arrives</div><div class="meta">→ Inbound, with triage and a reply draft</div></div></li>
          <li><div class="body"><div class="title">Meeting booked in MeetPeach</div><div class="meta">→ Discovery booked</div></div></li>
          <li><div class="body"><div class="title">Quote minted by the peach-quote skill</div><div class="meta">→ Quoted</div></div></li>
          <li><div class="body"><div class="title">Quote signed</div><div class="meta">→ Signed, project and billing item created</div></div></li>
          <li><div class="body"><div class="title">Quote expires with no reply</div><div class="meta">→ No answer (never Lost)</div></div></li>
        </ul><p class="tiny muted" style="margin:.6rem 0 0">Everything else is a person's call, and every move records who and when.</p></section>
        <section class="card"><div class="card-head"><h2>Rules that don't change</h2></div><ul class="list compact">
          <li><div class="body"><div class="title">One API does everything</div><div class="meta">Screens, PeachOS and Claude call the same API. No screen reads the database directly.</div></div></li>
          <li><div class="body"><div class="title">Permissions live on the server</div><div class="meta">Hiding a button is not a permission.</div></div></li>
          <li><div class="body"><div class="title">Orchard ids, never names</div><div class="meta">Every client and person has the same id as the rest of Orchard.</div></div></li>
          <li><div class="body"><div class="title">Every change is recorded</div><div class="meta">Who, when, old and new, and from which door (web, PeachOS, Claude).</div></div></li>
          <li><div class="body"><div class="title">Nothing is really deleted</div><div class="meta">Archived, and restorable.</div></div></li>
          <li><div class="body"><div class="title">No client email sends itself</div><div class="meta">Drafts only, in your own mailbox.</div></div></li>
        </ul></section></div>`;
    } else if (tab === "team") {
      const can = { partner: ["Everything", "Yes", "Yes", "Yes", "Yes"], am: ["Everything", "Yes", "Yes", "Own and team's", "Yes, on accounts"], coord: ["Own clients first", "No", "Own clients", "Own", "No"], books: ["Money views", "Yes", "Read", "No", "Yes"], ops: ["Connections, no client email", "No", "Read", "No", "No"] };
      body = `<div class="table-wrap"><table class="table"><thead><tr><th>Person</th><th>Role</th><th>Sees</th><th>Fees</th><th>Deals</th><th>Follow-ups</th><th>Money views</th></tr></thead><tbody>${D.TEAM.map(t => { const r = can[t.role]; return `<tr><td>${avatar(t, "sm")} <strong>${esc(t.name)}</strong></td><td>${esc(t.title)}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`; }).join("")}</tbody></table></div>
        <p class="small muted" style="margin-top:.75rem">Same shape as Peach Time: partners and the bookkeeper see fees, account managers see fees on their accounts, coordinators work in hours and dates. Claude gets exactly the rights of the person who connected it.</p>`;
    } else {
      body = `<div class="grid grid-2"><section class="card"><div class="card-head"><h2>Services</h2>${off("Edit", "btn-quiet")}</div><div class="chips">${D.SERVICES.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div><p class="tiny muted" style="margin:.6rem 0 0">The same eight lines as the master service docs, so quotes and deals agree.</p></section>
        <section class="card"><div class="card-head"><h2>Lead sources</h2>${off("Edit", "btn-quiet")}</div><div class="chips">${D.SOURCES.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div></section></div>`;
    }
    return `<div class="page-head"><div><h1>Settings</h1><p class="lead">Who sees what, where the data comes from, and the few rules the agent follows.</p></div></div>${nav}${body}`;
  }

  /* ------------------------------------------------------------------ ABOUT */
  function viewAbout() {
    return `
      <div class="page-head"><div><h1>About this prototype</h1><p class="lead">A clickable preview of Peach CRM: one place for every client, lead and conversation, built on what Peach already runs. Everything in it is fictitious.</p></div></div>
      <div class="prose">
        <div class="callout"><strong>The pitch in one line.</strong> We already capture leads, quotes, meetings, hours and spend automatically. What we don't have is the one record that ties them to a client and a person, and a queue that makes sure nobody is forgotten. That record is the CRM, and it should live in Orchard and look like PeachOS.</div>

        <h2>Why a CRM, and why ours</h2>
        <p>Salesforce and HubSpot are built for sales teams of fifty. Ours is eight people, two of whom price every quote. The expensive part of those tools is the part we would never use (sequences, lead scoring, territories), and the useful part (knowing who said what, when, and what happens next) would still need us to retype what our automations already know.</p>
        <p>Today the lead side lives on the monday.com Leads board, quotes in PeachOS, proposals on the Sales screen, bookings in MeetPeach, hours in Harvest, spend in Orchard and the conversations in eight inboxes. Each piece works. The join between them is a person's memory. That is what the monday.com review this spring is really about.</p>

        <h2>What it does for a small team</h2>
        <ul>
          <li><strong>No double entry.</strong> The website form, info@, MeetPeach, the quote skill, Peach Time and the ad platforms already feed Orchard. The CRM reads from them. People type notes and decisions, nothing else.</li>
          <li><strong>One client record with the Orchard id.</strong> Hours, spend, invoices and quotes land on the right account without matching on names. A prospect that signs becomes a client without a new record.</li>
          <li><strong>A pipeline that moves itself where it safely can.</strong> Inbound, booked, quoted, signed and expired happen on their own. Qualified, lost and no-bid are a person's call, and every move records who and when.</li>
          <li><strong>The follow-up queue.</strong> The agent from the pipeline follow-up plan gets a home: quote viewed, quote expiring, lead quiet, client quiet, renewal due. Every message is a Gmail draft in the sender's own mailbox. Nothing sends itself.</li>
          <li><strong>Account health for the coordinators.</strong> Hours against the retainer, spend against the plan, last contact, next meeting and the renewal date on one page, in hours and dates, not fees.</li>
          <li><strong>Bilingual by default.</strong> Every contact has a language and a preferred channel. Drafts, quotes and reports follow them.</li>
          <li><strong>Ask Claude.</strong> Same API, same permissions. "Who haven't we talked to in 30 days?", "log a call with Nadia", "what's open with Beauséjour?" work without opening a screen. Try the button at the bottom right.</li>
        </ul>

        <h2>How it fits what exists</h2>
        <div class="table-wrap"><table class="table"><thead><tr><th>Today</th><th>With Peach CRM</th></tr></thead><tbody>
          <tr><td>monday.com Leads board (4 groups, Last contact column by hand)</td><td>Pipeline with 7 stages, last contact computed from the timeline. Imported once, then the board is read-only until the review.</td></tr>
          <tr><td>Inbound automation → Monday item + Gmail draft</td><td>Same workflow, lands on a deal in Inbound with its triage and research brief attached.</td></tr>
          <tr><td>Quotes in PeachOS, viewed/signed events in n8n</td><td>Quotes stay where they are. Sent, viewed, expiring and signed show on the deal and drive the stage.</td></tr>
          <tr><td>Sales screen: proposals and RFPs</td><td>Same record, shown on the deal. One entry, two views.</td></tr>
          <tr><td>MeetPeach bookings</td><td>Become meetings on the deal and move it to Discovery booked. Pre-call brief reads the record.</td></tr>
          <tr><td>Peach Time hours, Orchard ad spend</td><td>On the account page as health, with the existing budget alerts.</td></tr>
          <tr><td>Peach app recaps, info@ Sorter</td><td>Become timeline entries on the account. Nobody retypes a meeting.</td></tr>
          <tr><td>Pipeline follow-up agent (roadmap job 8)</td><td>Its queue, ledger and control surface. Drafts only.</td></tr>
          <tr><td>Client hub (Q2)</td><td>Reads the same account record, shows the client their side of it.</td></tr>
        </tbody></table></div>

        <h2>Where it would run</h2>
        <p>The same way as Peach Time, decided for that project in December: its own section of the Orchard database, an API on Cloudflare Workers, PeachOS sign-in, a Claude connector on the Peach Drafts pattern, and the screens as the API's first user. Rates and margins stay on the books side; the CRM shows fees from quotes and billing, never typed twice.</p>

        <h2>What this preview is not</h2>
        <ul>
          <li>Not connected to anything. Every number is invented; the team is shown by role with made-up names.</li>
          <li>Saving, sending, filters that write, exports and sign-in are off. Moving between screens, the filters and the Ask Claude examples work.</li>
          <li>Not a design spec. Layout and wording are a starting point for PeachOS's look.</li>
        </ul>

        <h2>A possible path</h2>
        <div class="phase"><div class="when">Decide</div><div class="what"><strong>Is this the answer to the monday.com question?</strong><span>If yes, the review in Q2 becomes a migration plan instead of a comparison.</span></div></div>
        <div class="phase"><div class="when">Phase 1</div><div class="what"><strong>Clients, contacts, pipeline, timeline</strong><span>Import the Leads board once. Feed it from the form, info@, MeetPeach and quotes. Screens for partners and accounts.</span></div></div>
        <div class="phase"><div class="when">Phase 2</div><div class="what"><strong>Follow-up queue and account health</strong><span>The agent writes drafts into the queue. Peach Time hours and ad spend on the account page. Coordinator screens.</span></div></div>
        <div class="phase"><div class="when">Phase 3</div><div class="what"><strong>Claude connector and PeachOS</strong><span>Ask, log and update from Claude. The Home and Sales screens in PeachOS read the same API.</span></div></div>
        <div class="phase"><div class="when">Later</div><div class="what"><strong>Client hub, books-side invoices, French interface</strong><span>Each reads the record that already exists.</span></div></div>

        <h2>Open questions for the partners</h2>
        <ol>
          <li>Does the CRM own the client record for the whole company, or does Orchard's client list stay the master and the CRM adds to it? (Recommendation: Orchard stays master, CRM adds contacts, deals and activity.)</li>
          <li>Who can see fees on deals: partners and accounts only, as in Peach Time?</li>
          <li>Should the follow-up agent write drafts for coordinators' accounts, or only for partners and accounts in v1?</li>
          <li>Do we import personal Gmail threads into the timeline, or only info@ and what people log? (The pipeline follow-up plan preferred no personal mailbox.)</li>
          <li>The thresholds: 7, 3, 14, 30, 60 days. Frank's to confirm.</li>
        </ol>
        <p class="small muted">Prototype data as of ${fmtDate(D.TODAY, true)} · times in America/Moncton · amounts in CAD · fictitious throughout.</p>
      </div>`;
  }

  /* ------------------------------------------------------------------ ASK CLAUDE */
  function findCompany(q) {
    const words = q.toLowerCase().replace(/[^a-zà-ÿ0-9' ]/gi, " ").split(/\s+/).filter(w => w.length >= 4);
    let best = null, bestScore = 0;
    visibleCompanies().forEach(c => { const name = c.name.toLowerCase(); const score = words.filter(w => name.includes(w)).length; if (score > bestScore) { best = c; bestScore = score; } });
    return bestScore ? best : null;
  }
  function answer(q) {
    const lq = q.toLowerCase();
    const note = s => `<div class="note">${s}</div>`;
    const moneyOr = n => canMoney() ? money(n) : "";
    const scope = state.role === "coord" ? myCompanies() : visibleCompanies();
    if (/(30 days|haven'?t|havent|not (talked|spoken)|quiet|no contact)/.test(lq)) {
      const rows = scope.filter(c => c.status !== "prospect" || companyDeals(c.id).some(isOpen)).map(c => ({ c, lc: lastContact(c.id) })).map(x => ({ c: x.c, days: x.lc ? daysAgo(x.lc.at) : 999 })).filter(x => x.days >= 30).sort((a, b) => b.days - a.days);
      return `<p>${rows.length ? `${plural(rows.length, "account")} with no contact in 30 days${state.role === "coord" ? " among your clients" : ""}:` : "Everyone has been contacted in the last 30 days."}</p>${rows.length ? `<ul>${rows.map(x => `<li>${coLink(x.c)}: ${x.days === 999 ? "no contact recorded" : plural(x.days, "day")} · ${esc(person(x.c.owner).first)} owns it${x.c.status === "past" ? " · past client" : ""}</li>`).join("")}</ul>` : ""}${note("Last contact is computed from the timeline: emails, calls, meetings, texts and signatures. Quote views don't count.")}`;
    }
    if (/expir/.test(lq)) {
      const rows = openDeals().filter(d => d.quote && daysUntil(d.quote.expires) <= 14).sort((a, b) => daysUntil(a.quote.expires) - daysUntil(b.quote.expires));
      return `<p>${rows.length ? "Quotes expiring in the next two weeks:" : "No quotes expire in the next two weeks."}</p>${rows.length ? `<ul>${rows.map(d => `<li>${coLink(company(d.company))}, ${esc(d.quote.id)}: expires ${fmtWeekday(d.quote.expires)} (${plural(daysUntil(d.quote.expires), "day")}) · ${d.quote.views} client ${d.quote.views === 1 ? "view" : "views"}${moneyOr(d.value) ? " · " + moneyOr(d.value) : ""}${D.FOLLOWUPS.some(f => f.deal === d.id && f.status === "ready") ? " · a follow-up draft is ready" : ""}</li>`).join("")}</ul>` : ""}`;
    }
    if (/(pipeline|this month|how (is|are) (we|the)|forecast)/.test(lq)) {
      const open = openDeals();
      const byStage = D.STAGES.filter(s => !CLOSED.includes(s.id)).map(s => ({ s, ds: open.filter(d => d.stage === s.id) })).filter(x => x.ds.length);
      const monthWon = D.DEALS.filter(d => d.stage === "won" && d.won && d.won.slice(0, 7) === D.TODAY.slice(0, 7));
      return `<p>${plural(open.length, "open deal")}${canMoney() ? `, ${money(open.reduce((s, d) => s + d.value, 0))} in total and ${money(open.reduce((s, d) => s + d.value * d.probability / 100, 0))} weighted` : ""}.</p><ul>${byStage.map(x => `<li>${esc(x.s.label)}: ${plural(x.ds.length, "deal")}${canMoney() ? " · " + money(x.ds.reduce((s, d) => s + d.value, 0)) : ""} (${x.ds.map(d => company(d.company).name.split(" ")[0]).join(", ")})</li>`).join("")}</ul><p>Signed this month: ${plural(monthWon.length, "deal")}${canMoney() ? ", " + money(monthWon.reduce((s, d) => s + d.value, 0)) : ""}. ${D.FOLLOWUPS.filter(f => f.status === "ready").length} follow-up drafts are waiting for review.</p>${canMoney() ? "" : note("Fees are for partners and accounts, so this answer is in counts.")}`;
    }
    if (/(log|record|note) (a |the )?(call|meeting|note)/.test(lq) || /^log /.test(lq)) {
      const c = findCompany(q);
      const p = c ? companyContacts(c.id).find(x => lq.includes(x.name.split(" ")[0].toLowerCase())) || companyContacts(c.id)[0] : null;
      const what = q.split(/:\s*/).slice(1).join(": ") || q.replace(/^.*?(call|meeting|note)\s*(with\s+\S+\s+)?(at\s+\S+\s*)?/i, "").trim();
      if (!c) return `<p>Which client is that for? I know ${visibleCompanies().length} in this preview. Try "log a call with Nadia at Riverstone".</p>`;
      return `<p>Here is what I would save on ${coLink(c)}:</p><ul><li><strong>Call</strong> with ${p ? esc(p.name) : "a contact"} · today, 9:40 a.m. · logged by ${esc(me().first)} from Claude</li><li>Note: <em>${esc(what || "(what you said)")}</em></li>${/friday|monday|tuesday|wednesday|thursday|tomorrow|next week/.test(lq) ? `<li>Task: follow through, due ${/friday/.test(lq) ? "Fri Jan 15" : "the date you named"}, for ${esc(me().first)}</li>` : ""}<li>Last contact on the account moves to today. Any quiet-lead follow-up for ${esc(c.name)} is cancelled.</li></ul>${note("Saving is off in this preview. In Peach CRM this writes through the same API as the screens, with your permissions, and the change is recorded as coming from Claude.")}`;
    }
    if (/(draft|check-?in|follow[- ]?up with|email to|write to|nudge)/.test(lq)) {
      const c = findCompany(q);
      if (!c) return `<p>Who should the draft go to? Name the client, for example "draft a check-in to Greenfield Landscaping".</p>`;
      const p = companyContacts(c.id)[0];
      const existing = D.FOLLOWUPS.find(f => f.company === c.id && f.status === "ready");
      return `<p>A check-in to ${esc(p.name)} at ${coLink(c)}, in ${p.lang === "fr" ? "French" : "English"} (that is how ${esc(p.name.split(" ")[0])} writes to us), from ${esc(me().first)}'s mailbox with ${esc(me().first)}'s signature.</p>${existing ? `<p>There is already a draft ready in the <a href="#/followups">follow-up queue</a> for this account, written this morning. I would open that one rather than write a second.</p>` : `<div class="draft"><div class="subj">${p.lang === "fr" ? "Petit suivi" : "Quick check-in"}</div>${p.lang === "fr" ? `Bonjour ${esc(p.name.split(" ")[0])}, je voulais prendre de vos nouvelles et voir si le moment est bon pour reparler de ${esc((companyDeals(c.id).find(isOpen) || {}).title || "la suite")}. Dites-moi ce qui vous convient.` : `Hi ${esc(p.name.split(" ")[0])}, I wanted to check in and see whether now is a good time to pick up ${esc((companyDeals(c.id).find(isOpen) || {}).title || "where we left off")}. Let me know what works.`}</div>`}${note("The draft goes to your Gmail through Peach Drafts. It cannot send. Off in this preview.")}`;
    }
    if (/(open with|what'?s (open|happening|going on)|status of|where (are we|is)|update on)/.test(lq) || findCompany(q)) {
      const c = findCompany(q);
      if (!c) return `<p>Which client? Try "what's open with Hôtel Beauséjour Plage".</p>`;
      const open = companyDeals(c.id).filter(isOpen); const lc = lastContact(c.id); const nm = nextMeeting(c.id); const tasks = D.TASKS.filter(t => t.company === c.id && !t.done); const fl = flags(c); const fus = D.FOLLOWUPS.filter(f => f.company === c.id && f.status !== "done");
      return `<p>${coLink(c)} is ${c.status === "retainer" ? "a retainer client" : c.status === "active" ? "an active project client" : c.status === "past" ? "a past client" : "a prospect"}, ${esc(person(c.owner).first)}'s account.</p><ul>
        ${open.length ? open.map(d => `<li>Open: ${dealLink(d)} in ${esc(stage(d.stage).label)}${canMoney() ? ", " + money(d.value) : ""}${d.nextStep ? ". Next: " + esc(d.nextStep) : ""}</li>`).join("") : "<li>No open deals.</li>"}
        <li>Last contact: ${lc ? `${rel(lc.at)}, ${esc(lc.summary)}` : "none recorded"}</li>
        ${nm ? `<li>Next meeting: ${when(nm.at)} (${esc(nm.via)})</li>` : ""}
        ${c.hours ? `<li>Hours: ${c.hours.used} of ${c.hours.budget} ${c.retainer ? "this month" : "on the project"}</li>` : ""}
        ${tasks.length ? `<li>Tasks: ${tasks.map(t => esc(t.title) + " (" + fmtWeekday(t.due) + ")").join("; ")}</li>` : ""}
        ${fus.length ? `<li>Follow-ups: ${fus.map(f => esc(triggerLabel(f.trigger)) + " (" + f.status + ")").join("; ")}</li>` : ""}
        ${fl.length ? `<li>Watch: ${fl.map(f => esc(f.text)).join("; ")}</li>` : ""}</ul>`;
    }
    return `<p>In this preview I only know a handful of questions. Try one of these:</p><ul>${D.ASK_EXAMPLES.map(e => `<li><button type="button" class="link-like" data-action="ask-example" data-q="${esc(e)}" style="font:inherit;background:none;border:0;padding:0;color:var(--primary);cursor:pointer;text-align:left">${esc(e)}</button></li>`).join("")}</ul>${note("In Peach CRM, Claude reads and writes through the same API as the screens, with exactly your permissions.")}`;
  }
  function renderAsk() {
    const body = $("#ask-body");
    if (!state.ask.length) {
      body.innerHTML = `<p class="small muted">Ask in plain words. Claude answers from the same records you see here, as ${esc(me().first)}, and can log and draft for you. In this preview it knows these:</p><div class="examples">${D.ASK_EXAMPLES.map(e => `<button type="button" data-action="ask-example" data-q="${esc(e)}">${esc(e)}</button>`).join("")}</div>`;
      return;
    }
    body.innerHTML = state.ask.map(m => m.q ? `<div class="msg q"><span>${esc(m.q)}</span></div>` : `<div class="msg a">${m.a}</div>`).join("") + `<div class="examples" style="margin-top:.5rem"><button type="button" data-action="ask-reset" class="small">Start over</button></div>`;
    body.scrollTop = body.scrollHeight;
  }
  function ask(q) {
    if (!q.trim()) return;
    state.ask.push({ q });
    state.ask.push({ a: answer(q) });
    renderAsk();
  }
  function openAsk() { $("#ask").setAttribute("open", ""); renderAsk(); setTimeout(() => $("#ask-input").focus(), 50); }
  function closeAsk() { $("#ask").removeAttribute("open"); $("#ask-open").focus(); }

  /* ------------------------------------------------------------------ toasts */
  function toast(text) {
    const region = $("#toasts");
    const el = document.createElement("div");
    el.className = "toast"; el.setAttribute("role", "status");
    el.innerHTML = `<strong>Preview</strong> · ${esc(text)}`;
    region.appendChild(el);
    setTimeout(() => el.remove(), 5500);
  }

  /* ------------------------------------------------------------------ events */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.getAttribute("data-action");
    if (a === "off") { e.preventDefault(); toast(el.getAttribute("data-note") || offNote); }
    else if (a === "board") { state.boardMode = el.getAttribute("data-mode"); localStorage.setItem("peachcrm.board", state.boardMode); render(); }
    else if (a === "ask-close") closeAsk();
    else if (a === "ask-example") { openAsk(); ask(el.getAttribute("data-q")); }
    else if (a === "ask-reset") { state.ask = []; renderAsk(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.matches("#role-select")) {
      state.role = el.value; localStorage.setItem("peachcrm.role", state.role); state.ask = [];
      const { path } = parseHash();
      if (path[0] === "reports" && !["partner", "am"].includes(state.role)) location.hash = "#/home"; else render();
      toast(`Now viewing as ${person(role().who).name}, ${role().label.toLowerCase()}.`);
      return;
    }
    if (el.matches("[data-filter]")) {
      const wrap = el.closest("[data-filters]");
      const q = {};
      wrap.querySelectorAll("[data-filter]").forEach(f => { if (f.value) q[f.name] = f.value; });
      location.hash = withQuery(wrap.getAttribute("data-path"), q);
    }
  });
  document.addEventListener("input", e => {
    if (e.target.matches("input[type=search][data-filter]")) {
      clearTimeout(e.target._t);
      e.target._t = setTimeout(() => { e.target.dispatchEvent(new Event("change", { bubbles: true })); }, 250);
    }
  });
  document.addEventListener("submit", e => {
    if (e.target.id === "ask-form") { e.preventDefault(); const i = $("#ask-input"); ask(i.value); i.value = ""; return; }
    e.preventDefault(); toast(offNote);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#ask").hasAttribute("open")) closeAsk(); });
  $("#ask-open").addEventListener("click", openAsk);
  window.addEventListener("hashchange", () => {
    const { path } = parseHash();
    const view = $("#view");
    const focusSearch = document.activeElement && document.activeElement.matches && document.activeElement.matches("input[type=search]");
    const val = focusSearch ? document.activeElement.value : null;
    render();
    if (focusSearch) { const s = view.querySelector("input[type=search]"); if (s) { s.focus(); s.value = val; s.setSelectionRange(val.length, val.length); } }
    void path;
  });

  if (!location.hash) location.hash = "#/home";
  render();
})();
