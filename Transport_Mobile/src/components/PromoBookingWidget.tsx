import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowRight, Car, ShieldCheck, Clock } from 'lucide-react-native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGlobalContext } from '../context/GlobalContext';

export const PromoBookingWidget = () => {
  const [userRole, setUserRole] = useState('passenger');
  const { openBookingModal, fetchRules } = useGlobalContext();

  useEffect(() => {
    const loadUser = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        setUserRole(u.role || 'passenger');
      }
    };
    loadUser();
  }, []);

  if (userRole === 'vendor') return null;

  return (
    <View style={styles.container}>
      {/* Promo Banner */}
      <View style={styles.promoCard}>
        <View style={styles.promoTextContent}>
          <Text style={styles.promoTitle}>
            Take it <Text style={{ color: '#fbbf24' }}>easy!</Text>
          </Text>
          <Text style={styles.promoDesc}>
            Book, track and manage all your rides effortlessly with onemile.
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.bookBtn} onPress={() => openBookingModal()}>
              <Text style={styles.bookBtnText}>Book a Ride Now</Text>
              <ArrowRight size={moderateScale(16)} color="#111" />
            </TouchableOpacity>

          </View>

          <View style={styles.featuresRow}>
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}><Car size={moderateScale(14)} color="#fbbf24" /></View>
              <Text style={styles.featureText}>Real-time{'\n'}Tracking</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}><ShieldCheck size={moderateScale(14)} color="#fbbf24" /></View>
              <Text style={styles.featureText}>Safe &{'\n'}Reliable</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}><Clock size={moderateScale(14)} color="#fbbf24" /></View>
              <Text style={styles.featureText}>Timely{'\n'}Arrivals</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: verticalScale(24)
  },
  promoCard: {
    backgroundColor: '#000000',
    borderRadius: moderateScale(20),
    padding: scale(20),
  },
  promoTextContent: {
    zIndex: 1,
  },
  promoTitle: {
    fontSize: moderateScale(26),
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: verticalScale(6)
  },
  promoDesc: {
    fontSize: moderateScale(13),
    color: '#9ca3af',
    marginBottom: verticalScale(16),
    lineHeight: moderateScale(20)
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(20)
  },
  bookBtn: {
    backgroundColor: '#fbbf24',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(12),
    borderRadius: moderateScale(24),
    marginRight: scale(12)
  },
  bookBtnText: {
    color: '#111',
    fontWeight: '700',
    fontSize: moderateScale(14),
    marginRight: scale(6)
  },
  rulesBtnText: {
    color: '#fbbf24',
    fontWeight: '700',
    fontSize: moderateScale(14),
    textDecorationLine: 'underline'
  },
  featuresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: scale(20)
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  featureIcon: {
    width: moderateScale(32),
    height: moderateScale(32),
    backgroundColor: '#1f2937',
    borderRadius: moderateScale(8),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(8)
  },
  featureText: {
    color: '#9ca3af',
    fontSize: moderateScale(10),
    lineHeight: moderateScale(14)
  }
});
