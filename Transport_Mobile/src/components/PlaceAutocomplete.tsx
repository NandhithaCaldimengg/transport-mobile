import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TouchableWithoutFeedback } from 'react-native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { MapPin } from 'lucide-react-native';

interface PlaceAutocompleteProps {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
}

export const PlaceAutocomplete: React.FC<PlaceAutocompleteProps> = ({ placeholder, value, onChangeText }) => {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [inputHeight, setInputHeight] = useState(verticalScale(24));
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const searchOSM = async (text: string) => {
    if (!text || text.length < 3) {
      setSuggestions([]);
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&limit=5`, {
        headers: {
          'User-Agent': 'EMSTransportMobileApp/1.0',
          'Accept': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
      }
    } catch (error) {
      console.error('OSM Autocomplete error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (text: string) => {
    setQuery(text);
    onChangeText(text);
    setShowSuggestions(true);
    
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    timeoutRef.current = setTimeout(() => {
      searchOSM(text);
    }, 500);
  };

  const handleSelect = (item: any) => {
    setQuery(item.display_name);
    onChangeText(item.display_name);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  return (
    <View style={styles.container}>
      <TouchableWithoutFeedback onPress={() => inputRef.current?.focus()}>
        <View style={styles.inputWrapper}>
          <TextInput
            ref={inputRef}
            style={[
              styles.input, 
              { 
                height: Math.max(verticalScale(24), inputHeight), 
                textAlignVertical: 'top' 
              }
            ]}
            placeholder={placeholder}
            value={query}
            onChangeText={handleTextChange}
            multiline={true}
            scrollEnabled={false}
            onContentSizeChange={(e) => setInputHeight(e.nativeEvent.contentSize.height)}
            onFocus={() => {
              if (query.length >= 3) searchOSM(query);
              setShowSuggestions(true);
            }}
            onBlur={() => {
              // Delay closing suggestions to allow tap
              setTimeout(() => setShowSuggestions(false), 500);
            }}
            placeholderTextColor="#9ca3af"
          />
        </View>
      </TouchableWithoutFeedback>
      
      {showSuggestions && (query.length >= 3) && (
        <View style={styles.suggestionsContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color="#fbbf24" size="small" />
            </View>
          ) : suggestions.length > 0 ? (
            <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="always">
              {suggestions.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.suggestionItem, index < suggestions.length - 1 && styles.borderBottom]}
                  onPress={() => handleSelect(item)}
                >
                  <MapPin size={moderateScale(14)} color="#6b7280" style={{marginRight: scale(8)}} />
                  <Text style={styles.suggestionText} numberOfLines={2}>{item.display_name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.loadingContainer}>
              <Text style={styles.noResultsText}>No places found</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 999,
  },
  inputWrapper: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(10),
    padding: scale(12),
    backgroundColor: '#fff',
    minHeight: verticalScale(48),
  },
  input: {
    fontSize: moderateScale(14),
    color: '#111',
    padding: 0,
    margin: 0,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(8),
    marginTop: verticalScale(4),
    maxHeight: verticalScale(200),
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: verticalScale(4) },
    elevation: 5,
    zIndex: 1000,
  },
  scrollView: {
    maxHeight: verticalScale(200),
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(12),
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  suggestionText: {
    fontSize: moderateScale(12),
    color: '#374151',
    flex: 1,
  },
  loadingContainer: {
    padding: scale(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  noResultsText: {
    fontSize: moderateScale(12),
    color: '#9ca3af',
  }
});
