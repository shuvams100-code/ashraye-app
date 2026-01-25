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
    Alert
} from 'react-native';
import {
    Plus,
    Home,
    MessageCircle,
    User,
    BarChart3,
    Sparkles
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface SellerDashboardProps {
    userName: string;
    onAddProperty: () => void;
    onOpenProfile: () => void;
    onLogout: () => void;
}

export default function SellerDashboard({
    userName,
    onAddProperty,
    onOpenProfile,
    onLogout
}: SellerDashboardProps) {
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

            {/* Zero State Content */}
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

                {/* Quick Stats Placeholder */}
                <View style={styles.statsPlaceholder}>
                    <View style={styles.statItem}>
                        <BarChart3 size={20} color="#64748B" />
                        <Text style={styles.statLabel}>Manage your listings and track performance in real-time.</Text>
                    </View>
                </View>
            </View>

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
        paddingTop: Platform.OS === 'ios' ? 20 : 40,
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
        paddingBottom: Platform.OS === 'ios' ? 60 : 55, // Lifted significantly to clear system bars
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
    }
});
