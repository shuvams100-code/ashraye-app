import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Dimensions,
    Platform
} from 'react-native';
import {
    ChevronLeft,
    Check,
    Wind,
    Droplets,
    ShieldCheck,
    Cctv,
    Car,
    Dumbbell,
    Waves,
    Activity,
    Users,
    Baby,
    Film,
    Book,
    Wifi,
    Trash2,
    Zap,
    Phone,
    Wrench,
    Leaf,
    Trees,
    Sun,
    Gamepad2,
    Home,
    Tv,
    ArrowUpRight
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface Amenity {
    id: string;
    label: string;
    icon: any;
    category: string;
}

const ALL_AMENITIES: Amenity[] = [
    // Essentials
    { id: 'water', label: '24/7 Water', icon: Droplets, category: 'Essentials' },
    { id: 'power', label: 'Power Backup', icon: Zap, category: 'Essentials' },
    { id: 'parking', label: 'Reserved Parking', icon: Car, category: 'Essentials' },
    { id: 'security', label: 'Security Guard', icon: ShieldCheck, category: 'Essentials' },
    { id: 'cctv', label: 'CCTV', icon: Cctv, category: 'Essentials' },
    { id: 'lift', label: 'Lift / Elevator', icon: ArrowUpRight, category: 'Essentials' },

    // Fitness & Wellness
    { id: 'gym', label: 'Gym', icon: Dumbbell, category: 'Fitness & Wellness' },
    { id: 'pool', label: 'Swimming Pool', icon: Waves, category: 'Fitness & Wellness' },
    { id: 'track', label: 'Jogging Track', icon: Activity, category: 'Fitness & Wellness' },
    { id: 'yoga', label: 'Yoga Area', icon: Wind, category: 'Fitness & Wellness' },
    { id: 'sports', label: 'Sports Court', icon: Gamepad2, category: 'Fitness & Wellness' },

    // Social & Leisure
    { id: 'clubhouse', label: 'Clubhouse', icon: Home, category: 'Social & Leisure' },
    { id: 'hall', label: 'Community Hall', icon: Users, category: 'Social & Leisure' },
    { id: 'kids', label: 'Kids Play Area', icon: Baby, category: 'Social & Leisure' },
    { id: 'theatre', label: 'Mini Theatre', icon: Film, category: 'Social & Leisure' },
    { id: 'library', label: 'Library', icon: Book, category: 'Social & Leisure' },

    // Convenience
    { id: 'wifi', label: 'High Speed Wifi', icon: Wifi, category: 'Convenience' },
    { id: 'intercom', label: 'Intercom', icon: Phone, category: 'Convenience' },
    { id: 'waste', label: 'Waste Disposal', icon: Trash2, category: 'Convenience' },
    { id: 'maintenance', label: 'Maintenance Staff', icon: Wrench, category: 'Convenience' },
    { id: 'ev', label: 'EV Charging', icon: Zap, category: 'Convenience' },

    // Premium & Outdoor
    { id: 'garden', label: 'Landscape Garden', icon: Trees, category: 'Premium & Outdoor' },
    { id: 'terrace', label: 'Private Terrace', icon: Sun, category: 'Premium & Outdoor' },
    { id: 'rain', label: 'Rainwater Harvest', icon: Droplets, category: 'Premium & Outdoor' },
    { id: 'solar', label: 'Solar Panels', icon: Sun, category: 'Premium & Outdoor' },
    { id: 'automation', label: 'Home Automation', icon: Tv, category: 'Premium & Outdoor' },
];

interface AmenitiesPickerViewProps {
    onBack: () => void;
    onSave: (selectedIds: string[]) => void;
    initialSelected: string[];
}

export default function AmenitiesPickerView({ onBack, onSave, initialSelected }: AmenitiesPickerViewProps) {
    const [selected, setSelected] = useState<string[]>(initialSelected);

    const toggleAmenity = (id: string) => {
        setSelected(prev =>
            prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
        );
    };

    const categories = Array.from(new Set(ALL_AMENITIES.map(a => a.category)));

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={onBack}>
                    <ChevronLeft size={28} color="#1E293B" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Select Amenities</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={styles.introSection}>
                    <Text style={styles.title}>What does your property offer?</Text>
                    <Text style={styles.subtitle}>{selected.length} items selected</Text>
                </View>

                {categories.map((category) => (
                    <View key={category} style={styles.categorySection}>
                        <Text style={styles.categoryTitle}>{category}</Text>
                        <View style={styles.grid}>
                            {ALL_AMENITIES.filter(a => a.category === category).map((amenity) => {
                                const isSelected = selected.includes(amenity.id);
                                const IconComponent = amenity.icon;

                                return (
                                    <TouchableOpacity
                                        key={amenity.id}
                                        style={[styles.chip, isSelected && styles.chipSelected]}
                                        onPress={() => toggleAmenity(amenity.id)}
                                        activeOpacity={0.7}
                                    >
                                        <IconComponent
                                            size={22}
                                            color={isSelected ? "#F43F5E" : "#94A3B8"}
                                            strokeWidth={isSelected ? 2.5 : 2}
                                        />
                                        <Text style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}>
                                            {amenity.label}
                                        </Text>
                                        {isSelected && (
                                            <View style={styles.checkBadge}>
                                                <Check size={10} color="#FFFFFF" strokeWidth={4} />
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                ))}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.saveButtonContainer}
                    onPress={() => onSave(selected)}
                >
                    <LinearGradient
                        colors={['#0EA5E9', '#2563EB']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.saveButton}
                    >
                        <Text style={styles.saveButtonText}>Save Amenities</Text>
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 35 : 65,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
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
    },
    introSection: {
        marginBottom: 32,
    },
    title: {
        fontSize: 22,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        lineHeight: 32,
    },
    subtitle: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#0EA5E9',
        marginTop: 4,
    },
    categorySection: {
        marginBottom: 32,
    },
    categoryTitle: {
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        marginBottom: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    chip: {
        width: (width - 48 - 12) / 2, // 2 columns
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 2,
    },
    chipSelected: {
        borderColor: '#FEE2E2',
        backgroundColor: '#FFF1F2',
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    chipLabel: {
        fontSize: 13,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
        flex: 1,
    },
    chipLabelSelected: {
        color: '#1E293B',
        fontFamily: 'Poppins_600SemiBold',
    },
    checkBadge: {
        position: 'absolute',
        top: -6,
        right: -6,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    footer: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 95 : 85, // Standardized safe zone
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        backgroundColor: '#FFFFFF',
    },
    saveButtonContainer: {
        width: '100%',
        height: 56,
        borderRadius: 16,
        overflow: 'hidden',
    },
    saveButton: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
    },
});
