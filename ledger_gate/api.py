import frappe
from frappe import _
from frappe.utils import cstr

from ledger_gate.policy import PENDING, fingerprint, needs_review, review_status
from ledger_gate.review import (
    AUDIT, JUSTIFICATION, ORDER, company_policy, decision_token, latest_review, may_review, record_decision,
)

SCAN_LIMIT = 150
HISTORY_FIELDS = ["purchase_order", "decision", "reviewer", "review_note", "creation", "review_amount", "company_currency"]


def _allowed_orders(statuses):
    return frappe.get_list(
        ORDER,
        filters={"docstatus": ["in", statuses]},
        fields=["name", "company", "supplier", "supplier_name", "transaction_date", "schedule_date", "base_grand_total", "docstatus"],
        order_by="modified desc, name desc",
        limit_page_length=SCAN_LIMIT + 1,
    )


@frappe.whitelist(methods=["GET"])
def get_queue():
    candidates = _allowed_orders([0])
    policies = {}
    orders = []
    for row in candidates[:SCAN_LIMIT]:
        if row.company not in policies:
            policies[row.company] = company_policy(row.company)
        limit, currency = policies[row.company]
        if not needs_review(row.base_grand_total, limit):
            continue
        latest = latest_review(row.name)
        row.status = review_status(frappe.get_doc(ORDER, row.name), limit, latest) if latest else PENDING
        row.currency = currency
        row.total = row.base_grand_total
        orders.append(row)
    return {"orders": orders, "truncated": len(candidates) > SCAN_LIMIT, "scan_limit": SCAN_LIMIT}


@frappe.whitelist(methods=["GET"])
def get_order(name: str):
    order = frappe.get_doc(ORDER, name)
    order.check_permission("read")
    limit, currency = company_policy(order.company)
    revision = fingerprint(order, limit)
    latest = latest_review(order.name)
    covered = needs_review(order.base_grand_total, limit)
    return {
        "name": order.name,
        "company": order.company,
        "supplier": order.supplier_name or order.supplier,
        "transaction_date": order.transaction_date,
        "schedule_date": order.schedule_date,
        "total": order.base_grand_total,
        "currency": currency,
        "order_currency": order.currency,
        "limit": limit,
        "status": review_status(order, limit, latest, revision) if covered else "Below limit",
        "docstatus": order.docstatus,
        "justification": cstr(order.get(JUSTIFICATION)),
        "revision": decision_token(revision, latest),
        "can_review": covered and order.docstatus == 0 and may_review(order),
        "items": [
            {"item_code": item.item_code, "label": item.item_name or item.item_code, "qty": item.qty, "uom": item.uom, "amount": item.amount}
            for item in order.items
        ],
        "history": frappe.get_all(
            AUDIT,
            filters={"purchase_order": order.name},
            fields=HISTORY_FIELDS,
            order_by="creation desc, name desc",
            limit_page_length=25,
        ),
    }


@frappe.whitelist(methods=["GET"])
def get_activity():
    orders = _allowed_orders([0, 1, 2])
    if not orders:
        return []
    return frappe.get_all(
        AUDIT,
        filters={"purchase_order": ["in", [order.name for order in orders[:SCAN_LIMIT]]]},
        fields=HISTORY_FIELDS,
        order_by="creation desc, name desc",
        limit_page_length=80,
    )


@frappe.whitelist(methods=["POST"])
def decide(name: str, decision: str, revision: str, note: str = ""):
    if not name or not revision:
        frappe.throw(_("Reload the order before recording a decision."))
    record_decision(name, decision, note, revision)
    return get_order(name)
