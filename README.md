# Notice Rescue
A source-led UK HMRC penalty and decision-support product.

## Development
- `npm run build` validates the production static bundle.
- `npm test` runs deterministic deadline regression tests.
- `npm run serve` starts the local server when used with the development harness.

## Production
The site is designed for Vercel static deployment. Supabase is the production case/auth backend.