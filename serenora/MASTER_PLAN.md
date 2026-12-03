# MASTER PLAN · NYIKARA (working name SERENORA)
Private luxury safari, Tanzania + Zanzibar, sold from Israel. Separate project folder; no other project touched.

## Folders
01-Research · 02-Competitors · 03-Suppliers · 04-Packages · 04-RFQ · 05-Pricing · 06-Finance · 07-Legal · 08-Brand · 09-Website · 10-CRM · 11-Sales · 12-Marketing · 13-SEO-AEO · 14-Training · 15-QA · 16-Launch
Control: STATUS.md · SOURCES.md · DECISIONS.md · BLOCKERS.md · 16-Launch/APPROVALS.md

## The 20 books
| # | Book | File |
|---|---|---|
| 01 | Business Master Plan | 16-Launch/BOOK-01-Business-Master-Plan.md |
| 02 | Competitor Intelligence | 02-Competitors/BOOK-02-Competitor-Intelligence.md |
| 03 | Supplier Directory | 03-Suppliers/BOOK-03-Supplier-Directory.md |
| 04 | Supplier Negotiation | 04-RFQ/BOOK-04-Supplier-Negotiation.md |
| 05 | Hotel & Lodge Encyclopedia | 03-Suppliers/BOOK-05-Hotel-Lodge-Encyclopedia.md |
| 06 | Flight & Ticketing | 04-Packages/BOOK-06-Flight-Ticketing.md |
| 07 | Safari Itinerary | 04-Packages/BOOK-07-Safari-Itinerary.md |
| 08 | Seasonal Pricing | 05-Pricing/BOOK-08-Seasonal-Pricing.md |
| 09 | Financial Model | 06-Finance/BOOK-09-Financial-Model.md |
| 10 | Sales Playbook | 11-Sales/BOOK-10-Sales-Playbook.md |
| 11 | Customer Service Manual | 11-Sales/BOOK-11-Customer-Service-Manual.md |
| 12 | Emergency Response | 14-Training/BOOK-12-Emergency-Response.md |
| 13 | Legal & Compliance Checklist | 07-Legal/BOOK-13-Legal-Compliance-Checklist.md |
| 14 | Brand Guidelines | 08-Brand/BOOK-14-Brand-Guidelines.md |
| 15 | Marketing Strategy | 12-Marketing/BOOK-15-Marketing-Strategy.md |
| 16 | SEO Master Plan | 13-SEO-AEO/BOOK-16-SEO-Master-Plan.md |
| 17 | AEO Master Plan | 13-SEO-AEO/BOOK-17-AEO-Master-Plan.md |
| 18 | Content Calendar | 12-Marketing/BOOK-18-Content-Calendar.md |
| 19 | Safari Professional Training | 14-Training/BOOK-19-Safari-Professional-Training.md |
| 20 | Launch Readiness Checklist | 16-Launch/BOOK-20-Launch-Readiness-Checklist.md |

## How to rebuild
- Price book: `node 05-Pricing/engine/build-pricebook.js`
- Financial model: `python3 06-Finance/build_model.py`
- CRM: `python3 10-CRM/build_crm.py`
- Site: `cd 09-Website && node build.js [--preview]`; QA: `node qa/qa.js`
- Brand book: `node 08-Brand/build-brandbook.js`
- RFQs: `python3 04-RFQ/make_rfqs.py`
