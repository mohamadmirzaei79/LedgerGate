app_name = "ledger_gate"
app_title = "LedgerGate"
app_publisher = "Mohamad Mirzaei"
app_description = "Purchase order spend policy and approvals for ERPNext"
required_apps = ["erpnext"]

after_install = "ledger_gate.install.apply_custom_fields"
after_migrate = "ledger_gate.install.apply_custom_fields"

doc_events = {
    "Purchase Order": {
        "before_submit": "ledger_gate.review.enforce_spend_policy",
    },
}

doctype_js = {"Purchase Order": "public/js/purchase_order.js"}
