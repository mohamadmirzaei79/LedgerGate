frappe.ui.form.on("Purchase Order", {
    refresh(frm) {
        if (!frm.is_new() && frm.doc.docstatus === 0) {
            frm.add_custom_button(__("Open LedgerGate"), () => frappe.set_route("ledger-gate"), __("Actions"));
        }
    },
});
