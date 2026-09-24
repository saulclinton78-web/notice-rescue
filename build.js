// Production build gate for Vercel.
// Kept intentionally dependency-free so static deployment cannot fail on missing build tooling.
const fs = require('fs');
const required = ['index.html','app.js','styles.css','vercel.json'];
const missing = required.filter(f => !fs.existsSync(f));
if (missing.length) {
  console.error('Notice Rescue build failed. Missing:', missing.join(', '));
  process.exit(1);
}
const html = fs.readFileSync('index.html','utf8');
if (!html.includes('<title>Notice Rescue')) {
  console.error('Notice Rescue build failed. index.html title missing.');
  process.exit(1);
}
console.log('Notice Rescue build OK — static production bundle ready.');