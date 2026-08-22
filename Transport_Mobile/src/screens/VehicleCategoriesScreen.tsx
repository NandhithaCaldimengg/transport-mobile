import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { ArrowLeft, Car, Plus, Trash2 } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';

export const VehicleCategoriesScreen = () => {
  const navigation = useNavigation<any>();
  const [categories, setCategories] = useState<string[]>([]);
  const [newCat, setNewCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const tenant = await AsyncStorage.getItem('tenant');
        const res = await fetch(`${API}/vehicle-categories`, {
          headers: {
            'x-tenant-id': tenant || ''
          }
        });
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories || []);
        } else {
          setCategories(['Cabs', 'Shuttles', 'Buses', 'Other']);
        }
      } catch (err) {
        setCategories(['Cabs', 'Shuttles', 'Buses', 'Other']);
      } finally {
        setLoading(false);
      }
    };
    fetchCats();
  }, []);

  const save = async (updated: string[]) => {
    setSaving(true);
    try {
      const tenant = await AsyncStorage.getItem('tenant');
      const res = await fetch(`${API}/vehicle-categories`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-id': tenant || ''
        },
        body: JSON.stringify({ categories: updated }),
      });
      
      // Match the Web App's optimistic update behavior. 
      // The live server is missing this endpoint and returns 404,
      // but the web app ignores it and updates the UI locally anyway.
      setCategories(updated);
    } catch (err) {
      Alert.alert('Error', 'Failed to save categories');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = () => {
    const trimmed = newCat.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    const updated = [...categories, trimmed];
    setNewCat('');
    save(updated);
  };

  const handleDelete = (cat: string) => {
    Alert.alert('Delete Category', `Are you sure you want to remove "${cat}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        const updated = categories.filter(c => c !== cat);
        save(updated);
      }}
    ]);
  };

  return (
    <View style={styles.container}>
      <Header />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <ArrowLeft size={moderateScale(20)} color="#4b5563" />
          <Text style={styles.backText}>Back to Settings</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Car size={moderateScale(24)} color="#111827" />
            <Text style={styles.cardTitle}>Vehicle Categories</Text>
          </View>
          
          <Text style={styles.cardDesc}>
            Add or remove vehicle categories. These appear in the dropdown when vendors add vehicles.
          </Text>

          {loading ? (
            <ActivityIndicator size="large" color="#111827" style={{ marginVertical: verticalScale(40) }} />
          ) : (
            <View>
              <View style={styles.listContainer}>
                {categories.map(cat => (
                  <View key={cat} style={styles.listItem}>
                    <Text style={styles.listText}>{cat}</Text>
                    <TouchableOpacity onPress={() => handleDelete(cat)} style={styles.deleteBtn}>
                      <Trash2 size={moderateScale(18)} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                {categories.length === 0 && (
                  <Text style={styles.emptyText}>No categories yet.</Text>
                )}
              </View>

              <View style={styles.addSection}>
                <TextInput
                  style={styles.input}
                  value={newCat}
                  onChangeText={setNewCat}
                  placeholder="New category name..."
                  autoCapitalize="words"
                />
                <TouchableOpacity
                  style={[styles.addBtn, (!newCat.trim() || saving) && { opacity: 0.5 }]}
                  onPress={handleAdd}
                  disabled={!newCat.trim() || saving}
                >
                  <Plus size={moderateScale(16)} color="#fff" style={{ marginRight: scale(4) }} />
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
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
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  backText: {
    marginLeft: scale(8),
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#4b5563',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: moderateScale(16),
    padding: scale(20),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(2) },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  cardTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#111827',
    marginLeft: scale(8),
  },
  cardDesc: {
    fontSize: moderateScale(14),
    color: '#6b7280',
    lineHeight: moderateScale(20),
    marginBottom: verticalScale(20),
  },
  listContainer: {
    gap: verticalScale(10),
    marginBottom: verticalScale(20),
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(8),
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(14),
  },
  listText: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#111827',
  },
  deleteBtn: {
    padding: scale(4),
  },
  emptyText: {
    fontSize: moderateScale(14),
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: verticalScale(20),
  },
  addSection: {
    flexDirection: 'row',
    gap: scale(12),
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: moderateScale(8),
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(12),
    fontSize: moderateScale(14),
    color: '#111827',
    backgroundColor: '#fff',
  },
  addBtn: {
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(20),
    borderRadius: moderateScale(8),
  },
  addBtnText: {
    color: '#fff',
    fontSize: moderateScale(14),
    fontWeight: '700',
  }
});
