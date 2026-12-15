// @flow
import fs from 'fs';
import path from 'path';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import theme from './theme.json';

const overridesPath = path.join(__dirname, 'MaterialYouOverrides.css');

const readOverrides = () =>
  postcss.parse(fs.readFileSync(overridesPath, 'utf8'), {
    from: overridesPath,
  });

const getRules = root => {
  const rules = [];
  root.walkRules(rule => rules.push(rule));
  return rules;
};

const getSelectors = rule => {
  const selectors = [];
  selectorParser(selectorRoot => {
    selectorRoot.each(selector => {
      selectors.push({
        text: selector.toString(),
        hasMaterialYouScope: selector.some(
          node => node.type === 'class' && node.value === 'MaterialYouTheme'
        ),
      });
    });
  }).processSync(rule.selector);
  return selectors;
};

const allSelectors = root =>
  getRules(root).reduce(
    (selectors, rule) => selectors.concat(getSelectors(rule)),
    []
  );

const selectorsMatching = (root, pattern) =>
  allSelectors(root).filter(({ text }) => pattern.test(text));

const rulesInside = (root, atRuleName) => {
  const rules = [];
  root.walkAtRules(atRuleName, atRule =>
    atRule.walkRules(rule => rules.push(rule))
  );
  return rules;
};

const luminance = color => {
  const components = color.match(/[0-9a-f]{2}/gi).map(component => {
    const channel = parseInt(component, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return (
    components[0] * 0.2126 + components[1] * 0.7152 + components[2] * 0.0722
  );
};

const contrast = (foreground, background) => {
  const levels = [luminance(foreground), luminance(background)].sort(
    (a, b) => a - b
  );
  return (levels[1] + 0.05) / (levels[0] + 0.05);
};

describe('Material You web overrides', () => {
  it('scopes every visual selector to the Material You root, including nested at-rules', () => {
    const root = readOverrides();
    const selectors = allSelectors(root);

    expect(selectors.length).toBeGreaterThan(0);
    expect(
      selectors.every(({ hasMaterialYouScope }) => hasMaterialYouScope)
    ).toBe(true);
  });

  it('keeps responsive scrollbar rules nested in feature and viewport conditions', () => {
    const root = readOverrides();
    const supportRules = rulesInside(root, 'supports');
    const mediaRules = rulesInside(root, 'media');

    expect(supportRules.length).toBeGreaterThan(0);
    expect(mediaRules.length).toBeGreaterThan(0);
    expect(
      allSelectors({
        walkRules: callback => mediaRules.forEach(callback),
      }).every(({ hasMaterialYouScope }) => hasMaterialYouScope)
    ).toBe(true);
  });

  it('retains coverage for editor surfaces and event-sheet controls', () => {
    const root = readOverrides();

    expect(
      selectorsMatching(root, /mosaic-(?:window|editor|split)/).length
    ).toBeGreaterThan(0);
    expect(selectorsMatching(root, /gd-events-sheet/).length).toBeGreaterThan(
      0
    );
    expect(selectorsMatching(root, /js-code-event/).length).toBeGreaterThan(0);
  });

  it('retains coverage for dialogs, controls, and keyboard focus', () => {
    const root = readOverrides();

    expect(selectorsMatching(root, /MuiDialog-paper/).length).toBeGreaterThan(
      0
    );
    expect(
      selectorsMatching(root, /Mui(?:Menu|MenuItem|Tabs|ButtonBase)/).length
    ).toBeGreaterThan(0);
    expect(selectorsMatching(root, /:focus-visible/).length).toBeGreaterThan(0);
  });

  it('keeps status messages readable on the principal light surfaces', () => {
    const messages = ['warning', 'error', 'valid'].map(
      name => theme.theme.message[name].color.value
    );
    const surfaces = [
      theme.theme.surface.window['background-color'].value,
      theme.theme.surface.canvas['background-color'].value,
      theme.theme['text-field'].default['background-color'].value,
    ];
    messages.forEach(message => {
      surfaces.forEach(surface => {
        expect(contrast(message, surface)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });

  it('references the generated table tokens, rather than undefined aliases', () => {
    const css = fs.readFileSync(overridesPath, 'utf8');
    const variables = fs.readFileSync(
      path.join(__dirname, 'MaterialYouThemeVariables.css'),
      'utf8'
    );
    const tableReferences = css.match(/--(?:theme-)?table-[\w-]+/g) || [];
    expect(tableReferences.length).toBeGreaterThan(0);
    tableReferences.forEach(token => expect(variables).toContain(`${token}:`));
  });
});
