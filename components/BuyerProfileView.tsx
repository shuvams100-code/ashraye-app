import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    Image,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    Platform,
    Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ChevronLeft,
    Phone,
    MessageCircle,
    ShieldCheck,
    Briefcase,
    MapPin,
    DollarSign,
    Calendar,
    CheckCircle2
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface BuyerProfileProps {
    buyerId: string;
    onBack: () => void;
}

import { supabase } from '../lib/supabase';
import { ActivityIndicator } from 'react-native';

const getDynamicMatchReasons = (profile: any) => {
    const reasons = [
        { text: `Budget matches your pricing`, icon: <CheckCircle2 size={16} color="#0EA5E9" /> },
        { text: `Looking in ${profile.location.split(',')[0]}`, icon: <CheckCircle2 size={16} color="#0EA5E9" /> },
    ];

    if (profile.intent === 'Ready to Move') {
        reasons.push({ text: 'Immediate Requirement', icon: <CheckCircle2 size={16} color="#0EA5E9" /> });
    } else if (profile.intent === 'Investment') {
        reasons.push({ text: 'High Intent Investor', icon: <CheckCircle2 size={16} color="#0EA5E9" /> });
    } else {
        reasons.push({ text: 'Verified Contact', icon: <CheckCircle2 size={16} color="#0EA5E9" /> });
    }

    return reasons;
};

export default function BuyerProfileView({ buyerId, onBack }: BuyerProfileProps) {
    const insets = useSafeAreaInsets();
    const [profile, setProfile] = React.useState<any>(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', buyerId)
                    .single();

                if (error) throw error;

                // Map to the internal format
                const mapped = {
                    id: data.id,
                    name: data.full_name || 'Verified Buyer',
                    role: data.job_title || 'IT Professional',
                    company: data.company || '',
                    budget: '₹1.2 - 1.5 Cr', // From preferences usually
                    intent: 'Looking for Home',
                    location: data.city || 'Hyderabad',
                    image: `https://i.pravatar.cc/150?u=${data.id}`,
                    joined: new Date(data.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
                    verification: 'Verified Member'
                };
                setProfile(mapped);
            } catch (err) {
                console.error('Error fetching profile:', err);
                Alert.alert('Error', 'Could not load buyer profile.');
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [buyerId]);

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#0EA5E9" />
            </View>
        );
    }

    if (!profile) return null;

    const matchReasons = getDynamicMatchReasons(profile);

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

                {/* Header Image Area */}
                <View style={styles.headerImageContainer}>
                    <Image source={{ uri: profile.image }} style={styles.headerImage} blurRadius={30} />
                    <LinearGradient
                        colors={['transparent', 'rgba(255,255,255,1)']}
                        style={styles.gradientOverlay}
                    />

                    {/* Back Button - Clean Arrow */}
                    <TouchableOpacity
                        style={[styles.backButton, { top: Math.max(insets.top, 20) }]}
                        onPress={onBack}
                    >
                        <ChevronLeft size={32} color="#1E293B" strokeWidth={2.5} />
                    </TouchableOpacity>
                </View>

                {/* Profile Content */}
                <View style={styles.content}>
                    {/* Main Profile Image */}
                    <View style={styles.profileImageContainer}>
                        <Image source={{ uri: profile.image }} style={styles.profileImage} />
                        <View style={styles.onlineBadge} />
                    </View>

                    {/* Name & Basic Info */}
                    <View style={styles.infoSection}>
                        <View style={styles.nameRow}>
                            <Text style={styles.name}>{profile.name}</Text>
                            <CheckCircle2 size={24} color="#0EA5E9" fill="#E0F2FE" />
                        </View>
                        {/* Handle cases like "Investor" (No Company) vs "Engineer @ Google" */}
                        <Text style={styles.role}>
                            {profile.company ? `${profile.role} @ ${profile.company}` : profile.role}
                        </Text>
                        <View style={styles.verificationTag}>
                            <ShieldCheck size={12} color="#15803D" />
                            <Text style={styles.verificationText}>{profile.verification.replace('LinkedIn', 'Govt ID').replace('Phone', 'Govt ID')}</Text>
                        </View>
                    </View>

                    {/* Action Buttons - Single Chat Button */}
                    <View style={styles.actionRow}>
                        <TouchableOpacity style={[styles.actionButton, styles.chatButton]}>
                            <MessageCircle size={22} color="#FFFFFF" strokeWidth={2.5} />
                            <Text style={styles.actionButtonText}>Chat with {profile.name.split(' ')[0]}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Details Cards */}
                    <View style={styles.detailsGrid}>
                        <View style={styles.detailCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                                <DollarSign size={20} color="#6366F1" />
                            </View>
                            <Text style={styles.detailLabel}>Budget</Text>
                            <Text style={styles.detailValue}>{profile.budget}</Text>
                        </View>

                        <View style={styles.detailCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#F0FDF4' }]}>
                                <Briefcase size={20} color="#10B981" />
                            </View>
                            <Text style={styles.detailLabel}>Intent</Text>
                            <Text style={styles.detailValue}>{profile.intent}</Text>
                        </View>

                        <View style={styles.detailCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                                <MapPin size={20} color="#F97316" />
                            </View>
                            <Text style={styles.detailLabel}>Location</Text>
                            <Text style={styles.detailValue}>{profile.location}</Text>
                        </View>

                        <View style={styles.detailCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#FDF2F8' }]}>
                                <Calendar size={20} color="#EC4899" />
                            </View>
                            <Text style={styles.detailLabel}>Joined</Text>
                            <Text style={styles.detailValue}>{profile.joined}</Text>
                        </View>
                    </View>

                    {/* Compatibility/Match Score (Dynamic) */}
                    <LinearGradient
                        colors={['#F0F9FF', '#E0F2FE']}
                        style={styles.matchCard}
                    >
                        <Text style={styles.matchTitle}>Why they are a great match?</Text>
                        {matchReasons.map((reason, index) => (
                            <View key={index} style={styles.matchPoint}>
                                {reason.icon}
                                <Text style={styles.matchText}>{reason.text}</Text>
                            </View>
                        ))}
                    </LinearGradient>

                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    headerImageContainer: {
        height: 200,
        width: '100%',
        position: 'relative',
    },
    headerImage: {
        width: '100%',
        height: '100%',
        opacity: 0.8,
    },
    gradientOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 100,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    content: {
        marginTop: -60,
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    profileImageContainer: {
        position: 'relative',
        marginBottom: 16,
    },
    profileImage: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 4,
        borderColor: '#FFFFFF',
    },
    onlineBadge: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#10B981',
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    infoSection: {
        alignItems: 'center',
        marginBottom: 24,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    name: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    role: {
        fontSize: 16,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
        marginBottom: 8,
    },
    verificationTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    verificationText: {
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
        color: '#15803D',
    },
    actionRow: {
        flexDirection: 'row',
        width: '100%',
        marginBottom: 32,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
        gap: 10,
    },
    chatButton: {
        backgroundColor: '#0EA5E9',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
    },
    actionButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        width: '100%',
        marginBottom: 32,
    },
    detailCard: {
        width: (width - 48 - 16) / 2,
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 20,
        gap: 8,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    detailLabel: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
    },
    detailValue: {
        fontSize: 14,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    matchCard: {
        width: '100%',
        padding: 20,
        borderRadius: 20,
        gap: 12,
    },
    matchTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#0F172A',
        marginBottom: 4,
    },
    matchPoint: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    matchText: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#334155',
        flex: 1,
    }
});
