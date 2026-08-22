import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Modal, DeviceEventEmitter, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { useRoute, useNavigation } from '@react-navigation/native';
import { 
  ChevronLeft, Save, LayoutDashboard, Calendar, Car, User, MapPin, 
  Briefcase, Settings as SettingsIcon, Sliders, HelpCircle, Mail, Eye, Trash2,
  Users, Shield, CheckCircle
} from 'lucide-react-native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { API } from '../config/api';

const MODULE_REGISTRY = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
  { id: 'bookings', name: 'Bookings', icon: Calendar },
  { id: 'fleet', name: 'Fleet', icon: Car },
  { id: 'profile', name: 'Profile', icon: User },
  { id: 'oneMile', name: 'One Mile', icon: MapPin },
  { id: 'vendors', name: 'Vendors', icon: Briefcase },
  { id: 'settings', name: 'Settings', icon: SettingsIcon },
  { id: 'personnel', name: 'Fleet Personnel', icon: User },
  { id: 'configurations', name: 'Configurations', icon: Sliders },
  { id: 'supportTickets', name: 'Raise Ticket & Support', icon: HelpCircle },
  { id: 'preferences', name: 'Settings: Set Preferences', icon: SettingsIcon },
  { id: 'pref_supportEmail', name: 'Settings: Support & Ticket Mail', icon: Mail },
  { id: 'pref_transportAssociate', name: 'Settings: Transport Associate', icon: Briefcase },
  { id: 'pref_appearance', name: 'Settings: App Appearance', icon: Eye },
  { id: 'pref_clearData', name: 'Settings: Clear All Data', icon: Trash2 },
];



export const PreferenceDetailsScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { title = 'Preferences', userType = 'employee' } = route.params || {};

  const [showSuccess, setShowSuccess] = useState(false);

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
    'preferences': false,
    'pref_supportEmail': false,
    'pref_transportAssociate': false,
    'pref_appearance': true,
    'pref_clearData': false
  };

  const employeeDefaults: Record<string, boolean> = {
    'dashboard': true,
    'bookings': true,
    'profile': true,
    'oneMile': true,
    'settings': true,
    'supportTickets': true,
    'pref_appearance': true,
    // Admin modules default to false
    'fleet': false,
    'vendors': false,
    'personnel': false,
    'configurations': false,
    'preferences': false,
    'pref_supportEmail': false,
    'pref_transportAssociate': false,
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
    'preferences': false,
    'pref_supportEmail': false,
    'pref_transportAssociate': false,
    'pref_appearance': true,
    'pref_clearData': false
  };

  const getDefaultVis = (modId: string, uType: string) => {
    if (uType === 'vendor') return vendorDefaults[modId] ?? true;
    if (uType === 'employee') return employeeDefaults[modId] ?? false;
    if (uType === 'driver') return driverDefaults[modId] ?? false;
    return true; 
  };

  const [modules, setModules] = useState(
    MODULE_REGISTRY.map(mod => ({
      ...mod,
      visible: getDefaultVis(mod.id, userType),
      access: 'edit'
    }))
  );

  useEffect(() => {
    const loadMobilePrefs = async () => {
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const token = await AsyncStorage.getItem('token');
        const headers: any = {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36'
        };
        if (tenant) headers['x-tenant-id'] = tenant;
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch(`${API}/configurations`, { headers });
        if (res.ok) {
          const data = await res.json();
          const allPrefs = data.modulePrefs || {};
          const prefsObj = allPrefs[userType];
          if (prefsObj && Object.keys(prefsObj).length > 0) {
            
            // Transform object mapping back to array logic if needed
            const newModules = modules.map(mod => {
              if (prefsObj[mod.id]) {
                return { 
                  ...mod, 
                  visible: prefsObj[mod.id].visible !== undefined ? prefsObj[mod.id].visible : mod.visible,
                  access: prefsObj[mod.id].access || mod.access 
                };
              }
              return mod;
            });
            setModules(newModules);

            // Update local storage so Drawer can read it
            const prefsToSaveArr = newModules.map(({ id, visible, access }) => ({ id, visible, access }));
            await AsyncStorage.setItem(`mobile_app_prefs_${userType}`, JSON.stringify(prefsToSaveArr));
            
            // Notify drawer immediately
            DeviceEventEmitter.emit('preferencesUpdated');

            return;
          }
        }
      } catch (e) {
        console.log('Failed to load from backend, trying local fallback');
      }

      // Fallback to AsyncStorage
      try {
        const stored = await AsyncStorage.getItem(`mobile_app_prefs_${userType}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          setModules(currentMods => 
            currentMods.map(mod => {
              const savedMod = parsed.find((p: any) => p.id === mod.id);
              const defaultVis = getDefaultVis(mod.id, userType);
              return savedMod ? { ...mod, visible: savedMod.visible, access: savedMod.access || 'edit' } : { ...mod, visible: defaultVis };
            })
          );
        }
      } catch (e) {
        console.error('Failed to load mobile preferences', e);
      }
    };
    loadMobilePrefs();
    
    // Listen for external updates (e.g., from web app via some socket if added later),
    // but removed setInterval to prevent stale closure from overwriting local unsaved changes.
    // We will explicitly call loadMobilePrefs() after a successful Save.
    
    return () => {
      // no interval to clear
    };
  }, [userType]);

  const saveInstantly = async (updatedMods: any[]) => {
    try {
      const prefsToSaveArr = updatedMods.map(({ id, visible, access }) => ({ id, visible, access }));
      await AsyncStorage.setItem(`mobile_app_prefs_${userType}`, JSON.stringify(prefsToSaveArr));
      const prefsObj: any = {};
      updatedMods.forEach(mod => { prefsObj[mod.id] = { visible: mod.visible, access: mod.access }; });
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const token = await AsyncStorage.getItem('token');
        const headers: any = { 'Content-Type': 'application/json' };
        if (tenant) headers['x-tenant-id'] = tenant;
        if (token) headers['Authorization'] = `Bearer ${token}`;
        
        console.log(`[DEBUG] Instant Save URL: POST ${API}/preferences/${userType}`);
        const res = await fetch(`${API}/preferences/${userType}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ preferences: prefsObj })
        });
        console.log(`[DEBUG] Instant Save Response Status: ${res.status}`);
      } catch (e) {
        console.log('Backend sync failed, saved locally');
      }
    } catch (e) {
      console.error('Failed to save mobile preferences', e);
    }
    DeviceEventEmitter.emit('preferencesUpdated');
  };

  const toggleVisibility = (id: string) => {
    let updated = modules.map(mod => mod.id === id ? { ...mod, visible: !mod.visible } : mod);
    
    if (id === 'settings') {
      const settingsMod = updated.find(m => m.id === 'settings');
      if (settingsMod && !settingsMod.visible) {
        updated = updated.map(mod => mod.id.startsWith('pref_') ? { ...mod, visible: false } : mod);
      }
    }
    
    setModules(updated);
    saveInstantly(updated);
  };

  const toggleAccess = (id: string, accessType: 'edit' | 'view') => {
    const updated = modules.map(mod => mod.id === id ? { ...mod, access: accessType } : mod);
    setModules(updated);
    saveInstantly(updated);
  };


  let accentColor = '#3b82f6';
  let TypeIcon = Users;
  
  if (userType === 'vendor') {
    accentColor = '#d97706';
    TypeIcon = Briefcase;
  } else if (userType === 'driver') {
    accentColor = '#10b981';
    TypeIcon = User;
  } else if (userType === 'transport_executive') {
    accentColor = '#8b5cf6';
    TypeIcon = Shield;
  } else if (userType === 'organization_superadmin') {
    accentColor = '#ef4444';
    TypeIcon = Shield;
  } else if (userType === 'manager') {
    accentColor = '#8b5cf6';
    TypeIcon = Users;
  } else if (userType === 'hr') {
    accentColor = '#ec4899';
    TypeIcon = Users;
  } else if (userType === 'transport_coordinator') {
    accentColor = '#06b6d4';
    TypeIcon = Briefcase;
  } else if (userType === 'admin') {
    accentColor = '#f59e0b';
    TypeIcon = Shield;
  } else if (userType === 'organization_owner') {
    accentColor = '#14b8a6';
    TypeIcon = Shield;
  }

  const handleSave = async () => {
    try {
      const prefsToSaveArr = modules.map(({ id, visible, access }) => ({ id, visible, access }));
      await AsyncStorage.setItem(`mobile_app_prefs_${userType}`, JSON.stringify(prefsToSaveArr));
      
      // Convert array to object for backend schema compatibility
      const prefsObj: any = {};
      modules.forEach(mod => {
        prefsObj[mod.id] = { visible: mod.visible, access: mod.access };
      });
      
      let backendError = null;
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const token = await AsyncStorage.getItem('token');
        const headers: any = { 'Content-Type': 'application/json' };
        if (tenant) {
          headers['x-tenant-id'] = tenant;
        }
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        console.log(`[DEBUG] Save URL: POST ${API}/preferences/${userType}`);
        console.log(`[DEBUG] Save Payload:`, JSON.stringify({ preferences: prefsObj }));
        
        const res = await fetch(`${API}/preferences/${userType}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ preferences: prefsObj })
        });
        
        console.log(`[DEBUG] Save Response Status: ${res.status}`);
        const text = await res.text();
        console.log(`[DEBUG] Save Response Body:`, text);
        
        if (!res.ok) {
          backendError = `Server returned ${res.status}: ${text}`;
        } else {
          // Immediately fetch the preferences again and verify that the newly selected toggle values are returned from the server
          console.log(`[DEBUG] Re-fetching preferences from server to verify...`);
          const verifyRes = await fetch(`${API}/configurations`, { headers });
          if (verifyRes.ok) {
            const data = await verifyRes.json();
            console.log(`[DEBUG] Verified data from server:`, JSON.stringify(data.modulePrefs?.[userType]));
          }
        }
      } catch (e: any) {
        backendError = e.message || 'Network request failed';
        console.log('Backend sync failed, saved locally:', e);
      }
      
      // Notify drawer to reload preferences locally
      DeviceEventEmitter.emit('preferencesUpdated');
      
      if (backendError) {
        Alert.alert('Notice', `Saved locally to your device, but failed to sync to the Live Server.\n\nReason: ${backendError}\n\n(If this is 404, your live server is running old code and needs to be deployed.)`);
      } else {
        setShowSuccess(true);
      }
      
    } catch (e) {
      console.error('Failed to save mobile preferences', e);
      Alert.alert('Error', 'Failed to save preferences entirely.');
    }
  };

  const handleCloseSuccess = () => {
    setShowSuccess(false);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Header />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <TouchableOpacity 
            style={styles.backBtn} 
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={moderateScale(24)} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.title}>Set Preferences — {title}</Text>
        </View>

        <View style={[styles.badge, { backgroundColor: `${accentColor}12` }]}>
          <TypeIcon size={moderateScale(14)} color={accentColor} />
          <Text style={[styles.badgeText, { color: accentColor }]}>
            {title.toUpperCase()} MODULE ACCESS
          </Text>
        </View>

        <Text style={styles.subtitle}>
          Toggle visibility for each module.
        </Text>

        <View style={styles.tableHeader}>
          <View style={{ flex: 1 }} />
          <Text style={[styles.colLabel, { width: scale(80), textAlign: 'center' }]}>ACCESS</Text>
          <Text style={[styles.colLabel, { width: scale(50), textAlign: 'center' }]}>VISIBLE</Text>
        </View>

        <View style={styles.moduleList}>
          {modules.map((mod) => {
            const IconComponent = mod.icon;
            return (
              <View key={mod.id} style={styles.moduleRow}>
                <View style={[styles.iconBox, { backgroundColor: mod.visible ? '#fffbeb' : '#f3f4f6' }]}>
                  <IconComponent size={moderateScale(18)} color={mod.visible ? '#d97706' : '#9ca3af'} />
                </View>
                
                <Text style={styles.moduleName} numberOfLines={1}>{mod.name}</Text>
                
                <View style={[styles.accessToggleContainer, !mod.visible && { opacity: 0.4 }]}>
                  <TouchableOpacity 
                    style={[styles.accessBtn, mod.access === 'edit' && styles.accessBtnActive]}
                    onPress={() => toggleAccess(mod.id, 'edit')}
                    disabled={!mod.visible}
                  >
                    <Text style={[styles.accessBtnText, mod.access === 'edit' && styles.accessBtnTextActive]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.accessBtn, mod.access === 'view' && styles.accessBtnActive]}
                    onPress={() => toggleAccess(mod.id, 'view')}
                    disabled={!mod.visible}
                  >
                    <Text style={[styles.accessBtnText, mod.access === 'view' && styles.accessBtnTextActive]}>View</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ width: scale(50), alignItems: 'center' }}>
                  <Switch
                    value={mod.visible}
                    onValueChange={() => toggleVisibility(mod.id)}
                    trackColor={{ false: '#d1d5db', true: '#111827' }}
                    thumbColor={'#ffffff'}
                  />
                </View>
              </View>
            );
          })}
        </View>

        <TouchableOpacity 
          style={styles.saveBtn} 
          activeOpacity={0.8}
          onPress={handleSave}
        >
          <Save size={moderateScale(20)} color="#ffffff" style={{ marginRight: scale(8) }} />
          <Text style={styles.saveBtnText}>Save Preferences</Text>
        </TouchableOpacity>
        <AppFooter />
      </ScrollView>

      <Footer />

      <Modal
        visible={showSuccess}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <CheckCircle size={moderateScale(48)} color="#10b981" style={{ marginBottom: verticalScale(16) }} />
            <Text style={styles.modalTitle}>Successfully Saved!</Text>
            <Text style={styles.modalDesc}>
              Preferences for {title} have been updated successfully.
            </Text>
            <TouchableOpacity 
              style={styles.modalBtn}
              onPress={handleCloseSuccess}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    padding: scale(16),
    paddingBottom: verticalScale(40),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  backBtn: {
    padding: scale(6),
    marginRight: scale(8),
    backgroundColor: '#f3f4f6',
    borderRadius: moderateScale(20),
  },
  title: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    color: '#111827',
    flex: 1,
  },
  badge: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    paddingVertical: verticalScale(6),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(20),
    marginBottom: verticalScale(16),
    gap: scale(6),
  },
  badgeText: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    marginBottom: verticalScale(16),
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: verticalScale(8),
  },
  colLabel: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: '#9ca3af',
    letterSpacing: 1,
    width: scale(90),
    textAlign: 'center',
  },
  moduleList: {
    marginBottom: verticalScale(24),
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(14),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  iconBox: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(10),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  moduleName: {
    flex: 1,
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#111827',
  },
  accessToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: moderateScale(6),
    padding: scale(2),
    width: scale(80),
    marginRight: scale(12),
  },
  accessBtn: {
    flex: 1,
    paddingVertical: verticalScale(4),
    alignItems: 'center',
    borderRadius: moderateScale(4),
  },
  accessBtnActive: {
    backgroundColor: '#111827',
  },
  accessBtnText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: '#9ca3af',
  },
  accessBtnTextActive: {
    color: '#ffffff',
  },

  saveBtn: {
    backgroundColor: '#111827',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(16),
    borderRadius: moderateScale(12),
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: moderateScale(16),
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(20),
  },
  modalContent: {
    backgroundColor: '#ffffff',
    width: '100%',
    borderRadius: moderateScale(20),
    padding: scale(24),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(10) },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(8),
  },
  modalDesc: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: verticalScale(24),
    lineHeight: moderateScale(20),
  },
  modalBtn: {
    backgroundColor: '#111827',
    width: '100%',
    paddingVertical: verticalScale(14),
    borderRadius: moderateScale(12),
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#ffffff',
    fontSize: moderateScale(15),
    fontWeight: '700',
  }
});

