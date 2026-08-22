import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Users, Briefcase, User, Shield, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';

export const SetPreferencesScreen = () => {
  const navigation = useNavigation<any>();

  const renderTypeCard = (typeId: string, title: string, Icon: any, color: string) => (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.7}
      onPress={() => navigation.navigate('PreferenceDetails', { userType: typeId, title })}
    >
      <View style={styles.cardLeft}>
        <View style={[styles.iconWrapper, { backgroundColor: `${color}15` }]}>
          <Icon size={moderateScale(24)} color={color} />
        </View>
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      <ChevronRight size={moderateScale(20)} color="#9ca3af" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Header />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Set Preferences</Text>
        </View>
        <Text style={styles.subtitle}>
          Select a user type to configure which modules are visible and how they can be accessed.
        </Text>

        <View style={styles.listContainer}>
          {renderTypeCard('vendor', 'Vendors', Briefcase, '#d97706')}
          {renderTypeCard('driver', 'Fleet Personnel', User, '#10b981')}
          {renderTypeCard('organization_superadmin', 'Organization Superadmin', Shield, '#ef4444')}
          {renderTypeCard('manager', 'Manager', Users, '#8b5cf6')}
          {renderTypeCard('employee', 'Employees', Users, '#3b82f6')}
          {renderTypeCard('hr', 'Hr', Users, '#ec4899')}
          {renderTypeCard('transport_coordinator', 'Transport Coordinator', Briefcase, '#06b6d4')}
          {renderTypeCard('admin', 'Admin', Shield, '#f59e0b')}
          {renderTypeCard('organization_owner', 'Organization Owner', Shield, '#14b8a6')}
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
    padding: scale(20),
    paddingBottom: verticalScale(40),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(8),
  },
  title: {
    fontSize: moderateScale(24),
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    marginBottom: verticalScale(24),
    lineHeight: moderateScale(20),
  },
  listContainer: {
    gap: verticalScale(12),
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    padding: scale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(2) },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(16),
  },
  iconWrapper: {
    width: moderateScale(48),
    height: moderateScale(48),
    borderRadius: moderateScale(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: moderateScale(16),
    fontWeight: '700',
    color: '#111827',
  }
});
