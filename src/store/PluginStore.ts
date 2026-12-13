import {makeAutoObservable, runInAction} from 'mobx';
import {makePersistable} from 'mobx-persist-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * App capabilities that the user explicitly connects in the Plugins screen.
 * Provider credentials remain in SearchProviderStore/Keychain; this store only
 * controls which already-installed tools may be advertised to the model.
 */
export const DEFAULT_ENABLED_TALENTS = [
  'calculate',
  'datetime',
  'read_url',
  'remember_user_fact',
  'forget_user_fact',
  'list_user_memory',
  'render_html',
  'create_website',
];

const KNOWN_TALENTS = new Set([
  ...DEFAULT_ENABLED_TALENTS,
  'web_search',
]);

class PluginStore {
  enabledTalentNames: string[] = [...DEFAULT_ENABLED_TALENTS];
  readonly ready: Promise<void>;

  constructor() {
    makeAutoObservable(this, {ready: false});
    this.ready = makePersistable(this, {
      name: 'OndrixPluginStore',
      properties: ['enabledTalentNames'],
      storage: AsyncStorage,
    }).then(() => this.normalize());
  }

  private normalize(): void {
    const current = Array.isArray(this.enabledTalentNames)
      ? this.enabledTalentNames.filter(
          (name): name is string =>
            typeof name === 'string' && KNOWN_TALENTS.has(name),
        )
      : [...DEFAULT_ENABLED_TALENTS];
    runInAction(() => {
      this.enabledTalentNames = Array.from(new Set(current));
    });
  }

  isEnabled(name: string): boolean {
    return this.enabledTalentNames.includes(name);
  }

  setEnabled(name: string, enabled: boolean): void {
    if (!KNOWN_TALENTS.has(name)) {
      return;
    }
    const next = new Set(this.enabledTalentNames);
    if (enabled) {
      next.add(name);
    } else {
      next.delete(name);
    }
    runInAction(() => {
      this.enabledTalentNames = Array.from(next);
    });
  }

  setManyEnabled(names: string[], enabled: boolean): void {
    const next = new Set(this.enabledTalentNames);
    names.filter(name => KNOWN_TALENTS.has(name)).forEach(name => {
      if (enabled) {
        next.add(name);
      } else {
        next.delete(name);
      }
    });
    runInAction(() => {
      this.enabledTalentNames = Array.from(next);
    });
  }

  get enabledCount(): number {
    return this.enabledTalentNames.length;
  }
}

export const pluginStore = new PluginStore();
export {PluginStore};
