export type UpdateManifest = {
  version: string;
  title: string;
  notes: string[];
  downloadUrl: string;
};

// Keep the updater pinned to the APK published by this repository. A remote
// manifest is data, not permission to open an arbitrary URL or HTTP download.
export const APP_UPDATE_APK_URL =
  'https://github.com/akim10101111-ui/LocalMind/releases/download/android-apk-latest/app-prod-debug.apk';

export const shouldCheckForAndroidUpdate = (
  platform: string,
  isDebugBuild: unknown,
): boolean => platform === 'android' && isDebugBuild === true;

const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const parseVersion = (version: string): number[] | null => {
  const match = VERSION_PATTERN.exec(version);
  if (!match) {
    return null;
  }
  return match.slice(1).map(Number);
};

export const compareVersions = (left: string, right: string): number => {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) {
    return 0;
  }

  for (let index = 0; index < 3; index += 1) {
    const difference = a[index] - b[index];
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
};

export const isUpdateManifest = (value: unknown): value is UpdateManifest => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.version === 'string' &&
    parseVersion(candidate.version) !== null &&
    typeof candidate.title === 'string' &&
    candidate.title.trim().length > 0 &&
    candidate.title.length <= 100 &&
    Array.isArray(candidate.notes) &&
    candidate.notes.length > 0 &&
    candidate.notes.length <= 8 &&
    candidate.notes.every(
      note =>
        typeof note === 'string' &&
        note.trim().length > 0 &&
        note.length <= 240,
    ) &&
    candidate.downloadUrl === APP_UPDATE_APK_URL
  );
};
