import fs from 'fs';
import path from 'path';
import * as cheerio from 'cheerio';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

const htmlFiles = [
  'greenpearl.html',
  'public/explore.html',
  'public/destinations.html',
  'public/packages.html',
  'public/gallery.html',
  'public/contact.html',
  'public/cultural-triangle.html',
  'public/south-coast-escape.html',
  'public/yala-safari.html',
  'public/hill-country-trails.html',
  'public/honeymoon-special.html',
  'public/grand-round-tour.html',
  'public/privacy.html',
  'public/terms.html',
  'public/assets/aistudio/greenpearl_6236c287.html'
];

for (const relPath of htmlFiles) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) continue;

  const html = fs.readFileSync(fullPath, 'utf8');
  const $ = cheerio.load(html);

  // Remove nav-phone elements from navbar
  $('.nav-phone').remove();

  fs.writeFileSync(fullPath, $.html());
  console.log(`Removed nav-phone from ${relPath}`);
}
console.log('Nav phone removal complete.');
