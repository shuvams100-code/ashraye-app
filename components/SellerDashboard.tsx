import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
    Platform,
    Dimensions,
    Alert,
    ScrollView,
    Image,
    ActivityIndicator
} from 'react-native';
import {
    Plus,
    Home,
    MessageCircle,
    User,
    BarChart3,
    Sparkles,
    ChevronRight,
    MapPin,
    ArrowUpRight,
    Trash2,
    Eye,
    Heart,
    Bell,
    TrendingUp
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');

interface SellerDashboardProps {
    userName: string;
    onAddProperty: () => void;
    onOpenProfile: () => void;
    onLogout: () => void;
    onListingDeleted?: () => void;
    onSelectProperty: (property: Property) => void;
}

interface Property {
    id: string;
    property_name: string;
    price: number;
    images: string[];
    transaction_type: string;
    status: string;
    plot_number: number;
    impressions?: number;
    taps?: number;
    hearts?: number;
    shares?: number;
}

export default function SellerDashboard({
    userName,
    onAddProperty,
    onOpenProfile,
    onLogout,
    onListingDeleted,
    onSelectProperty,
}: SellerDashboardProps) {
    const insets = useSafeAreaInsets();
    const [properties, setProperties] = React.useState<Property[]>([]);
    const [analytics, setAnalytics] = React.useState({ total_views: 0, total_leads: 0, weekly_growth: 0 });
    const [loading, setLoading] = React.useState(true);

    const fetchProperties = React.useCallback(async () => {
        try {
            setLoading(true);
            const { data: userData } = await supabase.auth.getUser();
            if (!userData.user) return;

            const { data, error } = await supabase
                .from('properties')
                .select('*')
                .eq('seller_id', userData.user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setProperties(data || []);

            // Fetch Real Authenticated Analytics
            const { data: analyticsData, error: analyticsError } = await supabase
                .rpc('get_seller_analytics', { p_seller_id: userData.user.id });

            if (analyticsError) console.error('Error fetching analytics:', analyticsError);
            if (analyticsData) {
                setAnalytics(analyticsData);
            }
        } catch (err) {
            console.error('Error fetching properties:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const formatCurrency = (value: number) => {
        if (value >= 10000000) return `₹ ${(value / 10000000).toFixed(1).replace('.0', '')} Cr`;
        if (value >= 100000) return `₹ ${(value / 100000).toFixed(1).replace('.0', '')} L`;
        return `₹ ${value.toLocaleString('en-IN')}`;
    };

    const handleDeleteProperty = async (id: string, propertyName: string) => {
        Alert.alert(
            'Delete Listing',
            `Are you sure you want to delete "${propertyName}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const { error } = await supabase
                                .from('properties')
                                .delete()
                                .eq('id', id);

                            if (error) throw error;

                            Alert.alert('Success', 'Listing deleted successfully.');
                            fetchProperties();
                            if (onListingDeleted) onListingDeleted();
                        } catch (err) {
                            console.error('Error deleting property:', err);
                            Alert.alert('Error', 'Failed to delete listing.');
                        }
                    }
                }
            ]
        );
    };

    React.useEffect(() => {
        fetchProperties();
    }, [fetchProperties]);

    const renderEmptyState = () => (
        <View style={styles.content}>
            <View style={styles.iconContainer}>
                <LinearGradient
                    colors={['#0EA5E9', '#8B5CF6']}
                    style={styles.gradientCircle}
                >
                    <Sparkles size={40} color="#FFFFFF" />
                </LinearGradient>
            </View>

            <Text style={styles.title}>Your property empire starts here</Text>
            <Text style={styles.subtitle}>
                List your first property and reach thousands of verified buyers instantly.
            </Text>

            <View style={styles.statsPlaceholder}>
                <View style={styles.statItem}>
                    <BarChart3 size={20} color="#64748B" />
                    <Text style={styles.statLabel}>Manage your listings and track performance in real-time.</Text>
                </View>
            </View>
        </View>
    );

    const renderListings = () => (
        <ScrollView style={styles.listingsScroll} showsVerticalScrollIndicator={false}>
            <LinearGradient
                colors={['#0EA5E9', '#6366F1']} // Brand Blue -> Indigo
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
            >
                <View style={styles.heroHeader}>
                    <View>
                        <Text style={styles.heroLabel}>Total Performance</Text>
                        <View style={styles.heroTrendContainer}>
                            <TrendingUp size={14} color="#34D399" />
                            <Text style={styles.heroTrendText}>
                                {analytics.weekly_growth > 0 ? '+' : ''}{analytics.weekly_growth}% this week
                            </Text>
                        </View>
                    </View>
                    <View style={styles.heroIconContainer}>
                        <BarChart3 size={20} color="#FFFFFF" />
                    </View>
                </View>

                <View style={styles.heroStatsRow}>
                    <View>
                        <Text style={styles.heroStatValue}>
                            {analytics.total_views >= 1000 ? `${(analytics.total_views / 1000).toFixed(1)}k` : analytics.total_views}
                        </Text>
                        <Text style={styles.heroStatLabel}>Total Views</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View>
                        <Text style={styles.heroStatValue}>{analytics.total_leads}</Text>
                        <Text style={styles.heroStatLabel}>Leads</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View>
                        <Text style={styles.heroStatValue}>{properties.length}</Text>
                        <Text style={styles.heroStatLabel}>Listings</Text>
                    </View>
                </View>
            </LinearGradient>

            <View style={styles.listingsHeader}>
                <Text style={styles.listingsTitle}>Active Listings</Text>
                <TouchableOpacity onPress={fetchProperties} style={styles.refreshButton}>
                    <Text style={styles.refreshText}>Refresh</Text>
                </TouchableOpacity>
            </View>

            {properties.map((property) => (
                <TouchableOpacity
                    key={property.id}
                    style={styles.propertyCard}
                    activeOpacity={0.9}
                    onPress={() => onSelectProperty(property)}
                >
                    <Image source={{ uri: property.images[0] }} style={styles.propertyImage} />

                    <View style={styles.propertyInfo}>
                        {/* Top Row: Name + Price */}
                        <View style={styles.cardHeaderRow}>
                            <Text style={styles.propertyName} numberOfLines={1}>{property.property_name}</Text>
                            <Text style={styles.propertyPrice}>
                                {formatCurrency(property.price)}
                            </Text>
                        </View>

                        {/* Middle Row: Mini Stats */}
                        <View style={styles.miniStatsRow}>
                            <View style={styles.miniStatItem}>
                                <Eye size={14} color="#64748B" />
                                <Text style={styles.miniStatText}>{property.impressions || 0}</Text>
                            </View>
                            <View style={styles.miniStatItem}>
                                <Heart size={14} color="#F43F5E" fill="#F43F5E" />
                                <Text style={styles.miniStatText}>{property.hearts || 0}</Text>
                            </View>
                        </View>

                        {/* Bottom Row: Plot Badge + Delete */}
                        <View style={styles.propertyFooter}>
                            <View style={styles.plotBadge}>
                                <Text style={styles.plotText}>Plot {property.plot_number}</Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => handleDeleteProperty(property.id, property.property_name)}
                                style={styles.deleteIconButton}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <Trash2 size={18} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            ))}
            <View style={{ height: 100 }} />
        </ScrollView>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Dashboard</Text>
                </View>
                <View style={styles.headerIcons}>
                    <TouchableOpacity style={styles.headerButton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Bell size={26} color="#1E293B" />
                        <View style={styles.notificationDot} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerButton} onPress={onOpenProfile} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <User size={26} color="#1E293B" />
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <View style={styles.content}>
                    <ActivityIndicator size="large" color="#0EA5E9" />
                </View>
            ) : properties.length === 0 ? (
                renderEmptyState()
            ) : (
                renderListings()
            )}

            {/* Bottom Nav */}
            <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 20) + 10 }]}>
                <TouchableOpacity style={styles.navItem}>
                    <Home size={24} color="#0EA5E9" />
                    <Text style={styles.navTextActive}>Listings</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.addNavButton} onPress={onAddProperty}>
                    <View style={styles.addNavButtonInner}>
                        <Plus size={28} color="#FFFFFF" strokeWidth={3} />
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={() => Alert.alert('Chat', 'Chat coming soon!')}>
                    <MessageCircle size={24} color="#64748B" />
                    <Text style={styles.navText}>Chat</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },

    // Header Styles
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 50 : 60,
        marginBottom: 24, // Reduced margin
    },
    headerTitle: {
        fontSize: 26, // Slightly reduced from 28 to balance better
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        letterSpacing: -0.5,
        includeFontPadding: false, // Android alignment fix
        textAlignVertical: 'center', // Android alignment fix
    },
    headerIcons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent', // Minimal style
    },
    notificationDot: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#F43F5E',
        borderWidth: 1.5,
        borderColor: '#F8FAFC',
    },

    // Hero Card Styles
    heroCard: {
        borderRadius: 24,
        padding: 24,
        marginBottom: 32,
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    heroHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    heroLabel: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: 'rgba(255, 255, 255, 0.9)',
    },
    heroTrendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    heroTrendText: {
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
        color: '#FFFFFF',
    },
    heroIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    heroStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    heroStatValue: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
        marginBottom: 2,
    },
    heroStatLabel: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: 'rgba(255, 255, 255, 0.7)',
    },
    heroDivider: {
        width: 1,
        height: 32,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    iconContainer: {
        marginBottom: 32,
    },
    gradientCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 5,
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        textAlign: 'center',
        lineHeight: 32,
    },
    subtitle: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        textAlign: 'center',
        marginTop: 12,
        lineHeight: 24,
    },
    statsPlaceholder: {
        marginTop: 40,
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        width: '100%',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statLabel: {
        flex: 1,
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    bottomNav: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        paddingVertical: 15,
        paddingHorizontal: 40,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.08,
        shadowRadius: 15,
        elevation: 15,
    },
    navItem: {
        alignItems: 'center',
        gap: 4,
        flex: 1,
    },
    addNavButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: -38, // Shifted up ~1% more
    },
    addNavButtonInner: {
        width: 64, // Increased size ~15% (scaled up from 56)
        height: 64,
        borderRadius: 32,
        backgroundColor: '#0EA5E9',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
        elevation: 8,
    },
    navText: {
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        color: '#64748B',
    },
    navTextActive: {
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        color: '#0EA5E9',
    },
    // Listings Styles
    listingsScroll: {
        flex: 1,
        paddingHorizontal: 24,
    },
    listingsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    listingsTitle: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    refreshButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: '#F0F9FF',
        borderRadius: 20,
    },
    refreshText: {
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
        color: '#0EA5E9',
    },
    propertyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        marginBottom: 16,
        padding: 12,
        flexDirection: 'row',
        gap: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9', // Subtle border
    },
    propertyImage: {
        width: 85,
        height: 85,
        borderRadius: 12,
        backgroundColor: '#F1F5F9',
    },
    propertyInfo: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 2,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    propertyName: {
        flex: 1,
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginRight: 8,
    },
    propertyPrice: {
        fontSize: 15,
        fontFamily: 'Poppins_700Bold',
        color: '#0EA5E9',
    },
    miniStatsRow: {
        flexDirection: 'row',
        gap: 16,
        marginVertical: 4,
    },
    miniStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    miniStatText: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    propertyFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    plotBadge: {
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    plotText: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    deleteIconButton: {
        padding: 4,
    },
});
