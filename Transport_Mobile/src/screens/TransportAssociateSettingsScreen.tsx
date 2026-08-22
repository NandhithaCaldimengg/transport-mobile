import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { ArrowLeft, Briefcase } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

export const TransportAssociateSettingsScreen = () => {
  const navigation = useNavigation<any>();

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
            <Briefcase size={moderateScale(24)} color="#111827" />
            <Text style={styles.cardTitle}>Transport Associate</Text>
          </View>
          
          <Text style={styles.cardDesc}>
            Manage transport associates and personnel.
          </Text>

          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderText}>No transport associates configured yet.</Text>
          </View>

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
  placeholderBox: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    borderRadius: moderateScale(12),
    padding: scale(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: moderateScale(14),
    color: '#9ca3af',
    fontWeight: '500',
  }
});
