import React from 'react';
import {render} from '../../../../jest/test-utils';
import {ChatHeaderTitle} from '../ChatHeaderTitle';
import {chatSessionStore, modelStore} from '../../../store';
import {runInAction} from 'mobx';
import {basicModel} from '../../../../jest/fixtures/models';

describe('ChatHeaderTitle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      chatSessionStore.resetActiveSession();
      chatSessionStore.sessions = [];
      modelStore.models = [basicModel];
      modelStore.setActiveModel(basicModel.id);
    });
  });

  it('renders only the chat title when no session exists', () => {
    const {getByText, queryByText} = render(<ChatHeaderTitle />);
    expect(getByText('Chat')).toBeTruthy();
    expect(queryByText('basic model')).toBeNull();
  });

  it('renders the active session title', () => {
    const mockSession = {
      id: '123',
      title: 'Test Session',
      date: new Date().toISOString(),
      messages: [],
    };
    runInAction(() => {
      Object.assign(chatSessionStore, {
        activeSessionId: mockSession.id,
        sessions: [mockSession],
      });
    });

    const {getByText, queryByText} = render(<ChatHeaderTitle />);
    expect(getByText('Test Session')).toBeTruthy();
    expect(queryByText('basic model')).toBeNull();
  });

  it('does not expose the selected model name as a chat-header subtitle', () => {
    const {queryByText} = render(<ChatHeaderTitle />);
    expect(queryByText('basic model')).toBeNull();
  });
});
