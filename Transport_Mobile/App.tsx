import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoginScreen } from './src/screens/LoginScreen';
import { DrawerNavigator } from './src/navigation/DrawerNavigator';
import { GlobalProvider } from './src/context/GlobalContext';
import { ThemeProvider } from './src/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { navigationRef, reset } from './src/navigation/RootNavigation';
import { Alert } from 'react-native';

// Intercept all fetch requests to inject the current organization's tenant ID
const originalFetch = globalThis.fetch;
(globalThis as any).fetch = async (...args: any[]) => {
  let [resource, config] = args;
  const urlStr = typeof resource === 'string' ? resource : (resource && (resource as any).url ? (resource as any).url : '');
  
  const isBackend = urlStr && (
    urlStr.includes('5002') ||
    urlStr.includes('caldimproducts.com/transport') ||
    urlStr.includes('/api')
  );

  if (isBackend) {
    try {
      const tenant = await AsyncStorage.getItem('tenant') || '';
      const token = await AsyncStorage.getItem('token');
      
      config = config || {};
      config.headers = config.headers || {};
      
      if (config.headers instanceof Headers) {
        config.headers.set('x-tenant-id', tenant);
        if (token) {
          config.headers.set('Authorization', `Bearer ${token}`);
        }
      } else {
        (config.headers as any)['x-tenant-id'] = tenant;
        if (token) {
          (config.headers as any)['Authorization'] = `Bearer ${token}`;
        }
      }
    } catch (e) {
      console.error('Error fetching tenant for request', e);
    }
  }
  return originalFetch(resource, config);
};

// Also intercept axios requests for components that use axios (like LoginScreen and ConfigurationsScreen)
axios.interceptors.request.use(async (config) => {
  const urlStr = config.url || '';
  const isBackend = urlStr && (
    urlStr.includes('5002') ||
    urlStr.includes('caldimproducts.com/transport') ||
    urlStr.includes('/api') ||
    urlStr.includes('ems-transport.onrender.com')
  );

  if (isBackend) {
    try {
      const tenant = await AsyncStorage.getItem('tenant') || '';
      const token = await AsyncStorage.getItem('token');
      
      config.headers['x-tenant-id'] = tenant;
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Error fetching tenant for axios request', e);
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Intercept axios responses to handle 401 Unauthorized globally
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Don't trigger session expired if the request was actually the login attempt failing
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/login')) {
        // Remove token and tenant on unauthorized
        await AsyncStorage.removeItem('token');
        // Alert user
        Alert.alert('Session Expired', 'Please log in again.');
        // Redirect to login
        reset([{ name: 'Login' }]);
      }
    }
    return Promise.reject(error);
  }
);

const Stack = createNativeStackNavigator();

function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <GlobalProvider>
          <NavigationContainer ref={navigationRef}>
            <Stack.Navigator 
              initialRouteName="Login"
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Main" component={DrawerNavigator} />
            </Stack.Navigator>
          </NavigationContainer>
        </GlobalProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
