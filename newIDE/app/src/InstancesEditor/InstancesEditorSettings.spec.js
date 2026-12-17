// @flow
import {
  getRecommendedInitialZoomFactor,
  isZoomAtRecommendedInitialLevel,
} from './InstancesEditorSettings';

describe('Instances editor zoom settings', () => {
  it('recognizes the recommended initial zoom level', () => {
    const recommendedZoom = getRecommendedInitialZoomFactor(1920);

    expect(isZoomAtRecommendedInitialLevel(recommendedZoom, 1920)).toBe(true);
    expect(isZoomAtRecommendedInitialLevel(recommendedZoom + 0.01, 1920)).toBe(
      false
    );
  });

  it('respects the minimum supported zoom', () => {
    expect(isZoomAtRecommendedInitialLevel(0.01, 100000)).toBe(true);
  });
});
