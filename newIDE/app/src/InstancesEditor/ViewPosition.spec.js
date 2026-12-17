// @flow
import ViewPosition from './ViewPosition';
import Rectangle from '../Utils/Rectangle';

jest.mock('../ObjectsRendering/Renderers/RenderedInstance', () => ({
  __esModule: true,
  default: { toRad: jest.fn() },
}));

describe('ViewPosition', () => {
  it('uses a temporary zoom without changing the persisted setting', () => {
    const instancesEditorSettings = ({ zoomFactor: 1 }: any);
    const viewPosition = new ViewPosition({
      initialViewX: 0,
      initialViewY: 0,
      width: 390,
      height: 430,
      instancesEditorSettings,
    });

    viewPosition.setTemporaryZoomFactor(0.5);

    expect(viewPosition.getZoomFactor()).toBe(0.5);
    expect(instancesEditorSettings.zoomFactor).toBe(1);
    expect(viewPosition.toCanvasScale(10)).toBe(5);

    viewPosition.clearTemporaryZoomFactor();

    expect(viewPosition.getZoomFactor()).toBe(1);
    expect(viewPosition.toCanvasScale(10)).toBe(10);
  });

  it('fits and centers a landscape scene in a portrait viewport', () => {
    const viewPosition = new ViewPosition({
      initialViewX: 0,
      initialViewY: 0,
      width: 390,
      height: 430,
      instancesEditorSettings: ({ zoomFactor: 1 }: any),
    });
    const scene = new Rectangle(0, 0, 800, 600);

    const zoomFactor = viewPosition.fitToRectangle(scene);

    expect(viewPosition.getViewX()).toBe(400);
    expect(viewPosition.getViewY()).toBe(300);
    expect(800 * zoomFactor).toBeLessThan(390);
    expect(600 * zoomFactor).toBeLessThan(430);
  });
});
