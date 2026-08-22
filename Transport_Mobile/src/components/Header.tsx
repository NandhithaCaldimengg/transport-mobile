import React, { useState, useEffect } from 'react';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, DeviceEventEmitter, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Menu, Bell, User, HelpCircle, ChevronDown, Settings, LogOut } from 'lucide-react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeContext';
import { API, API_BASE_URL } from '../config/api';
import { AnnouncementBanner } from './AnnouncementBanner';

export const Header: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { colors } = useTheme();

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('tenant');
    await AsyncStorage.removeItem('userRole');
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const [notifications, setNotifications] = useState<any[]>([]);
  const [preferences, setPreferences] = useState<any>(null);
  const [userRole, setUserRole] = useState('employee');
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [userPhoto, setUserPhoto] = useState<string>('');

  useEffect(() => {
    let intervalId: any;

    const fetchData = async () => {
      try {
        const stored = await AsyncStorage.getItem('user');
        if (!stored) return;
        const u = JSON.parse(stored);

        let role = 'passenger';
        if (u.role) {
          role = u.role.toLowerCase().trim().replace(' ', '_');
        }

        let uid = u.name || u.email || 'Employee';
        if (role === 'vendor' || role === 'driver') {
          uid = u.id || u._id;
        }

        setUserRole(role);
        if (u.photo) {
          setUserPhoto(u.photo);
        }

        // Fetch profile details including photo
        try {
          const profileRes = await fetch(`${API}/profile/${encodeURIComponent(u.email || u.name)}`);
          if (profileRes.ok) {
            const data = await profileRes.json();
            if (data.photo) {
              const photoUrl = (data.photo.startsWith('http') || data.photo.startsWith('data:')) ? data.photo : `${API_BASE_URL}${data.photo}`;
              setUserPhoto(photoUrl);
              if (u.photo !== photoUrl) {
                const updatedUser = { ...u, photo: photoUrl };
                await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
              }
            }
          }
        } catch (e) { }

        // Fetch Notifications
        try {
          let notifRole = 'passenger';
          if (role === 'vendor' || role === 'driver') {
            notifRole = role;
          }
          const resNotif = await fetch(`${API}/notifications?userId=${uid}&role=${notifRole}`);
          if (resNotif.ok) {
            const data = await resNotif.json();
            setNotifications(Array.isArray(data) ? data : []);
          }
        } catch (e) { }

        // Fetch Preferences
        const roleToType = (r: string) => {
          if (!r) return 'employee';
          const rl = r.toLowerCase().trim();
          if (rl === 'vendor') return 'vendor';
          if (rl === 'driver') return 'driver';
          if (rl === 'transport_executive' || rl === 'transport executive') return 'transport_executive';
          return 'employee';
        };
        const userType = roleToType(u.role);

        try {
          const tenant = await AsyncStorage.getItem('tenant');
          const url = `${API}/preferences/${userType}?t=${Date.now()}`;
          const headers: any = {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          };
          if (tenant) headers['x-tenant-id'] = tenant;

          const resPref = await fetch(url, { headers });
          if (resPref.ok) {
            const dataPref = await resPref.json();
            if (dataPref && dataPref.preferences) {
              setPreferences(dataPref.preferences);
            }
          }
        } catch (e) { }

        // Fetch Configurations (Announcements)
        try {
          const resConf = await fetch(`${API}/configurations`);
          if (resConf.ok) {
            const dataConf = await resConf.json();
            if (dataConf && dataConf.announcements) {
              const activeAnns = dataConf.announcements.filter((a: any) => {
                if (!a.active) return false;
                if (a.expiresAt && new Date(a.expiresAt) < new Date()) return false;
                if (a.targetRole && a.targetRole !== 'All') {
                  const roles = a.targetRole.toLowerCase().split(',').map((r: string) => r.trim());
                  const normalizedRole = role.toLowerCase().replace('_', '');
                  let isMatch = roles.includes(normalizedRole);
                  
                  if (!isMatch) {
                    if (normalizedRole === 'passenger' && roles.includes('employee')) {
                      isMatch = true;
                    }
                  }
                  
                  if (!isMatch) {
                    const isAdmin = ['superadmin', 'admin', 'transportexecutive', 'transportcoordinator'].includes(normalizedRole);
                    if (isAdmin) {
                      isMatch = true;
                    }
                  }
                  
                  if (!isMatch) return false;
                }
                return true;
              });
              setAnnouncements(activeAnns);
            }
          }
        } catch (e) { }

        try {
          const storedPrefs = await AsyncStorage.getItem(`mobile_app_prefs_${userType}`);
          if (storedPrefs) setPreferences(JSON.parse(storedPrefs));
        } catch (e) { }

      } catch (e) { }
    };

    fetchData();
    intervalId = setInterval(fetchData, 10000); // Polling every 10 seconds
    const listener = DeviceEventEmitter.addListener('preferencesUpdated', fetchData);

    return () => {
      clearInterval(intervalId);
      listener.remove();
    };
  }, []);

  const isVisible = (moduleId: string) => {
    const rl = (userRole || '').toLowerCase().trim();
    const isSuper = ['superadmin', 'organization superadmin', 'organisation superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport coordinator', 'transport_coordinator'].includes(rl);
    if (isSuper) return true;

    const vendorDefaults: Record<string, boolean> = { 'settings': true, 'supportTickets': false };
    const driverDefaults: Record<string, boolean> = { 'settings': true, 'supportTickets': true };
    const employeeDefaults: Record<string, boolean> = { 'settings': true, 'supportTickets': true };

    let defaultVis = true;
    const roleType = (r: string) => {
      if (!r) return 'employee';
      const rlt = r.toLowerCase().trim();
      if (rlt === 'vendor') return 'vendor';
      if (rlt === 'driver') return 'driver';
      return 'employee';
    };
    const ut = roleType(userRole);
    if (ut === 'vendor') defaultVis = vendorDefaults[moduleId] ?? true;
    else if (ut === 'driver') defaultVis = driverDefaults[moduleId] ?? false;
    else if (ut === 'employee') defaultVis = employeeDefaults[moduleId] ?? false;

    if (!preferences) return defaultVis;
    if (Array.isArray(preferences)) {
      if (preferences.length === 0) return defaultVis;
      const pref = preferences.find((p: any) => p.id === moduleId);
      return pref ? pref.visible !== false : defaultVis;
    }
    if (Object.keys(preferences).length === 0) return defaultVis;
    const pref = preferences[moduleId];
    return pref ? pref.visible !== false : defaultVis;
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      {announcements.length > 0 && <AnnouncementBanner announcements={announcements} />}
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <View style={styles.leftSection}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          >
            <Menu size={moderateScale(24)} color={colors.text} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={[styles.brandText, { color: colors.text }]}>
            one<Text style={styles.brandHighlight}>mile</Text>
          </Text>
        </View>

        <View style={styles.rightSection}>
          <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('Notifications')}>
            <View>
              <Bell size={moderateScale(20)} color={colors.icon} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.profileButton} onPress={() => setIsDropdownOpen(!isDropdownOpen)}>
            {userPhoto ? (
              <Image source={{ uri: userPhoto }} style={styles.profileImage} />
            ) : (
              <View style={[styles.profileCircle, { backgroundColor: colors.background }]}>
                <User size={moderateScale(16)} color={colors.icon} />
              </View>
            )}
            <ChevronDown size={moderateScale(14)} color={colors.textMuted} style={{ marginLeft: scale(4) }} />
          </TouchableOpacity>

          {/* Profile Dropdown Modal */}
          <Modal visible={isDropdownOpen} transparent={true} animationType="fade">
            <Pressable style={styles.modalOverlay} onPress={() => setIsDropdownOpen(false)}>
              <View style={[styles.dropdownMenu, { top: insets.top + 60, backgroundColor: colors.card, borderColor: colors.border }]}>
                {isVisible('settings') && (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setIsDropdownOpen(false);
                      navigation.navigate('Settings');
                    }}
                  >
                    <Settings size={moderateScale(18)} color={colors.text} />
                    <Text style={[styles.dropdownText, { color: colors.text }]}>Settings</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.dropdownItem} onPress={handleLogout}>
                  <LogOut size={moderateScale(18)} color={colors.danger} />
                  <Text style={[styles.dropdownText, { color: colors.danger }]}>Logout</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Modal>

          {isVisible('supportTickets') && (
            <TouchableOpacity
              style={[styles.helpButton, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => navigation.navigate('SupportTickets')}
            >
              <HelpCircle size={moderateScale(18)} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    borderBottomWidth: 1,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(16),
    height: verticalScale(60),
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(16),
  },
  iconButton: {
    padding: scale(4),
  },
  brandText: {
    fontSize: moderateScale(20),
    fontWeight: '900',
  },
  brandHighlight: {
    color: '#fbbf24',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileCircle: {
    width: scale(32),
    height: verticalScale(32),
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImage: {
    width: scale(32),
    height: verticalScale(32),
    borderRadius: scale(16),
    backgroundColor: '#f3f4f6',
  },
  helpButton: {
    width: scale(36),
    height: verticalScale(36),
    borderRadius: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
  },
  dropdownMenu: {
    position: 'absolute',
    right: scale(16),
    width: scale(160),
    borderRadius: scale(12),
    paddingVertical: verticalScale(8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(4) },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(12),
    gap: scale(12),
  },
  dropdownText: {
    fontSize: moderateScale(15),
    fontWeight: '500',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ef4444',
    borderRadius: scale(10),
    minWidth: 16,
    height: verticalScale(16),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(4),
  },
  badgeText: {
    color: '#ffffff',
    fontSize: moderateScale(10),
    fontWeight: 'bold',
  }
});
