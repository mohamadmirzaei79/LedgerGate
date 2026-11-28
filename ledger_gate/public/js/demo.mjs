import { mountWorkspace } from "./workspace.mjs";

const sampleOrders = [
    ["PUR-ORD-2026-0042", "Alder Industrial", "2026-11-26", "2026-12-05", "Needs review", [
        ["PPE-014", "Cut-resistant work gloves", 360, "Pair", 10800],
        ["PPE-027", "Face shields", 120, "Unit", 7680],
        ["PPE-043", "Hearing protection kits", 100, "Kit", 6280],
    ], "Restock protective equipment before the December maintenance shutdown. Current inventory covers the first crew only."],
    ["PUR-ORD-2026-0041", "Vertex Drives", "2026-11-25", "2026-12-08", "Needs review", [
        ["MRO-102", "Variable frequency drives", 4, "Unit", 31960],
    ], "Replace aging drive units on the west assembly line before preventive maintenance."],
    ["PUR-ORD-2026-0040", "Marrow Supply Co.", "2026-11-24", "2026-12-02", "Changes requested", [
        ["FLD-054", "Hydraulic pressure valves", 16, "Unit", 18400],
    ], "Replenish the safety stock of pressure control valves used in the forming cells."],
    ["PUR-ORD-2026-0039", "Lumen Packaging", "2026-11-22", "2026-12-03", "Approved", [
        ["PKG-198", "Recycled shipping cartons", 6500, "Unit", 15600],
    ], "Cover the December dispatch forecast for the Northstar distribution hub."],
    ["PUR-ORD-2026-0038", "Atlas Instruments", "2026-11-21", "2026-12-10", "Needs review", [
        ["MTR-024", "Digital flow meters", 7, "Unit", 19390],
    ], "Standardize the flow meters installed across the finishing lines."],
    ["PUR-ORD-2026-0037", "Cedar Mechanical", "2026-11-20", "2026-12-09", "Approved", [
        ["MRO-230", "Stainless coupling sets", 140, "Set", 17360],
    ], "Purchase spare coupling sets for the next scheduled service window."],
    ["PUR-ORD-2026-0036", "Kestrel Controls", "2026-11-19", "2026-12-15", "Needs review", [
        ["CTL-071", "Programmable relays", 40, "Unit", 22640],
    ], "Replace the control relays in the new sorting line installation."],
];

function buildSample() {
    return sampleOrders.map(([name, supplier, transaction_date, schedule_date, status, lines, justification]) => {
        const items = lines.map(([item_code, label, qty, uom, amount]) => ({ item_code, label, qty, uom, amount }));
        const total = items.reduce((sum, item) => sum + item.amount, 0);
        const order = {
            name, supplier, transaction_date, schedule_date, status, items, justification, total,
            company: "Northstar Works", currency: "USD", order_currency: "USD", limit: 15000,
            docstatus: 0, revision: 1, can_review: true, history: [],
        };
        if (status !== "Needs review") {
            addDecision(order, status, status === "Approved" ? "Quote and delivery date verified." : "Please attach the updated quote.", "Jordan Lee", transaction_date);
        }
        return order;
    });
}

function addDecision(order, decision, review_note, reviewer, creation) {
    order.history.unshift({
        purchase_order: order.name, decision, review_note, reviewer, creation,
        review_amount: order.total, company_currency: order.currency,
    });
    order.status = decision;
    order.revision += 1;
}

let orders = buildSample();
const lookup = (name) => orders.find((order) => order.name === name);
const demo = {
    mode: "Sample data",
    list: async () => ({ orders: orders.filter((order) => order.docstatus === 0), truncated: false }),
    detail: async (name) => structuredClone(lookup(name)),
    activity: async () => orders.flatMap((order) => order.history).sort((a, b) => b.creation.localeCompare(a.creation)),
    async decide(name, decision, revision, note) {
        const order = lookup(name);
        if (order.revision !== revision || order.docstatus !== 0) {
            throw new Error("This purchase order changed. Refresh before reviewing it again.");
        }
        if (decision === "Changes requested" && !note.trim()) {
            throw new Error("Enter a reason for the requested changes.");
        }
        addDecision(order, decision, note, "You (demo)", new Date().toISOString());
        return structuredClone(order);
    },
    async release(name) {
        const order = lookup(name);
        if (order.status !== "Approved") throw new Error("This order still needs approval.");
        order.docstatus = 1;
    },
    async revise(name) {
        const order = lookup(name);
        order.justification += " The supplier has confirmed the revised delivery terms.";
        order.status = "Needs review";
        order.revision += 1;
        return structuredClone(order);
    },
    reset() {
        orders = buildSample();
    },
};

mountWorkspace(document.querySelector("#ledger-gate"), demo);
