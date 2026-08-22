import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { ArrowLeft, Trash2, CheckCircle2, AlertTriangle, CheckSquare, Square } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';

export const ClearDataScreen = () => {
  const navigation = useNavigation<any>();
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedWarnings, setAgreedWarnings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleClearData = async () => {
    if (!agreedTerms || !agreedWarnings) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const tenant = await AsyncStorage.getItem('tenant');
      const res = await fetch(`${API}/clear-data`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-id': tenant || ''
        }
      });
      if (res.ok) {
        setSuccess(true);
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Failed to clear data');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error');
    } finally {
      setLoading(false);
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
            <AlertTriangle size={moderateScale(24)} color="#dc2626" />
            <Text style={styles.cardTitle}>Clear All Data</Text>
          </View>

          {success ? (
            <View style={styles.successContainer}>
              <CheckCircle2 size={moderateScale(64)} color="#10b981" />
              <Text style={styles.successTitle}>Data Cleared Successfully</Text>
              <Text style={styles.successDesc}>
                All calRide bookings, fleets, vendors, and personnel data for this organization have been permanently removed.
              </Text>
              <TouchableOpacity 
                style={styles.doneBtn}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  <Text style={{ fontWeight: '800' }}>CRITICAL WARNING:</Text> This action is permanent and cannot be undone. Proceeding will completely erase all data associated with this organization in the calRide system.
                </Text>
              </View>

              <View style={styles.listSection}>
                <Text style={styles.listTitle}>The following data will be permanently deleted:</Text>
                <View style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>All scheduled rides, history, and booking logs</Text>
                </View>
                <View style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>All registered fleet vehicles and transport categories</Text>
                </View>
                <View style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>All vendor associate accounts and preferences</Text>
                </View>
                <View style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>All assigned drivers and transport personnel</Text>
                </View>
                <View style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>All saved payment methods and system notifications</Text>
                </View>
                <Text style={styles.listNote}>
                  * Note: Your core EMS (Employee Management System) database records will remain untouched.
                </Text>
              </View>

              {errorMsg ? (
                <Text style={styles.errorText}>❌ {errorMsg}</Text>
              ) : null}

              <View style={styles.checkboxSection}>
                <TouchableOpacity 
                  style={styles.customCheckboxContainer} 
                  onPress={() => setAgreedTerms(!agreedTerms)}
                  activeOpacity={0.7}
                >
                  {agreedTerms ? <CheckSquare size={moderateScale(20)} color="#111827" /> : <Square size={moderateScale(20)} color="#d1d5db" />}
                  <Text style={styles.customCheckboxText}>I agree to the Terms & Conditions of data deletion and wish to proceed.</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.customCheckboxContainer} 
                  onPress={() => setAgreedWarnings(!agreedWarnings)}
                  activeOpacity={0.7}
                >
                  {agreedWarnings ? <CheckSquare size={moderateScale(20)} color="#111827" /> : <Square size={moderateScale(20)} color="#d1d5db" />}
                  <Text style={styles.customCheckboxText}>I have read the warnings and understand that this action is irreversible.</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={[
                  styles.clearBtn, 
                  (!agreedTerms || !agreedWarnings || loading) && styles.clearBtnDisabled
                ]} 
                onPress={handleClearData}
                disabled={!agreedTerms || !agreedWarnings || loading}
              >
                <Trash2 size={moderateScale(18)} color={(!agreedTerms || !agreedWarnings || loading) ? '#9ca3af' : '#fff'} style={{ marginRight: scale(8) }} />
                <Text style={[
                  styles.clearBtnText,
                  (!agreedTerms || !agreedWarnings || loading) && styles.clearBtnTextDisabled
                ]}>
                  {loading ? 'Clearing Data...' : 'Permanently Clear All Data'}
                </Text>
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
    marginBottom: verticalScale(20),
  },
  cardTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#dc2626',
    marginLeft: scale(8),
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(20),
  },
  successTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#10b981',
    marginTop: verticalScale(16),
    marginBottom: verticalScale(8),
  },
  successDesc: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: moderateScale(20),
    marginBottom: verticalScale(24),
  },
  doneBtn: {
    backgroundColor: '#111827',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(32),
    borderRadius: moderateScale(8),
  },
  doneBtnText: {
    color: '#fff',
    fontSize: moderateScale(14),
    fontWeight: '700',
  },
  warningBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    borderRadius: moderateScale(12),
    padding: scale(16),
    marginBottom: verticalScale(20),
  },
  warningText: {
    fontSize: moderateScale(13),
    color: '#991b1b',
    lineHeight: moderateScale(20),
  },
  listSection: {
    marginBottom: verticalScale(20),
  },
  listTitle: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#4b5563',
    marginBottom: verticalScale(10),
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: verticalScale(6),
    paddingRight: scale(16),
  },
  bullet: {
    fontSize: moderateScale(14),
    color: '#4b5563',
    marginRight: scale(8),
  },
  listText: {
    fontSize: moderateScale(13),
    color: '#4b5563',
    lineHeight: moderateScale(18),
  },
  listNote: {
    fontSize: moderateScale(12),
    fontStyle: 'italic',
    color: '#6b7280',
    marginTop: verticalScale(12),
  },
  errorText: {
    fontSize: moderateScale(13),
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: verticalScale(16),
  },
  checkboxSection: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: verticalScale(16),
    gap: verticalScale(12),
    marginBottom: verticalScale(24),
  },
  customCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(10),
  },
  customCheckboxText: {
    flex: 1,
    fontSize: moderateScale(13),
    color: '#374151',
    lineHeight: moderateScale(18),
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: verticalScale(14),
    borderRadius: moderateScale(8),
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: verticalScale(4) },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  clearBtnDisabled: {
    backgroundColor: '#f3f4f6',
    shadowOpacity: 0,
    elevation: 0,
  },
  clearBtnText: {
    color: '#fff',
    fontSize: moderateScale(14),
    fontWeight: '800',
  },
  clearBtnTextDisabled: {
    color: '#9ca3af',
  }
});
