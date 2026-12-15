'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const sourceDistPath = process.argv[2];
const sourceRepositoryPath = process.argv[3];

if (!sourceDistPath || !sourceRepositoryPath) {
  console.error(
    'Usage: node scripts/prepare-web-extensions.js <upstream-dist> <upstream-repository>'
  );
  process.exit(1);
}

const upstreamDistPath = path.resolve(sourceDistPath);
const upstreamRepositoryPath = path.resolve(sourceRepositoryPath);
const sourceRegistryPath = path.join(
  upstreamDistPath,
  'extensions-database',
  'extensions-database.json'
);
const sourceExtensionsPath = path.join(upstreamDistPath, 'extensions');
const outputPath = path.join(__dirname, '..', 'public', 'extensions-mirror');
const outputExtensionsPath = path.join(outputPath, 'extensions');
const publicExtensionsPath = './extensions-mirror/extensions/';

const sourceRegistry = JSON.parse(fs.readFileSync(sourceRegistryPath, 'utf8'));
const extensionHeaders = sourceRegistry.extensionShortHeaders;
const behaviorHeaders = sourceRegistry.behavior.headers;
const objectHeaders = sourceRegistry.object.headers;

if (
  !Array.isArray(extensionHeaders) ||
  !Array.isArray(behaviorHeaders) ||
  !Array.isArray(objectHeaders) ||
  extensionHeaders.length === 0
) {
  throw new Error(
    'The upstream extension registry is missing expected headers.'
  );
}

fs.rmSync(outputPath, { recursive: true, force: true });
fs.mkdirSync(outputExtensionsPath, { recursive: true });

const extensionFiles = fs
  .readdirSync(sourceExtensionsPath)
  .filter(filename => filename.endsWith('.json'));

for (const extensionHeader of extensionHeaders) {
  const extensionName = extensionHeader.name;
  for (const suffix of ['.json', '-header.json']) {
    const filename = `${extensionName}${suffix}`;
    if (!extensionFiles.includes(filename)) {
      throw new Error(`Missing upstream extension file: ${filename}`);
    }
  }
}

for (const filename of extensionFiles) {
  fs.copyFileSync(
    path.join(sourceExtensionsPath, filename),
    path.join(outputExtensionsPath, filename)
  );
}

const localizeHeaders = headers =>
  headers.map(header => {
    const extensionName = header.extensionName || header.name;
    return {
      ...header,
      url: `${publicExtensionsPath}${extensionName}.json`,
      headerUrl: `${publicExtensionsPath}${extensionName}-header.json`,
    };
  });

const writeJson = (filename, data) =>
  fs.writeFileSync(path.join(outputPath, filename), JSON.stringify(data));

writeJson('extensions-database-v2.json', {
  version: sourceRegistry.version,
  allTags: sourceRegistry.allTags,
  allCategories: sourceRegistry.allCategories,
  headers: localizeHeaders(extensionHeaders),
  views: {
    default: {
      firstIds: sourceRegistry.views.default.firstExtensionIds,
    },
  },
});

writeJson('behaviors-database-v2.json', {
  headers: localizeHeaders(behaviorHeaders),
  views: sourceRegistry.behavior.views,
});

writeJson('objects-database-v2.json', {
  headers: localizeHeaders(objectHeaders),
  views: sourceRegistry.object.views,
});

const licensePath = path.join(upstreamRepositoryPath, 'LICENSE');
if (!fs.existsSync(licensePath)) {
  throw new Error('The upstream repository license file is missing.');
}
fs.copyFileSync(licensePath, path.join(outputPath, 'LICENSE'));

const sourceCommit = execFileSync(
  'git',
  ['-C', upstreamRepositoryPath, 'rev-parse', 'HEAD'],
  { encoding: 'utf8' }
).trim();
writeJson('source.json', {
  repository: 'https://github.com/GDevelopApp/GDevelop-extensions',
  commit: sourceCommit,
  license: 'MIT',
});

const totalBytes = (directoryPath, files = []) =>
  fs
    .readdirSync(directoryPath, { withFileTypes: true })
    .reduce((total, entry) => {
      const entryPath = path.join(directoryPath, entry.name);
      return (
        total +
        (entry.isDirectory()
          ? totalBytes(entryPath)
          : fs.statSync(entryPath).size)
      );
    }, files.reduce((total, filename) => total + fs.statSync(filename).size, 0));

const copiedExtensionCount = extensionFiles.filter(filename =>
  filename.endsWith('-header.json')
).length;
if (
  copiedExtensionCount !== extensionHeaders.length ||
  extensionFiles.length !== extensionHeaders.length * 2
) {
  throw new Error(
    `Expected two JSON files per extension; found ${
      extensionFiles.length
    } files for ${extensionHeaders.length} extensions.`
  );
}

console.log(
  `Prepared ${extensionHeaders.length} extensions, ${
    behaviorHeaders.length
  } behaviors, and ${objectHeaders.length} objects (${
    extensionFiles.length
  } extension/header JSON files; ${(
    totalBytes(outputPath) /
    1024 /
    1024
  ).toFixed(1)} MiB).`
);
