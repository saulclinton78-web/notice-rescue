# Notice Rescue — release checklist

## Verified in code / backend

- Public static site and private case page are separate customer surfaces.
- Supabase Auth, private case storage, RLS and signed document URLs are wired.
- Case creation is server-side through the authenticated `create-case` Edge Function.
- Customer browser cannot insert/update payment records.
- Customer browser cannot insert audit events.
- Paid cases cannot be deleted by customers.
- Case-document inserts require ownership of the referenced case.
- Storage is private and restricted to owned case paths.
- Upload bucket limit is 12 MB with an allow-list of document MIME types.
- Stripe Checkout is £39 GBP.
- Stripe Checkout return paths use the current approved site origin.
- Checkout handles duplicate-clicks and existing open sessions.
- Stripe webhook verifies its signature, amount, currency, payment state and metadata.
- Paid cases transition to `review`.
- Payment return pages poll briefly for delayed webhook confirmation.
- Case detail shows a workflow timeline, evidence, source links and audit history.
- Paid cases get a versioned review pack; unsupported reasons, deadline mismatches and unreadable documents stop before drafting.
- Paid review packs require an explicit user approval step; nothing is sent to HMRC automatically.
- Notice PDF extraction is idempotent and records complete/blocked/failed states with audit events.
- Supabase browser SDK is pinned to a tested version.
- JavaScript syntax checks pass.
- Rule regression suite covers thousands of generated date/reason combinations.
- Frontend security/integration smoke checks pass.
- Latest Vercel deployment reports success from GitHub commit status.

## Still required before accepting a real customer

- Verify Supabase production Site URL and Redirect URLs are set to the live Vercel origin.
- Complete at least one real magic-link authentication run in a browser.
- Complete at least one real Stripe test-mode payment and verify the webhook changes the case to `review`.
- Verify cancel/reopen/retry payment paths in a browser.
- Verify a real PDF and image upload on desktop and mobile.
- Confirm document extraction/OCR is operational for each supported input class before promising automated notice reading.
- Replace the temporary Vercel URL with a purchased production domain before public launch.
- Configure production transactional email (custom SMTP/Resend) once the domain is verified.
- Add an explicit support/contact route for paid customers.
- Review data retention/deletion policy and publish the final privacy/terms copy.

## Non-negotiable release gates

- No deadline rule ships without deterministic tests.
- No unsupported notice class is forced through the supported route.
- No customer can mark a case or payment as paid from the browser.
- No automated response is sent to HMRC.
- No production release proceeds if the payment webhook cannot be verified.
