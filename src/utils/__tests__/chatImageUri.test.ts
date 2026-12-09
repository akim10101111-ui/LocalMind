import * as RNFS from '@dr.pogodin/react-native-fs';
import {Platform} from 'react-native';
import {keepLocalCopy} from '@react-native-documents/picker';

import {isAllowedChatImageUri, persistChatImage} from '../chatImageUri';

jest.mock('@react-native-documents/picker', () => ({
  keepLocalCopy: jest.fn(),
}));

const savedOS = Platform.OS;
const CACHE = RNFS.CachesDirectoryPath;
const TMP = RNFS.TemporaryDirectoryPath;
const DOCUMENTS = RNFS.DocumentDirectoryPath;
const mockedKeepLocalCopy = keepLocalCopy as jest.MockedFunction<typeof keepLocalCopy>;
const ANDROID_PICK = `file://${CACHE}/rn_image_picker_lib_temp_0f8a.jpg`;
const IOS_NAME = 'A1B2C3D4-E5F6-4789-ABCD-EF0123456789.jpg';
const IOS_PICK = `file://${TMP}${IOS_NAME}`;

describe('isAllowedChatImageUri', () => {
  afterEach(() => {
    Platform.OS = savedOS;
    jest.restoreAllMocks();
    mockedKeepLocalCopy.mockReset();
  });

  describe('android', () => {
    beforeEach(() => {
      Platform.OS = 'android';
    });

    it('allows an image picker cache file', () => {
      expect(isAllowedChatImageUri(ANDROID_PICK)).toBe(true);
    });

    it('allows SoRa images copied to persistent app documents', () => {
      expect(
        isAllowedChatImageUri(
          `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${CACHE}/..`,
      `file://${CACHE}/../..`,
      `file://${CACHE}/../files/rn_image_picker_lib_temp_x.jpg`,
      '/etc/hosts',
      'file:///data/local/tmp/rn_image_picker_lib_temp_x.jpg',
      '',
      `file://${CACHE}/rn_image_picker_lib_temp_a\u0000b.jpg`,
      `file://${CACHE}/other.jpg`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });

  describe('ios', () => {
    beforeEach(() => {
      Platform.OS = 'ios';
    });

    it.each([IOS_PICK, `file:///private${TMP}${IOS_NAME}`])(
      'allows the picker file %j',
      uri => {
        expect(isAllowedChatImageUri(uri)).toBe(true);
      },
    );

    it('allows a picker file without /private when the tmp root has it', () => {
      const root = '/private/var/mobile/Containers/Data/Application/X/tmp/';
      jest.replaceProperty(RNFS, 'TemporaryDirectoryPath', root);
      expect(
        isAllowedChatImageUri(
          `file:///var/mobile/Containers/Data/Application/X/tmp/${IOS_NAME}`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${TMP}..`,
      `file://${TMP}../..`,
      `file://${TMP}${IOS_NAME}/../../Documents/x`,
      '/etc/hosts',
      `file:///data/local/tmp/${IOS_NAME}`,
      '',
      `file://${TMP}A1B2C3D4-E5F6-4789-ABCD-EF0123456789.j\u0000pg`,
      `file://${TMP}notes.json`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });
});


describe('persistChatImage', () => {
  beforeEach(() => {
    mockedKeepLocalCopy.mockReset();
  });

  it('copies a content URI into persistent app documents', async () => {
    const expected = `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`;
    mockedKeepLocalCopy.mockResolvedValue([
      {status: 'success', localUri: expected, sourceUri: 'content://media/external/images/123'},
    ] as Awaited<ReturnType<typeof keepLocalCopy>>);

    await expect(
      persistChatImage('content://media/external/images/123', 'photo.jpg'),
    ).resolves.toBe(expected);

    expect(mockedKeepLocalCopy).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: 'documentDirectory',
        files: [
          expect.objectContaining({
            uri: 'content://media/external/images/123',
            fileName: expect.stringMatching(/\.jpg$/),
          }),
        ],
      }),
    );
  });

  it('copies a VisionCamera file URI directly into persistent app documents', async () => {
    const sourcePath = `${CACHE}/camera/photo.jpg`;
    const copyFile = jest.spyOn(RNFS, 'copyFile').mockResolvedValue(undefined);
    const result = await persistChatImage(`file://${sourcePath}`, 'camera.jpg');

    expect(copyFile).toHaveBeenCalledWith(
      sourcePath,
      expect.stringMatching(new RegExp(`^${DOCUMENTS}/sora_chat_image_.*\\.jpgimport * as RNFS from '@dr.pogodin/react-native-fs';
import {Platform} from 'react-native';
import {keepLocalCopy} from '@react-native-documents/picker';

import {isAllowedChatImageUri, persistChatImage} from '../chatImageUri';

jest.mock('@react-native-documents/picker', () => ({
  keepLocalCopy: jest.fn(),
}));

const savedOS = Platform.OS;
const CACHE = RNFS.CachesDirectoryPath;
const TMP = RNFS.TemporaryDirectoryPath;
const DOCUMENTS = RNFS.DocumentDirectoryPath;
const mockedKeepLocalCopy = keepLocalCopy as jest.MockedFunction<typeof keepLocalCopy>;
const ANDROID_PICK = `file://${CACHE}/rn_image_picker_lib_temp_0f8a.jpg`;
const IOS_NAME = 'A1B2C3D4-E5F6-4789-ABCD-EF0123456789.jpg';
const IOS_PICK = `file://${TMP}${IOS_NAME}`;

describe('isAllowedChatImageUri', () => {
  afterEach(() => {
    Platform.OS = savedOS;
    jest.restoreAllMocks();
    mockedKeepLocalCopy.mockReset();
  });

  describe('android', () => {
    beforeEach(() => {
      Platform.OS = 'android';
    });

    it('allows an image picker cache file', () => {
      expect(isAllowedChatImageUri(ANDROID_PICK)).toBe(true);
    });

    it('allows SoRa images copied to persistent app documents', () => {
      expect(
        isAllowedChatImageUri(
          `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${CACHE}/..`,
      `file://${CACHE}/../..`,
      `file://${CACHE}/../files/rn_image_picker_lib_temp_x.jpg`,
      '/etc/hosts',
      'file:///data/local/tmp/rn_image_picker_lib_temp_x.jpg',
      '',
      `file://${CACHE}/rn_image_picker_lib_temp_a\u0000b.jpg`,
      `file://${CACHE}/other.jpg`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });

  describe('ios', () => {
    beforeEach(() => {
      Platform.OS = 'ios';
    });

    it.each([IOS_PICK, `file:///private${TMP}${IOS_NAME}`])(
      'allows the picker file %j',
      uri => {
        expect(isAllowedChatImageUri(uri)).toBe(true);
      },
    );

    it('allows a picker file without /private when the tmp root has it', () => {
      const root = '/private/var/mobile/Containers/Data/Application/X/tmp/';
      jest.replaceProperty(RNFS, 'TemporaryDirectoryPath', root);
      expect(
        isAllowedChatImageUri(
          `file:///var/mobile/Containers/Data/Application/X/tmp/${IOS_NAME}`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${TMP}..`,
      `file://${TMP}../..`,
      `file://${TMP}${IOS_NAME}/../../Documents/x`,
      '/etc/hosts',
      `file:///data/local/tmp/${IOS_NAME}`,
      '',
      `file://${TMP}A1B2C3D4-E5F6-4789-ABCD-EF0123456789.j\u0000pg`,
      `file://${TMP}notes.json`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });
});


describe('persistChatImage', () => {
  beforeEach(() => {
    mockedKeepLocalCopy.mockReset();
  });

  it('copies a content URI into persistent app documents', async () => {
    const expected = `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`;
    mockedKeepLocalCopy.mockResolvedValue([
      {status: 'success', localUri: expected, sourceUri: 'content://media/external/images/123'},
    ] as Awaited<ReturnType<typeof keepLocalCopy>>);

    await expect(
      persistChatImage('content://media/external/images/123', 'photo.jpg'),
    ).resolves.toBe(expected);

    expect(mockedKeepLocalCopy).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: 'documentDirectory',
        files: [
          expect.objectContaining({
            uri: 'content://media/external/images/123',
            fileName: expect.stringMatching(/\.jpg$/),
          }),
        ],
      }),
    );
  });

)),
    );
    expect(result).toMatch(new RegExp(`^file://${DOCUMENTS}/sora_chat_image_.*\\.jpgimport * as RNFS from '@dr.pogodin/react-native-fs';
import {Platform} from 'react-native';
import {keepLocalCopy} from '@react-native-documents/picker';

import {isAllowedChatImageUri, persistChatImage} from '../chatImageUri';

jest.mock('@react-native-documents/picker', () => ({
  keepLocalCopy: jest.fn(),
}));

const savedOS = Platform.OS;
const CACHE = RNFS.CachesDirectoryPath;
const TMP = RNFS.TemporaryDirectoryPath;
const DOCUMENTS = RNFS.DocumentDirectoryPath;
const mockedKeepLocalCopy = keepLocalCopy as jest.MockedFunction<typeof keepLocalCopy>;
const ANDROID_PICK = `file://${CACHE}/rn_image_picker_lib_temp_0f8a.jpg`;
const IOS_NAME = 'A1B2C3D4-E5F6-4789-ABCD-EF0123456789.jpg';
const IOS_PICK = `file://${TMP}${IOS_NAME}`;

describe('isAllowedChatImageUri', () => {
  afterEach(() => {
    Platform.OS = savedOS;
    jest.restoreAllMocks();
    mockedKeepLocalCopy.mockReset();
  });

  describe('android', () => {
    beforeEach(() => {
      Platform.OS = 'android';
    });

    it('allows an image picker cache file', () => {
      expect(isAllowedChatImageUri(ANDROID_PICK)).toBe(true);
    });

    it('allows SoRa images copied to persistent app documents', () => {
      expect(
        isAllowedChatImageUri(
          `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${CACHE}/..`,
      `file://${CACHE}/../..`,
      `file://${CACHE}/../files/rn_image_picker_lib_temp_x.jpg`,
      '/etc/hosts',
      'file:///data/local/tmp/rn_image_picker_lib_temp_x.jpg',
      '',
      `file://${CACHE}/rn_image_picker_lib_temp_a\u0000b.jpg`,
      `file://${CACHE}/other.jpg`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });

  describe('ios', () => {
    beforeEach(() => {
      Platform.OS = 'ios';
    });

    it.each([IOS_PICK, `file:///private${TMP}${IOS_NAME}`])(
      'allows the picker file %j',
      uri => {
        expect(isAllowedChatImageUri(uri)).toBe(true);
      },
    );

    it('allows a picker file without /private when the tmp root has it', () => {
      const root = '/private/var/mobile/Containers/Data/Application/X/tmp/';
      jest.replaceProperty(RNFS, 'TemporaryDirectoryPath', root);
      expect(
        isAllowedChatImageUri(
          `file:///var/mobile/Containers/Data/Application/X/tmp/${IOS_NAME}`,
        ),
      ).toBe(true);
    });

    it.each([
      `file://${TMP}..`,
      `file://${TMP}../..`,
      `file://${TMP}${IOS_NAME}/../../Documents/x`,
      '/etc/hosts',
      `file:///data/local/tmp/${IOS_NAME}`,
      '',
      `file://${TMP}A1B2C3D4-E5F6-4789-ABCD-EF0123456789.j\u0000pg`,
      `file://${TMP}notes.json`,
    ])('rejects %j', uri => {
      expect(isAllowedChatImageUri(uri)).toBe(false);
    });
  });
});


describe('persistChatImage', () => {
  beforeEach(() => {
    mockedKeepLocalCopy.mockReset();
  });

  it('copies a content URI into persistent app documents', async () => {
    const expected = `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`;
    mockedKeepLocalCopy.mockResolvedValue([
      {status: 'success', localUri: expected, sourceUri: 'content://media/external/images/123'},
    ] as Awaited<ReturnType<typeof keepLocalCopy>>);

    await expect(
      persistChatImage('content://media/external/images/123', 'photo.jpg'),
    ).resolves.toBe(expected);

    expect(mockedKeepLocalCopy).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: 'documentDirectory',
        files: [
          expect.objectContaining({
            uri: 'content://media/external/images/123',
            fileName: expect.stringMatching(/\.jpg$/),
          }),
        ],
      }),
    );
  });

));
    expect(mockedKeepLocalCopy).not.toHaveBeenCalled();
  });

  it('does not copy an image that is already in SoRa documents', async () => {
    const uri = `file://${DOCUMENTS}/sora_chat_image_123_ab12cd.jpg`;
    await expect(persistChatImage(uri)).resolves.toBe(uri);
    expect(mockedKeepLocalCopy).not.toHaveBeenCalled();
  });

  it('returns data and web image URLs unchanged', async () => {
    const data = 'data:image/png;base64,AAAA';
    const web = 'https://example.test/photo.png';
    await expect(persistChatImage(data)).resolves.toBe(data);
    await expect(persistChatImage(web)).resolves.toBe(web);
    expect(mockedKeepLocalCopy).not.toHaveBeenCalled();
  });

  it('fails with a clear error when the provider copy fails', async () => {
    mockedKeepLocalCopy.mockResolvedValue([
      {status: 'error', sourceUri: 'content://media/external/images/123', copyError: 'permission denied'},
    ] as Awaited<ReturnType<typeof keepLocalCopy>>);
    await expect(
      persistChatImage('content://media/external/images/123', 'photo.jpg'),
    ).rejects.toThrow('permission denied');
  });
});
