import fs from 'fs';
import path from 'path';

const SOURCE_ROOT = path.join(__dirname, '..', '..', '..', '..');
const MOTION_TOUCHABLE = path.join(
  SOURCE_ROOT,
  'components/ui/primitives/MotionTouchableOpacity.tsx',
);
const RAW_TOUCHABLE_IMPORT =
  /import\s*\{[^}]*\bTouchableOpacity\b[^}]*\}\s*from\s*['"]react-native['"]/s;

const sourceFiles = (directory: string): string[] =>
  fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(fullPath);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [fullPath] : [];
  });

describe('shared press feedback coverage', () => {
  it('routes every app TouchableOpacity through the synchronized SoRa primitive', () => {
    const files = sourceFiles(SOURCE_ROOT);
    const rawImports = files.filter(
      file =>
        file !== MOTION_TOUCHABLE &&
        RAW_TOUCHABLE_IMPORT.test(fs.readFileSync(file, 'utf8')),
    );

    expect(rawImports).toEqual([]);
  });
});
