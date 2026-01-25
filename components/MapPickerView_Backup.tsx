import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    TextInput,
    ActivityIndicator,
    Dimensions,
    Platform,
    Alert
} from 'react-native';
import { ChevronLeft, Search, MapPin, Navigation, Check, Map as MapIcon } from 'lucide-react-native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';

interface Region {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
}

let MapView: any = null;
if (Platform.OS !== 'web') {
    try {
        MapView = require('react-native-maps').default;
    } catch (e) {
        console.warn('MapView failed to load', e);
    }
}

const { width, height } = Dimensions.get('window');

interface MapPickerViewProps {
    onBack: () => void;
    onConfirm: (location: { lat: number, lng: number }, address: string) => void;
    initialLocation?: { lat: number, lng: number } | null;
}

export default function MapPickerView({ onBack, onConfirm, initialLocation }: MapPickerViewProps) {
    const [region, setRegion] = useState<Region>({
        latitude: initialLocation?.lat || 28.6139, // Default to New Delhi
        longitude: initialLocation?.lng || 77.2090,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
    });

    const [searchQuery, setSearchQuery] = useState('');
    const [address, setAddress] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const mapRef = useRef<any>(null);

    useEffect(() => {
        if (!initialLocation) {
            getCurrentLocation();
        } else {
            reverseGeocode(initialLocation.lat, initialLocation.lng);
        }
    }, []);

    const getCurrentLocation = async () => {
        setIsLoading(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Please allow location access to use this feature.');
                setIsLoading(false);
                return;
            }

            const loc = await Location.getCurrentPositionAsync({});
            const newRegion = {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
            };
            setRegion(newRegion);
            mapRef.current?.animateToRegion(newRegion, 1000);
            reverseGeocode(loc.coords.latitude, loc.coords.longitude);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const reverseGeocode = async (lat: number, lng: number) => {
        try {
            const result = await Location.reverseGeocodeAsync({
                latitude: lat,
                longitude: lng,
            });

            if (result.length > 0) {
                const item = result[0];
                const addr = `${item.name ? item.name + ', ' : ''}${item.street ? item.street + ', ' : ''}${item.district ? item.district + ', ' : ''}${item.city ? item.city : ''}`;
                setAddress(addr);
                setSearchQuery(addr);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        try {
            const result = await Location.geocodeAsync(searchQuery);
            if (result.length > 0) {
                const newRegion = {
                    latitude: result[0].latitude,
                    longitude: result[0].longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                };
                setRegion(newRegion);
                mapRef.current?.animateToRegion(newRegion, 1000);
                setAddress(searchQuery);
            } else {
                Alert.alert('Not Found', 'Could not find that location.');
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'An error occurred while searching.');
        } finally {
            setIsSearching(false);
        }
    };

    const handleRegionChangeComplete = (newRegion: Region) => {
        setRegion(newRegion);
        reverseGeocode(newRegion.latitude, newRegion.longitude);
    };

    const handleConfirm = () => {
        onConfirm({ lat: region.latitude, lng: region.longitude }, address);
    };

    return (
        <View style={styles.container}>
            {Platform.OS === 'web' || !MapView ? (
                <View style={styles.webMapPlaceholder}>
                    <MapIcon size={64} color="#94A3B8" />
                    <Text style={styles.webMapText}>Map Preview is available on Mobile Apps</Text>
                    <Text style={styles.webMapSubtext}>Use Expo Go to test live map interactions</Text>
                </View>
            ) : (
                <MapView
                    ref={mapRef}
                    style={styles.map}
                    initialRegion={region}
                    onRegionChangeComplete={handleRegionChangeComplete}
                    showsUserLocation={true}
                    showsMyLocationButton={false}
                />
            )}

            {/* Top Search Bar */}
            <SafeAreaView style={styles.overlayTop}>
                <View style={styles.searchHeader}>
                    <TouchableOpacity style={styles.backButton} onPress={onBack}>
                        <ChevronLeft size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <View style={styles.searchContainer}>
                        <Search size={18} color="#94A3B8" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter address manually..."
                            placeholderTextColor="#94A3B8"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            onSubmitEditing={handleSearch}
                            returnKeyType="search"
                        />
                        {isSearching && <ActivityIndicator size="small" color="#0EA5E9" />}
                    </View>
                </View>
            </SafeAreaView>

            {/* Central Pin Indicator */}
            <View style={styles.markerFixed} pointerEvents="none">
                <View style={styles.markerContainer}>
                    <View style={styles.markerPulse} />
                    <MapPin size={36} color="#F43F5E" fill="#F43F5E" />
                </View>
            </View>

            {/* Bottom Actions */}
            <View style={styles.overlayBottom}>
                <TouchableOpacity
                    style={styles.currentLocationButton}
                    onPress={getCurrentLocation}
                    activeOpacity={0.8}
                >
                    <Navigation size={20} color="#0EA5E9" />
                </TouchableOpacity>

                <View style={styles.addressCard}>
                    <View style={styles.addressInfo}>
                        <Text style={styles.addressLabel}>Selected Location</Text>
                        <Text style={styles.addressText} numberOfLines={2}>
                            {isLoading ? 'Fetching location...' : (address || 'Select a spot on the map')}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.confirmButtonContainer}
                        onPress={handleConfirm}
                        disabled={isLoading}
                    >
                        <LinearGradient
                            colors={['#8B5CF6', '#F43F5E']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.confirmButton}
                        >
                            <Text style={styles.confirmButtonText}>Confirm Location</Text>
                            <Check size={20} color="#FFFFFF" strokeWidth={3} />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    map: {
        width: width,
        height: height,
    },
    webMapPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        padding: 40,
        gap: 16,
    },
    webMapText: {
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        color: '#475569',
        textAlign: 'center',
    },
    webMapSubtext: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        textAlign: 'center',
    },
    overlayTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
    },
    searchHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'android' ? 40 : 10,
        gap: 12,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    searchContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        height: 50,
        borderRadius: 25,
        paddingHorizontal: 16,
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#1E293B',
    },
    markerFixed: {
        position: 'absolute',
        top: height / 2 - 36, // Adjust for pin height
        left: width / 2 - 18,
        zIndex: 5,
    },
    markerContainer: {
        alignItems: 'center',
    },
    markerPulse: {
        position: 'absolute',
        bottom: 0,
        width: 12,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    overlayBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        gap: 16,
    },
    currentLocationButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'flex-end',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    addressCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 10,
        gap: 20,
    },
    addressInfo: {
        gap: 4,
    },
    addressLabel: {
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
        color: '#94A3B8',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    addressText: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        lineHeight: 22,
    },
    confirmButtonContainer: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    confirmButton: {
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    confirmButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },
});
