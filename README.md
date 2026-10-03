# Rescue Notice

A source-led UK HMRC penalty and decision-support product.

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
