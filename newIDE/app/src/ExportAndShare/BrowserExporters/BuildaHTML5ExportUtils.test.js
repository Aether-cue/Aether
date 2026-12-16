// @noflow
import vm from 'vm';
import {
  adaptBuildaExportFiles,
  adaptBuildaHtml,
  createBuildaPersistenceScript,
} from './BuildaHTML5ExportUtils';
import { getBuildaAgentPackageFiles } from './BuildaAgentPackage';

const runtimeHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body>
  <script>
    game.loadAllAssets(function() {
      game.startGameLoop();
    });
  </script>
</body>
</html>`;

const createRuntime = ({ savedVariables, selectedNames, initialValues }) => {
  const values = { ...initialValues };
  const listeners = {};
  const savedBytes = new TextEncoder().encode(
    JSON.stringify({ version: 1, variables: savedVariables })
  );
  let storedBytes = null;
  let removed = false;
  let loopStarted = false;
  const variables = {
    has(name) {
      return Object.prototype.hasOwnProperty.call(values, name);
    },
    get(name) {
      return {
        fromJSObject(value) {
          values[name] = value;
        },
        toJSObject() {
          return values[name];
        },
      };
    },
  };
  const window = {
    Builda: {
      privateKV: {
        async get() {
          return { ok: true, data: savedBytes };
        },
        async set(key, bytes) {
          storedBytes = bytes;
          return { ok: true, data: null };
        },
        async remove() {
          removed = true;
          return { ok: true, data: null };
        },
      },
      events: {
        on(name, callback) {
          listeners[name] = callback;
        },
      },
    },
    addEventListener() {},
  };
  const sandbox = {
    window,
    TextDecoder,
    TextEncoder,
    Uint8Array,
    Date,
    JSON,
    Object,
    Set,
    console: { warn() {} },
  };
  vm.runInNewContext(createBuildaPersistenceScript(selectedNames), sandbox);
  const game = {
    getVariables: () => variables,
    startGameLoop() {
      loopStarted = true;
    },
  };

  return {
    values,
    listeners,
    window,
    game,
    projectData: {
      variables: Object.keys(initialValues).map(name => ({ name })),
    },
    getStoredVariables: () =>
      storedBytes
        ? JSON.parse(new TextDecoder().decode(storedBytes)).variables
        : null,
    wasRemoved: () => removed,
    loopStarted: () => loopStarted,
  };
};

describe('Builda HTML5 export adaptation', () => {
  test('adds the host SDK, ready call, and persistence adapter before GDJS scripts', () => {
    const adapted = adaptBuildaHtml(runtimeHtml);

    expect(
      adapted.indexOf('<script src="builda-sdk.js"></script>')
    ).toBeLessThan(adapted.indexOf('game.loadAllAssets'));
    expect(adapted.indexOf('Builda.runtime.ready()')).toBeLessThan(
      adapted.indexOf('game.loadAllAssets')
    );
    expect(adapted).toContain('<script src="aether-builda-save.js"></script>');
    expect(adapted).toContain(
      'window.AetherBuildaSave.start(game, gdjs.projectData);'
    );
    expect(adapted).not.toContain('game.startGameLoop();');
  });

  test('adapts only index.html and adds a per-project variable-selection script', () => {
    const files = [
      { filePath: '/export/index.html', text: runtimeHtml },
      { filePath: '/export/data.js', text: 'var untouched = true;' },
    ];

    const adapted = adaptBuildaExportFiles(files, ['score']);

    expect(adapted).toHaveLength(3);
    expect(adapted[0].text).toContain('Builda.runtime.ready()');
    expect(adapted[1]).toBe(files[1]);
    expect(adapted[2].filePath).toBe('/export/aether-builda-save.js');
    expect(adapted[2].text).toContain('new Set(["score"])');
    expect(adapted[2].text).not.toContain('new Set(["score", "coins"])');
  });

  test('fails clearly if the expected GDJS startup point is missing or duplicated', () => {
    expect(() =>
      adaptBuildaHtml('<html><head></head><body></body></html>')
    ).toThrow('Could not find the expected single GDJS startGameLoop call');
    expect(() =>
      adaptBuildaHtml(
        runtimeHtml.replace(
          'game.startGameLoop();',
          'game.startGameLoop(); game.startGameLoop();'
        )
      )
    ).toThrow('Could not find the expected single GDJS startGameLoop call');
  });

  test('rejects a reserved adapter file already present in the project', () => {
    expect(() =>
      adaptBuildaExportFiles(
        [
          { filePath: '/export/index.html', text: runtimeHtml },
          { filePath: '/export/aether-builda-save.js', text: 'user file' },
        ],
        []
      )
    ).toThrow('already contains aether-builda-save.js');
  });
});

describe('Builda global-variable persistence adapter', () => {
  test('restores and saves only checked variables', async () => {
    const runtime = createRuntime({
      savedVariables: { score: 17 },
      selectedNames: ['score'],
      initialValues: { score: 2, coins: 5 },
    });

    await runtime.window.AetherBuildaSave.start(
      runtime.game,
      runtime.projectData
    );
    expect(runtime.values.score).toBe(17);
    expect(runtime.values.coins).toBe(5);
    expect(runtime.loopStarted()).toBe(true);

    runtime.values.score = 29;
    runtime.values.coins = 500;
    runtime.listeners.appVisibility({ visible: false });
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(runtime.getStoredVariables()).toEqual({ score: 29 });
  });

  test('removes previously saved variables that are no longer checked', async () => {
    const runtime = createRuntime({
      savedVariables: { score: 17, coins: 99 },
      selectedNames: ['score'],
      initialValues: { score: 2, coins: 5 },
    });

    await runtime.window.AetherBuildaSave.start(
      runtime.game,
      runtime.projectData
    );

    expect(runtime.values.score).toBe(17);
    expect(runtime.getStoredVariables()).toEqual({ score: 17 });
    expect(runtime.getStoredVariables()).not.toHaveProperty('coins');
  });

  test('clears the old cloud value if a filtered replacement would exceed 32 KB', async () => {
    const runtime = createRuntime({
      savedVariables: { coins: 99 },
      selectedNames: ['score'],
      initialValues: { score: 'x'.repeat(33 * 1024), coins: 5 },
    });

    await runtime.window.AetherBuildaSave.start(
      runtime.game,
      runtime.projectData
    );

    expect(runtime.wasRemoved()).toBe(true);
    expect(runtime.loopStarted()).toBe(true);
  });

  test('clears an existing global-variable save when no variables are checked', async () => {
    const runtime = createRuntime({
      savedVariables: { score: 17, coins: 99 },
      selectedNames: [],
      initialValues: { score: 2, coins: 5 },
    });

    await runtime.window.AetherBuildaSave.start(
      runtime.game,
      runtime.projectData
    );

    expect(runtime.values.score).toBe(2);
    expect(runtime.values.coins).toBe(5);
    expect(runtime.wasRemoved()).toBe(true);
    expect(runtime.loopStarted()).toBe(true);
  });
});

describe('Builda agent package', () => {
  test('bundles the HTML5 game ZIP and agent guide without scripts or CLI kit files', () => {
    const gameZip = { content: 'HTML5 package' };
    const { blobFiles, textFiles } = getBuildaAgentPackageFiles(
      gameZip,
      'Aether Demo',
      ['score']
    );
    const guide = textFiles[0].text;

    expect(blobFiles.map(file => file.filePath)).toEqual([
      '/builda-agent-package/builda-game.zip',
    ]);
    expect(blobFiles[0].blob).toBe(gameZip);
    expect(textFiles.map(file => file.filePath)).toEqual([
      '/builda-agent-package/BUILD_WITH_AGENT.md',
    ]);
    expect(guide).toContain('Aether Demo');
    expect(guide).toContain('`score`');
    expect(guide).toContain('coincidencia exacta');
    expect(guide).toContain('builda auth');
    expect(guide).toContain('builda check');
    expect(guide).toContain('builda publish builda-game.zip');
    expect(guide).toContain('No ejecutes `builda submit`');
    expect(guide).not.toContain('.bat');
    expect(guide).not.toContain('builda-game-name.txt');
  });

  test('tells the agent not to save any cloud variables when none were selected', () => {
    const { textFiles } = getBuildaAgentPackageFiles(
      { content: 'HTML5 package' },
      'Aether Demo',
      []
    );

    expect(textFiles[0].text).toContain('Ninguna.');
    expect(textFiles[0].text).toContain('no guardar variables globales');
  });
});
