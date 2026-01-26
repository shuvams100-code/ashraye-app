import React, { useState, useEffect, useRef } from 'react';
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
    onContinue: (data: { fullName: string; phone: string; city: string; jobTitle?: string; company?: string }) => void;
    onBack: () => void;
    initialData?: { fullName: string; phone: string; city: string };
}

export default function ProfileView({ onContinue, onBack, initialData }: ProfileViewProps) {
    const [fullName, setFullName] = useState(initialData?.fullName || '');
    const [phoneNumber, setPhoneNumber] = useState(initialData?.phone || '');
    const [city, setCity] = useState(initialData?.city || '');
    const [jobTitle, setJobTitle] = useState('');
    const [company, setCompany] = useState('');
    const [locationLoading, setLocationLoading] = useState(false);

    // Autocomplete State
    const [suggestions, setSuggestions] = useState<Array<{ display_name: string }>>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

    useEffect(() => {
        // Auto-detect location on mount
        detectLocation();
    }, []);

    const fetchSuggestions = async (query: string) => {
        if (query.length < 3) {
            setSuggestions([]);
            return;
        }
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=3&countrycodes=in`, {
                headers: {
                    'User-Agent': 'AshrayeApp/1.0'
                }
            });
            const data = await response.json();
            if (Array.isArray(data)) {
                setSuggestions(data);
                setShowSuggestions(true);
            }
        } catch (error) {
            console.log('Autocomplete Error:', error);
        }
    };

    const handleCityChange = (text: string) => {
        setCity(text);
        if (searchTimeout.current) clearTimeout(searchTimeout.current);
        searchTimeout.current = setTimeout(() => {
            fetchSuggestions(text);
        }, 800); // 800ms debounce
    };

    const selectSuggestion = (address: string) => {
        // Extract City/Region from full address if needed, or just use full address for precision?
        // User wants "P-63..." so strict address is good.
        // But our backend expects "City"? 
        // Let's use the full display name for now as it's most useful.
        setCity(address);
        setSuggestions([]);
        setShowSuggestions(false);
    };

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
                        {/* City Input Wrapper with Z-Index for Dropdown */}
                        <View style={{ zIndex: 50, elevation: 50 }}>
                            <View style={styles.fieldContainer}>
                                <TextInput
                                    style={[styles.fieldInput, { flex: 1 }]}
                                    placeholder="Type or use GPS"
                                    placeholderTextColor="#A0AEC0"
                                    value={city}
                                    onChangeText={handleCityChange}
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
                            {/* Suggestions List Dropdown */}
                            {showSuggestions && suggestions.length > 0 && (
                                <View style={styles.suggestionsContainer}>
                                    {suggestions.map((item, index) => (
                                        <TouchableOpacity
                                            key={index}
                                            style={styles.suggestionItem}
                                            onPress={() => selectSuggestion(item.display_name)}
                                        >
                                            <Ionicons name="location-outline" size={18} color="#64748B" style={{ marginRight: 10 }} />
                                            <Text style={styles.suggestionText} numberOfLines={2}>
                                                {item.display_name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>

                        <View style={styles.fieldLabelContainer}>
                            <Text style={styles.fieldLabel}>Profession / Occupation</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <View style={[styles.fieldContainer, { flex: 1.2 }]}>
                                <TextInput
                                    style={styles.fieldInput}
                                    placeholder="Ex. Business, Investor"
                                    placeholderTextColor="#A0AEC0"
                                    value={jobTitle}
                                    onChangeText={setJobTitle}
                                />
                            </View>
                            <View style={[styles.fieldContainer, { flex: 0.8 }]}>
                                <TextInput
                                    style={styles.fieldInput}
                                    placeholder="Company (Opt)"
                                    placeholderTextColor="#A0AEC0"
                                    value={company}
                                    onChangeText={setCompany}
                                />
                            </View>
                        </View>

                        <TouchableOpacity
                            style={[styles.buttonWrapper, { marginTop: 40, zIndex: 1 }]}
                            onPress={() => {
                                if (!fullName || !phoneNumber || !city) {
                                    Alert.alert('Missing Info', 'Please fill in all fields to continue.');
                                    return;
                                }
                                onContinue({ fullName, phone: phoneNumber, city, jobTitle, company });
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
    suggestionsContainer: {
        position: 'absolute',
        top: '100%',
        marginTop: 6,
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 8,
        paddingHorizontal: 5,
        // Stronger shadow for overlay effect
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 20, // ensure it floats above other elevated elements
        zIndex: 100,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    suggestionText: {
        flex: 1,
        color: '#334155',
        fontSize: 14,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
        lineHeight: 20,
    },
});
