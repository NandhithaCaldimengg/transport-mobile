import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';

import { DashboardScreen } from '../screens/DashboardScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { FleetScreen } from '../screens/FleetScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { VendorsScreen } from '../screens/VendorsScreen';
import { FleetPersonnelScreen } from '../screens/FleetPersonnelScreen';
import { ConfigurationsScreen } from '../screens/ConfigurationsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SetPreferencesScreen } from '../screens/SetPreferencesScreen';
import { PreferenceDetailsScreen } from '../screens/PreferenceDetailsScreen';
import { SupportTicketsScreen } from '../screens/SupportTicketsScreen';
import { SupportEmailSettingsScreen } from '../screens/SupportEmailSettingsScreen';
import { VehicleCategoriesScreen } from '../screens/VehicleCategoriesScreen';
import { ClearDataScreen } from '../screens/ClearDataScreen';
import { TransportAssociateSettingsScreen } from '../screens/TransportAssociateSettingsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { CustomDrawerContent } from '../components/CustomDrawerContent';

const Drawer = createDrawerNavigator();

export const DrawerNavigator = () => {
  return (
    <Drawer.Navigator
      initialRouteName="Dashboard"
      drawerContent={(props: any) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false, // We use our custom Header component inside screens
        drawerType: 'front',
        drawerStyle: {
          width: 320,
        },
      }}
    >
      <Drawer.Screen name="Dashboard" component={DashboardScreen} />
      <Drawer.Screen name="Bookings" component={BookingsScreen} />
      <Drawer.Screen name="Fleet" component={FleetScreen} />
      <Drawer.Screen name="Profile" component={ProfileScreen} />
      <Drawer.Screen name="Vendors" component={VendorsScreen} />
      <Drawer.Screen name="FleetPersonnel" component={FleetPersonnelScreen} />
      <Drawer.Screen name="Configurations" component={ConfigurationsScreen} />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
      <Drawer.Screen name="SetPreferences" component={SetPreferencesScreen} />
      <Drawer.Screen name="PreferenceDetails" component={PreferenceDetailsScreen} />
      <Drawer.Screen name="SupportTickets" component={SupportTicketsScreen} />
      <Drawer.Screen name="SupportEmailSettings" component={SupportEmailSettingsScreen} />
      <Drawer.Screen name="VehicleCategories" component={VehicleCategoriesScreen} />
      <Drawer.Screen name="ClearData" component={ClearDataScreen} />
      <Drawer.Screen name="TransportAssociateSettings" component={TransportAssociateSettingsScreen} />
      <Drawer.Screen name="Notifications" component={NotificationsScreen} />
    </Drawer.Navigator>
  );
};
