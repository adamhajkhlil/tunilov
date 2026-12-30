# TUNILOV privacy and data-protection release checklist

**Status: release blocked pending legal and operational evidence.** This document is an engineering checklist, not a legal opinion or a declaration that TUNILOV is compliant.

## Why the app is gated

The production Supabase project is configured in the EU West region (eu-west-1), outside Tunisia. Under Articles 50–52 of Tunisian Organic Law No. 2004-63, cross-border transfers require an adequate level of protection and prior INPDP authorisation. The app therefore defaults to a compliance hold through VITE_DATA_TRANSFER_AUTHORIZED=false.

Do not change this flag to true merely because the privacy notice is published. It may be enabled only after the controller has documented the required INPDP authorisation or completed a legally approved alternative hosting arrangement, provider review and legal sign-off.

## Work completed in code/database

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
3. **Complete INPDP formalities.** Submit the required prior processing declaration under Article 7 and obtain any specific prior authorisations required for sensitive categories or other regulated processing. Retain the submission receipt and INPDP response.
4. **Resolve international transfers.** Identify each destination country and provider/subprocessor. Obtain the prior INPDP authorisation required by Article 52 and demonstrate the adequate protection required by Article 51 before enabling transfers. If this is not approved, move the relevant processing to an approved arrangement in Tunisia or another arrangement expressly accepted by the INPDP.
5. **Contract with providers.** Review and retain current data-processing terms, security commitments, subprocessor lists, breach-notification terms, deletion/return terms and international-transfer commitments for Supabase, Google/AdMob, LiveKit and GitHub Pages. Confirm actual regions rather than relying on generic marketing statements.
6. **Publish accurate notices.** Complete the controller identity, exact provider locations, purposes, lawful bases, retention periods, contact channels and complaint route. Explain public-media URLs and the fact that public posts/Reels may be accessed outside the app.
7. **Build enforceable user rights workflows.** Provide authenticated access, correction, export, objection/withdrawal and deletion request handling; verify identity proportionately; track deadlines; record outcomes; propagate approved deletions to storage, backups and subprocessors subject to lawful retention.
8. **Set retention schedules.** Approve a category-by-category retention schedule with automatic expiry/deletion for temporary logs, stories, media, inactive accounts and moderation records. Preserve only records required for legal claims, safety, accounting or fraud prevention and document the applicable period.
9. **Secure the service.** Review every RLS policy, SECURITY DEFINER function, admin role, storage bucket, Edge Function, API grant, OAuth scope and third-party SDK. Keep service-role secrets server-side. Review the Supabase Security Advisor after each database change.
10. **Handle incidents.** Maintain an incident-response plan, contact tree, evidence preservation, risk assessment, provider escalation and legally required notification process.
11. **Review GDPR/UK GDPR exposure.** If the service is offered to people in the EEA/UK or monitors their behaviour there, determine territorial scope, document lawful bases, rights, processor contracts, international transfer mechanisms and any representative/DPO obligations that apply.
12. **Obtain Tunisian legal sign-off.** A Tunisian lawyer must review the current law, regulations, JORT amendments, INPDP authorisations, consumer terms and the actual technical implementation. Only then may the release gate be enabled.

## Official references

- Tunisian Organic Law No. 2004-63 (JORT): https://jort.tn/view/journal-officiel/fr/2004/061/loi-organique-2004-63/
- INPDP: https://www.inpdp.tn/
- INPDP procedures manual: https://www.inpdp.tn/Manuel_procedures_INPDP.pdf
- INPDP declaration form/procedure: https://www.inpdp.tn/Procedures.pdf
- GDPR, including Article 3 territorial scope: https://eur-lex.europa.eu/eli/reg/2016/679/oj

## Release flag

VITE_DATA_TRANSFER_AUTHORIZED=false

Keep this false until every applicable item above is evidenced. This flag is a release safeguard, not a substitute for server-side security or legal authorisation.
