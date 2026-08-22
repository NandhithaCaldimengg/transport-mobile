import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ImageBackground } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';

export const WelcomeBanner = () => {
  const [userName, setUserName] = useState('Loading...');
  const [userRole, setUserRole] = useState('passenger');

  useEffect(() => {
    const loadUser = async () => {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        setUserName(u.name || 'User');
        setUserRole(u.role || 'passenger');
      }
    };
    loadUser();
  }, []);

  return (
    <View style={styles.bannerContainer}>
      <ImageBackground 
        source={{ uri: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=1200' }}
        style={styles.bannerImage}
        imageStyle={{ borderRadius: moderateScale(16), opacity: 0.15 }}
      >
        <View style={styles.bannerTextContent}>
          <Text style={styles.bannerTitle}>Hello, {userName}! 👋</Text>
          
          {userRole === 'vendor' ? (
            <View>
              <Text style={styles.bannerSubtitle}>Vendor Partner Portal</Text>
              <Text style={styles.bannerDesc}>
                Manage scheduled rides, dispatch assignments{'\n'}and track client transport.
              </Text>
            </View>
          ) : userRole === 'driver' ? (
            <View>
              <Text style={styles.bannerSubtitle}>Driver Partner Portal</Text>
              <Text style={styles.bannerDesc}>
                Track assigned trips, update ride progress{'\n'}and report completed drops.
              </Text>
            </View>
          ) : (
            <View>
              <Text style={styles.bannerSubtitle}>Your journey, simplified.</Text>
              <Text style={styles.bannerDesc}>
                Manage your rides, preferences and{'\n'}subscriptions all in one place.
              </Text>
            </View>
          )}
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
    marginBottom: verticalScale(24)
  },
  bannerImage: {
    width: '100%',
    minHeight: verticalScale(160),
    justifyContent: 'center'
  },
  bannerTextContent: {
    padding: scale(24)
  },
  bannerTitle: {
    fontSize: moderateScale(22),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(4)
  },
  bannerSubtitle: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: '#374151',
    marginBottom: verticalScale(12)
  },
  bannerDesc: {
    fontSize: moderateScale(12),
    color: '#6b7280',
    lineHeight: moderateScale(18)
  }
});
