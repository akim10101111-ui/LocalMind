import {chatSessionRepository} from '../../repositories/ChatSessionRepository';
import {
  buildConversationRecallContext,
  extractConversationRecallTerms,
  isConversationRecallRequest,
} from '../conversationRecall';

jest.mock('../../repositories/ChatSessionRepository', () => ({
  chatSessionRepository: {
    searchMessagesAcrossSessions: jest.fn(),
    getSessionMetadataWithSettings: jest.fn(),
    getAllSessions: jest.fn(),
    getSessionById: jest.fn(),
  },
}));

const repository = chatSessionRepository as jest.Mocked<
  typeof chatSessionRepository
>;

const record = (
  id: string,
  sessionId: string,
  message: any,
  createdAt = 100,
) =>
  ({
    id,
    sessionId,
    createdAt,
    toMessageObject: () => message,
  }) as any;

describe('conversationRecall', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('only activates for an explicit previous-chat recall request', () => {
    expect(isConversationRecallRequest('Привет, как дела?')).toBe(false);
    expect(isConversationRecallRequest('Помнишь, что мы обсуждали про LocalMind?')).toBe(true);
    expect(isConversationRecallRequest('What did we discuss in the previous chat?')).toBe(true);
    expect(isConversationRecallRequest('Do you remember our last chat about SoRa?')).toBe(true);
    expect(isConversationRecallRequest('What did we cover in our previous conversation?')).toBe(true);
    expect(extractConversationRecallTerms('What did we discuss in the previous chat?')).toEqual([]);
    expect(isConversationRecallRequest('Продолжим проект SoRa?')).toBe(true);
    expect(isConversationRecallRequest('Продолжим работу над SoRa?')).toBe(true);
    expect(isConversationRecallRequest('Давай вернёмся к прошлой переписке')).toBe(true);
  });

  it('extracts distinctive terms instead of generic recall words', () => {
    expect(
      extractConversationRecallTerms(
        'Помнишь, что мы обсуждали про LocalMind и Android?',
      ),
    ).toEqual(['localmind', 'android']);
  });

  it('prioritizes concrete project names over generic continuation words', () => {
    expect(extractConversationRecallTerms('Продолжим проект SoRa?')).toEqual(['sora']);
  });

  it('does not search the archive for ordinary chat messages', async () => {
    const context = await buildConversationRecallContext(
      'Помоги исправить кнопку копирования',
      'current-session',
      'assistant',
    );

    expect(context).toBe('');
    expect(repository.searchMessagesAcrossSessions).not.toHaveBeenCalled();
  });

  it('retrieves matching excerpts from older chats and excludes the active chat', async () => {
    (repository.searchMessagesAcrossSessions as jest.Mock).mockResolvedValue([
      record('current-message', 'current-session', {
        id: 'current-message',
        type: 'text',
        text: 'LocalMind is being changed right now',
        author: {id: 'user'},
        createdAt: 200,
      }),
      record('old-user-message', 'old-session', {
        id: 'old-user-message',
        type: 'text',
        text: 'We chose LocalMind as the Android app project and planned the cloud chat.',
        author: {id: 'user'},
        createdAt: 100,
      }),
      record('old-assistant-message', 'old-session', {
        id: 'old-assistant-message',
        type: 'assistant_turn',
        steps: [{content: 'The next step was to keep one cloud model and remove unused local model screens.'}],
        author: {id: 'assistant'},
        createdAt: 110,
      }),
    ]);
    (repository.getSessionMetadataWithSettings as jest.Mock).mockResolvedValue({
      session: {title: 'LocalMind refactor'},
    });

    const context = await buildConversationRecallContext(
      'Помнишь, что мы обсуждали про LocalMind в прошлом чате?',
      'current-session',
      'assistant',
    );

    expect(repository.searchMessagesAcrossSessions).toHaveBeenCalledTimes(1);
    expect(repository.searchMessagesAcrossSessions).toHaveBeenCalledWith(
      'localmind',
      12,
    );
    expect(context).toContain('LocalMind refactor');
    expect(context).toContain('We chose LocalMind as the Android app project');
    expect(context).toContain('The next step was to keep one cloud model');
    expect(context).toContain('PREVIOUS-CHAT RECALL');
    expect(context).not.toContain('being changed right now');
  });

  it.each([
    ['email', 'Contact me at private.person@example.com about LocalMind'],
    ['phone', 'My phone number is +49 170 12345678 and this is about LocalMind'],
    ['street address', 'LocalMind meeting is at 221B Baker Street tomorrow'],
    ['Russian street address', 'Проект LocalMind: улица Ленина, дом 10'],
    ['labelled address', 'LocalMind details, address: 14 Main Street, Berlin'],
    ['bearer token', 'LocalMind server Authorization: Bearer abcdefghijklmnopqrstuvwxyz1234567890'],
    ['GitHub token', 'LocalMind integration uses ghp_abcdefghijklmnopqrstuvwxyz1234567890'],
    ['JWT', 'LocalMind session eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.abcdefghi123456'],
    ['private key', 'LocalMind credential -----BEGIN PRIVATE KEY----- secret material'],
  ])('does not include %s-bearing history excerpts in previous-chat context', async (_label, text) => {
    (repository.searchMessagesAcrossSessions as jest.Mock).mockResolvedValue([
      record('private-message', 'old-session', {
        id: 'private-message',
        type: 'text',
        text,
        author: {id: 'user'},
        createdAt: 100,
      }),
    ]);

    const context = await buildConversationRecallContext(
      'Помнишь, что мы обсуждали про LocalMind?',
      'current-session',
      'assistant',
    );

    expect(context).toBe('');
    expect(repository.getSessionMetadataWithSettings).not.toHaveBeenCalled();
  });

  it('recalls the most recent other chat when no topic is named', async () => {
    (repository.getAllSessions as jest.Mock).mockResolvedValue([
      {id: 'current-session', createdAt: 100, updatedAt: 900},
      {id: 'old-session', createdAt: 200, updatedAt: 300},
      {id: 'older-session', createdAt: 50, updatedAt: 100},
    ]);
    (repository.getSessionById as jest.Mock).mockResolvedValue({
      session: {id: 'old-session', title: 'Most recent previous chat'},
      messages: [
        record(
          'recent-user',
          'old-session',
          {
            id: 'recent-user',
            type: 'text',
            text: 'We agreed to keep SoRa as one cloud assistant.',
            author: {id: 'user'},
            createdAt: 200,
          },
          200,
        ),
        record(
          'recent-assistant',
          'old-session',
          {
            id: 'recent-assistant',
            type: 'assistant_turn',
            steps: [{content: 'The next task was to fix cross-chat memory and the composer.'}],
            author: {id: 'assistant'},
            createdAt: 210,
          },
          210,
        ),
      ],
    });
    (repository.getSessionMetadataWithSettings as jest.Mock).mockResolvedValue({
      session: {title: 'Most recent previous chat'},
    });

    expect(extractConversationRecallTerms('Помнишь прошлый чат?')).toEqual([]);

    const context = await buildConversationRecallContext(
      'Помнишь прошлый чат?',
      'current-session',
      'assistant',
    );

    expect(repository.getAllSessions).toHaveBeenCalledTimes(1);
    expect(repository.getSessionById).toHaveBeenCalledWith('old-session');
    expect(repository.searchMessagesAcrossSessions).not.toHaveBeenCalled();
    expect(context).toContain('Most recent previous chat');
    expect(context).toContain('We agreed to keep SoRa as one cloud assistant.');
    expect(context).toContain('fix cross-chat memory and the composer');
    expect(context).not.toContain('current-session');
  });

  it('filters a credential-bearing message from the broad previous-chat fallback', async () => {
    (repository.getAllSessions as jest.Mock).mockResolvedValue([
      {id: 'current-session', createdAt: 100, updatedAt: 300},
      {id: 'old-session', createdAt: 50, updatedAt: 200},
    ]);
    (repository.getSessionById as jest.Mock).mockResolvedValue({
      session: {id: 'old-session', title: 'Recent chat'},
      messages: [
        record('private-token', 'old-session', {
          id: 'private-token',
          type: 'text',
          text: 'We configured SoRa with Authorization: Bearer abcdefghijklmnopqrstuvwxyz1234567890',
          author: {id: 'user'},
          createdAt: 200,
        }),
      ],
    });

    const context = await buildConversationRecallContext(
      'Помнишь прошлый чат?',
      'current-session',
      'assistant',
    );

    expect(context).toBe('');
    expect(repository.getSessionMetadataWithSettings).not.toHaveBeenCalled();
  });

  it('does not add obvious credential-bearing history excerpts to context', async () => {
    (repository.searchMessagesAcrossSessions as jest.Mock).mockResolvedValue([
      record('secret-message', 'old-session', {
        id: 'secret-message',
        type: 'text',
        text: 'My password is hunter2 and this is the LocalMind login',
        author: {id: 'user'},
        createdAt: 100,
      }),
    ]);

    const context = await buildConversationRecallContext(
      'Помнишь, что мы обсуждали про LocalMind?',
      'current-session',
      'assistant',
    );

    expect(context).toBe('');
    expect(repository.getSessionMetadataWithSettings).not.toHaveBeenCalled();
  });
});
