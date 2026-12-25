// SITE_URL is baked into canonical, hreflang, sitemap, badge and OG URLs.
// Require a public HTTPS origin before building a release for Cloudflare.
import fs from 'node:fs';

const value = process.env.SITE_URL;
let site;
try {
  site = new URL(value);
} catch {
  console.error('Set SITE_URL to your public HTTPS origin before deploying (for example, https://your-site.example.com).');
  process.exit(1);
}

if (
  site.protocol !== 'https:' ||
  !site.hostname.includes('.') ||
  site.hostname === '127.0.0.1' ||
  site.hostname.endsWith('.localhost') ||
  site.pathname !== '/' ||
  site.search ||
  site.hash ||
  site.username ||
  site.password ||
  site.port
) {
  console.error('SITE_URL must be a public HTTPS origin, without a port, path, query or credentials.');
  process.exit(1);
}

// Our own site plays the recording on /explore/; it is not in the repository, so it can be missing here.
if (site.hostname === 'universe.kition.ai' && !fs.existsSync('data/universe.mp3')) {
  console.error('data/universe.mp3 is missing: see public/assets/merge/music-license.txt for where to get it.');
  process.exit(1);
}
