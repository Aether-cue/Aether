// @flow
import Rectangle from '../Utils/Rectangle';

export const isSceneFitViewportReady = (
  width: ?number,
  height: ?number,
  bottomInset: number
): boolean =>
  typeof width === 'number' &&
  Number.isFinite(width) &&
  width > 1 &&
  typeof height === 'number' &&
  Number.isFinite(height) &&
  Number.isFinite(bottomInset) &&
  bottomInset > 0 &&
  height > bottomInset + 1;

export const getSceneFit = (
  rectangle: Rectangle,
  width: number,
  height: number,
  bottomInset: number
): {| zoom: number, viewX: number, sceneCenterY: number, inset: number |} => {
  const inset = Math.max(0, Math.min(bottomInset, height - 1));
  return {
    zoom:
      Math.min(
        width / rectangle.width(),
        (height - inset) / rectangle.height()
      ) * 0.95,
    viewX: rectangle.centerX(),
    sceneCenterY: rectangle.centerY(),
    inset,
  };
};
