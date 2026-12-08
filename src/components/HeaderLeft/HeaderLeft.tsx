import React from 'react';
import {MotionTouchableOpacity as TouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {useNavigation} from '@react-navigation/native';

import {styles} from './styles';
import {MenuIcon} from '../../assets/icons';
import {useTheme} from '../../hooks';

export const HeaderLeft: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <TouchableOpacity
      style={[
        styles.menuIcon,
        {
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      activeOpacity={0.72}
      testID="menu-button"
      accessibilityRole="button"
      accessibilityLabel="Open drawer"
      onPress={() => navigation.openDrawer()}>
      <MenuIcon stroke={theme.colors.onSurfaceVariant} />
    </TouchableOpacity>
  );
};
