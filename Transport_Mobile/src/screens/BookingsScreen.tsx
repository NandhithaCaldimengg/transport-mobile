import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator, Linking } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { Search, Calendar as CalendarIcon, MapPin, X, ChevronDown, Check, ChevronRight, Car, CheckCircle, Clock } from 'lucide-react-native';
import { API } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';
import { DateTimePickerModal } from '../components/DateTimePickerModal';
import { PlaceAutocomplete } from '../components/PlaceAutocomplete';
import { useGlobalContext } from '../context/GlobalContext';

// Custom Dropdown for Vendor/Driver Modals
const CustomDropdown = ({ label, value, options, onChange }: { label: string, value: string, options: { label: string, value: string }[], onChange: (val: string) => void }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = options.find(o => o.value === value)?.label || value;

  return (
    <View style={styles.dropdownContainer}>
      <Text style={styles.dropdownLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.dropdownButton}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.dropdownButtonText}>{selectedLabel}</Text>
        <ChevronDown size={moderateScale(16)} color="#4b5563" />
      </TouchableOpacity>
      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)} activeOpacity={1}>
          <View style={styles.modalDropdownContent}>
            <ScrollView>
              {options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.modalOption, value === opt.value && styles.modalOptionSelected]}
                  onPress={() => { onChange(opt.value); setModalVisible(false); }}
                >
                  <Text style={[styles.modalOptionText, value === opt.value && styles.modalOptionTextSelected]}>{opt.label}</Text>
                  {value === opt.value && <Check size={moderateScale(16)} color="#3b82f6" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// AddressAutocomplete removed in favor of PlaceAutocomplete from components

export const BookingsScreen = () => {
  const { fetchRules } = useGlobalContext();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateQuery, setDateQuery] = useState('');
  const [userRole, setUserRole] = useState('passenger');
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [emsTenantId, setEmsTenantId] = useState('');
  const [vendors, setVendors] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Booking Modal State
  const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [instructions, setInstructions] = useState('');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookingErrors, setBookingErrors] = useState<any>({});

  // Modals state
  const [forwardingBooking, setForwardingBooking] = useState<any>(null);
  const [selectedVendorId, setSelectedVendorId] = useState('');

  const [rejectingBooking, setRejectingBooking] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [assigningBooking, setAssigningBooking] = useState<any>(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');

  const [driverRejectingBooking, setDriverRejectingBooking] = useState<any>(null);
  const [driverRejectionReason, setDriverRejectionReason] = useState('');

  const [driverAcceptingBooking, setDriverAcceptingBooking] = useState<any>(null);
  const [boardingPoint, setBoardingPoint] = useState('');
  const [droppingPoint, setDroppingPoint] = useState('');

  const [selectedMapBooking, setSelectedMapBooking] = useState<any>(null);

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

  useEffect(() => {
    const loadSession = async () => {
      const userStr = await AsyncStorage.getItem('user');
      let currentRole = 'passenger';
      if (userStr) {
        const u = JSON.parse(userStr);
        currentRole = u.role || await AsyncStorage.getItem('userRole') || 'passenger';
        const rawEmail = u.email || '';
        const sanitizedEmail = (rawEmail !== 'undefined' && rawEmail !== 'null') ? rawEmail : '';
        const rawUserId = u.id || u.vendorId || u.driverId || u._id || '';
        const sanitizedUserId = (rawUserId !== 'undefined' && rawUserId !== 'null') ? rawUserId : '';
        const rawTenantId = u.tenantId || '';
        const sanitizedTenantId = (rawTenantId !== 'undefined' && rawTenantId !== 'null') ? rawTenantId : '';

        setUserId(sanitizedUserId);
        setUserName(u.name || sanitizedEmail || 'Passenger');
        setUserEmail(sanitizedEmail);
        setEmsTenantId(sanitizedTenantId);
      } else {
        currentRole = await AsyncStorage.getItem('userRole') || 'passenger';
      }
      setUserRole(currentRole);
      fetchBookings();
      fetchVendorsAndDrivers();
    };
    loadSession();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API}/bookings?t=${Date.now()}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setBookings(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorsAndDrivers = async () => {
    try {
      const headers = await getAuthHeaders();
      const resV = await fetch(`${API}/vendors?t=${Date.now()}`, { headers });
      if (resV.ok) setVendors(await resV.json());
      const resD = await fetch(`${API}/drivers?t=${Date.now()}`, { headers });
      if (resD.ok) {
        const dataD = await resD.json();
        setDrivers(dataD);
      }
      const resVeh = await fetch(`${API}/vehicles?t=${Date.now()}`, { headers });
      if (resVeh.ok) {
        const dataVeh = await resVeh.json();
        setVehicles(dataVeh);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = async (id: string) => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'No' },
      {
        text: 'Yes', onPress: async () => {
          try {
            const headers = await getAuthHeaders();
            const res = await fetch(`${API}/bookings/${id}/cancel`, { method: 'PUT', headers });
            if (res.ok) {
              fetchBookings();
            } else {
              Alert.alert('Error', 'Failed to cancel booking');
            }
          } catch (e) {
            Alert.alert('Error connecting to server');
          }
        }
      }
    ]);
  };

  // EXECUTIVE
  const openExecutiveForward = (booking: any) => {
    setForwardingBooking(booking);
    const vehicleTypeLower = (booking.vehicleType || '').toLowerCase();
    const matching = vendors.filter((v: any) => {
      if (!v.serviceType) return false;
      const types = v.serviceType.toLowerCase().split(',').map((s: string) => s.trim());
      return types.some((t: string) => t === vehicleTypeLower || vehicleTypeLower.includes(t) || t.includes(vehicleTypeLower));
    });
    if (matching.length > 0) setSelectedVendorId(matching[0]._id);
    else if (vendors.length > 0) setSelectedVendorId(vendors[0]._id);
    else setSelectedVendorId('');
  };

  const submitExecutiveForward = async () => {
    if (!selectedVendorId) return Alert.alert('Select a vendor');
    try {
      setActionLoading(true);
      const res = await fetch(`${API}/bookings/${forwardingBooking._id}/executive-respond`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accepted', vendorId: selectedVendorId })
      });
      if (res.ok) {
        setBookings(prev => prev.map(b => {
          if (b._id === forwardingBooking._id) {
            return { ...b, executiveResponse: 'accepted', assignedVendor: selectedVendorId };
          }
          return b;
        }));
        setForwardingBooking(null);
        fetchBookings();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const submitExecutiveReject = async () => {
    try {
      setActionLoading(true);
      const res = await fetch(`${API}/bookings/${rejectingBooking._id}/executive-respond`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rejected', reason: rejectionReason })
      });
      if (res.ok) {
        setRejectingBooking(null);
        fetchBookings();
      }
    } catch (e) { } finally { setActionLoading(false); }
  };

  // VENDOR
  const openVendorAssign = (booking: any) => {
    setAssigningBooking(booking);
    const vDrivers = drivers.filter((d: any) => {
      const dVendorId = typeof d.vendorId === 'object' ? d.vendorId?._id : d.vendorId;
      return dVendorId === userId;
    });
    if (vDrivers.length > 0) setSelectedDriverId(vDrivers[0]._id);
    else if (drivers.length > 0) setSelectedDriverId(drivers[0]._id);
  };

  const submitVendorAssign = async () => {
    if (!selectedDriverId) return;
    try {
      setActionLoading(true);
      const res = await fetch(`${API}/bookings/${assigningBooking._id}/vendor-assign-driver`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverId: selectedDriverId })
      });
      if (res.ok) {
        setBookings(prev => prev.map(b => {
          if (b._id === assigningBooking._id) {
            return { ...b, assignedDriver: selectedDriverId, driverAcceptance: 'pending' };
          }
          return b;
        }));
        setAssigningBooking(null);
        fetchBookings();
      }
    } catch (e) { } finally { setActionLoading(false); }
  };

  // DRIVER
  const handleDriverAccept = async (bookingId: string) => {
    try {
      setActionLoading(true);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API}/bookings/${bookingId}/respond-assignment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ response: 'accepted' })
      });
      if (res.ok) fetchBookings();
    } catch (e) { } finally { setActionLoading(false); }
  };

  const submitDriverAccept = async () => {
    if (!driverAcceptingBooking) return;
    try {
      setActionLoading(true);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API}/bookings/${driverAcceptingBooking._id}/respond-assignment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          response: 'accepted',
          boardingPoint,
          droppingPoint
        })
      });
      if (res.ok) {
        setBookings(prev => prev.map(b => {
          if (b._id === driverAcceptingBooking._id) {
            return { ...b, driverAcceptance: 'accepted', boardingPoint, droppingPoint };
          }
          return b;
        }));
        setDriverAcceptingBooking(null);
        fetchBookings();
      }
    } catch (e) { } finally { setActionLoading(false); }
  };

  const submitDriverReject = async () => {
    try {
      setActionLoading(true);
      const headers = await getAuthHeaders();
      const res = await fetch(`${API}/bookings/${driverRejectingBooking._id}/respond-assignment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ response: 'rejected', reason: driverRejectionReason })
      });
      if (res.ok) {
        setBookings(prev => prev.map(b => {
          if (b._id === driverRejectingBooking._id) {
            return { ...b, driverAcceptance: 'rejected', driverRejectionReason };
          }
          return b;
        }));
        setDriverRejectingBooking(null);
        fetchBookings();
      }
    } catch (e) { } finally { setActionLoading(false); }
  };

  const handleDriverUpdateStatus = async (bookingId: string, newStatus: string) => {
    try {
      setActionLoading(true);
      const res = await fetch(`${API}/bookings/${bookingId}/driver-update-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setBookings(prev => prev.map(b => {
          if (b._id === bookingId) {
            return { ...b, status: newStatus };
          }
          return b;
        }));
        fetchBookings();
      }
    } catch (e) { } finally { setActionLoading(false); }
  };

  // FILTERING LOGIC
  const isExecutive = ['superadmin', 'organization superadmin', 'organisation superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport_executive', 'transport executive', 'transport coordinator', 'transport_coordinator'].includes(userRole.toLowerCase());
  let filteredBookings = [...bookings];

  if (userRole === 'vendor') {
    filteredBookings = bookings.filter((b: any) => {
      const bVendorId = typeof b.assignedVendor === 'object' ? b.assignedVendor?._id : b.assignedVendor;
      return bVendorId === userId;
    });
  } else if (userRole === 'driver') {
    filteredBookings = bookings.filter((b: any) => {
      const bDriverId = typeof b.assignedDriver === 'object' ? b.assignedDriver?._id : b.assignedDriver;
      return bDriverId === userId;
    });
  } else if (!isExecutive) {
    // Passenger/Employee: show only their own bookings matching name or email
    filteredBookings = bookings.filter((b: any) => {
      const pNameClean = (b.passengerName || '').trim().toLowerCase();
      const pEmailClean = (b.passengerEmail || '').trim().toLowerCase();
      const uNameClean = userName.trim().toLowerCase();
      const uEmailClean = userEmail.trim().toLowerCase();
      return pNameClean === uNameClean || pEmailClean === uEmailClean || pNameClean === uEmailClean;
    });
  }

  filteredBookings = filteredBookings.filter((b: any) => b.status === activeTab);

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filteredBookings = filteredBookings.filter((b: any) =>
      b.pickup?.toLowerCase().includes(q) ||
      b.destination?.toLowerCase().includes(q) ||
      b.passengers?.toString().includes(q)
    );
  }

  if (dateQuery) {
    filteredBookings = filteredBookings.filter((b: any) =>
      new Date(b.date).toLocaleDateString().includes(dateQuery) ||
      new Date(b.date).toLocaleString().includes(dateQuery)
    );
  }

  filteredBookings.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // UTILS
  const getVendorName = (assignedVendor: any) => {
    if (!assignedVendor) return null;
    if (typeof assignedVendor === 'object') return assignedVendor.name;
    return vendors.find((v: any) => v._id === assignedVendor)?.name;
  };
  const getDriverName = (assignedDriver: any) => {
    if (!assignedDriver) return null;
    if (typeof assignedDriver === 'object') return assignedDriver.name;
    return drivers.find((d: any) => d._id === assignedDriver)?.name;
  };
  const vendorDrivers = drivers.filter((d: any) => {
    const dVendorId = typeof d.vendorId === 'object' ? d.vendorId?._id : d.vendorId;
    return dVendorId === userId;
  });

  // BOOKING SUBMISSION
  const submitBooking = async () => {
    const newErrors: any = {};
    if (!departure) newErrors.departure = 'Departure address is required';
    if (!destination) newErrors.destination = 'Destination address is required';
    if (!date) newErrors.date = 'Date is required';
    if (!time) newErrors.time = 'Time is required';
    if (!selectedVehicle) newErrors.selectedVehicle = 'Vehicle category is required';
    if (selectedVehicle && selectedSeat === null) newErrors.selectedSeat = 'Please select a seat';

    if (date && time) {
      const [year, month, day] = date.split('-').map(Number);
      const [hours, minutes] = time.split(':').map(Number);
      const selectedDateTime = new Date(year, month - 1, day, hours, minutes, 0);
      if (selectedDateTime < new Date()) {
        newErrors.time = 'Cannot book a ride in the past';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setBookingErrors(newErrors);
      return;
    }
    setBookingErrors({});

    try {
      setActionLoading(true);
      const [year, month, day] = date.split('-').map(Number);
      const [hours, minutes] = time.split(':').map(Number);
      const selectedDateTime = new Date(year, month - 1, day, hours, minutes, 0);

      const headers = await getAuthHeaders();
      const cleanEmail = (userEmail && userEmail !== 'undefined' && userEmail !== 'null') ? userEmail : '';
      const cleanUserId = (userId && userId !== 'undefined' && userId !== 'null') ? userId : '';
      const cleanTenantId = (emsTenantId && emsTenantId !== 'undefined' && emsTenantId !== 'null') ? emsTenantId : '';

      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pickup: departure,
          destination: destination,
          date: selectedDateTime.toISOString(),
          vehicleType: vehicles.find(v => v._id === selectedVehicle)?.type || 'sedan',
          selectedSeat: `Seat ${selectedSeat}`,
          instructions: instructions,
          passengerName: userEmail || userName,
          passengerEmail: cleanEmail,
          passengerId: cleanUserId,
          passengerRole: userRole,
          emsTenantId: cleanTenantId,
          passengers: 1,
          status: 'upcoming'
        })
      });

      if (res.ok) {
        Alert.alert('Success', 'Ride Booked Successfully!');
        setIsBookingModalVisible(false);
        setDeparture('');
        setDestination('');
        setDate('');
        setTime('');
        setSelectedVehicle('');
        setSelectedSeat(null);
        setInstructions('');
        fetchBookings();
      } else {
        Alert.alert('Error', 'Failed to book ride.');
      }
    } catch (e) {
      Alert.alert('Error', 'Server error while booking.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <WelcomeBanner />

        {/* Promo / Take it easy! */}
        {userRole !== 'vendor' && (
          <View style={styles.promoCard}>
            <Text style={styles.promoTitle}>
              Take it <Text style={styles.promoTitleHighlight}>easy!</Text>
            </Text>
            <Text style={styles.promoDesc}>
              Book, track and manage all your rides effortlessly with onemile.
            </Text>

            <View style={styles.promoActions}>
              <TouchableOpacity
                style={styles.promoBtnPrimary}
                onPress={() => setIsBookingModalVisible(true)}
              >
                <Text style={styles.promoBtnPrimaryText}>Book a Ride Now</Text>
                <ChevronRight size={moderateScale(16)} color="#111" style={{ marginLeft: scale(4) }} />
              </TouchableOpacity>

              <TouchableOpacity onPress={fetchRules}>
                <Text style={styles.promoBtnSecondaryText}>See Rules</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.promoFeatures}>
              <View style={styles.promoFeatureItem}>
                <View style={styles.promoFeatureIcon}><Car size={moderateScale(14)} color="#fbbf24" /></View>
                <Text style={styles.promoFeatureText}>Real-time{'\n'}Tracking</Text>
              </View>
              <View style={styles.promoFeatureItem}>
                <View style={styles.promoFeatureIcon}><CheckCircle size={moderateScale(14)} color="#fbbf24" /></View>
                <Text style={styles.promoFeatureText}>Safe &{'\n'}Reliable</Text>
              </View>
              <View style={styles.promoFeatureItem}>
                <View style={styles.promoFeatureIcon}><Clock size={moderateScale(14)} color="#fbbf24" /></View>
                <Text style={styles.promoFeatureText}>Timely{'\n'}Arrivals</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {['upcoming', 'pickedup', 'completed', 'canceled'].map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.tabActive]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1).replace('ed', 'ed')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputGroup}>
            <Search size={moderateScale(16)} color="#6c757d" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search pickup, destination..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchBookings} />}>
          {filteredBookings.length === 0 && !loading && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No bookings found</Text>
              <Text style={styles.emptyText}>Adjust your filters to see more results.</Text>
            </View>
          )}

          {filteredBookings.map((b: any) => {
            const vName = getVendorName(b.assignedVendor);
            const dName = getDriverName(b.assignedDriver);
            const assignedDriverId = typeof b.assignedDriver === 'object' ? b.assignedDriver?._id : b.assignedDriver;

            return (
              <View key={b._id} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                  <View style={{ flex: 1, paddingRight: scale(10), flexShrink: 1 }}>

                    {/* Vertical Route Timeline */}
                    <View style={styles.routeContainer}>
                      <View style={styles.routeStep}>
                        <View style={styles.timelineColumn}>
                          <View style={[styles.timelineDot, { backgroundColor: '#3b82f6' }]} />
                          <View style={styles.timelineLine} />
                        </View>
                        <View style={styles.routeTextContainer}>
                          <Text style={styles.routeLabel}>DEPARTURE (PICKUP)</Text>
                          <Text style={styles.routeAddressText}>{b.pickup}</Text>
                        </View>
                      </View>

                      <View style={[styles.routeStep, { marginBottom: 0 }]}>
                        <View style={styles.timelineColumn}>
                          <View style={[styles.timelineDot, { backgroundColor: '#10b981' }]} />
                        </View>
                        <View style={styles.routeTextContainer}>
                          <Text style={styles.routeLabel}>DESTINATION (DROP-OFF)</Text>
                          <Text style={styles.routeAddressText}>{b.destination}</Text>
                        </View>
                      </View>
                    </View>

                    <Text style={{ color: '#6b7280', fontSize: moderateScale(12), marginBottom: verticalScale(4), lineHeight: moderateScale(18), flexShrink: 1 }}>
                      <CalendarIcon size={moderateScale(12)} color="#6b7280" style={{ marginRight: scale(4) }} />
                      {new Date(b.date).toLocaleString()}
                    </Text>

                    {/* Unique UI Grid Box for Booking Details */}
                    <View style={styles.gridContainer}>
                      <View style={styles.gridRow}>
                        <View style={[styles.gridCell, styles.gridCellDivider]}>
                          <Text style={styles.gridCellLabel}>Vehicle Type</Text>
                          <Text style={styles.gridCellValue}>{b.vehicleType || 'Standard Cab'}</Text>
                        </View>
                        <View style={styles.gridCell}>
                          <Text style={styles.gridCellLabel}>Passengers</Text>
                          <Text style={styles.gridCellValue}>{b.passengers || 1} Passenger(s)</Text>
                        </View>
                      </View>

                      <View style={(vName || dName) ? styles.gridRow : styles.gridRowLast}>
                        <View style={[styles.gridCell, styles.gridCellDivider]}>
                          <Text style={styles.gridCellLabel}>Payment</Text>
                          <Text style={styles.gridCellValue}>{b.paymentMethod || 'Salary Deduction'}</Text>
                        </View>
                        <View style={styles.gridCell}>
                          <Text style={styles.gridCellLabel}>Seat Designation</Text>
                          <Text style={[styles.gridCellValue, b.selectedSeat ? { color: '#059669', fontWeight: '700' } : null]}>
                            {b.selectedSeat || 'N/A'}
                          </Text>
                        </View>
                      </View>

                      {(vName || dName) && (
                        <View style={styles.gridRowLast}>
                          <View style={[styles.gridCell, dName ? styles.gridCellDivider : null]}>
                            <Text style={styles.gridCellLabel}>Vendor Partner</Text>
                            <Text style={styles.gridCellValue}>{vName || 'Pending Assignment'}</Text>
                          </View>
                          {dName ? (
                            <View style={styles.gridCell}>
                              <Text style={styles.gridCellLabel}>Assigned Driver</Text>
                              <Text style={styles.gridCellValue}>{dName}</Text>
                            </View>
                          ) : (
                            <View style={styles.gridCell}>
                              <Text style={styles.gridCellLabel}>Driver Status</Text>
                              <Text style={[styles.gridCellValue, { color: '#b45309', fontWeight: '700' }]}>Awaiting Assign</Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>

                    {b.executiveResponse === 'rejected' && b.executiveRejectionReason && (
                      <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(4), marginTop: verticalScale(6) }}>
                        <Text style={{ fontSize: moderateScale(11), color: '#dc2626' }}>❌ Rejection Reason: {b.executiveRejectionReason}</Text>
                      </View>
                    )}
                    {b.driverAcceptance === 'rejected' && b.driverRejectionReason && (
                      <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(4), marginTop: verticalScale(6) }}>
                        <Text style={{ fontSize: moderateScale(11), color: '#dc2626' }}>🚫 Driver Declined: {b.driverRejectionReason}</Text>
                      </View>
                    )}

                    {assignedDriverId && b.driverAcceptance === 'pending' && (
                      <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(4), marginTop: verticalScale(6), alignSelf: 'flex-start' }}>
                        <Text style={{ fontSize: moderateScale(11), color: '#92400e', fontWeight: '700' }}>⏳ Awaiting Driver Acceptance</Text>
                      </View>
                    )}
                    {assignedDriverId && b.driverAcceptance === 'accepted' && b.status !== 'completed' && b.status !== 'pickedup' && (
                      <View style={{ backgroundColor: '#d1fae5', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(4), marginTop: verticalScale(6), alignSelf: 'flex-start' }}>
                        <Text style={{ fontSize: moderateScale(11), color: '#065f46', fontWeight: '700' }}>✅ Driver Confirmed</Text>
                      </View>
                    )}
                  </View>

                  <View style={{ alignItems: 'flex-end', flexShrink: 0, maxWidth: '40%' }}>
                    <Text style={{ fontWeight: '700', fontSize: moderateScale(16), color: '#10b981', marginBottom: verticalScale(8), textAlign: 'right' }}>
                      {b.price ? `₹${b.price}` : '₹25'}
                    </Text>

                    {b.status === 'upcoming' && b.executiveResponse === 'pending' && !isExecutive && (
                      <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(8), marginBottom: verticalScale(8) }}>
                        <Text style={{ fontSize: moderateScale(10), color: '#92400e', fontWeight: '700', textAlign: 'center' }}>Pending Approval</Text>
                      </View>
                    )}
                    {b.status === 'upcoming' && b.executiveResponse === 'accepted' && !assignedDriverId && userRole !== 'vendor' && !isExecutive && (
                      <View style={{ backgroundColor: '#dbeafe', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(8), marginBottom: verticalScale(8) }}>
                        <Text style={{ fontSize: moderateScale(10), color: '#1e40af', fontWeight: '700', textAlign: 'center' }}>Waiting for Driver</Text>
                      </View>
                    )}

                    <View style={styles.actionsContainer}>
                      {['passenger', 'employee'].includes(userRole.toLowerCase()) && b.status === 'upcoming' && (
                        <TouchableOpacity style={[styles.btn, styles.btnDanger, { paddingHorizontal: scale(12) }]} onPress={() => handleCancel(b._id)}>
                          <Text style={styles.btnDangerText}>Cancel Booking</Text>
                        </TouchableOpacity>
                      )}

                      {isExecutive && b.status === 'upcoming' && b.executiveResponse === 'pending' && (
                        <View style={{ gap: verticalScale(6), width: '100%' }}>
                          <TouchableOpacity style={[styles.btn, styles.btnPrimary, { backgroundColor: '#10b981' }]} onPress={() => openExecutiveForward(b)}>
                            <Text style={[styles.btnPrimaryText, { color: 'white', textAlign: 'center' }]}>✓ Accept & Forward</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.btn, styles.btnDanger]} onPress={() => { setRejectingBooking(b); setRejectionReason(''); }}>
                            <Text style={[styles.btnDangerText, { textAlign: 'center' }]}>✗ Reject</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {isExecutive && b.status === 'upcoming' && b.executiveResponse === 'accepted' && (
                        <View style={{ alignItems: 'flex-end', width: '100%' }}>
                          <View style={{ backgroundColor: '#d1fae5', paddingHorizontal: scale(8), paddingVertical: verticalScale(4), borderRadius: scale(8) }}>
                            <Text style={{ fontSize: moderateScale(10), color: '#065f46', fontWeight: '700', textAlign: 'center' }}>✅ Forwarded to Vendor</Text>
                          </View>
                        </View>
                      )}

                      {userRole === 'vendor' && b.status === 'upcoming' && (
                        <View style={{ gap: verticalScale(6), width: '100%' }}>
                          {b.executiveResponse === 'accepted' && !assignedDriverId && (
                            <TouchableOpacity style={[styles.btn, styles.btnPrimary, { backgroundColor: '#3b82f6', width: '100%' }]} onPress={() => openVendorAssign(b)}>
                              <Text style={[styles.btnPrimaryText, { color: 'white', textAlign: 'center' }]}>Assign Driver</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}

                      {userRole === 'driver' && b.driverAcceptance === 'pending' && assignedDriverId && (
                        <View style={{ gap: verticalScale(6), width: '100%' }}>
                          <TouchableOpacity style={[styles.btn, styles.btnPrimary, { backgroundColor: '#10b981' }]} onPress={() => { setDriverAcceptingBooking(b); setBoardingPoint(''); setDroppingPoint(''); }} disabled={actionLoading}>
                            <Text style={[styles.btnPrimaryText, { color: 'white', textAlign: 'center' }]}>✓ Accept Trip</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.btn, styles.btnDanger]} onPress={() => { setDriverRejectingBooking(b); setDriverRejectionReason(''); }} disabled={actionLoading}>
                            <Text style={[styles.btnDangerText, { textAlign: 'center' }]}>X Decline Trip</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {userRole === 'driver' && b.status === 'upcoming' && b.driverAcceptance === 'accepted' && (
                        <View style={{ gap: verticalScale(6), width: '100%' }}>
                          <TouchableOpacity style={[styles.btn, styles.btnPrimary, { backgroundColor: '#10b981', width: '100%' }]} onPress={() => handleDriverUpdateStatus(b._id, 'pickedup')} disabled={actionLoading}>
                            <Text style={[styles.btnPrimaryText, { color: 'white', textAlign: 'center' }]}>🚗 Start Ride (Pickup)</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.btn, styles.btnDanger]} onPress={() => { setDriverRejectingBooking(b); setDriverRejectionReason(''); }} disabled={actionLoading}>
                            <Text style={[styles.btnDangerText, { textAlign: 'center' }]}>X Cancel Trip</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {userRole === 'driver' && b.status === 'pickedup' && (
                        <TouchableOpacity style={[styles.btn, styles.btnPrimary, { backgroundColor: '#fbbf24', width: '100%' }]} onPress={() => handleDriverUpdateStatus(b._id, 'completed')} disabled={actionLoading}>
                          <Text style={[styles.btnPrimaryText, { textAlign: 'center' }]}>✅ Complete Ride</Text>
                        </TouchableOpacity>
                      )}

                      {b.status === 'completed' && (
                        <View style={{ backgroundColor: '#d1fae5', paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(8) }}>
                          <Text style={{ fontSize: moderateScale(12), color: '#065f46', fontWeight: '700', textAlign: 'center' }}>Completed</Text>
                        </View>
                      )}

                      {b.status === 'canceled' && (
                        <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(8) }}>
                          <Text style={{ fontSize: moderateScale(12), color: '#991b1b', fontWeight: '700', textAlign: 'center' }}>Canceled</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* MODALS */}
        {/* Exec Forward */}
        <Modal visible={!!forwardingBooking} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(12) }}>
                <Text style={styles.modalTitle}>Forward Booking to Vendor</Text>
                <TouchableOpacity onPress={() => setForwardingBooking(null)}>
                  <X size={moderateScale(20)} color="#6b7280" />
                </TouchableOpacity>
              </View>

              <View style={{ backgroundColor: '#f9fafb', padding: scale(12), borderRadius: scale(8), marginBottom: verticalScale(12) }}>
                <Text style={{ fontSize: moderateScale(13), color: '#374151', marginBottom: verticalScale(4) }}>
                  <Text style={{ fontWeight: '700' }}>Booking: </Text>{forwardingBooking?.bookingId || 'N/A'}
                </Text>
                <Text style={{ fontSize: moderateScale(13), color: '#374151', marginBottom: verticalScale(4) }}>
                  <Text style={{ fontWeight: '700' }}>Vehicle: </Text>{forwardingBooking?.vehicleType || 'N/A'}
                </Text>
                <Text style={{ fontSize: moderateScale(13), color: '#374151' }}>
                  <Text style={{ fontWeight: '700' }}>Route: </Text>{forwardingBooking?.pickup} <Text style={{ color: '#9ca3af' }}>→</Text> {forwardingBooking?.destination}
                </Text>
              </View>

              <Text style={styles.modalSubtitle}>Select the vendor partner who provides <Text style={{ fontWeight: '700', color: '#111' }}>{forwardingBooking?.vehicleType}</Text> service:</Text>

              <CustomDropdown
                label=""
                value={selectedVendorId}
                onChange={setSelectedVendorId}
                options={(() => {
                  if (!forwardingBooking) return [];
                  const vehicleTypeLower = (forwardingBooking.vehicleType || '').toLowerCase();
                  const matching = vendors.filter((v: any) => {
                    if (!v.serviceType) return false;
                    const types = v.serviceType.toLowerCase().split(',').map((s: string) => s.trim());
                    return types.some((t: string) => t === vehicleTypeLower || vehicleTypeLower.includes(t) || t.includes(vehicleTypeLower));
                  });
                  const listToUse = matching.length > 0 ? matching : vendors;
                  return listToUse.map((v: any) => ({ label: `${v.name} (${v.serviceType})`, value: v._id }));
                })()}
              />

              {(() => {
                if (!forwardingBooking) return null;
                const vehicleTypeLower = (forwardingBooking.vehicleType || '').toLowerCase();
                const matching = vendors.filter((v: any) => {
                  if (!v.serviceType) return false;
                  const types = v.serviceType.toLowerCase().split(',').map((s: string) => s.trim());
                  return types.some((t: string) => t === vehicleTypeLower || vehicleTypeLower.includes(t) || t.includes(vehicleTypeLower));
                });
                if (matching.length === 0 && vendors.length > 0) {
                  return (
                    <Text style={{ fontSize: moderateScale(11), color: '#f59e0b', marginTop: verticalScale(4), marginBottom: verticalScale(8) }}>
                      ⚠️ No vendors found for "{forwardingBooking.vehicleType}". Showing all vendors.
                    </Text>
                  );
                }
                return null;
              })()}

              <View style={[styles.modalActions, { marginTop: verticalScale(8) }]}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setForwardingBooking(null)}><Text style={{ color: '#374151', fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtnSubmit, { backgroundColor: '#10b981' }]} onPress={submitExecutiveForward} disabled={actionLoading || vendors.length === 0}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>{actionLoading ? 'Forwarding...' : 'Forward Trip'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Exec Reject */}
        <Modal visible={!!rejectingBooking} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Reject Booking</Text>
              <TextInput style={styles.textArea} multiline placeholder="Reason..." value={rejectionReason} onChangeText={setRejectionReason} />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setRejectingBooking(null)}><Text>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.modalBtnDanger} onPress={submitExecutiveReject}><Text style={{ color: '#fff' }}>Reject</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Vendor Assign */}
        <Modal visible={!!assigningBooking} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Assign Driver</Text>
              <CustomDropdown
                label="Select Driver"
                value={selectedDriverId}
                onChange={setSelectedDriverId}
                options={vendorDrivers.map((d: any) => ({ label: d.name, value: d._id }))}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setAssigningBooking(null)}><Text>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.modalBtnSubmit} onPress={submitVendorAssign}><Text style={{ color: '#fff' }}>Assign</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Driver Reject */}
        <Modal visible={!!driverRejectingBooking} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Reject Assignment</Text>
              <TextInput style={styles.textArea} multiline placeholder="Reason..." value={driverRejectionReason} onChangeText={setDriverRejectionReason} />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setDriverRejectingBooking(null)}><Text>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.modalBtnDanger} onPress={submitDriverReject}><Text style={{ color: '#fff' }}>Reject</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Driver Accept with Boarding & Dropping Points */}
        <Modal visible={!!driverAcceptingBooking} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, { marginBottom: verticalScale(4) }]}>Accept Ride Assignment</Text>
              <Text style={{ fontSize: moderateScale(12), color: '#6b7280', marginBottom: verticalScale(16) }}>
                Optionally specify exact boarding & drop-off locations for the passenger.
              </Text>

              <Text style={{ fontSize: moderateScale(12), fontWeight: '700', color: '#374151', marginBottom: verticalScale(6) }}>Boarding Point (Optional)</Text>
              <TextInput
                style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), paddingHorizontal: scale(12), height: verticalScale(44), marginBottom: verticalScale(16), backgroundColor: '#ffffff', color: '#111827', fontSize: moderateScale(13) }}
                placeholder="e.g. Gate 2, Pickup Bay A, Main Lobby"
                placeholderTextColor="#9ca3af"
                value={boardingPoint}
                onChangeText={setBoardingPoint}
              />

              <Text style={{ fontSize: moderateScale(12), fontWeight: '700', color: '#374151', marginBottom: verticalScale(6) }}>Dropping Point (Optional)</Text>
              <TextInput
                style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), paddingHorizontal: scale(12), height: verticalScale(44), marginBottom: verticalScale(20), backgroundColor: '#ffffff', color: '#111827', fontSize: moderateScale(13) }}
                placeholder="e.g. Terminal 1, Building B Entrance"
                placeholderTextColor="#9ca3af"
                value={droppingPoint}
                onChangeText={setDroppingPoint}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setDriverAcceptingBooking(null)}>
                  <Text style={{ fontWeight: '600', color: '#374151' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtnSubmit, { backgroundColor: '#10b981' }]} onPress={submitDriverAccept} disabled={actionLoading}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>{actionLoading ? 'Accepting...' : 'Confirm & Accept'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Booking Modal */}
        <Modal visible={isBookingModalVisible} transparent animationType="slide">
          <View style={styles.bookingOverlay}>
            <View style={styles.bookingModalContent}>
              <View style={styles.bookingHeaderRow}>
                <Text style={styles.bookingTitle}>Book Your Ride</Text>
                <TouchableOpacity onPress={() => setIsBookingModalVisible(false)} style={styles.closeButton}>
                  <X size={moderateScale(20)} color="#111" />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.bookingFormScroll} keyboardShouldPersistTaps="handled">

                <Text style={styles.inputLabel}>Departure Address</Text>
                <View style={{ zIndex: 9999, elevation: 9999 }}>
                  <PlaceAutocomplete
                    placeholder="e.g. W Hotel, 45 King St"
                    value={departure}
                    onChangeText={(t: string) => { setDeparture(t); setBookingErrors({ ...bookingErrors, departure: '' }); }}
                  />
                </View>
                {bookingErrors.departure && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: verticalScale(4), marginBottom: verticalScale(8) }}>{bookingErrors.departure}</Text>}

                <Text style={styles.inputLabel}>Destination Address</Text>
                <View style={{ zIndex: 9998, elevation: 9998 }}>
                  <PlaceAutocomplete
                    placeholder="e.g. Airport Terminal 1"
                    value={destination}
                    onChangeText={(t: string) => { setDestination(t); setBookingErrors({ ...bookingErrors, destination: '' }); }}
                  />
                </View>
                {bookingErrors.destination && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: verticalScale(4), marginBottom: verticalScale(8) }}>{bookingErrors.destination}</Text>}

                <DateTimePickerModal
                  label="Date"
                  value={date}
                  onChange={(d: string) => { setDate(d); setBookingErrors({ ...bookingErrors, date: '' }); }}
                  mode="date"
                  minimumDate={new Date()}
                />
                {bookingErrors.date && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: -8, marginBottom: verticalScale(8) }}>{bookingErrors.date}</Text>}

                <DateTimePickerModal
                  label="Time"
                  value={time}
                  onChange={(t: string) => { setTime(t); setBookingErrors({ ...bookingErrors, time: '' }); }}
                  mode="time"
                  minimumDate={date === (new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(new Date().getDate()).padStart(2, '0')) ? new Date() : undefined}
                />
                {bookingErrors.time && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: -8, marginBottom: verticalScale(8) }}>{bookingErrors.time}</Text>}

                <CustomDropdown
                  label="Vehicle Category"
                  value={selectedVehicle}
                  onChange={(v: string) => { setSelectedVehicle(v); setBookingErrors({ ...bookingErrors, selectedVehicle: '' }); }}
                  options={vehicles.map((v: any) => ({ label: `${v.name} (${v.category})`, value: v._id }))}
                />
                {bookingErrors.selectedVehicle && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: -8, marginBottom: verticalScale(8) }}>{bookingErrors.selectedVehicle}</Text>}

                {selectedVehicle && (
                  <>
                    <Text style={styles.inputLabel}>Select Seat</Text>
                    <View style={styles.seatGrid}>
                      {Array.from({ length: Number(vehicles.find(v => v._id === selectedVehicle)?.seats || vehicles.find(v => v._id === selectedVehicle)?.capacity || 8) }).map((_, i) => (
                        <TouchableOpacity
                          key={i}
                          style={[styles.seatBtn, selectedSeat === i + 1 && styles.seatBtnSelected]}
                          onPress={() => { setSelectedSeat(i + 1); setBookingErrors({ ...bookingErrors, selectedSeat: '' }); }}
                        >
                          <Car size={moderateScale(20)} color={selectedSeat === i + 1 ? '#3b82f6' : '#9ca3af'} />
                          <Text style={[styles.seatText, selectedSeat === i + 1 && styles.seatTextSelected]}>Seat {i + 1}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {bookingErrors.selectedSeat && <Text style={{ color: '#ef4444', fontSize: moderateScale(12), marginTop: verticalScale(4), marginBottom: verticalScale(8) }}>{bookingErrors.selectedSeat}</Text>}
                  </>
                )}

                <Text style={styles.inputLabel}>Special Instructions / Requirements (Optional)</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  placeholder="e.g. Wheelchair access, pet friendly..."
                  value={instructions}
                  onChangeText={setInstructions}
                />

                <TouchableOpacity
                  style={[styles.btnPrimary, { marginTop: verticalScale(20), paddingVertical: verticalScale(14) }]}
                  onPress={submitBooking}
                  disabled={actionLoading}
                >
                  <Text style={[styles.btnPrimaryText, { fontSize: moderateScale(16), textAlign: 'center' }]}>
                    {actionLoading ? 'Booking...' : 'Confirm Booking'}
                  </Text>
                </TouchableOpacity>

              </ScrollView>
            </View>
          </View>
        </Modal>

      </ScrollView>

      {/* MAP MODAL */}
      <Modal visible={!!selectedMapBooking} animationType="slide" transparent={true} onRequestClose={() => setSelectedMapBooking(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: scale(16) }}>
          <View style={{ backgroundColor: 'white', borderRadius: scale(12), overflow: 'hidden', maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: scale(16), borderBottomWidth: 1, borderBottomColor: '#e5e7eb' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MapPin size={moderateScale(20)} color="#374151" />
                <Text style={{ fontSize: moderateScale(16), fontWeight: '700', marginLeft: scale(8) }}>Route Map</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedMapBooking(null)}>
                <X size={moderateScale(20)} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: scale(16) }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f9fafb', padding: scale(16), borderRadius: scale(8), marginBottom: verticalScale(16) }}>
                <View style={{ flex: 1, paddingRight: scale(8) }}>
                  <Text style={{ fontSize: moderateScale(12), color: '#6b7280', fontWeight: '700' }}>From</Text>
                  <Text style={{ fontSize: moderateScale(14), color: '#374151', marginTop: verticalScale(4) }}>{selectedMapBooking?.pickup}</Text>
                </View>
                <View style={{ flex: 1, paddingLeft: scale(8), alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: moderateScale(12), color: '#6b7280', fontWeight: '700' }}>To</Text>
                  <Text style={{ fontSize: moderateScale(14), color: '#374151', marginTop: verticalScale(4), textAlign: 'right' }}>{selectedMapBooking?.destination}</Text>
                </View>
              </View>

              <View style={{ height: verticalScale(200), backgroundColor: '#e5e7eb', borderRadius: scale(8), justifyContent: 'center', alignItems: 'center', marginBottom: verticalScale(16) }}>
                <Text style={{ color: '#6b7280', fontWeight: '500' }}>Map view requires Maps SDK</Text>
                <TouchableOpacity style={{ marginTop: verticalScale(12), backgroundColor: '#3b82f6', paddingHorizontal: scale(16), paddingVertical: verticalScale(8), borderRadius: scale(8) }} onPress={() => {
                  if (selectedMapBooking) {
                    const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(selectedMapBooking.pickup)}&destination=${encodeURIComponent(selectedMapBooking.destination)}`;
                    Linking.openURL(url).catch(() => Alert.alert('Error', 'Could not open map'));
                  }
                }}>
                  <Text style={{ color: 'white', fontWeight: '700' }}>Open in Google Maps</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingBottom: verticalScale(16) }}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ fontSize: moderateScale(12), color: '#6b7280', fontWeight: '700' }}>Estimated Distance</Text>
                  <Text style={{ fontSize: moderateScale(16), fontWeight: '700', marginTop: verticalScale(4) }}>~10 km</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ fontSize: moderateScale(12), color: '#6b7280', fontWeight: '700' }}>Estimated Time</Text>
                  <Text style={{ fontSize: moderateScale(16), fontWeight: '700', marginTop: verticalScale(4) }}>~30 mins</Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  promoCard: { backgroundColor: '#000000', borderRadius: moderateScale(16), padding: moderateScale(20), margin: scale(16), borderWidth: 1, borderColor: '#1f2937' },
  promoTitle: { fontSize: moderateScale(24), fontWeight: '800', color: '#ffffff', marginBottom: verticalScale(8) },
  promoTitleHighlight: { color: '#fbbf24' },
  promoDesc: { fontSize: moderateScale(13), color: '#9ca3af', lineHeight: moderateScale(20), marginBottom: verticalScale(20) },
  promoActions: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(24), flexWrap: 'wrap', gap: scale(16) },
  promoBtnPrimary: { backgroundColor: '#fbbf24', paddingVertical: verticalScale(10), paddingHorizontal: scale(20), borderRadius: moderateScale(24), flexDirection: 'row', alignItems: 'center' },
  promoBtnPrimaryText: { color: '#111827', fontWeight: '700', fontSize: moderateScale(13) },
  promoBtnSecondaryText: { color: '#fbbf24', fontWeight: '700', fontSize: moderateScale(13), textDecorationLine: 'underline' },
  promoFeatures: { flexDirection: 'row', alignItems: 'center', gap: scale(16), flexWrap: 'wrap' },
  promoFeatureItem: { flexDirection: 'row', alignItems: 'center', gap: scale(6) },
  promoFeatureIcon: { width: moderateScale(28), height: moderateScale(28), backgroundColor: '#1f2937', borderRadius: moderateScale(8), alignItems: 'center', justifyContent: 'center' },
  promoFeatureText: { color: '#9ca3af', fontSize: moderateScale(10), lineHeight: moderateScale(14) },
  tabsContainer: { backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tabsScroll: { paddingHorizontal: scale(16), flexDirection: 'row', alignItems: 'center' },
  tab: { paddingVertical: verticalScale(14), paddingHorizontal: scale(16), borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#fbbf24' },
  tabText: { fontSize: moderateScale(14), fontWeight: '600', color: '#6b7280' },
  tabTextActive: { color: '#fbbf24', fontWeight: '700' },
  searchContainer: { padding: scale(16) },
  searchInputGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), paddingHorizontal: scale(12) },
  searchInput: { flex: 1, paddingVertical: verticalScale(10), paddingHorizontal: scale(8), fontSize: moderateScale(14), color: '#111827' },
  content: { padding: scale(16), paddingBottom: verticalScale(40) },
  emptyState: { alignItems: 'center', marginTop: verticalScale(40) },
  emptyTitle: { fontSize: moderateScale(18), fontWeight: '700', color: '#111827' },
  emptyText: { fontSize: moderateScale(14), color: '#6b7280', marginTop: verticalScale(8) },
  card: { backgroundColor: '#ffffff', borderRadius: scale(12), borderWidth: 1, borderColor: '#e5e7eb', padding: scale(16), marginBottom: verticalScale(16) },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(12) },
  routeText: { fontSize: moderateScale(15), fontWeight: '700', color: '#111827' },
  dateText: { fontSize: moderateScale(12), color: '#9ca3af', fontWeight: '600' },
  cardBody: { backgroundColor: '#f3f4f6', borderRadius: scale(8), padding: scale(12), marginBottom: verticalScale(12) },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: verticalScale(6) },
  detailLabel: { fontSize: moderateScale(13), color: '#6b7280', fontWeight: '600' },
  detailValue: { fontSize: moderateScale(13), color: '#111827', fontWeight: '700' },
  statusBadge: { backgroundColor: '#d1fae5', color: '#059669', fontSize: moderateScale(10), fontWeight: '800', paddingHorizontal: scale(6), paddingVertical: verticalScale(2), borderRadius: scale(4) },
  actionsContainer: { flexDirection: 'row', justifyContent: 'flex-end', gap: scale(8) },
  btn: { paddingHorizontal: scale(16), paddingVertical: verticalScale(8), borderRadius: scale(6), justifyContent: 'center', alignItems: 'center' },
  btnPrimary: { backgroundColor: '#fbbf24' },
  btnPrimaryText: { color: '#111', fontWeight: '700', fontSize: moderateScale(13) },
  btnCancel: { backgroundColor: '#f3f4f6', borderWidth: 1, borderColor: '#e5e7eb' },
  btnCancelText: { color: '#374151', fontWeight: '700', fontSize: moderateScale(13) },
  btnDanger: { backgroundColor: '#fee2e2' },
  btnDangerText: { color: '#dc2626', fontWeight: '700', fontSize: moderateScale(13) },
  dropdownContainer: { marginBottom: verticalScale(12) },
  dropdownLabel: { fontSize: moderateScale(12), fontWeight: '700', color: '#6b7280', marginBottom: verticalScale(4) },
  dropdownButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(12), backgroundColor: '#ffffff' },
  dropdownButtonText: { fontSize: moderateScale(13), fontWeight: '700', color: '#111827' },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: scale(20), backgroundColor: 'rgba(0,0,0,0.5)' },
  modalDropdownContent: { backgroundColor: '#ffffff', borderRadius: scale(12), maxHeight: '60%', padding: scale(8), width: '90%', alignSelf: 'center' },
  modalOption: { flexDirection: 'row', justifyContent: 'space-between', padding: scale(12), borderRadius: scale(8) },
  modalOptionSelected: { backgroundColor: '#eff6ff' },
  modalOptionText: { fontSize: moderateScale(14), color: '#4b5563', fontWeight: '500' },
  modalOptionTextSelected: { color: '#3b82f6', fontWeight: '700' },
  modalContent: { backgroundColor: '#ffffff', borderRadius: scale(12), padding: scale(20) },
  modalTitle: { fontSize: moderateScale(18), fontWeight: '800', color: '#111827', marginBottom: verticalScale(8) },
  modalSubtitle: { fontSize: moderateScale(14), color: '#6b7280', marginBottom: verticalScale(16) },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: scale(12), marginTop: verticalScale(16) },
  modalBtnCancel: { paddingHorizontal: scale(16), paddingVertical: verticalScale(10), borderRadius: scale(8), backgroundColor: '#f3f4f6' },
  modalBtnSubmit: { paddingHorizontal: scale(16), paddingVertical: verticalScale(10), borderRadius: scale(8), backgroundColor: '#3b82f6' },
  modalBtnDanger: { paddingHorizontal: scale(16), paddingVertical: verticalScale(10), borderRadius: scale(8), backgroundColor: '#ef4444' },
  textArea: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(12), height: verticalScale(100), textAlignVertical: 'top' },
  bookingOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  bookingModalContent: { backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%', padding: scale(20) },
  bookingHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(20) },
  bookingTitle: { fontSize: moderateScale(24), fontWeight: '800', color: '#111827' },
  closeButton: { padding: scale(8), backgroundColor: '#f3f4f6', borderRadius: scale(20) },
  bookingFormScroll: { paddingBottom: verticalScale(40) },
  inputLabel: { fontSize: moderateScale(13), fontWeight: '700', color: '#374151', marginBottom: verticalScale(8), marginTop: verticalScale(12) },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), paddingHorizontal: scale(12), backgroundColor: '#ffffff' },
  textInput: { flex: 1, paddingVertical: verticalScale(12), paddingHorizontal: scale(8), fontSize: moderateScale(14), color: '#111827' },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scale(10), marginBottom: verticalScale(12), borderWidth: 1, borderColor: '#e5e7eb', borderRadius: scale(8), padding: scale(16), backgroundColor: '#fafafa' },
  seatBtn: { width: '22%', aspectRatio: 1, borderWidth: 1, borderColor: '#d1d5db', borderRadius: scale(8), alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  seatBtnSelected: { borderColor: '#3b82f6', backgroundColor: '#eff6ff', borderWidth: 2 },
  seatText: { fontSize: moderateScale(10), fontWeight: '600', color: '#4b5563', marginTop: verticalScale(4) },
  seatTextSelected: { color: '#3b82f6' },
  gridContainer: {
    marginTop: verticalScale(10),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: scale(8),
    backgroundColor: '#fafafa',
  },
  gridRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  gridRowLast: {
    flexDirection: 'row',
    borderBottomWidth: 0,
  },
  gridCell: {
    flex: 1,
    padding: scale(8),
  },
  gridCellDivider: {
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  gridCellLabel: {
    fontSize: moderateScale(9),
    color: '#6b7280',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: verticalScale(2),
  },
  gridCellValue: {
    fontSize: moderateScale(11),
    color: '#1f2937',
    fontWeight: '700',
  },
  routeContainer: {
    backgroundColor: '#f9fafb',
    borderRadius: scale(8),
    padding: scale(12),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: verticalScale(10),
    marginTop: verticalScale(6),
  },
  routeStep: {
    flexDirection: 'row',
    marginBottom: verticalScale(12),
  },
  timelineColumn: {
    alignItems: 'center',
    marginRight: scale(10),
    width: scale(16),
  },
  timelineDot: {
    width: moderateScale(10),
    height: moderateScale(10),
    borderRadius: moderateScale(5),
    marginTop: verticalScale(4),
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: '#d1d5db',
    marginTop: verticalScale(4),
    marginBottom: verticalScale(-4),
  },
  routeTextContainer: {
    flex: 1,
  },
  routeLabel: {
    fontSize: moderateScale(8),
    color: '#6b7280',
    fontWeight: '700',
    marginBottom: verticalScale(2),
  },
  routeAddressText: {
    fontSize: moderateScale(12),
    color: '#1f2937',
    fontWeight: '600',
    lineHeight: moderateScale(16),
  },
});
