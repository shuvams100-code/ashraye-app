import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Text,
  Alert,
} from 'react-native';
import { supabase } from './lib/supabase';
import LoginView from './components/LoginView';
import ProfileView from './components/ProfileView';
import RoleView from './components/RoleView';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold
} from '@expo-google-fonts/poppins';

type AppScreen = 'login' | 'profile' | 'role';

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [currentScreen, setCurrentScreen] = useState<AppScreen>('login');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('App initialized. fontsLoaded:', fontsLoaded);

    const checkSession = async () => {
      try {
        console.log('Checking Supabase session...');
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (data.session) {
          console.log('Session check: Authenticated');
          setCurrentScreen('role');
        } else {
          console.log('Session check: No session');
          setCurrentScreen('login');
        }
      } catch (error) {
        console.error('Error checking session:', error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []); // Only check session ONCE on mount

  // Font fallback: if fonts still aren't loaded after 3s, proceed anyway
  useEffect(() => {
    if (fontsLoaded) return;

    const fontTimer = setTimeout(() => {
      console.log('Font timeout: Proceeding without custom fonts');
      // We don't set fontsLoaded but we can use this to toggle a "ready" state if needed
      // For now, loading=false will trigger the renderContent anyway if we adjust the guard
    }, 3000);

    return () => clearTimeout(fontTimer);
  }, [fontsLoaded]);

  const renderContent = () => {
    // Show spinner ONLY while we are actively checking the session
    // Once loading is false, we render the screen (even if fonts are still loading)
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0EA5E9" />
          <Text style={[styles.loadingText, fontsLoaded && { fontFamily: 'Poppins_400Regular' }]}>
            Loading Ashraye...
          </Text>
        </View>
      );
    }

    switch (currentScreen) {
      case 'login':
        return <LoginView onLoginSuccess={() => setCurrentScreen('profile')} />;
      case 'profile':
        return (
          <ProfileView
            onContinue={() => setCurrentScreen('role')}
            onBack={() => setCurrentScreen('login')}
          />
        );
      case 'role':
        return (
          <RoleView
            onSelectBuyer={() => Alert.alert('Notice', 'Buyer Flow coming soon!')}
            onSelectSeller={() => Alert.alert('Notice', 'Seller Flow coming soon!')}
            onSignOut={() => setCurrentScreen('login')}
          />
        );
      default:
        return <LoginView onLoginSuccess={() => setCurrentScreen('profile')} />;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#000',
  },
});
