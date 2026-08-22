import React from 'react';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LayoutDashboard, LogOut } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';

export const Footer: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('tenant');
    await AsyncStorage.removeItem('userRole');
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return null;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: verticalScale(12),
    borderTopWidth: 1,
    paddingBottom: verticalScale(24), // extra padding for bottom safe area on devices without home button
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(4),
  },
  tabTextActive: {
    fontSize: moderateScale(12),
    fontWeight: '700',
  },
  tabText: {
    fontSize: moderateScale(12),
    fontWeight: '600',
  }
});
