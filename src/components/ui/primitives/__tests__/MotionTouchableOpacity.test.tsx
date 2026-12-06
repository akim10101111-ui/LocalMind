import React from 'react';
import {Text} from 'react-native';
import {fireEvent} from '@testing-library/react-native';

import {render} from '../../../../../jest/test-utils';
import {MotionTouchableOpacity} from '../MotionTouchableOpacity';

describe('MotionTouchableOpacity', () => {
  it('keeps normal touch semantics and forwards the press event', () => {
    const onPress = jest.fn();
    const {getByTestId, getByText} = render(
      <MotionTouchableOpacity
        testID="motion-touch"
        accessibilityRole="button"
        accessibilityLabel="Open section"
        onPress={onPress}>
        <Text>Open</Text>
      </MotionTouchableOpacity>,
    );

    expect(getByText('Open')).toBeTruthy();
    expect(getByTestId('motion-touch').props.accessibilityLabel).toBe(
      'Open section',
    );
    fireEvent.press(getByTestId('motion-touch'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not invoke callbacks when disabled', () => {
    const onPress = jest.fn();
    const {getByTestId} = render(
      <MotionTouchableOpacity testID="motion-touch" disabled onPress={onPress}>
        <Text>Disabled</Text>
      </MotionTouchableOpacity>,
    );

    fireEvent.press(getByTestId('motion-touch'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('accepts existing style transforms without replacing layout styles', () => {
    const {getByTestId} = render(
      <MotionTouchableOpacity
        testID="motion-touch"
        style={{width: 64, height: 48, transform: [{rotate: '4deg'}]}}>
        <Text>Styled</Text>
      </MotionTouchableOpacity>,
    );

    const style = getByTestId('motion-touch').props.style;
    expect(style.width).toBe(64);
    expect(style.height).toBe(48);
    expect(style.transform[0]).toEqual({rotate: '4deg'});
    expect(style.transform[1]).toHaveProperty('scale');
  });
});
