import React, { useState } from 'react';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView
} from 'react-native';
import { User, Lock, Building, Eye, EyeOff, AlertCircle, Car, ArrowLeft, CheckSquare, Square } from 'lucide-react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';
import { useNavigation } from '@react-navigation/native';

export const LoginScreen = () => {
  const navigation = useNavigation<any>();
  const [tenant, setTenant] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  React.useEffect(() => {
    const loadCredentials = async () => {
      try {
        const savedUsername = await AsyncStorage.getItem('savedUsername');
        const savedPassword = await AsyncStorage.getItem('savedPassword');
        if (savedUsername && savedPassword) {
          setUsername(savedUsername);
          setPassword(savedPassword);
          setRememberMe(true);
        }
      } catch (e) {
        // ignore
      }
    };
    loadCredentials();
  }, []);

  const handleLogin = async () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API}/login`, {
        username: username.trim(),
        password: password,
        tenant: tenant.trim() || undefined
      });

      const data = response.data;

      if (data.success && data.user) {
        if (rememberMe) {
          await AsyncStorage.setItem('savedUsername', username.trim());
          await AsyncStorage.setItem('savedPassword', password);
        } else {
          await AsyncStorage.removeItem('savedUsername');
          await AsyncStorage.removeItem('savedPassword');
        }

        // Save user data securely
        await AsyncStorage.setItem('user', JSON.stringify(data.user));
        if (data.user.tenantId || tenant.trim()) {
          await AsyncStorage.setItem('tenant', data.user.tenantId || tenant.trim());
        }

        // Save auth token if provided by backend
        if (data.token) {
          await AsyncStorage.setItem('token', data.token);
        } else {
          await AsyncStorage.removeItem('token');
        }

        // Navigate to Dashboard
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={moderateScale(30)}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>

          <View style={styles.headerContainer}>
            <Text style={styles.brandText}>
              one<Text style={styles.brandHighlight}>mile</Text> <Text style={styles.partnerPortalText}>Partner Portal</Text>
            </Text>
            <Text style={styles.subtitle}>Sign in to access your ride scheduling platform</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <AlertCircle size={moderateScale(16)} color="#dc2626" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Organization Name</Text>
            <View style={[styles.inputContainer, tenant ? styles.inputContainerActive : null]}>
              <Building size={moderateScale(18)} color="#9ca3af" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. salesforce"
                placeholderTextColor="#9ca3af"
                value={tenant}
                onChangeText={setTenant}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Username or Email</Text>
            <View style={[styles.inputContainer, username ? styles.inputContainerActive : null]}>
              <User size={moderateScale(18)} color="#9ca3af" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="shreekeerthi12@gmail.com"
                placeholderTextColor="#9ca3af"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.inputContainer, password ? styles.inputContainerActive : null]}>
              <Lock size={moderateScale(18)} color="#9ca3af" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••••"
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                {showPassword ? <Eye size={moderateScale(18)} color="#9ca3af" /> : <EyeOff size={moderateScale(18)} color="#9ca3af" />}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.rememberContainer}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setRememberMe(!rememberMe)}
            >
              {rememberMe ? (
                <CheckSquare size={moderateScale(20)} color="#fbbf24" />
              ) : (
                <Square size={moderateScale(20)} color="#9ca3af" />
              )}
              <Text style={styles.rememberText}>Remember me</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#111" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: scale(24),
  },
  card: {
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(32),
  },
  iconWrapper: {
    width: scale(64),
    height: verticalScale(64),
    backgroundColor: '#fffbeb',
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(20),
    borderWidth: 1,
    borderColor: '#fef3c7',
  },
  brandText: {
    fontSize: moderateScale(26),
    fontWeight: '900',
    color: '#111827',
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },
  brandHighlight: {
    color: '#fbbf24',
  },
  partnerPortalText: {
    color: '#1f2937',
  },
  subtitle: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderColor: '#fee2e2',
    borderWidth: 1,
    padding: scale(12),
    borderRadius: scale(12),
    marginBottom: verticalScale(24),
    gap: scale(8),
  },
  errorText: {
    color: '#dc2626',
    fontSize: moderateScale(14),
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    marginBottom: verticalScale(20),
  },
  label: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#374151',
    marginBottom: verticalScale(8),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: scale(12),
    backgroundColor: '#ffffff',
    paddingHorizontal: scale(16),
    height: verticalScale(54),
  },
  inputContainerActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  inputIcon: {
    marginRight: scale(12),
  },
  input: {
    flex: 1,
    fontSize: moderateScale(15),
    color: '#111827',
    height: '100%',
  },
  eyeIcon: {
    padding: scale(4),
  },
  rememberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(8),
  },
  rememberText: {
    fontSize: moderateScale(14),
    color: '#4b5563',
    fontWeight: '500',
  },
  button: {
    backgroundColor: '#fbbf24',
    height: verticalScale(56),
    borderRadius: scale(50),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: verticalScale(12),
    shadowColor: '#fbbf24',
    shadowOffset: { width: 0, height: verticalScale(4) },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#111',
    fontWeight: '900',
    fontSize: moderateScale(16),
  },
  footerLine: {
    height: verticalScale(1),
    backgroundColor: '#f3f4f6',
    marginTop: verticalScale(32),
    marginBottom: verticalScale(24),
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(6),
  },
  backButtonText: {
    color: '#9ca3af',
    fontSize: moderateScale(15),
    fontWeight: '600',
  }
});
