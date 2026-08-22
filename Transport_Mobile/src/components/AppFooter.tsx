import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Mail, Phone, MapPin } from 'lucide-react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { API } from '../config/api';

export const AppFooter = () => {
  return null;
};

const styles = StyleSheet.create({
  footerContainer: {
    backgroundColor: '#090a0f',
    padding: 24,
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
  },
  footerSection: {
    marginBottom: 32,
  },
  footerBrandText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  footerBrandHighlight: {
    color: '#fbbf24',
  },
  footerDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: '#9ca3af',
    marginBottom: 16,
  },
  linkedinIcon: {
    marginTop: 8,
  },
  footerHeading: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
    gap: 12,
  },
  contactText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  helpLink: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 12,
  }
});
