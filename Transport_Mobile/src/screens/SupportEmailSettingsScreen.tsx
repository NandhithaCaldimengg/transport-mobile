import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Switch } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { ArrowLeft, Mail, Save } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';

export const SupportEmailSettingsScreen = () => {
  const navigation = useNavigation<any>();
  const [supportEmail, setSupportEmail] = useState('support@calems.com');
  const [bookingsEmail, setBookingsEmail] = useState('bookings@calems.com');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [categories, setCategories] = useState<string[]>(['Incident & Emergency', 'Compliance Issue', 'Feedback', 'Other']);
  const [newCat, setNewCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const res = await fetch(`${API}/configurations`, {
          headers: {
            'x-tenant-id': tenant || ''
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.supportEmail) setSupportEmail(data.supportEmail);
          if (data.bookingsEmail) setBookingsEmail(data.bookingsEmail);
          if (typeof data.emailNotifications === 'boolean') setEmailNotifications(data.emailNotifications);
          if (data.supportTicketCategories && Array.isArray(data.supportTicketCategories)) {
            setCategories(data.supportTicketCategories);
          }
        }
      } catch (err) {
        console.error(err);
        Alert.alert('Error', 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const tenant = await AsyncStorage.getItem('tenant');
      const res = await fetch(`${API}/configurations/support-email`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-id': tenant || ''
        },
        body: JSON.stringify({ supportEmail, bookingsEmail, emailNotifications, supportTicketCategories: categories })
      });
      if (res.ok) {
        Alert.alert('Success', 'Email settings saved successfully!');
      } else {
        const errText = await res.text();
        Alert.alert('Server Error', errText || 'Failed to save settings. Status: ' + res.status);
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Network Error', err.message || 'Failed to connect to the server');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <ArrowLeft size={moderateScale(20)} color="#4b5563" />
          <Text style={styles.backText}>Back to Settings</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Mail size={moderateScale(24)} color="#111827" />
            <Text style={styles.cardTitle}>Email Notification Settings</Text>
          </View>
          
          <Text style={styles.cardDesc}>
            Configure the email endpoints where ticket reports and trip details are dispatched.
          </Text>

          {loading ? (
            <ActivityIndicator size="large" color="#111827" style={{ marginVertical: verticalScale(40) }} />
          ) : (
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Target Support & Compliance Email Address *</Text>
                <TextInput
                  style={styles.input}
                  value={supportEmail}
                  onChangeText={setSupportEmail}
                  placeholder="e.g. support@calride.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Text style={styles.helpText}>
                  All tickets raised via the top ? icon or Raise Ticket portal will send an email notification copy to this address.
                </Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Target Bookings & Operations Email Address *</Text>
                <TextInput
                  style={styles.input}
                  value={bookingsEmail}
                  onChangeText={setBookingsEmail}
                  placeholder="e.g. bookings@calride.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Text style={styles.helpText}>
                  When a driver accepts a trip, the complete driver and vehicle details will be dispatched to this address.
                </Text>
              </View>

              <View style={styles.switchGroup}>
                <View style={{ flex: 1, paddingRight: scale(16) }}>
                  <Text style={styles.switchLabel}>Instant Email Dispatch</Text>
                  <Text style={styles.switchDesc}>
                    Automatically email support inbox when a ticket/report is submitted
                  </Text>
                </View>
                <Switch
                  value={emailNotifications}
                  onValueChange={setEmailNotifications}
                  trackColor={{ false: '#d1d5db', true: '#111827' }}
                  thumbColor="#fff"
                />
              </View>

              <View style={{ borderTopWidth: 1, borderTopColor: '#e5e7eb', marginVertical: verticalScale(16) }} />

              <Text style={[styles.label, { fontSize: moderateScale(14), marginBottom: verticalScale(12) }]}>Support Ticket Categories</Text>
              
              {categories.map((cat, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#e5e7eb', padding: scale(12), borderRadius: scale(8), marginBottom: verticalScale(8) }}>
                  <Text style={{ fontSize: moderateScale(14), color: '#374151' }}>{cat}</Text>
                  <TouchableOpacity onPress={() => setCategories(categories.filter((_, i) => i !== idx))}>
                    <Text style={{ color: '#ef4444', fontWeight: 'bold' }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(8), marginTop: verticalScale(4), marginBottom: verticalScale(24) }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="New category name..."
                  value={newCat}
                  onChangeText={setNewCat}
                />
                <TouchableOpacity 
                  style={{ backgroundColor: '#f3f4f6', paddingHorizontal: scale(16), paddingVertical: verticalScale(12), borderRadius: scale(8), borderWidth: 1, borderColor: '#e5e7eb' }}
                  onPress={() => {
                    if (newCat.trim()) {
                      setCategories([...categories, newCat.trim()]);
                      setNewCat('');
                    }
                  }}
                >
                  <Text style={{ fontSize: moderateScale(14), fontWeight: '600', color: '#374151' }}>Add</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={[styles.saveBtn, saving && { opacity: 0.7 }]} 
                onPress={handleSave}
                disabled={saving}
              >
                <Save size={moderateScale(18)} color="#fff" />
                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Email Settings'}</Text>
              </TouchableOpacity>
            </View>
          )}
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
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    padding: scale(16),
    paddingBottom: verticalScale(40),
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  backText: {
    marginLeft: scale(8),
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#4b5563',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: moderateScale(16),
    padding: scale(20),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(2) },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  cardTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#111827',
    marginLeft: scale(8),
  },
  cardDesc: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    lineHeight: moderateScale(20),
    marginBottom: verticalScale(24),
  },
  form: {
    gap: verticalScale(20),
  },
  inputGroup: {
    marginBottom: verticalScale(8),
  },
  label: {
    fontSize: moderateScale(13),
    fontWeight: '700',
    color: '#374151',
    marginBottom: verticalScale(8),
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: moderateScale(8),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(12),
    fontSize: moderateScale(14),
    color: '#111827',
    backgroundColor: '#fff',
  },
  helpText: {
    fontSize: moderateScale(12),
    color: '#6b7280',
    marginTop: verticalScale(8),
    lineHeight: moderateScale(16),
  },
  switchGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: verticalScale(16),
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  switchLabel: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#111827',
    marginBottom: verticalScale(4),
  },
  switchDesc: {
    fontSize: moderateScale(12),
    color: '#6b7280',
    lineHeight: moderateScale(16),
  },
  saveBtn: {
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: verticalScale(14),
    borderRadius: moderateScale(8),
    gap: scale(8),
    marginTop: verticalScale(8),
  },
  saveBtnText: {
    color: '#fff',
    fontSize: moderateScale(14),
    fontWeight: '700',
  }
});
