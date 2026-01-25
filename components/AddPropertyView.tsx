import React, { useState, useRef } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    StatusBar,
    Platform,
    ScrollView,
    Image,
    Animated
} from 'react-native';
import { ChevronLeft, Lock, Info } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface AddPropertyViewProps {
    onBack: () => void;
    onSelectPlot: (plot: number) => void;
    usedPlots: number[];
}

export default function AddPropertyView({ onBack, onSelectPlot, usedPlots = [] }: AddPropertyViewProps) {
    const plots = Array.from({ length: 10 }, (_, i) => i + 1);
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    const showToast = (message: string) => {
        setToastMessage(message);
        setToastVisible(true);

        // Reset anims
        fadeAnim.setValue(0);
        slideAnim.setValue(20);

        // Entry
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            })
        ]).start();

        // Exit after 3s
        setTimeout(() => {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: 10,
                    duration: 300,
                    useNativeDriver: true,
                })
            ]).start(() => {
                setToastVisible(false);
            });
        }, 3000);
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={onBack}
                    activeOpacity={0.7}
                >
                    <ChevronLeft size={28} color="#1E293B" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Add a Property</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.instructionSection}>
                    <Text style={styles.instructionTitle}>Select a Plot</Text>
                    <Text style={styles.instructionSubtitle}>Choose an available plot to list your new property.</Text>
                </View>

                <View style={styles.slotsGrid}>
                    {plots.map((plot) => {
                        const isUsed = usedPlots.includes(plot);
                        const isLocked = plot > 1 || isUsed;

                        const handlePress = () => {
                            if (isUsed) {
                                showToast('This plot is tied to an active listing. Delete it from dashboard to unlock.');
                                return;
                            }
                            if (plot > 1) {
                                showToast('Additional slots will be unlocked in a future update. Stay tuned!');
                                return;
                            }
                            onSelectPlot(plot);
                        };

                        return (
                            <TouchableOpacity
                                key={plot}
                                style={[
                                    styles.slotCard,
                                    isLocked && styles.lockedSlot,
                                    isUsed && styles.usedSlot
                                ]}
                                activeOpacity={0.8}
                                onPress={handlePress}
                            >
                                {isLocked && !isUsed ? (
                                    <LinearGradient
                                        colors={['#E2E8F0', '#CBD5E1']}
                                        style={styles.lockedBorderGradient}
                                    >
                                        <View style={styles.lockedInnerContent}>
                                            <Lock size={22} color="#94A3B8" strokeWidth={2.5} />
                                            <Text style={styles.slotLabelLocked}>Plot {plot}</Text>
                                        </View>
                                    </LinearGradient>
                                ) : (
                                    <LinearGradient
                                        colors={['#8B5CF6', '#F43F5E']}
                                        style={styles.activeSlotGradient}
                                    >
                                        <View style={styles.slotContentCenter}>
                                            {isUsed ? (
                                                <View style={styles.lockBadgeIcon}>
                                                    <Lock size={20} color="#FFFFFF" strokeWidth={2.5} />
                                                </View>
                                            ) : (
                                                <Image
                                                    source={require('../assets/logo.png')}
                                                    style={styles.logoIcon}
                                                    resizeMode="contain"
                                                />
                                            )}
                                            <Text style={styles.slotLabelActive}>Plot {plot}</Text>
                                            <Text style={styles.statusBadge}>
                                                {isUsed ? 'IN USE' : 'AVAILABLE'}
                                            </Text>
                                        </View>
                                    </LinearGradient>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>

            {/* Modern Toast Notification */}
            {toastVisible && (
                <Animated.View
                    style={[
                        styles.toastContainer,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: slideAnim }]
                        }
                    ]}
                >
                    <LinearGradient
                        colors={['#1E293B', '#334155']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.toastGradient}
                    >
                        <View style={styles.toastIconBox}>
                            <Info size={18} color="#FFFFFF" strokeWidth={2.5} />
                        </View>
                        <Text style={styles.toastText}>{toastMessage}</Text>
                    </LinearGradient>
                </Animated.View>
            )}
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
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 35 : 65,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        backgroundColor: '#FFFFFF',
    },
    backButton: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 22,
        backgroundColor: '#F8FAFC',
    },
    headerTitle: {
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 40,
    },
    instructionSection: {
        marginBottom: 30,
    },
    instructionTitle: {
        fontSize: 22,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    instructionSubtitle: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        marginTop: 4,
    },
    slotsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 16,
    },
    slotCard: {
        width: '47%',
        height: 125,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    activeSlotGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        paddingBottom: 20, // Nudges content up
    },
    logoIcon: {
        width: 32,
        height: 32,
        tintColor: '#FFFFFF',
    },
    lockedBorderGradient: {
        flex: 1,
        padding: 1.5, // Thicker border
        borderRadius: 24,
    },
    lockedSlot: {
        backgroundColor: '#F1F5F9', // Grayed out background
        borderWidth: 0,
        elevation: 0,
        shadowOpacity: 0,
    },
    lockedInnerContent: {
        flex: 1,
        backgroundColor: 'transparent',
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    slotLabelActive: {
        color: '#FFFFFF',
        fontFamily: 'Poppins_700Bold',
        fontSize: 16,
        marginTop: 4,
    },
    slotLabelLocked: {
        color: '#64748B', // Darker text for better contrast
        fontFamily: 'Poppins_600SemiBold',
        fontSize: 14,
        marginTop: 8,
    },
    statusBadge: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 8,
        color: '#FFFFFF',
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
        marginTop: 4,
        letterSpacing: 0.5,
        textAlign: 'center',
    },
    usedSlot: {
        opacity: 0.8,
    },
    slotContentCenter: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    lockBadgeIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    toastContainer: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 120 : 100,
        left: 20,
        right: 20,
        zIndex: 1000,
    },
    toastGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
    },
    toastIconBox: {
        width: 32,
        height: 32,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    toastText: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 13,
        fontFamily: 'Poppins_600SemiBold',
        lineHeight: 18,
    },
});
