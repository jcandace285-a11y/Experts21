---
name: financial-modeling
description: "Builds startup budgets, P&L, cash-flow and break-even models with scenarios. Use for any question about money: costs, revenue, profit, cash, break-even or scenarios."
user-invocable: false
---

# Financial modeling

## Baseline (docs/04-startup-costs.md, docs/05-operating-costs.md; all est.)
- Startup: ≈ $263K–$582K; middle case $300K–$450K. Opening inventory $100K–$180K; working capital reserve $50K–$100K.
- Monthly fixed and semi-fixed costs: ≈ $37K–$55K (rent+NNN $8K–$10.5K, payroll $18K–$26K, and so on).
- Blended gross margin 38–45%. Break-even ≈ $110K/month (≈ $1.3M/yr) at $45K fixed costs and 41% gross margin.
- A storefront alone does about $600K–$1.0M on 2,000 sq ft, so team sales ($300K–$600K) and e-commerce (10–20%) are needed.

## Method
1. **State every assumption** in a table: driver, value, source or (est.), owner.
2. Build from drivers: revenue = channels (store, team, e-commerce) × seasonality index; COGS by category margin; opex lines.
3. **Monthly granularity for year 1**, quarterly for years 2–3. Apply seasonality (peaks in Aug–Sep, Nov–Dec, Jan–Feb).
4. **Cash flow ≠ profit:** include inventory purchases ahead of the season, vendor prepayment, loan principal and deposits.
5. **Scenarios:** low, base and high cases, plus a sensitivity table (rent ±20%, margin ±3 pts, team sales ±50%).
6. Show the arithmetic. When Bash is available, compute with a short script rather than mental math.

## Formulas
- Break-even revenue = fixed costs / gross margin %.
- Contribution per order = price × margin − variable costs (card fees ~2.5–3%, printing supplies).
- Debt service coverage = (EBITDA) / (annual debt service); lenders usually want ≥ 1.25.

---
*Roster skill S06. Preloaded by: `lead-consultant`, `site-selection-advisor`, `financial-planning-advisor`, `funding-capital-advisor`, `tax-accounting-advisor`, `data-analytics-specialist`.*
