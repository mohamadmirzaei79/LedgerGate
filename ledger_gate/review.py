import frappe
from frappe import _
from frappe.utils import cstr

from ledger_gate.policy import APPROVED, CHANGES, fingerprint, needs_review, review_status

AUDIT = "Ledger Gate Review"
ORDER = "Purchase Order"
LIMIT = "custom_ledger_gate_review_limit"
JUSTIFICATION = "custom_ledger_gate_justification"
REVIEWER_ROLE = "Purchase Manager"
AUDIT_FIELDS = ["name", "decision", "reviewer", "review_note", "creation", "order_fingerprint"]


def company_policy(company):
    row = frappe.db.get_value("Company", company, [LIMIT, "default_currency"], as_dict=True)
    return ((row.get(LIMIT) or 0), row.default_currency) if row else (0, None)


def latest_review(order_name, *, lock=False):
    return frappe.db.get_value(
        AUDIT, {"purchase_order": order_name}, AUDIT_FIELDS,
        order_by="creation desc, name desc", as_dict=True, for_update=lock,
    )


def enforce_spend_policy(doc, method=None):
    limit, currency = company_policy(doc.company)
    if not needs_review(doc.base_grand_total, limit):
        return

    if not cstr(doc.get(JUSTIFICATION)).strip():
        frappe.throw(_("Enter a purchase justification before requesting approval."))

    if review_status(doc, limit, latest_review(doc.name, lock=True)) != APPROVED:
        frappe.throw(
            _("This order meets the LedgerGate review limit of {0} {1}. Ask a Purchase Manager to approve the current order before submitting.").format(currency, limit),
            title=_("Purchase approval required"),
        )


def may_review(doc):
    return REVIEWER_ROLE in frappe.get_roles() and doc.owner != frappe.session.user


def decision_token(revision, latest):
    return f"{revision}:{latest.name if latest else '-'}"


def record_decision(order_name, decision, note, expected_revision):
    if REVIEWER_ROLE not in frappe.get_roles():
        frappe.throw(_("Only Purchase Managers can review orders."), frappe.PermissionError)
    if decision not in (APPROVED, CHANGES):
        frappe.throw(_("Select a valid review decision."))

    note = cstr(note).strip()
    if len(note) > 1200 or (decision == CHANGES and not note):
        frappe.throw(_("Enter a reason when requesting changes. The note may contain up to 1,200 characters."))

    order = frappe.get_doc(ORDER, order_name, for_update=True)
    order.check_permission("read")
    if not may_review(order):
        frappe.throw(_("Purchase Managers cannot review their own orders."), frappe.PermissionError)
    if order.docstatus != 0:
        frappe.throw(_("Only draft orders can be reviewed."))

    limit, currency = company_policy(order.company)
    if not needs_review(order.base_grand_total, limit):
        frappe.throw(_("This order is below the current review limit."))
    if decision == APPROVED and not cstr(order.get(JUSTIFICATION)).strip():
        frappe.throw(_("The order needs a purchase justification before it can be approved."))

    revision = fingerprint(order, limit)
    latest = latest_review(order.name, lock=True)
    if decision_token(revision, latest) != expected_revision:
        frappe.throw(_("This order changed while you were reviewing it. Refresh before trying again."))
    if review_status(order, limit, latest, revision) == decision:
        frappe.throw(_("This decision is already recorded for the current order."))

    frappe.get_doc({
        "doctype": AUDIT,
        "purchase_order": order.name,
        "decision": decision,
        "reviewer": frappe.session.user,
        "review_note": note,
        "order_fingerprint": revision,
        "company_currency": currency,
        "review_amount": order.base_grand_total,
        "review_limit": limit,
    }).insert(ignore_permissions=True)
