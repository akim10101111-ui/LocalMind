import {createStyles} from '../styles';
import {createStyles as createInputStyles} from '../../ChatInput/styles';

describe('chat composer placement and proportions', () => {
  const theme = {
    colors: {
      background: '#000000',
      surface: '#111111',
      surfaceVariant: '#171717',
      outlineVariant: '#333333',
      onSurface: '#ffffff',
    },
    borders: {inputBorderRadius: 24},
    fonts: {inputTextStyle: {}},
  } as any;

  it('raises the complete composer and gives it balanced side insets', () => {
    const styles = createStyles({theme});
    expect(styles.inputContainer.bottom).toBe(18);
    expect(styles.inputContainer.left).toBe(16);
    expect(styles.inputContainer.right).toBe(16);
  });

  it('keeps attachment and voice controls compact and consistently sized', () => {
    const styles = createInputStyles({theme, isEditMode: false, maxInputHeight: 240});
    expect(styles.plusButton.width).toBe(38);
    expect(styles.plusButton.height).toBe(38);
    expect(styles.cameraButton.width).toBe(38);
    expect(styles.stopButton.width).toBe(38);
  });
});
