import {createStyles} from '../styles';

describe('SoRa sidebar chat row layout', () => {
  const theme = {
    dark: true,
    colors: {
      background: '#000000',
      surfaceVariant: '#171717',
      onSurfaceVariant: '#999999',
      onSurface: '#ffffff',
      outlineVariant: '#333333',
      primary: '#ff8a45',
      outline: '#444444',
      surface: '#111111',
    },
  } as any;

  const styles = createStyles(theme);

  it('lets chat rows occupy the drawer width instead of reserving menu width', () => {
    expect(styles.sessionItemContainer.width).toBe('100%');
    expect(styles.sessionItemContainer.alignSelf).toBe('stretch');
    expect(styles.menu).toEqual({});
  });

  it('keeps the chat search control close to the drawer brand', () => {
    expect(styles.menuHeader.paddingTop).toBe(6);
    expect(styles.brandRow.minHeight).toBe(44);
    expect(styles.headerRow.minHeight).toBe(48);
    expect(styles.headerRow.marginBottom).toBe(6);
  });

  it('keeps chat titles flexible and readable beside optional icons', () => {
    expect(styles.sessionTouchable).toEqual(
      expect.objectContaining({flex: 1, flexShrink: 1, minWidth: 0}),
    );
    expect(styles.sessionTitle).toEqual(
      expect.objectContaining({flex: 1, flexShrink: 1, minWidth: 0}),
    );
    expect(styles.sessionPinIcon.flexShrink).toBe(0);
  });
});
