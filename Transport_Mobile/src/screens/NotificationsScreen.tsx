import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { Bell, Check, Info, CheckCircle2, XCircle } from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';

export const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [userRole, setUserRole] = useState('employee');

  const fetchNotifications = async (uid = userId, role = userRole) => {
    if (!uid) return;
    try {
      let notifRole = 'passenger';
      if (role === 'vendor' || role === 'driver') {
        notifRole = role;
      }
      const res = await fetch(`${API}/notifications?userId=${uid}&role=${notifRole}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const loadUser = async () => {
        const stored = await AsyncStorage.getItem('user');
        if (stored) {
          const u = JSON.parse(stored);

          let role = 'passenger';
          if (u.role) {
            role = u.role.toLowerCase().trim().replace(' ', '_');
          }

          let uid = u.name || u.email || 'Employee';
          if (role === 'vendor' || role === 'driver') {
            uid = u.id || u._id;
          }

          setUserId(uid);
          setUserRole(role);
          fetchNotifications(uid, role);
        }
      };
      loadUser();
    }, [])
  );

  const handleMarkAllRead = async () => {
    if (!userId) return;
    try {
      let notifRole = 'passenger';
      if (userRole === 'vendor' || userRole === 'driver') {
        notifRole = userRole;
      }
      const res = await fetch(`${API}/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: notifRole })
      });
      if (res.ok) {
        fetchNotifications(userId, userRole);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDriverResponse = async (notification: any, choice: 'accepted' | 'declined') => {
    const bookingId = notification.bookingId?._id || notification.bookingId;
    try {
      const res = await fetch(`${API}/bookings/driver-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response: choice,
          bookingId,
          notificationId: notification._id
        })
      });
      if (res.ok) {
        Alert.alert('Success', `Ride ${choice} successfully.`);
        fetchNotifications(userId, userRole);
      } else {
        const d = await res.json();
        Alert.alert('Error', d.error || 'Failed to update response');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Network error');
    }
  };

  const renderItem = (n: any) => {
    const isUnread = !n.isRead;
    const isDriverAssign = n.type === 'driver_assigned' && userRole === 'driver';

    return (
      <View key={n._id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, isUnread && { borderLeftWidth: 4, borderLeftColor: colors.primary }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconBox, { backgroundColor: colors.background }]}>
            <Info size={moderateScale(20)} color={colors.primary} />
          </View>
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{n.title}</Text>
            <Text style={[styles.cardTime, { color: colors.textMuted }]}>{new Date(n.createdAt).toLocaleString()}</Text>
          </View>
        </View>
        <Text style={[styles.cardMessage, { color: colors.text }]}>{n.message}</Text>

        {isDriverAssign && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
              onPress={() => handleDriverResponse(n, 'accepted')}
            >
              <CheckCircle2 size={moderateScale(16)} color="#fff" />
              <Text style={styles.actionBtnText}>Accept Ride</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#ef4444' }]}
              onPress={() => handleDriverResponse(n, 'declined')}
            >
              <XCircle size={moderateScale(16)} color="#fff" />
              <Text style={styles.actionBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => fetchNotifications(userId, userRole)} />}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
          {notifications.some(n => !n.isRead) && (
            <TouchableOpacity style={styles.markReadBtn} onPress={handleMarkAllRead}>
              <Check size={moderateScale(16)} color="#3b82f6" />
              <Text style={styles.markReadText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.list}>
          {notifications.length === 0 && !loading ? (
            <View style={styles.emptyBox}>
              <Bell size={moderateScale(48)} color={colors.border} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>No notifications yet.</Text>
            </View>
          ) : (
            notifications.map(renderItem)
          )}
        </View>

        <AppFooter />
      </ScrollView>

      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(40) },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  title: { fontSize: moderateScale(22), fontWeight: '800' },
  markReadBtn: { flexDirection: 'row', alignItems: 'center', gap: scale(6), backgroundColor: '#eff6ff', paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(20) },
  markReadText: { color: '#3b82f6', fontSize: moderateScale(12), fontWeight: '700' },
  list: { gap: verticalScale(12) },
  card: { borderWidth: 1, borderRadius: moderateScale(12), padding: scale(16), shadowColor: '#000', shadowOffset: { width: 0, height: verticalScale(1) }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: scale(12), marginBottom: verticalScale(8) },
  iconBox: { width: moderateScale(40), height: moderateScale(40), borderRadius: moderateScale(20), justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: moderateScale(15), fontWeight: '700' },
  cardTime: { fontSize: moderateScale(11), marginTop: verticalScale(2) },
  cardMessage: { fontSize: moderateScale(13), lineHeight: moderateScale(20) },
  actionRow: { flexDirection: 'row', gap: scale(10), marginTop: verticalScale(12), paddingTop: verticalScale(12), borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: scale(6), paddingVertical: verticalScale(8), borderRadius: scale(8) },
  actionBtnText: { color: '#fff', fontSize: moderateScale(13), fontWeight: '600' },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: verticalScale(60), gap: verticalScale(16) },
  emptyText: { fontSize: moderateScale(14) }
});
