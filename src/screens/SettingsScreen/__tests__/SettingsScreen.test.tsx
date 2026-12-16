import React from 'react';
import {act, fireEvent, render as baseRender} from '../../../../jest/test-utils';
import {SettingsScreen} from '../SettingsScreen';
import {asrStore, searchProviderStore, ttsStore, uiStore, userMemoryStore} from '../../../store';
import {pluginStore} from '../../../store/PluginStore';

const render = (ui: React.ReactElement) =>
  baseRender(ui, {withSafeArea: true, withNavigation: true, withBottomSheetProvider: true});

describe('Ondrix SettingsScreen', () => {
  beforeEach(async () => {
    await pluginStore.ready;
    searchProviderStore.setActiveProvider('you');
    searchProviderStore.setConsent(false);
    pluginStore.setEnabled('web_search', false);
    userMemoryStore.clear();
    userMemoryStore.setEnabled(true);
  });

  it('shows clean app preferences without exposing server controls', () => {
    const {getByText, getByTestId, queryByText, queryByTestId} = render(
      <SettingsScreen />,
    );

    expect(getByText(uiStore.language === 'ru' ? 'Настройки' : 'Settings')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Основные' : 'General')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Голос и диктовка' : 'Voice')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'История и память' : 'History and memory')).toBeTruthy();
    expect(queryByText(uiStore.language === 'ru' ? 'Тема Ondrix' : 'Ondrix theme')).toBeNull();
    expect(queryByTestId('sora-dark-mode')).toBeNull();
    expect(getByTestId('sora-tts-enabled')).toBeTruthy();
    expect(getByTestId('sora-asr-enabled')).toBeTruthy();
    expect(getByTestId('sora-memory-enabled')).toBeTruthy();
    expect(getByTestId('ondrix-memory-clear')).toBeTruthy();
    expect(getByTestId('sora-web-search-enabled')).toBeTruthy();
    expect(queryByTestId('sora-benchmark-open')).toBeNull();
    expect(queryByText(/Производительность|Performance/i)).toBeNull();
    expect(getByText(uiStore.language === 'ru' ? 'Поиск в интернете' : 'Internet search')).toBeTruthy();
    expect(queryByText(/Подключение|Проверить соединение|Connection status|Check connection/i)).toBeNull();
    expect(queryByTestId('sora-check-connection')).toBeNull();
    expect(getByTestId('settings-privacy-open')).toBeTruthy();
    expect(getByTestId('settings-rules-open')).toBeTruthy();
    expect(queryByText(/https?:\/\/|API URL|Server URL|GLM-4|Space-Z|Z\.A\.I/i)).toBeNull();
  });

  it('opens readable privacy and rules sheets', () => {
    const {getByTestId, getByText} = render(<SettingsScreen />);

    fireEvent.press(getByTestId('settings-privacy-open'));
    expect(getByTestId('settings-privacy-content')).toBeTruthy();
    expect(
      getByText(
        uiStore.language === 'ru'
          ? /История диалогов и сохранённая память хранятся локально/
          : /Chat history and saved memory are stored locally/,
      ),
    ).toBeTruthy();

    fireEvent.press(getByTestId('settings-rules-open'));
    expect(getByTestId('settings-rules-content')).toBeTruthy();
    expect(
      getByText(
        uiStore.language === 'ru'
          ? /соблюдайте применимое законодательство/
          : /comply with applicable law/,
      ),
    ).toBeTruthy();
  });

  it('persists voice output and dictation preferences', () => {
    const {getByTestId} = render(<SettingsScreen />);

    expect(getByTestId('sora-tts-enabled')).toBeTruthy();
    expect(getByTestId('sora-asr-enabled')).toBeTruthy();

    const initialTTS = ttsStore.userTTSOverride ?? ttsStore.deviceMeetsMemory;
    act(() => ttsStore.setUserTTSOverride(!initialTTS));
    expect(ttsStore.userTTSOverride).toBe(!initialTTS);
    act(() => ttsStore.setUserTTSOverride(initialTTS));
    expect(ttsStore.userTTSOverride).toBe(initialTTS);

    const initialASR = asrStore.userASROverride ?? asrStore.deviceSupported;
    act(() => asrStore.setUserASROverride(!initialASR));
    expect(asrStore.userASROverride).toBe(!initialASR);
    act(() => asrStore.setUserASROverride(initialASR));
    expect(asrStore.userASROverride).toBe(initialASR);
  });

  it('can disable and re-enable local memory without deleting saved facts', () => {
    userMemoryStore.remember('Prefers Russian-language replies');
    const {getByTestId} = render(<SettingsScreen />);

    fireEvent(getByTestId('sora-memory-enabled'), 'valueChange', false);
    expect(userMemoryStore.enabled).toBe(false);
    expect(userMemoryStore.facts).toHaveLength(1);
    expect(userMemoryStore.promptFragment).toBe('');

    fireEvent(getByTestId('sora-memory-enabled'), 'valueChange', true);
    expect(userMemoryStore.enabled).toBe(true);
    expect(userMemoryStore.promptFragment).toContain('Prefers Russian-language replies');
  });

  it('enables keyless live web search and allows the user to switch it off', () => {
    const {getByTestId} = render(<SettingsScreen />);

    fireEvent(getByTestId('sora-web-search-enabled'), 'valueChange', true);
    expect(searchProviderStore.activeProviderId).toBe('you');
    expect(searchProviderStore.canSearch).toBe(true);
    expect(pluginStore.isEnabled('web_search')).toBe(true);

    fireEvent(getByTestId('sora-web-search-enabled'), 'valueChange', false);
    expect(searchProviderStore.canSearch).toBe(false);
    expect(pluginStore.isEnabled('web_search')).toBe(false);
  });

  it('shows the biometric app lock preference', () => {
    const {getByTestId} = render(<SettingsScreen />);
    expect(getByTestId('sora-app-lock-enabled')).toBeTruthy();
  });
});
