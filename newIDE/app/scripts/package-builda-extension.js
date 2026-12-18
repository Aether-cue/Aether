const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const extensionSourceDir = path.join(__dirname, 'aether-builda-bridge');
const outputDir = path.join(__dirname, '..', 'public', 'downloads');
const outputZipPath = path.join(outputDir, 'aether-builda-bridge.zip');

if (!fs.existsSync(extensionSourceDir)) {
  console.error('Extension source directory not found:', extensionSourceDir);
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });

const zip = new AdmZip();
zip.addLocalFolder(extensionSourceDir, 'aether-builda-bridge');
zip.writeZip(outputZipPath);

console.log('Packaged Aether Builda Bridge extension to:', outputZipPath);
