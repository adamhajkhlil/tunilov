# TUNILOV Tunisia-only launch plan

**Status: pre-launch / payment and payout functions disabled.** This is an implementation plan, not a legal opinion or regulatory approval.

## Confirmed first-market policy

- Market: Tunisia only; intended audience is Tunisian residents.
- Currency: TND only.
- No international top-ups, card acceptance, creator payouts, foreign-currency balances or cross-border user payments in phase one.
- Domestic bank-card top-ups: use a Tunisian merchant gateway/SPS contract; not activated until written approval and end-to-end tests.
- D17: later phase, only after La Poste Tunisienne provides a merchant agreement and technical integration approval.
- Creator KYC: performed by a contracted, appropriately licensed Tunisian financial institution/provider. Pose-selfie social verification is not financial KYC.
- Creator payouts: Wafacash cash pickup only, after provider-verified KYC and beneficiary matching; no bank-transfer or D17 fallback.
- Taxes: company and creator tax obligations are handled through the Tunisian tax administration; CTAF is the suspicious-transaction reporting authority for obliged entities, not the routine tax office.
- Company: investigate one SUARL if the founder is the sole shareholder and the planned corporate purpose/activity classifications are compatible.
- Hosting: investigate Tunisia-based infrastructure in parallel; do not assume a Tunisian IP address or one Tunisian database makes all processing domestic.

## Important current engineering safeguards

- Supabase production remains in EU West. Its region cannot be changed in place; Supabase documents that moving regions requires migrating to a new project. The current project must remain closed while INPDP transfer authorization or a legally approved alternative hosting arrangement is pending.
- Database runtime flag data_processing_enabled remains false.
- New server-side flags are created and default false: financial_operations_enabled, domestic_card_topups_enabled, d17_topups_enabled, creator_payouts_enabled.
- private.creator_kyc_status and private.creator_payout_accounts store provider references/status only. Do not store identity-document images, full bank account numbers, card data or face templates in these tables.
- The withdrawal RPC now refuses requests unless creator payout is explicitly enabled, provider KYC is verified, and the creator has a verified Wafacash cash-pickup beneficiary record. No alternate payout method is permitted.
- Buyer top-up platform fee is 10% and is added to the buyer's purchase amount. Creator withdrawal commission is 20% and is deducted from creator gross earnings; actual confirmed Wafacash/provider payout fees are additional and must be shown separately. Minimum creator withdrawal is 100 TND. Payment and payout operations remain disabled.
- The fixed conversion is 1 TND = 1,000 T Coins. The TND prices printed on the owner's ten-gift artwork are authoritative; calculate each catalogue coin price from that TND value and the fixed conversion. If printed coin labels conflict with that conversion, do not copy those labels into the live catalogue. The ten catalogue entries must remain reconciled with the owner-approved TND values.

## Phase 1 — Establish the company

1. Confirm whether there will be exactly one shareholder. If yes, ask a Tunisian accountant/lawyer to prepare a SUARL file; if not, compare SARL and other suitable forms.
2. Reserve the proposed company name through the RNE.
3. Ask APII/RNE and a Tunisian corporate lawyer to classify the exact corporate purpose before drafting the statutes. Proposed activity descriptions to discuss: software publishing/development, operation of a digital platform, IT services and internal operation of infrastructure. Do not describe the company as a public hosting provider or payment institution unless the required activity approvals are confirmed.
4. Confirm whether any e-commerce exclusivity or regulated activity restriction applies to the actual business classification. Obtain the answer in writing.
5. Secure a registered office, draft and sign the statutes, appoint the manager, complete registration and obtain the RNE extract and tax identifier.
6. Submit the tax declaration of existence before starting business activity. Open a company bank account and set up accounting/invoicing.

Official starting points:
- RNE: https://home.registre-entreprises.tn/
- APII company formation: https://www.tunisieindustrie.nat.tn/en/doc.asp?mcat=16&mrub=186&msrub=269
- Ministry of Finance declaration of existence: https://www.finances.gov.tn/fr/node/956
- APII contact: https://www.tunisieindustrie.nat.tn/

## Phase 2 — Payment partner procurement

Send the attached partner questionnaire to:
- STB or another Tunisian bank offering merchant SPS/Clic to Pay.
- Konnect, asking for a contract limited to Tunisian-issued cards and whether foreign-issued cards can be disabled at the acquiring/merchant level.
- La Poste Tunisienne for a separate D17 merchant integration discussion (phase two).
- At least two BCT-authorized payment institutions for creator KYC and domestic payout feasibility.

The BCT's 2026-10 circular describes merchant payment accounts, payment-institution KYC, risk-based AML controls, client-fund segregation and partner oversight. Ask each provider to confirm its exact licensed scope and whether it supports this platform/virtual-gift/creator-payout business model.

Never assume a normal merchant gateway can split funds or pay third-party creators. Do not receive creator funds into a personal account or create a pooled wallet outside a licensed partner arrangement.

## Phase 3 — Creator KYC, payouts and AML

Before withdrawals are enabled, the partner contract and implementation must establish:
- KYC provider and who makes/records the verification decision.
- Tunisian resident/customer eligibility and identity-document checks.
- Liveness and account ownership controls appropriate to the provider's obligations.
- Wafacash beneficiary identity matching and cash-pickup authorization.
- Domestic-only payout rails and TND settlement.
- Risk-based transaction monitoring, sanctions screening where applicable, suspicious activity escalation, record retention and complaint handling.
- Refund/chargeback treatment and a reserve/hold policy.
- Clear contractual division of obligations between TUNILOV and the regulated partner.

TUNILOV should retain transaction accounting and fraud indicators, but not claim that it is itself an AML-obliged payment institution unless counsel confirms that classification. The partner must confirm who files any legally required CTAF reports.

## Phase 4 — Taxes and creator statements

Ask a Tunisian accountant to classify creator income for each relevant creator status and document:
- Whether the creator must file a declaration of existence.
- Applicable tax category and rates.
- Whether TUNILOV must withhold or report any tax.
- VAT/invoicing treatment of platform commissions, gifts and payouts.
- Accounting records and retention.
- Annual creator statements and reconciliation.

Never treat a creator's net payout as automatically equal to taxable income.

## Phase 5 — Tunisian hosting assessment

Supabase documents that a project's region cannot be changed in place; migration to a new project is required. Obtain written quotes from Tunisian data-centre/cloud providers for PostgreSQL, object storage, backups, logs, CDN/media delivery, authentication, monitoring and disaster recovery. Ask where each copy and support access resides.

A migration is not complete until database, Auth, Storage, Edge Functions, Realtime, secrets, OAuth callbacks, push notifications, backups, logs and DNS are tested. Keep EU-hosted data access gated until the INPDP confirms the permitted transfer/retention/deletion route.

## Phase 6 — Controlled technical release

Only after legal and partner evidence is complete:
1. Implement the contracted domestic-card gateway with server-verified webhooks and idempotent payment confirmation.
2. Credit purchased coins only after verified payment confirmation; reverse/refund through compensating ledger entries, never silent balance edits.
3. Implement D17 only after the separate merchant agreement and API approval.
4. Implement provider KYC status callbacks and verified Tunisian payout-account references.
5. Require provider KYC, verified local payout account and risk checks before payout.
6. Reconcile daily gateway settlements, coin issuance, gift spending, creator earnings, commission, refunds, reserves and payouts.
7. Run a closed beta with low transaction limits, test refunds/chargebacks and independent accounting review.
8. Obtain written go-live approval from counsel and each provider.

## Partner questionnaire

Please confirm in writing:
1. Your exact Tunisian license/authorization and permitted service scope.
2. Whether you can onboard a Tunisian SUARL operating a social platform with virtual coins, gifts, subscriptions and creator rewards.
3. Whether you can accept only Tunisian-issued cards and e-Dinar, with international cards disabled.
4. Whether all merchant settlement can be in TND to a Tunisian company bank account.
5. Whether you provide creator identity verification, liveness and payout-account ownership verification.
6. Whether you can pay individual Tunisian creators directly to verified domestic bank/payment accounts in their own names.
7. Whether you support marketplace/third-party creator payouts or only standard merchant collection.
8. The division of AML/CFT monitoring, suspicious transaction escalation/reporting, record retention and regulatory-request handling.
9. Applicable account and transaction limits, settlement timelines, reserves and chargeback/refund rules.
10. All onboarding, transaction, payout and recurring fees.
11. API, webhook, sandbox and reconciliation documentation.
12. Data hosting, support-access locations, subprocessors and data-processing agreement.
13. Whether you can provide a draft agreement for review by Tunisian counsel.
