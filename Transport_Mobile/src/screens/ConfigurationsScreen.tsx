import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Plus, Trash2, Save, DollarSign, Megaphone, ShieldCheck, X, ChevronDown, CheckSquare, Square } from 'lucide-react-native';
import axios from 'axios';
import { API } from '../config/api';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';

const Dropdown = ({ options, value, onSelect, placeholder = "Select..." }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((o: any) => o.value === value);

  return (
    <View style={{ marginTop: verticalScale(4) }}>
      <TouchableOpacity
        style={[{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(10), backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: verticalScale(42) }]}
        onPress={() => setIsOpen(true)}
      >
        <Text style={{ fontSize: moderateScale(14), color: selectedOption ? '#111827' : '#9ca3af' }}>{selectedOption ? selectedOption.label : placeholder}</Text>
        <ChevronDown size={moderateScale(16)} color="#9ca3af" />
      </TouchableOpacity>

      <Modal visible={isOpen} transparent animationType="fade">
        <TouchableOpacity activeOpacity={1} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }} onPress={() => setIsOpen(false)}>
          <View style={{ backgroundColor: '#fff', width: '80%', maxWidth: 400, borderRadius: scale(12), paddingVertical: verticalScale(8), paddingHorizontal: scale(16) }}>
            {options.map((opt: any, index: number) => (
              <TouchableOpacity
                key={opt.value}
                style={{ paddingVertical: verticalScale(14), borderBottomWidth: index === options.length - 1 ? 0 : 1, borderBottomColor: '#f3f4f6' }}
                onPress={() => { onSelect(opt.value); setIsOpen(false); }}
              >
                <Text style={{ fontSize: moderateScale(15), color: opt.value === value ? '#2563eb' : '#374151', fontWeight: opt.value === value ? '700' : '500' }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export const ConfigurationsScreen = () => {
  const [activeTab, setActiveTab] = useState<'fares' | 'announcements' | 'rules'>('fares');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // States
  const [fares, setFares] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);

  // Booking ID Sequence Settings
  const [bookingIdPrefix, setBookingIdPrefix] = useState('BK-');
  const [bookingIdSequenceStart, setBookingIdSequenceStart] = useState('1000');

  // Modals
  const [isAnnModal, setIsAnnModal] = useState(false);
  const [isRuleModal, setIsRuleModal] = useState(false);
  const [isFareModal, setIsFareModal] = useState(false);

  // Forms
  const [newAnn, setNewAnn] = useState({
    title: '', message: '', priority: 'info', targetRole: 'All',
    durationMode: 'relative', durationValue: '24', durationUnit: 'hours', customExpiresAt: ''
  });
  const [newRule, setNewRule] = useState({ title: '', description: '', category: 'General' });
  const [newFare, setNewFare] = useState({ vehicleType: '', baseFare: '', perMileRate: '' });

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/configurations?t=${Date.now()}`);
      if (res.status === 200) {
        const data = res.data;
        setFares(data.fares || []);
        setAnnouncements(data.announcements || []);
        setRules(data.rules || []);

        // Populate Sequence Settings
        if (data.bookingIdPrefix) setBookingIdPrefix(data.bookingIdPrefix);
        if (data.bookingIdSequenceStart) setBookingIdSequenceStart(data.bookingIdSequenceStart.toString());
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSaveFares = async () => {
    try {
      setSaving(true);
      const res = await axios.put(`${API}/configurations/fares`, { fares });
      if (res.status === 200) Alert.alert('Success', 'Fares updated!');
      else {
        Alert.alert('Error', 'Failed to save fares');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || e.message || 'Failed to save fares');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSequence = async () => {
    try {
      setSaving(true);
      const res = await axios.put(`${API}/configurations/booking-sequence`, {
        bookingIdPrefix,
        bookingIdSequenceStart: parseInt(bookingIdSequenceStart, 10) || 1000
      });
      if (res.status === 200) {
        Alert.alert('Success', 'Booking ID Sequence saved!');
      } else {
        Alert.alert('Error', 'Failed to save sequence');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || e.message || 'Failed to save sequence');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFare = () => {
    if (!newFare.vehicleType.trim()) return Alert.alert('Error', 'Vehicle category name is required.');

    const baseStr = newFare.baseFare.trim();
    const mileStr = newFare.perMileRate.trim();

    const base = baseStr ? parseFloat(baseStr) : 0;
    const mile = mileStr ? parseFloat(mileStr) : 0;

    if (isNaN(base) || base < 0) return Alert.alert('Error', 'Please enter a valid positive base fare.');
    if (isNaN(mile) || mile < 0) return Alert.alert('Error', 'Please enter a valid positive per mile rate.');

    setFares([...fares, {
      vehicleType: newFare.vehicleType.trim(),
      baseFare: base,
      perMileRate: mile,
      roleDiscounts: { employee: 0, manager: 0, superadmin: 0, driver: 0, vendor: 0 }
    }]);
    setIsFareModal(false);
    setNewFare({ vehicleType: '', baseFare: '', perMileRate: '' });
  };

  const handleAddAnnouncement = async () => {
    if (!newAnn.title.trim() || !newAnn.message.trim()) return Alert.alert('Error', 'Title and message are required.');

    let payload: any = {
      title: newAnn.title,
      message: newAnn.message,
      priority: newAnn.priority,
      targetRole: newAnn.targetRole
    };

    if (newAnn.durationMode === 'relative') {
      const val = Number(newAnn.durationValue);
      if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Please enter a valid positive duration.');
      payload.durationValue = newAnn.durationValue;
      payload.durationUnit = newAnn.durationUnit;
    } else if (newAnn.durationMode === 'exact') {
      if (!newAnn.customExpiresAt) return Alert.alert('Error', 'Please enter an exact expiration date/time.');
      payload.customExpiresAt = newAnn.customExpiresAt;
    } else {
      payload.durationUnit = 'permanent';
    }

    try {
      setSaving(true);
      const res = await axios.post(`${API}/configurations/announcements`, payload);
      if (res.status === 200 || res.status === 201) {
        Alert.alert('Success', 'Announcement published!');
        setIsAnnModal(false);
        setNewAnn({ title: '', message: '', priority: 'info', targetRole: 'All', durationMode: 'relative', durationValue: '24', durationUnit: 'hours', customExpiresAt: '' });
        fetchConfig();
      } else {
        Alert.alert('Error', 'Failed to publish announcement');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || 'Server error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRule = async () => {
    if (!newRule.title.trim() || !newRule.description.trim()) return Alert.alert('Error', 'Title and description required.');
    try {
      setSaving(true);
      const res = await axios.post(`${API}/configurations/rules`, newRule);
      if (res.status === 200 || res.status === 201) {
        Alert.alert('Success', 'Rule added!');
        setNewRule({ title: '', description: '', category: 'General' });
        setIsRuleModal(false);
        fetchConfig();
      } else {
        Alert.alert('Error', 'Failed to save rule');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || e.message || 'Server error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await axios.delete(`${API}/configurations/announcements/${id}`);
      if (res.status === 200) {
        Alert.alert('Success', 'Announcement deleted!');
        fetchConfig();
      } else {
        Alert.alert('Error', 'Failed to delete');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || e.message || 'Server error');
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await axios.delete(`${API}/configurations/rules/${id}`);
      if (res.status === 200) {
        Alert.alert('Success', 'Rule deleted!');
        fetchConfig();
      } else {
        Alert.alert('Error', 'Failed to delete');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || e.message || 'Server error');
    }
  };

  return (
    <View style={styles.container}>
      <Header />

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity style={[styles.tab, activeTab === 'fares' && styles.tabActive]} onPress={() => setActiveTab('fares')}>
          <DollarSign size={moderateScale(16)} color={activeTab === 'fares' ? '#2563eb' : '#6b7280'} />
          <Text style={[styles.tabText, activeTab === 'fares' && styles.tabTextActive]}>Fares</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'announcements' && styles.tabActive]} onPress={() => setActiveTab('announcements')}>
          <Megaphone size={moderateScale(16)} color={activeTab === 'announcements' ? '#2563eb' : '#6b7280'} />
          <Text style={[styles.tabText, activeTab === 'announcements' && styles.tabTextActive]}>Announcements</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'rules' && styles.tabActive]} onPress={() => setActiveTab('rules')}>
          <ShieldCheck size={moderateScale(16)} color={activeTab === 'rules' ? '#2563eb' : '#6b7280'} />
          <Text style={[styles.tabText, activeTab === 'rules' && styles.tabTextActive]}>Rules</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchConfig} />}>
        <WelcomeBanner />

        {activeTab === 'fares' && (
          <View>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Fare Configuration</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveFares}>
                <Save size={moderateScale(16)} color="#fff" style={{ marginRight: scale(4) }} />
                <Text style={{ color: '#fff', fontWeight: '700' }}>Save Changes</Text>
              </TouchableOpacity>
            </View>

            {fares.map((f, i) => (
              <View key={i} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{f.vehicleType}</Text>
                  <TouchableOpacity onPress={() => setFares(fares.filter((_, idx) => idx !== i))}>
                    <Trash2 size={moderateScale(16)} color="#ef4444" />
                  </TouchableOpacity>
                </View>
                <View style={styles.cardBodyRow}>
                  <View style={{ flex: 1, marginRight: scale(8) }}>
                    <Text style={styles.label}>Base Fare (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={f.baseFare.toString()}
                      onChangeText={t => {
                        const newFares = [...fares];
                        newFares[i].baseFare = t;
                        setFares(newFares);
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Per Mile Rate (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={f.perMileRate.toString()}
                      onChangeText={t => {
                        const newFares = [...fares];
                        newFares[i].perMileRate = t;
                        setFares(newFares);
                      }}
                    />
                  </View>
                </View>
              </View>
            ))}

            <TouchableOpacity style={styles.addBtn} onPress={() => setIsFareModal(true)}>
              <Plus size={moderateScale(16)} color="#111" style={{ marginRight: scale(8) }} />
              <Text style={styles.addBtnText}>Add Vehicle Category Fare</Text>
            </TouchableOpacity>

            {/* Booking ID Sequence Settings UI */}
            <View style={[styles.card, { marginTop: verticalScale(20) }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: scale(12) }}>
                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={[styles.sectionTitle, { fontSize: moderateScale(16) }]}>Booking ID Sequence Settings</Text>
                  <Text style={{ fontSize: moderateScale(12), color: '#6b7280', marginTop: verticalScale(2) }}>Define prefix and starting number for auto-generated Booking IDs.</Text>
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveSequence}>
                  <Save size={moderateScale(16)} color="#fff" style={{ marginRight: scale(4) }} />
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: moderateScale(12) }}>Save Sequence</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: verticalScale(16), gap: scale(12) }}>
                <View style={{ flex: 1, minWidth: 150 }}>
                  <Text style={[styles.label, { marginTop: 0 }]}>Booking ID Prefix *</Text>
                  <TextInput
                    style={styles.input}
                    value={bookingIdPrefix}
                    onChangeText={setBookingIdPrefix}
                    placeholder="BK-"
                  />
                </View>
                <View style={{ flex: 1, minWidth: 150 }}>
                  <Text style={[styles.label, { marginTop: 0 }]}>Starting Sequence Number *</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={bookingIdSequenceStart}
                    onChangeText={setBookingIdSequenceStart}
                    placeholder="1000"
                  />
                </View>
              </View>
            </View>

          </View>
        )}

        {activeTab === 'announcements' && (
          <View style={styles.twoColumnContainer}>
            <View style={styles.formColumn}>
              <View style={styles.formCard}>
                <View style={styles.formHeaderRow}>
                  <Megaphone size={moderateScale(16)} color="#fbbf24" style={{ marginRight: scale(6) }} />
                  <Text style={styles.formTitle}>Publish Announcement</Text>
                </View>

                <Text style={styles.label}>Title</Text>
                <TextInput style={styles.input} value={newAnn.title} onChangeText={t => setNewAnn({ ...newAnn, title: t })} placeholder="e.g. System Maintenance Notice" />

                <Text style={styles.label}>Message Content</Text>
                <TextInput style={styles.textArea} multiline value={newAnn.message} onChangeText={t => setNewAnn({ ...newAnn, message: t })} placeholder="Enter announcement details for users..." />

                <View style={styles.cardBodyRow}>
                  <View style={{ flex: 1, marginRight: scale(8) }}>
                    <Text style={styles.label}>Priority</Text>
                    <Dropdown
                      options={[
                        { label: 'Info (Blue)', value: 'info' },
                        { label: 'Alert (Yellow)', value: 'alert' },
                        { label: 'Urgent (Red)', value: 'urgent' }
                      ]}
                      value={newAnn.priority}
                      onSelect={(val: string) => setNewAnn({ ...newAnn, priority: val })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Target Audience</Text>
                    <View style={{ gap: moderateScale(6), marginTop: verticalScale(4) }}>
                      {[
                        { label: 'All Users', value: 'All' },
                        { label: 'Employees Only', value: 'Employee' },
                        { label: 'Drivers Only', value: 'Driver' },
                        { label: 'Vendors Only', value: 'Vendor' }
                      ].map((opt) => {
                        const isSelected = (() => {
                          if (opt.value === 'All') {
                            return newAnn.targetRole === 'All';
                          } else {
                            if (newAnn.targetRole === 'All') return false;
                            const currentRoles = newAnn.targetRole.split(',').map((r: string) => r.trim());
                            return currentRoles.includes(opt.value);
                          }
                        })();

                        const handleToggle = () => {
                          if (opt.value === 'All') {
                            setNewAnn({ ...newAnn, targetRole: 'All' });
                          } else {
                            let currentRoles = newAnn.targetRole === 'All' ? [] : newAnn.targetRole.split(',').map((r: string) => r.trim()).filter(Boolean);
                            if (currentRoles.includes(opt.value)) {
                              currentRoles = currentRoles.filter((r: string) => r !== opt.value);
                            } else {
                              currentRoles.push(opt.value);
                            }
                            const newRolesStr = currentRoles.join(',');
                            setNewAnn({ ...newAnn, targetRole: newRolesStr || 'All' });
                          }
                        };

                        return (
                          <TouchableOpacity
                            key={opt.value}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: scale(8), marginVertical: verticalScale(2) }}
                            onPress={handleToggle}
                          >
                            {isSelected ? (
                              <CheckSquare size={moderateScale(18)} color="#fbbf24" />
                            ) : (
                              <Square size={moderateScale(18)} color="#9ca3af" />
                            )}
                            <Text style={{ fontSize: moderateScale(13), color: '#374151', fontWeight: '500' }}>{opt.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>

                <Text style={styles.label}>Banner Duration & Expiration Mode</Text>
                <Dropdown
                  options={[
                    { label: 'Custom Duration', value: 'relative' },
                    { label: 'Specific Date & Time', value: 'exact' },
                    { label: 'Permanent', value: 'permanent' }
                  ]}
                  value={newAnn.durationMode}
                  onSelect={(val: string) => setNewAnn({ ...newAnn, durationMode: val })}
                />

                {newAnn.durationMode === 'relative' && (
                  <View style={styles.cardBodyRow}>
                    <View style={{ flex: 1, marginRight: scale(8) }}>
                      <TextInput style={[styles.input, { marginTop: verticalScale(12) }]} keyboardType="numeric" value={newAnn.durationValue} onChangeText={t => setNewAnn({ ...newAnn, durationValue: t })} placeholder="24" />
                    </View>
                    <View style={{ flex: 1, marginTop: verticalScale(8) }}>
                      <Dropdown
                        options={[
                          { label: 'Hours', value: 'hours' },
                          { label: 'Days', value: 'days' },
                          { label: 'Weeks', value: 'weeks' }
                        ]}
                        value={newAnn.durationUnit}
                        onSelect={(val: string) => setNewAnn({ ...newAnn, durationUnit: val })}
                      />
                    </View>
                  </View>
                )}

                {newAnn.durationMode === 'exact' && (
                  <View>
                    <TextInput style={[styles.input, { marginTop: verticalScale(12) }]} value={newAnn.customExpiresAt} onChangeText={t => setNewAnn({ ...newAnn, customExpiresAt: t })} placeholder="YYYY-MM-DD HH:mm" />
                  </View>
                )}

                {newAnn.durationMode === 'permanent' && (
                  <View style={{ backgroundColor: '#f3f4f6', padding: scale(12), borderRadius: scale(8), marginTop: verticalScale(12) }}>
                    <Text style={{ fontSize: moderateScale(13), color: '#6b7280' }}>
                      ♾️ Banner will remain active until manually deleted.
                    </Text>
                  </View>
                )}

                <TouchableOpacity style={styles.submitBtn} onPress={handleAddAnnouncement} disabled={saving}>
                  <Text style={styles.submitBtnText}>{saving ? 'Saving...' : ' Broadcast Announcement'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.listColumn}>
              <Text style={styles.listTitle}>Active System Broadcasts</Text>
              {announcements.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No announcements published yet.</Text>
                </View>
              ) : (
                announcements.map((a, i) => {
                  const isUrgent = a.priority === 'urgent';
                  const isAlert = a.priority === 'alert';
                  const badgeBg = isUrgent ? '#fef2f2' : isAlert ? '#fffbe6' : '#eff6ff';
                  const badgeColor = isUrgent ? '#dc2626' : isAlert ? '#d97706' : '#2563eb';
                  return (
                    <View key={i} style={styles.card}>
                      <View style={styles.cardHeader}>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scale(6), marginBottom: verticalScale(8) }}>
                          <View style={{ backgroundColor: badgeBg, paddingHorizontal: scale(6), paddingVertical: verticalScale(2), borderRadius: scale(4) }}>
                            <Text style={{ fontSize: moderateScale(10), fontWeight: '800', color: badgeColor, textTransform: 'uppercase' }}>{a.priority}</Text>
                          </View>
                          <View style={{ backgroundColor: '#f3f4f6', paddingHorizontal: scale(6), paddingVertical: verticalScale(2), borderRadius: scale(4) }}>
                            <Text style={{ fontSize: moderateScale(10), fontWeight: '700', color: '#4b5563' }}>Audience: {a.targetRole || 'All'}</Text>
                          </View>
                          <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: scale(6), paddingVertical: verticalScale(2), borderRadius: scale(4) }}>
                            <Text style={{ fontSize: moderateScale(10), fontWeight: '700', color: '#b45309' }}>
                              ⏳ {a.expiresAt ? `Expires: ${new Date(a.expiresAt).toLocaleDateString()}` : 'Permanent'}
                            </Text>
                          </View>
                        </View>
                        <TouchableOpacity onPress={() => handleDeleteAnnouncement(a._id)}>
                          <Trash2 size={moderateScale(16)} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.cardTitle}>{a.title}</Text>
                      <Text style={styles.cardDesc}>{a.message}</Text>
                      <Text style={{ fontSize: moderateScale(10), color: '#9ca3af', marginTop: verticalScale(8) }}>
                        {new Date(a.createdAt).toLocaleString()}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        )}

        {activeTab === 'rules' && (
          <View style={styles.twoColumnContainer}>
            <View style={styles.formColumn}>
              <View style={styles.formCard}>
                <View style={styles.formHeaderRow}>
                  <ShieldCheck size={moderateScale(16)} color="#fbbf24" style={{ marginRight: scale(6) }} />
                  <Text style={styles.formTitle}>Add Transport Guideline</Text>
                </View>

                <Text style={styles.label}>Rule Title</Text>
                <TextInput style={styles.input} value={newRule.title} onChangeText={t => setNewRule({ ...newRule, title: t })} placeholder="e.g. Booking Lead Time Requirement" />

                <Text style={styles.label}>Category</Text>
                <TextInput style={styles.input} value={newRule.category} onChangeText={t => setNewRule({ ...newRule, category: t })} placeholder="Booking & Scheduling" />

                <Text style={styles.label}>Rule Description & Policy</Text>
                <TextInput style={styles.textArea} multiline value={newRule.description} onChangeText={t => setNewRule({ ...newRule, description: t })} placeholder="Describe the policy or guideline in detail..." />

                <TouchableOpacity style={[styles.submitBtn, { backgroundColor: '#111827' }]} onPress={handleAddRule} disabled={saving}>
                  <Text style={[styles.submitBtnText, { color: '#fff' }]}>{saving ? 'Saving...' : '+ Add Rule'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.listColumn}>
              <Text style={styles.listTitle}>Transport Policies & Rules</Text>
              {rules.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No system rules configured yet.</Text>
                </View>
              ) : (
                rules.map((r, i) => (
                  <View key={i} style={styles.card}>
                    <View style={styles.cardHeader}>
                      <View style={{ backgroundColor: '#f3f4f6', paddingHorizontal: scale(6), paddingVertical: verticalScale(2), borderRadius: scale(4), marginBottom: verticalScale(8), alignSelf: 'flex-start' }}>
                        <Text style={{ fontSize: moderateScale(10), fontWeight: '800', color: '#374151', textTransform: 'uppercase' }}>Category: {r.category}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteRule(r._id)}>
                        <Trash2 size={moderateScale(16)} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.cardTitle}>{r.title}</Text>
                    <Text style={styles.cardDesc}>{r.description}</Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        <AppFooter />
      </ScrollView>

      {/* Add Fare Modal */}
      <Modal visible={isFareModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Add Fare Config</Text>
              <TouchableOpacity onPress={() => setIsFareModal(false)}><X size={moderateScale(20)} color="#111" /></TouchableOpacity>
            </View>
            <Text style={styles.label}>Vehicle Category</Text>
            <TextInput style={styles.input} value={newFare.vehicleType} onChangeText={t => setNewFare({ ...newFare, vehicleType: t })} placeholder="e.g. Cabs" />
            <Text style={styles.label}>Base Fare</Text>
            <TextInput style={styles.input} value={newFare.baseFare} onChangeText={t => setNewFare({ ...newFare, baseFare: t })} keyboardType="numeric" />
            <Text style={styles.label}>Per Mile Rate</Text>
            <TextInput style={styles.input} value={newFare.perMileRate} onChangeText={t => setNewFare({ ...newFare, perMileRate: t })} keyboardType="numeric" />

            <TouchableOpacity style={styles.submitBtn} onPress={handleAddFare}>
              <Text style={styles.submitBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>



      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  tabsContainer: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: verticalScale(14), borderBottomWidth: 2, borderBottomColor: 'transparent', gap: scale(6) },
  tabActive: { borderBottomColor: '#2563eb' },
  tabText: { fontSize: moderateScale(13), fontWeight: '600', color: '#6b7280' },
  tabTextActive: { color: '#2563eb', fontWeight: '700' },
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(80) },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  sectionTitle: { fontSize: moderateScale(20), fontWeight: '800', color: '#111827' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3b82f6', paddingHorizontal: scale(16), paddingVertical: verticalScale(8), borderRadius: scale(8) },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: scale(16), borderWidth: 1, borderColor: '#d1d5db', borderStyle: 'dashed', borderRadius: scale(12), backgroundColor: '#f9fafb' },
  addBtnText: { color: '#374151', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: scale(12), padding: scale(16), marginBottom: verticalScale(16), borderWidth: 1, borderColor: '#e5e7eb' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: verticalScale(12) },
  cardTitle: { fontSize: moderateScale(16), fontWeight: '700', color: '#111827' },
  cardDesc: { fontSize: moderateScale(14), color: '#4b5563', marginVertical: verticalScale(8), lineHeight: verticalScale(20) },
  cardMeta: { fontSize: moderateScale(12), color: '#9ca3af', fontWeight: '500' },
  cardBodyRow: { flexDirection: 'row' },
  label: { fontSize: moderateScale(12), fontWeight: '700', color: '#374151', marginBottom: verticalScale(4), marginTop: verticalScale(12) },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(10), fontSize: moderateScale(14), backgroundColor: '#f9fafb' },
  textArea: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(10), fontSize: moderateScale(14), backgroundColor: '#f9fafb', height: verticalScale(80), textAlignVertical: 'top' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderRadius: scale(16), padding: scale(20), margin: scale(20) },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  modalTitle: { fontSize: moderateScale(18), fontWeight: '800', color: '#111827' },
  submitBtn: { backgroundColor: '#fbbf24', padding: scale(14), borderRadius: scale(8), alignItems: 'center', marginTop: verticalScale(24) },
  submitBtnText: { color: '#111', fontWeight: '700', fontSize: moderateScale(15) },
  smallBtn: { paddingVertical: verticalScale(6), paddingHorizontal: scale(10), borderRadius: scale(6), borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#fff', flex: 1, alignItems: 'center' },
  smallBtnActive: { borderColor: '#fbbf24', backgroundColor: '#fffbe6' },
  smallBtnText: { fontSize: moderateScale(12), fontWeight: '600', color: '#4b5563' },
  smallBtnTextActive: { color: '#d97706' },
  emptyState: { backgroundColor: '#fff', borderRadius: scale(16), borderWidth: 1, borderColor: '#e5e7eb', padding: scale(40), alignItems: 'center' },
  emptyStateText: { color: '#9ca3af', fontSize: moderateScale(14) },
  twoColumnContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: scale(24) },
  formColumn: { flex: 1, minWidth: 320 },
  listColumn: { flex: 1.5, minWidth: 320 },
  formCard: { backgroundColor: '#fff', borderRadius: scale(12), padding: scale(24), borderWidth: 1, borderColor: '#e5e7eb' },
  formHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(20) },
  formTitle: { fontSize: moderateScale(18), fontWeight: '800', color: '#111827' },
  listTitle: { fontSize: moderateScale(18), fontWeight: '800', color: '#111827', marginBottom: verticalScale(16) }
});
