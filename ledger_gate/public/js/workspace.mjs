const glyphs = {
    gate: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 21V8h8v8h-4M8 12h4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
    back: '<path d="M20 12H5m5-5-5 5 5 5"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    external: '<path d="M13 5h6v6m0-6-9 9m0-8H5v13h13v-5"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5m-4.4-2a8 8 0 0 1 13.8-4L20 8M4 16l1.6 2A8 8 0 0 0 19.4 14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    edit: '<path d="m12 5-7 7-1 5 5-1 7-7m-4-4 2-2 4 4-2 2M4 21h16"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Zm8 0v5h5M9 12h6m-6 4h6"/>',
};

const labels = new Map([["Needs review", "pending"], ["Approved", "approved"], ["Changes requested", "changes"]]);
const filters = ["All", ...labels.keys()];
const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

function money(value, currency = "USD") {
    const code = /^[A-Za-z]{3}$/.test(currency || "") ? currency.toUpperCase() : "USD";
    return new Intl.NumberFormat("en", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function date(value) {
    if (!value) return "—";
    const parsed = new Date(String(value).slice(0, 10) + "T00:00:00");
    return Number.isNaN(parsed.valueOf()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(parsed);
}

function badge(status) {
    return `<span class="lg-badge ${labels.get(status) || ""}"><i></i>${escape(status)}</span>`;
}

function historyRow(item, showOrder = false) {
    return `<li class="lg-event">
        <span class="lg-event-icon ${labels.get(item.decision) || ""}">${icon(item.decision === "Approved" ? "check" : "edit")}</span>
        <div><strong>${escape(item.decision)}</strong>${showOrder ? ` <small>${escape(item.purchase_order)}</small>` : ""}
        <small>${escape(item.reviewer)} · ${date(item.creation)}</small>
        ${item.review_note ? `<p>${escape(item.review_note)}</p>` : ""}</div>
        ${showOrder ? `<strong class="lg-event-amount">${money(item.review_amount, item.company_currency)}</strong>` : ""}
    </li>`;
}

function shell(source) {
    const isDemo = Boolean(source.reset);
    return `<div class="lg-layout">
      <header class="lg-mast">
        <div class="lg-mast-inner">
          <button class="lg-brand" data-action="queue" aria-label="LedgerGate home"><span>${icon("gate")}</span>LedgerGate</button>
          <nav class="lg-nav" aria-label="Workspace">
            <button class="lg-nav-button" data-action="queue" aria-current="page">Docket</button>
            <button class="lg-nav-button" data-action="activity">Decision log</button>
          </nav>
          <div class="lg-mast-end">
            <span class="lg-mode"><i></i>${escape(source.mode)}</span>
            ${isDemo ? `<a class="lg-icon-link" href="https://github.com/mohamadmirzaei79/LedgerGate" aria-label="View source code" title="View source code">${icon("external")}</a>` :
                `<button class="lg-icon-link" data-action="purchasing" aria-label="Open ERPNext purchase orders" title="Open ERPNext purchase orders">${icon("external")}</button>`}
          </div>
        </div>
      </header>
      <main class="lg-container">
        <p class="lg-feedback" data-view="feedback" role="status" aria-live="polite" hidden></p>
        <section class="lg-view" data-view="queue" aria-labelledby="lg-queue-title">
          <div class="lg-intro">
            <div><p class="lg-kicker">Purchasing <span>↳</span> Spend control</p><h1 id="lg-queue-title" tabindex="-1">Purchase docket<span>.</span></h1>
              <p class="lg-caption">Draft orders that need a purchasing decision.</p></div>
            <div class="lg-actions">
              ${isDemo ? '<button class="lg-text-button" data-action="reset">Reset demo</button>' : ""}
              <button class="lg-button lg-refresh" data-action="refresh">${icon("refresh")} Refresh</button>
            </div>
          </div>
          <div data-view="featured"></div>
          <section class="lg-register" aria-labelledby="lg-register-title">
            <header class="lg-register-heading"><div><h2 id="lg-register-title">Order register</h2><p data-view="queue-summary"></p></div>
              <label class="lg-search">${icon("search")}<input type="search" placeholder="Search order or supplier" aria-label="Search order or supplier"><kbd aria-hidden="true">/</kbd></label>
            </header>
            <div class="lg-filters" role="group" aria-label="Filter by status">
              ${filters.map((label) => `<button data-action="filter" data-status="${escape(label)}" aria-pressed="${label === "All"}">${escape(label)}</button>`).join("")}
            </div>
            <div data-view="rows"></div>
            <p class="lg-register-footer" data-view="queue-footer"></p>
          </section>
        </section>
        <section class="lg-view lg-review" data-view="detail" aria-label="Purchase order review" hidden></section>
        <section class="lg-view lg-review" data-view="activity" aria-label="Decision log" hidden></section>
      </main>
    </div>`;
}

export function mountWorkspace(root, source) {
    const isDemo = Boolean(source.reset);
    const state = { orders: [], filter: "All", search: "", detail: null, tab: "queue", request: 0,
        busy: false, loading: true, truncated: false, scanLimit: 0 };
    root.innerHTML = shell(source);
    const view = (name) => root.querySelector(`[data-view="${name}"]`);

    function feedback(message, tone = "success") {
        const box = view("feedback");
        box.hidden = !message;
        box.dataset.tone = tone;
        box.textContent = message;
    }

    function setView(tab) {
        state.request += 1;
        state.tab = tab;
        for (const name of ["queue", "detail", "activity"]) view(name).hidden = name !== tab;
        for (const button of root.querySelectorAll(".lg-nav-button")) {
            const current = tab === "detail" ? "queue" : tab;
            if (button.dataset.action === current) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
        }
    }

    function focusView() {
        view(state.tab).querySelector("h1")?.focus();
    }

    function renderFeatured() {
        const first = state.orders.find((order) => order.status === "Needs review") || state.orders[0];
        view("featured").innerHTML = first ? `
          <article class="lg-feature">
            <div class="lg-feature-art" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            <div class="lg-feature-main">
              <p class="lg-kicker">${first.status === "Needs review" ? "Next for review" : "Latest draft"} <span> / </span> ${escape(first.name)}</p>
              <h2>${escape(first.supplier_name || first.supplier)}</h2>
              <span class="lg-feature-total">${money(first.total, first.currency)}</span>
            </div>
            <button class="lg-button lg-feature-cta" data-action="select" data-name="${escape(first.name)}">Open review ${icon("arrow")}</button>
          </article>` : "";
    }

    function renderRows() {
        const search = state.search.trim().toLowerCase();
        const visible = state.orders.filter((order) =>
            (state.filter === "All" || order.status === state.filter) &&
            [order.name, order.supplier_name || order.supplier, order.company].some((value) => String(value || "").toLowerCase().includes(search)));
        const waiting = state.orders.filter((order) => order.status === "Needs review").length;
        view("queue-summary").textContent = state.loading ? "Loading orders…" : `${state.orders.length} orders · ${waiting} awaiting review`;
        view("rows").innerHTML = visible.length ? `
            <div class="lg-row-head" aria-hidden="true"><span>Purchase order</span><span>Required by</span><span>Company total</span><span>Status</span></div>
            <ul class="lg-orders" aria-label="Purchase orders">${visible.map((order) => `<li>
                <button class="lg-row" data-action="select" data-name="${escape(order.name)}">
                  <span class="lg-order-name"><span class="lg-file-icon">${icon("file")}</span>
                    <span><small>${escape(order.name)}</small><strong>${escape(order.supplier_name || order.supplier)}</strong></span></span>
                  <time class="lg-due" datetime="${escape(order.schedule_date)}">${date(order.schedule_date)}</time>
                  <span class="lg-amount">${money(order.total, order.currency)}</span>
                  ${badge(order.status)}
                  <span class="lg-row-arrow">${icon("chevron")}</span>
                </button></li>`).join("")}</ul>` :
            `<p class="lg-empty">${state.loading ? "Loading purchase orders…" : "No orders match these filters."}</p>`;
        view("queue-footer").textContent = state.truncated ? `Policy matches among the ${state.scanLimit} most recently updated drafts.` :
            state.loading ? "" : `${visible.length} of ${state.orders.length} orders`;
    }

    function renderDetail() {
        const order = state.detail;
        const panel = view("detail");
        const back = `<button class="lg-text-button lg-back" data-action="queue">${icon("back")} Back to docket</button>`;
        if (!order) {
            panel.innerHTML = `${back}<div class="lg-empty">Loading purchase order…</div>`;
            return;
        }
        const approvable = order.can_review && order.status !== "Approved";
        const revisions = order.can_review && order.status !== "Changes requested";
        panel.innerHTML = `
          ${back}
          <header class="lg-sheet-header">
            <div><p class="lg-kicker">${escape(order.name)}</p><h1 tabindex="-1">${escape(order.supplier)}</h1>
              <p class="lg-caption">Purchase order · ${escape(order.company)}</p></div>
            ${badge(order.status)}
          </header>
          <div class="lg-sheet-summary">
            <div><small>Company total</small><strong>${money(order.total, order.currency)}</strong></div>
            <div><small>Ordered</small><strong>${date(order.transaction_date)}</strong></div>
            <div><small>Required by</small><strong>${date(order.schedule_date)}</strong></div>
          </div>
          <div class="lg-policy">${icon("lock")}<div><h2>${money(order.limit, order.currency)} company review limit</h2>
            <p>${order.justification ? escape(order.justification) : "This order has no purchase justification."}</p></div></div>
          <section class="lg-sheet-section" aria-labelledby="lg-lines-title">
            <div class="lg-section-title"><h2 id="lg-lines-title">Purchase lines</h2><span>${order.items.length} items</span></div>
            <ul class="lg-lines">${order.items.map((item) => `<li><span><strong>${escape(item.label)}</strong><small>${escape(item.item_code)} · ${escape(item.qty)} ${escape(item.uom)}</small></span><strong>${money(item.amount, order.order_currency)}</strong></li>`).join("")}</ul>
          </section>
          <section class="lg-sheet-section" aria-labelledby="lg-history-title">
            <div class="lg-section-title"><h2 id="lg-history-title">Review history</h2></div>
            ${order.history.length ? `<ul class="lg-events">${order.history.map((item) => historyRow(item)).join("")}</ul>` :
              '<p class="lg-muted">No decisions recorded yet.</p>'}
            ${order.can_review ? '<label class="lg-note">Reviewer note <small>Required when requesting changes</small><textarea rows="2" maxlength="1200" placeholder="Add context for the purchasing team"></textarea></label>' : ""}
          </section>
          <footer class="lg-review-actions">
            ${source.openOrder ? '<button class="lg-button" data-action="open-order">' + icon("external") + ' ERPNext order</button>' : ""}
            ${isDemo && order.status === "Changes requested" ? '<button class="lg-button" data-action="revise">' + icon("edit") + ' Revise sample order</button>' : ""}
            ${isDemo && order.status === "Approved" ? '<button class="lg-button lg-primary" data-action="release">Submit demo order ' + icon("arrow") + '</button>' : ""}
            ${revisions ? '<button class="lg-button" data-action="request">Request changes</button>' : ""}
            ${approvable ? '<button class="lg-button lg-primary" data-action="approve">' + icon("check") + ' Approve order</button>' : ""}
          </footer>`;
    }

    async function openOrder(name) {
        setView("detail");
        const request = state.request;
        state.detail = null;
        renderDetail();
        try {
            const order = await source.detail(name);
            if (request !== state.request) return;
            if (!order) throw new Error("The purchase order could not be found.");
            state.detail = order;
            renderDetail();
            focusView();
        } catch (error) {
            if (request !== state.request) return;
            view("detail").querySelector(".lg-empty").textContent = "Unable to load this purchase order.";
            throw error;
        }
    }

    async function refreshQueue() {
        const response = await source.list();
        state.orders = response.orders;
        state.truncated = response.truncated;
        state.scanLimit = response.scan_limit;
        state.loading = false;
        renderFeatured();
        renderRows();
    }

    async function openActivity() {
        setView("activity");
        const request = state.request;
        const panel = view("activity");
        panel.innerHTML = `<header class="lg-sheet-header"><div><p class="lg-kicker">Purchasing</p>
            <h1 tabindex="-1">Decision log<span>.</span></h1><p class="lg-caption">Recent approvals and change requests.</p></div>
            <button class="lg-button" type="button" data-export disabled>Download log (.json)</button></header>
            <div class="lg-event-body"><p class="lg-empty">Loading decisions…</p></div>`;
        const activity = await source.activity();
        if (request !== state.request) return;
        panel.querySelector(".lg-event-body").innerHTML = activity.length ?
            `<ul class="lg-events lg-log-events">${activity.map((item) => historyRow(item, true)).join("")}</ul>` :
            '<p class="lg-empty">There are no decisions to show.</p>';
        const download = panel.querySelector("[data-export]");
        download.disabled = !activity.length;
        download.onclick = () => {
            const exportedAt = new Date().toISOString();
            const report = { mode: source.mode, exportedAt, decisions: activity };
            const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "ledgergate-decisions-" + exportedAt.slice(0, 10) + ".json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        focusView();
    }

    async function refresh() {
        try {
            await refreshQueue();
            if (state.tab === "activity") await openActivity();
            if (state.tab === "detail" && state.detail) await openOrder(state.detail.name);
        } catch (error) {
            state.loading = false;
            renderRows();
            feedback(error.message || "Could not refresh the workspace.", "error");
        }
    }

    function filterBy(status) {
        state.filter = status;
        for (const button of root.querySelectorAll("[data-status]")) {
            button.setAttribute("aria-pressed", String(button.dataset.status === status));
        }
        renderRows();
    }

    async function changeOrder(action, control) {
        const order = state.detail;
        if (!order) return;
        const note = view("detail").querySelector("textarea")?.value.trim() || "";
        if (action === "request" && !note) {
            feedback("Add a reviewer note before requesting changes.", "error");
            view("detail").querySelector("textarea")?.focus();
            return;
        }
        state.busy = true;
        control.disabled = true;
        try {
            if (action === "release") {
                await source.release(order.name);
                setView("queue");
                feedback("Sample order submitted. See its approval in the decision log.");
                focusView();
            } else if (action === "revise") {
                state.detail = await source.revise(order.name);
                feedback("Sample order updated. A new approval is required.");
            } else {
                const decision = action === "approve" ? "Approved" : "Changes requested";
                state.detail = await source.decide(order.name, decision, order.revision, note);
                feedback(`${order.name} · ${decision}`);
            }
            if (state.tab === "detail") {
                renderDetail();
                view("detail").querySelector(".lg-review-actions button")?.focus();
            }
            await refreshQueue();
        } finally {
            control.disabled = false;
            state.busy = false;
        }
    }

    root.addEventListener("input", (event) => {
        if (event.target.type === "search") {
            state.search = event.target.value;
            renderRows();
        }
    });
    root.addEventListener("keydown", (event) => {
        if (state.tab !== "queue" || event.target.matches("input, textarea") || event.key !== "/") return;
        event.preventDefault();
        view("queue").querySelector("input").focus();
    });
    root.addEventListener("click", async (event) => {
        const control = event.target.closest("[data-action]");
        if (!control || !root.contains(control) || state.busy) return;
        const action = control.dataset.action;
        feedback("");
        try {
            if (action === "queue") {
                setView("queue");
                focusView();
            } else if (action === "activity") await openActivity();
            else if (action === "select") await openOrder(control.dataset.name);
            else if (action === "filter") filterBy(control.dataset.status);
            else if (action === "refresh") await refresh();
            else if (action === "open-order") source.openOrder(state.detail.name);
            else if (action === "purchasing") source.openPurchasing();
            else if (action === "reset") {
                source.reset();
                state.search = "";
                view("queue").querySelector("input").value = "";
                filterBy("All");
                await refresh();
            } else await changeOrder(action, control);
        } catch (error) {
            feedback(error.message || "The operation could not be completed. Refresh the workspace and try again.", "error");
        }
    });

    renderRows();
    if (isDemo && new URLSearchParams(location.search).get("view") === "log") state.tab = "activity";
    void refresh();
    return { refresh };
}
