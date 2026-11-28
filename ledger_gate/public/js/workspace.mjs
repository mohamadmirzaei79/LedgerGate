const icons = {
    gate: '<path d="M3 19V7l9-4 9 4v12l-9 4-9-4Z"/><path d="m3 7 9 4 9-4M12 11v12m-5-9 2 1m6 0 2-1"/>',
    inbox: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 13h4l2 3h4l2-3h4M9 8h6"/>',
    history: '<path d="M3 11a9 9 0 1 1 2 7m-2-7V5m0 6h6m3-4v5l3 2"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5m-4.4-2a8 8 0 0 1 13.8-4L20 8M4 16l1.6 2A8 8 0 0 0 19.4 14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    edit: '<path d="m12 5-7 7-1 5 5-1 7-7m-4-4 2-2 4 4-2 2M4 21h16"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Zm8 0v5h5M9 12h6m-6 4h6"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    external: '<path d="M13 5h6v6m0-6-9 9m0-8H5v13h13v-5"/>',
};

const labels = {
    "Needs review": "pending",
    "Approved": "approved",
    "Changes requested": "changes",
};
const filters = ["All", ...Object.keys(labels)];
const statusLabels = ["Needs review", "Approved", "Changes requested"];
const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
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
    return `<span class="lg-badge ${labels[status] || ""}"><i></i>${escape(status)}</span>`;
}

function historyRow(item, showOrder = false) {
    return `<li class="lg-event">
        <span class="lg-event-icon ${labels[item.decision] || ""}">${icon(item.decision === "Approved" ? "check" : "edit")}</span>
        <div><strong>${escape(item.decision)}</strong>${showOrder ? ` <span class="lg-mono">${escape(item.purchase_order)}</span>` : ""}
        <small>${escape(item.reviewer)} · ${date(item.creation)}</small>
        ${item.review_note ? `<p>${escape(item.review_note)}</p>` : ""}</div>
        ${showOrder ? `<strong class="lg-event-amount">${money(item.review_amount, item.company_currency)}</strong>` : ""}
    </li>`;
}

function shell(mode, isDemo) {
    return `<div class="lg-layout">
      <aside class="lg-sidebar" aria-label="Workspace navigation">
        <a class="lg-brand" href="#review-queue" data-action="queue"><span>${icon("gate")}</span>LedgerGate</a>
        <div class="lg-workspace-label"><span class="lg-workspace-mark">${icon("layers")}</span>
          <div><strong>${isDemo ? "Northstar Works" : "ERPNext"}</strong><small>Purchasing workspace</small></div>
        </div>
        <nav class="lg-nav" aria-label="Views">
          <button class="lg-nav-button" data-action="queue" aria-current="page">${icon("inbox")}<span>Review queue</span><b data-view="nav-count"></b></button>
          <button class="lg-nav-button" data-action="activity">${icon("history")}<span>Decision log</span></button>
          ${isDemo ? '<a href="https://github.com/mohamadmirzaei79/LedgerGate" class="lg-nav-button">' + icon("external") + '<span>Source code</span></a>' :
            '<button class="lg-nav-button" data-action="purchasing">' + icon("external") + '<span>ERPNext orders</span></button>'}
        </nav>
        <div class="lg-sidebar-footer">
          <span class="lg-workspace-mark">${icon("lock")}</span>
          <div><strong>${isDemo ? "Purchase Manager" : "ERPNext session"}</strong><small>${isDemo ? "Demo reviewer" : "Site permissions apply"}</small></div>
        </div>
      </aside>
      <main class="lg-main">
        <header class="lg-top">
          <div class="lg-breadcrumb">Purchasing ${icon("chevron")} <strong>Spend controls</strong></div>
          <div><span class="lg-mode"><i></i>${escape(mode)}</span>
          ${isDemo ? '<button class="lg-quiet" data-action="reset">Reset demo</button>' : ""}</div>
        </header>
        <div class="lg-container">
          <div class="lg-title"><div><h1>Purchase approvals</h1><p>Review draft orders that meet your company’s spend limit.</p></div>
            <button class="lg-button lg-refresh" data-action="refresh">${icon("refresh")} Refresh</button>
          </div>
          <div data-view="summary" class="lg-summary"></div>
          <p class="lg-feedback" data-view="feedback" role="status" aria-live="polite" hidden></p>
          <div class="lg-split" id="review-queue" data-view="queue">
            <section class="lg-card lg-queue" aria-labelledby="lg-queue-title">
              <header class="lg-card-header"><div><h2 id="lg-queue-title">Review queue</h2>
                <p>Working drafts that require approval</p></div><span class="lg-count" data-view="count"></span></header>
              <div class="lg-toolbar">
                <label class="lg-search">${icon("search")}<input type="search" placeholder="Search orders or suppliers" aria-label="Search orders or suppliers"></label>
                <label class="lg-filter"><span class="lg-visually-hidden">Status filter</span><select aria-label="Status filter">
                  ${filters.map((label) => `<option>${escape(label)}</option>`).join("")}
                </select></label>
              </div>
              <div data-view="rows" class="lg-table-wrap"></div>
              <footer class="lg-queue-footer" data-view="queue-footer"></footer>
            </section>
            <section class="lg-card lg-detail" data-view="detail" aria-label="Purchase order details"></section>
          </div>
          <section class="lg-card lg-log" data-view="log" aria-label="Decision log" hidden></section>
        </div>
      </main>
    </div>`;
}

export function mountWorkspace(root, source) {
    const isDemo = Boolean(source.reset);
    const state = { orders: [], filter: "All", search: "", selected: null, detail: null, tab: "queue", load: 0,
        busy: false, loading: true, truncated: false, scanLimit: 0 };
    root.innerHTML = shell(source.mode, isDemo);
    const view = (name) => root.querySelector(`[data-view="${name}"]`);

    function feedback(message, tone = "success") {
        const box = view("feedback");
        box.hidden = !message;
        box.dataset.tone = tone;
        box.textContent = message;
    }

    function renderSummary() {
        const totals = Object.fromEntries(statusLabels.map((label) => [label, state.orders.filter((order) => order.status === label).length]));
        view("nav-count").textContent = state.loading ? "" : totals["Needs review"];
        view("summary").innerHTML = `<div class="lg-summary-focus">
            <span class="lg-stat-icon">${icon("layers")}</span>
            <div><small>Orders above policy limit</small><strong>${state.loading ? "—" : state.orders.length}</strong></div>
            <div class="lg-band-art" aria-hidden="true"><i></i><i></i><i></i></div>
          </div>
          ${[["Needs review", "clock"], ["Approved", "check"], ["Changes requested", "edit"]].map(([status, graphic]) =>
            `<div class="lg-stat"><span class="lg-stat-icon ${labels[status]}">${icon(graphic)}</span>
            <div><small>${status === "Approved" ? "Ready to submit" : status}</small><strong>${state.loading ? "—" : totals[status]}</strong></div></div>`).join("")}`;
    }

    function renderRows() {
        const search = state.search.trim().toLowerCase();
        const visible = state.orders.filter((order) =>
            (state.filter === "All" || order.status === state.filter) &&
            [order.name, order.supplier_name || order.supplier, order.company].some((value) => String(value || "").toLowerCase().includes(search)));
        view("count").textContent = state.loading ? "—" : visible.length;
        if (visible.length === 0) {
            view("rows").innerHTML = `<p class="lg-empty">${state.loading ? "Loading purchase orders…" : "No orders match these filters."}</p>`;
        } else {
            view("rows").innerHTML = `<table class="lg-table"><thead><tr><th scope="col">Purchase order</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
                <tbody>${visible.map((order) => `<tr data-pick="${escape(order.name)}" class="${order.name === state.selected ? "lg-selected" : ""}">
                  <td><button data-action="select" data-name="${escape(order.name)}" aria-pressed="${order.name === state.selected}"><strong>${escape(order.name)}</strong><small>${escape(order.supplier_name || order.supplier)}</small></button></td>
                  <td class="lg-amount">${money(order.total, order.currency)}</td><td>${badge(order.status)}</td></tr>`).join("")}</tbody></table>`;
        }
        view("queue-footer").textContent = state.truncated ? `Policy matches among the ${state.scanLimit} most recently updated drafts.` :
            state.loading ? "" : `${visible.length} of ${state.orders.length} orders`;
    }

    function renderDetail() {
        const order = state.detail;
        const panel = view("detail");
        if (!order) {
            panel.innerHTML = `<div class="lg-empty lg-detail-empty">${icon("file")}<h2>${state.selected ? "Loading order…" : "Review an order"}</h2><p>Select a purchase order to see its line items and approval history.</p></div>`;
            return;
        }
        const approvable = order.can_review && order.status !== "Approved";
        const revisions = order.can_review && order.status !== "Changes requested";
        panel.innerHTML = `
          <header class="lg-card-header lg-detail-header">
            <div><span class="lg-overline">Order details</span><h2>${escape(order.name)}</h2>
              <p>${escape(order.supplier)} · ${escape(order.company)}</p></div>
            ${badge(order.status)}
          </header>
          <div class="lg-detail-body">
            <div class="lg-order-meta"><div><small>Company total</small><strong>${money(order.total, order.currency)}</strong></div>
              <div><small>Ordered</small><strong>${date(order.transaction_date)}</strong></div>
              <div><small>Required by</small><strong>${date(order.schedule_date)}</strong></div></div>
            <div class="lg-policy">${icon("lock")}<div><strong>${money(order.limit, order.currency)} company review limit</strong>
              <p>${order.justification ? escape(order.justification) : "This order has no purchase justification."}</p></div></div>
            <div class="lg-section-title"><h3>Purchase lines</h3><span>${order.items.length} items</span></div>
            <ul class="lg-lines">${order.items.map((item) => `<li><span><strong>${escape(item.label)}</strong><small>${escape(item.item_code)} · ${escape(item.qty)} ${escape(item.uom)}</small></span><strong>${money(item.amount, order.order_currency)}</strong></li>`).join("")}</ul>
            <div class="lg-section-title"><h3>Review history</h3></div>
            ${order.history.length ? `<ul class="lg-events">${order.history.map((item) => historyRow(item)).join("")}</ul>` : '<p class="lg-muted">No decisions recorded yet.</p>'}
            ${order.can_review ? '<label class="lg-note">Reviewer note <small>Required when requesting changes</small><textarea rows="2" maxlength="1200" placeholder="Add a note about your decision"></textarea></label>' : ""}
          </div>
          <footer class="lg-detail-footer">
            ${source.openOrder ? '<button class="lg-button" data-action="open-order">' + icon("external") + ' ERPNext order</button>' : ""}
            ${isDemo && order.status === "Changes requested" ? '<button class="lg-button" data-action="revise">' + icon("edit") + ' Revise sample order</button>' : ""}
            ${isDemo && order.status === "Approved" ? '<button class="lg-button lg-primary" data-action="release">Submit demo order ' + icon("arrow") + '</button>' : ""}
            ${revisions ? '<button class="lg-button" data-action="request">Request changes</button>' : ""}
            ${approvable ? '<button class="lg-button lg-primary" data-action="approve">' + icon("check") + ' Approve order</button>' : ""}
          </footer>`;
    }

    async function select(name, restoreFocus = false) {
        const request = ++state.load;
        state.selected = name || null;
        state.detail = null;
        renderRows();
        renderDetail();
        if (restoreFocus) root.querySelector(".lg-selected button")?.focus();
        if (!name) return;
        try {
            const order = await source.detail(name);
            if (request !== state.load) return;
            state.detail = order;
            renderDetail();
        } catch (error) {
            if (request !== state.load) return;
            view("detail").innerHTML = '<p class="lg-empty">The order could not be loaded.</p>';
            feedback(error.message || "Could not load the purchase order.", "error");
        }
    }

    async function refreshQueue() {
        const response = await source.list();
        state.orders = response.orders;
        state.truncated = response.truncated;
        state.scanLimit = response.scan_limit;
        state.loading = false;
        renderSummary();
        const keep = state.orders.find((order) => order.name === state.selected);
        await select(keep?.name || state.orders[0]?.name);
    }

    async function refreshLog() {
        const panel = view("log");
        panel.innerHTML = '<p class="lg-empty">Loading decisions…</p>';
        const activity = await source.activity();
        panel.innerHTML = `<header class="lg-card-header"><div><h2>Decision log</h2><p>Recent approvals and change requests</p></div><span class="lg-count">${activity.length}</span></header>
            ${activity.length ? `<ul class="lg-events lg-log-events">${activity.map((item) => historyRow(item, true)).join("")}</ul>` : '<p class="lg-empty">There are no decisions to show.</p>'}`;
    }

    async function refresh() {
        try {
            await refreshQueue();
            if (state.tab === "activity") await refreshLog();
        } catch (error) {
            state.loading = false;
            renderSummary();
            renderRows();
            renderDetail();
            feedback(error.message || "LedgerGate could not load the workspace.", "error");
        }
    }

    async function navigate(tab) {
        state.tab = tab;
        view("queue").hidden = tab !== "queue";
        view("log").hidden = tab !== "activity";
        for (const control of root.querySelectorAll(".lg-nav-button[data-action]")) {
            if (control.dataset.action === tab) control.setAttribute("aria-current", "page");
            else control.removeAttribute("aria-current");
        }
        if (tab === "activity") await refreshLog();
    }

    async function changeOrder(action, control) {
        const order = state.detail;
        if (state.busy || !order) return;
        const note = root.querySelector("textarea")?.value.trim() || "";
        if (action === "request" && !note) {
            feedback("Add a reviewer note before requesting changes.", "error");
            root.querySelector("textarea")?.focus();
            return;
        }
        state.busy = true;
        control.disabled = true;
        try {
            if (action === "release") {
                await source.release(order.name);
                feedback("Sample order submitted. Its decision history is in the log.");
            } else if (action === "revise") {
                await source.revise(order.name);
                feedback("Sample order updated. A new approval is required.");
            } else {
                const decision = action === "approve" ? "Approved" : "Changes requested";
                await source.decide(order.name, decision, order.revision, note);
                feedback(`${order.name} · ${decision}`);
            }
            await refreshQueue();
            view("detail").querySelector("button")?.focus();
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
    root.addEventListener("change", (event) => {
        if (event.target.tagName === "SELECT") {
            state.filter = event.target.value;
            renderRows();
        }
    });
    root.addEventListener("click", async (event) => {
        const control = event.target.closest("[data-action], [data-pick]");
        if (!control || !root.contains(control) || state.busy) return;
        const action = control.dataset.action || "select";
        event.preventDefault();
        try {
            if (action === "queue" || action === "activity") await navigate(action);
            else if (action === "select") await select(control.dataset.name || control.dataset.pick, true);
            else if (action === "refresh") await refresh();
            else if (action === "open-order") source.openOrder(state.detail.name);
            else if (action === "purchasing") source.openPurchasing();
            else if (action === "reset") {
                source.reset();
                state.selected = null;
                state.search = "";
                state.filter = "All";
                root.querySelector("input").value = "";
                root.querySelector("select").value = "All";
                feedback("");
                await navigate("queue");
                await refresh();
            } else await changeOrder(action, control);
        } catch (error) {
            feedback(error.message || "The operation could not be completed. Refresh the workspace and try again.", "error");
        }
    });

    renderSummary();
    renderRows();
    renderDetail();
    void refresh();
    return { refresh };
}
