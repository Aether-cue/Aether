// @flow
import Rectangle from '../Utils/Rectangle';
import { getSceneFit, isSceneFitViewportReady } from './SceneFit';

describe('Scene fit in a portrait viewport', () => {
  it('waits until the viewport and bottom bar have valid dimensions', () => {
    expect(isSceneFitViewportReady(undefined, undefined, 56)).toBe(false);
    expect(isSceneFitViewportReady(NaN, 440, 56)).toBe(false);
    expect(isSceneFitViewportReady(390, 56, 56)).toBe(false);
    expect(isSceneFitViewportReady(390, 440, 0)).toBe(false);
    expect(isSceneFitViewportReady(390, 440, 56)).toBe(true);
  });

  it.each([[1280, 720], [720, 1280]])(
    'fits a %s × %s scene above the bottom toolbar',
    (sceneWidth, sceneHeight) => {
      const width = 390;
      const height = 440;
      const result = getSceneFit(
        new Rectangle(0, 0, sceneWidth, sceneHeight),
        width,
        height,
        56
      );
      const centerY = height / 2 - result.inset / 2;
      expect(sceneWidth * result.zoom).toBeLessThan(width);
      expect(centerY - (sceneHeight * result.zoom) / 2).toBeGreaterThan(0);
      expect(centerY + (sceneHeight * result.zoom) / 2).toBeLessThan(
        height - 56
      );
      expect(result.viewX).toBe(sceneWidth / 2);
      expect(result.sceneCenterY).toBe(sceneHeight / 2);
    }
  );
});
