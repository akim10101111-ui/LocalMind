import {UserMemoryStore} from '../../../store/UserMemoryStore';
import {UserMemoryEngine} from '../UserMemoryEngine';

describe('UserMemoryEngine', () => {
  let memory: UserMemoryStore;

  beforeEach(async () => {
    memory = new UserMemoryStore();
    await memory.ready;
  });

  it('saves a memory item only when the memory setting is enabled', async () => {
    const engine = new UserMemoryEngine('remember_user_fact', memory);
    const result = await engine.execute({fact: 'Prefers Russian-language replies'});

    expect(result.type).toBe('text');
    expect(memory.facts).toHaveLength(1);
    expect(memory.facts[0].text).toBe('Prefers Russian-language replies');
  });

  it('does not save anything while the user has disabled memory', async () => {
    memory.setEnabled(false);
    const engine = new UserMemoryEngine('remember_user_fact', memory);
    const result = await engine.execute({fact: 'Prefers Russian-language replies'});

    expect(result.type).toBe('error');
    expect(memory.facts).toHaveLength(0);
  });

  it('exposes a narrow save tool schema with an explicit-consent policy', () => {
    const schema = new UserMemoryEngine('remember_user_fact', memory).toToolDefinition();
    expect(schema.function.name).toBe('remember_user_fact');
    expect(schema.function.description).toMatch(/explicitly asks/i);
    expect(schema.function.parameters.required).toEqual(['fact']);
  });

  it('lists saved facts for a cross-session recall request', async () => {
    memory.remember('Prefers concise technical explanations');
    const engine = new UserMemoryEngine('list_user_memory', memory);
    const result = await engine.execute({});

    expect(result.summary).toContain('Prefers concise technical explanations');
  });

  it('forgets a matching fact only when asked', async () => {
    memory.remember('Prefers concise technical explanations');
    const engine = new UserMemoryEngine('forget_user_fact', memory);
    const result = await engine.execute({fact: 'concise technical'});

    expect(result.summary).toMatch(/Forgot 1/);
    expect(memory.facts).toHaveLength(0);
  });

  it('rejects a request to save sensitive information', async () => {
    const engine = new UserMemoryEngine('remember_user_fact', memory);
    const result = await engine.execute({fact: 'My password is hunter2'});

    expect(result.type).toBe('error');
    expect(memory.facts).toHaveLength(0);
  });
});
