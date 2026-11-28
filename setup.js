// Downloads the pinned Xray-core release (official XTLS repo) and unpacks
// the binary as ./web-worker next to server.js. Runs at build time and,
// if the binary is missing, again from server.js at boot.
const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const VERSION = 'v25.10.15';
const URL = 'https://github.com/XTLS/Xray-core/releases/download/' + VERSION + '/Xray-linux-64.zip';
const DIR = __dirname;
const BIN = path.join(DIR, 'web-worker');
const ZIP = path.join(DIR, 'xray.zip');

function download(u, file) {
  return new Promise((resolve, reject) => {
    https.get(u, { headers: { 'User-Agent': 'node-service-setup' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return download(res.headers.location, file).then(resolve, reject);
      }
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
      const f = fs.createWriteStream(file);
      res.pipe(f);
      f.on('finish', () => f.close(resolve));
      f.on('error', reject);
    }).on('error', reject);
  });
}

(async () => {
  if (fs.existsSync(BIN) && fs.existsSync(path.join(DIR, 'geoip.dat'))) {
    console.log('setup: already present');
    return;
  }
  await download(URL, ZIP);
  execSync('unzip -o -q xray.zip && mv -f xray web-worker && chmod +x web-worker && rm -f xray.zip LICENSE README.md',
    { cwd: DIR, stdio: 'inherit' });
  for (const f of ['geoip.dat', 'geosite.dat']) {
    if (!fs.existsSync(path.join(DIR, f))) throw new Error('missing ' + f);
  }
  console.log('setup ok');
})().catch((e) => { console.error(e); process.exit(1); });
