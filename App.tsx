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
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { supabase } from './lib/supabase';
import LoginView from './components/LoginView';
import ProfileView from './components/ProfileView';
import RoleView from './components/RoleView';
import PreferencesView from './components/PreferencesView';
import SwipeDeck from './components/SwipeDeck';
import UserProfileView from './components/UserProfileView';
import PropertyDetailView from './components/PropertyDetailView';
import SellerDashboard from './components/SellerDashboard';
import AddPropertyView from './components/AddPropertyView';
import PropertyFormView from './components/PropertyFormView';
import { updateUserProfile } from './lib/supabase';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold
} from '@expo-google-fonts/poppins';

type AppScreen = 'login' | 'profile' | 'role' | 'preferences' | 'home' | 'user-profile' | 'property-detail' | 'seller-home' | 'add-property' | 'property-form';

interface ProfileData {
  fullName: string;
  phone: string;
  city: string;
  intent?: 'buy' | 'rent';
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [currentScreen, setCurrentScreen] = useState<AppScreen>('login');
  const [loading, setLoading] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState('Initializing...');
  const [userPreferences, setUserPreferences] = useState<{ intent: 'buy' | 'rent'; propertyType?: string } | null>(null);
  const [tempProfile, setTempProfile] = useState<ProfileData>({ fullName: '', phone: '', city: '' });
  const [userRole, setUserRole] = useState<'buyer' | 'seller' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [selectedPlot, setSelectedPlot] = useState<number | null>(null);
  const [plotPropertyMap, setPlotPropertyMap] = useState<Record<number, any>>({});

  const fetchUsedPlots = useCallback(async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('seller_id', userData.user.id);

      if (error) throw error;

      const map: Record<number, any> = {};
      data.forEach(p => {
        map[p.plot_number] = p;
      });
      setPlotPropertyMap(map);
    } catch (err) {
      console.error('Error fetching used plots:', err);
    }
  }, []);

  const checkUserStatus = useCallback(async () => {
    setLoading(true);
    setLoadingStatus('Checking session...');
    try {
      console.log('Checking Supabase session...');
      const sessionPromise = supabase.auth.getSession();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Supabase timeout')), 8000)
      );

      const { data, error } = await Promise.race([sessionPromise, timeoutPromise]) as any;

      if (error) throw error;

      if (data.session) {
        setLoadingStatus('Fetching profile...');
        console.log('Session check: Authenticated', data.session.user.id);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single();

        console.log('Profile Fetch Result:', { profileData, profileError });

        if (profileError && profileError.code !== 'PGRST116') throw profileError;

        // Check 1: Missing Profile Basics (Name/CIty)
        if (!profileData || !profileData.full_name || !profileData.city) {
          console.log('Routing to: Profile Setup');
          setCurrentScreen('profile');
        }
        // Check 2: Missing Role
        else if (!profileData.role) {
          console.log('Routing to: Role Selection');
          setTempProfile({
            fullName: profileData.full_name,
            phone: profileData.phone_number,
            city: profileData.city
          });
          setCurrentScreen('role');
        }
        // Check 3: Buyer missing preferences
        else if (profileData.role === 'buyer' && (!profileData.preferences || Object.keys(profileData.preferences).length === 0)) {
          console.log('Routing to: Preference Wizard');
          setUserRole('buyer');
          setTempProfile({
            fullName: profileData.full_name,
            phone: profileData.phone_number,
            city: profileData.city
          });
          setCurrentScreen('preferences');
        }
        // Check 4: All Good -> Home
        else {
          console.log('Routing to: Home');
          setUserRole(profileData.role as 'buyer' | 'seller');
          setTempProfile({
            fullName: profileData.full_name,
            phone: profileData.phone_number,
            city: profileData.city,
          });
          if (profileData.preferences) {
            setUserPreferences(profileData.preferences);
          }
          if (profileData.role === 'seller') {
            fetchUsedPlots();
            setCurrentScreen('seller-home');
          } else {
            setCurrentScreen('home');
          }
        }
      } else {
        console.log('Session check: No session');
        setCurrentScreen('login');
      }
    } catch (error: any) {
      console.error('Error in checkUserStatus:', error);
      setLoadingStatus(`Error: ${error.message || 'Unknown'}`);
      setCurrentScreen('login');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    console.log('App initialized. fontsLoaded:', fontsLoaded);
    checkUserStatus();

    // Universal safety timeout
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 15000);

    return () => clearTimeout(safetyTimer);
  }, []);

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
      if (role === 'buyer') {
        setCurrentScreen('preferences');
      } else { // Seller
        setCurrentScreen('seller-home');
      }
    } catch (error: any) {
      Alert.alert('Error Saving Profile', error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleProfileUpdate = async (updatedData: ProfileData) => {
    // We update the backend, keeping the current role
    try {
      await updateUserProfile({
        full_name: updatedData.fullName,
        phone_number: updatedData.phone,
        city: updatedData.city,
        role: userRole || 'buyer', // Fallback, though userRole should be set if viewing profile
      });
      console.log('Profile updated successfully');
      setTempProfile(updatedData);
    } catch (error) {
      console.error('Update failed:', error);
      throw error; // Re-throw to let the child component handle the Alert/UI state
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
            {loadingStatus}
          </Text>
          {!fontsLoaded && (
            <Text style={{ fontSize: 10, color: '#999', marginTop: 10 }}>
              (Still loading fonts...)
            </Text>
          )}
        </View>
      );
    }

    switch (currentScreen) {
      case 'login':
        return <LoginView onLoginSuccess={checkUserStatus} />;
      case 'profile':
        return (
          <ProfileView
            initialData={tempProfile}
            onContinue={async (data) => {
              // Save profile data IMMEDIATELY before moving to Role
              setLoading(true);
              setLoadingStatus('Saving Profile...');
              try {
                await updateUserProfile({
                  full_name: data.fullName,
                  phone_number: data.phone,
                  city: data.city,
                  job_title: data.jobTitle,
                  company: data.company
                });
                setTempProfile(data); // Note: Simple temp profile might miss these, but they are saved to DB
                setCurrentScreen('role');
              } catch (error: any) {
                Alert.alert('Error', error.message);
              } finally {
                setLoading(false);
              }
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
      case 'preferences':
        return <PreferencesView
          onComplete={() => setCurrentScreen('home')}
          onBack={() => setCurrentScreen('role')}
        />;
      case 'user-profile':
        return <UserProfileView
          onBack={() => {
            if (userRole === 'seller') {
              setCurrentScreen('seller-home');
            } else {
              setCurrentScreen('home');
            }
          }}
          profileData={tempProfile}
          onUpdate={handleProfileUpdate}
          onLogout={async () => {
            await supabase.auth.signOut();
            setCurrentScreen('login');
          }}
          onDeleteAccount={() => {
            Alert.alert(
              'Delete Account',
              'Are you sure you want to delete your account? This action cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: async () => {
                    setLoading(true);
                    const { error } = await supabase.rpc('delete_user');

                    if (!error) {
                      await supabase.auth.signOut();
                      setCurrentScreen('login');
                      Alert.alert('Account Deleted', 'Your account and all data have been permanently removed.');
                    } else {
                      Alert.alert('Error', 'Could not delete account. Please try again.');
                      console.error('Delete error:', error);
                    }
                    setLoading(false);
                  }
                }
              ]
            );
          }}
        />;
      case 'home':
        return <SwipeDeck
          onOpenProfile={() => setCurrentScreen('user-profile')}
          onLogout={async () => {
            await supabase.auth.signOut();
            setCurrentScreen('login');
          }}
          userIntent={userPreferences?.intent || 'buy'}
          userPropertyType={userPreferences?.propertyType}
          userName={tempProfile.fullName}
          onSelectProperty={(property) => {
            setSelectedProperty(property);
            setCurrentScreen('property-detail');
          }}
        />;
      case 'seller-home':
        return <SellerDashboard
          userName={tempProfile.fullName}
          onAddProperty={() => {
            setSelectedProperty(null);
            setCurrentScreen('add-property');
          }}
          onOpenProfile={() => setCurrentScreen('user-profile')}
          onLogout={async () => {
            await supabase.auth.signOut();
            setCurrentScreen('login');
          }}
          onListingDeleted={fetchUsedPlots}
          onSelectProperty={(property) => {
            setSelectedProperty(property);
            setSelectedPlot(property.plot_number);
            setCurrentScreen('property-form');
          }}
        />;
      case 'add-property':
        return <AddPropertyView
          onBack={() => setCurrentScreen('seller-home')}
          onSelectPlot={(plot) => {
            setSelectedPlot(plot);
            setSelectedProperty(plotPropertyMap[plot] || null);
            setCurrentScreen('property-form');
          }}
          usedPlots={Object.keys(plotPropertyMap).map(Number)}
        />;
      case 'property-form':
        return <PropertyFormView
          plotNumber={selectedPlot || 1}
          initialData={selectedProperty}
          initialViewMode={selectedProperty ? 'listing_review' : 'form'}
          onBack={() => {
            if (selectedProperty && currentScreen === 'property-form') {
              setCurrentScreen('seller-home');
            } else {
              setCurrentScreen('add-property');
            }
          }}
          onSuccess={() => {
            fetchUsedPlots();
            setCurrentScreen('seller-home');
          }}
        />;
      case 'property-detail':
        return <PropertyDetailView
          property={selectedProperty}
          onBack={() => setCurrentScreen('home')}
        />;
      default:
        return <LoginView onLoginSuccess={checkUserStatus} />;
    }
  };

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        {renderContent()}
      </View>
    </SafeAreaProvider>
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
