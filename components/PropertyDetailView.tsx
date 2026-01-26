import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    Image,
    ScrollView,
    Dimensions,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
    Platform,
    Linking,
    Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    X,
    ChevronLeft,
    Share2,
    Heart,
    Home,
    Maximize2,
    Bath,
    MapPin,
    MessageCircle,
    CheckCircle2,
    Zap,
    Flag,
    Building2,
    Info
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Property {
    id: number;
    title: string;
    price: string;
    image: string;
    location: string;
    bhk: string;
    type: string;
    area: string;
    amenities: string[];
    description: string;
    gallery: string[];
    is_agent?: boolean;
    rera_registration_number?: string;
}

export default function PropertyDetailView({
    property,
    onBack
}: {
    property: Property;
    onBack: () => void;
}) {
    const insets = useSafeAreaInsets();
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    const openMap = () => {
        const url = Platform.select({
            ios: `maps:0,0?q=${encodeURIComponent(property.location)}`,
            android: `geo:0,0?q=${encodeURIComponent(property.location)}`,
        });

        if (url) {
            Linking.openURL(url).catch((err) => console.error('Error opening maps:', err));
        }
    };

    const handleReport = () => {
        Alert.alert(
            'Report Listing',
            'Is there something wrong with this listing?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Scam / Fraud',
                    style: 'destructive',
                    onPress: () => Alert.alert('Reported', 'Thank you. We will investigate this listing within 24 hours.')
                },
                {
                    text: 'Incorrect Info',
                    onPress: () => Alert.alert('Reported', 'Thank you. We will investigate this listing.')
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Header / Navigation */}
            <View style={[styles.header, { top: Math.max(insets.top, 20) + 15 }]}>
                <TouchableOpacity onPress={onBack} style={styles.headerButton}>
                    <ChevronLeft size={24} color="#1E293B" />
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.headerButton} onPress={handleReport}>
                        <Flag size={20} color="#64748B" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerButton}>
                        <Share2 size={20} color="#1E293B" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerButton}>
                        <Heart size={20} color="#E11D48" />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Image Gallery */}
                <View style={styles.galleryContainer}>
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onScroll={(e) => {
                            const offset = e.nativeEvent.contentOffset.x;
                            setActiveImageIndex(Math.round(offset / SCREEN_WIDTH));
                        }}
                        scrollEventThrottle={16}
                    >
                        {property.gallery.map((img, index) => (
                            <Image key={index} source={{ uri: img }} style={styles.galleryImage} />
                        ))}
                    </ScrollView>

                    {/* Pagination Indicators */}
                    <View style={styles.pagination}>
                        {property.gallery.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.paginationDot,
                                    activeImageIndex === index && styles.paginationDotActive
                                ]}
                            />
                        ))}
                    </View>
                </View>

                {/* Property Info */}
                <View style={styles.infoContainer}>
                    {/* Top Info Row: Type & Verified Badge */}
                    <View style={styles.verifiedBadgeRow}>
                        <Text style={styles.propertyTypeText}>
                            {property.bhk} • {property.type}
                        </Text>

                        {/* RERA / Owner Badge */}
                        {property.is_agent ? (
                            <View style={[styles.verifiedBadge, { backgroundColor: '#F0F9FF', borderColor: '#0EA5E9' }]}>
                                <Building2 size={12} color="#0EA5E9" />
                                <Text style={[styles.verifiedText, { color: '#0EA5E9' }]}>
                                    RERA: {property.rera_registration_number || 'PENDING'}
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.verifiedBadge}>
                                <CheckCircle2 size={12} color="#10B981" fill="#DCFCE7" />
                                <Text style={styles.verifiedText}>DIRECT OWNER</Text>
                            </View>
                        )}
                    </View>

                    {/* Content will be added here based on your instructions */}
                    <View style={{ height: 400 }} />
                </View>
            </ScrollView>

            {/* Sticky Action Bar */}
            <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]}>
                <TouchableOpacity style={styles.messageButton}>
                    <MessageCircle size={24} color="#0EA5E9" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.unlockButtonWrapper} activeOpacity={0.8}>
                    <LinearGradient
                        colors={['#0EA5E9', '#2563EB']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.unlockButton}
                    >
                        <Text style={styles.unlockButtonText}>Unlock Contact</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        position: 'absolute',
        // top logic managed in component style
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        zIndex: 10,
    },
    headerButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    headerActions: {
        flexDirection: 'row',
        gap: 12,
    },
    scrollContent: {
        flexGrow: 1,
    },
    galleryContainer: {
        height: 400,
        width: '100%',
        backgroundColor: '#F1F5F9',
    },
    galleryImage: {
        width: SCREEN_WIDTH,
        height: 400,
        resizeMode: 'cover',
    },
    pagination: {
        position: 'absolute',
        bottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 6,
    },
    paginationDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
    },
    paginationDotActive: {
        backgroundColor: '#FFFFFF',
        width: 20,
    },
    infoContainer: {
        padding: 24,
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        marginTop: -30,
        minHeight: 500,
    },
    verifiedBadgeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: -16, // Pulls it slightly up towards the image edge
        marginBottom: 20,
    },
    propertyTypeText: {
        fontSize: 18,
        fontWeight: '700',
        fontFamily: Platform.OS === 'ios' ? 'Poppins-Bold' : 'Poppins_700Bold', // Ensuring consistency
        color: '#1E293B',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#DCFCE7',
        gap: 4,
    },
    verifiedText: {
        fontSize: 9,
        fontWeight: '900',
        fontFamily: Platform.OS === 'ios' ? 'Poppins-Bold' : 'Poppins_700Bold',
        color: '#166534',
        letterSpacing: 0.5,
    },
    price: {
        fontSize: 28,
        fontWeight: '900',
        color: '#0EA5E9',
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
        marginTop: 8,
    },
    locationWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 4,
    },
    location: {
        fontSize: 14,
        color: '#64748B',
    },
    specsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 24,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#F1F5F9',
    },
    specItem: {
        alignItems: 'center',
        gap: 8,
    },
    specIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#F0F9FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    specLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
    },
    section: {
        marginTop: 32,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 12,
    },
    description: {
        fontSize: 15,
        lineHeight: 24,
        color: '#64748B',
    },
    amenitiesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    amenityTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        gap: 8,
    },
    amenityText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#166534',
    },
    actionBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        paddingTop: 16,
        flexDirection: 'row',
        gap: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 10,
    },
    messageButton: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#F0F9FF',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#0EA5E9',
    },
    unlockButtonWrapper: {
        flex: 1,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    unlockButton: {
        flex: 1,
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
    },
    unlockButtonText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    badgeRow: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    premiumBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 6,
    },
    premiumText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
});
