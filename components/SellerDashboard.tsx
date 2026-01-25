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
    Trash2
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');

interface SellerDashboardProps {
    userName: string;
    onAddProperty: () => void;
    onOpenProfile: () => void;
    onLogout: () => void;
    onListingDeleted?: () => void;
}

interface Property {
    id: string;
    property_name: string;
    price: number;
    images: string[];
    transaction_type: string;
    status: string;
    plot_number: number;
}

export default function SellerDashboard({
    userName,
    onAddProperty,
    onOpenProfile,
    onLogout,
    onListingDeleted
}: SellerDashboardProps) {
    const [properties, setProperties] = React.useState<Property[]>([]);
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
        } catch (err) {
            console.error('Error fetching properties:', err);
        } finally {
            setLoading(false);
        }
    }, []);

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
            <View style={styles.listingsHeader}>
                <Text style={styles.listingsTitle}>Active Listings ({properties.length})</Text>
                <TouchableOpacity onPress={fetchProperties}>
                    <ArrowUpRight size={18} color="#0EA5E9" />
                </TouchableOpacity>
            </View>

            {properties.map((property) => (
                <TouchableOpacity key={property.id} style={styles.propertyCard} activeOpacity={0.9}>
                    <Image source={{ uri: property.images[0] }} style={styles.propertyImage} />
                    <View style={styles.propertyInfo}>
                        <View style={styles.propertyHeaderRow}>
                            <Text style={styles.propertyName} numberOfLines={1}>{property.property_name}</Text>
                            <View style={[styles.statusBadge, property.status === 'active' && styles.statusBadgeActive]}>
                                <Text style={styles.statusText}>{property.status.toUpperCase()}</Text>
                            </View>
                        </View>
                        <Text style={styles.propertyPrice}>
                            ₹ {property.price.toLocaleString('en-IN')}
                            <Text style={styles.pricePeriod}>{property.transaction_type === 'rent' ? '/mo' : ''}</Text>
                        </Text>
                        <View style={styles.propertyFooter}>
                            <View style={styles.plotBadge}>
                                <Text style={styles.plotText}>Plot {property.plot_number}</Text>
                            </View>
                            <View style={styles.propertyActions}>
                                <TouchableOpacity
                                    onPress={() => handleDeleteProperty(property.id, property.property_name)}
                                    style={styles.deleteButton}
                                >
                                    <Trash2 size={16} color="#EF4444" />
                                </TouchableOpacity>
                                <ChevronRight size={18} color="#94A3B8" />
                            </View>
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
                    <Text style={styles.welcomeText}>Welcome back,</Text>
                    <Text style={styles.userName}>{userName}</Text>
                </View>
                <TouchableOpacity style={styles.profileButton} onPress={onOpenProfile}>
                    <User size={24} color="#1E293B" />
                </TouchableOpacity>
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
            <View style={styles.bottomNav}>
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 45 : 65,
        marginBottom: 40,
    },
    welcomeText: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    userName: {
        fontSize: 22,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    profileButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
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
        paddingBottom: Platform.OS === 'ios' ? 95 : 85, // Standardized safe zone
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
        fontSize: 18,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    propertyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        marginBottom: 16,
        padding: 12,
        flexDirection: 'row',
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    propertyImage: {
        width: 100,
        height: 100,
        borderRadius: 16,
        backgroundColor: '#F1F5F9',
    },
    propertyInfo: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 2,
    },
    propertyHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    propertyName: {
        flex: 1,
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginRight: 8,
    },
    propertyPrice: {
        fontSize: 18,
        fontFamily: 'Poppins_700Bold',
        color: '#0EA5E9',
    },
    pricePeriod: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: '#F1F5F9',
    },
    statusBadgeActive: {
        backgroundColor: '#ECFDF5',
    },
    statusText: {
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
        color: '#64748B',
    },
    propertyFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    plotBadge: {
        backgroundColor: '#F0F9FF',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    plotText: {
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
        color: '#0EA5E9',
    },
    propertyActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    deleteButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#FEF2F2',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
