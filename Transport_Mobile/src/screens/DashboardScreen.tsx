import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert, Share, ActivityIndicator } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import {
  Users, Car, CreditCard, Calendar, Download, SlidersHorizontal,
  ChevronDown, Check, Clock, User, Briefcase, LayoutDashboard, ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertCircle
} from 'lucide-react-native';
import { API } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { WelcomeBanner } from '../components/WelcomeBanner';
import { useNavigation } from '@react-navigation/native';
import { DeviceEventEmitter } from 'react-native';
// @ts-ignore
import RNFS from 'react-native-fs';
// @ts-ignore
import FileViewer from 'react-native-file-viewer';
// @ts-ignore
import RNShare from 'react-native-share';
// @ts-ignore
import { jsPDF } from 'jspdf/dist/jspdf.es.min.js';
// Custom Dropdown Component for React Native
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
          <View style={styles.modalContent}>
            <ScrollView>
              {options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.modalOption, value === opt.value && styles.modalOptionSelected]}
                  onPress={() => {
                    onChange(opt.value);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, value === opt.value && styles.modalOptionTextSelected]}>
                    {opt.label}
                  </Text>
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

// Custom Native DatePicker Modal (Simple Calendar)
const DatePickerModal = ({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();

  const handlePrevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const handleNextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const handleSelectDate = (day: number) => {
    const selectedDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    // Format to YYYY-MM-DD
    const dateStr = selectedDate.getFullYear() + '-' +
      String(selectedDate.getMonth() + 1).padStart(2, '0') + '-' +
      String(selectedDate.getDate()).padStart(2, '0');
    onChange(dateStr);
    setModalVisible(false);
  };

  const renderCalendar = () => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const isSelected = value === `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push(
        <TouchableOpacity
          key={i}
          style={[styles.calendarDay, isSelected && styles.calendarDaySelected]}
          onPress={() => handleSelectDate(i)}
        >
          <Text style={[styles.calendarDayText, isSelected && styles.calendarDayTextSelected]}>{i}</Text>
        </TouchableOpacity>
      );
    }
    return days;
  };

  return (
    <View style={styles.dropdownContainer}>
      <Text style={styles.dropdownLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.dropdownButton}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.dropdownButtonText}>{value ? value : "Select Date"}</Text>
        <CalendarIcon size={moderateScale(16)} color="#4b5563" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)} activeOpacity={1}>
          <TouchableOpacity activeOpacity={1} style={styles.calendarModalContent}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.calendarNavBtn}><ChevronLeft size={moderateScale(20)} color="#111827" /></TouchableOpacity>
              <Text style={styles.calendarTitle}>
                {currentMonth.toLocaleString('default', { month: 'long' })} {currentMonth.getFullYear()}
              </Text>
              <TouchableOpacity onPress={handleNextMonth} style={styles.calendarNavBtn}><ChevronRight size={moderateScale(20)} color="#111827" /></TouchableOpacity>
            </View>
            <View style={styles.calendarGrid}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <Text key={d} style={styles.calendarWeekday}>{d}</Text>
              ))}
              {renderCalendar()}
            </View>
            <TouchableOpacity style={styles.calendarClearBtn} onPress={() => { onChange(''); setModalVisible(false); }}>
              <Text style={styles.calendarClearText}>Clear Date</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};


export const DashboardScreen = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userName, setUserName] = useState('User');
  const [userRole, setUserRole] = useState('passenger');

  // Filter States
  const [viewTab, setViewTab] = useState('bookings');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [vehicleFilter, setVehicleFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [hasAccess, setHasAccess] = useState(true);
  const [vendorAccess, setVendorAccess] = useState(false);
  const [fleetAccess, setFleetAccess] = useState(false);
  const navigation = useNavigation<any>();

  useEffect(() => {
    const loadUserAndCheckAccess = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        let name = parsed.name || parsed.username || 'User';
        if (name.includes('@')) name = name.split('@')[0];
        setUserName(name.charAt(0).toUpperCase() + name.slice(1));

        const r = parsed.role || 'passenger';
        setUserRole(r);

        const rl = r.toLowerCase().trim();
        const isAdmin = ['superadmin', 'organization superadmin', 'organisation superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport coordinator', 'transport_coordinator'].includes(rl);

        if (isAdmin) {
          setHasAccess(true);
          setVendorAccess(true);
          setFleetAccess(true);
          return;
        }

        const roleToType = (role: string) => {
          if (!role) return 'employee';
          const rlt = role.toLowerCase().trim();
          if (rlt === 'vendor') return 'vendor';
          if (rlt === 'driver') return 'driver';
          if (rlt === 'transport_executive' || rlt === 'transport executive') return 'transport_executive';
          return 'employee';
        };
        const userType = roleToType(r);

        let dashVis = userType === 'vendor' ? false : true;
        let vendVis = false; // vendors module default is false for most
        let fleetVis = userType === 'vendor' ? true : false; // fleet default true for vendors, false for employees/drivers

        try {
          const storedPrefs = await AsyncStorage.getItem(`mobile_app_prefs_${userType}`);
          if (storedPrefs) {
            const prefs = JSON.parse(storedPrefs);
            if (Array.isArray(prefs)) {
              const dPref = prefs.find((p: any) => p.id === 'dashboard');
              if (dPref) dashVis = typeof dPref.visible === 'string' ? dPref.visible === 'true' : Boolean(dPref.visible);
              const vPref = prefs.find((p: any) => p.id === 'vendors');
              if (vPref) vendVis = typeof vPref.visible === 'string' ? vPref.visible === 'true' : Boolean(vPref.visible);
              const fPref = prefs.find((p: any) => p.id === 'fleet');
              if (fPref) fleetVis = typeof fPref.visible === 'string' ? fPref.visible === 'true' : Boolean(fPref.visible);
            } else {
              if (prefs['dashboard'] !== undefined) {
                dashVis = typeof prefs['dashboard'].visible === 'string' ? prefs['dashboard'].visible === 'true' : Boolean(prefs['dashboard'].visible);
              }
              if (prefs['vendors'] !== undefined) {
                vendVis = typeof prefs['vendors'].visible === 'string' ? prefs['vendors'].visible === 'true' : Boolean(prefs['vendors'].visible);
              }
              if (prefs['fleet'] !== undefined) {
                fleetVis = typeof prefs['fleet'].visible === 'string' ? prefs['fleet'].visible === 'true' : Boolean(prefs['fleet'].visible);
              }
            }
          }
        } catch (e) { }

        setHasAccess(dashVis);
        setVendorAccess(vendVis);
        setFleetAccess(fleetVis);

        if (!dashVis) {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Bookings' }],
          });
        } else {
          if (!vendVis && viewTab === 'vendors') setViewTab('bookings');
          if (!fleetVis && (viewTab === 'drivers' || viewTab === 'assigned_drivers')) setViewTab('bookings');
        }
      }
    };

    loadUserAndCheckAccess();
    const sub = DeviceEventEmitter.addListener('preferencesUpdated', loadUserAndCheckAccess);
    return () => {
      if (sub && sub.remove) sub.remove();
    };
  }, [navigation, viewTab]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');

      const tenant = await AsyncStorage.getItem('tenant');
      const url = `${API}/dashboard/stats`;

      const res = await fetch(url, {
        headers: {
          'x-tenant-id': tenant || ''
        }
      });
      if (!res.ok) {
        console.warn('Dashboard fetch failed with status:', res.status);
        setStats(null); // gracefully show empty/error state without crashing
        return;
      }
      const data = await res.json();
      setStats(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error loading dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const getRolePrice = (basePrice: any, roleName: string) => {
    const priceNum = Number(basePrice) || 0;
    const transportSettings = stats?.transportDeductions;
    if (!roleName || !transportSettings || !transportSettings.roles) return priceNum;
    const roleRule = transportSettings.roles.find((r: any) => r.name.toLowerCase() === roleName.toLowerCase() && r.enabled);
    if (!roleRule) return priceNum;
    if (roleRule.type === 'amount' || roleRule.type === 'flat') {
      return Number(roleRule.value);
    } else if (roleRule.type === 'percent' || roleRule.type === 'percentage') {
      return Math.round((Number(roleRule.value) / 100) * priceNum);
    }
    return priceNum;
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setVehicleFilter('all');
    setPaymentFilter('all');
    setDateFilter('');
  };

  const handleExportCSV = async () => {
    if (!stats || !stats.allBookings) return;

    let csvContent = "Passenger Name,Passenger Role,Booking ID,Pickup,Destination,Date & Time,Vehicle Type,Status\n";
    filteredBookings.forEach((b: any) => {
      const row = [
        b.passengerName || 'Employee',
        b.passengerRole || 'employee',
        b.bookingId,
        b.pickup,
        b.destination,
        new Date(b.date).toLocaleString(),
        b.vehicleType,
        b.status
      ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(",");
      csvContent += row + "\n";
    });

    try {
      const path = `${RNFS.DocumentDirectoryPath}/EMS_Bookings_Export.csv`;
      await RNFS.writeFile(path, csvContent, 'utf8');

      Alert.alert(
        'Export Successful',
        'CSV file has been generated.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open/Share', onPress: () => {
              RNShare.open({
                url: `file://${path}`,
                type: 'text/csv',
                title: 'Export CSV'
              }).catch((err: any) => console.log('Share error:', err));
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', 'Failed to export CSV: ' + error.message);
    }
  };

  const handleDownloadPDF = async (ride: any) => {
    try {
      const doc = new jsPDF();

      const fmt = (d: string) => {
        try {
          const dt = new Date(d);
          return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
            + ' • ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        } catch { return d; }
      };

      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(17, 24, 39);
      doc.text("calRide - Booking Receipt", 14, 25);

      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.5);
      doc.line(14, 30, 196, 30);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(156, 163, 175);
      doc.text(`Booking Ref: ${ride.bookingId || 'N/A'}`, 14, 36);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 42);

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(17, 24, 39);
      doc.text("Ride Information", 14, 52);

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(55, 65, 81);

      let y = 60;
      const drawRow = (label: string, value: any) => {
        doc.setFont("helvetica", "bold");
        doc.text(label, 14, y);
        doc.setFont("helvetica", "normal");
        doc.text(String(value || '—'), 70, y);
        y += 8;
      };

      drawRow("Passenger Name:", ride.passengerName);
      drawRow("Vehicle Category:", ride.vehicleType);
      drawRow("Status:", ride.status);
      drawRow("Scheduled Date & Time:", fmt(ride.date));
      drawRow("Boarding Spot:", ride.boardingPoint);
      drawRow("Drop-off Spot:", ride.droppingPoint);
      drawRow("From (Pickup):", ride.pickup);
      drawRow("To (Destination):", ride.destination);
      drawRow("Number of Passengers:", ride.passengers);
      drawRow("Selected Seat(s):", ride.selectedSeat);
      drawRow("Payment Method:", ride.paymentMethod);

      if (ride.assignedVendor) {
        y += 4;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(17, 24, 39);
        doc.text("Vendor Details", 14, y);
        y += 8;
        doc.setFontSize(11);
        const vName = typeof ride.assignedVendor === 'object' ? ride.assignedVendor.name : ride.assignedVendor;
        const vType = typeof ride.assignedVendor === 'object' ? ride.assignedVendor.serviceType : '';
        drawRow("Vendor Name:", vName);
        if (vType) drawRow("Service Type:", vType);
      }

      if (ride.assignedDriver) {
        y += 4;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(17, 24, 39);
        doc.text("Driver Details", 14, y);
        y += 8;
        doc.setFontSize(11);
        const dName = typeof ride.assignedDriver === 'object' ? ride.assignedDriver.name : ride.assignedDriver;
        const dPhone = typeof ride.assignedDriver === 'object' ? ride.assignedDriver.phone : '';
        drawRow("Driver Name:", dName);
        if (dPhone) drawRow("Driver Phone:", dPhone);
        if (ride.status === 'pickedup' || ride.status === 'completed') {
          drawRow("Picked Up Time:", fmt(ride.updatedAt));
        }
      }

      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(156, 163, 175);
      doc.text("Thank you for riding with calRide. Have a safe journey!", 14, y + 10);

      const pdfBase64 = doc.output('datauristring').split(',')[1];
      const fileName = `calRide-Booking-${ride.bookingId || 'receipt'}.pdf`;
      const path = `${RNFS.CachesDirectoryPath}/${fileName}`;
      await RNFS.writeFile(path, pdfBase64, 'base64');

      const fileExists = await RNFS.exists(path);

      console.log("--- PDF GENERATION DEBUG ---");
      console.log("Generated PDF path:", path);
      console.log("File exists result:", fileExists);
      console.log("----------------------------");

      Alert.alert(
        'Receipt Generated',
        `PDF receipt is ready.`,
        [
          { text: 'OK', style: 'cancel' },
          {
            text: 'Open/Share', onPress: () => {
              RNShare.open({
                url: `file://${path}`,
                type: 'application/pdf',
                title: 'Share PDF Receipt'
              }).catch((err: any) => console.log('Share error:', err));
            }
          }
        ]
      );

    } catch (error: any) {
      Alert.alert('Error', 'Failed to generate PDF: ' + error.message);
    }
  };

  // Derived options
  const allBookings = stats?.allBookings || [];
  const uniqueVehicles = Array.from(new Set(allBookings.map((b: any) => b.vehicleType).filter(Boolean)));
  const uniquePayments = Array.from(new Set(allBookings.map((b: any) => b.paymentMethod).filter(Boolean)));

  const filteredBookings = allBookings.filter((b: any) => {
    const query = search.toLowerCase();
    const matchesSearch = !query ||
      (b.passengerName || '').toLowerCase().includes(query) ||
      (b.bookingId || '').toLowerCase().includes(query) ||
      (b.pickup || '').toLowerCase().includes(query) ||
      (b.destination || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchesVehicle = vehicleFilter === 'all' || b.vehicleType === vehicleFilter;
    const matchesPayment = paymentFilter === 'all' || b.paymentMethod === paymentFilter;

    let matchesDate = true;
    if (dateFilter) {
      const bDate = new Date(b.date);
      const bDateStr = bDate.getFullYear() + '-' +
        String(bDate.getMonth() + 1).padStart(2, '0') + '-' +
        String(bDate.getDate()).padStart(2, '0');
      matchesDate = bDateStr === dateFilter;
    }

    return matchesSearch && matchesStatus && matchesVehicle && matchesPayment && matchesDate;
  });

  const filteredVendors = (stats?.vendors?.list || []).filter((v: any) => {
    const query = search.toLowerCase();
    return !query ||
      (v.name || '').toLowerCase().includes(query) ||
      (v.email || '').toLowerCase().includes(query) ||
      (v.phone || '').toLowerCase().includes(query) ||
      (v.address || '').toLowerCase().includes(query);
  });

  const filteredDrivers = (stats?.drivers?.list || []).filter((d: any) => {
    const query = search.toLowerCase();
    return !query ||
      (d.name || '').toLowerCase().includes(query) ||
      (d.email || '').toLowerCase().includes(query) ||
      (d.phone || '').toLowerCase().includes(query) ||
      (d.licenseNumber || '').toLowerCase().includes(query);
  });

  const filteredAssignedDrivers = (stats?.drivers?.list || []).filter((d: any) => {
    const isAssigned = !!d.vehicleId;
    if (!isAssigned) return false;
    const query = search.toLowerCase();
    return !query ||
      (d.name || '').toLowerCase().includes(query) ||
      (d.email || '').toLowerCase().includes(query) ||
      (d.phone || '').toLowerCase().includes(query) ||
      (d.licenseNumber || '').toLowerCase().includes(query) ||
      (d.vehicleId?.name || '').toLowerCase().includes(query) ||
      (d.vehicleId?.plateNumber || '').toLowerCase().includes(query);
  });

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchStats} />}
      >
        {!hasAccess ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: verticalScale(100) }}>
            <AlertCircle size={moderateScale(48)} color="#ef4444" style={{ marginBottom: verticalScale(16) }} />
            <Text style={{ fontSize: moderateScale(20), fontWeight: 'bold', marginBottom: verticalScale(8), color: '#111827' }}>Access Restricted</Text>
            <Text style={{ textAlign: 'center', color: '#6b7280', fontSize: moderateScale(14) }}>
              You do not have permission to view the Dashboard module.
            </Text>
          </View>
        ) : (
          <>
            <WelcomeBanner />

            {/* Dashboard Title & Export */}
            <View style={styles.dashboardHeader}>
              <View>
                <Text style={styles.dashboardTitle}>Dashboard</Text>
                <Text style={styles.dashboardSubtitle}>Overview of bookings, vehicles, drivers, and vendors.</Text>
              </View>
              <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
                <Download size={moderateScale(16)} color="#fff" />
                <Text style={styles.exportBtnText}>Export CSV</Text>
              </TouchableOpacity>
            </View>

            {/* Filter Card */}
            <View style={styles.filterCard}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => setShowFilters(!showFilters)} style={[styles.filterCardHeader, !showFilters && { marginBottom: 0 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <SlidersHorizontal size={moderateScale(16)} color="#111827" />
                  <Text style={styles.filterCardTitle}>Filter</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {showFilters && (
                    <TouchableOpacity onPress={clearFilters} style={{ marginRight: scale(12) }}>
                      <Text style={styles.clearFiltersText}>Clear</Text>
                    </TouchableOpacity>
                  )}
                  {showFilters ? <ChevronDown size={moderateScale(18)} color="#6b7280" /> : <ChevronRight size={moderateScale(18)} color="#6b7280" />}
                </View>
              </TouchableOpacity>

              {showFilters && (
                <View style={{ marginTop: verticalScale(8) }}>
                  <CustomDropdown
                    label="View Report / List"
                    value={viewTab}
                    onChange={(v) => { setViewTab(v); clearFilters(); }}
                    options={[
                      { label: 'Bookings', value: 'bookings' },
                      ...(vendorAccess ? [{ label: 'Vendors List', value: 'vendors' }] : []),
                      ...(fleetAccess ? [
                        { label: 'Drivers List', value: 'drivers' }
                      ] : [])
                    ]}
                  />

                  <View style={styles.dropdownContainer}>
                    <Text style={styles.dropdownLabel}>Search Query</Text>
                    <TextInput
                      style={styles.searchInput}
                      placeholder={
                        viewTab === 'bookings' ? "Name, ID, pickup, destination..." :
                          viewTab === 'vendors' ? "Name, email, phone, address..." :
                            "Name, email, phone, license..."
                      }
                      value={search}
                      onChangeText={setSearch}
                      placeholderTextColor="#9ca3af"
                    />
                  </View>

                  {viewTab === 'bookings' && (
                    <>
                      <CustomDropdown
                        label="Status"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={[
                          { label: 'All Statuses', value: 'all' },
                          { label: 'Upcoming', value: 'upcoming' },
                          { label: 'Picked Up', value: 'pickedup' },
                          { label: 'Completed', value: 'completed' },
                          { label: 'Cancelled', value: 'cancelled' }
                        ]}
                      />
                      <CustomDropdown
                        label="Vehicle Type"
                        value={vehicleFilter}
                        onChange={setVehicleFilter}
                        options={[
                          { label: 'All Vehicle Types', value: 'all' },
                          ...uniqueVehicles.map((v: any) => ({ label: String(v), value: String(v) }))
                        ]}
                      />
                      <CustomDropdown
                        label="Payment Method"
                        value={paymentFilter}
                        onChange={setPaymentFilter}
                        options={[
                          { label: 'All Payment Methods', value: 'all' },
                          ...uniquePayments.map((p: any) => ({ label: String(p), value: String(p) }))
                        ]}
                      />
                      <DatePickerModal
                        label="Date"
                        value={dateFilter}
                        onChange={setDateFilter}
                      />
                    </>
                  )}
                </View>
              )}
            </View>

            {/* Data Container */}
            {error ? (
              <View style={styles.errorContainer}><Text style={styles.errorText}>{error}</Text></View>
            ) : null}

            {!loading && stats && (
              <View style={styles.dataContainer}>
                {/* Header */}
                <View style={styles.dataHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {viewTab === 'bookings' && <Clock size={moderateScale(18)} color="#fbbf24" />}
                    {viewTab === 'vendors' && <Briefcase size={moderateScale(18)} color="#fbbf24" />}
                    {(viewTab === 'drivers' || viewTab === 'assigned_drivers') && <User size={moderateScale(18)} color="#fbbf24" />}
                    <Text style={styles.dataTitle}>
                      {viewTab === 'bookings' ? ' Complete Booking Transactions' :
                        viewTab === 'vendors' ? ' Vendor Directory' :
                          viewTab === 'assigned_drivers' ? ' Assigned Drivers' : ' Driver Directory'}
                    </Text>
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {viewTab === 'bookings' ? `${filteredBookings.length} filtered` :
                        viewTab === 'vendors' ? `${filteredVendors.length} filtered` :
                          viewTab === 'assigned_drivers' ? `${filteredAssignedDrivers.length} filtered` :
                            `${filteredDrivers.length} filtered`}
                    </Text>
                  </View>
                </View>

                {/* Lists */}
                {viewTab === 'bookings' && (
                  filteredBookings.length > 0 ? filteredBookings.map((b: any, i: number) => (
                    <View key={i} style={styles.listItem}>
                      <View style={styles.listRowBetween}>
                        <Text style={styles.listId}>{b.bookingId}</Text>
                        <Text style={[styles.statusText,
                        b.status === 'completed' ? { color: '#10b981', backgroundColor: '#ecfdf5' } :
                          b.status === 'upcoming' ? { color: '#3b82f6', backgroundColor: '#eff6ff' } :
                            b.status === 'pickedup' ? { color: '#f59e0b', backgroundColor: '#fffbeb' } :
                              { color: '#ef4444', backgroundColor: '#fef2f2' }
                        ]}>{b.status.toUpperCase()}</Text>
                      </View>
                      <View style={styles.listRowBetween}>
                        <Text style={styles.listPassenger}>{b.passengerName || 'Employee'}</Text>
                        <Text style={styles.listMetaRole}>{String(b.passengerRole || 'Employee').toUpperCase()}</Text>
                      </View>
                      <View style={styles.detailsGrid}>
                        <View style={[styles.detailItem, { width: '100%' }]}>
                          <Text style={styles.detailLabel}>Departure Address</Text>
                          <Text style={styles.detailValue}>{b.pickup}</Text>
                        </View>
                        <View style={[styles.detailItem, { width: '100%' }]}>
                          <Text style={styles.detailLabel}>Destination Address</Text>
                          <Text style={styles.detailValue}>{b.destination}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Date & Time</Text>
                          <Text style={styles.detailValue}>{new Date(b.date).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Vehicle Type</Text>
                          <Text style={styles.detailValue}>{b.vehicleType || 'N/A'}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Seat</Text>
                          <Text style={styles.detailValue}>{b.selectedSeat || 'N/A'}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Passengers</Text>
                          <Text style={styles.detailValue}>{b.passengers || 1}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Payment Method</Text>
                          <Text style={styles.detailValue}>{b.paymentMethod || 'Salary Deduction'}</Text>
                        </View>
                        <View style={styles.detailItem}>
                          <Text style={styles.detailLabel}>Fare</Text>
                          <Text style={styles.listPrice}>₹{getRolePrice(b.price, b.passengerRole)}</Text>
                        </View>
                        <View style={[styles.detailItem, { width: '100%', marginTop: verticalScale(8) }]}>
                          <TouchableOpacity
                            style={styles.pdfBtn}
                            onPress={() => handleDownloadPDF(b)}
                          >
                            <Download size={moderateScale(14)} color="#fbbf24" />
                            <Text style={styles.pdfBtnText}>Download Receipt</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  )) : (
                    <Text style={styles.emptyText}>No bookings found matching filters.</Text>
                  )
                )}

                {viewTab === 'vendors' && (
                  filteredVendors.length > 0 ? filteredVendors.map((v: any, i: number) => (
                    <View key={i} style={styles.listItem}>
                      <Text style={styles.listTitle}>{v.name}</Text>
                      <Text style={styles.listMeta}>{v.email} • {v.phone}</Text>
                    </View>
                  )) : (
                    <Text style={styles.emptyText}>No vendors found.</Text>
                  )
                )}

                {viewTab === 'drivers' && (
                  filteredDrivers.length > 0 ? filteredDrivers.map((d: any, i: number) => (
                    <View key={i} style={styles.listItem}>
                      <Text style={styles.listTitle}>{d.name}</Text>
                      <Text style={styles.listMeta}>{d.email} • {d.phone}</Text>
                      <Text style={styles.listMeta}>License: {d.licenseNumber || 'N/A'}</Text>
                      <Text style={styles.listMeta}>Assigned Vehicle: {d.vehicleId?.name ? `${d.vehicleId.name} (${d.vehicleId.plateNumber || 'No plate'})` : 'Unassigned'}</Text>
                    </View>
                  )) : (
                    <Text style={styles.emptyText}>No drivers found.</Text>
                  )
                )}

                {viewTab === 'assigned_drivers' && (
                  filteredAssignedDrivers.length > 0 ? filteredAssignedDrivers.map((d: any, i: number) => (
                    <View key={i} style={styles.listItem}>
                      <Text style={styles.listTitle}>{d.name}</Text>
                      <Text style={styles.listMeta}>{d.phone} • License: {d.licenseNumber || 'N/A'}</Text>
                      <View style={{ flexDirection: 'row', marginTop: verticalScale(4) }}>
                        <Text style={[styles.listMetaRole, { backgroundColor: '#ecfdf5', color: '#10b981' }]}>
                          VEHICLE: {d.vehicleId?.name || 'Unknown'} - {d.vehicleId?.plateNumber || 'No Plate'}
                        </Text>
                      </View>
                    </View>
                  )) : (
                    <Text style={styles.emptyText}>No assigned drivers found matching filters.</Text>
                  )
                )}
              </View>
            )}
          </>
        )}
        <AppFooter />
      </ScrollView>
      <Footer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    padding: scale(16),
    paddingBottom: verticalScale(40),
  },
  welcomeCard: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: scale(20),
    marginBottom: verticalScale(24),
  },
  welcomeTitle: {
    fontSize: moderateScale(22),
    fontWeight: '900',
    color: '#111827',
    marginBottom: verticalScale(8),
  },
  welcomeSubtitle: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#111827',
    marginBottom: verticalScale(4),
  },
  welcomeDesc: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    lineHeight: moderateScale(18),
  },
  promoCard: {
    backgroundColor: '#000000',
    borderRadius: moderateScale(16),
    padding: moderateScale(20),
    marginBottom: verticalScale(24),
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  promoTitle: {
    fontSize: moderateScale(24),
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: verticalScale(8),
  },
  promoTitleHighlight: {
    color: '#fbbf24',
  },
  promoDesc: {
    fontSize: moderateScale(13),
    color: '#9ca3af',
    lineHeight: moderateScale(20),
    marginBottom: verticalScale(20),
  },
  promoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(24),
    flexWrap: 'wrap',
    gap: scale(16),
  },
  promoBtnPrimary: {
    backgroundColor: '#fbbf24',
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(20),
    borderRadius: moderateScale(24),
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoBtnPrimaryText: {
    color: '#111827',
    fontWeight: '700',
    fontSize: moderateScale(13),
  },
  promoBtnSecondaryText: {
    color: '#fbbf24',
    fontWeight: '700',
    fontSize: moderateScale(13),
    textDecorationLine: 'underline',
  },
  promoFeatures: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(16),
    flexWrap: 'wrap',
  },
  promoFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
  },
  promoFeatureIcon: {
    width: moderateScale(28),
    height: moderateScale(28),
    backgroundColor: '#1f2937',
    borderRadius: moderateScale(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoFeatureText: {
    color: '#9ca3af',
    fontSize: moderateScale(10),
    lineHeight: moderateScale(14),
  },
  dashboardHeader: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: verticalScale(16),
  },
  dashboardTitle: {
    fontSize: moderateScale(24),
    fontWeight: '800',
    color: '#111827',
  },
  dashboardSubtitle: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    marginTop: verticalScale(2),
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10b981',
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(8),
    marginTop: verticalScale(12),
    elevation: 2,
    shadowColor: '#10b981',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: verticalScale(2) },
  },
  exportBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: moderateScale(13),
    marginLeft: scale(6),
  },
  filterCard: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: scale(16),
    marginBottom: verticalScale(24),
  },
  filterCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  filterCardTitle: {
    fontSize: moderateScale(15),
    fontWeight: '800',
    color: '#111827',
    marginLeft: scale(6),
  },
  clearFiltersText: {
    fontSize: moderateScale(13),
    color: '#3b82f6',
    fontWeight: '700',
  },
  dropdownContainer: {
    marginBottom: verticalScale(12),
  },
  dropdownLabel: {
    fontSize: moderateScale(12),
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: verticalScale(4),
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(10),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    backgroundColor: '#ffffff',
  },
  dropdownButtonText: {
    fontSize: moderateScale(13),
    fontWeight: '700',
    color: '#111827',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(10),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    backgroundColor: '#ffffff',
    fontSize: moderateScale(13),
    color: '#111827',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: scale(20),
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(12),
    maxHeight: '60%',
    padding: scale(8),
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(8),
  },
  modalOptionSelected: {
    backgroundColor: '#eff6ff',
  },
  modalOptionText: {
    fontSize: moderateScale(14),
    color: '#4b5563',
    fontWeight: '500',
  },
  modalOptionTextSelected: {
    color: '#3b82f6',
    fontWeight: '700',
  },
  calendarModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    padding: scale(16),
    width: '90%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(10) },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  calendarTitle: {
    fontSize: moderateScale(16),
    fontWeight: '800',
    color: '#111827',
  },
  calendarNavBtn: {
    padding: scale(4),
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  calendarWeekday: {
    width: '14%',
    textAlign: 'center',
    fontSize: moderateScale(12),
    fontWeight: '700',
    color: '#9ca3af',
    marginBottom: verticalScale(8),
  },
  calendarDay: {
    width: '14%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(4),
    borderRadius: moderateScale(8),
  },
  calendarDaySelected: {
    backgroundColor: '#10b981',
  },
  calendarDayText: {
    fontSize: moderateScale(14),
    fontWeight: '500',
    color: '#374151',
  },
  calendarDayTextSelected: {
    color: '#ffffff',
    fontWeight: '800',
  },
  calendarClearBtn: {
    marginTop: verticalScale(16),
    paddingVertical: verticalScale(12),
    alignItems: 'center',
    borderRadius: moderateScale(8),
    backgroundColor: '#f3f4f6',
  },
  calendarClearText: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#4b5563',
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    padding: scale(16),
    borderRadius: moderateScale(12),
    marginBottom: verticalScale(20),
  },
  errorText: {
    color: '#dc2626',
    textAlign: 'center',
    fontWeight: '600',
  },
  dataContainer: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: scale(16),
  },
  dataHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  dataTitle: {
    fontSize: moderateScale(15),
    fontWeight: '800',
    color: '#111827',
  },
  badge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: scale(8),
    paddingVertical: verticalScale(4),
    borderRadius: moderateScale(20),
  },
  badgeText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  listItem: {
    paddingVertical: verticalScale(12),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  listRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(4),
  },
  listId: {
    fontSize: moderateScale(13),
    fontWeight: '800',
    color: '#111827',
  },
  statusText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  listPassenger: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#374151',
    marginBottom: verticalScale(2),
  },
  listMetaRole: {
    fontSize: moderateScale(10),
    fontWeight: '700',
    color: '#6b7280',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  listRoute: {
    fontSize: moderateScale(12),
    color: '#6b7280',
    marginBottom: verticalScale(8),
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#f9fafb',
    padding: scale(10),
    borderRadius: moderateScale(8),
    marginTop: verticalScale(4),
  },
  detailItem: {
    width: '50%',
    marginBottom: verticalScale(8),
  },
  detailLabel: {
    fontSize: moderateScale(10),
    color: '#9ca3af',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: moderateScale(12),
    color: '#4b5563',
    fontWeight: '500',
    marginTop: verticalScale(2),
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fbbf2418',
    borderWidth: 1,
    borderColor: '#fbbf2488',
    paddingVertical: verticalScale(6),
    borderRadius: moderateScale(6),
    gap: scale(6),
  },
  pdfBtnText: {
    color: '#fbbf24',
    fontSize: moderateScale(12),
    fontWeight: '700',
  },
  listMeta: {
    fontSize: moderateScale(11),
    color: '#9ca3af',
  },
  listPrice: {
    fontSize: moderateScale(14),
    fontWeight: '800',
    color: '#10b981',
    marginTop: verticalScale(2),
  },
  listTitle: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#111827',
    marginBottom: verticalScale(2),
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: moderateScale(13),
    marginTop: verticalScale(20),
    marginBottom: verticalScale(20),
  }
});
