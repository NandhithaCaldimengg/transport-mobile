import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert, Image } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Plus, Trash2, Car, X, ChevronDown } from 'lucide-react-native';
import { API } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';
import { useGlobalContext } from '../context/GlobalContext';

const DEFAULT_CATEGORIES = ['Cabs', 'Shuttles', 'Buses', 'Other'];

export const FleetScreen = () => {
  const { openBookingModal } = useGlobalContext();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [userRole, setUserRole] = useState('passenger');
  const [userId, setUserId] = useState('');

  const canManageFleet = userRole.toLowerCase().trim() === 'vendor';

  // Modal State
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    name: '',
    category: 'Cabs',
    seats: '',
    luggage: '',
    price: '',
    plateNumber: '',
    image: '',
    description: ''
  });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const loadSession = async () => {
    const user = await AsyncStorage.getItem('user');
    if (user) {
      const u = JSON.parse(user);
      const role = u.role ? u.role.toLowerCase() : 'passenger';
      setUserRole(role);

      let vId = '';
      if (role === 'vendor') {
        vId = u.vendorId || u.id;
      } else if (role === 'driver') {
        vId = u.vendorId;
      }
      setUserId(vId || '');
    }
  };

  const getAuthHeaders = async () => {
    const authStorage = await AsyncStorage.getItem('user');
    const authHeaders: any = { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    };
    if (authStorage) {
      const u = JSON.parse(authStorage);
      if (u.token) authHeaders['Authorization'] = `Bearer ${u.token}`;
      if (u.tenantId) authHeaders['x-tenant-id'] = u.tenantId;
    }
    const tenant = await AsyncStorage.getItem('tenant');
    if (tenant) {
      authHeaders['x-tenant-id'] = tenant;
    }
    return authHeaders;
  };

  const fetchVehicles = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const isVendorOrDriver = userRole === 'vendor' || userRole === 'driver';
      const url = `${API}/vehicles?t=${Date.now()}${isVendorOrDriver && userId ? `&vendorId=${userId}` : ''}`;
      const headers = await getAuthHeaders();
      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setVehicles(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const isVendorOrDriver = userRole === 'vendor' || userRole === 'driver';
      const url = `${API}/vehicle-categories${isVendorOrDriver && userId ? `?vendorId=${userId}` : ''}`;
      const headers = await getAuthHeaders();
      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setCategories(data.map((c: any) => typeof c === 'string' ? c : c.name || c.category || String(c)));
        } else if (data.categories && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    if (userRole) {
      fetchVehicles();
      fetchCategories();
    }
  }, [userRole, userId]);

  const handleDelete = (id: string) => {
    Alert.alert('Delete Vehicle', 'Are you sure you want to remove this vehicle?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          // Optimistically update the UI by removing the deleted vehicle instantly
          setVehicles(prev => prev.filter(v => v._id !== id));
          try {
            const headers = await getAuthHeaders();
            const res = await fetch(`${API}/vehicles/${id}`, { 
              method: 'DELETE',
              headers
            });
            if (res.ok) {
              fetchVehicles(false); // background sync
            } else {
              Alert.alert('Error', 'Failed to delete vehicle');
              fetchVehicles(false); // revert / sync
            }
          } catch (e) {
            Alert.alert('Error', 'Failed to delete vehicle');
            fetchVehicles(false); // revert / sync
          }
        }
      }
    ]);
  };

  const isPlateNumberValid = (plate: string) => {
    if (!plate) return true;
    const regex = /^[A-Z]{2}\s?[0-9]{2}\s?[A-Z]{1,2}\s?[0-9]{4}$/i;
    return regex.test(plate.trim());
  };

  const handleAddVehicle = async () => {
    if (!newVehicle.name || !newVehicle.category || !newVehicle.seats) {
      return Alert.alert('Error', 'Please fill in name, category, and seats.');
    }
    if (newVehicle.plateNumber && !isPlateNumberValid(newVehicle.plateNumber)) {
      return Alert.alert('Error', 'Invalid plate number format. Example: MH 01 AB 1234');
    }
    try {
      setActionLoading(true);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API}/vehicles`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...newVehicle,
          seats: Number(newVehicle.seats) || 4,
          luggage: Number(newVehicle.luggage) || 2,
          price: Number(newVehicle.price) || 0,
          vendorId: userRole === 'vendor' ? userId : null
        })
      });
      if (res.ok) {
        Alert.alert('Success', 'Vehicle added successfully!');
        setIsModalVisible(false);
        setNewVehicle({ name: '', category: categories[0] || 'Cabs', seats: '', luggage: '', price: '', plateNumber: '', image: '', description: '' });
        fetchVehicles(false); // background sync, no spinner
      } else {
        Alert.alert('Error', 'Failed to add vehicle');
      }
    } catch (e) {
      Alert.alert('Error', 'Server error');
    } finally {
      setActionLoading(false);
    }
  };

  const vehiclesByCategory = (() => {
    const result: { category: string; items: any[] }[] = [];
    const knownCats = new Set(categories.map(c => c.toLowerCase()));

    categories.forEach(cat => {
      const items = vehicles.filter(v => v.category?.toLowerCase() === cat.toLowerCase());
      if (items.length > 0) result.push({ category: cat, items });
    });

    const others = vehicles.filter(v => !v.category || !knownCats.has(v.category.toLowerCase()));
    if (others.length > 0) {
      result.push({ category: 'Other', items: others });
    }

    return result;
  })();

  return (
    <View style={styles.container}>
      <Header />
      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchVehicles} />}>
        <WelcomeBanner />

        <View style={styles.headerRow}>
          <Text style={styles.pageTitle}>Fleet Management</Text>
        </View>

        {vehicles.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Car size={moderateScale(48)} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No vehicles found</Text>
            <Text style={styles.emptyText}>Add some vehicles to your fleet to get started.</Text>
          </View>
        )}

        {vehiclesByCategory.map((group, idx) => (
          <View key={idx} style={styles.categorySection}>
            <Text style={styles.categoryTitle}>{group.category}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
              {group.items.map(v => (
                <View key={v._id} style={styles.vehicleCard}>
                  {canManageFleet && !v._id.startsWith('s') && (
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(v._id)}>
                      <Trash2 size={moderateScale(14)} color="#fff" />
                    </TouchableOpacity>
                  )}

                  <View style={styles.imageContainer}>
                    {v.image ? (
                      <Image source={{ uri: v.image }} style={styles.vehicleImage} />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Car size={moderateScale(32)} color="#9ca3af" />
                      </View>
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.vehicleName} numberOfLines={1}>{v.name}</Text>
                    <Text style={styles.vehicleMeta}>{v.seats} Seats • {v.luggage} Luggage</Text>
                    <Text style={styles.vehicleMeta}>Plate: {v.plateNumber || 'MH 01 AB 1234'}</Text>

                    {v.price > 0 && (
                      <Text style={styles.priceText}>₹{v.price} / ride</Text>
                    )}

                    <Text style={styles.descText} numberOfLines={2}>{v.description}</Text>

                    <TouchableOpacity
                      style={styles.bookNowBtn}
                      onPress={() => openBookingModal(v.name)}
                    >
                      <Text style={styles.bookNowText}>Book Now</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        ))}

        <AppFooter />
      </ScrollView>

      {/* FAB */}
      {canManageFleet && (
        <TouchableOpacity style={styles.fab} onPress={() => setIsModalVisible(true)}>
          <Plus size={moderateScale(24)} color="#111" />
        </TouchableOpacity>
      )}

      {/* Add Vehicle Modal */}
      <Modal visible={isModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Vehicle</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)} style={styles.closeBtn}>
                <X size={moderateScale(20)} color="#111" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.formScroll}>

              <Text style={styles.label}>Category <Text style={styles.requiredStar}>*</Text></Text>
              <TouchableOpacity 
                style={styles.dropdownSelect} 
                onPress={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                <Text style={styles.dropdownSelectText}>{newVehicle.category || 'Select Category'}</Text>
                <ChevronDown size={moderateScale(18)} color="#4b5563" />
              </TouchableOpacity>
              
              {isDropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {categories.map(c => (
                    <TouchableOpacity 
                      key={c} 
                      style={styles.dropdownItem} 
                      onPress={() => {
                        setNewVehicle({ ...newVehicle, category: c });
                        setIsDropdownOpen(false);
                      }}
                    >
                      <Text style={styles.dropdownItemText}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.label}>Vehicle Name <Text style={styles.requiredStar}>*</Text></Text>
              <TextInput style={styles.input} placeholderTextColor="#9ca3af" placeholder="e.g. Toyota Camry / Shuttle Bus" value={newVehicle.name} onChangeText={t => setNewVehicle({ ...newVehicle, name: t })} />

              <View style={{ flexDirection: 'row', gap: scale(12) }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Total Seats</Text>
                  <TextInput style={styles.input} placeholderTextColor="#9ca3af" placeholder="4" keyboardType="numeric" value={newVehicle.seats} onChangeText={t => setNewVehicle({ ...newVehicle, seats: t })} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Luggage Capacity</Text>
                  <TextInput style={styles.input} placeholderTextColor="#9ca3af" placeholder="2" keyboardType="numeric" value={newVehicle.luggage} onChangeText={t => setNewVehicle({ ...newVehicle, luggage: t })} />
                </View>
              </View>

              <Text style={styles.label}>Plate Number</Text>
              <TextInput style={styles.input} placeholderTextColor="#9ca3af" placeholder="MH 01 AB 1234" value={newVehicle.plateNumber} onChangeText={t => setNewVehicle({ ...newVehicle, plateNumber: t })} />
              {newVehicle.plateNumber.length > 0 && !isPlateNumberValid(newVehicle.plateNumber) && (
                <Text style={{ color: '#ef4444', fontSize: moderateScale(11), marginTop: verticalScale(4) }}>
                  Invalid plate number format (e.g. MH 01 AB 1234)
                </Text>
              )}

              <Text style={styles.label}>Image URL</Text>
              <TextInput style={styles.input} placeholderTextColor="#9ca3af" placeholder="https://..." value={newVehicle.image} onChangeText={t => setNewVehicle({ ...newVehicle, image: t })} />

              <Text style={styles.label}>Description</Text>
              <TextInput style={styles.textArea} multiline placeholderTextColor="#9ca3af" placeholder="Brief description of the vehicle..." value={newVehicle.description} onChangeText={t => setNewVehicle({ ...newVehicle, description: t })} />

              <TouchableOpacity style={styles.submitBtnDark} onPress={handleAddVehicle} disabled={actionLoading}>
                <Text style={styles.submitBtnTextDark}>{actionLoading ? 'Saving...' : '+ Add Vehicle'}</Text>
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
  scrollContent: { padding: scale(16), paddingBottom: verticalScale(80) },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(20) },
  pageTitle: { fontSize: moderateScale(24), fontWeight: '800', color: '#111827' },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: verticalScale(60), padding: scale(20) },
  emptyTitle: { fontSize: moderateScale(18), fontWeight: '700', color: '#111827', marginTop: verticalScale(16) },
  emptyText: { fontSize: moderateScale(14), color: '#6b7280', marginTop: verticalScale(8), textAlign: 'center' },
  categorySection: { marginBottom: verticalScale(32) },
  categoryTitle: { fontSize: moderateScale(20), fontWeight: '700', color: '#2563eb', marginBottom: verticalScale(12), borderBottomWidth: 2, borderBottomColor: '#e5e7eb', paddingBottom: verticalScale(8) },
  horizontalScroll: { gap: scale(16), paddingBottom: verticalScale(8) },
  vehicleCard: { width: scale(240), backgroundColor: '#ffffff', borderRadius: moderateScale(12), borderWidth: 1, borderColor: '#e5e7eb', overflow: 'hidden' },
  deleteBtn: { position: 'absolute', top: verticalScale(8), right: scale(8), zIndex: 10, backgroundColor: '#ef4444', width: moderateScale(28), height: moderateScale(28), borderRadius: moderateScale(14), alignItems: 'center', justifyContent: 'center', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: verticalScale(2) }, shadowOpacity: 0.2, shadowRadius: 3 },
  imageContainer: { height: verticalScale(120), width: '100%', backgroundColor: '#f3f4f6' },
  vehicleImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardBody: { padding: scale(12) },
  vehicleName: { fontSize: moderateScale(16), fontWeight: '700', color: '#111827', marginBottom: verticalScale(4) },
  vehicleMeta: { fontSize: moderateScale(12), color: '#6b7280', marginBottom: verticalScale(2) },
  priceText: { fontSize: moderateScale(14), fontWeight: '800', color: '#059669', marginTop: verticalScale(4), marginBottom: verticalScale(8) },
  descText: { fontSize: moderateScale(12), color: '#9ca3af', lineHeight: moderateScale(16) },
  fab: { position: 'absolute', bottom: verticalScale(80), right: scale(20), backgroundColor: '#fbbf24', width: moderateScale(56), height: moderateScale(56), borderRadius: moderateScale(28), alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: verticalScale(2) }, shadowOpacity: 0.25, shadowRadius: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#ffffff', borderTopLeftRadius: moderateScale(20), borderTopRightRadius: moderateScale(20), maxHeight: '90%', padding: scale(20) },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(20) },
  modalTitle: { fontSize: moderateScale(20), fontWeight: '800', color: '#111827' },
  closeBtn: { padding: scale(8), backgroundColor: '#f3f4f6', borderRadius: moderateScale(20) },
  formScroll: { paddingBottom: verticalScale(40) },
  label: { fontSize: moderateScale(13), fontWeight: '700', color: '#374151', marginBottom: verticalScale(6), marginTop: verticalScale(12) },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827', backgroundColor: '#ffffff' },
  textArea: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: moderateScale(8), paddingHorizontal: scale(12), paddingVertical: verticalScale(10), fontSize: moderateScale(14), color: '#111827', backgroundColor: '#ffffff', height: verticalScale(80), textAlignVertical: 'top' },
  categoryPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: scale(8) },
  catBtn: { paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: moderateScale(16), borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f9fafb' },
  catBtnActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  catBtnText: { fontSize: moderateScale(12), color: '#4b5563', fontWeight: '600' },
  catBtnTextActive: { color: '#3b82f6', fontWeight: '700' },
  submitBtn: { backgroundColor: '#fbbf24', paddingVertical: verticalScale(14), borderRadius: moderateScale(12), alignItems: 'center', marginTop: verticalScale(24) },
  submitBtnText: { color: '#111827', fontWeight: '700', fontSize: moderateScale(15) },
  bookNowBtn: { marginTop: verticalScale(8), backgroundColor: '#111827', paddingVertical: verticalScale(8), borderRadius: moderateScale(6), flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  bookNowText: { color: '#ffffff', fontWeight: '700', fontSize: moderateScale(12), marginRight: scale(4) },
  requiredStar: {
    color: '#ef4444',
  },
  dropdownSelect: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(8),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    backgroundColor: '#ffffff',
    marginBottom: verticalScale(8),
  },
  dropdownSelectText: {
    fontSize: moderateScale(14),
    color: '#111827',
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(8),
    backgroundColor: '#ffffff',
    marginTop: verticalScale(-4),
    marginBottom: verticalScale(12),
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(1) },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  dropdownItem: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownItemText: {
    fontSize: moderateScale(14),
    color: '#374151',
  },
  submitBtnDark: {
    backgroundColor: '#111827',
    paddingVertical: verticalScale(14),
    borderRadius: moderateScale(8),
    alignItems: 'center',
    marginTop: verticalScale(24),
  },
  submitBtnTextDark: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: moderateScale(15),
  }
});
