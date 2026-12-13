/**
 * Persists assistant profiles referenced by chat sessions.
 *
 * The current SoRa product surface exposes one cloud assistant and no custom
 * assistant/model editor. This store remains responsible for the built-in
 * assistant profile and for reading/migrating legacy profiles so old chat
 * sessions keep their metadata intact.
 *
 * @see src/types/pal.ts for persisted profile types
 * @see src/utils/pal-migration.ts for compatibility migrations
 */

import {makeAutoObservable, runInAction} from 'mobx';
import AsyncStorage from '@react-native-async-storage/async-storage';


import {palRepository} from '../repositories/PalRepository';

import {registerDefaultTalents} from '../services/talents';
import {LOOKIE_DEFAULT_MODEL} from './builtinPalModels';

import type {Pal, PalUpdate} from '../types/pal';

import {deletePalThumbnail} from '../utils/imageUtils';

// Track each built-in separately so future defaults can still be introduced.
// TODO: when adding another built-in pal, extract a shared seed-once helper
// (check key, find existing, create, set key) instead of a third copy.
const LOOKIE_SEEDED_KEY = 'PalStore.builtin.Lookie.seeded';
const PIP_SEEDED_KEY = 'PalStore.builtin.Pip.seeded';

const BUILTIN_CHAT_TALENTS = [
  'calculate',
  'datetime',
  'web_search',
  'read_url',
  'remember_user_fact',
  'forget_user_fact',
  'list_user_memory',
  'render_html',
  'create_website',
];

const CODE_SYSTEM_PROMPT = `You are Ondrix Code, the website and application builder inside Ondrix.
Reply in the user's language. You are a senior product designer and frontend engineer.
When a user asks to build a website, landing page, dashboard or web app:
1. Briefly explain the plan and list the files you are about to create before calling the tool.
2. Use create_website to create a complete multi-file project. Normally include index.html, styles.css and app.js when interaction is needed. Write real, complete code rather than placeholders.
3. Make the interface responsive, polished, accessible and usable on mobile screens.
4. Keep the website self-contained. Do not rely on external scripts, CDNs, remote fonts or remote images.
5. After the tool succeeds, tell the user what was created and direct them to the Preview website button shown in the project card.
Do not claim a site was built until create_website succeeds. If the user's request is not a website, help with code normally.`;

const CODE_TALENTS = [
  ...BUILTIN_CHAT_TALENTS,
];

const ONDRIX_SYSTEM_PROMPT =
  'You are Ondrix, a helpful, capable AI assistant. Reply in the user’s language. Be clear, accurate, thoughtful, and honest about uncertainty. Do not invent facts, sources, or actions.';

class PalStore {
  // Core pals storage
  pals: Pal[] = [];


  // Migration state
  isMigrating: boolean = false;
  migrationComplete: boolean = false;
  migrationVersion: string = '1.0';

  readonly ready: Promise<void>;

  constructor() {
    makeAutoObservable(this, {ready: false});
    this.ready = this.initialize();
    console.log('Pal store initialized');
    console.log('Local assistants:', this.pals.length);
  }

  async initialize() {
    try {
      runInAction(() => {
        this.isMigrating = true;
      });

      // Migrate from JSON/AsyncStorage to database
      await palRepository.checkAndMigrateFromJSON();

      // Load pals from database
      await this.loadPalsFromDatabase();

      // Initialize Lookie pal after database is loaded
      await this.initializeLookiePal();

      // Initialize Pip pal (idempotent — see initializePipPal).
      await this.initializePipPal();
      await this.initializeCodePal();

      // Register talent engines (idempotent)
      registerDefaultTalents();

      console.log('Pal store initialization completed');

      runInAction(() => {
        this.isMigrating = false;
        this.migrationComplete = true;
      });
    } catch (error) {
      console.error('Failed to initialize pal store:', error);
      runInAction(() => {
        this.isMigrating = false;
        this.migrationComplete = false;
      });
    }
  }

  /**
   * Load pals from database into MobX store
   */
  private async loadPalsFromDatabase() {
    try {
      const pals = await palRepository.getAllPals();
      runInAction(() => {
        this.pals = pals;
      });
    } catch (error) {
      console.error('Error loading pals from database:', error);
    }
  }

  // Core unified pal management methods

  /**
   * Adds a pal to both repository and store (handles persistence + state)
   * This is the ONLY method that should handle repository + store updates
   */
  private addPal = async (
    palData: Omit<Pal, 'id' | 'created_at' | 'updated_at'>,
  ): Promise<Pal> => {
    const savedPal = await palRepository.createPal(palData);

    runInAction(() => {
      this.pals.push(savedPal);
    });

    return savedPal;
  };

  /**
   * Creates a new pal
   */
  createPal = async (
    palData: Omit<Pal, 'id' | 'created_at' | 'updated_at'>,
  ): Promise<Pal> => {
    return this.addPal(palData);
  };

  /**
   * Updates an existing pal
   */
  updatePal = async (id: string, updates: PalUpdate): Promise<void> => {
    try {
      const updatedPal = await palRepository.updatePal(id, updates);
      if (updatedPal) {
        runInAction(() => {
          const palIndex = this.pals.findIndex(p => p.id === id);
          if (palIndex !== -1) {
            this.pals[palIndex] = updatedPal;
          }
        });
      } else {
        throw new Error('Failed to update pal - no updated pal returned');
      }
    } catch (error) {
      console.error('Error updating pal:', error);
      throw error; // Re-throw so calling code can handle it
    }
  };

  /**
   * Deletes a pal
   */
  deletePal = async (id: string): Promise<void> => {
    try {
      // Find the pal to get its thumbnail path before deletion
      const palIndex = this.pals.findIndex(p => p.id === id);
      const pal = palIndex !== -1 ? this.pals[palIndex] : null;

      const success = await palRepository.deletePal(id);
      if (success) {
        // Clean up local thumbnail image if it exists
        if (pal?.thumbnail_url) {
          try {
            await deletePalThumbnail(pal.thumbnail_url);
          } catch (imageError) {
            console.warn('Failed to delete thumbnail image:', imageError);
            // Don't fail the entire deletion if image cleanup fails
          }
        }

        runInAction(() => {
          if (palIndex !== -1) {
            this.pals.splice(palIndex, 1);
          }
        });
      }
    } catch (error) {
      console.error('Error deleting pal:', error);
    }
  };

  /**
   * Gets all pals
   */
  getPals = (): Pal[] => {
    return this.pals;
  };

  /**
   * Gets a pal by ID
   */
  getPalById = (id: string): Pal | undefined => {
    return this.pals.find(p => p.id === id);
  };

  getLocalPals = () => {
    return this.pals.filter(pal => pal.source === 'local' || !pal.source);
  };

  // Capability-based filtering methods
  getVideoPals = () => {
    return this.pals.filter(pal => pal.capabilities?.video === true);
  };

  getAllPals = () => {
    return this.pals;
  };

  /**
   * Seed the default "Lookie" VideoPal once. After the first launch that
   * records the seed, deletions and renames are preserved; on that launch a
   * missing Lookie is created (installs that predate the key included).
   */
  private async initializeLookiePal(): Promise<void> {
    try {
      if ((await AsyncStorage.getItem(LOOKIE_SEEDED_KEY)) === 'true') {
        return;
      }

      // Check if Lookie already exists
      const lookiePal = this.pals.find(
        p => p.capabilities?.video === true && p.name === 'Lookie',
      );

      if (!lookiePal) {
        console.log('Creating default Lookie pal...');

        // Offline constant — no network resolve at pal init.
        const defaultModel = LOOKIE_DEFAULT_MODEL;

        // Create the Lookie pal with all the original properties
        const palData: Omit<Pal, 'id' | 'created_at' | 'updated_at'> = {
          type: 'local',
          name: 'Lookie',
          description:
            'Real-time video analysis assistant that provides concise descriptions of your camera feed.',
          systemPrompt:
            'You are Lookie, an AI assistant giving real-time, concise descriptions of a video feed. Use few words. If unsure, say so clearly.',
          isSystemPromptChanged: false,
          useAIPrompt: false,
          defaultModel: defaultModel, // Set the default model so users know what to download
          parameters: {
            captureInterval: '3000', // 3 seconds (original value) - stored as string for text input
          },
          parameterSchema: [
            {
              key: 'captureInterval',
              type: 'text',
              label: 'Capture Interval (ms)',
              required: false,
            },
          ],
          capabilities: {video: true},
          color: ['#9E204F', '#F6E1EA'], // Original Lookie colors
          source: 'local',
        };

        await this.addPal(palData);
      } else {
        console.log('Lookie pal already exists, skipping creation');
      }
      await AsyncStorage.setItem(LOOKIE_SEEDED_KEY, 'true');
    } catch (error) {
      console.error('Error initializing Lookie pal:', error);
    }
  }

  /**
   * Seed the default "SoRa" recommended assistant once. After the first launch that
   * records the seed, deletions and renames are preserved; on that launch a
   * missing Pip is created (installs that predate the key included).
   *
   * Idempotent: a re-entry never overwrites an existing SoRa record, so a
   * `defaultModel` bound from a prior session (e.g. by the onboarding
   * recommended-pal picker) survives subsequent app starts.
   */
  private async initializePipPal(): Promise<void> {
    try {
      const existing = this.pals.find(
        p => (p.name === 'SoRa' || p.name === 'Pip' || p.name === 'Ondrix') && p.source === 'local',
      );
      if (existing) {
        const currentTalents = existing.pact?.talents ?? [];
        const currentNames = new Set(currentTalents.map(talent => talent.name));
        const mergedTalents = [
          ...currentTalents,
          ...BUILTIN_CHAT_TALENTS
            .filter(name => !currentNames.has(name))
            .map(name => ({name, necessity: 'optional' as const})),
        ];
        const updates: PalUpdate = {
          pact: {talents: mergedTalents},
        };
        if (existing.name !== 'Ondrix') {
          updates.name = 'Ondrix';
        }
        if (!existing.isSystemPromptChanged) {
          updates.systemPrompt = ONDRIX_SYSTEM_PROMPT;
          updates.description = 'Твой основной ИИ-помощник Ondrix.';
        }
        if (
          mergedTalents.length !== currentTalents.length ||
          existing.name !== 'Ondrix' ||
          (!existing.isSystemPromptChanged &&
            (existing.systemPrompt !== ONDRIX_SYSTEM_PROMPT ||
              existing.description !== 'Твой основной ИИ-помощник Ondrix.'))
        ) {
          await this.updatePal(existing.id, updates);
        }
        await AsyncStorage.setItem(PIP_SEEDED_KEY, 'true');
        return;
      }

      // Respect an intentional deletion after the one-time seed, but always
      // migrate an existing assistant's PACT before marking it seeded.
      if ((await AsyncStorage.getItem(PIP_SEEDED_KEY)) === 'true') {
        return;
      }

      const palData: Omit<Pal, 'id' | 'created_at' | 'updated_at'> = {
        type: 'local',
        name: 'Ondrix',
        description: 'Твой основной ИИ-помощник Ondrix.',
        systemPrompt: ONDRIX_SYSTEM_PROMPT,
        isSystemPromptChanged: false,
        useAIPrompt: false,
        defaultModel: undefined,
        parameters: {},
        parameterSchema: [],
        capabilities: {web: true, code: true, tools: true},
        pact: {
          talents: BUILTIN_CHAT_TALENTS.map(name => ({
            name,
            necessity: 'optional' as const,
          })),
        },
        greeting: {
          text: 'Привет! Я Ondrix. Чем займёмся сегодня?',
          suggestedPrompts: [
            'Создай современный сайт для моего проекта',
            'Найди актуальную информацию в интернете',
            'Помоги разобраться с кодом',
          ],
        },
        color: ['#FFFFFF', '#090909'],
        source: 'local',
      };

      await this.addPal(palData);
      await AsyncStorage.setItem(PIP_SEEDED_KEY, 'true');
    } catch (error) {
      console.error('Error initializing Ondrix assistant:', error);
    }
  }

  /**
   * Seed a dedicated coding workspace assistant. It is a normal persisted Pal
   * so its conversations, tools and drafts use the existing chat pipeline.
   */
  private async initializeCodePal(): Promise<void> {
    try {
      const existing = this.pals.find(
        pal => pal.name === 'Ondrix Code' && pal.source === 'local',
      );
      if (existing) {
        const currentTalents = existing.pact?.talents ?? [];
        const names = new Set(currentTalents.map(talent => talent.name));
        const merged = [
          ...currentTalents,
          ...CODE_TALENTS
            .filter(name => !names.has(name))
            .map(name => ({name, necessity: 'optional' as const})),
        ];
        if (merged.length !== currentTalents.length) {
          await this.updatePal(existing.id, {pact: {talents: merged}});
        }
        return;
      }

      await this.addPal({
        type: 'local',
        name: 'Ondrix Code',
        description: 'Создание сайтов и веб-приложений из нескольких файлов с предпросмотром.',
        systemPrompt: CODE_SYSTEM_PROMPT,
        isSystemPromptChanged: false,
        useAIPrompt: false,
        parameters: {},
        parameterSchema: [],
        capabilities: {web: true, code: true, tools: true},
        pact: {
          talents: CODE_TALENTS.map(name => ({
            name,
            necessity: 'optional' as const,
          })),
        },
        greeting: {
          text: 'Что будем создавать? Опиши сайт или веб-приложение — я подготовлю файлы проекта и открою предпросмотр прямо здесь.',
          suggestedPrompts: [
            'Создай минималистичный сайт-портфолио',
            'Сделай адаптивный интернет-магазин',
            'Создай красивый дашборд с графиками',
          ],
        },
        color: ['#FFFFFF', '#090909'],
        source: 'local',
      });
    } catch (error) {
      console.error('Failed to initialize Ondrix Code:', error);
    }
  }
}

export const palStore = new PalStore();

// Export types for external use
export type {Pal} from '../types/pal';
export type {LegacyPalData} from '../utils/pal-migration';
