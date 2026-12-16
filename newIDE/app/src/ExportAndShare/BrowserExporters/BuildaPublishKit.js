// @flow
import {
  archiveFiles,
  type BlobFileDescriptor,
  type TextFileDescriptor,
} from '../../Utils/BrowserArchiver';

const buildaPublishBatchScript = `@echo off
setlocal
set "KIT_DIR=%~dp0"
set "GAME_ZIP=%KIT_DIR%builda-game.zip"

if not exist "%GAME_ZIP%" (
  echo No se encuentra builda-game.zip junto a este archivo.
  exit /b 1
)

set "PROJECT_ROOT=%~1"
if not defined PROJECT_ROOT set /p "PROJECT_ROOT=Ruta de la carpeta HTML5 extraida, con index.html: "
if not defined PROJECT_ROOT (
  echo Debes indicar la carpeta del juego HTML5.
  exit /b 1
)
for %%I in ("%PROJECT_ROOT%") do set "PROJECT_ROOT=%%~fI"

if not exist "%PROJECT_ROOT%\\index.html" (
  echo La carpeta indicada no contiene index.html en la raiz.
  echo Extrae builda-game.zip a una carpeta y vuelve a ejecutar este archivo.
  exit /b 1
)
if not exist "%PROJECT_ROOT%\\.builda-agent\\builda.cmd" (
  echo Falta .builda-agent\\builda.cmd en la carpeta del juego.
  echo Instala primero el CLI oficial de Builda en esa carpeta.
  exit /b 1
)
if not exist "%PROJECT_ROOT%\\builda.publish.json" (
  echo Falta builda.publish.json. Inicializa el manifiesto con el agente de Builda,
  echo completa titulo, categoria, idiomas y versiones minimas del navegador,
  echo y vuelve a ejecutar este archivo.
  exit /b 1
)
if not exist "%KIT_DIR%builda-game-name.txt" (
  echo Falta builda-game-name.txt; vuelve a descargar el kit desde Aether.
  exit /b 1
)

pushd "%PROJECT_ROOT%"
if errorlevel 1 exit /b 1

powershell -NoProfile -ExecutionPolicy Bypass -Command "$manifestPath = Join-Path (Get-Location).Path 'builda.publish.json'; $titlePath = Join-Path $env:KIT_DIR 'builda-game-name.txt'; $manifest = Get-Content -Raw -Encoding UTF8 $manifestPath | ConvertFrom-Json; $title = (Get-Content -Raw -Encoding UTF8 $titlePath).TrimEnd([char]13, [char]10); if ([string]::IsNullOrWhiteSpace($title)) { Write-Error 'El nombre del juego esta vacio.'; exit 1 }; $manifest.title = $title; [IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 100), (New-Object System.Text.UTF8Encoding($false)))"
if errorlevel 1 goto :failed

call ".builda-agent\\builda.cmd" check
if errorlevel 1 goto :failed
call ".builda-agent\\builda.cmd" auth
if errorlevel 1 goto :failed
call ".builda-agent\\builda.cmd" publish "%GAME_ZIP%"
if errorlevel 1 goto :failed

echo Builda sincronizo el borrador pendiente. Aun no esta publicado para jugadores.
popd
exit /b 0

:failed
set "RESULT=%ERRORLEVEL%"
echo La publicacion del borrador no termino. Revisa el error anterior y corrige el manifiesto o inicia sesion.
popd
exit /b %RESULT%
`;

const getBuildaAgentInstructions = (
  gameTitle: string,
  selectedVariableNames: Array<string>
): string => {
  const selectedNames = selectedVariableNames.length
    ? selectedVariableNames.map(name => `- \`${name}\``).join('\n')
    : '- Ninguna (el juego no debe restaurar ni guardar variables globales en la nube).';

  return `# Kit de publicación de Builda para Aether/GDevelop

Este kit contiene dos ZIP distintos en cuanto a propósito:

- \`builda-game.zip\`: el único archivo que se entrega al CLI de Builda. Es el paquete HTML5 del juego.
- \`publish-builda.bat\` y esta guía: auxiliares de publicación; deben permanecer fuera de \`builda-game.zip\`.

## Nombre del juego seleccionado

\`${gameTitle}\`

El archivo \`publish-builda.bat\` aplica este título al campo \`title\` de \`builda.publish.json\` antes de publicar el borrador.

## Variables globales seleccionadas para la nube

${selectedNames}

Las variables no seleccionadas siguen funcionando dentro del juego, pero no se restauran ni guardan en Builda privateKV. Si no hay ninguna seleccionada, el adaptador elimina el guardado global previo al iniciar el juego. El valor privado está sujeto al límite de 32 KB.

Cada nombre seleccionado se enlaza por coincidencia exacta con la variable global homónima de GDevelop. Al iniciar, el adaptador lee privateKV y restaura esa variable del juego antes de iniciar el game loop; al guardar, serializa el valor actualizado de esa misma variable. No crees variables paralelas en la nube, no renombres las claves y no cambies ese enlace a variables de escena.

## Preparación en Windows

1. Extrae \`builda-game.zip\` en una carpeta propia. La carpeta debe tener \`index.html\` directamente en la raíz.
2. Instala el CLI oficial de Builda en esa carpeta del juego y asegúrate de que exista \`.builda-agent\\builda.cmd\`.
3. Si aún no existe \`builda.publish.json\`, usa el agente de Builda para ejecutar \`builda new-manifest\` y completar los campos requeridos, incluidos categoría, idiomas y versiones mínimas de Chrome/iOS.
4. Ejecuta \`publish-builda.bat\` y pasa la carpeta extraída como argumento, por ejemplo:

   \`publish-builda.bat "C:\\Juegos\\MiJuego"\`

   El script ejecuta \`builda check\`, solicita autenticación con \`builda auth\`, actualiza el título seleccionado y ejecuta \`builda publish <builda-game.zip>\`.

## Procedimiento que debe repetir un agente de IA

Cuando el usuario pida al agente preparar o sincronizar este juego con Builda, sigue este mismo flujo con el CLI, no con una carga manual ni con una API alternativa:

1. Lee el nombre del juego y la lista de variables seleccionadas de esta guía. Conserva las casillas desmarcadas: solo los nombres listados se restauran/guardan. Si el nombre o la selección no están disponibles, pide al usuario que los complete en Aether antes de generar de nuevo el kit.
2. Confirma que el ZIP interior es HTML5, tiene \`index.html\` en la raíz y que \`builda-sdk.js\` se referencia desde el HTML. Mantén \`publish-builda.bat\` y los archivos Markdown fuera del ZIP del juego.
3. Trabaja desde una carpeta de salida HTML5 que contiene \`index.html\`. Si falta el CLI, prepara el toolchain oficial de Builda en esa carpeta. Si falta \`builda.publish.json\`, ejecuta \`builda new-manifest\` y completa los campos obligatorios usando el proyecto real: título, categoría, idiomas y versiones mínimas compatibles de Chrome/iOS. No inventes estos datos.
4. Ejecuta \`publish-builda.bat "<carpeta-de-salida-html5>"\`. El script actualiza el título seleccionado, ejecuta \`builda check\`, llama \`builda auth\` para iniciar sesión y después \`builda publish <builda-game.zip>\`.
5. Espera a que el CLI termine la validación y la sincronización del borrador. Confirma éxito solo con código de salida 0 y el estado final listo; informa que se creó/actualizó el borrador pendiente.
6. No ejecutes \`builda submit\` ni publiques para jugadores salvo petición expresa del usuario.

## Límite de publicación

\`builda publish\` sube el paquete y crea o actualiza el borrador pendiente en Builda; no lo publica para jugadores. No ejecutes \`builda submit\` ni envíes el juego a revisión salvo que el usuario lo solicite expresamente. No incluyas el kit auxiliar ni el ZIP externo del kit en el paquete HTML5; se debe publicar solo el archivo interior \`builda-game.zip\`.

Referencias oficiales:

- [Preparación del CLI de Builda](https://ai.builda.game/agent/setup.md)
- [Empaquetado HTML5](https://ai.builda.game/agent/releases/0.4.203/md_agent_html5.md)
- [Publicar y sincronizar borradores](https://ai.builda.game/agent/releases/0.4.203/md_agent_publish.md)
- [Guía del SDK de Builda](https://ai.builda.game/game-sdk/sdk-guide.en.html)
`;
};

const toWindowsLineEndings = (text: string): string =>
  text.replace(/\r?\n/g, '\r\n');

export const getBuildaPublisherKitTextFiles = (
  gameTitle: string,
  selectedVariableNames: Array<string>
): Array<TextFileDescriptor> => [
  {
    filePath: '/builda-publish-kit/publish-builda.bat',
    text: toWindowsLineEndings(buildaPublishBatchScript),
  },
  {
    filePath: '/builda-publish-kit/BUILD_WITH_AGENT.md',
    text: getBuildaAgentInstructions(gameTitle.trim(), selectedVariableNames),
  },
  {
    filePath: '/builda-publish-kit/builda-game-name.txt',
    text: gameTitle.trim() + '\r\n',
  },
];

export const createBuildaPublisherKit = async (
  gameZip: Blob,
  gameTitle: string,
  selectedVariableNames: Array<string>
): Promise<Blob> => {
  const blobFiles: Array<BlobFileDescriptor> = [
    {
      filePath: '/builda-publish-kit/builda-game.zip',
      blob: gameZip,
    },
  ];
  return archiveFiles({
    blobFiles,
    textFiles: getBuildaPublisherKitTextFiles(gameTitle, selectedVariableNames),
    basePath: '/builda-publish-kit/',
    onProgress: () => {},
  });
};
