import React from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';

interface RoleViewProps {
    onSelectRole: (role: 'buyer' | 'seller') => void;
    onSignOut: () => void;
    loading?: boolean;
}

export default function RoleView({ onSelectRole, onSignOut, loading }: RoleViewProps) {
    const handleSignOut = async () => {
        await supabase.auth.signOut();
        onSignOut();
    };

    return (
        <View style={styles.roleContainer}>
            <View style={styles.headerArea}>
                <Text style={styles.roleHeader}>Welcome to Ashraye</Text>
                <Text style={styles.roleSubHeader}>How do you want to use the app today?</Text>
            </View>

            <TouchableOpacity
                style={[styles.cardWrapper, loading && { opacity: 0.7 }]}
                onPress={() => onSelectRole('buyer')}
                disabled={loading}
            >
                <LinearGradient
                    colors={['#0EA5E9', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.roleCard}
                >
                    <View style={styles.cardContent}>
                        <View style={styles.iconCircle}>
                            {loading ? (
                                <ActivityIndicator color="#0EA5E9" />
                            ) : (
                                <Ionicons name="search" size={32} color="#0EA5E9" />
                            )}
                        </View>
                        <View style={styles.textContainer}>
                            <Text style={styles.cardTitle}>Find a Home</Text>
                            <Text style={styles.cardSubtitle}>Browse, rent, or buy your next property with ease.</Text>
                        </View>
                        <Ionicons name="arrow-forward-circle" size={40} color="rgba(255,255,255,0.3)" />
                    </View>
                </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.cardWrapper, loading && { opacity: 0.7 }]}
                onPress={() => onSelectRole('seller')}
                disabled={loading}
            >
                <LinearGradient
                    colors={['#E11D48', '#C026D3']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.roleCard}
                >
                    <View style={styles.cardContent}>
                        <View style={styles.iconCircle}>
                            {loading ? (
                                <ActivityIndicator color="#E11D48" />
                            ) : (
                                <Ionicons name="add-circle" size={32} color="#E11D48" />
                            )}
                        </View>
                        <View style={styles.textContainer}>
                            <Text style={styles.cardTitle}>List a Property</Text>
                            <Text style={styles.cardSubtitle}>Reach thousands of buyers as an owner or agent.</Text>
                        </View>
                        <Ionicons name="arrow-forward-circle" size={40} color="rgba(255,255,255,0.3)" />
                    </View>
                </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.signOutButton}
                onPress={handleSignOut}
            >
                <Ionicons name="log-out-outline" size={20} color="#94A3B8" style={{ marginRight: 8 }} />
                <Text style={styles.signOutText}>Sign Out from Ashraye</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    roleContainer: {
        flex: 1,
        paddingHorizontal: 25,
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
    },
    headerArea: {
        marginBottom: 40,
        alignItems: 'center',
    },
    roleHeader: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1E293B',
        textAlign: 'center',
        fontFamily: 'Poppins_700Bold',
    },
    roleSubHeader: {
        fontSize: 16,
        color: '#64748B',
        textAlign: 'center',
        marginTop: 8,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    cardWrapper: {
        marginBottom: 20,
        borderRadius: 35,
        // Card Lift Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.15,
        shadowRadius: 15,
        elevation: 10,
    },
    roleCard: {
        padding: 28,
        borderRadius: 35,
        minHeight: 180,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1,
    },
    iconCircle: {
        width: 64,
        height: 64,
        backgroundColor: '#FFFFFF',
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        flex: 1,
        marginLeft: 20,
        marginRight: 10,
    },
    cardTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#FFFFFF',
        fontFamily: 'Poppins_700Bold',
    },
    cardSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.85)',
        marginTop: 6,
        fontWeight: '500',
        lineHeight: 20,
        fontFamily: 'Poppins_400Regular',
    },
    signOutButton: {
        marginTop: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    signOutText: {
        fontSize: 15,
        color: '#94A3B8',
        fontWeight: '700',
        fontFamily: 'Poppins_600SemiBold',
    }
});
