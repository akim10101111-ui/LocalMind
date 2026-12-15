import {
  APP_UPDATE_APK_URL,
  compareVersions,
  isUpdateManifest,
  shouldCheckForAndroidUpdate,
} from '../updateManifest';

const validManifest = {
  version: '1.25.2',
  title: 'Ondrix 1.25.2',
  notes: ['Исправления ошибок и улучшения интерфейса.'],
  downloadUrl: APP_UPDATE_APK_URL,
};

describe('Android updater eligibility', () => {
  it('keeps the stable APK asset URL for already-installed app versions', () => {
    expect(APP_UPDATE_APK_URL).toBe(
      'https://github.com/akim10101111-ui/LocalMind/releases/download/android-apk-latest/app-prod-debug.apk',
    );
    expect(APP_UPDATE_APK_URL).toMatch(/\\.apk$/);
  });

  it('checks both debug and installed Android builds, but not iOS', () => {
    expect(shouldCheckForAndroidUpdate('android')).toBe(true);
    expect(shouldCheckForAndroidUpdate('ios')).toBe(false);
  });
});

describe('update manifest validation', () => {
  it('accepts a well-formed manifest pointing to the official APK', () => {
    expect(isUpdateManifest(validManifest)).toBe(true);
  });

  it('rejects non-object payloads and malformed semantic versions', () => {
    expect(isUpdateManifest(null)).toBe(false);
    expect(isUpdateManifest([])).toBe(false);
    expect(isUpdateManifest({...validManifest, version: '1.25.2-beta'})).toBe(false);
    expect(isUpdateManifest({...validManifest, version: '1.25'})).toBe(false);
    expect(isUpdateManifest({...validManifest, version: '01.25.2'})).toBe(false);
  });

  it('rejects unsafe or unexpected download destinations', () => {
    expect(
      isUpdateManifest({...validManifest, downloadUrl: 'http://github.com/app.apk'}),
    ).toBe(false);
    expect(
      isUpdateManifest({
        ...validManifest,
        downloadUrl: 'https://github.com.evil.example/app.apk',
      }),
    ).toBe(false);
    expect(
      isUpdateManifest({
        ...validManifest,
        downloadUrl: 'https://example.com/app.apk',
      }),
    ).toBe(false);
  });

  it('rejects malformed or oversized display content', () => {
    expect(isUpdateManifest({...validManifest, title: '  '})).toBe(false);
    expect(isUpdateManifest({...validManifest, title: 'x'.repeat(101)})).toBe(false);
    expect(isUpdateManifest({...validManifest, notes: [42]})).toBe(false);
    expect(isUpdateManifest({...validManifest, notes: ['x'.repeat(241)]})).toBe(false);
    expect(isUpdateManifest({...validManifest, notes: []})).toBe(false);
    expect(isUpdateManifest({...validManifest, notes: Array(9).fill('note')})).toBe(false);
  });
});

describe('semantic version comparison', () => {
  it('compares numeric components rather than string ordering', () => {
    expect(compareVersions('1.10.0', '1.9.9')).toBeGreaterThan(0);
    expect(compareVersions('1.2.10', '1.2.9')).toBeGreaterThan(0);
    expect(compareVersions('2.0.0', '1.99.99')).toBeGreaterThan(0);
  });

  it('treats identical versions as equal and malformed versions as non-updates', () => {
    expect(compareVersions('1.25.1', '1.25.1')).toBe(0);
    expect(compareVersions('1.25.1-beta', '1.25.1')).toBe(0);
    expect(compareVersions('1.25.2', 'invalid')).toBe(0);
  });
});
