// @flow
import * as React from 'react';
import ShallowRenderer from 'react-test-renderer/shallow';
import DownloadsSection from './DownloadsSection';
import RaisedButton from '../../../UI/RaisedButton';

const descendants = (node: any): any[] => {
  if (!React.isValidElement(node)) return [];
  return [
    node,
    ...React.Children.toArray(node.props.children).flatMap(descendants),
  ];
};

const renderSection = (overrides = {}) => {
  const props = {
    deferredInstallPrompt: null,
    isPwaInstalled: false,
    installStatus: null,
    onInstallPromptConsumed: jest.fn(),
    onInstallStatusChange: jest.fn(),
    ...overrides,
  };
  const renderer = new ShallowRenderer();
  renderer.render(<DownloadsSection {...props} />);
  return { props, nodes: descendants(renderer.getRenderOutput()) };
};

describe('Aether PWA DownloadsSection', () => {
  it('offers the PWA installation without a Windows installer button', () => {
    const { nodes } = renderSection();
    const installButton = nodes.find(node => node.type === RaisedButton);
    expect(installButton).toBeTruthy();
    expect(installButton.props.label).toBe('Instalar Aether como app web');
  });

  it('shows browser installation instructions when no prompt is available', async () => {
    const { props, nodes } = renderSection();
    await nodes.find(node => node.type === RaisedButton).props.onClick();
    expect(props.onInstallStatusChange).toHaveBeenCalledWith(
      expect.stringContaining('menú del navegador')
    );
    expect(props.onInstallPromptConsumed).not.toHaveBeenCalled();
  });

  it('opens the available browser prompt and consumes it after the choice', async () => {
    const prompt = jest.fn().mockResolvedValue(undefined);
    const { props, nodes } = renderSection({
      deferredInstallPrompt: {
        prompt,
        userChoice: Promise.resolve({ outcome: 'accepted' }),
      },
    });
    await nodes.find(node => node.type === RaisedButton).props.onClick();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(props.onInstallStatusChange).toHaveBeenCalledWith(
      'Aether se está instalando en este dispositivo.'
    );
    expect(props.onInstallPromptConsumed).toHaveBeenCalledTimes(1);
  });

  it('disables installation in an already-installed app', () => {
    const { nodes } = renderSection({ isPwaInstalled: true });
    expect(nodes.find(node => node.type === RaisedButton).props.disabled).toBe(
      true
    );
  });
});
