/**
 * modules.js — Single Source of Truth for all app modules
 *
 * HOW TO ADD A NEW MODULE:
 * 1. Import your page component at the top of this file
 * 2. Add an entry to the MODULE_REGISTRY array below
 * 3. Done — it auto-appears in:
 *      • Header navigation
 *      • Settings → Preferences (Employees & Vendors)
 *      • App routing
 *
 * Fields:
 *   key        – unique string identifier (used for storage keys, prefs, etc.)
 *   label      – display name shown in nav & preferences
 *   path       – URL route path  (e.g. '/bookings')
 *   icon       – lucide-react icon component
 *   component  – lazy-imported React page component
 *   inNav      – if false, route exists but doesn't appear in the top nav
 *                (useful for Settings which lives in the dropdown)
 */

import { Calendar, Car, CreditCard, User, MapPin, Briefcase, Settings as SettingsIcon, LayoutDashboard, Eye, Trash2, Sliders, HelpCircle, Mail } from 'lucide-react';

import React from 'react';

// Lazy load page components to prevent circular dependency imports
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Bookings = React.lazy(() => import('./pages/Bookings'));
const Vehicles = React.lazy(() => import('./pages/Vehicles'));
const Profile  = React.lazy(() => import('./pages/Profile'));
const OneMile  = React.lazy(() => import('./pages/OneMile'));
const Vendors  = React.lazy(() => import('./pages/Vendors'));
const Settings = React.lazy(() => import('./pages/Settings'));
const TransportPersonnel = React.lazy(() => import('./pages/TransportPersonnel'));
const Configurations = React.lazy(() => import('./pages/Configurations'));
const SupportTickets = React.lazy(() => import('./pages/SupportTickets'));

// ─────────────────────────────────────────────────────────────────────
// ADD NEW MODULES HERE ↓
// ─────────────────────────────────────────────────────────────────────
export const MODULE_REGISTRY = [
  {
    key:       'dashboard',
    label:     'Dashboard',
    path:      '/dashboard',
    icon:      LayoutDashboard,
    component: Dashboard,
    inNav:     true,
  },
  {
    key:       'bookings',
    label:     'Bookings',
    path:      '/bookings',
    icon:      Calendar,
    component: Bookings,
    inNav:     true,
  },
  {
    key:       'fleet',
    label:     'Fleet',
    path:      '/vehicles',
    icon:      Car,
    component: Vehicles,
    inNav:     true,
  },
  {
    key:       'profile',
    label:     'Profile',
    path:      '/profile',
    icon:      User,
    component: Profile,
    inNav:     true,
  },
  {
    key:       'oneMile',
    label:     'One Mile',
    path:      '/onemile',
    icon:      MapPin,
    component: OneMile,
    inNav:     false,
  },
  {
    key:       'vendors',
    label:     'Vendors',
    path:      '/vendors',
    icon:      Briefcase,
    component: Vendors,
    inNav:     true,
  },
  {
    key:       'settings',
    label:     'Settings',
    path:      '/settings',
    icon:      SettingsIcon,
    component: Settings,
    inNav:     false,   // appears in profile dropdown, not top nav
  },
  {
    key:       'personnel',
    label:     'Fleet Personnel',
    path:      '/personnel',
    icon:      User,
    component: TransportPersonnel,
    inNav:     true,
  },
  {
    key:       'configurations',
    label:     'Configurations',
    path:      '/configurations',
    icon:      Sliders,
    component: Configurations,
    inNav:     true,
  },
  {
    key:       'supportTickets',
    label:     'Raise Ticket & Support',
    path:      '/support-tickets',
    icon:      HelpCircle,
    component: SupportTickets,
    inNav:     false,
  },
  {
    key:       'pref_supportEmail',
    label:     'Settings: Support & Ticket Mail',
    path:      '/settings/support-email',
    icon:      Mail,
    component: null,
    inNav:     false,
  },
  {
    key:       'pref_transportAssociate',
    label:     'Settings: Transport Associate',
    path:      '/settings/transport-associate',
    icon:      Briefcase,
    component: null,
    inNav:     false,
  },
  {
    key:       'pref_appearance',
    label:     'Settings: App Appearance',
    path:      '/settings/appearance',
    icon:      Eye,
    component: null,
    inNav:     false,
  },
  {
    key:       'pref_vehicleCategories',
    label:     'Settings: Vehicle Categories',
    path:      '/settings/vehicle-categories',
    icon:      Car,
    component: null,
    inNav:     false,
  },
  {
    key:       'pref_clearData',
    label:     'Settings: Clear All Data',
    path:      '/settings/clear-data',
    icon:      Trash2,
    component: null,
    inNav:     false,
  },
];
// ─────────────────────────────────────────────────────────────────────

/** Helper: default prefs object — all visible, all edit */
export const buildDefaultPrefs = () =>
  Object.fromEntries(
    MODULE_REGISTRY.map(({ key }) => [key, { visible: true, access: 'edit' }])
  );

/** Helper: map a raw login role string → preference storage type key */
export const roleToType = (role) => {
  if (!role) return 'employee';
  const r = role.toLowerCase().trim();
  if (r === 'vendor')                                             return 'vendor';
  if (r === 'driver')                                             return 'driver';
  if (r === 'transport_executive' || r === 'transport executive') return 'transport_executive';
  // employees, passengers, any EMS staff default to 'employee'
  return 'employee';
};

/** Helper: load saved prefs for a user type, merged with any new modules */
export const loadPrefsForType = (type) => {
  const defaults = buildDefaultPrefs();
  try {
    const raw = localStorage.getItem(`calRideModulePrefs_${type}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    // Merge: new modules from registry get default values automatically
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
};


/** Helper: save prefs and notify Header */
export const savePrefsForType = (type, prefs) => {
  localStorage.setItem(`calRideModulePrefs_${type}`, JSON.stringify(prefs));
  window.dispatchEvent(new CustomEvent('modulePrefsChanged', { detail: { type } }));
};
