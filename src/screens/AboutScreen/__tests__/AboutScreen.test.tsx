import React from 'react';
import {Alert} from 'react-native';
import {render as baseRender, fireEvent} from '../../../../jest/test-utils';
import {AboutScreen} from '../AboutScreen';
import {l10n} from '../../../locales';
import {uiStore} from '../../../store';

const render = (ui: React.ReactElement, options: any = {}) =>
  baseRender(ui, {withBottomSheetProvider: true, ...options});

jest.mock('react-native-device-info', () => ({
  getVersion: jest.fn().mockReturnValue('1.0.0'),
  getBuildNumber: jest.fn().mockReturnValue('100'),
}));

jest.mock('@react-native-clipboard/clipboard', () => ({
  setString: jest.fn(),
}));

jest.spyOn(Alert, 'alert');

describe('AboutScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders Ondrix branding and app info without provider disclosure', () => {
    const {getByText, queryByText} = render(<AboutScreen />);

    expect(getByText('Ondrix')).toBeTruthy();
    expect(queryByText(/Z\.A\.I|GLM-4|Space-Z|space-z\.ai/i)).toBeNull();
    expect(getByText(l10n.en.about.description)).toBeTruthy();
    expect(getByText('v1.0.0 (100)')).toBeTruthy();
    expect(getByText(l10n.en.about.tour)).toBeTruthy();
    expect(queryByText(l10n.en.about.supportProject)).toBeNull();
    expect(queryByText(l10n.en.feedback.shareThoughtsButton)).toBeNull();
  });

  it('opens privacy policy and rules from About', () => {
    const {getByTestId, getByText} = render(<AboutScreen />);
    fireEvent.press(getByTestId('about-open-privacy'));
    expect(getByTestId('about-privacy-content')).toBeTruthy();
    expect(
      getByText(
        uiStore.language === 'ru'
          ? /История диалогов и сохранённая память хранятся локально/
          : /Chat history and saved memory are stored locally/,
      ),
    ).toBeTruthy();
    fireEvent.press(getByTestId('about-open-rules'));
    expect(getByTestId('about-rules-content')).toBeTruthy();
    expect(
      getByText(
        uiStore.language === 'ru'
          ? /соблюдайте применимое законодательство/
          : /comply with applicable law/,
      ),
    ).toBeTruthy();
  });

  it('copies version to clipboard when the version button is pressed', () => {
    const {getByText} = render(<AboutScreen />);
    fireEvent.press(getByText('v1.0.0 (100)'));
    expect(Alert.alert).toHaveBeenCalledWith(
      l10n.en.about.versionCopiedTitle,
      l10n.en.about.versionCopiedDescription,
    );
  });

  it('opens bundled open-source notices without a network link', () => {
    const {getByTestId, getByText} = render(<AboutScreen />);
    fireEvent.press(getByTestId('about-open-source-notices'));
    expect(getByTestId('about-open-source-notices-sheet')).toBeTruthy();
    expect(getByText(l10n.en.about.phononNoticesCredit)).toBeTruthy();
    expect(getByText(/^## Licenses used/)).toBeTruthy();
  });

  it('shows one accessible, bundled open-source notices action', () => {
    const {getByRole} = render(<AboutScreen />);
    const notices = getByRole('button', {
      name: l10n.en.about.openSourceNotices,
    });
    expect(notices).toHaveStyle({minHeight: 44});
    expect(notices.props.testID).toBe('about-open-source-notices');
  });
});
