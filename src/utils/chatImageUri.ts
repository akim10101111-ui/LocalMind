import * as RNFS from '@dr.pogodin/react-native-fs';
import {Platform} from 'react-native';
import {keepLocalCopy} from '@react-native-documents/picker';

import {isSafePathSegment} from './pathGuard';

const FILE_SCHEME = 'file://';
const ANDROID_PICKER_NAME_PREFIX = 'rn_image_picker_lib_temp_';
const SORA_CHAT_IMAGE_PREFIX = 'sora_chat_image_';
const IOS_PICKER_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\..+$/i;
const IOS_PRIVATE_PREFIX = '/private';

const withoutTrailingSlashes = (path: string): string =>
  path.replace(/\/+$/, '');

const withoutPrivatePrefix = (path: string): string =>
  path.startsWith(`${IOS_PRIVATE_PREFIX}/`)
    ? path.slice(IOS_PRIVATE_PREFIX.length)
    : path;

const directChildName = (root: unknown, path: string): string | null => {
  if (typeof root !== 'string') {
    return null;
  }
  const base = withoutTrailingSlashes(root);
  if (!base.startsWith('/') || !path.startsWith(`${base}/`)) {
    return null;
  }
  const name = path.slice(base.length + 1);
  return isSafePathSegment(name) ? name : null;
};

const decodePath = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

const isAndroidPickerImage = (path: string): boolean => {
  const name = directChildName(RNFS.CachesDirectoryPath, path);
  return !!name && name.startsWith(ANDROID_PICKER_NAME_PREFIX);
};

const isSoRaDocumentImage = (path: string): boolean => {
  const name = directChildName(RNFS.DocumentDirectoryPath, path);
  return !!name && name.startsWith(SORA_CHAT_IMAGE_PREFIX);
};

const isIosPickerImage = (path: string): boolean => {
  const root = RNFS.TemporaryDirectoryPath;
  if (typeof root !== 'string') {
    return false;
  }
  const name = directChildName(
    withoutPrivatePrefix(withoutTrailingSlashes(root)),
    withoutPrivatePrefix(path),
  );
  return !!name && IOS_PICKER_NAME.test(name);
};

/**
 * Persistent app-owned copy of an image. Android gallery providers often
 * return content:// URIs whose read permission can expire after the picker
 * closes; copying them into DocumentDirectoryPath keeps chat history usable
 * after the activity restarts and after an in-place app update.
 */
export const persistChatImage = async (
  uri: string,
  suggestedName?: string | null,
): Promise<string> => {
  if (
    typeof uri !== 'string' ||
    uri.length === 0 ||
    uri.startsWith('data:image/') ||
    /^https?:\/\//i.test(uri)
  ) {
    return uri;
  }

  let fileSchemeSourcePath: string | null = null;
  if (uri.startsWith(FILE_SCHEME)) {
    const path = decodePath(uri.slice(FILE_SCHEME.length));
    if (isSoRaDocumentImage(path)) {
      return uri;
    }
    // VisionCamera returns an app-owned file:// path. Copy it with RNFS
    // directly; document-picker keepLocalCopy is intended for provider URIs
    // and can fail for a camera file even though the photo was captured.
    fileSchemeSourcePath = path;
  }

  const extension =
    (suggestedName ?? uri)
      .split(/[?#]/)[0]
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeExtension = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(
    extension,
  )
    ? extension
    : 'jpg';
  const fileName = `${SORA_CHAT_IMAGE_PREFIX}${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}.${safeExtension}`;

  if (fileSchemeSourcePath) {
    const destinationPath = `${withoutTrailingSlashes(RNFS.DocumentDirectoryPath)}/${fileName}`;
    await RNFS.copyFile(fileSchemeSourcePath, destinationPath);
    return `${FILE_SCHEME}${destinationPath}`;
  }

  const [copy] = await keepLocalCopy({
    files: [{uri, fileName}],
    destination: 'documentDirectory',
  });
  if (!copy || copy.status !== 'success') {
    throw new Error(
      copy && copy.status === 'error'
        ? copy.copyError
        : 'IMAGE_ATTACHMENT_COPY_FAILED',
    );
  }
  return copy.localUri;
};

export const isAllowedChatImageUri = (uri: unknown): boolean => {
  if (typeof uri !== 'string' || !uri.startsWith(FILE_SCHEME)) {
    return false;
  }
  const path = decodePath(uri.slice(FILE_SCHEME.length));
  if (isSoRaDocumentImage(path)) {
    return true;
  }
  if (Platform.OS === 'android') {
    return isAndroidPickerImage(path);
  }
  if (Platform.OS === 'ios') {
    return isIosPickerImage(path);
  }
  return false;
};
