import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Text,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { supabase } from './lib/supabase';
import LoginView from './components/LoginView';
import ProfileView from './components/ProfileView';
import RoleView from './components/RoleView';
import { updateUserProfile } from './lib/supabase';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold
} from '@expo-google-fonts/poppins';

type AppScreen = 'login' | 'profile' | 'role' | 'home';

interface ProfileData {
  fullName: string;
  phone: string;
  city: string;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [currentScreen, setCurrentScreen] = useState<AppScreen>('login');
  const [loading, setLoading] = useState(true);
  const [tempProfile, setTempProfile] = useState<ProfileData>({ fullName: '', phone: '', city: '' });
  const [userRole, setUserRole] = useState<'buyer' | 'seller' | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    console.log('App initialized. fontsLoaded:', fontsLoaded);

    const checkSession = async () => {
      try {
        console.log('Checking Supabase session...');
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (data.session) {
          console.log('Session check: Authenticated');
          // Check if profile already exists in Supabase
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.session.user.id)
            .single();

          if (profileData && profileData.role) {
            setUserRole(profileData.role as 'buyer' | 'seller');
            setCurrentScreen('home');
          } else {
            setCurrentScreen('profile');
          }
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

  const handleRoleSelection = async (role: 'buyer' | 'seller') => {
    setIsSaving(true);
    try {
      await updateUserProfile({
        full_name: tempProfile.fullName,
        phone_number: tempProfile.phone,
        city: tempProfile.city,
        role: role,
      });
      setUserRole(role);
      setCurrentScreen('home');
    } catch (error: any) {
      Alert.alert('Error Saving Profile', error.message);
    } finally {
      setIsSaving(false);
    }
  };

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
            onContinue={(data: ProfileData) => {
              setTempProfile(data);
              setCurrentScreen('role');
            }}
            onBack={() => setCurrentScreen('login')}
          />
        );
      case 'role':
        return (
          <RoleView
            onSelectRole={handleRoleSelection}
            onSignOut={() => setCurrentScreen('login')}
            loading={isSaving}
          />
        );
      case 'home':
        return (
          <SafeAreaView style={styles.centerContainer}>
            <Text style={[styles.homeTitle, fontsLoaded && { fontFamily: 'Poppins_700Bold' }]}>
              Welcome, {tempProfile.fullName || 'User'}!
            </Text>
            <Text style={[styles.homeSubtitle, fontsLoaded && { fontFamily: 'Poppins_400Regular' }]}>
              You are signed in as a {userRole}.
            </Text>
            <TouchableOpacity
              style={styles.signOutButton}
              onPress={async () => {
                await supabase.auth.signOut();
                setCurrentScreen('login');
              }}
            >
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </SafeAreaView>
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
  homeTitle: {
    fontSize: 24,
    color: '#1E293B',
    marginBottom: 8,
  },
  homeSubtitle: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 30,
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
  },
  signOutText: {
    color: '#E11D48',
    fontWeight: '700',
  }
});
