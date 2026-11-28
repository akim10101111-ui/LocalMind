import type {TalentEngine, TalentResult, ToolDefinition} from './types';
import type {UserMemoryStore} from '../../store/UserMemoryStore';

export type UserMemoryToolName =
  | 'remember_user_fact'
  | 'forget_user_fact'
  | 'list_user_memory';

/** A small, opt-in tool surface over the device-local persistent memory store. */
export class UserMemoryEngine implements TalentEngine {
  readonly recommendedContextTokens = 500;

  constructor(
    readonly name: UserMemoryToolName,
    private memory: UserMemoryStore,
  ) {}

  async execute(args: Record<string, any>): Promise<TalentResult> {
    if (!this.memory.enabled) {
      const summary =
        'Persistent memory is turned off. Ask the user to enable it in SoRa settings before saving or reading personal memory.';
      return {type: 'error', summary, errorMessage: summary};
    }

    if (this.name === 'remember_user_fact') {
      try {
        const fact = this.memory.remember(args.fact);
        return {
          type: 'text',
          summary: `Saved to this device's SoRa memory: ${fact.text}`,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {type: 'error', summary: message, errorMessage: message};
      }
    }

    if (this.name === 'forget_user_fact') {
      try {
        const removed = this.memory.forget(args.fact);
        return {
          type: 'text',
          summary: removed > 0
            ? `Forgot ${removed} matching saved memory item(s).`
            : 'No matching saved memory item was found.',
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {type: 'error', summary: message, errorMessage: message};
      }
    }

    return {
      type: 'text',
      summary: this.memory.facts.length
        ? `Saved user memory:\n${this.memory.facts.map((fact, index) => `${index + 1}. ${fact.text}`).join('\n')}`
        : 'No long-term memory has been saved yet.',
    };
  }

  toToolDefinition(): ToolDefinition {
    if (this.name === 'remember_user_fact') {
      return {
        type: 'function',
        function: {
          name: this.name,
          description:
            'Save one short, useful fact or preference to the user memory stored on this device. Use when the user explicitly asks you to remember something or clearly confirms. A clear self-introduction of the user's preferred first name (for example, “My name is Alex”) counts as consent to remember that first name only. Do not save guesses, secrets, passwords, contact details, exact addresses, financial credentials, health data, religion, political beliefs, sexuality, or other sensitive personal information. Save only one fact at a time.',
          parameters: {
            type: 'object',
            properties: {
              fact: {
                type: 'string',
                description: 'One short, non-sensitive fact the user explicitly asked SoRa to remember.',
              },
            },
            required: ['fact'],
          },
        },
      };
    }

    if (this.name === 'forget_user_fact') {
      return {
        type: 'function',
        function: {
          name: this.name,
          description:
            'Remove a previously saved memory item when the user asks you to forget it. Pass a short phrase that uniquely identifies the item. Never use this to remove unrelated items.',
          parameters: {
            type: 'object',
            properties: {
              fact: {
                type: 'string',
                description: 'The exact or distinctive phrase from the saved item to forget.',
              },
            },
            required: ['fact'],
          },
        },
      };
    }

    return {
      type: 'function',
      function: {
        name: this.name,
        description:
          'Read the user memories that are saved on this device. Use this only when the user asks what you remember or when checking an item before updating it.',
        parameters: {type: 'object', properties: {}},
      },
    };
  }
}
