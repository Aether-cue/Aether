// @flow
import fs from 'fs';
import path from 'path';

const materialYouOverrides = fs.readFileSync(
  path.join(
    __dirname,
    '../../../UI/Theme/MaterialYouTheme/MaterialYouOverrides.css'
  ),
  'utf8'
);

describe('JsCodeEvent Material You surface override', () => {
  it('targets the event container and both wrapper lines', () => {
    expect(materialYouOverrides).toContain(
      ':is(.MaterialYouTheme, .MaterialYouBlackTheme) .gd-events-sheet .js-code-event-container,'
    );
    expect(materialYouOverrides).toContain(
      ':is(.MaterialYouTheme, .MaterialYouBlackTheme) .gd-events-sheet .js-code-event-line'
    );
    expect(materialYouOverrides).toContain(
      'background-color: var(--theme-surface-canvas-background-color) !important;'
    );
  });

  it('styles comments, disabled text and the expand icon for contrast', () => {
    expect(materialYouOverrides).toContain('.js-code-event-comment,');
    expect(materialYouOverrides).toContain('.js-code-event-disabled,');
    expect(materialYouOverrides).toContain('.js-code-event-expand-icon {');
    expect(materialYouOverrides).toContain(
      'color: var(--theme-text-secondary-color) !important;'
    );
  });

  it('does not introduce an unscoped override that changes default or desktop themes', () => {
    expect(materialYouOverrides).not.toMatch(
      /(?:^|\n)\.js-code-event-(?:container|line)\s*\{/m
    );
    expect(materialYouOverrides).toContain(
      'color: var(--theme-text-default-color) !important;'
    );
  });
});
