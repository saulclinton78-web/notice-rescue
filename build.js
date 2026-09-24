const fs = require('fs');
const path = require('path');

const staticFiles = ['index.html','app.js','styles.css'];

if (!fs.existsSync('index.html')) {
  console.error('Notice Rescue build failed: index.html is missing.');
  process.exit(1);
}

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist', { recursive: true });

for (const file of staticFiles) {
  fs.copyFileSync(file, path.join('dist', file));
}

const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('<title>Notice Rescue')) {
  console.error('Notice Rescue build failed: homepage title missing.');
  process.exit(1);
}

for (const file of staticFiles) {
  if (!fs.existsSync(path.join('dist', file))) {
    console.error('Notice Rescue build failed: dist is incomplete.');
    process.exit(1);
  }
}

console.log('Notice Rescue static build OK — output written to dist/.');