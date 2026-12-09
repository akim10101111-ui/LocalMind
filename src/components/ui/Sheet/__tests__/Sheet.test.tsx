import React from 'react';
import {Text} from 'react-native';
import {BottomSheetModal} from '@gorhom/bottom-sheet';

import {render} from '../../../../../jest/test-utils';
import {Sheet} from '../Sheet';

describe('Sheet', () => {
  it('uses a UI-runtime-safe timing worklet', () => {
    const {UNSAFE_getByType} = render(
      <Sheet isVisible><Text>body</Text></Sheet>,
      {withBottomSheetProvider: true, withSafeArea: true},
    );
    expect(
      typeof UNSAFE_getByType(BottomSheetModal).props.animationConfigs,
    ).toBe('function');
  });

  it('renders a single ui-header in the tree', () => {
    const {getAllByTestId} = render(
      <Sheet isVisible title="Pick a model" subtitle="Loaded models only">
        <Text>body</Text>
        <Sheet.Actions
          primary={{label: 'Apply', onPress: () => {}}}
          secondary={{label: 'Cancel', onPress: () => {}}}
        />
      </Sheet>,
      {withBottomSheetProvider: true, withSafeArea: true},
    );
    const headers = getAllByTestId('ui-header');
    expect(headers).toHaveLength(1);
  });
});
