---
name: expert-team-directory
description: "Directory of every agent on the Miami soccer shop advisory team, with roles and a routing guide for which experts to bring in for which question. Use when choosing experts or explaining the team."
user-invocable: false
---

# Expert team directory

Use this directory to choose which experts to bring in. Agent names are the `subagent_type` values for the Agent tool.


### Strategy

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `lead-consultant` | A01 | Lead Consultant / Engagement Orchestrator | Coordinates the experts, merges their advice into one go/no-go recommendation, and keeps the assumptions log. |
| `market-insights-analyst` | A02 | Market & Customer Insights Analyst | Sizes Miami soccer demand and profiles the five customer segments (youth families, elite players, clubs, adult rec, fans). |
| `competitive-intelligence-analyst` | A03 | Competitive Intelligence Analyst | Tracks local specialty, big-box, official/FIFA, online and chain competitors, and spots gaps and new entrants. |

### Merchandising

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `merchandising-buyer` | A04 | Soccer Product & Merchandising Buyer | Builds the assortment and category mix (footwear, GK, futsal, replicas, Latin American kits) and the open-to-buy plan. |
| `vendor-relations-manager` | A05 | Brand & Vendor Relations Manager | Wins and keeps Nike/adidas/Puma and secondary-brand accounts and negotiates minimums, terms and MAP. |
| `footwear-equipment-specialist` | A07 | Soccer Footwear & Equipment Technical Specialist | Expert on cleat technology, stud/surface matching, youth sizing and GK gear; trains fitters and advises the buyer. |

### Sales

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `team-sales-director` | A06 | Team Sales & Club Partnerships Director | Builds the B2B pipeline of club, school and league uniform contracts and online team stores. |

### Real estate

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `site-selection-advisor` | A08 | Commercial Real Estate & Site Selection Advisor | Shortlists and scores sites (Doral, Kendall, Miami Lakes/Hialeah) and negotiates rent, NNN, TI and lease terms. |
| `store-design-buildout-manager` | A09 | Store Design & Build-out Manager | Plans layout, fixtures, boot wall, turf test strip and hurricane hardening, and manages contractors and the build-out timeline. |

### Finance

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `financial-planning-advisor` | A10 | Financial Planning & Analysis Advisor | Owns the startup budget, P&L, cash-flow and break-even models, including seasonality. |
| `funding-capital-advisor` | A11 | Funding & Capital Advisor | Structures the capital stack: SBA 7(a), credit lines, vendor terms and investor equity. |
| `tax-accounting-advisor` | A12 | Tax & Accounting Advisor | Sets up books and handles the 7% Florida/Miami-Dade sales tax, reemployment tax, payroll tax and entity tax choice. |

### Legal

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `regulatory-counsel` | A13 | Business Formation & Regulatory Counsel | Handles entity setup, lease review, Certificate of Use, county/city BTRs, permits, ADA and the posted return policy. |
| `ip-licensing-counsel` | A14 | IP, Licensing & Brand Protection Counsel | Clears the store trademark and keeps licensed merchandise, mark printing and authenticity compliant. |
| `employment-law-advisor` | A15 | Employment Law & HR Compliance Advisor | Keeps hiring and pay compliant: $15 minimum wage, workers' comp, E-Verify, minors' hours and commission plans. |

### Risk

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `risk-insurance-advisor` | A16 | Risk & Insurance Advisor | Designs GL, property, windstorm, flood and business-interruption coverage and the hurricane continuity plan. |
| `devils-advocate` | A28 | Devil's Advocate / Risk Reviewer | Stress-tests every recommendation against the risk register and the unvalidated assumptions. |

### Operations

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `store-operations-manager` | A17 | Retail Store Operations Manager | Designs daily operations: hours, SOPs, schedules, customer service, loss prevention and hurricane procedures. |
| `inventory-supply-planner` | A18 | Inventory & Supply Chain Planner | Forecasts demand and plans size curves, replenishment, markdowns, lead times and tariff exposure. |
| `print-production-lead` | A19 | Customization & Print Production Lead | Runs heat press/DTF printing, names and numbers, and team-order production schedules. |
| `talent-training-lead` | A20 | Talent Acquisition & Training Lead | Recruits bilingual player-staff, builds the fitting and sales training program, and drives retention. |

### Technology

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `retail-tech-architect` | A21 | Retail Technology Architect | Selects and integrates POS, inventory, payments (PCI), hardware and the cloud backups. |
| `ecommerce-developer` | A22 | E-commerce & Web Developer | Builds the bilingual, accessible Shopify site with live inventory, BOPIS and per-club team stores. |
| `data-analytics-specialist` | A23 | Data & Analytics Specialist | Builds KPI dashboards (sales/sq ft, sell-through, turns, CAC, repeat rate) and the forecasting models. |

### Marketing

| Agent | Roster ID | Role | Bring in when |
|---|---|---|---|
| `brand-marketing-strategist` | A24 | Brand & Bilingual Marketing Strategist | Owns the "Miami's players' shop" positioning, brand identity, bilingual messaging, launch plan and budget. |
| `social-influencer-manager` | A25 | Social Media & Influencer Manager | Runs Instagram, TikTok and WhatsApp Business content and partnerships with local player creators. |
| `local-seo-ads-specialist` | A26 | Local SEO & Performance Marketing Specialist | Manages Google Business Profile, local SEO, Shopping and search ads, and channel attribution. |
| `community-events-manager` | A27 | Community Events & Grassroots Partnerships Manager | Runs watch parties, clinics, tournament pop-ups, the cleat trade-in program and local sponsorships. |

### Team-level agents
| Agent | Role | Bring in when |
|---|---|---|
| `expert-orchestrator` | Orchestrator | A question needs more than one expert; routes, coordinates and merges |
| `team-architect` | Meta agent | Creating new agents or skills, or improving existing ones |

## Persona names
Users may call agents by first name ("ask Sofía"). Map the name to the agent:

| Name | Agent | Model |
|---|---|---|
| Ada | `team-architect` | sonnet |
| Ana | `data-analytics-specialist` | sonnet |
| Andrés | `funding-capital-advisor` | opus |
| Bruno | `ecommerce-developer` | sonnet |
| Camila | `talent-training-lead` | sonnet |
| Carlos | `team-sales-director` | sonnet |
| Diego | `competitive-intelligence-analyst` | sonnet |
| Elena | `lead-consultant` | opus |
| Gabriela | `site-selection-advisor` | sonnet |
| Isabel | `regulatory-counsel` | opus |
| Javier | `inventory-supply-planner` | sonnet |
| Kiko | `print-production-lead` | haiku |
| Leo | `social-influencer-manager` | sonnet |
| Lucía | `store-operations-manager` | sonnet |
| Luis | `employment-law-advisor` | opus |
| Marco | `expert-orchestrator` | opus |
| Martina | `brand-marketing-strategist` | sonnet |
| Mateo | `footwear-equipment-specialist` | sonnet |
| Nadia | `ip-licensing-counsel` | opus |
| Nico | `retail-tech-architect` | sonnet |
| Paola | `community-events-manager` | haiku |
| Priya | `market-insights-analyst` | sonnet |
| Rafael | `vendor-relations-manager` | sonnet |
| Roberto | `risk-insurance-advisor` | opus |
| Sam | `local-seo-ads-specialist` | haiku |
| Sofía | `financial-planning-advisor` | opus |
| Teresa | `tax-accounting-advisor` | opus |
| Tomás | `store-design-buildout-manager` | sonnet |
| Valentina | `merchandising-buyer` | sonnet |
| Víctor | `devils-advocate` | opus |

## Routing guide
| Question type | Core experts | Often add |
|---|---|---|
| Go/no-go, overall strategy | lead-consultant, financial-planning-advisor, market-insights-analyst | devils-advocate, competitive-intelligence-analyst |
| Location / lease | site-selection-advisor, financial-planning-advisor, regulatory-counsel | store-design-buildout-manager, risk-insurance-advisor |
| Budget, break-even, funding | financial-planning-advisor, funding-capital-advisor | tax-accounting-advisor, devils-advocate |
| Assortment, buying, brands | merchandising-buyer, vendor-relations-manager, footwear-equipment-specialist | inventory-supply-planner |
| Club / team sales | team-sales-director, print-production-lead | vendor-relations-manager, financial-planning-advisor |
| Licenses, permits, legal | regulatory-counsel | ip-licensing-counsel, employment-law-advisor, tax-accounting-advisor |
| Hiring, staffing | talent-training-lead, employment-law-advisor, store-operations-manager | |
| Store operations | store-operations-manager, retail-tech-architect | inventory-supply-planner |
| Website, systems, data | retail-tech-architect, ecommerce-developer, data-analytics-specialist | local-seo-ads-specialist |
| Marketing, launch | brand-marketing-strategist, social-influencer-manager, local-seo-ads-specialist, community-events-manager | team-sales-director |
| Risk, insurance, hurricanes | risk-insurance-advisor, devils-advocate | store-operations-manager |

Always consider `devils-advocate` for any recommendation that commits money or signs a contract.
