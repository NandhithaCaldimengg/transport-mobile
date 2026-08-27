import React, { createContext, useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { X } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { PlaceAutocomplete } from '../components/PlaceAutocomplete';
import { DateTimePickerModal } from '../components/DateTimePickerModal';

interface GlobalContextProps {
  isBookingOpen: boolean;
  showRulesModal: boolean;
  openBookingModal: (vehicleName?: string) => void;
  closeBookingModal: () => void;
  fetchRules: () => void;
  closeRulesModal: () => void;
}

const GlobalContext = createContext<GlobalContextProps | undefined>(undefined);

export const useGlobalContext = () => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error('useGlobalContext must be used within a GlobalProvider');
  }
  return context;
};

export const GlobalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userRole, setUserRole] = useState('passenger');
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [rules, setRules] = useState<any[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);

  const [fleetVehicles, setFleetVehicles] = useState<any[]>([]);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [successBooking, setSuccessBooking] = useState<any>(null);

  const [bookingDetails, setBookingDetails] = useState({
    departure: '',
    destination: '',
    dateTime: '',
    members: '1',
    category: '',
    notes: '',
  });
  const [bookingErrors, setBookingErrors] = useState<any>({});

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

  const fetchRules = async () => {
    setLoadingRules(true);
    setShowRulesModal(true);
    try {
      const tenant = await AsyncStorage.getItem('tenant');
      const headers: any = {};
      if (tenant) headers['x-tenant-id'] = tenant;

      const res = await fetch(`${API}/configurations`, { headers });
      if (res.ok) {
        const data = await res.json();
        const activeRules = (data.rules || []).filter((r: any) => r.active !== false);
        setRules(activeRules);
      }
    } catch (e) {
      console.error('Error fetching rules:', e);
    } finally {
      setLoadingRules(false);
    }
  };

  const closeRulesModal = () => setShowRulesModal(false);

  const [restrictedVehicle, setRestrictedVehicle] = useState<string | null>(null);

  const openBookingModal = async (vehicleName?: string) => {
    try {
      const res = await fetch(`${API}/vehicles`);
      if (res.ok) {
        const data = await res.json();
        const vehicles = Array.isArray(data) ? data : [];
        setFleetVehicles(vehicles);
        if (vehicleName) {
          setRestrictedVehicle(vehicleName);
          setBookingDetails(prev => ({ ...prev, category: vehicleName }));
        } else if (vehicles.length > 0) {
          setRestrictedVehicle(null);
          setBookingDetails(prev => ({ ...prev, category: vehicles[0].name }));
        }
      }
    } catch (e) {
      console.error('Failed to fetch fleet:', e);
    }
    setIsBookingOpen(true);
  };

  const closeBookingModal = () => {
    setIsBookingOpen(false);
    setBookingDetails({ departure: '', destination: '', dateTime: '', members: '1', category: '', notes: '' });
    setFleetVehicles([]);
    setSelectedSeats([]);
    setBookedSeats([]);
    setSuccessBooking(null);
    setRestrictedVehicle(null);
  };

  useEffect(() => {
    const category = bookingDetails.category || (fleetVehicles[0]?.name || '');
    if (category && isBookingOpen) {
      const dateParam = bookingDetails.dateTime ? `&date=${encodeURIComponent(bookingDetails.dateTime)}` : '';
      fetch(`${API}/bookings/booked-seats?vehicleType=${encodeURIComponent(category)}${dateParam}`)
        .then(res => res.json())
        .then(data => {
          setBookedSeats(Array.isArray(data) ? data : []);
          setSelectedSeats([]);
        })
        .catch(err => console.error(err));
    }
  }, [bookingDetails.category, bookingDetails.dateTime, fleetVehicles, isBookingOpen]);

  const handleBookingSubmit = async () => {
    let newErrors: any = {};
    if (!bookingDetails.departure) newErrors.departure = 'Departure address is required';
    if (!bookingDetails.destination) newErrors.destination = 'Destination address is required';
    if (!bookingDetails.dateTime) newErrors.dateTime = 'Date & Time is required';

    const activeCat = bookingDetails.category || (fleetVehicles[0]?.name || '');
    const selectedVehicleObj = fleetVehicles.find(v => v.name === activeCat);
    const totalVehicleSeats = selectedVehicleObj?.seats || 4;
    const availableSeatsCount = totalVehicleSeats - bookedSeats.length;
    const requestedSeats = bookingDetails.members === '5+' ? 5 : parseInt(bookingDetails.members) || 1;

    if (requestedSeats > availableSeatsCount) {
      newErrors.members = `Only ${availableSeatsCount} seat(s) available.`;
    }

    if (selectedSeats.length !== requestedSeats) {
      newErrors.seats = `Please select exactly ${requestedSeats} seat(s).`;
    }

    if (Object.keys(newErrors).length > 0) {
      setBookingErrors(newErrors);
      return;
    }
    setBookingErrors({});

    // Removed redundant Alert validations as they are handled by inline errors

    try {
      const stored = await AsyncStorage.getItem('user');
      const tenant = await AsyncStorage.getItem('tenant');
      const token = await AsyncStorage.getItem('token');
      const u = stored ? JSON.parse(stored) : {};

      const passengerName = u.name || u.email || 'Employee';
      const passengerEmail = (u.email && u.email !== 'undefined' && u.email !== 'null') ? u.email : '';
      const passengerId = (u.id || u.vendorId || u.driverId || u._id || '');
      const emsTenantId = u.tenantId || tenant || '';

      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (emsTenantId) headers['x-tenant-id'] = emsTenantId;

      const response = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pickup: bookingDetails.departure,
          destination: bookingDetails.destination,
          passengers: requestedSeats,
          date: bookingDetails.dateTime ? new Date(bookingDetails.dateTime) : new Date(),
          vehicleType: activeCat,
          price: 25,
          paymentMethod: 'Salary Deduction',
          passengerName: passengerName,
          passengerEmail: passengerEmail,
          passengerId: passengerId,
          emsTenantId: emsTenantId,
          selectedSeat: selectedSeats.join(', ')
        })
      });

      if (!response.ok) throw new Error('Failed to create booking');
      const data = await response.json();
      setSuccessBooking(data);
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error booking ride', err.message);
    }
  };

  return (
    <GlobalContext.Provider value={{
      isBookingOpen,
      showRulesModal,
      openBookingModal,
      closeBookingModal,
      fetchRules,
      closeRulesModal
    }}>
      {children}

      {/* Global Rules Modal */}
      <Modal visible={showRulesModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.rulesModalContent}>
            <TouchableOpacity onPress={closeRulesModal} style={styles.closeBtn}>
              <X size={20} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.rulesModalTitle}>📋 Transport Rules & Regulations</Text>
            <Text style={styles.rulesModalDesc}>These rules are configured in the configurations portal and apply to all transport bookings.</Text>
            
            {loadingRules ? (
              <ActivityIndicator color="#fbbf24" style={{ marginTop: verticalScale(20) }} />
            ) : rules.length > 0 ? (
              <ScrollView style={{ maxHeight: verticalScale(300) }}>
                {rules.map((rule, idx) => (
                  <View key={idx} style={styles.ruleItem}>
                    <View style={styles.ruleHeader}>
                      <Text style={styles.ruleTitle}>{rule.title}</Text>
                      {rule.category && <Text style={styles.ruleCategory}>{rule.category}</Text>}
                    </View>
                    <Text style={styles.ruleDesc}>{rule.description}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={{ color: '#9ca3af', textAlign: 'center', marginTop: verticalScale(20) }}>No rules and regulations configured.</Text>
            )}
          </View>
        </View>
      </Modal>

      {/* Global Booking Modal */}
      <Modal visible={isBookingOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.bookingModalContent}>
            <TouchableOpacity onPress={closeBookingModal} style={styles.closeBtnLight}>
              <X size={20} color="#4b5563" />
            </TouchableOpacity>

            {successBooking ? (
              <View style={styles.successContainer}>
                <Text style={{ fontSize: moderateScale(48), textAlign: 'center' }}>🎉</Text>
                <Text style={styles.successTitle}>Ride Booked Successfully!</Text>
                <Text style={styles.successDesc}>
                  Your transfer from {successBooking.pickup} to {successBooking.destination} has been scheduled.
                </Text>
                <View style={styles.successDetailsBox}>
                  <Text style={styles.successDetailText}>Booking ID: {successBooking.bookingId}</Text>
                  {successBooking.selectedSeat && (
                    <Text style={styles.successDetailText}>Seat: {successBooking.selectedSeat}</Text>
                  )}
                </View>
                <TouchableOpacity style={styles.viewBookingsBtn} onPress={closeBookingModal}>
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>Close</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.modalTitle}>Book Your Ride</Text>
                
                <View style={[styles.inputGroup, { zIndex: 9999, elevation: 9999 }]}>
                  <Text style={styles.label}>Departure Address</Text>
                  <PlaceAutocomplete 
                    placeholder="e.g. W Hotel, 45 King St"
                    value={bookingDetails.departure}
                    onChangeText={t => { setBookingDetails({...bookingDetails, departure: t}); setBookingErrors({...bookingErrors, departure: ''}); }}
                  />
                  {bookingErrors.departure && <Text style={{color: '#ef4444', fontSize: 12, marginTop: 4}}>{bookingErrors.departure}</Text>}
                </View>

                <View style={[styles.inputGroup, { zIndex: 9998, elevation: 9998 }]}>
                  <Text style={styles.label}>Destination Address</Text>
                  <PlaceAutocomplete 
                    placeholder="e.g. Airport Terminal 1"
                    value={bookingDetails.destination}
                    onChangeText={t => { setBookingDetails({...bookingDetails, destination: t}); setBookingErrors({...bookingErrors, destination: ''}); }}
                  />
                  {bookingErrors.destination && <Text style={{color: '#ef4444', fontSize: 12, marginTop: 4}}>{bookingErrors.destination}</Text>}
                </View>

                <DateTimePickerModal 
                  label="Date & Time (YYYY-MM-DD HH:MM)"
                  value={bookingDetails.dateTime}
                  onChange={t => { setBookingDetails({...bookingDetails, dateTime: t}); setBookingErrors({...bookingErrors, dateTime: ''}); }}
                  minimumDate={new Date()}
                />
                {bookingErrors.dateTime && <Text style={{color: '#ef4444', fontSize: 12, marginTop: -8, marginBottom: 8}}>{bookingErrors.dateTime}</Text>}
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Members</Text>
                  <TextInput 
                    style={[styles.input, bookingErrors.members && { borderColor: '#ef4444' }]} 
                    placeholder="Number of passengers"
                    keyboardType="number-pad"
                    value={bookingDetails.members}
                    onChangeText={t => { setBookingDetails({...bookingDetails, members: t}); setBookingErrors({...bookingErrors, members: '', seats: ''}); }}
                  />
                  {bookingErrors.members && <Text style={{color: '#ef4444', fontSize: 12, marginTop: 4}}>{bookingErrors.members}</Text>}
                </View>

                {fleetVehicles.length > 0 && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Vehicle Category</Text>
                    <View style={styles.categoryBtns}>
                      {fleetVehicles.filter(v => !restrictedVehicle || v.name === restrictedVehicle).map(v => (
                        <TouchableOpacity 
                          key={v._id} 
                          style={[styles.categoryBtn, bookingDetails.category === v.name && styles.categoryBtnActive]}
                          onPress={() => !restrictedVehicle && setBookingDetails({...bookingDetails, category: v.name})}
                        >
                          <Text style={[styles.categoryBtnText, bookingDetails.category === v.name && styles.categoryBtnTextActive]}>
                            {v.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {fleetVehicles.length > 0 && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Select Seat</Text>
                    <View style={styles.seatGrid}>
                      {(() => {
                        const activeCat = bookingDetails.category || (fleetVehicles[0]?.name || '');
                        const selectedVehicleObj = fleetVehicles.find(v => v.name === activeCat);
                        const seatCount = selectedVehicleObj?.seats || 4;
                        const seats = Array.from({ length: seatCount }, (_, i) => `Seat ${i + 1}`);
                        
                        return seats.map(seat => {
                          const isBooked = bookedSeats.includes(seat);
                          const isSelected = selectedSeats.includes(seat);
                          return (
                            <TouchableOpacity
                              key={seat}
                              disabled={isBooked}
                              style={[
                                styles.seatBtn,
                                isSelected && styles.seatBtnSelected,
                                isBooked && styles.seatBtnBooked
                              ]}
                              onPress={() => {
                                const maxSeats = bookingDetails.members === '5+' ? 5 : parseInt(bookingDetails.members) || 1;
                                if (isSelected) {
                                  setSelectedSeats(prev => prev.filter(s => s !== seat));
                                } else {
                                  if (selectedSeats.length >= maxSeats) {
                                    Alert.alert('Notice', `You can only select up to ${maxSeats} seat(s).`);
                                    return;
                                  }
                                  setSelectedSeats(prev => [...prev, seat]);
                                  setBookingErrors((prev: any) => ({...prev, seats: ''}));
                                }
                              }}
                            >
                              <Text style={[
                                styles.seatText,
                                isSelected && styles.seatTextSelected,
                                isBooked && styles.seatTextBooked
                              ]}>{seat}</Text>
                            </TouchableOpacity>
                          )
                        });
                      })()}
                    </View>
                    {bookingErrors.seats && <Text style={{color: '#ef4444', fontSize: 12, marginTop: 4}}>{bookingErrors.seats}</Text>}
                  </View>
                )}

                <TouchableOpacity style={styles.submitBtn} onPress={handleBookingSubmit}>
                  <Text style={styles.submitBtnText}>Confirm Booking</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </GlobalContext.Provider>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(16)
  },
  rulesModalContent: {
    backgroundColor: '#1f2937',
    borderRadius: moderateScale(16),
    padding: scale(20),
    width: '100%',
    maxHeight: '80%'
  },
  closeBtn: {
    position: 'absolute',
    top: scale(16),
    right: scale(16),
    zIndex: 10,
    backgroundColor: '#374151',
    padding: scale(6),
    borderRadius: 20
  },
  rulesModalTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#fbbf24',
    marginBottom: verticalScale(8)
  },
  rulesModalDesc: {
    fontSize: moderateScale(12),
    color: '#9ca3af',
    marginBottom: verticalScale(16)
  },
  ruleItem: {
    backgroundColor: '#2d3748',
    padding: scale(12),
    borderRadius: moderateScale(10),
    borderLeftWidth: 3,
    borderLeftColor: '#fbbf24',
    marginBottom: verticalScale(12)
  },
  ruleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(4)
  },
  ruleTitle: {
    color: '#fbbf24',
    fontWeight: '700',
    fontSize: moderateScale(14)
  },
  ruleCategory: {
    color: '#a0aec0',
    backgroundColor: '#1a202c',
    fontSize: moderateScale(10),
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  ruleDesc: {
    color: '#e2e8f0',
    fontSize: moderateScale(12)
  },
  bookingModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(24),
    padding: scale(20),
    width: '100%',
    maxHeight: '90%'
  },
  closeBtnLight: {
    position: 'absolute',
    top: scale(16),
    right: scale(16),
    zIndex: 10,
    backgroundColor: '#f3f4f6',
    padding: scale(6),
    borderRadius: 20
  },
  modalTitle: {
    fontSize: moderateScale(22),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(16),
    marginTop: verticalScale(10)
  },
  inputGroup: {
    marginBottom: verticalScale(12)
  },
  label: {
    fontSize: moderateScale(12),
    fontWeight: '700',
    color: '#374151',
    marginBottom: verticalScale(4)
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(10),
    padding: scale(12),
    fontSize: moderateScale(14),
    color: '#111'
  },
  categoryBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8)
  },
  categoryBtn: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb'
  },
  categoryBtnActive: {
    borderColor: '#fbbf24',
    backgroundColor: '#fffbeb'
  },
  categoryBtnText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: moderateScale(13)
  },
  categoryBtnTextActive: {
    color: '#b45309'
  },
  seatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
    backgroundColor: '#f9fafb',
    padding: scale(12),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    borderColor: '#e5e7eb'
  },
  seatBtn: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff'
  },
  seatBtnSelected: {
    borderColor: '#fbbf24',
    backgroundColor: '#fbbf24'
  },
  seatBtnBooked: {
    borderColor: '#e5e7eb',
    backgroundColor: '#fee2e2'
  },
  seatText: {
    fontWeight: '700',
    fontSize: moderateScale(12),
    color: '#111827'
  },
  seatTextSelected: {
    color: '#111827'
  },
  seatTextBooked: {
    color: '#dc2626'
  },
  submitBtn: {
    backgroundColor: '#fbbf24',
    padding: scale(16),
    borderRadius: moderateScale(24),
    alignItems: 'center',
    marginTop: verticalScale(16)
  },
  submitBtnText: {
    color: '#111',
    fontWeight: '800',
    fontSize: moderateScale(16)
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(24)
  },
  successTitle: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    color: '#111',
    marginTop: verticalScale(12),
    marginBottom: verticalScale(6)
  },
  successDesc: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: verticalScale(16)
  },
  successDetailsBox: {
    backgroundColor: '#f9fafb',
    padding: scale(16),
    borderRadius: moderateScale(12),
    width: '100%',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: verticalScale(16)
  },
  successDetailText: {
    fontSize: moderateScale(14),
    color: '#374151',
    marginBottom: verticalScale(4),
    fontWeight: '600'
  },
  viewBookingsBtn: {
    backgroundColor: '#111',
    paddingHorizontal: scale(32),
    paddingVertical: verticalScale(12),
    borderRadius: moderateScale(8)
  }
});
