import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { WelcomeBanner } from '../components/WelcomeBanner';
import { User, Mail, Phone, MapPin, Info } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { API, API_BASE_URL } from '../config/api';

export const ProfileScreen = () => {
  const [userData, setUserData] = useState({
    name: 'Loading...',
    email: 'Loading...',
    phone: 'Loading...',
    address: 'Loading...',
    photo: ''
  });

  const [errors, setErrors] = useState({
    email: '',
    phone: ''
  });

  useEffect(() => {
    const loadUser = async () => {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        let phone = u.phone || 'N/A';
        let address = u.address || 'India';
        let photo = u.photo || '';

        try {
          const profileRes = await fetch(`${API}/profile/${encodeURIComponent(u.email || u.name)}`);
          if (profileRes.ok) {
            const data = await profileRes.json();
            if (data.phone) phone = data.phone;
            if (data.location) address = data.location;
            if (data.photo) {
              photo = (data.photo.startsWith('http') || data.photo.startsWith('data:')) ? data.photo : `${API_BASE_URL}${data.photo}`;
            }

            // Sync to local storage
            const updatedUser = { ...u, phone, address: data.location || address, photo };
            await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
          }
        } catch (e) {
          console.log('Failed to fetch remote profile data');
        }

        setUserData({
          name: u.name || 'User',
          email: u.email || 'N/A',
          phone: phone,
          address: address,
          photo: photo
        });
      }
    };
    loadUser();
  }, []);

  const handleSave = async () => {
    // Validation
    const emailRegex = /@/;
    const phoneRegex = /^\d{10}$/;

    let hasError = false;
    const newErrors = { email: '', phone: '' };

    if (!userData.email || !emailRegex.test(userData.email)) {
      newErrors.email = 'Please enter a valid email address containing "@".';
      hasError = true;
    }

    if (!userData.phone || !phoneRegex.test(userData.phone)) {
      newErrors.phone = 'Phone number must be exactly 10 digits.';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    setErrors({ email: '', phone: '' });

    try {
      const userStr = await AsyncStorage.getItem('user');
      let u = userStr ? JSON.parse(userStr) : {};
      const originalIdentifier = u.email || u.name;
      u = {
        ...u,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        address: userData.address
      };
      await AsyncStorage.setItem('user', JSON.stringify(u));

      // Sync changes to backend
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const headers: any = {
          'Content-Type': 'application/json'
        };
        if (tenant) headers['x-tenant-id'] = tenant;

        const res = await fetch(`${API}/profile/${encodeURIComponent(originalIdentifier)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            email: userData.email,
            phone: userData.phone,
            location: userData.address
          })
        });

        if (!res.ok) {
          const errData = await res.json();
          Alert.alert('Error', errData.error || 'Failed to update profile.');
          return;
        }
      } catch (backendError) {
        console.log('Failed to sync profile updates to backend', backendError);
        Alert.alert('Error', 'Failed to connect to the server.');
        return;
      }

      Alert.alert('Success', 'Profile details updated successfully.');
    } catch (e) {
      Alert.alert('Error', 'Failed to update profile.');
    }
  };

  return (
    <View style={styles.container}>
      <Header />

      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={moderateScale(90)}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          {/* Banner Section */}
          <WelcomeBanner />

        {/* Profile Details Title */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile Details</Text>
          <Text style={styles.sectionSubtitle}>Manage your personal information and account settings</Text>
        </View>

        {/* Profile Form Card */}
        <View style={styles.card}>

          <View style={styles.cardHeader}>
            {userData.photo ? (
              <Image source={{ uri: userData.photo }} style={styles.avatarImage} />
            ) : (
              <View style={styles.iconBox}>
                <User size={moderateScale(20)} color="#4b5563" />
              </View>
            )}
            <View>
              <Text style={styles.cardTitle}>Personal Information</Text>
              <Text style={styles.cardSubtitle}>Update your photo and personal details</Text>
            </View>
          </View>

          <View style={styles.formGrid}>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name</Text>
              <View style={styles.inputWrapper}>
                <User size={moderateScale(16)} color="#9ca3af" />
                <TextInput
                  style={styles.input}
                  value={userData.name}
                  onChangeText={(text) => setUserData({ ...userData, name: text })}
                  placeholder="Enter full name"
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={[styles.inputWrapper, errors.email ? styles.inputError : null]}>
                <Mail size={moderateScale(16)} color="#9ca3af" />
                <TextInput
                  style={styles.input}
                  value={userData.email}
                  onChangeText={(text) => {
                    setUserData({ ...userData, email: text });
                    if (errors.email) setErrors({ ...errors, email: '' });
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="Enter email address"
                  placeholderTextColor="#9ca3af"
                />
              </View>
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <View style={[styles.inputWrapper, errors.phone ? styles.inputError : null]}>
                <Phone size={moderateScale(16)} color="#9ca3af" />
                <TextInput
                  style={styles.input}
                  value={userData.phone}
                  onChangeText={(text) => {
                    // Allow only digits
                    const digits = text.replace(/\D/g, '');
                    setUserData({ ...userData, phone: digits });
                    if (errors.phone) setErrors({ ...errors, phone: '' });
                  }}
                  keyboardType="phone-pad"
                  placeholder="Enter phone number"
                  placeholderTextColor="#9ca3af"
                  maxLength={10}
                />
              </View>
              {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Location</Text>
              <View style={styles.inputWrapper}>
                <MapPin size={moderateScale(16)} color="#9ca3af" />
                <TextInput
                  style={styles.input}
                  value={userData.address}
                  onChangeText={(text) => setUserData({ ...userData, address: text })}
                  placeholder="Enter location"
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>

          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </TouchableOpacity>

        </View>

        <AppFooter />
      </ScrollView>
      </KeyboardAvoidingView>

      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(80) },

  // Section Header
  sectionHeader: { marginBottom: verticalScale(16) },
  sectionTitle: { fontSize: moderateScale(18), fontWeight: '800', color: '#111827', marginBottom: verticalScale(4) },
  sectionSubtitle: { fontSize: moderateScale(13), color: '#6b7280' },

  // Card
  card: { backgroundColor: '#ffffff', borderRadius: moderateScale(12), borderWidth: 1, borderColor: '#e5e7eb', padding: scale(20) },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(24), gap: scale(12) },
  iconBox: { width: scale(40), height: scale(40), borderRadius: moderateScale(8), backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#f3f4f6' },
  cardTitle: { fontSize: moderateScale(15), fontWeight: '700', color: '#111827' },
  cardSubtitle: { fontSize: moderateScale(12), color: '#6b7280', marginTop: verticalScale(2) },
  inputError: { borderColor: '#dc2626' },
  errorText: { fontSize: moderateScale(11), color: '#dc2626', marginTop: verticalScale(4) },

  // Form Grid
  formGrid: { gap: verticalScale(16), marginBottom: verticalScale(24) },
  inputGroup: { gap: verticalScale(6) },
  label: { fontSize: moderateScale(12), fontWeight: '600', color: '#374151' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), backgroundColor: '#ffffff' },
  input: { flex: 1, paddingVertical: verticalScale(10), paddingHorizontal: scale(8), fontSize: moderateScale(14), color: '#111827' },

  // Button
  saveBtn: { backgroundColor: '#111827', borderRadius: moderateScale(8), paddingVertical: verticalScale(14), alignItems: 'center', marginTop: verticalScale(8) },
  saveBtnText: { color: '#ffffff', fontSize: moderateScale(14), fontWeight: '600' }
});
