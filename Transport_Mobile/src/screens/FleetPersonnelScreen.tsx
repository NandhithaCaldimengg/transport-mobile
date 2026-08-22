import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Plus, Search, Trash2, Edit3, Phone, Mail, Car, FileText, User, Key, X, Eye, EyeOff, Check, ChevronDown } from 'lucide-react-native';
import { API } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';

// Simple Dropdown inside Modal
const ModalDropdown = ({ label, value, options, onChange }: any) => {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o: any) => o.value === value)?.label || 'Select...';
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.input} onPress={() => setOpen(true)}>
        <Text style={{ color: value ? '#111' : '#9ca3af' }}>{selectedLabel}</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade">
        <TouchableOpacity style={styles.dropdownOverlay} onPress={() => setOpen(false)}>
          <View style={styles.dropdownContent}>
            <ScrollView>
              {options.map((opt: any) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.dropdownItem, value === opt.value && { backgroundColor: '#eff6ff' }]}
                  onPress={() => { onChange(opt.value); setOpen(false); }}
                >
                  <Text style={{ color: value === opt.value ? '#3b82f6' : '#4b5563' }}>{opt.label}</Text>
                  {value === opt.value && <Check size={16} color="#3b82f6" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const InlineDropdown = ({ value, options, onChange }: any) => {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o: any) => o.value === value)?.label || 'All Drivers';
  return (
    <View style={{ zIndex: 50, flex: 1 }}>
      <TouchableOpacity
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), paddingVertical: verticalScale(8) }}
        onPress={() => setOpen(true)}
      >
        <Text style={{ color: '#111', fontSize: moderateScale(13) }}>{selectedLabel}</Text>
        <ChevronDown size={16} color="#6b7280" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade">
        <TouchableOpacity style={styles.dropdownOverlay} onPress={() => setOpen(false)}>
          <View style={[styles.dropdownContent, { width: '80%', alignSelf: 'center' }]}>
            <ScrollView>
              {options.map((opt: any) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.dropdownItem, value === opt.value && { backgroundColor: '#eff6ff' }]}
                  onPress={() => { onChange(opt.value); setOpen(false); }}
                >
                  <Text style={{ color: value === opt.value ? '#3b82f6' : '#4b5563', fontSize: moderateScale(14) }}>{opt.label}</Text>
                  {value === opt.value && <Check size={16} color="#3b82f6" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
export const FleetPersonnelScreen = () => {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('all');

  const [userRole, setUserRole] = useState('');
  const [userId, setUserId] = useState('');

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: '', phone: '', email: '', licenseNumber: '', username: '', password: ''
  });
  const [errors, setErrors] = useState<any>({});

  const loadSession = async () => {
    const role = await AsyncStorage.getItem('userRole') || 'passenger';
    const user = await AsyncStorage.getItem('user');
    setUserRole(role);
    if (user) {
      const u = JSON.parse(user);
      setUserId(u.vendorId || u.driverId || u._id || '');
    }
  };

  const getAuthHeaders = async () => {
    const authStorage = await AsyncStorage.getItem('user');
    const authHeaders: any = { 'Content-Type': 'application/json' };
    if (authStorage) {
      const u = JSON.parse(authStorage);
      if (u.token) authHeaders['Authorization'] = `Bearer ${u.token}`;
      if (u.tenantId) authHeaders['x-tenant-id'] = u.tenantId;
    }
    return authHeaders;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const isVendor = userRole === 'vendor';
      const vendorQuery = isVendor && userId ? `&vendorId=${userId}` : '';
      const headers = await getAuthHeaders();

      const [drvRes, vehRes] = await Promise.all([
        fetch(`${API}/drivers?t=${Date.now()}${vendorQuery}`, { headers }),
        fetch(`${API}/vehicles?t=${Date.now()}${vendorQuery}`, { headers })
      ]);

      if (drvRes.ok) setDrivers(await drvRes.json());
      if (vehRes.ok) setVehicles(await vehRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    if (userRole) fetchData();
  }, [userRole, userId]);

  const openAddModal = () => {
    setEditingDriver(null);
    setForm({ name: '', phone: '', email: '', licenseNumber: '', username: '', password: '' });
    setErrors({});
    setShowPassword(false);
    setShowModal(true);
  };

  const openEditModal = (driver: any) => {
    setEditingDriver(driver);
    setForm({
      name: driver.name,
      phone: driver.phone,
      email: driver.email,
      licenseNumber: driver.licenseNumber,
      username: driver.username,
      password: ''
    });
    setErrors({});
    setShowPassword(false);
    setShowModal(true);
  };

  const handleSubmit = async () => {
    let newErrors: any = {};
    if (!form.name) newErrors.name = 'Full Name is required.';

    if (!form.phone) newErrors.phone = 'Phone Number is required.';
    else if (!/^[0-9]{10}$/.test(form.phone)) newErrors.phone = 'Phone number must be exactly 10 digits.';

    if (!form.email) newErrors.email = 'Email Address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Please enter a valid email address.';

    if (!form.licenseNumber) newErrors.licenseNumber = 'License Number is required.';
    if (!form.username) newErrors.username = 'Username is required.';
    if (!editingDriver && !form.password) newErrors.password = 'Password is required for new drivers.';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      const url = editingDriver ? `${API}/drivers/${editingDriver._id}` : `${API}/drivers`;
      const method = editingDriver ? 'PUT' : 'POST';

      const payload = { ...form, vendorId: userRole === 'vendor' ? userId : null };
      if (editingDriver && !form.password) delete (payload as any).password;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowModal(false);
        fetchData();
      } else {
        const err = await res.json();
        Alert.alert('Error', err.error || 'Failed to save driver');
      }
    } catch (e) {
      Alert.alert('Error', 'Server error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Driver', 'Are you sure you want to delete this driver?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            const res = await fetch(`${API}/drivers/${id}`, { method: 'DELETE' });
            if (res.ok) fetchData();
          } catch (e) {
            Alert.alert('Error', 'Failed to delete driver');
          }
        }
      }
    ]);
  };

  const filteredDrivers = drivers.filter(d => {
    const q = search.toLowerCase();
    const matchesSearch = d.name?.toLowerCase().includes(q) || d.licenseNumber?.toLowerCase().includes(q);
    const isAssigned = !!d.vehicleId;

    if (assignmentFilter === 'assigned') return matchesSearch && isAssigned;
    if (assignmentFilter === 'unassigned') return matchesSearch && !isAssigned;
    return matchesSearch;
  });

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchData} />}>
        <WelcomeBanner />

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <User size={16} color="#f59e0b" />
            </View>
            <View style={styles.statTextWrapper}>
              <Text style={styles.statLabel}>TOTAL DRIVERS</Text>
              <Text style={styles.statValue}>{drivers.length}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: '#ecfdf5' }]}>
              <Car size={16} color="#10b981" />
            </View>
            <View style={styles.statTextWrapper}>
              <Text style={styles.statLabel}>ASSIGNED VEHICLES</Text>
              <Text style={styles.statValue}>{drivers.filter(d => !!d.vehicleId).length}</Text>
            </View>
          </View>
        </View>

        {/* Controls Row */}
        <View style={styles.controlsRow}>
          <View style={styles.searchInputGroupControls}>
            <Search size={16} color="#9ca3af" />
            <TextInput
              style={styles.searchInputControls}
              placeholder="Search drivers..."
              value={search}
              onChangeText={setSearch}
              placeholderTextColor="#9ca3af"
            />
          </View>
          <TouchableOpacity style={styles.addBtnSolid} onPress={openAddModal}>
            <Plus size={16} color="#fff" />
            <Text style={styles.addBtnSolidText}>Add New Driver</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.filterGroup, { alignItems: 'center', zIndex: 10 }]}>
          <Text style={{ fontSize: moderateScale(14), fontWeight: '700', color: '#374151', marginRight: scale(8) }}>Vehicle Assignment:</Text>
          <InlineDropdown
            value={assignmentFilter}
            options={[
              { label: 'All Drivers', value: 'all' },
              { label: 'Assigned Only', value: 'assigned' }
            ]}
            onChange={setAssignmentFilter}
          />
        </View>

        {filteredDrivers.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No personnel found</Text>
            <Text style={styles.emptyText}>Adjust your search or add a new driver.</Text>
          </View>
        )}

        {filteredDrivers.map(driver => (
          <View key={driver._id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.driverName}>{driver.name}</Text>
                <Text style={styles.driverRole}>Driver Partner</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => openEditModal(driver)} style={styles.actionBtn}>
                  <Edit3 size={16} color="#3b82f6" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(driver._id)} style={styles.actionBtn}>
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.infoRow}>
                <Phone size={14} color="#6b7280" />
                <Text style={styles.infoText}>{driver.phone || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Mail size={14} color="#6b7280" />
                <Text style={styles.infoText}>{driver.email || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <FileText size={14} color="#6b7280" />
                <Text style={styles.infoText}>License: {driver.licenseNumber}</Text>
              </View>
            </View>

            {driver.vehicleId && (
              <View style={styles.cardFooter}>
                <View style={styles.badge}>
                  <Car size={12} color="#059669" />
                  <Text style={styles.badgeText}>
                    Assigned to: {driver.vehicleId.name || 'Vehicle'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        ))}
        <AppFooter />
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{editingDriver ? 'Edit Driver' : 'Add New Driver'}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeBtn}>
                <X size={20} color="#111" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.formScroll}>
              <Text style={styles.sectionTitle}>Personal Details</Text>

              <Text style={styles.label}>Full Name *</Text>
              <TextInput style={[styles.input, errors.name && { borderColor: '#ef4444' }]} value={form.name} onChangeText={t => { setForm({ ...form, name: t }); setErrors({ ...errors, name: '' }); }} />
              {errors.name && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.name}</Text>}

              <Text style={styles.label}>Phone Number *</Text>
              <TextInput
                style={[styles.input, errors.phone && { borderColor: '#ef4444' }]}
                value={form.phone}
                onChangeText={t => { setForm({ ...form, phone: t }); setErrors({ ...errors, phone: '' }); }}
                keyboardType="phone-pad"
                maxLength={10}
              />
              {errors.phone && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.phone}</Text>}

              <Text style={styles.label}>Email Address *</Text>
              <TextInput style={[styles.input, errors.email && { borderColor: '#ef4444' }]} value={form.email} onChangeText={t => { setForm({ ...form, email: t }); setErrors({ ...errors, email: '' }); }} keyboardType="email-address" autoCapitalize="none" />
              {errors.email && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.email}</Text>}

              <Text style={styles.label}>License Number *</Text>
              <TextInput style={[styles.input, errors.licenseNumber && { borderColor: '#ef4444' }]} value={form.licenseNumber} onChangeText={t => { setForm({ ...form, licenseNumber: t }); setErrors({ ...errors, licenseNumber: '' }); }} autoCapitalize="characters" />
              {errors.licenseNumber && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.licenseNumber}</Text>}

              <Text style={styles.sectionTitle}>App Credentials</Text>

              <Text style={styles.label}>Username *</Text>
              <TextInput style={[styles.input, errors.username && { borderColor: '#ef4444' }]} value={form.username} onChangeText={t => { setForm({ ...form, username: t }); setErrors({ ...errors, username: '' }); }} autoCapitalize="none" />
              {errors.username && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.username}</Text>}

              <Text style={styles.label}>Password {editingDriver ? '(Leave blank to keep current)' : '*'}</Text>
              <View style={[styles.passwordWrapper, errors.password && { borderColor: '#ef4444' }]}>
                <TextInput
                  style={styles.passwordInput}
                  value={form.password}
                  onChangeText={t => { setForm({ ...form, password: t }); setErrors({ ...errors, password: '' }); }}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 8 }}>
                  {showPassword ? <EyeOff size={18} color="#6b7280" /> : <Eye size={18} color="#6b7280" />}
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.password}</Text>}

              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
                <Text style={styles.submitBtnText}>{submitting ? 'Saving...' : (editingDriver ? 'Save Changes' : 'Create Driver')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  filterGroup: { flexDirection: 'row', gap: scale(8), marginBottom: verticalScale(16) },
  filterBtn: { paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: moderateScale(16), backgroundColor: '#f3f4f6' },
  filterBtnActive: { backgroundColor: '#111827' },
  filterBtnText: { fontSize: moderateScale(12), color: '#4b5563', fontWeight: '600' },
  filterBtnTextActive: { color: '#ffffff' },
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(80) },
  emptyState: { alignItems: 'center', marginTop: verticalScale(40) },
  emptyTitle: { fontSize: moderateScale(18), fontWeight: '700', color: '#111827' },
  emptyText: { fontSize: moderateScale(14), color: '#6b7280', marginTop: verticalScale(8) },
  card: { backgroundColor: '#ffffff', borderRadius: moderateScale(12), borderWidth: 1, borderColor: '#e5e7eb', marginBottom: verticalScale(16), overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: scale(16), backgroundColor: '#f9fafb', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  driverName: { fontSize: moderateScale(16), fontWeight: '800', color: '#111827' },
  driverRole: { fontSize: moderateScale(12), color: '#6b7280', fontWeight: '500', marginTop: verticalScale(2) },
  cardActions: { flexDirection: 'row', gap: scale(12) },
  actionBtn: { padding: scale(4) },
  cardBody: { padding: scale(16), gap: verticalScale(8) },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
  infoText: { fontSize: moderateScale(13), color: '#374151', flex: 1 },
  cardFooter: { paddingHorizontal: scale(16), paddingBottom: scale(16) },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#ecfdf5', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: moderateScale(12), gap: scale(4) },
  badgeText: { fontSize: moderateScale(11), color: '#059669', fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#ffffff', borderTopLeftRadius: moderateScale(20), borderTopRightRadius: moderateScale(20), maxHeight: '90%', padding: scale(20) },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  modalTitle: { fontSize: moderateScale(20), fontWeight: '800', color: '#111827' },
  closeBtn: { padding: scale(8), backgroundColor: '#f3f4f6', borderRadius: moderateScale(20) },
  formScroll: { paddingBottom: verticalScale(40) },
  sectionTitle: { fontSize: moderateScale(16), fontWeight: '700', color: '#111827', marginTop: verticalScale(16), marginBottom: verticalScale(8), borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingBottom: verticalScale(4) },
  label: { fontSize: moderateScale(13), fontWeight: '700', color: '#374151', marginBottom: verticalScale(6), marginTop: verticalScale(12) },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827', backgroundColor: '#f9fafb' },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), backgroundColor: '#f9fafb' },
  passwordInput: { flex: 1, paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827' },
  submitBtn: { backgroundColor: '#fbbf24', paddingVertical: verticalScale(14), borderRadius: moderateScale(12), alignItems: 'center', marginTop: verticalScale(24) },
  submitBtnText: { color: '#111827', fontWeight: '700', fontSize: moderateScale(15) },
  dropdownOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  dropdownContent: { backgroundColor: '#fff', borderRadius: 12, padding: 10, maxHeight: '50%' },
  dropdownItem: { padding: 12, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between' },
  statsRow: {
    flexDirection: 'column',
    marginBottom: verticalScale(20),
    gap: verticalScale(12)
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(12),
    padding: scale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  statIconContainer: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(8),
    backgroundColor: '#fffbeb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(12)
  },
  statTextWrapper: {
    flex: 1,
  },
  statLabel: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: verticalScale(2)
  },
  statValue: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    color: '#111827'
  },
  controlsRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    marginBottom: verticalScale(12),
    gap: verticalScale(12)
  },
  searchInputGroupControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    paddingHorizontal: scale(16),
    height: verticalScale(45),
    borderWidth: 1,
    borderColor: '#e5e7eb'
  },
  searchInputControls: {
    flex: 1,
    marginLeft: scale(8),
    fontSize: moderateScale(14),
    color: '#111827'
  },
  addBtnSolid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: scale(16),
    height: verticalScale(45),
    borderRadius: moderateScale(20)
  },
  addBtnSolidText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: moderateScale(14),
    marginLeft: scale(6)
  }
});
