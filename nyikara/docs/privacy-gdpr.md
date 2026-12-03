# Privacy review notes (GDPR / UK GDPR / Israeli Privacy Protection Law) — for legal counsel

This is an engineering checklist, **not legal advice**. A qualified lawyer must approve before launch.

**Personal data processed:** agent/agency contact data; end-client data entered by agents (name, email, phone, party, travel month, notes); public enquiry forms; chat messages with the Concierge; audit IPs.

**Roles (to confirm):** NYIKARA is controller for agent accounts; for end-client data in the CRM, likely agencies are controllers and NYIKARA a processor → a **DPA with each agency** is needed.

Implemented:
* Consent checkbox on public enquiry forms; consent stored with the lead.
* Data minimisation: no passport, payment or health data collected.
* Right to erasure: client "erase" in CRM (deletes the client with notes and tasks, anonymises linked leads, detaches quotes and requests); CSV export for access requests.
* Tenant isolation; access logging; HTTPS + Secure cookies in production.
* AI: with live mode on, chat text is sent to the AI provider — must be disclosed; knowledge mode sends nothing externally.

Open items for decision: privacy notice + cookie notice (he/en); retention periods; international transfer basis (hosting region, AI provider SCCs); Israeli database registration/security regulations applicability; breach-notification procedure; DPA template for agencies.
