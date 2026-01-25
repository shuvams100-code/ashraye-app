import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    TextInput,
    ActivityIndicator,
    Dimensions,
    Platform
} from 'react-native';
import { ChevronLeft, Search, MapPin, Navigation, Check, Map as MapIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

interface MapPickerViewProps {
    onBack: () => void;
    onConfirm: (location: { lat: number, lng: number }, address: string) => void;
    initialLocation?: { lat: number, lng: number } | null;
}

export default function MapPickerView({ onBack, onConfirm, initialLocation }: MapPickerViewProps) {
    const [address, setAddress] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleConfirm = () => {
        onConfirm({ lat: 28.6139, lng: 77.2090 }, address || 'New Delhi, India');
    };

    return (
        <View style={styles.container}>
            <View style={styles.webMapPlaceholder}>
                <MapIcon size={64} color="#94A3B8" />
                <Text style={styles.webMapText}>Map Preview is only available on Mobile Apps</Text>
                <Text style={styles.webMapSubtext}>Please use the Expo Go app on your phone to pinpoint the exact location.</Text>
            </View>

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
                            placeholder="Address typing supported on web..."
                            placeholderTextColor="#94A3B8"
                            value={searchQuery}
                            onChangeText={(text) => {
                                setSearchQuery(text);
                                setAddress(text);
                            }}
                        />
                    </View>
                </View>
            </SafeAreaView>

            {/* Bottom Actions */}
            <View style={styles.overlayBottom}>
                <View style={styles.addressCard}>
                    <View style={styles.addressInfo}>
                        <Text style={styles.addressLabel}>Selected Location</Text>
                        <Text style={styles.addressText} numberOfLines={2}>
                            {address || 'Type an address above to continue'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.confirmButtonContainer}
                        onPress={handleConfirm}
                    >
                        <LinearGradient
                            colors={['#8B5CF6', '#F43F5E']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.confirmButton}
                        >
                            <Text style={styles.confirmButtonText}>Confirm & Continue</Text>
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
        paddingTop: 10,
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
    overlayBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        gap: 16,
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
