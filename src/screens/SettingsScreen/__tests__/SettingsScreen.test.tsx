import React from 'react';
import {fireEvent, render as baseRender} from '../../../../jest/test-utils';
import {SettingsScreen} from '../SettingsScreen';
import {searchProviderStore, uiStore, userMemoryStore} from '../../../store';

const render = (ui: React.ReactElement) =>
  baseRender(ui, {withSafeArea: true, withNavigation: true});

describe('SoRa SettingsScreen', () => {\n  beforeEach(() => {\n    searchProviderStore.setActiveProvider('you');\n    searchProviderStore.setConsent(false);\n    userMemoryStore.clear();\n    userMemoryStore.setEnabled(true);\n  });
  it('shows cloud-only SoRa controls and app preferences', () => {
    const {getByText, getByTestId, queryByText} = render(<SettingsScreen />);

    expect(getByText(uiStore.language === 'ru' ? 'Настройки SoRa' : 'SoRa settings')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Подключение SoRa' : 'SoRa connection')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Внешний вид' : 'Appearance')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Голос и диктовка' : 'Voice and dictation')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'История и память' : 'History and memory')).toBeTruthy();
    expect(getByTestId('sora-check-connection')).toBeTruthy();\n    expect(getByTestId('sora-memory-enabled')).toBeTruthy();\n    expect(getByTestId('sora-memory-clear')).toBeTruthy();\n    expect(getByTestId('sora-web-search-enabled')).toBeTruthy();\n    expect(getByText(uiStore.language === 'ru' ? 'Долговременная память' : 'Long-term memory')).toBeTruthy();\n    expect(getByText(uiStore.language === 'ru' ? 'Поиск в интернете' : 'Internet search')).toBeTruthy();
    expect(queryByText('Model Initialization Settings')).toBeNull();
    expect(queryByText('GPU layers')).toBeNull();
    expect(queryByText(/Z\.A\.I|GLM-4|Space-Z|space-z\.ai/i)).toBeNull();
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

    fireEvent(getByTestId('sora-web-search-enabled'), 'valueChange', false);
    expect(searchProviderStore.canSearch).toBe(false);
  });

  it('binds the dark theme switch to the persisted UI preference', () => {
    const original = uiStore.colorScheme;
    const {getByTestId} = render(<SettingsScreen />);
    fireEvent(getByTestId('sora-dark-mode'), 'valueChange', original !== 'dark');
    expect(uiStore.colorScheme).toBe(original === 'dark' ? 'light' : 'dark');
    uiStore.setColorScheme(original);
  });
});
