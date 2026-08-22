import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Plus, Search, Trash2, Edit3, Phone, Mail, MapPin, Car, X, Check, Eye, EyeOff, Square, CheckSquare } from 'lucide-react-native';
import { API } from '../config/api';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';

export const VendorsScreen = () => {
  const [vendors, setVendors] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form & Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('add');
  const [currentVendorId, setCurrentVendorId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    serviceType: '',
    username: '',
    password: ''
  });

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/vendors?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          // Deduplicate vendors by _id and email to ensure no duplicate data is shown
          const uniqueVendors = Array.from(
            new Map(data.map(v => [`${v._id}-${v.email}`, v])).values()
          );
          setVendors(uniqueVendors);
        } else {
          setVendors([]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API}/configurations?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.fares && Array.isArray(data.fares)) {
          setCategories(data.fares.map((f: any) => f.vehicleType));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchVendors();
    fetchCategories();
  }, []);

  const handleOpenAddModal = () => {
    setForm({ name: '', phone: '', email: '', address: '', serviceType: categories[0] || '', username: '', password: '' });
    setModalType('add');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (vendor: any) => {
    setForm({
      name: vendor.name || '',
      phone: vendor.phone || '',
      email: vendor.email || '',
      address: vendor.address || '',
      serviceType: vendor.serviceType || '',
      username: vendor.username || '',
      password: ''
    });
    setCurrentVendorId(vendor._id);
    setModalType('edit');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.phone || !form.email || !form.username) {
      return Alert.alert('Error', 'Please fill in all required fields.');
    }
    if (modalType === 'add' && !form.password) {
      return Alert.alert('Error', 'Password is required for new vendors.');
    }

    try {
      setSubmitting(true);
      const url = modalType === 'add' ? `${API}/vendors` : `${API}/vendors/${currentVendorId}`;
      const method = modalType === 'add' ? 'POST' : 'PUT';

      const payload = { ...form };
      if (modalType === 'edit' && !form.password) {
        delete (payload as any).password;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchVendors();
      } else {
        const errData = await res.json();
        Alert.alert('Error', errData.error || 'Failed to save vendor');
      }
    } catch (e) {
      Alert.alert('Error', 'Server error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Vendor', 'Are you sure you want to delete this vendor? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          const res = await fetch(`${API}/vendors/${id}`, { method: 'DELETE' });
          if (res.ok) fetchVendors();
        } catch (e) {
          Alert.alert('Error', 'Failed to delete vendor');
        }
      }}
    ]);
  };

  const filteredVendors = vendors.filter(v => {
    const q = searchQuery.toLowerCase();
    return (v.name?.toLowerCase().includes(q) || v.serviceType?.toLowerCase().includes(q));
  });

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchVendors} />}>
        <WelcomeBanner />
        
        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Car size={moderateScale(16)} color="#f59e0b" />
            </View>
            <View style={styles.statTextWrapper}>
              <Text style={styles.statLabel}>TOTAL VENDOR PARTNERS</Text>
              <Text style={styles.statValue}>{vendors.length}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: '#ecfdf5' }]}>
              <Check size={moderateScale(16)} color="#10b981" />
            </View>
            <View style={styles.statTextWrapper}>
              <Text style={styles.statLabel}>FLEET SUBSCRIPTIONS</Text>
              <Text style={styles.statValue}>Active</Text>
            </View>
          </View>
        </View>

        {/* Controls Row */}
        <View style={styles.controlsRow}>
          <View style={styles.searchInputGroupControls}>
            <Search size={moderateScale(16)} color="#9ca3af" />
            <TextInput 
              style={styles.searchInputControls} 
              placeholder="Search vendor partners..." 
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9ca3af"
            />
          </View>
          <TouchableOpacity style={styles.addVendorBtn} onPress={() => { setModalType('add'); setForm({name: '', phone: '', email: '', address: '', serviceType: '', username: '', password: ''}); setIsModalOpen(true); }}>
            <Plus size={moderateScale(14)} color="#fff" />
            <Text style={styles.addVendorBtnText}>Add Vendor Partner</Text>
          </TouchableOpacity>
        </View>

        {filteredVendors.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No vendors found</Text>
            <Text style={styles.emptyText}>Adjust your search or add a new vendor.</Text>
          </View>
        )}

        {filteredVendors.map(vendor => (
          <View key={vendor._id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.vendorName}>{vendor.name}</Text>
                <Text style={styles.vendorRole}>Service Provider</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => handleOpenEditModal(vendor)} style={styles.actionBtn}>
                  <Edit3 size={moderateScale(16)} color="#3b82f6" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(vendor._id)} style={styles.actionBtn}>
                  <Trash2 size={moderateScale(16)} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.infoRow}>
                <Phone size={moderateScale(14)} color="#6b7280" />
                <Text style={styles.infoText}>{vendor.phone || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Mail size={moderateScale(14)} color="#6b7280" />
                <Text style={styles.infoText}>{vendor.email || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <MapPin size={moderateScale(14)} color="#6b7280" />
                <Text style={styles.infoText}>{vendor.address || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Car size={moderateScale(14)} color="#6b7280" />
                <Text style={styles.infoText}>Services: {vendor.serviceType || 'All'}</Text>
              </View>
            </View>
            
            <View style={styles.cardFooter}>
              <View style={styles.badge}>
                <Check size={moderateScale(12)} color="#059669" />
                <Text style={styles.badgeText}>Active Partner</Text>
              </View>
            </View>
          </View>
        ))}

        <AppFooter />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={handleOpenAddModal}>
        <Plus size={moderateScale(24)} color="#111" />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal visible={isModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{modalType === 'add' ? 'Add New Vendor' : 'Edit Vendor'}</Text>
              <TouchableOpacity onPress={() => setIsModalOpen(false)} style={styles.closeBtn}>
                <X size={moderateScale(20)} color="#111" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.formScroll}>
              
              <Text style={styles.label}>Partner Name</Text>
              <TextInput style={styles.input} value={form.name} onChangeText={t => setForm({...form, name: t})} placeholder="e.g. Apex Cabs" />

              <Text style={styles.label}>Service Category (Select one or more)</Text>
              <View style={styles.checkboxContainer}>
                {categories.length === 0 ? (
                  <Text style={styles.emptyCategoriesText}>No categories found.</Text>
                ) : (
                  categories.map((cat) => {
                    const selectedList = form.serviceType ? form.serviceType.split(',').map(s => s.trim()) : [];
                    const isChecked = selectedList.includes(cat);
                    
                    return (
                      <TouchableOpacity 
                        key={cat} 
                        style={styles.checkboxRow}
                        onPress={() => {
                          let newList;
                          if (!isChecked) {
                            newList = [...selectedList, cat];
                          } else {
                            newList = selectedList.filter(s => s !== cat);
                          }
                          setForm({...form, serviceType: newList.join(', ')});
                        }}
                      >
                        {isChecked ? <CheckSquare size={moderateScale(20)} color="#3b82f6" /> : <Square size={moderateScale(20)} color="#9ca3af" />}
                        <Text style={styles.checkboxText}>{cat}</Text>
                      </TouchableOpacity>
                    )
                  })
                )}
              </View>

              <Text style={styles.label}>Official Email</Text>
              <TextInput style={styles.input} value={form.email} onChangeText={t => setForm({...form, email: t})} keyboardType="email-address" autoCapitalize="none" placeholder="contact@partner.com" />

              <Text style={styles.label}>Contact Phone</Text>
              <TextInput style={styles.input} value={form.phone} onChangeText={t => setForm({...form, phone: t.replace(/\D/g, '').slice(0, 10)})} keyboardType="phone-pad" placeholder="10-digit number" />

              <Text style={styles.label}>Business Address (Optional)</Text>
              <TextInput style={styles.input} value={form.address} onChangeText={t => setForm({...form, address: t})} placeholder="100 Metro Pkwy, Suite 400" />

              <View style={styles.loginDetailsBox}>
                <Text style={styles.loginDetailsTitle}>🔐 Portal Login Details</Text>
                
                <Text style={styles.label}>Username</Text>
                <TextInput style={styles.input} value={form.username} onChangeText={t => setForm({...form, username: t})} autoCapitalize="none" placeholder="e.g. apex_partner" />

                <Text style={styles.label}>Password {modalType === 'edit' ? '(Leave blank to keep current)' : ''}</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput 
                    style={styles.passwordInput} 
                    value={form.password} 
                    onChangeText={t => setForm({...form, password: t})} 
                    secureTextEntry={!showPassword}
                    placeholder="********"
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{padding: scale(8)}}>
                    {showPassword ? <EyeOff size={moderateScale(18)} color="#6b7280" /> : <Eye size={moderateScale(18)} color="#6b7280" />}
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
                <Text style={styles.submitBtnText}>{submitting ? 'Saving...' : 'Create Partner Profile'}</Text>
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
  searchContainer: { padding: scale(16), backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  searchInputGroup: { display: 'none' },
  searchInput: { display: 'none' },
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(80) },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  pageTitle: { display: 'none' },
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
    shadowOffset: { width: 0, height: verticalScale(2) },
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
    marginBottom: verticalScale(20),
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
  addVendorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: scale(16),
    height: verticalScale(45),
    borderRadius: moderateScale(20)
  },
  addVendorBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: moderateScale(14),
    marginLeft: scale(6)
  },
  emptyState: { alignItems: 'center', marginTop: verticalScale(40) },
  emptyTitle: { fontSize: moderateScale(18), fontWeight: '700', color: '#111827' },
  emptyText: { fontSize: moderateScale(14), color: '#6b7280', marginTop: verticalScale(8) },
  card: { backgroundColor: '#ffffff', borderRadius: moderateScale(12), borderWidth: 1, borderColor: '#e5e7eb', marginBottom: verticalScale(16), overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: scale(16), backgroundColor: '#f9fafb', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  vendorName: { fontSize: moderateScale(16), fontWeight: '800', color: '#111827' },
  vendorRole: { fontSize: moderateScale(12), color: '#6b7280', fontWeight: '500', marginTop: verticalScale(2) },
  cardActions: { flexDirection: 'row', gap: scale(12) },
  actionBtn: { padding: scale(4) },
  cardBody: { padding: scale(16), gap: verticalScale(8) },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
  infoText: { fontSize: moderateScale(13), color: '#374151', flex: 1 },
  cardFooter: { paddingHorizontal: scale(16), paddingBottom: scale(16) },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#ecfdf5', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: moderateScale(12), gap: scale(4) },
  badgeText: { fontSize: moderateScale(11), color: '#059669', fontWeight: '700' },
  addBtn: { display: 'none' },
  fab: { position: 'absolute', bottom: verticalScale(80), right: scale(20), backgroundColor: '#fbbf24', width: moderateScale(56), height: moderateScale(56), borderRadius: moderateScale(28), alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: verticalScale(2) }, shadowOpacity: 0.25, shadowRadius: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#ffffff', borderTopLeftRadius: moderateScale(20), borderTopRightRadius: moderateScale(20), maxHeight: '90%', padding: scale(20) },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  modalTitle: { fontSize: moderateScale(20), fontWeight: '800', color: '#111827' },
  closeBtn: { padding: scale(8), backgroundColor: '#f3f4f6', borderRadius: moderateScale(20) },
  formScroll: { paddingBottom: verticalScale(40) },
  sectionTitle: { fontSize: moderateScale(16), fontWeight: '700', color: '#111827', marginTop: verticalScale(16), marginBottom: verticalScale(8), borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingBottom: verticalScale(4) },
  label: { fontSize: moderateScale(13), fontWeight: '700', color: '#4b5563', marginBottom: verticalScale(6), marginTop: verticalScale(12) },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827', backgroundColor: '#ffffff' },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), backgroundColor: '#ffffff' },
  passwordInput: { flex: 1, paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827' },
  submitBtn: { backgroundColor: '#fbbf24', paddingVertical: verticalScale(14), borderRadius: moderateScale(12), alignItems: 'center', marginTop: verticalScale(24) },
  submitBtnText: { color: '#111827', fontWeight: '700', fontSize: moderateScale(15) },
  checkboxContainer: { backgroundColor: '#f9fafb', borderRadius: moderateScale(8), borderWidth: 1, borderColor: '#e5e7eb', padding: scale(12), gap: verticalScale(10) },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
  checkboxText: { fontSize: moderateScale(14), color: '#374151' },
  emptyCategoriesText: { fontSize: moderateScale(13), color: '#9ca3af' },
  loginDetailsBox: { padding: scale(16), backgroundColor: '#f9fafb', borderRadius: moderateScale(12), borderWidth: 1, borderColor: '#e5e7eb', marginTop: verticalScale(16) },
  loginDetailsTitle: { fontSize: moderateScale(14), fontWeight: '700', color: '#111827', marginBottom: verticalScale(4) }
});
