import React from 'react';
import {Text} from 'react-native';

import {render} from '../../../../../jest/test-utils';
import {MotionModal} from '../MotionModal';

describe('MotionModal', () => {
  it('renders visible content in the native modal layer', () => {
    const {getByTestId, getByText} = render(
      <MotionModal visible testID="motion-modal">
        <Text>Panel content</Text>
      </MotionModal>,
    );

    expect(getByTestId('motion-modal')).toBeTruthy();
    expect(getByText('Panel content')).toBeTruthy();
  });

  it('does not mount an initially hidden modal', () => {
    const {queryByTestId, queryByText} = render(
      <MotionModal visible={false} testID="motion-modal">
        <Text>Hidden panel</Text>
      </MotionModal>,
    );

    expect(queryByTestId('motion-modal')).toBeNull();
    expect(queryByText('Hidden panel')).toBeNull();
  });
});
