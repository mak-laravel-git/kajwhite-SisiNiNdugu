# Sisi Ni Ndugu (SNN) — Master Project Context

Version: 3.0 | Updated: 11 December 2026 | Language: English
Audience: AI coding agents, designers, developers, QA and project managers. Internal development reference, not a client-facing proposal.

## 1. How to use this context
Read this entire file before designing or modifying the application. Preserve client-confirmed rules and supplied content. Inspect the actual repository before changing code; this document is not evidence that any feature is already implemented. Maintain a decision log and update this context when the client confirms changes. Never silently convert a proposed feature into an agreed deliverable. Latest explicit client confirmation supersedes older proposals; conflicting client statements require clarification. Do not invent missing organization content, payment details, credentials, legal policy or member records.

Labels: **CONFIRMED** = client statement or agreed offer; **PROPOSED** = implementation recommendation, not client approval; **OPEN** = unresolved decision. The development target is the complete functional Laravel + Inertia React application.

## 2. Project identity, commercial context and objective
- Organization: Sisi Ni Ndugu (SNN), meaning “We are family.” Founded 2025. Tanzanian bereavement support community serving Washington DC, Maryland and Virginia; nonpolitical and nonreligious.
- Client: Kaj (@kajwhite). Reference: https://www.shirikisho.org/ (inspiration, not a design to clone).
- Goal: centralize membership registration, family records, eligibility, mandatory bereavement contributions, campaigns, announcements and administrative reporting; support eligible bereaved families transparently.
- Agreed order: $500, 21 days, one month free post-delivery support; accepted Dec 8 2026; original deadline Dec 29 2026. Scope was not reduced for the discounted price. Verify current order status separately.
- Original scope: six public pages (Home, About, Membership, Testimonials, Announcements, Contact), dynamic homepage statistics, membership portal, admin approval, contribution tracking, receipts, campaigns, announcements, email notifications, reports/export, responsive design, deployment, training and handover. Latest client response replaces proposed online gateway processing with external Zelle payments. Additional claim, import, distribution and policy workflows require scope/effort review where not explicitly agreed.
- Internal history: previous WordPress website could not be recovered according to the user; rebuild assigned to Laravel team. Do not publish this history on the website or in client-facing documents. A Zoom call occurred; its recording/transcript has not been reviewed here. Separate appliance repair website inquiry is NOT part of SNN.
- Requirements document: https://docs.google.com/document/d/1ZNqBAiUQWZpqSpdPGKogRJhia7bngMO28CJ_m0TotUw/edit (earlier scope/clarifications; later client answers reproduced in Appendix A).
- Implementation status: client said “Prototype is good” Dec 9; Dec 10 seller reported application moved to production environment at https://kajwhite-sisinindugu.maktechlaravel.cloud/ and registration/profile/family/next-of-kin development underway. This is reported progress, not independently verified implementation. Inspect repository. The target remains the complete functional application.

## 3. Application architecture and engineering requirements
Build a complete end-to-end Laravel application with Inertia.js and React, as explicitly selected by the development owner. Laravel owns authentication, authorization, routing, validation, persistence, business rules, scheduled tasks, queues and mail. Inertia renders React pages with server-provided props and submits mutations to Laravel routes. Use the existing repository conventions and installed versions; Laravel 13, React 19, TypeScript, Vite and Tailwind are recommended where compatible. Use PostgreSQL or MySQL according to the repository and deployment configuration; database choice is not client-confirmed.

- Organize Laravel routes into public, authenticated member and administrator groups. Use named routes, middleware, Form Requests, policies, Eloquent models, migrations, services/actions, notifications, jobs and scheduled commands. Use Inertia forms, validation errors, flash messages, reusable layouts and server-side pagination. No separate SPA router or API service is necessary unless a concrete integration requires it.
- Persist all operational records in the relational database. All screens, reports and statistics must reflect authorized database queries. Implement working CRUD, file storage, email delivery, exports and state transitions. Use transactions for financial and membership changes; keep audit records. Never use browser storage as the authority for identity, permissions or financial records.
- Suggested domain services: MembershipApproval, MembershipEligibility, CampaignPublication, ContributionVerification, ReceiptIssuance, DistributionReconciliation, MemberImport and NotificationDispatch. Names are recommendations; adapt to repository conventions.
- Zelle transfers occur outside the application; implement actual tracking and reconciliation, not a gateway or automatic bank verification. Require confirmed authorized destination before publishing payment instructions.
- Configure SMTP, queue workers, scheduler, private file storage, backups, TLS and environment secrets. Use local/test mail transport and isolated test databases for automated tests; never seed test identities or send test emails to actual members in the live environment.
- Hostinger KVM 2 VPS is purchased. Verify domain, DNS and authorized deployment access. Suggested Ubuntu/Nginx/PHP-FPM setup, subject to existing infrastructure.

## 4. Brand and visual requirements (CONFIRMED)
Client chat Dec 8, 10:59–11:00 PM: modern, clean, welcoming, compassionate design reflecting bereavement support. Bold headings, simple navigation, generous spacing, simple typography. Deep teal buttons with white text. Become a Member and Member Login must be easy to find on desktop/mobile. Homepage opens with a short who-we-are message, followed by How It Works, Bereavement Campaigns, Membership.

| Token | Value | Use |
|---|---|---|
| Primary | #173F3B | Deep teal, buttons and brand |
| Background | #FAF8F4 | Warm ivory main background |
| Surface | #FFFFFF | Forms and cards |
| Text | #252B29 | Charcoal text |
| Info | #E7EFEB | Soft sage information sections |
| Accent | #B58A4B | Muted gold small accents |

DM Sans for headings/buttons; Source Sans 3 for body/forms/member portal. Proposed: consistent admin typography, semantic status colors with text labels, accessible contrast, restrained shadows and borders, respectful community imagery; avoid distressing funeral imagery and aggressive fundraising aesthetics.
Official asset: `SNN_Logo.pdf` (provided by client). Logo shows community figures around a US flag heart, SISI NI NDUGU wordmark, tagline “Umoja Wetu ndio Udugu Wetu”. Preserve proportions and colors. Use web-compatible derivative if needed, not a redesigned logo. PDF does not guarantee vector artwork. Community photographs: none. Founder photos pending; use initials placeholders, never unrelated portraits as actual founders. Official contacts: WhatsApp +13012817158 and +12407959070; email ssnindugu@gmail.com (preserve exact spelling). Social links: none for now (confirmed Dec 10).

## 5. Roles and access
- Public visitor: approved public content, public campaigns/announcements, membership info, contact, login/register; no private records or testimonial submission.
- Applicant: dashboard accessible before approval; own application/profile only, no membership number before approval. Rejected applicant experience is proposed; show status and support, no eligible benefits.
- Member: own profile, family, next of kin, membership status, contributions/history/receipts; no other member records. Eligibility is distinct from membership approval. Probationary, eligible, overdue, removed/terminated experiences should be represented.
- Two administrators: separate login accounts, same permissions (CONFIRMED). Manage all membership records and administrative functions. No complex RBAC is required for the two confirmed administrators. Three administrative volunteers exist; no portal accounts or access required for now (CONFIRMED Dec 10). Privacy policy mentions authorized volunteers, not a grant of unrestricted access.
- Production: enforce ownership and role checks server-side on every query, download and mutation; protect private claim documents and financial data. Never rely on hidden menu items.

## 6. Membership lifecycle and registration
CONFIRMED (Dec 10 answers supersede earlier broad USA-residency wording): membership restricted to Washington DC, Maryland and Virginia; original policy identifies the Tanzanian community. One-time $20 USD joining fee through Zelle BEFORE administrative approval; no recurring fee. Applicants may access their own dashboard before approval; sequential integer membership number assigned only on approval. Initial 90-day probation starts from actual joining fee payment date, not approval or registration. Existing members are exempt from joining fee and initial probation. Eligibility requires approved active membership, completed applicable probation and no outstanding mandatory contributions. Management may terminate for reasonably suspected fraudulent claims.
Registration fields: full name, email, phone, city/state, next of kin name/relationship/contact number, spouse, father/mother, children, brothers/sisters. Secure login/reset. Proposed multi-step form with dynamic family lists and policy consent. Enforce DMV residence server-side; mandatory field and heritage verification rules remain open.
CONFIRMED: unpaid mandatory contribution becomes overdue at deadline; account suspended seven days AFTER deadline if still unpaid. Late payment is accepted and triggers a new 90-day probation. A removed member waits 90 days before reapplying under original policy, submits a brand new application and undergoes probation again. Suspension is distinct from discretionary removal. Outstanding contributions prevent eligibility even after probation ends. Do not treat historical zero totals as outstanding obligations.
PROPOSED state axes: application pending/approved/rejected/needs information; membership active/suspended/removed/terminated; eligibility probationary/eligible/ineligible; joining fee unpaid/submitted/verified/rejected/exempt; contribution unpaid/submitted/paid/rejected/overdue. Record actual payment date, approval date, joining date, suspension/removal dates, probation periods and reasons separately. Assign numbers atomically. Scheduler must be idempotent; preserve all previous membership and payment history. OPEN: precise late-payment reset anchor, payment during seven-day grace interval, multiple arrears and reinstatement, suspended access/cohort, removal decision, reapplication fee/number and definition of joining date for campaign assignment. Do not silently settle these rules.

## 7. Bereavement campaigns and claims
CONFIRMED: covered death is eligible registered member, spouse, child, sister, brother, mother or father. Funds go to verified next of kin. Members may submit claims from dashboard; administrators may create claims and campaigns too. Admin verifies and accepts claims before campaign publication. Required evidence: death certificate, deceased person's ID, proof of family relationship. Keep evidence private. Proposed claim states submitted/under review/needs information/approved/rejected; separate claim approval from campaign publication.
Mandatory contributions, variable amount manually set by admin based on member numbers, one payment per member per campaign, seven-day deadline from announcement. Late payments accepted; flag overdue and suspend seven days after deadline if unpaid; new 90-day probation on late payment. Newly joined members must contribute when the loss occurred while they had joined; use date of loss, not publication alone. Exact joining-date anchor and suspended/recipient cohort remain OPEN. Pending applicants excluded by proposed default, not confirmed policy.
Administrators may edit published contribution amount or deadline; notify affected members. Preserve version history, existing payments and audit trail; paid-member adjustments/refunds/top-ups and revised deadline effects require confirmation. Do not silently rewrite verified transactions. Proposed states draft/published/closed/archived; snapshot obligations and reconcile changes transactionally. Public campaigns allowed; archived campaigns visible only to members and admins. Exact public fields remain OPEN; never expose evidence or private family data.
Campaign form: title, approved public description, linked claim, date of loss, image, announcement date, deadline, amount, contributor cohort, expected collection, collection method (direct family or SNN), authorized destination, visibility and private notes. Details: paid/unpaid/overdue/pending counts, expected/verified/outstanding totals, obligations, fee and distribution. Admin can identify unpaid members.

## 8. Zelle-only external payment tracking
CONFIRMED: USD, Zelle only, no Stripe/PayPal. Client is arranging official bank account; authorized recipient details pending. Payments occur externally. Campaign contributions go directly to bereaved family, or to SNN account if family requests collection on its behalf. Joining fee is paid before approval. Store campaign-specific collection method and authorized payment destination; never publish unconfirmed bank details.
Members submit payment reference/evidence after external payment; client explicitly accepts PDF or JPEG confirmation. Admin can manually update contribution status. Proposed workflow: member views instructions, pays externally, submits amount/date/reference/evidence, admin verifies/rejects or records reconciled payment, verified payment updates obligation, receipt and reports. No automatic Zelle API or real transfer initiation. Store actual payment date separately from submission/verification dates. Private evidence, MIME/size validation, authorized downloads, audit trail, idempotent transactional verification. One verified payment per obligation; handling of changed campaign amounts remains OPEN.
Dashboard receipts preferred; generate only after verification. Proposed receipt fields: logo, receipt ID, member/name/number, fee or campaign, verified amount USD, Zelle reference/date, verification date; print/download. Do not represent receipt as proof of tax deductibility.

## 9. Administrative fee and fund distribution
CONFIRMED: recipient pays $1 administrative fee per member contribution received, not an extra charge to contributor. Prefer deduction from collected funds; if not feasible recipient pays separately. Example 250 verified contributions × $20 = $5,000; fee $250; net $4,750 if deducted. Direct-to-family transfers are not SNN-held cash; record separate settlement when deduction is not feasible. Track both collection methods distinctly and do not double count direct transfers as SNN disbursements.
Distribution details visible to administrators and relevant bereaved family; admin can disable family visibility for confidentiality. Never expose private distribution records publicly or to unrelated members. Proposed records: campaign, verified recipient, collection method, verified gross, fee, settlement method/status, actual distribution amount/date/reference, remaining balance, visibility flag and notes. No real disbursement integration. Keep joining fees separate. Exact settlement procedure for direct payments remains OPEN.

## 10. Existing member migration and historical contributions
CONFIRMED: client supplied `Sisi Ni Ndugu 12102026 1.xlsx` on Dec 10. Existing members exempt from joining fee and initial probation; preserve membership numbers wherever possible. Client specifically requests ability to manually update historical contribution totals currently recorded as zero because compiling all historical totals takes too long.
Workbook audit (aggregate only; never copy member PII into this context): 296 populated records; highest numeric membership number 296; recorded historical total $52,330; 156 positive totals, 139 zero totals, one missing total. Earlier audit identified one missing membership number, seven duplicate occurrences beyond first, one non-integer number, 14 missing emails, two missing phones, 14 missing addresses and 43 missing next-of-kin names. Revalidate against actual workbook before import; totals are not verified final financial balances.
Source columns: Timestamp; Membership #; First Name; Last Name; Address: City & State; Phone Number; Email; Next of Kin; Spouse Full Name; Children's Name; Father's Full Name; Mother's Full Name; Brother Name; Sister Name; Total Contribution to date. Map original timestamp, name components, contact/location, family and kin; kin relationship/phone absent as separate fields. Normalize mixed phone/address formats, family lists and N/A values without inventing data. Preserve raw source securely for reconciliation.
PROPOSED import: dry-run preview, mapping, duplicate/missing/invalid record review, approved number resolution, transactional idempotent import, batch history. Do not overwrite duplicate members or auto-assign conflicting numbers. Secure single-use activation links for valid emails; admin-assisted correction for missing email; no shared passwords. Account activation approach awaits client approval. Existing historical arrears cannot be inferred from cumulative totals.
CONFIRMED manual historical adjustment; proposed admin member detail screen with imported baseline, current historical amount, verified new contributions, lifetime total, adjustment reason and history. Lifetime total = historical amount + verified new campaign contributions. Record old/new amount, actor, timestamp and reason; preserve original imported value. Zero or blank means potentially incomplete, not proof of nonpayment. Do not fabricate historical campaign transactions or count historical totals as new campaign collections. Protect actual workbook and exports as sensitive personal data.

## 11. Public website requirements
| Route | Content and interactions |
|---|---|
| / | Short intro, How It Works, campaigns, membership, dynamic member/campaign/collected stats, recent announcements, testimonials, CTA/contact |
| /about | Exact About, mission, vision, founders and leadership from Appendix A |
| /membership | Eligibility, fee, probation, contribution rules, covered relations, register/login |
| /campaigns | Proposed public campaign list, search/status/date filters, pagination |
| /campaigns/:id | Approved campaign details, deadline/status, permitted aggregate progress, login CTA |
| /announcements | Death announcements with approved photo/name/summary/date, search/pagination |
| /announcements/:id | Approved death details, related campaign if applicable |
| /testimonials | Approved member testimonials; authenticated submission only |
| /contact | Official contacts, inquiry form, persisted inquiry and submission confirmation |
| /privacy-policy | Client supplied policy; effective date December 12 (2026 inferred); actual technical collection pending |
| /terms-and-conditions | Client supplied terms; effective date December 12 (2026 inferred) |
| /faq | Proposed FAQ based only on confirmed rules |
Header: Home, About, Membership, Campaigns, Announcements, Testimonials, Contact; prominent Become a Member and Member Login. Footer: logo, quick links, contacts, legal pages. No invented social URLs. Public content management and extra pages beyond original six are proposed extensions to support latest requirements.

## 12. Authentication and account access
Routes: /login, /register, /forgot-password, /reset-password, /verify-email, /activate-account, /registration-success, /application-status. Implement Laravel session authentication with secure password hashing, CSRF protection, session regeneration, rate limits, logout and expiring password reset tokens. Email verification is recommended; confirm its effect on access. Applicants can access their own dashboard before approval. Provision the two administrators securely through an authorized administrative or deployment process; no public administrator registration. Admin MFA is recommended. Imported members receive expiring single-use account activation links where valid email addresses exist. Enforce account status, role and ownership in middleware and policies, including direct URL requests. Never disclose whether an unrelated email account exists in password recovery responses.

## 13. Member portal — complete screen inventory
Use responsive sidebar/header, notifications, breadcrumbs, profile menu, status badges, mobile drawer. Each page needs meaningful data, validation, empty/error states and working actions.
| Route under /member | Requirements |
|---|---|
| dashboard | Status, number if approved, fee, probation progress, eligibility, totals, deadlines, recent campaigns/payments/announcements; tailored pending/removed/rejected views |
| profile | View/edit personal/contact/location data, profile photo upload |
| family | Add/edit/remove spouse, parents, children, siblings |
| next-of-kin | Name, relationship, phone, edit |
| membership | Status, approval date, number, eligibility, probation, removal/reapply timeline |
| joining-fee | $20, status, authorized Zelle instructions, reference/proof, receipt |
| campaigns; campaigns/:id | Active/completed, own required amount/status, deadline, instructions |
| contributions; contributions/:id; contributions/submit | Own obligations and external payment confirmation submission |
| outstanding | Unpaid/overdue, amount/deadline, policy reminder |
| payment-history | Own verified/pending/rejected records and filters |
| receipts; receipts/:id | Verified receipt list/detail/print |
| claims; claims/create; claims/:id | Claim submission, private evidence upload and metadata, review timeline |
| distributions; distributions/:id | Restricted relevant recipient view, subject to admin visibility toggle |
| announcements; announcements/:id | Approved announcements |
| testimonials; testimonials/create | Own submissions, moderation status, edit/delete pending |
| notifications | Read/unread, mark read/all, filters |
| settings; security | Profile/preferences, secure password change |
Logout must invalidate the authenticated session. Pending users must not see eligible benefits. Removed users see reason, date and reapply availability; exact continued access is proposed.

## 14. Admin portal — complete screen inventory
Two identical-permission accounts with separate identity and activity history. Responsive layout, search/filter/pagination, confirmation dialogs, forms, export and meaningful actions.
| Route under /admin | Requirements |
|---|---|
| dashboard | Members by status, pending applications/payments, campaigns, joining fees, verified/outstanding totals, admin fees, distributed/pending amounts; growth/collection charts, recent activity |
| applications; applications/:id | Review personal/family/kin/fee, approve/reject/request info, notes, unique number assignment |
| members; members/create; members/:id; members/:id/edit | CRUD, filters by name/email/number/state/status, profile/family/kin/eligibility/fee/contributions/historical contribution adjustment/claims/receipts/activity tabs |
| membership-eligibility | Probation progress, required payments, overdue flags, eligibility review, removal/reapply |
| joining-fees; joining-fees/:id | Unpaid/pending/verified/rejected/exempt, manual verification |
| claims; claims/create; claims/:id | Private review, request info, approve/reject, create campaign |
| campaigns; campaigns/create; campaigns/:id; campaigns/:id/edit; campaigns/:id/contributions | Create/publish/edit/close/archive, cohort, amount/deadline, expected/actual collection, member obligations |
| contributions; contributions/:id | Searchable payment and obligation records |
| payment-verification; payment-verification/:id | Private payment evidence, reference, amount, approve/reject/manual record, notes, receipt |
| outstanding | Unpaid/overdue by member/campaign, days overdue, reminders, membership review, export |
| distributions; distributions/create; distributions/:id | Recipient, collection, fee, distribution record/status/reconciliation |
| administrative-fees | Campaign fee totals and settlement |
| receipts; receipts/:id | Verified receipts and print |
| announcements; announcements/create; announcements/:id/edit | Death photo/name/details, draft/preview/publish/unpublish/archive |
| testimonials; testimonials/:id | Review/approve/reject/hide/remove; approved content public |
| reports; reports/members; reports/contributions; reports/campaigns; reports/joining-fees; reports/outstanding; reports/distributions | Date/campaign/status filters, charts, tables, CSV/print |
| data-import; data-import/history | Proposed Excel/CSV import mapping, validation, duplicates, results, activation |
| email-notifications; email-notifications/compose; email-notifications/templates; email-notifications/history | Email templates, recipients, preview, send/history |
| website-content; website-content/home; website-content/about; website-content/membership; website-content/legal | Edit/preview persisted public content, founders/contact/FAQ/legal |
| contact-messages; contact-messages/:id | Proposed inquiry inbox/status |
| notifications | Admin event notifications |
| settings; settings/general; settings/membership; settings/campaigns; settings/payment; settings/email; settings/privacy; settings/accounts | Organization, currency/timezone, configurable provisional rules, authorized Zelle details, SMTP configuration, privacy, two admins |
| profile | Admin identity/preferences |
System routes /403 and /404. All links must work; no blank or coming-soon screens. Routes are recommended implementation inventory, not a separately approved contract.

## 15. Data model and invariants (PROPOSED engineering design)
Implement normalized relational entities with migrations, foreign keys, indexes and constraints; adapt the schema to actual repository and confirmed rules. Suggested entities:
- users(id, email, role, account_status); member_profiles(user_id, name, phone, country, state, city, membership_number nullable unique, membership_status, approved_at, probation_start/end, joined_at, eligibility_status, imported flag, historical_contribution_cents).
- applications(id, member_id, status, submitted_at, reviewed_by, reviewed_at, reason); family_members(id, member_id, relationship, name); next_of_kin(member_id, name, relationship, phone).
- membership_events(member_id, type, date, actor, reason, reapply_after); joining_fee_obligations(member_id, amount, status, exemption_reason).
- claims(id, member_id, deceased_name, relationship, death_date, recipient_id, status, private_notes); claim_documents(claim_id, private_storage_key, metadata); recipients(id, claim_id, authorized identity/contact).
- campaigns(id, claim_id nullable, title, public_description, private_notes, amount_per_member, date_of_loss, announcement_at, due_at, collection_method, authorized_destination, visibility, status); campaign_obligations(id, campaign_id, member_id, amount_due, status), unique campaign/member.
- payment_submissions(id, obligation_type/id, member_id, amount, reference, proof_key, paid_at, submitted_at, status, verified_by/at, rejection_reason); verified payment unique per obligation; receipts(id, payment_id unique, receipt_number unique, issued_at).
- distributions(id, campaign_id, recipient_id, amount, reference, date, status, recipient_visibility); administrative_fee_records(campaign_id, verified_count, rate, settlement_method/status); avoid double counting and reconcile against verified receipts.
- announcements, testimonials, notifications, email_templates, email_logs, content_pages, contact_messages, import_batches/import_rows, settings, audit_events, historical_contribution_adjustments, campaign_revisions, probation_periods.
Production: money in integer cents or fixed decimal, not floating point; timestamps UTC with display timezone agreed (proposed America/New_York); unique constraints and transactions for approval/payment; immutable audit trail for sensitive changes; private storage signed access; no secrets in logs. Define deadline boundary/timezone and cohort policy with client. Expected total = sum obligations; collected = sum verified payments; outstanding = unpaid obligations, not unverified submissions; fee = verified campaign payment count × 100 cents; distribution balances depend on settlement method. Public statistics derive from approved aggregate definitions, not arbitrary hardcoded totals.

## 16. Notifications, reporting and content
CONFIRMED email events: registration, approval/rejection, activation/reset, new campaign/death announcement, upcoming deadline/overdue reminders, payment verification, membership status updates and published campaign amount/deadline changes. Proposed additional events: payment rejection, claim status, suspension and probation reset. Client has no SMTP provider; guide setup. Implement persisted in-app notifications and queued email delivery. SMTP provider and sender verification required; queue delivery, retry, log without sensitive content. Separate operational notifications from optional preferences. Reports use same records as dashboards; filters and CSV export/print; protect exported personal data. Testimonial submission members only confirmed; admin moderation supported by client (answer “Yes ?”; confirm if necessary). Death announcements confirmed, with photo and death information; publish only approved public details. Content management proposed for supplied text and legal updates; never invent founder biography or legal terms.

## 17. Functional acceptance tests and quality requirements
Use Laravel feature/unit tests with isolated databases, factories and controlled time. Use browser tests for critical workflows where available. Verify successful and invalid submissions, authorization, concurrent requests, transactional rollback and persistence across sessions. Test mail dispatch using Laravel mail/notification fakes in automated tests and verify configured delivery separately. Responsive layouts must work from 320px to desktop; keyboard navigation, semantic headings, focus, labels, contrast, accessible dialogs and intentional table scrolling are required.

Acceptance workflows:
1. Register → pending dashboard without number → $20 Zelle payment and verification → admin approval → unique sequential number → probation measured from actual payment date; concurrent approvals cannot duplicate numbers.
2. Joining fee record → external payment confirmation → authorized verification → receipt; rejection and duplicate prevention.
3. Publish campaign → seven-day deadline → correct member obligations based on date of loss and confirmed joining-date rule; approved public visibility; archived campaigns members-only; repeat publication cannot duplicate obligations.
4. Member submits Zelle confirmation or admin records reconciled payment → verification → paid status, receipt, totals and fee update atomically; reject unauthorized, duplicate and invalid amounts.
5. Deadline passes → overdue → seven days after deadline suspend if unpaid → late payment triggers new 90-day probation; removal separate, with 90-day wait and new application. Test boundary times and unresolved reinstatement rules.
6. Probation time complete but required contribution missing → not eligible; all requirements complete → eligible according to confirmed policy.
7. Claim review and linked campaign creation under approved workflow; private documents inaccessible to unauthorized users.
8. Distribution record → fee calculation and reconciliation → authorized recipient/admin access only; test admin disabling recipient visibility and both collection methods.
9. Publish death announcement → public/member pages update; draft hidden.
10. Member testimonial → approved moderation workflow → public display; guest cannot submit.
11. Excel import → mapping/validation → preserve numbers → secure activation; duplicate and invalid rows reported, retry safe; existing fee/probation exemptions; historical adjustment audited and separate from new collections.
12. Content changes persist and appear publicly; report filters/export reconcile with database totals; notification read state persists.
13. Member cannot access another member's records, downloads or admin actions, even by direct request; test both administrator identities.
14. Login, reset, activation, logout, mobile navigation, validation, error states and all required routes work. Verify actual SMTP configuration, scheduler and queue processing before handover.

## 18. Deployment and integration requirements
Hostinger KVM 2 purchased. Confirm authorized VPS access, domain name/provider/DNS, TLS, deployment environment and backup policy. SMTP provider (Brevo/SendGrid/Mailgun/Hostinger or client choice), host, port, username, secret/API key, encryption, verified sender name/address via secure channel; never request secrets in shared document. Confirm Zelle recipient and authorized bank arrangement; no bank login required for proposed manual tracking. Confirm actual hosting logs, cookies, analytics and embedded tools before answering privacy question or publishing policy. No analytics assumed. Proposed production security: least privilege, admin MFA, CSRF, validation, rate limits, private uploads with type/size checks, backups/restore test, dependency updates, audit logs, retention/deletion procedures, secure exports. Deploy only after testing and approval; admin training/handover and one month support per offer.

## 19. Open decisions / client follow-up register
Core rules in sections 6–10 are confirmed; do not ask answered questions again. Resolve the following edge cases before affected live workflows are enabled.
| Topic | Remaining decision |
|---|---|
| Eligibility | Mandatory registration fields, Tanzanian heritage verification if any |
| Probation | Late payment during grace interval, reset anchor and multiple outstanding payments |
| Suspension | Reinstatement conditions, permitted dashboard access, new campaign obligations while suspended |
| Removal/reapplication | Removal trigger/discretion, repeat $20 fee, old versus new number |
| Campaign cohort | Joining date definition, recipient exemption, suspended/removed status, exact date boundary |
| Campaign revisions | Already-paid member adjustments, refunds/top-ups, changed deadline effect on suspension |
| Migration | Duplicate number resolution, missing contact details, historical arrears evidence, activation approval |
| Zelle | Official SNN bank account and authorized recipient details, direct-family settlement instructions |
| Claims/public visibility | Exact public fields, review/rejection and evidence retention |
| Distribution | Direct-family fee settlement and authorized recipient identity |
| Testimonials | Public display identity; moderation answer includes question mark |
| SMTP | Provider setup, verified sender and secure credentials |
| Content | Khadija photo, Omby biography/photo; social links none for now; December 12 legal effective date year inferred |
| Privacy | Actual hosting/cookie/analytics/embedded tools, retention |
| Infrastructure | Domain/DNS, production environment and authorized access |
| Scope | Confirm effort for expanded workflows against agreed timeline |

## 20. Source provenance and limitations
Appendix A is a direct text extraction of the supplied `Sisi Ni Ndugu Website.docx`, including client questions, answers, typos and draft legal text. Treat the questions as questions, not confirmed requirements. Appendix B records latest design messages. Original Fiverr offer and early conversation details above are based on the conversation's prior transcription; original screenshot archive and Zoom transcript have not been independently re-audited for this file. The current Google Docs revision has not been re-fetched. This file is a requirements baseline, not proof of implementation, legal review or production readiness. Actual member Excel file is now supplied; aggregate audit in section 10. No production credentials, verified Zelle destination or source code inspected for this update. Appendix D reproduces the two Dec 10 clarification documents; Appendix E records latest conversation and precedence. Older source wording in Appendix A is preserved as historical evidence, not controlling policy where superseded.

## Appendix A — Original client-supplied Word document (verbatim text)

Website content: 

About Us content

Sisi Ni Ndugu means “We are family.” Founded in 2025, we are a Tanzanian bereavement support group serving Washington, DC, Maryland, and Virginia. We are nonpolitical and nonreligious, united by our Tanzanian roots and a commitment to showing up for one another in times of loss.

When an eligible member experiences a qualifying loss, our members contribute together, and the funds go directly to the next of kin.

Founders

Khadija Gibson-White, Co-Founder | Sisi Ni Ndugu (SNN) Will include picture later

Khadija Gibson-White is an accomplished corporate finance and program management professional, entrepreneur, and digital content creator with over 20 years of professional experience. Her expertise spans financial management, business operations, program development, entrepreneurship, social media branding, and digital marketing.

With a passion for community development and bringing people together, Khadija co-founded Sisi Ni Ndugu in 2025 with a vision of establishing a sustainable and reliable bereavement support system for the Tanzanian community across Washington, D.C., Maryland, and Virginia (DMV).

As an entrepreneur and community leader, she leverages her professional experience, business acumen, and marketing expertise to drive organizational growth, strengthen community engagement, and build meaningful relationships.

Khadija believes that no family should face the financial burden of losing a loved one alone. Through her leadership, she is committed to upholding transparency, accountability, integrity, and equitable support for every member.

Her vision for Sisi Ni Ndugu extends beyond financial assistance—it is about building a united, empowered, and compassionate community while fostering a lasting legacy of collective responsibility and mutual support for generations to come.

“Together, we are stronger. Together, we are family.”

Omby Nyongole – Waiting for her bio and picture

Our Mission

To ease the financial burden of bereavement by bringing our members together to provide dependable and equitable support to eligible families.

Our Vision

A connected Tanzanian community in the DMV where every member knows they can count on their community for support when they lose a loved one.

Membership Policy

Sisi Ni Ndugu membership is open to members of the Tanzanian community in Washington, DC, Maryland, and Virginia. New members pay a one-time $20 joining fee and must complete a 90-day probationary period and make all required contributions during that period before becoming eligible for bereavement support.

Contributions are due within seven days of each campaign announcement. Members who miss one required contribution may be removed and, if removed, must wait 90 days before reapplying. Management reserves the right to terminate membership if it reasonably believes a member has submitted a fraudulent claim.

Our Leadership

Sisi Ni Ndugu is led by co-founders Khadija Gibson-White and Omby Nyongole, who oversee membership, coordinate bereavement campaigns, and guide the program’s day-to-day operations. They are supported by three administrative volunteers who help maintain membership records, share updates, and keep campaigns organized so families receive timely support during a loss.

Community photographs

None

Testimonial

Is there a way we can allow (members only) to write testimonial

Official contact details

Phone numbers what’s app +13012817158 and +12407959070 and email ssnindugu@gmail.com

Sisi Ni Ndugu Website Privacy Policy

Effective date: This can be anydate


Privacy contact ssnindugu@gmail.com

Sisi Ni Ndugu (SNN) respects the privacy of our members, applicants, and the families we support. This policy explains how we handle personal information when you use our website, apply for membership, access the member portal, or submit a bereavement claim.

Information We Collect

Membership and account information may include your name, contact information, address, membership number, and application and membership status.

Contribution records may include amounts due and received, payment dates, and outstanding contributions. SNN currently records contribution status through the member portal. Payments are made outside the website.

Bereavement claim information may include the details and documents needed to confirm eligibility, verify the relationship to the deceased, and identify the person designated to receive support.

Communications and website information may include messages you send us and technical information collected when you visit the site, such as your browser type and IP address. The site may use cookies to keep you signed in and support basic website functions.

How We Use Your Information

We use personal information to review membership applications, manage member accounts, track contributions, verify bereavement claims, coordinate support, and communicate with members. We also use it to maintain program records, protect the website, and investigate suspected fraud.

Who Can Access Your Information

Members can access their own profile and contribution records through the portal. Authorized SNN administrators and administrative volunteers may access member, contribution, and claim records as needed to perform their duties.

When we announce a bereavement campaign, we may share limited information with members so they can identify the campaign and contribute. Supporting documents and private claim details are handled separately and are kept out of campaign announcements. We may share information with service providers who help operate the website and member portal, or disclose it when required by law.

How We Protect and Retain Information

We take reasonable steps to protect personal information and limit access to authorized users. We keep records as long as needed to administer memberships and campaigns, resolve disputes, and meet applicable recordkeeping requirements.

Your Privacy Choices

You can contact us to ask what personal information we hold about you, request a correction, or request deletion. We may verify your identity before responding and retain records needed to administer the program or meet applicable obligations. To submit a request or ask a privacy question, email [ssnindugu@gmail.com].

Changes to This Policy

We will post updates on this page and revise the effective date when the policy changes.

Also can you confirm what the site collects through hosting, cookies, analytics, and embedded tools, and confirm whether bereavement campaign details are public or members-only.

Sisi Ni Ndugu Terms and Conditions

Effective date [Insert date]
Contact [ssnindugu@gmail.com]

These terms apply to the Sisi Ni Ndugu (SNN) website, member portal, and bereavement support program.

1. Membership and Eligibility

Membership is open to members of the Tanzanian community in Washington, DC, Maryland, and Virginia. Applicants must provide accurate information. SNN assigns a membership number after approving the application.

New members pay a one-time $20 joining fee and must complete a 90-day probationary period. To become eligible for bereavement support, new members must make all required contributions during that period.

2. Bereavement Support

The program currently covers the death of any of the following:

An eligible registered member

The eligible member’s spouse

The eligible member’s child

The eligible member’s sister

The eligible member’s brother

The eligible member’s mother

The eligible member’s father

SNN may request information or documentation to verify a claim, confirm the family relationship, and identify the next of kin. Bereavement funds collected through an approved campaign go to the verified next of kin.

3. Contributions and Administrative Fee

Members must submit required contributions within seven days of each campaign announcement using the payment instructions provided for that campaign. The member portal tracks contribution status. Payments are made outside the website.

* The recipient of the bereavement funds is required to pay a $1 administrative fee for each member contribution received for the campaign. This fee supports the administration and operation of the program.

4. Removal and Reapplication

A member who misses one required contribution may be removed. If removed for a missed contribution, the member must wait 90 days before reapplying. Management reserves the right to terminate membership if it reasonably believes a member has submitted a fraudulent bereavement claim.

5. Member Portal and Privacy

Members may access only their own profile and contribution records. Members are responsible for keeping their login credentials private and their contact information current. Authorized administrators may access records to manage memberships, contributions, and claims. SNN’s Privacy Policy explains how we handle personal information.

6. Updates and Questions

SNN will post updates to these terms on this page and revise the effective date. For questions about membership, a contribution record, or a bereavement claim, contact ssnindugu@gmail.com

I will also need announcement page: This will be used for death announcement, basically I will add pics of deceased and information relating to his/her death

Some other things I just thought about

mers should only have access to their own profiles, family information, membership status and contribution history. Authorized administrators should have access to all membership records and administrative functions.

Do you have member, campaign or contribution records in CSV, Excel, Google Sheets or another format? Should existing members register again or should records be imported? Should previous membership numbers and historical statistics be retained? Once we review the available records, we can discuss the most suitable approach for transferring them. Yes I do in Excel, what do you think is convenient, if they don’t register again how can I give them access to their own membership portal?  Membership numbers can be retained it might be good idea if not no problem, please let me know what is most suitable approach for all of these

Should all applicants require approval before full dashboard access? Should membership numbers be generated at registration or approval? Is there a preferred number format? Please confirm eligibility rules and mandatory versus optional registration fields No they can access their dashboard but membership number should only be generated after approval, format should be 1, 2, 3  etc, mandatory eligibility rule is only open to USA residents

Are contributions mandatory for every active member or voluntary? Are amounts fixed or flexible, and can they vary by campaign? Are deadlines required? Are partial or multiple payments allowed? How should overdue contributions be handled? Should offline payments (cash, bank transfer or Zelle) be recorded? Should campaigns be public or members-only? Is tracking funds distributed to families required, or only funds collected? Contributions are mandatory for every one, unfortunately it is not fixed amount I will have to adjust the amount manually based on member numbers, deadline is 7 days from the announcement is made, only one payment, overdue payment should be flagged, payments will provide Zelle information, campaign can be public, yes tracking funds should be distributed to bereaved only or admin, I would like to see if a member has not contributed 

Please confirm Stripe, PayPal or another preferred provider; whether an account connected to the organization’s bank already exists; whether USD is the only currency; and whether receipts should be emailed as well as available in the dashboard. Theres cost for setting up stripe and paypal so we want to stick to Zelle only since its not for profit, the currency is USA we have existing bank account for another business, I think recipients available on dashboard is good enough

How many administrators will manage the platform? Should they share the same permissions or require separate access levels? -two with two share same permission but separate access

## Appendix B — Latest client design messages (transcribed from supplied screenshots)

Dec 8, 10:59 PM:

For the Sisi Ni Ndugu website, I’d like a modern, clean design that feels welcoming and reflects our work supporting families through bereavement. Please use deep teal (#173F3B) as the primary brand color, warm ivory (#FAF8F4) for the main background, and white (#FFFFFF) for forms and cards. Use charcoal (#252B29) for text, soft sage (#E7EFEB) for information sections, and muted gold (#B58A4B) for small accents. I’d like generous spacing, simple typography, and deep teal buttons with white text.

Dec 8, 11:00 PM:

Bold headings, simple navigation, and generous spacing. My preferred fonts are DM Sans for headings and buttons and Source Sans 3 for body text, forms, and the member portal.

I’d like the site to feel modern, clean, and welcoming. Please use our deep teal and warm ivory palette, with muted gold for small accents. The homepage should open with a short message about who we are, followed by clear sections for How It Works, Bereavement Campaigns, and Membership. Please make Become a Member and Member Login easy to find on desktop and mobile.

Dec 8, 11:37 PM: client supplied logo and asked “will this do?” Seller confirmed it would work. Dec 8, 11:57 PM: client supplied website content document. Seller acknowledged and promised design according to requirements.

## Appendix C — Agent handoff instruction
Read this entire context and original assets. Inspect the Laravel/Inertia React repository and existing migrations, routes, models, policies and components before modifying code. Implement the complete functional application according to the requested development task and confirmed requirements. Use the database as the source of truth and enforce business rules and authorization on the server. Keep client-supplied content intact. Identify unresolved decisions that affect implementation, distinguish recommendations from confirmed requirements, and never invent credentials, financial destinations or organization policies. Update this context when new client decisions are confirmed. Verify changes with automated tests and report actual implementation status.

## Appendix D — Dec 10 client clarification documents (source text)

Latest answers override conflicting older source wording. Questions remain questions; ambiguous answers must not be expanded into invented policy.

### Membership and Registration.docx

Membership and Registration => Is membership limited to the Tanzanian community in Washington, DC, Maryland, and Virginia, or is it open to eligible residents across the USA? Membership is only open to DC, MD and VA

Should new members pa-y the $20 joining fe-e through Zelle before or after administrative approval – New Members should pay their joining fees through Zelle before approval 

 Should the 90-day probationary period start from the registration date, payment date, or membership approval date? 90 Days probation should start from payment date

Will existing members be exempt from the joining fee and probationary period? Yes

 Existing Membership Records Please share your existing Excel file containing membership and contribution records. We recommend importing existing members into the new platform while retaining their membership numbers wherever possible. Done 

Zelle Payments and Contributions – I am working on getting official bank account

 Should members submit their payment reference or upload payment confirmation after paying through Zelle- Yes (pdf or jpeg)

will administrators manually update their contribution status? Yes

 Will contributions be sent to the organization's account or directly to the bereaved family?- Direct to the bereaved family, that is an option and if bereaved family wants us to collect on their behalf contributions can go to SNN account

 Should members be allowed to make contributions after the seven-day deadline? Yes, but they will be on probation for 90 days

 Should the $1 administrative fee per received contribution be deducted from the collected funds or paid separately by the recipient? If we can deduct from the funds will be ideally if not they can pay separately

 Should members be able to submit bereavement claims directly from their dashboards- Yes if possible, but we will need to have an option to accept the claim after verification 

will administrators create claims and campaigns- We can do that too

What information or supporting documents should be required to verify a claim- Death Certificate, ID of Deceased, proof showing family relations.

 What campaign information should be visible to public visitors, and what information should remain private- Yes it should be public but have an option to archive the campaign and only visible to members

 Should fund distribution details be accessible only to administrators and the respective bereaved member or recipient?  Administrators and bereaved family, but I would like an option to turn off bereaved family if I feel theres confidentiality issues.

 You mentioned two administrators with separate accounts and the same permissions.Yes 

Will the three administrative volunteers also require access to the platform? No for now 

Should member-submitted testimonials require administrative approval before appearing on the website- Yes ? 

Please confirm whether you would like automated em-ai-l notifications for the following events: - Yes  

please arrange secure access to the required SMTP credentials. If you do not have one, we would be happy to guide you through the setup process-  I don’t have one. 

Official social media links, if available- None for now . 

Preferred effective date for the Privacy Policy and Terms & Conditions. Regarding your question about hosting, cookies, analytics, and embedded tools, we will confirm the information collected based on the final technical setup so that your Privacy Policy accurately reflects the platform. December 12.

### SNN Questions.docx

Hello Kaj,

I need a few additional clarifications regarding the SNN website to ensure the membership and campaign management systems work according to your organization's policies.

1. What happens when a member misses a mandatory contribution?

If a member fails to make a mandatory campaign contribution, should their 90-day probation period continue as usual, or should missing a contribution affect their probation? Also, should the decision to remove that member from the organization remain entirely at management's discretion? If the members fail to make a mandatory contribution, their account should be suspended 7 days after deadline, when they and if pay, they will go back to 90 days probation

2. Does a removed member need to complete a new probation period after being approved again? 

If a member is removed for missing a contribution and reapplies after the 90-day waiting period, should they complete a new 90-day probation period after receiving approval? Yes a removed member will need to start a brand new application and they will be on probation again

3. Can a member become fully eligible if they still have outstanding contributions after completing probation?

If a member completes the 90-day probation period but still has unpaid mandatory contributions from previous campaigns, can they become fully eligible, or must they clear all outstanding contributions first? All members will outstanding contributions are not eligible for contributions

4. Are newly approved members required to contribute to a campaign announced shortly after their approval?

For example, if a member is approved on February 4 and a new campaign is announced on February 5, should that newly approved member also be required to contribute, or should newly approved members receive a special exemption? Yes all new members are required to contribute to any bereavement announcement as long as the loss occurred while they have joined

5. Can the contribution amount or payment deadline be changed after a campaign is published?

After a campaign has been published, should administrators be allowed to change its contribution amount or payment deadline? If any changes are made, should the affected members receive a notification? Yes


Once I receive your feedback, I can finalize the relevant website workflows and business logic accordingly.

Thank you.

## Appendix E — Latest conversation and change log
- Dec 9: client said “Prototype is good”; planned to compile membership spreadsheet by Friday morning.
- Dec 10: seller shared live application and additional clarification questions; client supplied both answered documents and membership workbook.
- Dec 10: client requested manual update of historical zero contribution totals. Client traveling Friday 10 AM through Monday, without laptop but expects to answer most questions. Will send own photo and Omby biography/photo. Separate friend's website remains outside SNN.
- Version 3.0 supersedes earlier broad USA residency, unresolved fee timing/probation, late payment, claims, collection destination, volunteer access, notification and migration assumptions. Preserve original supplied website/legal text in Appendix A; reconcile public legal wording with latest policies through client approval, not silent edits.
