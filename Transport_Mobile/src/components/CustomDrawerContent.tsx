import React, { useEffect, useState } from 'react';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { View, Text, StyleSheet, TouchableOpacity, DeviceEventEmitter, Linking, Image } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { X, LayoutDashboard, Calendar, Car, User, Briefcase, Users, Settings, HelpCircle, Mail, Phone, MapPin } from 'lucide-react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API, API_BASE_URL } from '../config/api';
import { useTheme } from '../theme/ThemeContext';

export const CustomDrawerContent = (props: any) => {
  const [userData, setUserData] = useState<any>(null);
  const [preferences, setPreferences] = useState<any>([]);
  const [platformSettings, setPlatformSettings] = useState<any>(null);
  const { colors, isDark } = useTheme();

  useEffect(() => {
    const loadData = async () => {
      const stored = await AsyncStorage.getItem('user');
      let role = 'ORGANIZATION OWNER';
      let currentParsed = null;
      if (stored) {
        const parsed = JSON.parse(stored);
        setUserData(parsed);
        role = parsed?.role || role;
        currentParsed = parsed;
      }
      
      const roleToType = (r: string) => {
        if (!r) return 'employee';
        return r.toLowerCase().trim().replace(/\s+/g, '_');
      };

      const userType = roleToType(role);

      
      const tenant = await AsyncStorage.getItem('tenant');
      const token = await AsyncStorage.getItem('token');
      const headers: any = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36'
      };
      if (tenant) headers['x-tenant-id'] = tenant;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      try {
        const res = await fetch(`${API}/configurations`, { headers });
        if (res.ok) {
          const data = await res.json();
          // Extract modulePrefs for this specific userType
          const allPrefs = data.modulePrefs || {};
          const prefsObj = allPrefs[userType] || {};
          
          if (Object.keys(prefsObj).length > 0) {
            setPreferences(prefsObj);
            await AsyncStorage.setItem(`mobile_app_prefs_${userType}`, JSON.stringify(prefsObj));
          }
        }
      } catch (e) {
        console.log('Error loading drawer preferences from API', e);
      }
      
      try {
        const settingsRes = await fetch(`${API}/platform-settings`);
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setPlatformSettings(settingsData);
        }
      } catch (e) {
        console.log('Error loading platform settings', e);
      }
      
      // Fallback to local storage if API fails or is unavailable
      try {
        const storedPrefs = await AsyncStorage.getItem(`mobile_app_prefs_${userType}`);
        if (storedPrefs) {
          setPreferences(JSON.parse(storedPrefs));
        }
      } catch (e) {
        console.log('Error loading drawer preferences locally', e);
      }

      // Fetch user profile photo and details dynamically
      if (currentParsed) {
        try {
          const profileRes = await fetch(`${API}/profile/${encodeURIComponent(currentParsed.email || currentParsed.name)}`);
          if (profileRes.ok) {
            const data = await profileRes.json();
            let updatedUser = { ...currentParsed };
            let hasChanged = false;

            if (data.name && data.name !== currentParsed.name) {
              updatedUser.name = data.name;
              hasChanged = true;
            }
            if (data.email && data.email !== currentParsed.email) {
              updatedUser.email = data.email;
              hasChanged = true;
            }
            if (data.phone && data.phone !== currentParsed.phone) {
              updatedUser.phone = data.phone;
              hasChanged = true;
            }
            if (data.location && data.location !== currentParsed.address) {
              updatedUser.address = data.location;
              hasChanged = true;
            }
            if (data.photo) {
              const photoUrl = (data.photo.startsWith('http') || data.photo.startsWith('data:')) ? data.photo : `${API_BASE_URL}${data.photo}`;
              if (photoUrl !== currentParsed.photo) {
                updatedUser.photo = photoUrl;
                hasChanged = true;
              }
            } else if (currentParsed.photo) {
              // If photo was removed on backend
              delete updatedUser.photo;
              hasChanged = true;
            }

            if (hasChanged) {
              await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
              setUserData(updatedUser);
            }
          }
        } catch (e) {
          console.log('Error fetching user photo and details in drawer', e);
        }
      }
    };
    loadData();
    const interval = setInterval(loadData, 2000); // Poll every 2 seconds

    const listener = DeviceEventEmitter.addListener('preferencesUpdated', () => {
      loadData();
    });

    return () => {
      listener.remove();
      clearInterval(interval);
    };
  }, [userData?.role]);

  const getInitial = (name: string) => name ? name.charAt(0).toUpperCase() : 'U';
  
  // Fake role logic based on user data
  const userRole = userData?.role || 'ORGANIZATION OWNER';
  const userName = userData?.name || userData?.username || 'Keerthi Sree';

  // Helper to check visibility based on preferences
  const isVisible = (item: any) => {
    const rl = (userRole || '').toLowerCase().trim();
    // Admins and owners should see everything by default
    if (['superadmin', 'organization superadmin', 'organisation superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport coordinator', 'transport_coordinator'].includes(rl)) {
      return true;
    }

    const moduleId = item.moduleId;

    const vendorDefaults: Record<string, boolean> = {
      'dashboard': false,
      'bookings': true,
      'fleet': true,
      'profile': false,
      'oneMile': false,
      'vendors': false,
      'settings': true,
      'configurations': false,
      'personnel': false,
      'supportTickets': false,
      'pref_supportEmail': false,
      'pref_transportAssociate': false,
      'pref_appearance': true,
      'pref_clearData': false
    };

    const driverDefaults: Record<string, boolean> = {
      'dashboard': true,
      'bookings': true,
      'fleet': false,
      'profile': true,
      'oneMile': false,
      'vendors': false,
      'settings': true,
      'configurations': false,
      'personnel': false,
      'supportTickets': true,
      'pref_supportEmail': false,
      'pref_transportAssociate': false,
      'pref_appearance': true,
      'pref_clearData': false
    };

    const roleToType = (r: string) => {
      if (!r) return 'employee';
      return r.toLowerCase().trim().replace(/\s+/g, '_');
    };
    
    const userType = roleToType(userRole);
    
    // For employees, default to false for admin modules unless explicitly granted
    let defaultVis = true;
    if (userType === 'vendor') {
      defaultVis = vendorDefaults[moduleId] ?? true;
    } else if (userType === 'driver') {
      defaultVis = driverDefaults[moduleId] ?? false;
    } else if (userType === 'employee') {
      if (item.roles && !item.roles.includes('all')) {
        defaultVis = false;
      }
    }

    if (!preferences) return defaultVis;
    
    // Handle array (local storage fallback)
    if (Array.isArray(preferences)) {
      if (preferences.length === 0) return defaultVis;
      const pref = preferences.find((p: any) => p.id === moduleId);
      if (pref) {
        return typeof pref.visible === 'string' ? pref.visible === 'true' : Boolean(pref.visible);
      }
      return defaultVis;
    }
    
    // Handle object mapping (backend API)
    if (Object.keys(preferences).length === 0) return defaultVis;
    const pref = preferences[moduleId];
    if (pref !== undefined) {
      return typeof pref.visible === 'string' ? pref.visible === 'true' : Boolean(pref.visible);
    }
    return defaultVis;
  };

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, route: 'Dashboard', roles: ['all'], moduleId: 'dashboard' },
    { name: 'Bookings', icon: Calendar, route: 'Bookings', roles: ['all'], moduleId: 'bookings' },
    { name: 'Fleet', icon: Car, route: 'Fleet', roles: ['admin', 'owner'], moduleId: 'fleet' },
    { name: 'Profile', icon: User, route: 'Profile', roles: ['all'], moduleId: 'profile' },
    { name: 'Vendors', icon: Briefcase, route: 'Vendors', roles: ['admin', 'owner'], moduleId: 'vendors' },
    { name: 'Fleet Personnel', icon: Users, route: 'FleetPersonnel', roles: ['admin', 'owner'], moduleId: 'personnel' },
    { name: 'Configurations', icon: Settings, route: 'Configurations', roles: ['admin', 'owner'], moduleId: 'configurations' }
  ];

  const visibleMenuItems = menuItems.filter(item => isVisible(item));

  const currentRoute = props.state.routeNames[props.state.index];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
        
        {/* Header Section */}
        <View style={styles.header}>
          <Text style={[styles.brandText, { color: colors.text }]}>
            one<Text style={styles.brandHighlight}>mile</Text>
          </Text>
          <TouchableOpacity onPress={() => props.navigation.closeDrawer()}>
            <X size={moderateScale(24)} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* User Card */}
        <View style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {userData?.photo ? (
            <Image source={{ uri: userData.photo }} style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitial(userName)}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>{userName}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{userRole.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          {visibleMenuItems.map((item, index) => {
            const isActive = currentRoute === item.route;
            
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  isActive && [styles.menuItemActive, { backgroundColor: isDark ? colors.card : '#fffbeb' }],
                  item.name === 'Dashboard' && { marginBottom: verticalScale(16) } // Spacing after Dashboard
                ]}
                onPress={() => {
                  props.navigation.navigate(item.route);
                  props.navigation.closeDrawer();
                }}
              >
                <item.icon size={moderateScale(20)} color={isActive ? (isDark ? colors.primary : '#111827') : colors.textMuted} strokeWidth={isActive ? 2.5 : 2} />
                <Text style={[styles.menuText, { color: isActive ? (isDark ? colors.primary : '#111827') : colors.textMuted }, isActive && styles.menuTextActive]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </DrawerContentScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: verticalScale(16),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    marginBottom: verticalScale(24),
  },
  brandText: {
    fontSize: moderateScale(20),
    fontWeight: '900',
  },
  brandHighlight: {
    color: '#fbbf24',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: scale(16),
    padding: scale(16),
    marginHorizontal: scale(16),
    marginBottom: verticalScale(32),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(4) },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatar: {
    width: scale(48),
    height: verticalScale(48),
    borderRadius: scale(24),
    backgroundColor: '#fbbf24',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(16),
  },
  avatarText: {
    fontSize: moderateScale(20),
    fontWeight: '900',
    color: '#111827',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: moderateScale(16),
    fontWeight: '800',
    marginBottom: verticalScale(4),
  },
  roleBadge: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: scale(8),
    paddingVertical: verticalScale(4),
    borderRadius: scale(6),
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: moderateScale(10),
    fontWeight: '900',
    color: '#111827',
  },
  menuContainer: {
    paddingRight: scale(16),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(16),
    paddingLeft: scale(24),
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  menuItemActive: {
    borderLeftWidth: 3,
    borderLeftColor: '#fbbf24',
    paddingLeft: scale(21), // Adjust for border
  },
  menuText: {
    fontSize: moderateScale(15),
    fontWeight: '500',
    marginLeft: scale(16),
  },
  menuTextActive: {
    fontWeight: '700',
  }
});
