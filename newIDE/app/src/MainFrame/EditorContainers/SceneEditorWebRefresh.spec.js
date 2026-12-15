// @flow
import { resetEditedObjectRendererIfNeeded } from './SceneEditorWebRefresh';

describe('SceneEditorWebRefresh', () => {
  it('resets only the edited web object when no resource file changed', () => {
    const resetInstanceRenderersForObject = jest.fn();
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      hasResourceChanged: false,
      objectName: 'Player',
      resetInstanceRenderersForObject,
    });
    expect(resetInstanceRenderersForObject).toHaveBeenCalledTimes(1);
    expect(resetInstanceRenderersForObject).toHaveBeenCalledWith('Player');
  });

  it('preserves desktop and resource-reload behavior', () => {
    const resetInstanceRenderersForObject = jest.fn();
    resetEditedObjectRendererIfNeeded({
      isWebApp: false,
      hasResourceChanged: false,
      objectName: 'Player',
      resetInstanceRenderersForObject,
    });
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      hasResourceChanged: true,
      objectName: 'Player',
      resetInstanceRenderersForObject,
    });
    // An omitted flag follows SceneEditor's default of true.
    resetEditedObjectRendererIfNeeded({
      isWebApp: true,
      objectName: 'Player',
      resetInstanceRenderersForObject,
    });
    expect(resetInstanceRenderersForObject).not.toHaveBeenCalled();
  });
});
