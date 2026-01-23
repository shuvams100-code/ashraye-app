import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    SafeAreaView,
    TextInput,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';

interface ProfileViewProps {
    onContinue: (data: { fullName: string; phone: string; city: string }) => void;
    onBack: () => void;
}

export default function ProfileView({ onContinue, onBack }: ProfileViewProps) {
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [city, setCity] = useState('');
    const [locationLoading, setLocationLoading] = useState(false);

    const detectLocation = async () => {
        setLocationLoading(true);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Please allow location access to auto-detect your city.');
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            let reverseResult = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            });

            if (reverseResult.length > 0) {
                const item = reverseResult[0];
                const cityName = item.city || item.region || item.district || '';
                setCity(cityName);
            }
        } catch (error: any) {
            Alert.alert('Location Error', 'Could not detect location. Please type manually.');
        } finally {
            setLocationLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, width: '100%' }}
        >
            <SafeAreaView style={styles.safeAreaProfile}>
                <View style={styles.profileHeader}>
                    <TouchableOpacity
                        style={styles.backButtonProfile}
                        onPress={onBack}
                    >
                        <Ionicons name="arrow-back-outline" size={28} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.profileHeaderTitle}>Tell us about yourself</Text>
                </View>

                <View style={styles.mainContentProfile}>
                    <Text style={styles.verifySubtitle}>We'll use this to personalize your experience on Ashraye</Text>

                    <View style={styles.inputContainer}>
                        <View style={styles.fieldLabelContainer}>
                            <Text style={styles.fieldLabel}>Full Name</Text>
                        </View>
                        <View style={styles.fieldContainer}>
                            <TextInput
                                style={styles.fieldInput}
                                placeholder="Ex. Shuvashis Sen"
                                placeholderTextColor="#A0AEC0"
                                value={fullName}
                                onChangeText={setFullName}
                            />
                        </View>

                        <View style={styles.fieldLabelContainer}>
                            <Text style={styles.fieldLabel}>Phone Number</Text>
                        </View>
                        <View style={styles.fieldContainer}>
                            <TextInput
                                style={styles.fieldInput}
                                placeholder="Enter 10-digit number"
                                placeholderTextColor="#A0AEC0"
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                keyboardType="phone-pad"
                            />
                        </View>

                        <View style={styles.fieldLabelContainer}>
                            <Text style={styles.fieldLabel}>Current City</Text>
                        </View>
                        <View style={styles.fieldContainer}>
                            <TextInput
                                style={[styles.fieldInput, { flex: 1 }]}
                                placeholder="Type or use GPS"
                                placeholderTextColor="#A0AEC0"
                                value={city}
                                onChangeText={setCity}
                            />
                            <TouchableOpacity
                                style={styles.locationButton}
                                onPress={detectLocation}
                                disabled={locationLoading}
                            >
                                <LinearGradient
                                    colors={['#0EA5E9', '#2563EB']}
                                    style={styles.locationIconInner}
                                >
                                    {locationLoading ? (
                                        <ActivityIndicator size="small" color="#FFF" />
                                    ) : (
                                        <Ionicons name="location" size={18} color="#FFF" />
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={[styles.buttonWrapper, { marginTop: 40 }]}
                            onPress={() => {
                                if (!fullName || !phoneNumber || !city) {
                                    Alert.alert('Missing Info', 'Please fill in all fields to continue.');
                                    return;
                                }
                                onContinue({ fullName, phone: phoneNumber, city });
                            }}
                        >
                            <LinearGradient
                                colors={['#E11D48', '#C026D3']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.primaryButton}
                            >
                                <Text style={styles.buttonText}>Continue</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    safeAreaProfile: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingTop: Platform.OS === 'android' ? 40 : 0,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 25,
        paddingVertical: 15,
        marginBottom: 10,
    },
    backButtonProfile: {
        marginRight: 15,
        padding: 5,
    },
    profileHeaderTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
    },
    mainContentProfile: {
        flex: 1,
        paddingHorizontal: 30,
    },
    verifySubtitle: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 25,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    inputContainer: {
        width: '100%',
        gap: 12,
    },
    fieldLabelContainer: {
        marginTop: 12,
        marginBottom: 6,
    },
    fieldLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#475569',
        marginLeft: 10,
        fontFamily: 'Poppins_600SemiBold',
    },
    fieldContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 50,
        width: '100%',
        paddingLeft: 22,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    fieldInput: {
        flex: 1,
        paddingVertical: 18,
        fontSize: 16,
        color: '#1E293B',
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    locationButton: {
        paddingRight: 6,
    },
    locationIconInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonWrapper: {
        width: '100%',
        borderRadius: 50,
        // Button Shadow
        shadowColor: '#E11D48',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 6,
    },
    primaryButton: {
        width: '100%',
        paddingVertical: 18,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 0.5,
        fontFamily: 'Poppins_600SemiBold',
    },
});
