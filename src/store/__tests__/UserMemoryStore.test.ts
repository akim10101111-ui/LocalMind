import {UserMemoryStore, isSafeUserMemoryFact} from '../UserMemoryStore';
import {makePersistable} from 'mobx-persist-store';

const persistMock = makePersistable as jest.Mock;

const createStore = async () => {
  const store = new UserMemoryStore();
  await store.ready;
  return store;
};

describe('UserMemoryStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('starts enabled but stores no facts until the user explicitly asks', async () => {
    const store = await createStore();
    expect(store.enabled).toBe(true);
    expect(store.facts).toEqual([]);
    expect(store.promptFragment).toBe('');
    expect(persistMock).toHaveBeenCalledWith(
      store,
      expect.objectContaining({
        name: 'SoRaUserMemoryStore.v1',
        properties: ['enabled', 'facts'],
      }),
    );
  });

  it('persists a short non-sensitive fact and makes it available across sessions', async () => {
    const store = await createStore();
    const fact = store.remember('Prefers answers in Russian and simple language');

    expect(fact.text).toBe('Prefers answers in Russian and simple language');
    expect(store.facts).toHaveLength(1);
    expect(store.promptFragment).toContain('Prefers answers in Russian and simple language');
    expect(store.promptFragment).toContain('<sora_user_memory>');
  });

  it('updates a duplicate fact instead of storing a second copy', async () => {
    const store = await createStore();
    const first = store.remember('Prefers concise replies');
    const second = store.remember('prefers concise replies');

    expect(store.facts).toHaveLength(1);
    expect(second.id).toBe(first.id);
    expect(second.updatedAt).toBeGreaterThanOrEqual(first.updatedAt);
  });

  it('does not expose memory context while memory is disabled', async () => {
    const store = await createStore();
    store.remember('Prefers Russian-language replies');
    store.setEnabled(false);

    expect(store.promptFragment).toBe('');
    expect(() => store.remember('Prefers Russian-language replies')).toThrow(
      /turned off/i,
    );
  });

  it('rejects credentials, contact information and sensitive facts', async () => {
    const store = await createStore();
    const unsafe = [
      'My password is hunter2',
      'Email me at person@example.com',
      'My phone is +49 170 12345678',
      'My home address is 12 Example Street',
      'My medical diagnosis is asthma',
      'My political beliefs are ...',
    ];

    for (const fact of unsafe) {
      expect(isSafeUserMemoryFact(fact)).toBe(false);
      expect(() => store.remember(fact)).toThrow(/sensitive information/i);
    }
    expect(store.facts).toHaveLength(0);
  });

  it('rejects facts longer than the storage limit without silently truncating them', async () => {
    const store = await createStore();
    const oversized = 'a'.repeat(241);

    expect(() => store.remember(oversized)).toThrow(/sensitive information/i);
    expect(store.facts).toHaveLength(0);
  });

  it('forgets only facts matching the requested phrase', async () => {
    const store = await createStore();
    store.remember('Prefers Russian-language answers');
    store.remember('Uses an Android phone');

    expect(store.forget('Russian-language')).toBe(1);
    expect(store.facts.map(fact => fact.text)).toEqual(['Uses an Android phone']);
    expect(store.forget('unknown item')).toBe(0);
  });

  it('does not delete multiple facts for an ambiguous forget phrase', async () => {
    const store = await createStore();
    store.remember('Prefers Russian-language replies');
    store.remember('Prefers Russian-language examples');

    expect(() => store.forget('Russian-language')).toThrow(/Several saved facts match/);
    expect(store.facts).toHaveLength(2);
    expect(store.forget('Prefers Russian-language replies')).toBe(1);
    expect(store.facts).toHaveLength(1);
  });

  it('clears saved facts without changing chat history or the memory preference', async () => {
    const store = await createStore();
    store.remember('Prefers concise answers');
    store.clear();

    expect(store.enabled).toBe(true);
    expect(store.facts).toEqual([]);
    expect(store.promptFragment).toBe('');
  });

  it('keeps only the newest facts within the configured fact and total limits', async () => {
    const store = await createStore();
    for (let index = 0; index < 45; index += 1) {
      store.remember(`Preference number ${index}`);
    }

    expect(store.facts).toHaveLength(40);
    expect(store.facts[0].text).toBe('Preference number 5');
    expect(store.facts[39].text).toBe('Preference number 44');
  });
});
