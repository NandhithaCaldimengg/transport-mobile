import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Calendar as CalendarIcon, Clock } from 'lucide-react-native';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import DateTimePicker from '@react-native-community/datetimepicker';

interface DateTimePickerModalProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  mode?: 'date' | 'time' | 'datetime';
  minimumDate?: Date;
}

export const DateTimePickerModal = ({ label, value, onChange, mode = 'datetime', minimumDate }: DateTimePickerModalProps) => {
  const [show, setShow] = useState(false);
  const [currentMode, setCurrentMode] = useState<'date' | 'time'>(mode === 'time' ? 'time' : 'date');

  // Parse existing value or use current date
  let initialDate = new Date();
  
  if (value) {
    if (mode === 'time') {
      const timeParts = value.split(':');
      if (timeParts.length > 1) {
        let h = parseInt(timeParts[0], 10);
        const m = parseInt(timeParts[1], 10);
        initialDate.setHours(h, m, 0, 0);
      }
    } else {
      const parts = value.split(' ');
      if (parts.length > 0) {
        const d = new Date(parts[0]);
        if (!isNaN(d.getTime())) {
          initialDate = d;
          if (parts.length > 1 && mode === 'datetime') {
            const timeParts = parts[1].split(':');
            if (timeParts.length > 1) {
              let h = parseInt(timeParts[0], 10);
              const m = parseInt(timeParts[1], 10);
              initialDate.setHours(h, m, 0, 0);
            }
          }
        }
      }
    }
  }

  // Adjust initial date to be at least minimumDate if provided
  if (minimumDate && initialDate < minimumDate) {
    initialDate = minimumDate;
  }

  const [date, setDate] = useState(initialDate);

  const onChangePicker = (event: any, selectedDate?: Date) => {
    // Hide picker on Android right away (iOS handles this differently but default display handles it)
    if (Platform.OS === 'android') {
      setShow(false);
    }
    
    if (event.type === 'dismissed') {
      return;
    }

    if (selectedDate) {
      setDate(selectedDate);
      
      if (mode === 'datetime' && currentMode === 'date') {
        // Switch to time mode after date is selected on Android
        if (Platform.OS === 'android') {
          setCurrentMode('time');
          setShow(true);
        } else {
          formatAndReturn(selectedDate);
        }
      } else {
        // Format and return
        formatAndReturn(selectedDate);
      }
    }
  };

  const formatAndReturn = (d: Date) => {
    const dateStr = d.getFullYear() + '-' + 
                    String(d.getMonth() + 1).padStart(2, '0') + '-' + 
                    String(d.getDate()).padStart(2, '0');
    let h = d.getHours();
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    const timeStr = String(h).padStart(2, '0') + ':' + 
                    String(d.getMinutes()).padStart(2, '0') + ' ' + period;
                    
    const timeStr24 = String(d.getHours()).padStart(2, '0') + ':' + 
                    String(d.getMinutes()).padStart(2, '0');
    
    if (mode === 'date') {
      onChange(dateStr);
    } else if (mode === 'time') {
      onChange(timeStr24);
    } else {
      onChange(`${dateStr} ${timeStr24}`);
    }
  };

  const showPicker = () => {
    setCurrentMode(mode === 'time' ? 'time' : 'date');
    setShow(true);
  };

  const getDisplayValue = () => {
    if (!value) return mode === 'date' ? 'YYYY-MM-DD' : mode === 'time' ? 'HH:MM' : 'YYYY-MM-DD HH:MM';
    if (mode === 'time') {
      const parts = value.split(':');
      if (parts.length > 1) {
        let h = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        const period = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
      }
    }
    return value;
  };

  return (
    <View style={styles.dropdownContainer}>
      <Text style={styles.dropdownLabel}>{label}</Text>
      <TouchableOpacity 
        style={styles.dropdownButton} 
        onPress={showPicker}
        activeOpacity={0.7}
      >
        <Text style={[styles.dropdownButtonText, !value && { color: '#9ca3af' }]}>
          {getDisplayValue()}
        </Text>
        {mode === 'time' ? <Clock size={moderateScale(16)} color="#4b5563" /> : <CalendarIcon size={moderateScale(16)} color="#4b5563" />}
      </TouchableOpacity>

      {show && (
        <DateTimePicker
          value={date}
          mode={currentMode}
          is24Hour={false}
          display="default"
          onChange={onChangePicker}
          minimumDate={minimumDate}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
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
    color: '#111827',
  },
});
