"""Pure spend and approval rules shared by the ERPNext hooks and local tests."""

from decimal import Decimal
from hashlib import sha256
import json

APPROVED = "Approved"
CHANGES = "Changes requested"
PENDING = "Needs review"

ORDER_TEXT = (
    "company", "supplier", "transaction_date", "schedule_date", "currency",
    "taxes_and_charges", "apply_discount_on", "payment_terms_template", "terms",
    "shipping_address", "shipping_rule", "incoterm", "named_place",
    "custom_ledger_gate_justification",
)
ORDER_NUMBERS = (
    "conversion_rate", "grand_total", "base_grand_total", "discount_amount",
    "additional_discount_percentage",
)
ITEM_TEXT = (
    "item_code", "description", "uom", "warehouse", "schedule_date", "cost_center",
    "project", "material_request", "material_request_item", "item_tax_template",
)
ITEM_NUMBERS = ("qty", "conversion_factor", "rate", "amount", "base_amount", "discount_percentage")
TAX_TEXT = ("charge_type", "account_head", "row_id", "add_deduct_tax", "category", "included_in_print_rate")
TAX_NUMBERS = ("rate", "tax_amount", "base_tax_amount")
PAYMENT_TEXT = ("payment_term", "due_date", "mode_of_payment")
PAYMENT_NUMBERS = ("invoice_portion", "payment_amount", "base_payment_amount")


def amount(value):
    return Decimal(str(value or 0))


def needs_review(total, limit):
    limit = amount(limit)
    return limit > 0 and amount(total) >= limit


def _snapshot(record, text_fields, numbers):
    return {
        **{key: str(record.get(key) or "") for key in text_fields},
        **{key: format(amount(record.get(key)).normalize(), "f") for key in numbers},
    }


def fingerprint(order, limit):
    snapshot = {
        "version": 1,
        "order": _snapshot(order, ORDER_TEXT, ORDER_NUMBERS),
        "limit": format(amount(limit).normalize(), "f"),
        "items": [_snapshot(row, ITEM_TEXT, ITEM_NUMBERS) for row in order.get("items") or []],
        "taxes": [_snapshot(row, TAX_TEXT, TAX_NUMBERS) for row in order.get("taxes") or []],
        "payments": [_snapshot(row, PAYMENT_TEXT, PAYMENT_NUMBERS) for row in order.get("payment_schedule") or []],
    }
    encoded = json.dumps(snapshot, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()
    return sha256(encoded).hexdigest()


def review_status(order, limit, latest, current_fingerprint=None):
    if latest:
        current_fingerprint = current_fingerprint or fingerprint(order, limit)
        if latest.get("order_fingerprint") == current_fingerprint:
            return latest.get("decision")
    return PENDING
