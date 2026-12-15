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
const outputUnofficialLicensesPath = path.join(
  outputPath,
  'unofficial-licenses'
);
const publicExtensionsPath = './extensions-mirror/extensions/';
const publicUnofficialLicensesPath = './extensions-mirror/unofficial-licenses/';
const communitySourcePath = path.join(__dirname, 'community-extensions');
const communityManifestPath = path.join(communitySourcePath, 'manifest.json');
const communityPackagesPath = path.join(communitySourcePath, 'packages');
const communityLicensesPath = path.join(communitySourcePath, 'licenses');

const sourceRegistry = JSON.parse(fs.readFileSync(sourceRegistryPath, 'utf8'));
const extensionHeaders = sourceRegistry.extensionShortHeaders;
const behaviorHeaders = sourceRegistry.behavior.headers;
const objectHeaders = sourceRegistry.object.headers;
const communityManifest = JSON.parse(
  fs.readFileSync(communityManifestPath, 'utf8')
);
const communityEntries = communityManifest.extensions;

if (
  !Array.isArray(extensionHeaders) ||
  !Array.isArray(behaviorHeaders) ||
  !Array.isArray(objectHeaders) ||
  extensionHeaders.length === 0
) {
  throw new Error('The upstream extension registry is missing expected headers.');
}

if (!Array.isArray(communityEntries) || communityEntries.length !== 34) {
  throw new Error(
    `Expected 34 authorized community extensions; found ${
      communityEntries && communityEntries.length
    }.`
  );
}

const readJson = filename =>
  JSON.parse(fs.readFileSync(filename, 'utf8'));
const writeJson = (filename, data) =>
  fs.writeFileSync(path.join(outputPath, filename), JSON.stringify(data));
const asString = value => (typeof value === 'string' ? value : '');
const normalizeTags = value => {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
    ? value.split(',')
    : [];
  return values
    .map(tag => asString(tag).trim().toLowerCase())
    .filter(Boolean);
};
const unique = values => Array.from(new Set(values));
const safeText = value => asString(value).trim();
const escapeMarkdown = value =>
  safeText(value).replace(/[\\`*_{}\[\]()#+.!|>]/g, '\\$&');
const summarizeFunction = eventFunction => ({
  description: safeText(eventFunction.description),
  fullName: safeText(eventFunction.fullName) || safeText(eventFunction.name),
  functionType: [
    'StringExpression',
    'Expression',
    'Action',
    'Condition',
    'ExpressionAndCondition',
    'ActionWithOperator',
  ].includes(eventFunction.functionType)
    ? eventFunction.functionType
    : 'Action',
  name: safeText(eventFunction.name),
});
const summarizeFunctions = functions =>
  Array.isArray(functions) ? functions.map(summarizeFunction) : [];
const normalizeCreditName = name =>
  safeText(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const authorFromPackage = rawAuthor => {
  const author = safeText(rawAuthor);
  if (!author) return null;
  if (/^https?:\/\//i.test(author)) {
    let displayName = author;
    try {
      const pathSegments = new URL(author).pathname.split('/').filter(Boolean);
      if (pathSegments.length) displayName = pathSegments[pathSegments.length - 1];
    } catch (error) {
      // Keep the original author value if it is not a valid URL.
    }
    return { name: displayName, url: author, role: 'package-author' };
  }
  return { name: author, role: 'package-author' };
};
const makeCredits = (packageAuthor, sourceCredit) => {
  const credits = [];
  const packageCredit = authorFromPackage(packageAuthor);
  if (packageCredit) credits.push(packageCredit);
  const sourceCreditText = safeText(sourceCredit);
  if (sourceCreditText) {
    const normalizedSourceCredit = normalizeCreditName(sourceCreditText);
    const alreadyListed = credits.some(({ name }) => {
      const normalizedPackageCredit = normalizeCreditName(name);
      return (
        normalizedPackageCredit === normalizedSourceCredit ||
        normalizedPackageCredit.includes(normalizedSourceCredit) ||
        normalizedSourceCredit.includes(normalizedPackageCredit)
      );
    });
    if (!alreadyListed) {
      credits.push({ name: sourceCreditText, role: 'source-credit' });
    }
  }
  return credits;
};

fs.rmSync(outputPath, { recursive: true, force: true });
fs.mkdirSync(outputExtensionsPath, { recursive: true });
fs.mkdirSync(outputUnofficialLicensesPath, { recursive: true });

const officialExtensionFiles = fs
  .readdirSync(sourceExtensionsPath)
  .filter(filename => filename.endsWith('.json'));
const officialNames = new Set();
for (const extensionHeader of extensionHeaders) {
  const extensionName = extensionHeader.name;
  if (officialNames.has(extensionName)) {
    throw new Error(`Duplicate official extension ID: ${extensionName}`);
  }
  officialNames.add(extensionName);
  for (const suffix of ['.json', '-header.json']) {
    const filename = `${extensionName}${suffix}`;
    if (!officialExtensionFiles.includes(filename)) {
      throw new Error(`Missing upstream extension file: ${filename}`);
    }
  }
}

if (officialNames.has('Water3D')) {
  const water3DHeaders = extensionHeaders.filter(
    header => header.name === 'Water3D'
  );
  if (water3DHeaders.length !== 1 || water3DHeaders[0].tier !== 'reviewed') {
    throw new Error('Water3D must remain one official reviewed extension.');
  }
} else {
  throw new Error('The official extension registry is missing Water3D.');
}

for (const filename of officialExtensionFiles) {
  fs.copyFileSync(
    path.join(sourceExtensionsPath, filename),
    path.join(outputExtensionsPath, filename)
  );
}

const localizedOfficialHeaders = extensionHeaders.map(header => {
  const extensionName = header.extensionName || header.name;
  return {
    ...header,
    url: `${publicExtensionsPath}${extensionName}.json`,
    headerUrl: `${publicExtensionsPath}${extensionName}-header.json`,
  };
});

const communityHeaders = [];
const communityNames = new Set();
const communityNoticeSections = [
  '# Avisos de atribución y licencia — extensiones comunitarias',
  '',
  'Estas extensiones son aportes de terceros y no forman parte del catálogo oficial revisado de GDevelop. Sus fuentes, créditos, licencias y avisos de servicios externos se detallan abajo. La instalación en el editor requiere pulsar explícitamente «Instalar».',
  '',
  'Water3D se conserva una sola vez en el catálogo oficial. Los paquetes originales se guardan sin cambios; AutoTile for sprites usa un alias de ID únicamente en su copia web para evitar una colisión.',
];

for (const entry of communityEntries) {
  if (!/^[a-z0-9-]+$/.test(entry.slug)) {
    throw new Error(`Unsafe community extension slug: ${entry.slug}`);
  }
  const packageSourcePath = path.join(
    communityPackagesPath,
    `${entry.slug}.json`
  );
  const sourcePackage = readJson(packageSourcePath);
  if (sourcePackage.name !== entry.packageName) {
    throw new Error(
      `Package ID changed for ${entry.slug}: expected ${entry.packageName}, found ${sourcePackage.name}`
    );
  }
  const name = entry.alias ? entry.alias.name : sourcePackage.name;
  if (!name || communityNames.has(name)) {
    throw new Error(`Duplicate or empty community extension ID: ${name}`);
  }
  if (name === 'Water3D') {
    throw new Error('Water3D must not be duplicated as a community extension.');
  }
  if (officialNames.has(name)) {
    throw new Error(`Community extension ID conflicts with official ID: ${name}`);
  }
  communityNames.add(name);

  const licenseSourcePath = path.join(communityLicensesPath, entry.licenseFile);
  if (!fs.existsSync(licenseSourcePath)) {
    throw new Error(`Missing license text for ${entry.slug}: ${entry.licenseFile}`);
  }
  const licenseText = fs.readFileSync(licenseSourcePath, 'utf8');
  if (licenseText.trim().length < 500) {
    throw new Error(`License text is unexpectedly short for ${entry.slug}.`);
  }
  if (
    ['onesignal', 'performance-monitor', 'environment-map', 'sprite-stacking', 'pbr-maps-3d'].includes(
      entry.slug
    ) && /<year>|<copyright holders>|Copyright \(c\) 2019 Florian Rival/.test(licenseText)
  ) {
    throw new Error(`Incorrect MIT attribution/placeholder in ${entry.slug}.`);
  }
  for (const additionalLicense of entry.additionalLicenses || []) {
    const additionalLicensePath = path.join(
      communityLicensesPath,
      additionalLicense.licenseFile
    );
    if (
      !fs.existsSync(additionalLicensePath) ||
      fs.statSync(additionalLicensePath).size < 500
    ) {
      throw new Error(
        `Missing additional license text for ${entry.slug}: ${additionalLicense.licenseFile}`
      );
    }
  }
  if (entry.authorNoticeFile) {
    const authorNoticePath = path.join(
      communityLicensesPath,
      entry.authorNoticeFile
    );
    const authorNotice = fs.readFileSync(authorNoticePath, 'utf8');
    if (
      !authorNotice.includes('creativecommons.org/licenses/by-sa/4.0/') ||
      !authorNotice.includes('openweathermap.org/api')
    ) {
      throw new Error('Weather original license notice is incomplete.');
    }
  }

  const fullName = entry.alias
    ? entry.alias.fullName
    : safeText(sourcePackage.fullName) || sourcePackage.name;
  const packageVersion = safeText(sourcePackage.version) || '0.0.0';
  const extensionUrl = `${publicExtensionsPath}${name}.json`;
  const headerUrl = `${publicExtensionsPath}${name}-header.json`;
  const licenseTextUrl = `${publicUnofficialLicensesPath}${entry.licenseFile}`;
  const credits = makeCredits(sourcePackage.author, entry.credit);
  const sourcePackageData = entry.alias
    ? {
        ...sourcePackage,
        name,
        fullName,
      }
    : sourcePackage;
  const packageOutputPath = path.join(outputExtensionsPath, `${name}.json`);
  const headerOutputPath = path.join(
    outputExtensionsPath,
    `${name}-header.json`
  );

  if (
    fs.existsSync(packageOutputPath) ||
    fs.existsSync(headerOutputPath)
  ) {
    throw new Error(`Community package files already exist for ${name}.`);
  }

  fs.writeFileSync(packageOutputPath, JSON.stringify(sourcePackageData));
  const packageTags = normalizeTags(sourcePackage.tags);
  const tags = unique([...packageTags, 'community', 'unofficial']);
  const category = safeText(sourcePackage.category) || 'Community';
  const eventFunctions = Array.isArray(sourcePackage.eventsFunctions)
    ? sourcePackage.eventsFunctions
    : [];
  const eventBehaviors = Array.isArray(sourcePackage.eventsBasedBehaviors)
    ? sourcePackage.eventsBasedBehaviors
    : [];
  const header = {
    name,
    fullName,
    extensionNamespace: safeText(sourcePackage.extensionNamespace) || name,
    version: packageVersion,
    tier: 'unofficial',
    authorIds: [],
    url: extensionUrl,
    headerUrl,
    tags,
    category,
    previewIconUrl:
      safeText(sourcePackage.previewIconUrl) || safeText(sourcePackage.iconUrl),
    shortDescription:
      safeText(sourcePackage.shortDescription) ||
      safeText(sourcePackage.description) ||
      fullName,
    description: safeText(sourcePackage.description),
    iconUrl: safeText(sourcePackage.iconUrl),
    helpPath: safeText(sourcePackage.helpPath),
    eventsBasedBehaviorsCount: eventBehaviors.length,
    eventsFunctionsCount: eventFunctions.length,
    eventsBasedBehaviors: eventBehaviors.map(behavior => ({
      description: safeText(behavior.description),
      fullName: safeText(behavior.fullName) || safeText(behavior.name),
      name: safeText(behavior.name),
      objectType: safeText(behavior.objectType),
      eventsFunctions: summarizeFunctions(behavior.eventsFunctions),
    })),
    eventsFunctions: summarizeFunctions(eventFunctions),
    requiredExtensions: Array.isArray(sourcePackage.requiredExtensions)
      ? sourcePackage.requiredExtensions
      : [],
    isUnofficial: true,
    sourceUrl: entry.sourceUrl,
    sourcePackageUrl: entry.packageUrl,
    packageMember: entry.packageMember,
    credits,
    credit: credits.map(({ name: creditName }) => creditName).join('; '),
    licenseName: entry.licenseName,
    licenseUrl: entry.licenseUrl,
    licenseTextUrl,
    licenseTextSourceUrl: entry.licenseTextSourceUrl,
    authorNoticeUrl: entry.authorNoticeFile
      ? `${publicUnofficialLicensesPath}${entry.authorNoticeFile}`
      : undefined,
    additionalLicenses: (entry.additionalLicenses || []).map(
      additionalLicense => ({
        name: additionalLicense.name,
        licenseName: additionalLicense.licenseName,
        licenseUrl: additionalLicense.licenseUrl,
        licenseTextUrl: `${publicUnofficialLicensesPath}${additionalLicense.licenseFile}`,
      })
    ),
    externalServices: entry.externalServices || [],
    aliasNote: entry.alias ? entry.alias.note : undefined,
    noticeUrl: './extensions-mirror/UNOFFICIAL-NOTICES.md',
  };
  if (sourcePackage.gdevelopVersion) {
    header.gdevelopVersion = sourcePackage.gdevelopVersion;
  }
  if (Array.isArray(sourcePackage.changelog)) {
    header.changelog = sourcePackage.changelog;
  }
  fs.writeFileSync(headerOutputPath, JSON.stringify(header));
  fs.copyFileSync(licenseSourcePath, path.join(outputUnofficialLicensesPath, entry.licenseFile));
  for (const additionalLicense of entry.additionalLicenses || []) {
    fs.copyFileSync(
      path.join(communityLicensesPath, additionalLicense.licenseFile),
      path.join(outputUnofficialLicensesPath, additionalLicense.licenseFile)
    );
  }
  if (entry.authorNoticeFile) {
    fs.copyFileSync(
      path.join(communityLicensesPath, entry.authorNoticeFile),
      path.join(outputUnofficialLicensesPath, entry.authorNoticeFile)
    );
  }

  communityHeaders.push(header);
  const noticeLines = [
    `## ${escapeMarkdown(fullName)}`,
    '',
    `- ID de catálogo: \`${name}\`.`,
    `- Créditos: ${credits
      .map(({ name: creditName, role }) =>
        `${escapeMarkdown(creditName)}${role === 'package-author' ? ' (autor indicado en el paquete)' : role === 'source-credit' ? ' (crédito de la fuente)' : ''}`
      )
      .join('; ')}.`,
    `- Proyecto y origen: [fuente](${entry.sourceUrl}).`,
    `- Paquete original: [archivo verificable](${entry.packageUrl})${entry.packageMember ? ` (miembro usado: \`${entry.packageMember}\`)` : ''}.`,
    `- Licencia: [${entry.licenseName}](./unofficial-licenses/${entry.licenseFile}) (texto local); [fuente del permiso/licencia](${entry.licenseUrl}).`,
  ];
  if (entry.licenseTextSourceUrl) {
    noticeLines.push(
      `- Texto legal oficial: [${entry.licenseName}](${entry.licenseTextSourceUrl}).`
    );
  }
  if (entry.authorNoticeFile) {
    noticeLines.push(
      `- Aviso original del autor: [LICENSE.txt](./unofficial-licenses/${entry.authorNoticeFile}).`
    );
  }
  for (const additionalLicense of entry.additionalLicenses || []) {
    noticeLines.push(
      `- Dependencia incluida: ${escapeMarkdown(additionalLicense.name)} — [${additionalLicense.licenseName}](./unofficial-licenses/${additionalLicense.licenseFile}); [fuente legal](${additionalLicense.licenseUrl}).`
    );
  }
  for (const service of entry.externalServices || []) {
    noticeLines.push(
      `- Servicio externo: [${escapeMarkdown(service.name)}](${service.url}) — ${escapeMarkdown(service.notice)}.`
    );
  }
  if (entry.alias) {
    noticeLines.push(`- Alias solo web: ${escapeMarkdown(entry.alias.note)}`);
  }
  communityNoticeSections.push('', ...noticeLines);
}

const duplicateCommunityName = Array.from(communityNames).find(name =>
  officialNames.has(name)
);
if (duplicateCommunityName) {
  throw new Error(`Duplicate official/community extension ID: ${duplicateCommunityName}`);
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

const allExtensionHeaders = [
  ...localizedOfficialHeaders,
  ...communityHeaders.map(header => ({
    ...header,
    url: `${publicExtensionsPath}${header.name}.json`,
    headerUrl: `${publicExtensionsPath}${header.name}-header.json`,
  })),
];
const tagValues = unique([
  ...(Array.isArray(sourceRegistry.allTags) ? sourceRegistry.allTags : []),
  ...communityHeaders.flatMap(header => header.tags),
]);
const categoryValues = unique([
  ...(Array.isArray(sourceRegistry.allCategories)
    ? sourceRegistry.allCategories
    : []),
  ...communityHeaders.map(header => header.category),
]);

writeJson('extensions-database-v2.json', {
  version: sourceRegistry.version,
  allTags: tagValues,
  allCategories: categoryValues,
  headers: allExtensionHeaders,
  views: {
    default: {
      firstIds: unique([
        ...sourceRegistry.views.default.firstExtensionIds,
        ...communityHeaders.map(header => header.name),
      ]),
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

writeJson('unofficial-extensions-manifest.json', {
  sourceListUrl: communityManifest.sourceListUrl,
  count: communityHeaders.length,
  extensions: communityHeaders.map(header => ({
    name: header.name,
    fullName: header.fullName,
    tier: header.tier,
    sourceUrl: header.sourceUrl,
    sourcePackageUrl: header.sourcePackageUrl,
    packageMember: header.packageMember,
    credits: header.credits,
    licenseName: header.licenseName,
    licenseUrl: header.licenseUrl,
    licenseTextUrl: header.licenseTextUrl,
    additionalLicenses: header.additionalLicenses,
    authorNoticeUrl: header.authorNoticeUrl,
    externalServices: header.externalServices,
    aliasNote: header.aliasNote,
  })),
});
fs.writeFileSync(
  path.join(outputPath, 'UNOFFICIAL-NOTICES.md'),
  `${communityNoticeSections.join('\n')}\n`
);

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

const totalBytes = directoryPath =>
  fs.readdirSync(directoryPath, { withFileTypes: true }).reduce((total, entry) => {
    const entryPath = path.join(directoryPath, entry.name);
    return (
      total +
      (entry.isDirectory()
        ? totalBytes(entryPath)
        : fs.statSync(entryPath).size)
    );
  }, 0);

const copiedOfficialCount = officialExtensionFiles.filter(filename =>
  filename.endsWith('-header.json')
).length;
if (
  copiedOfficialCount !== extensionHeaders.length ||
  officialExtensionFiles.length !== extensionHeaders.length * 2
) {
  throw new Error(
    `Expected two JSON files per official extension; found ${
      officialExtensionFiles.length
    } files for ${extensionHeaders.length} extensions.`
  );
}

const generatedExtensionFiles = fs
  .readdirSync(outputExtensionsPath)
  .filter(filename => filename.endsWith('.json'));
const expectedGeneratedExtensionFiles =
  officialExtensionFiles.length + communityEntries.length * 2;
if (generatedExtensionFiles.length !== expectedGeneratedExtensionFiles) {
  throw new Error(
    `Expected ${expectedGeneratedExtensionFiles} total extension JSON files; found ${generatedExtensionFiles.length}.`
  );
}

const registryIds = allExtensionHeaders.map(header => header.name);
if (new Set(registryIds).size !== registryIds.length) {
  throw new Error('The generated extension registry contains duplicate IDs.');
}
const generatedWater3D = allExtensionHeaders.filter(
  header => header.name === 'Water3D'
);
if (
  generatedWater3D.length !== 1 ||
  generatedWater3D[0].tier !== 'reviewed' ||
  communityHeaders.some(header => header.name === 'Water3D')
) {
  throw new Error('Water3D must appear exactly once as an official reviewed extension.');
}

for (const header of communityHeaders) {
  const packagePath = path.join(outputExtensionsPath, `${header.name}.json`);
  const headerPath = path.join(
    outputExtensionsPath,
    `${header.name}-header.json`
  );
  const packageData = readJson(packagePath);
  const headerData = readJson(headerPath);
  if (
    packageData.name !== header.name ||
    headerData.name !== header.name ||
    headerData.tier !== 'unofficial' ||
    !headerData.licenseTextUrl ||
    !headerData.licenseUrl ||
    !headerData.sourceUrl ||
    !headerData.credit
  ) {
    throw new Error(`Generated package/header metadata is incomplete for ${header.name}.`);
  }
}

console.log(
  `Prepared ${extensionHeaders.length} official extensions, ${
    behaviorHeaders.length
  } behaviors, ${objectHeaders.length} objects, and ${communityHeaders.length} unofficial extensions (${generatedExtensionFiles.length} extension/header JSON files; ${(
    totalBytes(outputPath) /
    1024 /
    1024
  ).toFixed(1)} MiB).`
);
