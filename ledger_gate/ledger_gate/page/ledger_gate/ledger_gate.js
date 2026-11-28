frappe.pages["ledger-gate"].on_page_load = async function (wrapper) {
    const page = frappe.ui.make_app_page({ parent: wrapper, title: "LedgerGate", single_column: true });
    const root = document.createElement("div");
    root.className = "lg-root lg-embedded";
    page.main.append(root);

    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = "/assets/ledger_gate/css/workspace.css";
    if (!document.querySelector('link[href="/assets/ledger_gate/css/workspace.css"]')) {
        document.head.append(styles);
    }

    try {
        const { mountWorkspace } = await import("/assets/ledger_gate/js/workspace.mjs");
        const call = async (method, args = {}, type = "GET") => {
            const response = await frappe.call({ method: "ledger_gate.api." + method, args, type });
            return response.message;
        };
        const connect = {
            mode: "Connected",
            list: () => call("get_queue"),
            detail: (name) => call("get_order", { name }),
            activity: () => call("get_activity"),
            decide: (name, decision, revision, note) => call("decide", { name, decision, revision, note }, "POST"),
            openOrder: (name) => frappe.set_route("Form", "Purchase Order", name),
            openPurchasing: () => frappe.set_route("List", "Purchase Order"),
        };
        wrapper.ledgerGate = mountWorkspace(root, connect);
    } catch (error) {
        console.error(error);
        root.textContent = __("LedgerGate assets could not be loaded. Refresh the page or run bench build.");
    }
};

frappe.pages["ledger-gate"].on_page_show = function (wrapper) {
    wrapper.ledgerGate?.refresh();
};
