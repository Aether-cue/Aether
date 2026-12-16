// @flow

export type AgentExportPlatform = 'desktop' | 'android' | 'ios';

export type AgentExportTarget = {|
  id: string,
  label: string,
|};

const targetOptionsByPlatform: {
  [AgentExportPlatform]: Array<AgentExportTarget>,
} = {
  desktop: [
    { id: 'winZip', label: 'Windows — archivo ZIP' },
    { id: 'winExe', label: 'Windows — instalador EXE' },
    { id: 'macZip', label: 'macOS — archivo ZIP' },
    { id: 'linuxAppImage', label: 'Linux — AppImage' },
  ],
  android: [
    { id: 'androidApk', label: 'Android — APK instalable' },
    { id: 'androidAppBundle', label: 'Android — App Bundle (AAB)' },
  ],
  ios: [
    { id: 'iosDevelopment', label: 'iOS — IPA de desarrollo y pruebas' },
    { id: 'iosAppStore', label: 'iOS — IPA para App Store' },
  ],
};

const platformNames: { [AgentExportPlatform]: string } = {
  desktop: 'Escritorio',
  android: 'Android',
  ios: 'iOS',
};

export const getAgentExportTargetOptions = (
  platform: AgentExportPlatform
): Array<AgentExportTarget> => targetOptionsByPlatform[platform];

const escapeMarkdownCode = (value: string): string =>
  value.replace(/\r?\n/g, ' ').replace(/`/g, '\\`');

export const getAgentBuildInstructions = (
  projectName: string,
  platform: AgentExportPlatform,
  selectedTargetIds: Array<string>
): string => {
  const selectedTargets = getAgentExportTargetOptions(platform)
    .filter(({ id }) => selectedTargetIds.includes(id))
    .map(({ label }) => `- ${label}`);
  const platformDetails =
    platform === 'desktop'
      ? 'Compila cada formato seleccionado con las herramientas oficiales de exportación de GDevelop y entrega los artefactos resultantes.'
      : platform === 'android'
      ? 'Compila únicamente los formatos Android seleccionados. El APK es instalable para pruebas o distribución directa; el AAB es un paquete para Google Play, pero no lo subas ni lo publiques.'
      : 'Compila únicamente los formatos iOS seleccionados. Para generar y firmar un IPA se requiere macOS con Xcode y credenciales/perfiles de Apple válidos; si falta algún requisito, detente y solicítalo por un flujo seguro. No subas ni publiques el juego en App Store.';

  return `# Solicitud de compilación para agente de IA

Proyecto GDevelop: **${escapeMarkdownCode(
    projectName.trim() || 'Proyecto sin título'
  )}**

Plataforma: **${platformNames[platform]}**

## Formatos solicitados

${selectedTargets.join('\n')}

## Archivos de entrada

- \`gdevelop-project.zip\`: proyecto GDevelop completo, con \`game.json\` y sus recursos.
- \`BUILD_FOR_AGENT.md\`: esta guía.

## Instrucciones

1. Extrae y abre \`gdevelop-project.zip\` como proyecto GDevelop. Conserva el proyecto original y sus recursos; no cambies el contenido del juego salvo que sea imprescindible para compilar y lo expliques.
2. ${platformDetails}
3. Revisa que cada archivo generado corresponda a un formato solicitado y entrega los binarios junto con los pasos para instalarlos o probarlos. Informa los errores de compilación y los requisitos que falten; no afirmes éxito sin verificar que los archivos existen.
4. No publiques, envíes a una tienda ni distribuyas públicamente ningún artefacto. La solicitud es compilar y devolver los archivos al usuario.
`;
};
