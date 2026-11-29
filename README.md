# LedgerGate

LedgerGate adds a spend approval desk to ERPNext. Buyers can see which draft purchase orders need approval, reviewers can record a decision with context, and ERPNext enforces company policy whenever an order is submitted.

[Try the interactive demo](https://mohamadmirzaei79.github.io/LedgerGate/) · [Installation](#install-on-erpnext-v16)

The workspace adapts a Google Stitch concept into a responsive docket. Search and filter the order register, then open a dedicated review page to inspect the order and record your decision. The Frappe Desk page and browser demo share the same UI. [View the Stitch concept](docs/stitch-concept.webp).

## Walk through an approval

1. Choose **Open review** on the Alder Industrial draft and compare its line items with the company’s **$15,000** review limit.
2. Enter a note and choose **Request changes**. Use **Revise sample order** to see the order return to the review queue.
3. Approve the revised order, submit it in the demo, and open **Decision log** to see both recorded decisions.

The demo runs in the browser using fictional records. **Reset demo** restores the original queue.

## ERPNext customization

| Component | What it does |
| --- | --- |
| Company field | Sets a company-specific threshold in the company’s base currency. The threshold is inclusive and a zero or blank value keeps approval disabled. |
| Purchase Order field | Captures a business justification. Buyers keep using the standard ERPNext form and submission process. |
| Frappe Desk page | Displays a searchable approval queue, order details and purchase lines, approval actions, and the decision log. |
| `before_submit` hook | Stops covered orders without an approval matching their current supplier, totals, line items, taxes, payment schedule, justification, and spend limit. |
| Review API and DocType | Require the Purchase Manager role and read access to the order. Reviewers cannot approve or return their own orders. Decisions and notes are recorded with reviewer identity, timestamp, and a digest of the reviewed order. |

The submission rule runs on the server. The decision endpoint checks both the order digest and the latest review under a database lock, so a stale browser cannot overwrite a newer decision. Review history is exposed through the workspace for orders the signed-in user can read.

## Install on ERPNext v16

From an existing Frappe Bench running Frappe and ERPNext `version-16` on a development site. Frappe v16 requires Python 3.14+ and Node.js 24+.

```bash
bench get-app ledger_gate https://github.com/mohamadmirzaei79/LedgerGate.git
bench --site your-site.local install-app ledger_gate
bench --site your-site.local migrate
bench build --app ledger_gate
```

1. Open a **Company** and set **Purchase Review Limit** to a positive amount.
2. As a buyer, save a draft **Purchase Order** with a justification and a base grand total that meets the limit.
3. As a different user with the **Purchase Manager** role and access to that order, open **LedgerGate** at `/app/ledger-gate` and record your decision.
4. Return to the standard Purchase Order and submit it with a user who has the normal ERPNext submit permission.
5. For a policy check, repeat with a new draft and change an item after approval. ERPNext should block submission until the edited draft is reviewed.

The queue checks the latest 150 visible draft purchase orders. Install and exercise the workflow on a test site before enabling limits on a live company.

## Run locally

```bash
python -m unittest discover -s tests -v
python -m http.server 8000
```

Open `http://localhost:8000` for the sample workspace.

Built as a portfolio project by [Mohamad Mirzaei](https://github.com/mohamadmirzaei79).
