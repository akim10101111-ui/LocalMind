import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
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

  it('preserves flex sizing on the animated touch target', () => {
    const {getByTestId} = render(
      <View style={{flexDirection: 'row', width: 320}}>
        <MotionTouchableOpacity testID="motion-touch" style={{flex: 1}}>
          <Text>Full-width row</Text>
        </MotionTouchableOpacity>
      </View>,
    );

    expect(
      StyleSheet.flatten(getByTestId('motion-touch').props.style)?.flex,
    ).toBe(1);
  });

  it('preserves caller transforms and adds the press scale transform', () => {
    const {getByTestId} = render(
      <MotionTouchableOpacity
        testID="motion-touch"
        style={{width: 64, height: 48, transform: [{rotate: '4deg'}]}}>
        <Text>Styled</Text>
      </MotionTouchableOpacity>,
    );

    const touchableStyle = StyleSheet.flatten(
      getByTestId('motion-touch').props.style,
    );
    expect(touchableStyle.width).toBe(64);
    expect(touchableStyle.height).toBe(48);
    expect(touchableStyle.transform?.[0]).toEqual({rotate: '4deg'});
    expect(touchableStyle.transform?.[1]).toHaveProperty('scale');
  });
});
