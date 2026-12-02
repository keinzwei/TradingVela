import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const electronDir = path.dirname(require.resolve('electron/package.json'));
const distDir = path.join(electronDir, 'dist');
const exeName = process.platform === 'win32' ? 'electron.exe' : process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : 'electron';
const exePath = path.join(distDir, exeName);
const pathTxt = path.join(electronDir, 'path.txt');

async function main() {
  if (fs.existsSync(exePath) && fs.existsSync(pathTxt)) {
    return;
  }

  const { downloadArtifact } = require('@electron/get');
  const { version } = require('electron/package.json');
  console.log(`[ensure-electron] Preparing Electron v${version} binary...`);

  const zipPath = await downloadArtifact({
    version,
    artifactName: 'electron',
    platform: process.platform,
    arch: process.arch,
  });

  fs.mkdirSync(distDir, { recursive: true });

  if (process.platform === 'win32') {
    execFileSync(
      'powershell.exe',
      ['-NoProfile', '-Command', `Expand-Archive -Force -LiteralPath '${zipPath}' -DestinationPath '${distDir}'`],
      { stdio: 'inherit' },
    );
  } else {
    execFileSync('unzip', ['-o', zipPath, '-d', distDir], { stdio: 'inherit' });
  }

  fs.writeFileSync(pathTxt, exeName, 'utf8');
  console.log('[ensure-electron] Electron binary ready.');
}

main().catch((err) => {
  console.error('[ensure-electron] Failed:', err);
  process.exit(1);
});
