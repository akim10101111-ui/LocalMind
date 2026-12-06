import React from 'react';
import {Alert} from 'react-native';

import {render, fireEvent, waitFor} from '../../../../jest/test-utils';
import {HeaderRight} from '../HeaderRight';

import {chatSessionStore, uiStore} from '../../../store';
import {defaultCompletionSettings} from '../../../store/ChatSessionStore';
import {L10nContext} from '../../../utils';
import {l10n} from '../../../locales';

jest.mock('../../UsageStats/UsageStats', () => ({
  UsageStats: jest.fn(() => {
    const {View} = require('react-native');
    return <View testID="usage-stats" />;
  }),
}));

const renderWithI18n = (ui: React.ReactElement) => {
  uiStore.setLanguage('en');
  return render(
    <L10nContext.Provider value={l10n.en as any}>{ui}</L10nContext.Provider>,
  );
};

describe('HeaderRight', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chatSessionStore.sessions = [];
    chatSessionStore.activeSessionId = null;
  });

  it('renders without UsageStats when displayMemUsage is false', () => {
    uiStore.displayMemUsage = false;
    const {queryByTestId} = renderWithI18n(<HeaderRight />);
    expect(queryByTestId('usage-stats')).toBeNull();
    expect(queryByTestId('reset-button')).toBeTruthy();
    expect(queryByTestId('menu-button')).toBeTruthy();
  });

  it('renders UsageStats when displayMemUsage is true', () => {
    uiStore.displayMemUsage = true;
    const {queryByTestId} = renderWithI18n(<HeaderRight />);
    expect(queryByTestId('usage-stats')).toBeTruthy();
    expect(queryByTestId('reset-button')).toBeTruthy();
    expect(queryByTestId('menu-button')).toBeTruthy();
  });

  it('resets the current session when the new-chat button is pressed', () => {
    const {getByTestId} = renderWithI18n(<HeaderRight />);
    fireEvent.press(getByTestId('reset-button'));
    expect(chatSessionStore.resetActiveSession).toHaveBeenCalled();
  });

  it('opens the menu when the three-dot button is pressed', () => {
    const {getByTestId} = renderWithI18n(<HeaderRight />);
    fireEvent.press(getByTestId('menu-button'));
    expect(getByTestId('menu-view')).toBeTruthy();
  });

  describe('with an active session', () => {
    beforeEach(() => {
      chatSessionStore.sessions = [
        {
          id: 'test-session',
          title: 'Test Session',
          date: new Date().toISOString(),
          messages: [
            {
              id: 'message-1',
              type: 'text',
              author: 'user',
              text: 'The launch checklist contains three important tasks.',
            } as any,
          ],
          completionSettings: defaultCompletionSettings,
          settingsSource: 'pal',
        },
      ];
      chatSessionStore.activeSessionId = 'test-session';
      jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('replaces generation settings with Find in chat', async () => {
      const {getByTestId, findByText, queryByText} = renderWithI18n(
        <HeaderRight />,
      );
      fireEvent.press(getByTestId('menu-button'));
      expect(await findByText('Find in chat')).toBeTruthy();
      expect(queryByText(l10n.en.components.headerRight.generationSettings)).toBeNull();
    });

    it('searches messages in the active conversation', async () => {
      const {getByTestId, findByText} = renderWithI18n(<HeaderRight />);
      fireEvent.press(getByTestId('menu-button'));
      fireEvent.press(await findByText('Find in chat'));
      const input = getByTestId('chat-search-input');
      fireEvent.changeText(input, 'launch');
      expect(
        await findByText('The launch checklist contains three important tasks.'),
      ).toBeTruthy();
      fireEvent.press(getByTestId('chat-search-result-message-1'));
      expect(await findByText('Show less')).toBeTruthy();
    });

    it('handles delete action with confirmation', async () => {
      const {getByTestId, findByText} = renderWithI18n(<HeaderRight />);
      fireEvent.press(getByTestId('menu-button'));
      fireEvent.press(await findByText('Delete'));

      expect(Alert.alert).toHaveBeenCalledWith(
        'Delete Chat',
        'Are you sure you want to delete this chat?',
        expect.arrayContaining([
          expect.objectContaining({text: 'Cancel'}),
          expect.objectContaining({
            text: 'Delete',
            style: 'destructive',
            onPress: expect.any(Function),
          }),
        ]),
      );

      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const deleteCallback = alertCall[2].find(
        (button: any) => button.text === 'Delete',
      ).onPress;
      deleteCallback();

      expect(chatSessionStore.resetActiveSession).not.toHaveBeenCalled();
      expect(chatSessionStore.deleteSession).toHaveBeenCalledWith(
        'test-session',
      );
    });

    it('shows a localized error when duplicating the active chat fails', async () => {
      (chatSessionStore.duplicateSession as jest.Mock).mockRejectedValueOnce(
        new Error('storage unavailable'),
      );
      const {getByTestId, findByText} = renderWithI18n(<HeaderRight />);
      fireEvent.press(getByTestId('menu-button'));
      fireEvent.press(await findByText('Duplicate chat history'));

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          l10n.en.common.error,
          'Could not duplicate this chat. Please try again.',
        );
      });
    });

    it('handles duplicate action', async () => {
      const {getByTestId, findByText} = renderWithI18n(<HeaderRight />);
      fireEvent.press(getByTestId('menu-button'));
      fireEvent.press(await findByText('Duplicate chat history'));
      expect(chatSessionStore.duplicateSession).toHaveBeenCalledWith(
        'test-session',
      );
    });    it('handles duplicate action', async () => {
      const {getByTestId, findByText} = renderWithI18n(<HeaderRight />);
      fireEvent.press(getByTestId('menu-button'));
      fireEvent.press(await findByText('Duplicate chat history'));
      expect(chatSessionStore.duplicateSession).toHaveBeenCalledWith(
        'test-session',
      );
    });
  });
});
