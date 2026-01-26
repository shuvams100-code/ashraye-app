import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    Image,
    TouchableOpacity,
    Dimensions,
    ScrollView,
    Platform,
    Modal,
    ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Lock, Heart, Star } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

const { width, height: SCREEN_HEIGHT } = Dimensions.get('window');

const getTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " mins ago";
    return "just now";
};

import BuyerProfileView from './BuyerProfileView';

interface InterestedBuyersTabProps {
    isUnlocked?: boolean;
    onUnlock?: () => void;
}

export default function InterestedBuyersTab({ isUnlocked = false, onUnlock }: InterestedBuyersTabProps) {
    const insets = useSafeAreaInsets();
    const [showPaywall, setShowPaywall] = React.useState(false);
    const [buyers, setBuyers] = React.useState<any[]>([]);
    const [loading, setLoading] = React.useState(true);

    // Navigation State
    const [selectedBuyer, setSelectedBuyer] = React.useState<string | null>(null);
    const [pendingUnlockId, setPendingUnlockId] = React.useState<string | null>(null);

    React.useEffect(() => {
        fetchBuyers();
    }, []);

    const fetchBuyers = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Fetch interactions for MY properties
            const { data, error } = await supabase
                .from('property_interactions')
                .select(`
                    id,
                    created_at,
                    interaction_type,
                    profiles:user_id (id, full_name, city)
                `)
                .neq('user_id', user.id) // Don't show my own interactions
                .order('created_at', { ascending: false })
                .limit(20);

            if (error) throw error;

            // Map to the UI format
            const formatted = (data || []).map((item: any) => ({
                id: item.profiles.id,
                name: item.profiles.full_name || 'Verified Buyer',
                time: getTimeAgo(new Date(item.created_at)),
                image: `https://i.pravatar.cc/150?u=${item.profiles.id}`,
                location: item.profiles.city || 'Hyderabad'
            }));

            setBuyers(formatted);
        } catch (err) {
            console.error('Error fetching buyers:', err);
        } finally {
            setLoading(false);
        }
    };

    // 1. Handle "Unlock" / Paywall Logic
    const handleTriggerPaywall = (id: string) => {
        if (isUnlocked) {
            setSelectedBuyer(id);
        } else {
            setPendingUnlockId(id);
            setShowPaywall(true);
        }
    };

    // 2. Mock Payment Success
    const handleRevealParams = () => {
        // Unlock ALL via Parent
        if (onUnlock) onUnlock();

        // Navigate to the user who triggered it
        if (pendingUnlockId) {
            setSelectedBuyer(pendingUnlockId);
        }

        // Cleanup
        setShowPaywall(false);
        setPendingUnlockId(null);
    };

    // 3. Render Profile View if selected
    if (selectedBuyer) {
        return (
            <BuyerProfileView
                buyerId={selectedBuyer}
                onBack={() => setSelectedBuyer(null)}
            />
        );
    }

    return (
        <View style={styles.container}>
            {/* Header - Safe Area Aware with extra padding */}
            <View style={[styles.header, { paddingTop: Math.max(insets.top, 30) + 20 }]}>
                <Text style={styles.headerTitle}>Interested Buyers</Text>
            </View>

            <View style={styles.contentContainer}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={true}
                    scrollEnabled={true}
                >
                    <Text style={styles.subHeader}>
                        <Text style={{ fontWeight: '700', color: '#1E293B' }}>{buyers.length} buyers</Text> showed interest in your property recently.
                    </Text>

                    {/* List Items */}
                    <View style={styles.listContainer}>
                        {loading ? (
                            <ActivityIndicator size="large" color="#0EA5E9" style={{ marginTop: 40 }} />
                        ) : buyers.length === 0 ? (
                            <View style={{ alignItems: 'center', marginTop: 40 }}>
                                <Text style={{ color: '#64748B' }}>No interest tracked yet.</Text>
                            </View>
                        ) : buyers.map((user, index) => {
                            // GLOBAL UNLOCK CHECK
                            const isUserUnlocked = isUnlocked;
                            const displayName = isUserUnlocked ? user.name : 'Hidden Name';

                            return (
                                <TouchableOpacity
                                    key={user.id}
                                    activeOpacity={0.7}
                                    onPress={() => handleTriggerPaywall(user.id)}
                                    style={[styles.userCard, isUserUnlocked && styles.unlockedCard]}
                                >
                                    {/* Image Logic: Only blur if locked */}
                                    <Image
                                        source={{ uri: user.image }}
                                        style={styles.avatar}
                                        blurRadius={isUserUnlocked ? 0 : 10}
                                    />

                                    <View style={styles.userInfo}>
                                        <Text style={[styles.userNameHidden, isUserUnlocked && styles.userNameReal]}>
                                            {displayName}
                                        </Text>
                                        <Text style={styles.timeText}>{user.time}</Text>
                                    </View>

                                    {isUserUnlocked ? (
                                        <View style={styles.unlockedBadge}>
                                            <Text style={styles.unlockedText}>Revealed</Text>
                                        </View>
                                    ) : (
                                        <View style={styles.matchBadge}>
                                            <Star size={10} color="#F59E0B" fill="#F59E0B" />
                                            <Text style={styles.matchText}>Verified Lead</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </ScrollView>
            </View>

            {/* Full Screen Modal for Paywall */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={showPaywall}
                onRequestClose={() => setShowPaywall(false)}
            >
                <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
                    <BlurView intensity={Platform.OS === 'ios' ? 20 : 10} style={StyleSheet.absoluteFill} tint="dark" />

                    <TouchableOpacity
                        style={StyleSheet.absoluteFill}
                        activeOpacity={1}
                        onPress={() => setShowPaywall(false)}
                    >
                        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} />
                    </TouchableOpacity>

                    <View style={styles.lockContainerWrapper}>
                        <View style={[styles.lockContainer, { marginTop: -40 }]}>
                            <View style={[styles.iconCircle, { backgroundColor: '#FDF2F8' }]}>
                                <Lock size={SCREEN_HEIGHT < 700 ? 24 : 32} color="#C026D3" />
                            </View>
                            <Text style={styles.lockTitle}>Unlock Verified Lead</Text>
                            <Text style={styles.lockSubtitle}>
                                Reveal this buyer's full profile, contact details, and budget immediately.
                            </Text>

                            <TouchableOpacity
                                style={styles.upgradeButtonContainer}
                                activeOpacity={0.9}
                                onPress={handleRevealParams}
                            >
                                <LinearGradient
                                    colors={['#C026D3', '#DB2777']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.upgradeButton}
                                >
                                    <Text style={styles.upgradeButtonText}>Reveal Leads</Text>
                                </LinearGradient>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.secondaryButton} onPress={() => setShowPaywall(false)}>
                                <Text style={styles.secondaryButtonText}>Maybe Later</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 16,
        gap: 12,
        backgroundColor: '#F8FAFC', // Solid bg for header
    },
    headerTitle: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    contentContainer: {
        flex: 1,
        position: 'relative',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 100,
    },
    subHeader: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        marginBottom: 24,
        lineHeight: 22,
    },
    listContainer: {
        gap: 16,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: 16,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    unlockedCard: {
        borderColor: '#0EA5E9',
        backgroundColor: '#F0F9FF',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#F1F5F9',
        marginRight: 16,
    },
    userInfo: {
        flex: 1,
    },
    timeText: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
    },
    matchBadge: {
        alignItems: 'center',
        gap: 4,
        paddingLeft: 16,
        borderLeftWidth: 1,
        borderLeftColor: '#F1F5F9',
    },
    matchText: {
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        color: '#F59E0B',
    },
    unlockedBadge: {
        backgroundColor: '#DCFCE7',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    unlockedText: {
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
        color: '#166534',
    },
    // Modal Styles
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    lockContainerWrapper: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 20,
        pointerEvents: 'box-none',
    },
    lockContainer: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        padding: SCREEN_HEIGHT < 700 ? 20 : 32,
        alignItems: 'center',
        shadowColor: '#C026D3', // Fuchsia shadow
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 20,
        borderWidth: 1,
        borderColor: 'rgba(192, 38, 211, 0.1)', // Fuchsia border
    },
    userNameHidden: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginBottom: 2,
    },
    userNameReal: {
        color: '#0EA5E9',
        fontSize: 17,
    },
    iconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#FDF2F8',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    lockTitle: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        textAlign: 'center',
        marginBottom: 12,
    },
    lockSubtitle: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 22,
    },
    upgradeButtonContainer: {
        width: '100%',
        height: 56,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#C026D3', // Fuchsia shadow
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
    },
    upgradeButton: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    upgradeButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },
    secondaryButton: {
        marginTop: 16,
        paddingVertical: 8,
    },
    secondaryButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#94A3B8',
    },
});
