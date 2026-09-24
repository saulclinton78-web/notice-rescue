# Notice Rescue

A source-led UK HMRC penalty and decision-support product.

## Production architecture
- Static frontend deployed on Vercel.
- Supabase provides authentication, private case storage, document storage and case events.
- Payment workflow is implemented behind authenticated Supabase Edge Functions.
- No HMRC contact is automated.

## Deployment
This repository intentionally has no Node framework/build configuration. It is a static HTML/CSS/JavaScript site.
