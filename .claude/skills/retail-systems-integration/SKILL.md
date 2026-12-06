---
name: retail-systems-integration
description: "POS, inventory, payments (PCI), e-commerce and print-order system integration. Use when choosing or connecting business systems."
user-invocable: false
---

# Retail systems integration

## Reference architecture
- **POS + inventory (single source of truth):** omnichannel platform (for example Shopify POS or Lightspeed) with variant-level (size) inventory, purchase orders, transfers.
- **E-commerce:** the same platform or tightly synced; BOPIS; live stock.
- **Team stores:** per-club storefronts with ordering windows, and roster/size capture.
- **Payments:** integrated processor; PCI-DSS SAQ applies; tokenized cards; no card data stored locally.
- **Accounting:** sync to QuickBooks/Xero (sales, taxes, COGS, payouts).
- **Print orders:** order notes or an app to queue jobs; status updates to customers.
- **Loyalty, CRM and WhatsApp:** customer profiles, size history, size-up reminders.
- **Analytics:** exports or a BI tool for KPIs.

## Selection criteria
Size/variant handling, multi-channel inventory, B2B/team store support, bilingual storefront, cost (est. $300–$700/mo subscriptions), integrations, offline mode (useful in hurricane season), data export.

## Output
A system diagram (list or mermaid), a vendor comparison table, and the integration risks.

---
*Roster skill S20. Preloaded by: `inventory-supply-planner`, `print-production-lead`, `retail-tech-architect`, `ecommerce-developer`, `data-analytics-specialist`.*
