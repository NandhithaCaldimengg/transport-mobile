import React, { useEffect, useRef, useState } from 'react';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { View, Text, StyleSheet, Animated, Dimensions, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

import { Megaphone } from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface AnnouncementBannerProps {
  announcements: any[];
}

export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({ announcements }) => {
  const [textWidth, setTextWidth] = useState(0);
  const translateX = useRef(new Animated.Value(width)).current;
  const { colors, isDark } = useTheme();

  // Combine announcements into one string for ticker
  const text = announcements.map(a => {
    const p = a.priority === 'urgent' ? 'URGENT' : a.priority === 'alert' ? 'ALERT' : 'INFO';
    return `[${p}] ${a.title.toUpperCase()}: ${a.message}`;
  }).join('   •   ');

  useEffect(() => {
    if (textWidth > 0) {
      const duration = (textWidth + width) * 20; // adjust speed here

      const animate = () => {
        translateX.setValue(width);
        Animated.timing(translateX, {
          toValue: -textWidth,
          duration: duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) animate();
        });
      };

      animate();
    }
  }, [textWidth, translateX]);

  if (!announcements || announcements.length === 0) return null;

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#000000' : '#f3f4f6', borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <View style={[styles.labelContainer, { backgroundColor: isDark ? '#fbbf24' : '#d97706', alignItems: 'center', justifyContent: 'center' }]}>
        <Megaphone size={moderateScale(16)} color={isDark ? '#000' : '#fff'} />
      </View>
      <View style={styles.tickerContainer}>
        <Animated.View style={{ transform: [{ translateX }], position: 'absolute', flexDirection: 'row', width: 15000 }}>
          <Text 
            style={[styles.tickerText, { color: colors.text }]}
            onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}
            numberOfLines={1}
          >
            {text}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: verticalScale(32),
    alignItems: 'center',
    overflow: 'hidden',
  },
  labelContainer: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: scale(12),
    height: '100%',
    justifyContent: 'center',
    zIndex: 10, // keep on top of scrolling text
  },
  labelText: {
    fontWeight: '800',
    fontSize: moderateScale(10),
    color: '#000',
    letterSpacing: 0.5,
  },
  tickerContainer: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  tickerText: {
    fontSize: moderateScale(12),
    fontWeight: '600',
    paddingHorizontal: scale(16),
  }
});
