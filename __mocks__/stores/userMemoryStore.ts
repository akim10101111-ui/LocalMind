import {makeAutoObservable} from 'mobx';

export class MockUserMemoryStore {
  enabled = true;
  facts: Array<{id: string; text: string; createdAt: number; updatedAt: number}> = [];
  hydrated = true;
  // Match the production store contract: prompt preparation awaits hydration.
  readonly ready: Promise<void> = Promise.resolve();

  constructor() {
    makeAutoObservable(this, {ready: false});
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  remember(rawText: unknown) {
    if (!this.enabled) {
      throw new Error('Persistent memory is turned off.');
    }
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    if (!text || text.length > 240) {
      throw new Error('This item cannot be saved because it is empty, too long, or sensitive.');
    }
    const existing = this.facts.find(
      fact => fact.text.toLowerCase() === text.toLowerCase(),
    );
    const now = Date.now();
    const fact = {
      id: existing?.id ?? `memory-${now}-${this.facts.length}`,
      text,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.facts = this.facts.filter(item => item.id !== fact.id);
    this.facts.push(fact);
    return fact;
  }

  forget(query: unknown) {
    const phrase = typeof query === 'string' ? query.trim().toLowerCase() : '';
    if (!phrase) {
      throw new Error('A memory phrase is required.');
    }
    const matches = this.facts.filter(
      fact => fact.text.toLowerCase() === phrase,
    );
    if (matches.length > 0) {
      const match = matches[0];
      this.facts = this.facts.filter(fact => fact.id !== match.id);
      return 1;
    }
    return 0;
  }

  clear() {
    this.facts = [];
  }

  get promptFragment() {
    if (!this.enabled || this.facts.length === 0) {
      return '';
    }
    return [
      'Persistent user memory (saved locally on this device; shared across chats):',
      `<sora_user_memory>${JSON.stringify(this.facts.map(fact => fact.text))}</sora_user_memory>`,
    ].join('\\n');
  }
}

export const mockUserMemoryStore = new MockUserMemoryStore();
