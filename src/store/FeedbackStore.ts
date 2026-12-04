import {makeAutoObservable} from 'mobx';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

const FEEDBACK_ID_STORAGE_KEY = '@sora/app_feedback_id';
// Migrate the installation ID in-place so existing users keep their report
// throttling identity after the SoRa namespace cleanup.
const LEGACY_FEEDBACK_ID_STORAGE_KEY = '@pocketpal_ai/app_feedback_id';

/**
 * Manages a persistent ID for feedback submissions to:
 * - Prevent abuse while maintaining privacy
 * - Avoid using device-specific identifiers for privacy reasons
 */
class FeedbackStore {
  private _feedbackId: string | null = null;

  constructor() {
    makeAutoObservable(this);
    this.initializeFeedbackId();
  }

  /**
   * Prefer the current SoRa key, migrate the previous installation ID when
   * present, and only create a new ID when neither key can be read.
   */
  private async initializeFeedbackId() {
    try {
      const storedId = await AsyncStorage.getItem(FEEDBACK_ID_STORAGE_KEY);
      if (storedId) {
        this._feedbackId = storedId;
        return;
      }

      const legacyId = await AsyncStorage.getItem(
        LEGACY_FEEDBACK_ID_STORAGE_KEY,
      );
      if (legacyId) {
        this._feedbackId = legacyId;
        try {
          await AsyncStorage.setItem(FEEDBACK_ID_STORAGE_KEY, legacyId);
          await AsyncStorage.removeItem(LEGACY_FEEDBACK_ID_STORAGE_KEY);
        } catch (error) {
          // Keep the migrated ID in memory even if storage migration fails.
          console.warn('Could not migrate feedback installation ID:', error);
        }
        return;
      }

      const newId = uuidv4();
      this._feedbackId = newId;
      await AsyncStorage.setItem(FEEDBACK_ID_STORAGE_KEY, newId);
    } catch (error) {
      console.error('Error initializing feedback ID:', error);
      if (!this._feedbackId) {
        this._feedbackId = uuidv4();
      }
    }
  }

  /**
   * Returns the feedback ID for this app installation.
   * If no ID exists (should never happen after initialization),
   * generates a new one as a fallback.
   */
  get feedbackId(): string {
    if (!this._feedbackId) {
      this._feedbackId = uuidv4();
    }
    return this._feedbackId;
  }
}

export const feedbackStore = new FeedbackStore();
