from copy import deepcopy
from decimal import Decimal
import unittest

from ledger_gate.policy import APPROVED, CHANGES, PENDING, fingerprint, needs_review, review_status


def order():
    return {
        "company": "Northstar",
        "supplier": "Alder",
        "base_grand_total": 15000,
        "currency": "USD",
        "custom_ledger_gate_justification": "December maintenance",
        "items": [{"item_code": "A", "qty": 5, "rate": 3000, "warehouse": "Main"}],
        "taxes": [{"account_head": "Tax", "tax_amount": 0}],
        "payment_schedule": [{"payment_term": "Net 30", "payment_amount": 15000}],
    }


class SpendPolicyTest(unittest.TestCase):
    def test_limit_is_inclusive_and_zero_disables_it(self):
        self.assertTrue(needs_review("15000.00", Decimal("15000")))
        self.assertFalse(needs_review("14999.99", 15000))
        self.assertFalse(needs_review("15000", 0))

    def test_latest_current_decision_is_used(self):
        purchase = order()
        revision = fingerprint(purchase, 15000)
        self.assertEqual(review_status(purchase, 15000, None), PENDING)
        for decision in (APPROVED, CHANGES):
            latest = {"order_fingerprint": revision, "decision": decision}
            self.assertEqual(review_status(purchase, 15000, latest), decision)

    def test_changes_to_reviewed_fields_invalidate_approval(self):
        original = order()
        latest = {"order_fingerprint": fingerprint(original, 15000), "decision": APPROVED}
        edits = (
            lambda doc: doc.update(supplier="Cedar"),
            lambda doc: doc.update(base_grand_total=16000),
            lambda doc: doc.update(custom_ledger_gate_justification="Emergency service"),
            lambda doc: doc["items"][0].update(qty=6),
            lambda doc: doc["items"][0].update(warehouse="Secondary"),
            lambda doc: doc["taxes"][0].update(tax_amount=2),
            lambda doc: doc["payment_schedule"][0].update(payment_term="Net 60"),
        )
        for edit in edits:
            with self.subTest(edit=edit):
                changed = deepcopy(original)
                edit(changed)
                self.assertEqual(review_status(changed, 15000, latest), PENDING)
        self.assertEqual(review_status(original, 14000, latest), PENDING)

    def test_numeric_representation_and_runtime_metadata_do_not_invalidate(self):
        original = order()
        changed = deepcopy(original)
        changed["modified"] = "2026-11-28 11:43:00"
        changed["base_grand_total"] = Decimal("15000.00")
        changed["items"][0]["qty"] = "5.000"
        self.assertEqual(fingerprint(original, 15000), fingerprint(changed, "15000.00"))


if __name__ == "__main__":
    unittest.main()
