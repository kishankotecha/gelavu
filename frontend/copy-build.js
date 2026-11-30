const fs = require('fs');
const path = require('path');

const srcNext = path.join(__dirname, 'apps', 'web', '.next');
const destNext = path.join(__dirname, '.next');

if (fs.existsSync(srcNext)) {
  console.log('Copying apps/web/.next -> .next for Vercel...');
  fs.cpSync(srcNext, destNext, { recursive: true, force: true });
}

const srcPublic = path.join(__dirname, 'apps', 'web', 'public');
const destPublic = path.join(__dirname, 'public');

if (fs.existsSync(srcPublic)) {
  console.log('Syncing apps/web/public -> public for Vercel...');
  fs.cpSync(srcPublic, destPublic, { recursive: true, force: true });
}

console.log('Build output preparation completed successfully.');
