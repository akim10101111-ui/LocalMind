import React from 'react';
import {fireEvent, render, waitFor} from '../../../../jest/test-utils';
import {PluginsScreen} from '../PluginsScreen';
import {searchProviderStore, uiStore} from '../../../store';
import {pluginStore} from '../../../store/PluginStore';

describe('PluginsScreen', () => {
  beforeEach(async () => {
    await pluginStore.ready;
    pluginStore.setManyEnabled(
      ['calculate', 'datetime', 'read_url', 'remember_user_fact', 'forget_user_fact', 'list_user_memory', 'render_html', 'create_website'],
      true,
    );
    pluginStore.setEnabled('web_search', false);
    searchProviderStore.setActiveProvider('you');
    searchProviderStore.setConsent(false);
  });

  it('lists real built-in tools and search providers', async () => {
    const {getByText, getByTestId} = render(<PluginsScreen />, {
      withSafeArea: true,
      withBottomSheetProvider: true,
    });
    await waitFor(() => getByText('Встроенные инструменты'));
    expect(getByText('Калькулятор')).toBeTruthy();
    expect(getByText('Чтение сайтов')).toBeTruthy();
    expect(getByText('Создание сайтов')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Информация' : 'Research')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Инструменты' : 'Utilities')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Персонализация' : 'Personalization')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Разработка' : 'Development')).toBeTruthy();
    expect(getByText('You.com')).toBeTruthy();
    expect(getByText('Brave')).toBeTruthy();
    expect(getByTestId('plugin-connect-calculator')).toBeTruthy();
  });

  it('connects and disconnects a built-in capability', async () => {
    pluginStore.setEnabled('calculate', false);
    const {getByTestId} = render(<PluginsScreen />, {
      withSafeArea: true,
      withBottomSheetProvider: true,
    });
    await waitFor(() => getByTestId('plugin-connect-calculator'));
    fireEvent.press(getByTestId('plugin-connect-calculator'));
    expect(pluginStore.isEnabled('calculate')).toBe(true);
    fireEvent.press(getByTestId('plugin-connect-calculator'));
    expect(pluginStore.isEnabled('calculate')).toBe(false);
  });

  it('connects the keyless You.com search provider with explicit consent', async () => {
    const {getByTestId} = render(<PluginsScreen />, {
      withSafeArea: true,
      withBottomSheetProvider: true,
    });
    await waitFor(() => getByTestId('plugin-provider-connect-you'));
    fireEvent.press(getByTestId('plugin-provider-connect-you'));
    expect(searchProviderStore.canSearch).toBe(true);
    expect(pluginStore.isEnabled('web_search')).toBe(true);
  });
});
