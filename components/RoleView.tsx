import React, { useRef, useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    Animated,
    TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';

interface RoleViewProps {
    onSelectRole: (role: 'buyer' | 'seller') => void;
    onSignOut: () => void;
    loading?: boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function RoleView({ onSelectRole, onSignOut, loading }: RoleViewProps) {
    const [selectedRole, setSelectedRole] = useState<'buyer' | 'seller' | null>(null);

    // Animation Values (Opacity & Scale initialization)
    const fadeBuyer = useRef(new Animated.Value(1)).current;
    const fadeSeller = useRef(new Animated.Value(1)).current;
    const scaleBuyer = useRef(new Animated.Value(1)).current;

    // Reset state if loading explicitly becomes false (e.g. error happened)
    useEffect(() => {
        if (!loading) {
            setSelectedRole(null);
            Animated.parallel([
                Animated.timing(fadeBuyer, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(fadeSeller, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.spring(scaleBuyer, { toValue: 1, useNativeDriver: true }),
            ]).start();
        }
    }, [loading]);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        onSignOut();
    };

    const handleSelect = (role: 'buyer' | 'seller') => {
        setSelectedRole(role);

        if (role === 'buyer') {
            // Cinematic: Buyer Expands, Seller Disappears
            Animated.parallel([
                Animated.timing(fadeSeller, {
                    toValue: 0, // Fade out completely
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleBuyer, {
                    toValue: 1.1, // Scale up more
                    friction: 6,
                    tension: 40,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            // Cinematic: Seller Expands, Buyer Disappears
            Animated.parallel([
                Animated.timing(fadeBuyer, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleBuyer, { // We only tracked scale for buyer separately? Let's add scaleSeller if needed, but for now just fade buyer
                    toValue: 1,
                    useNativeDriver: true,
                })
            ]).start();
            // We need a scaleSeller ref if we want to scale seller too. 
            // Let's stick to the requested "Find a Home" animation mainly.
        }

        onSelectRole(role);
    };

    return (
        <View style={styles.roleContainer}>
            <View style={styles.headerArea}>
                <Text style={styles.roleHeader}>Welcome to Ashraye</Text>
                <Text style={styles.roleSubHeader}>How do you want to use the app today?</Text>
            </View>

            {/* Buyer Card - Find a Home */}
            <AnimatedTouchable
                style={[
                    styles.cardWrapper,
                    { opacity: fadeBuyer, transform: [{ scale: scaleBuyer }] }
                ]}
                onPress={() => handleSelect('buyer')}
                disabled={loading}
                activeOpacity={0.9}
            >
                <LinearGradient
                    colors={['#0EA5E9', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.roleCard}
                >
                    <View style={styles.cardContent}>
                        <View style={styles.iconCircle}>
                            {loading && selectedRole === 'buyer' ? (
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
            </AnimatedTouchable>

            {/* Seller Card - List a Property */}
            <AnimatedTouchable
                style={[
                    styles.cardWrapper,
                    { opacity: fadeSeller }
                ]}
                onPress={() => handleSelect('seller')}
                disabled={loading}
                activeOpacity={0.9}
            >
                <LinearGradient
                    colors={['#E11D48', '#C026D3']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.roleCard}
                >
                    <View style={styles.cardContent}>
                        <View style={styles.iconCircle}>
                            {loading && selectedRole === 'seller' ? (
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
            </AnimatedTouchable>

            <TouchableOpacity
                style={styles.signOutButton}
                onPress={handleSignOut}
                disabled={loading}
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
