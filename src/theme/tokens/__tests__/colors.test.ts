/**
 * Color-token spot checks. The full color palette is verified via
 * snapshot tests on consumer components; this file pins the few invariants
 * we cite by name in screen-level contracts.
 */
import {lightColors, darkColors} from '../colors';
import {brightenHexColor} from '../../../utils/colorUtils';

describe('twenty-seven-percent palette lift', () => {
  it('lifts each RGB channel toward white by twenty-seven percent', () => {
    expect(brightenHexColor('#000000', 0.27)).toBe('#454545');
    expect(brightenHexColor('#111111', 0.27)).toBe('#515151');
  });

  it('clamps the lift amount and keeps unsupported formats unchanged', () => {
    expect(brightenHexColor('#000000', 4)).toBe('#ffffff');
    expect(brightenHexColor('#123456', -1)).toBe('#123456');
    expect(brightenHexColor('rgba(1, 2, 3, 1)', 0.07)).toBe('rgba(1, 2, 3, 1)');
    expect(brightenHexColor('#000000', Number.NaN)).toBe('#1f1f1f');
  });
});

describe('design-token colors', () => {
  describe('accent.peach', () => {
    it('is defined for light and dark modes', () => {
      expect(typeof lightColors.accent.peach).toBe('string');
      expect(typeof darkColors.accent.peach).toBe('string');
      expect(lightColors.accent.peach.length).toBeGreaterThan(0);
      expect(darkColors.accent.peach.length).toBeGreaterThan(0);
    });

    it('differs between light and dark', () => {
      expect(lightColors.accent.peach).not.toBe(darkColors.accent.peach);
    });
  });

  it('uses Qwen-inspired violet accents over neutral light and charcoal dark surfaces', () => {
    expect(lightColors.background).toBe('#FFFFFF');
    expect(lightColors.primary).toBe('#6658F5');
    expect(darkColors.background).toBe('#111116');
    expect(darkColors.surfaceContainerLowest).toBe('#19191F');
    expect(darkColors.primary).toBe('#8B80FF');
    expect(darkColors.onPrimary).toBe('#FFFFFF');
    expect(darkColors.onSurface).toBe('#FFFFFF');
    expect(darkColors.text).toBe('#FFFFFF');
    expect(darkColors.surface).toBe('#19191F');
    expect(darkColors.accent.peach).not.toMatch(/D97757|F4E0D4|A66A50/i);
  });

  describe('statusLoaded', () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };

    it.each([
      ['light', lightColors],
      ['dark', darkColors],
    ])('stands out 3:1 against the %s background', (_mode, colors) => {
      expect(
        contrast(colors.statusLoaded, colors.background),
      ).toBeGreaterThanOrEqual(3);
    });
  });
});
