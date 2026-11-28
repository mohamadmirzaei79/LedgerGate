from frappe.custom.doctype.custom_field.custom_field import create_custom_fields


def apply_custom_fields():
    create_custom_fields(
        {
            "Company": [
                {
                    "fieldname": "custom_ledger_gate_review_limit",
                    "label": "Purchase Review Limit",
                    "fieldtype": "Currency",
                    "options": "default_currency",
                    "insert_after": "default_currency",
                    "non_negative": 1,
                    "description": "Require LedgerGate approval at or above this amount in company currency. Zero disables the policy.",
                },
            ],
            "Purchase Order": [
                {
                    "fieldname": "custom_ledger_gate_justification",
                    "label": "Purchase Justification",
                    "fieldtype": "Small Text",
                    "insert_after": "schedule_date",
                    "description": "Explain the business reason for this order before submitting it for review.",
                },
            ],
        },
        update=False,
    )
