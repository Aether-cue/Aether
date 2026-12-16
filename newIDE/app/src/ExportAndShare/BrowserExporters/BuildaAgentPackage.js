// @flow
import {
  archiveFiles,
  type BlobFileDescriptor,
  type TextFileDescriptor,
} from '../../Utils/BrowserArchiver';

const escapeMarkdownCode = (value: string): string =>
  value.replace(/\r?\n/g, ' ').replace(/`/g, '\\`');

const getBuildaAgentInstructions = (
  gameTitle: string,
  selectedVariableNames: Array<string>
): string => {
  const selectedNames = selectedVariableNames.length
    ? selectedVariableNames
        .map(name => `- \`${escapeMarkdownCode(name)}\``)
        .join('\n')
    : '- Ninguna. El juego debe iniciar con sus valores predeterminados y no guardar variables globales en la nube.';

  return `# Publicar este juego en Builda — instrucciones para el agente

Nombre del juego: **${escapeMarkdownCode(gameTitle.trim())}**

Este paquete contiene:

- \`builda-game.zip\`: el juego HTML5 que se debe validar y entregar a Builda.
- \`BUILD_WITH_AGENT.md\`: estas instrucciones y las opciones elegidas en Aether.

## Variables globales seleccionadas para guardar en la nube

${selectedNames}

El adaptador enlaza cada variable seleccionada por coincidencia exacta de nombre con la variable global homónima de GDevelop. No crees variables paralelas en la nube, no renombres las claves y no cambies la vinculación a variables de escena. Las variables no seleccionadas siguen activas dentro del juego, pero no se restauran ni guardan en la nube. El almacenamiento privado de Builda tiene un límite de 32 KB por jugador.

## Pasos para el agente

1. Usa únicamente \`builda-game.zip\` como paquete HTML5 de entrada. Comprueba que \`index.html\` está en la raíz y que el SDK de Builda se carga desde el HTML. No empaquetes esta guía dentro del ZIP que subirás.
2. Usa el toolchain oficial de agente de Builda. Si no existe un manifiesto, inicialízalo con \`builda new-manifest\` y completa \`builda.publish.json\` con información real del juego: título, categoría, idiomas y versiones mínimas compatibles de Chrome/iOS. No inventes datos.
3. Ejecuta \`builda check\` para validar el paquete y el manifiesto.
4. Inicia sesión en Builda con \`builda auth\`. Si el sitio solicita autenticación o aprobación de la persona usuaria, permite que complete ese paso en el flujo oficial; no le pidas que escriba contraseñas en el chat ni las guardes en el proyecto.
5. Sincroniza el borrador con el nombre elegido: \`builda publish builda-game.zip\`. Verifica que el CLI finalice correctamente y confirma que el borrador quedó creado o actualizado.
6. No ejecutes \`builda submit\` ni envíes el juego a publicación pública o revisión de tienda salvo que la persona usuaria lo solicite expresamente.

## Referencias oficiales

- [Preparación del toolchain de agente](https://ai.builda.game/agent/setup.md)
- [Empaquetado HTML5](https://ai.builda.game/agent/releases/0.4.203/md_agent_html5.md)
- [Sincronización de borradores](https://ai.builda.game/agent/releases/0.4.203/md_agent_publish.md)
- [Guía del SDK](https://ai.builda.game/game-sdk/sdk-guide.en.html)
`;
};

export const getBuildaAgentPackageFiles = (
  gameZip: Blob,
  gameTitle: string,
  selectedVariableNames: Array<string>
): {|
  blobFiles: Array<BlobFileDescriptor>,
  textFiles: Array<TextFileDescriptor>,
|} => ({
  blobFiles: [
    {
      filePath: '/builda-agent-package/builda-game.zip',
      blob: gameZip,
    },
  ],
  textFiles: [
    {
      filePath: '/builda-agent-package/BUILD_WITH_AGENT.md',
      text: getBuildaAgentInstructions(gameTitle, selectedVariableNames),
    },
  ],
});

export const createBuildaAgentPackage = async (
  gameZip: Blob,
  gameTitle: string,
  selectedVariableNames: Array<string>
): Promise<Blob> => {
  const { blobFiles, textFiles } = getBuildaAgentPackageFiles(
    gameZip,
    gameTitle,
    selectedVariableNames
  );
  return archiveFiles({
    blobFiles,
    textFiles,
    basePath: '/builda-agent-package/',
    onProgress: () => {},
  });
};
