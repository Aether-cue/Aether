// @flow
import {
  resetEditedObjectRendererAfterRefresh,
  resetEditedObjectRendererIfNeeded,
} from './SceneEditorWebRefresh';

describe('SceneEditorWebRefresh', () => {
  it('resets only the edited web object when no resource file changed', () => {
    const resetInstanceRenderersForObject = jest.fn();
    const evictInvalidPIXITexture = jest.fn();
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      hasResourceChanged: false,
      objectName: 'Player',
      resourceNames: ['player.png', 'unused.png'],
      evictInvalidPIXITexture,
      resetInstanceRenderersForObject,
    });
    expect(evictInvalidPIXITexture.mock.invocationCallOrder[0]).toBeLessThan(
      resetInstanceRenderersForObject.mock.invocationCallOrder[0]
    );
    expect(evictInvalidPIXITexture.mock.calls.map(call => call[0])).toEqual([
      'player.png',
      'unused.png',
    ]);
    expect(resetInstanceRenderersForObject).toHaveBeenCalledTimes(1);
    expect(resetInstanceRenderersForObject).toHaveBeenCalledWith('Player');
  });

  it('preserves desktop and resource-reload behavior', () => {
    const resetInstanceRenderersForObject = jest.fn();
    const evictInvalidPIXITexture = jest.fn();
    resetEditedObjectRendererIfNeeded({
      isWebApp: false,
      hasResourceChanged: false,
      objectName: 'Player',
      resourceNames: ['player.png'],
      evictInvalidPIXITexture,
      resetInstanceRenderersForObject,
    });
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      hasResourceChanged: true,
      objectName: 'Player',
      resourceNames: ['player.png'],
      evictInvalidPIXITexture,
      resetInstanceRenderersForObject,
    });
    // An omitted flag follows SceneEditor's default of true.
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      objectName: 'Player',
      resourceNames: ['player.png'],
      evictInvalidPIXITexture,
      resetInstanceRenderersForObject,
    });
    expect(resetInstanceRenderersForObject).not.toHaveBeenCalled();
    expect(evictInvalidPIXITexture).not.toHaveBeenCalled();
  });

  it('resets after a successful renderer refresh', async () => {
    const resetEditedRenderer = jest.fn();

    await resetEditedObjectRendererAfterRefresh({
      rendererRefresh: Promise.resolve(),
      resetEditedRenderer,
    });

    expect(resetEditedRenderer).toHaveBeenCalledTimes(1);
  });

  it('logs a renderer refresh rejection and resets as a fallback', async () => {
    const resetEditedRenderer = jest.fn();
    const error = new Error('refresh failed');
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    await resetEditedObjectRendererAfterRefresh({
      rendererRefresh: Promise.reject(error),
      resetEditedRenderer,
    });

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('Failed to refresh renderers'),
      error
    );
    expect(resetEditedRenderer).toHaveBeenCalledTimes(1);
    consoleError.mockRestore();
  });
});
