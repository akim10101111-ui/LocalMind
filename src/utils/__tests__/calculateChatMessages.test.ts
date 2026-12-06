import {calculateChatMessages} from '..';

describe('calculateChatMessages', () => {
  const author = {id: 'current-user'};
  const currentUser = {id: 'current-user'} as any;

  it('preserves chronological rows and newest-first image gallery order', () => {
    const messages = [
      {id: 'old-text', type: 'text', author, text: 'old'} as any,
      {id: 'old-image', type: 'image', author, uri: 'file://old.jpg'} as any,
      {id: 'new-text', type: 'text', author, text: 'new'} as any,
      {id: 'new-image', type: 'image', author, uri: 'file://new.jpg'} as any,
    ];

    const {chatMessages, gallery} = calculateChatMessages(
      messages,
      currentUser,
      {showUserNames: false, showDateHeaders: false},
    );

    expect(chatMessages.map(message => message.id)).toEqual([
      'old-text',
      'old-image',
      'new-text',
      'new-image',
    ]);
    expect(gallery).toEqual([
      {id: 'new-image', uri: 'file://new.jpg'},
      {id: 'old-image', uri: 'file://old.jpg'},
    ]);
  });

  it('handles large histories without changing message order', () => {
    const messages = Array.from({length: 2500}, (_, index) => ({
      id: `message-${index}`,
      type: 'text',
      author,
      text: `message ${index}`,
    })) as any[];

    const {chatMessages} = calculateChatMessages(
      messages,
      currentUser,
      {showUserNames: false, showDateHeaders: false},
    );

    expect(chatMessages).toHaveLength(messages.length);
    expect(chatMessages[0].id).toBe('message-0');
    expect(chatMessages[chatMessages.length - 1].id).toBe('message-2499');
  });
});
