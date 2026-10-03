# Rescue Notice

A source-led UK government fine, penalty and notice decision-support product.

## Government fines hub
- The homepage starts with a lightweight government-fine finder using a few business details.
- Current source routes cover HMRC Self Assessment, VAT, PAYE and Corporation Tax penalties plus Companies House accounts and confirmation-statement obligations.
- Each route links directly to the relevant GOV.UK guidance and distinguishes source-backed information from a customer-specific decision.
- The finder does not connect to government accounts, determine that a penalty is owed, or submit appeals automatically.
- The narrower HMRC document checker and paid case workflow remain available for supported notice classes.

## Production architecture
- Static frontend deployed on Vercel.
- Supabase provides authentication, private case storage, document storage and case events.
- Payment workflow is implemented behind authenticated Supabase Edge Functions.
- No HMRC contact is automated.

## Deployment
This repository intentionally has no Node framework/build configuration. It is a static HTML/CSS/JavaScript site.


## Utility bill support
- Water and energy bills have a separate source-led route map.
- Utility cases use `utility-water` and `utility-energy` case classes.
- Utility PDFs can be stored privately and checked with a dedicated extraction path.
- Supplier-specific eligibility is never presented as guaranteed; the product routes customers to the relevant supplier/regulator support and evidence.
