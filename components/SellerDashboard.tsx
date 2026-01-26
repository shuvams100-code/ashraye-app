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
    TrendingUp,
    DollarSign
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import InterestedBuyersTab from './InterestedBuyersTab';
import SmartPricingTab from './SmartPricingTab';
import NotificationsView from './NotificationsView';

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
    const [activeTab, setActiveTab] = React.useState<'listings' | 'likes' | 'create' | 'pricing' | 'chat'>('listings');
    // Global Unlock State for Interested Buyers Tab
    const [isPremiumUnlocked, setIsPremiumUnlocked] = React.useState(false);

    // Notifications State
    const [showNotifications, setShowNotifications] = React.useState(false);
    const [unreadCount, setUnreadCount] = React.useState(0);

    const handleTabPress = (tab: string) => {
        if ((tab === 'likes' || tab === 'pricing') && properties.length === 0) {
            Alert.alert(
                "No Active Listings",
                "You need to list at least one property to access likes and smart pricing tools."
            );
            return;
        }
        setActiveTab(tab as any);
    };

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

            const loadedProperties = data || [];
            setProperties(loadedProperties);

            // Fetch Real Authenticated Analytics
            const { data: analyticsData, error: analyticsError } = await supabase
                .rpc('get_seller_analytics', { p_seller_id: userData.user.id });

            if (analyticsError) console.error('Error fetching analytics:', analyticsError);
            if (analyticsData) {
                setAnalytics(analyticsData);
            }

            // Trigger Nudges on Load using loaded PROPERTIES
            generateNudges(loadedProperties);

        } catch (err) {
            console.error('Error fetching properties:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchUnreadCount = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { count, error } = await supabase
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id)
                .eq('is_read', false);

            if (!error) setUnreadCount(count || 0);
        } catch (e) {
            console.log('Error fetching badge:', e);
        }
    };

    const generateNudges = async (loadedProperties: Property[]) => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // 1. FOMO - Missing Images
            const poorListings = loadedProperties.filter(p => !p.images || p.images.length < 3);
            for (const p of poorListings) {
                const { count } = await supabase.from('notifications')
                    .select('*', { count: 'exact', head: true })
                    .eq('type', 'fomo_images')
                    .contains('data', { property_id: p.id });

                if (count === 0) {
                    await supabase.from('notifications').insert({
                        user_id: user.id,
                        type: 'fomo_images',
                        title: 'Missing Buyers? 📸',
                        message: `Your property "${p.property_name}" has few photos. Add 5+ photos to get 3x more leads!`,
                        data: { property_id: p.id }
                    });
                }
            }

            // 2. Smart Advisor - Weekend Nudge
            const day = new Date().getDay();
            if (day === 5 || day === 6) {
                const { count } = await supabase.from('notifications')
                    .select('*', { count: 'exact', head: true })
                    .eq('type', 'advisor')
                    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

                if (count === 0) {
                    await supabase.from('notifications').insert({
                        user_id: user.id,
                        type: 'advisor',
                        title: 'Weekends are Key! 🏡',
                        message: 'Most viewing requests happen on weekends. Keep your phone handy!',
                        data: {}
                    });
                }
            }

            // Re-fetch badge
            fetchUnreadCount();

        } catch (err) {
            console.log('Nudge Error:', err);
        }
    };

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
        fetchUnreadCount();
    }, [fetchProperties]);

    const renderEmptyState = () => (
        <View style={styles.content}>
            <View style={styles.iconContainer}>
                <LinearGradient colors={['#0EA5E9', '#2563EB']} style={styles.gradientCircle}>
                    <Sparkles size={40} color="#FFFFFF" />
                </LinearGradient>
            </View>
            <Text style={styles.title}>Your property empire starts here</Text>
            <Text style={styles.subtitle}>List your first property and reach thousands of verified buyers instantly.</Text>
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
            {/* HERO CARD - THE "CHART THINGY" */}
            <LinearGradient
                colors={['#0EA5E9', '#6366F1']}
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
                </View>

                <View style={styles.heroStatsRow}>
                    <View style={styles.heroStatItem}>
                        <Text style={styles.heroStatValue}>
                            {analytics.total_views >= 1000 ? `${(analytics.total_views / 1000).toFixed(1)}k` : analytics.total_views}
                        </Text>
                        <Text style={styles.heroStatLabel}>Total Views</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View style={styles.heroStatItem}>
                        <Text style={styles.heroStatValue}>{analytics.total_leads}</Text>
                        <Text style={styles.heroStatLabel}>Leads</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View style={styles.heroStatItem}>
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
                        {/* Name and Price */}
                        <View style={styles.cardHeaderRow}>
                            <Text style={styles.propertyName} numberOfLines={1}>{property.property_name}</Text>
                            <Text style={styles.propertyPrice}>
                                {formatCurrency(property.price)}
                            </Text>
                        </View>

                        {/* Views / Likes Stats Row - Added back as per screenshot request */}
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

                        {/* Footer: Plot and Delete */}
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

    const renderContent = () => {
        if (loading) {
            return (
                <View style={styles.content}>
                    <ActivityIndicator size="large" color="#0EA5E9" />
                </View>
            );
        }

        switch (activeTab) {
            case 'listings':
                return properties.length === 0 ? renderEmptyState() : renderListings();
            case 'likes':
                return (
                    <InterestedBuyersTab
                        isUnlocked={isPremiumUnlocked}
                        onUnlock={() => setIsPremiumUnlocked(true)}
                    />
                );
            case 'pricing':
                return <SmartPricingTab />;
            case 'chat':
                return (
                    <View style={styles.content}>
                        <View style={styles.iconContainer}>
                            <MessageCircle size={40} color="#64748B" />
                        </View>
                        <Text style={styles.title}>Messages</Text>
                        <Text style={styles.subtitle}>Chat with interested buyers directly here.</Text>
                    </View>
                );
            default:
                return properties.length === 0 ? renderEmptyState() : renderListings();
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Header - Matches Screenshot (Title Left, Bell/User Right) */}
            {activeTab === 'listings' && (
                <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) }]}>
                    <View>
                        <Text style={styles.headerTitle}>Dashboard</Text>
                    </View>
                    <View style={styles.headerIcons}>
                        <TouchableOpacity
                            style={styles.headerButton}
                            onPress={() => {
                                setShowNotifications(true);
                                setUnreadCount(0);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Bell size={26} color="#1E293B" />
                            {unreadCount > 0 && <View style={styles.notificationDot} />}
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.headerButton} onPress={onOpenProfile} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <User size={26} color="#1E293B" />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            <View style={{ flex: 1 }}>{renderContent()}</View>

            {/* Bottom Nav */}
            <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <TouchableOpacity style={styles.navItem} onPress={() => handleTabPress('listings')}>
                    <Home size={28} color={activeTab === 'listings' ? "#0EA5E9" : "#64748B"} />
                    <Text style={activeTab === 'listings' ? styles.navTextActive : styles.navText}>Listings</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.navItem} onPress={() => handleTabPress('likes')}>
                    <Heart size={28} color={activeTab === 'likes' ? "#0EA5E9" : "#64748B"} fill={activeTab === 'likes' ? "#0EA5E9" : "transparent"} />
                    <Text style={activeTab === 'likes' ? styles.navTextActive : styles.navText}>Likes</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.addNavButton} onPress={onAddProperty}>
                    <View style={styles.addNavButtonInner}>
                        <Plus size={30} color="#FFFFFF" strokeWidth={3} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.navItem} onPress={() => handleTabPress('pricing')}>
                    <DollarSign size={28} color={activeTab === 'pricing' ? "#0EA5E9" : "#64748B"} />
                    <Text style={activeTab === 'pricing' ? styles.navTextActive : styles.navText}>Pricing</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.navItem} onPress={() => handleTabPress('chat')}>
                    <MessageCircle size={28} color={activeTab === 'chat' ? "#0EA5E9" : "#64748B"} />
                    <Text style={activeTab === 'chat' ? styles.navTextActive : styles.navText}>Chat</Text>
                </TouchableOpacity>
            </View>

            <NotificationsView
                visible={showNotifications}
                onClose={() => {
                    setShowNotifications(false);
                    fetchUnreadCount();
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 20,
        backgroundColor: '#F8FAFC',
        zIndex: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
        letterSpacing: -0.5,
    },
    headerIcons: {
        flexDirection: 'row',
        gap: 16,
    },
    headerButton: {
        padding: 5,
    },
    notificationDot: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#E11D48',
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },
    listingsScroll: {
        flex: 1,
        paddingHorizontal: 24,
    },
    iconContainer: {
        marginBottom: 30,
    },
    gradientCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 10,
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
        textAlign: 'center',
        marginBottom: 12,
        fontFamily: 'Poppins_700Bold',
    },
    subtitle: {
        fontSize: 16,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 40,
        fontFamily: 'Poppins_400Regular',
    },
    statsPlaceholder: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        borderStyle: 'dashed',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    statLabel: {
        flex: 1,
        fontSize: 14,
        color: '#94A3B8',
        fontFamily: 'Poppins_500Medium',
        lineHeight: 20,
    },
    bottomNav: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingTop: 10,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 10,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        width: 65,
    },
    navText: {
        fontSize: 12,
        color: '#94A3B8',
        fontFamily: 'Poppins_500Medium',
        marginTop: 6,
        textAlign: 'center',
    },
    navTextActive: {
        fontSize: 12,
        color: '#0EA5E9',
        fontFamily: 'Poppins_700Bold',
        marginTop: 6,
        textAlign: 'center',
    },
    addNavButton: {
        top: -34,
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.6,
        shadowRadius: 25,
        elevation: 15,
        backgroundColor: 'transparent',
    },
    addNavButtonInner: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: 'rgba(14, 165, 233, 0.9)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255, 255, 255, 0.5)',
        // Glassmorphic effect
        shadowColor: '#38BDF8',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
    },
    // HERO AND LISTING STYLES
    listingsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
    },
    listingsTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
    },
    refreshButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#F0F9FF',
        borderRadius: 8,
    },
    refreshText: {
        fontSize: 12,
        color: '#0EA5E9',
        fontWeight: '600',
        fontFamily: 'Poppins_600SemiBold',
    },
    propertyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        marginBottom: 16,
        padding: 12,
        flexDirection: 'row',
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    propertyImage: {
        width: 90,
        height: 90,
        borderRadius: 16,
        backgroundColor: '#F1F5F9',
    },
    propertyInfo: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 4,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    propertyName: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
        marginRight: 8,
    },
    propertyPrice: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0EA5E9',
        fontFamily: 'Poppins_700Bold',
    },
    miniStatsRow: {
        flexDirection: 'row',
        gap: 15,
        marginVertical: 4,
    },
    miniStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    miniStatText: {
        fontSize: 12,
        color: '#64748B',
        fontFamily: 'Poppins_400Regular',
    },
    propertyFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 6,
    },
    plotBadge: {
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    plotText: {
        fontSize: 10,
        color: '#64748B',
        fontFamily: 'Poppins_500Medium',
    },
    deleteIconButton: {
        padding: 4,
    },
    // HERO CARD STYLES
    heroCard: {
        width: '100%',
        borderRadius: 24,
        padding: 24,
        marginBottom: 30,
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    heroHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25,
    },
    heroLabel: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '500',
        marginBottom: 8,
        fontFamily: 'Poppins_500Medium',
    },
    heroTrendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    heroTrendText: {
        fontSize: 12,
        color: '#FFFFFF',
        fontWeight: '700',
        fontFamily: 'Poppins_700Bold',
    },
    heroStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    heroStatItem: {
        alignItems: 'center',
        flex: 1,
    },
    heroStatValue: {
        fontSize: 28,
        fontWeight: '800',
        color: '#FFFFFF',
        fontFamily: 'Poppins_700Bold',
        marginBottom: 4,
    },
    heroStatLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.7)',
        fontFamily: 'Poppins_400Regular',
    },
    heroDivider: {
        width: 1,
        height: 30,
        backgroundColor: 'rgba(255,255,255,0.2)',
    }
});
