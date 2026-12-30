# TUNILOV privacy and data-protection release checklist

**Status: release blocked pending legal and operational evidence.** This document is an engineering checklist, not a legal opinion or a declaration that TUNILOV is compliant.

## Why the app is gated

The production Supabase project is configured in the EU West region (eu-west-1), outside Tunisia. Under Articles 50–52 of Tunisian Organic Law No. 2004-63, cross-border transfers require an adequate level of protection and prior INPDP authorisation. The app therefore defaults to a compliance hold through VITE_DATA_TRANSFER_AUTHORIZED=false.

Do not change this flag to true merely because the privacy notice is published. It may be enabled only after the controller has documented the required INPDP authorisation or completed a legally approved alternative hosting arrangement, provider review and legal sign-off.

## Work completed in code/database

- Added a private server-side runtime flag defaulting to false. A PostgREST pre-request guard now rejects Data API/RPC requests while the flag is false.
- Wrapped all 69 public-schema RLS policies and all 4 Storage RLS policies with the same server-side flag; made profile-media, posts and reels buckets private. This also blocks RLS-protected Realtime/Storage access while the hold is active.
- Added default-closed guards to the admin-dashboard, LiveKit token and AdMob reward-verification Edge Functions.

- Corrected message SELECT and INSERT RLS predicates to verify membership in the message's actual conversation.
- Removed table-wide authenticated SELECT/INSERT/UPDATE on public.profiles and granted only profile-safe columns. Date of birth, gender, height, weight and ethnicity are not exposed through the public profile table.
- Cleared legacy ethnicity values and ethnicity preferences; removed ethnicity collection and ethnicity/body-measurement controls from the client.
- Kept private_profile_details owner-only through RLS.
- Added in-app links for privacy notices and manual access/correction/deletion requests.
- Updated the privacy notice to identify the Supabase region, Google/AdMob, LiveKit, public media URLs, cross-border transfer risk and conditional GDPR scope.
- Added CI checks for tests and production build with the compliance gate closed.

## Required before reopening the app

1. **Identify the controller.** Insert the actual legal entity name, legal form, RNE registration number, registered office, legal representative and privacy contact into the privacy notice and terms. Do not use a personal name as a substitute for a registered controller unless counsel confirms that is the actual operator.
2. **Map every processing operation.** Document data categories, purposes, data subjects, recipients, legal bases, retention, access roles, hosting locations and all subprocessors. Include account/auth data, profiles, discovery preferences, messages, calls, public media, moderation reports, activity logs, push notifications, advertising and wallet/creator records.
3. **Complete INPDP formalities.** Submit the required prior processing declaration under Article 7 and obtain any specific prior authorisations required for sensitive categories or other regulated processing. Articles 14–15 restrict processing of specified sensitive categories; ethnicity-based processing must remain disabled unless the statutory conditions and prior INPDP authorisation are satisfied. Retain the submission receipt and INPDP response.
4. **Record express consent and separate purposes.** Article 27 generally requires express written consent unless a statutory exception applies; Article 30 requires express and specific consent for advertising use. Implement a versioned consent record, separate optional advertising consent from core service processing, provide withdrawal, and never condition unrelated core service access on optional ad consent. Do not rely on a generic “By continuing” sentence as the only record.
5. **Review eligibility requirements.** Have Tunisian counsel assess Article 22 requirements for the controller, legal representative, agents and processors (including nationality, residence and criminal-record conditions) against every provider and subprocessor. Do not assume foreign cloud vendors satisfy these conditions without a written legal assessment.
6. **Resolve international transfers.** Identify each destination country and provider/subprocessor. Obtain the prior INPDP authorisation required by Article 52 and demonstrate the adequate protection required by Article 51 before enabling transfers. If this is not approved, move the relevant processing to an approved arrangement in Tunisia or another arrangement expressly accepted by the INPDP.
7. **Contract with providers.** Review and retain current data-processing terms, security commitments, subprocessor lists, breach-notification terms, deletion/return terms and international-transfer commitments for Supabase, Google/AdMob, LiveKit and GitHub Pages. Confirm actual regions rather than relying on generic marketing statements.
8. **Publish accurate notices.** Complete the controller identity, exact provider locations, purposes, lawful bases, retention periods, contact channels and complaint route. Explain public-media URLs and the fact that public posts/Reels may be accessed outside the app.
9. **Build enforceable user rights workflows.** Provide authenticated access, correction, export, objection/withdrawal and deletion request handling; verify identity proportionately; track deadlines; record outcomes; propagate approved deletions to storage, backups and subprocessors subject to lawful retention.
10. **Set retention schedules.** Approve a category-by-category retention schedule with automatic expiry/deletion for temporary logs, stories, media, inactive accounts and moderation records. Preserve only records required for legal claims, safety, accounting or fraud prevention and document the applicable period.
11. **Secure the service.** Review every RLS policy, SECURITY DEFINER function, admin role, storage bucket, Edge Function, API grant, OAuth scope and third-party SDK. Keep service-role secrets server-side. Review the Supabase Security Advisor after each database change.
12. **Handle incidents.** Maintain an incident-response plan, contact tree, evidence preservation, risk assessment, provider escalation and legally required notification process.
13. **Review GDPR/UK GDPR exposure.** If the service is offered to people in the EEA/UK or monitors their behaviour there, determine territorial scope, document lawful bases, rights, processor contracts, international transfer mechanisms and any representative/DPO obligations that apply.
14. **Obtain Tunisian legal sign-off.** A Tunisian lawyer must review the current law, regulations, JORT amendments, INPDP authorisations, consumer terms and the actual technical implementation. Only then may the release gate be enabled.

## Official references

- Tunisian Organic Law No. 2004-63 (JORT): https://jort.tn/view/journal-officiel/fr/2004/061/loi-organique-2004-63/
- INPDP: https://www.inpdp.tn/
- INPDP procedures manual: https://www.inpdp.tn/Manuel_procedures_INPDP.pdf
- INPDP declaration form/procedure: https://www.inpdp.tn/Procedures.pdf
- GDPR, including Article 3 territorial scope: https://eur-lex.europa.eu/eli/reg/2016/679/oj

## Release flag

The database-side flag is also false. It can be enabled only after all legal and technical blockers are resolved, using a privileged SQL session:

UPDATE private.runtime_flags SET enabled=true, updated_at=now() WHERE flag_key='data_processing_enabled';

The Edge Functions additionally require the server-side secret TUNILOV_DATA_TRANSFER_AUTHORIZED=true, and the web/Android builds require VITE_DATA_TRANSFER_AUTHORIZED=true. Do not enable any of these flags before written legal sign-off. Media buckets are private; the app must use authenticated or signed media URLs before public content access is restored.

VITE_DATA_TRANSFER_AUTHORIZED=false

Keep this false until every applicable item above is evidenced. This flag is a release safeguard, not a substitute for server-side security or legal authorisation.
