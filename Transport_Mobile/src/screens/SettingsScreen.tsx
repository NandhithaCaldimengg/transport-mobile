import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Settings as SettingsIcon, Mail, Briefcase, Eye, Car, Trash2 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { useTheme } from '../theme/ThemeContext';

import { API } from '../config/api';

export const SettingsScreen = () => {
  const [userName, setUserName] = useState('User');
  const [userRole, setUserRole] = useState('passenger');
  const [preferences, setPreferences] = useState<any>(null);
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  useEffect(() => {
    const fetchData = async () => {
      let role = 'passenger';
      const storedUser = await AsyncStorage.getItem('user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed.name) setUserName(parsed.name);
          if (parsed.role) {
            role = parsed.role;
            setUserRole(parsed.role);
          }
        } catch (e) {
          // ignore
        }
      }

      const roleToType = (r: string) => {
        if (!r) return 'employee';
        const rl = r.toLowerCase().trim();
        if (rl === 'vendor') return 'vendor';
        if (rl === 'driver') return 'driver';
        if (rl === 'transport_executive' || rl === 'transport executive') return 'transport_executive';
        return 'employee';
      };

      const userType = roleToType(role);

      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const url = `${API}/preferences/${userType}?t=${Date.now()}`;
        const headers: any = {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        };
        if (tenant) {
          headers['x-tenant-id'] = tenant;
        }
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          if (data && data.preferences) {
            setPreferences(data.preferences);
            return;
          }
        }
      } catch (e) {
        // ignore api fail
      }

      try {
        const storedPrefs = await AsyncStorage.getItem(`mobile_app_prefs_${userType}`);
        if (storedPrefs) {
          setPreferences(JSON.parse(storedPrefs));
        }
      } catch (e) {
        // ignore
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll every 10 seconds

    return () => {
      clearInterval(interval);
    };
  }, []);

  const isVisible = (moduleId: string) => {
    const isSuper = ['superadmin', 'organization superadmin', 'organisation superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport coordinator', 'transport_coordinator'].includes(userRole.toLowerCase());
    if (isSuper) return true;

    const roleToType = (r: string) => {
      if (!r) return 'employee';
      const rl = r.toLowerCase().trim();
      if (rl === 'vendor') return 'vendor';
      if (rl === 'driver') return 'driver';
      if (rl === 'transport_executive' || rl === 'transport executive') return 'transport_executive';
      return 'employee';
    };
    const userType = roleToType(userRole);

    let defaultVis = true;
    if (moduleId === 'pref_appearance') {
      defaultVis = true;
    }

    if (!preferences) return defaultVis;
    
    if (Array.isArray(preferences)) {
      if (preferences.length === 0) return defaultVis;
      const pref = preferences.find((p: any) => p.id === moduleId);
      return pref ? pref.visible : defaultVis;
    }
    
    if (Object.keys(preferences).length === 0) return defaultVis;
    const pref = preferences[moduleId];
    return pref !== undefined ? pref.visible : defaultVis;
  };

  const renderOption = (label: string, Icon: any, onPress?: () => void, color: string = colors.icon) => (
    <TouchableOpacity style={styles.optionContainer} activeOpacity={0.7} onPress={onPress}>
      <View style={[styles.iconCircle, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Icon size={moderateScale(28)} color={color} />
      </View>
      <Text style={[styles.optionLabel, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.gridContainer}>
          {isVisible('pref_supportEmail') && renderOption('Raise Ticket Mail', Mail, () => navigation.navigate('SupportEmailSettings'))}
          {isVisible('pref_transportAssociate') && renderOption('Transport Associate', Briefcase, () => navigation.navigate('TransportAssociateSettings'))}
          {isVisible('pref_clearData') && renderOption('Clear All Data', Trash2, () => navigation.navigate('ClearData'))}
        </View>
        <AppFooter />
      </ScrollView>

      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: scale(20),
    paddingBottom: verticalScale(40),
  },
  headerRow: {
    marginBottom: verticalScale(20),
  },
  title: {
    fontSize: moderateScale(22),
    fontWeight: '800',
    color: '#111827',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: scale(20),
    paddingHorizontal: scale(10),
  },
  optionContainer: {
    width: '45%',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  iconCircle: {
    width: moderateScale(100),
    height: moderateScale(100),
    borderRadius: moderateScale(50),
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  optionLabel: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    textAlign: 'center',
  }
});
