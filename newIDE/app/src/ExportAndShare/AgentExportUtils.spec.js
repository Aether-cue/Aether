// @noflow
import {
  getAgentBuildInstructions,
  getAgentExportTargetOptions,
} from './AgentExportUtils';

describe('agent export package instructions', () => {
  test('offers the desktop package formats', () => {
    expect(getAgentExportTargetOptions('desktop').map(({ id }) => id)).toEqual([
      'winZip',
      'winExe',
      'macZip',
      'linuxAppImage',
    ]);
  });

  test('offers Android APK and App Bundle targets', () => {
    expect(getAgentExportTargetOptions('android').map(({ id }) => id)).toEqual([
      'androidApk',
      'androidAppBundle',
    ]);
  });

  test('offers iOS development and App Store IPA targets', () => {
    expect(getAgentExportTargetOptions('ios').map(({ id }) => id)).toEqual([
      'iosDevelopment',
      'iosAppStore',
    ]);
  });

  test('includes the chosen project name and target formats in the guide', () => {
    const guide = getAgentBuildInstructions('Mi Juego', 'desktop', [
      'winExe',
      'linuxAppImage',
    ]);

    expect(guide).toContain('Mi Juego');
    expect(guide).toContain('Windows — instalador EXE');
    expect(guide).toContain('Linux — AppImage');
    expect(guide).not.toContain('macOS — archivo ZIP');
    expect(guide).toContain('No publiques');
  });

  test('explains iOS signing prerequisites without exposing credentials', () => {
    const guide = getAgentBuildInstructions('Juego iOS', 'ios', [
      'iosAppStore',
    ]);

    expect(guide).toContain('IPA para App Store');
    expect(guide).toContain('macOS con Xcode');
    expect(guide).toContain('flujo seguro');
    expect(guide).not.toContain('password');
  });
});
