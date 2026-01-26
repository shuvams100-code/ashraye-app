import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert, SafeAreaView, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateUserProfile } from '../lib/supabase';
import Slider from '@react-native-community/slider';
import {
    Home,
    Map as MapIcon,
    DollarSign,
    CheckCircle,
    Building2,
    Castle,
} from 'lucide-react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface PreferencesViewProps {
    onComplete: () => void;
    onBack?: () => void;
}

type Intent = 'buy' | 'rent';
type PropertyType = 'apartment' | 'villa' | 'independent' | 'plot';
type BHK = '1' | '2' | '3' | '4+';

export default function PreferencesView({ onComplete, onBack }: PreferencesViewProps) {
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Preference State
    const [intent, setIntent] = useState<Intent | null>(null);
    const [propertyType, setPropertyType] = useState<PropertyType | null>(null);
    const [bhk, setBhk] = useState<BHK | null>(null);
    // Store values as numbers for logic, format string for display
    const [minPrice, setMinPrice] = useState('0');
    const [sliderValue, setSliderValue] = useState(0); // For slider, e.g. lakhs
    const [isManualBudget, setIsManualBudget] = useState(false);
    const [manualMin, setManualMin] = useState('');
    const [location, setLocation] = useState('');

    const [manualMax, setManualMax] = useState('');

    // Autocomplete State
    const [suggestions, setSuggestions] = useState<Array<{ display_name: string }>>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchTimeout = useRef<NodeJS.Timeout | undefined>(undefined);

    const getFormatPrice = (val: number) => {
        if (intent === 'rent') return `₹${(val).toLocaleString()}`;
        return `₹${val} ${val >= 10000000 ? 'Cr' : 'L'}`;
    };

    // Helper to sync slider with max price logic
    // Buy: Slider 0-500 (Lakhs). 500L = 5Cr. value * 100000
    // Rent: Slider 0-100 (Thousands). value * 1000
    const maxPriceValue = intent === 'rent' ? sliderValue * 1000 : sliderValue * 100000;
    const nextStep = () => {
        if (step === 1 && !intent) return;
        if (step === 2 && !propertyType) return;

        // Logic: Skip BHK config if "plot" is selected
        if (step === 2 && propertyType === 'plot') {
            setStep(4); // Skip to Budget
            return;
        }

        if (step === 3 && !bhk) return;

        // Step 4 Validation (Budget)
        if (step === 4) {
            if (isManualBudget) {
                const min = parseInt(manualMin.replace(/[^0-9]/g, '')) || 0;
                const max = parseInt(manualMax.replace(/[^0-9]/g, '')) || 0;
                if (max === 0) {
                    Alert.alert('Required', 'Please enter a maximum budget.');
                    return;
                }
                if (max < min) {
                    Alert.alert('Invalid Range', 'Maximum budget cannot be less than minimum.');
                    return;
                }
            } else {
                if (maxPriceValue === 0) {
                    Alert.alert('Required', 'Please set a max budget.');
                    return;
                }
            }
        }

        if (step === 5 && !location.trim()) {
            Alert.alert('Required', 'Please enter a location.');
            return;
        }

        // Final Step Check
        if (step < 5) {
            setStep(step + 1);
        }
    };

    const prevStep = () => {
        if (step === 1) {
            if (onBack) onBack();
            return;
        }
        if (step === 4 && propertyType === 'plot') {
            setStep(2); // Go back to Type, skipping BHK
            return;
        }
        setStep(step - 1);
    };

    const handleFinish = async () => {
        if (!location.trim()) {
            Alert.alert('Required', 'Please enter a preferred location.');
            return;
        }

        // Parse final budget again safely
        let finalMin = parseInt(minPrice);
        let finalMax = maxPriceValue;

        if (isManualBudget) {
            finalMin = parseInt(manualMin.replace(/[^0-9]/g, '')) || 0;
            finalMax = parseInt(manualMax.replace(/[^0-9]/g, '')) || 0;
        }

        setLoading(true);
        try {
            await updateUserProfile({
                preferences: {
                    intent,
                    propertyType,
                    bhk: propertyType === 'plot' ? null : bhk,
                    budgetMin: finalMin,
                    budgetMax: finalMax,
                    location: location.trim(),
                }
            });
            onComplete();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchSuggestions = async (query: string) => {
        if (query.length < 3) {
            setSuggestions([]);
            return;
        }
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=3&countrycodes=in`, {
                headers: {
                    'User-Agent': 'AshrayeApp/1.0'
                }
            });
            const data = await response.json();
            if (Array.isArray(data)) {
                setSuggestions(data);
                setShowSuggestions(true);
            }
        } catch (error) {
            console.log('Autocomplete Error:', error);
        }
    };

    const handleCityChange = (text: string) => {
        setLocation(text);
        if (searchTimeout.current) clearTimeout(searchTimeout.current);
        searchTimeout.current = setTimeout(() => {
            fetchSuggestions(text);
        }, 800); // 800ms debounce
    };

    const selectSuggestion = (address: string) => {
        setLocation(address);
        setSuggestions([]);
        setShowSuggestions(false);
    };

    const renderStep1_Intent = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.question}>What's your goal?</Text>
            <Text style={styles.subQuestion}>Are you looking to buy a new home or find a rental?</Text>
            <View style={styles.row}>
                <TouchableOpacity
                    style={[styles.bigOption, intent === 'buy' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setIntent('buy')}
                >
                    <Home size={32} color={intent === 'buy' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, intent === 'buy' && styles.selectedOptionText]}>Buy property</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.bigOption, intent === 'rent' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setIntent('rent')}
                >
                    <DollarSign size={32} color={intent === 'rent' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, intent === 'rent' && styles.selectedOptionText]}>Rent a home</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep2_Type = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.question}>Property Type</Text>
            <Text style={styles.subQuestion}>Select the kind of property you are interested in.</Text>

            <View style={styles.gridContainer}>
                <TouchableOpacity
                    style={[styles.gridOption, propertyType === 'apartment' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('apartment')}
                >
                    <Building2 size={32} color={propertyType === 'apartment' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, propertyType === 'apartment' && styles.selectedOptionText, { marginTop: 12 }]}>Apartment</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.gridOption, propertyType === 'villa' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('villa')}
                >
                    <Castle size={32} color={propertyType === 'villa' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, propertyType === 'villa' && styles.selectedOptionText, { marginTop: 12 }]}>Villa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.gridOption, propertyType === 'independent' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('independent')}
                >
                    <Home size={32} color={propertyType === 'independent' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, propertyType === 'independent' && styles.selectedOptionText, { marginTop: 12 }]}>House</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.gridOption, propertyType === 'plot' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('plot')}
                >
                    <MapIcon size={32} color={propertyType === 'plot' ? '#FFF' : '#64748B'} />
                    <Text style={[styles.optionText, propertyType === 'plot' && styles.selectedOptionText, { marginTop: 12 }]}>Plot / Land</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep3_Config = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.question}>How big do you want your home to be?</Text>
            <Text style={styles.subQuestion}>Pick the size that fits your lifestyle perfectly.</Text>
            <View style={styles.chipContainer}>
                {['1', '2', '3', '4+'].map((opt) => (
                    <TouchableOpacity
                        key={opt}
                        activeOpacity={0.7}
                        style={[styles.chip, bhk === opt && styles.selectedOption]}
                        onPress={() => setBhk(opt as BHK)}
                    >
                        <Text style={[styles.chipText, bhk === opt && styles.selectedOptionText]}>{opt} BHK</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    const renderStep4_Budget = () => {
        const isRent = intent === 'rent';
        const label = isRent ? 'Monthly Maximum' : 'Total Maximum';
        const maxLimit = isRent ? 100 : 500; // 100k or 500L (5Cr)

        // Derived display string for slider
        let displayMax = '';
        if (isRent) {
            displayMax = sliderValue === 0 ? 'Any' : `Under ₹${sliderValue}k / mo`;
        } else {
            displayMax = sliderValue === 0 ? 'Any' : `Up to ₹${sliderValue} Lakhs`;
            if (sliderValue >= 100) displayMax = `Up to ₹${(sliderValue / 100).toFixed(1)} Cr`;
        }


        return (
            <View style={styles.stepContainer}>
                <Text style={styles.question}>What’s a comfortable budget for you?</Text>
                <Text style={styles.subQuestion}>We'll find you the best homes within this range.</Text>

                {isManualBudget ? (
                    <View style={styles.manualContainer}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Minimum ({isRent ? '₹ / mo' : '₹'})</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Min Price"
                                keyboardType="numeric"
                                value={manualMin}
                                onChangeText={setManualMin}
                                placeholderTextColor="#94A3B8"
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Maximum ({isRent ? '₹ / mo' : '₹'})</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Max Price"
                                keyboardType="numeric"
                                value={manualMax}
                                onChangeText={setManualMax}
                                placeholderTextColor="#94A3B8"
                            />
                        </View>
                    </View>
                ) : (
                    <>
                        <View style={styles.budgetDisplay}>
                            <Text style={styles.budgetValue}>{displayMax}</Text>
                        </View>

                        <Slider
                            style={{ width: '100%', height: 40, marginTop: 20 }}
                            minimumValue={0}
                            maximumValue={maxLimit}
                            step={isRent ? 1 : 5}
                            value={sliderValue}
                            onValueChange={setSliderValue}
                            minimumTrackTintColor="#2563EB"
                            maximumTrackTintColor="#CBD5E1"
                            thumbTintColor="#2563EB"
                        />

                        <View style={styles.limitLabels}>
                            <Text style={styles.smallLabel}>Min</Text>
                            <Text style={styles.smallLabel}>{isRent ? '1 Lakh' : '5 Cr+'}</Text>
                        </View>
                    </>
                )}

                <TouchableOpacity
                    style={styles.toggleModeBtn}
                    onPress={() => setIsManualBudget(!isManualBudget)}
                >
                    <Text style={styles.toggleModeText}>
                        {isManualBudget ? 'Use Slider instead' : 'Enter manually'}
                    </Text>
                </TouchableOpacity>

            </View>
        );
    };

    const renderStep5_Location = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.question}>Where do you want to live?</Text>
            <Text style={styles.subQuestion}>Enter the city or area you are interested in.</Text>

            <View style={{ zIndex: 100 }}>
                <View style={styles.inputGroup}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 16 }}>
                        <MapIcon size={20} color="#64748B" style={{ marginRight: 10 }} />
                        <TextInput
                            style={{ flex: 1, paddingVertical: 16, fontSize: 16, fontFamily: 'Poppins_500Medium', color: '#334155' }}
                            placeholder="e.g. Indiranagar, Bangalore"
                            placeholderTextColor="#94A3B8"
                            value={location}
                            onChangeText={handleCityChange}
                        />
                    </View>
                </View>

                {/* Suggestions List Dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                    <View style={styles.suggestionsContainer}>
                        {suggestions.map((item, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.suggestionItem}
                                onPress={() => selectSuggestion(item.display_name)}
                            >
                                <MapIcon size={18} color="#64748B" style={{ marginRight: 10 }} />
                                <Text style={styles.suggestionText} numberOfLines={2}>
                                    {item.display_name}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={[styles.container, { paddingTop: insets.top }]}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerTopRow}>
                        <TouchableOpacity onPress={prevStep} style={styles.headerBackBtn}>
                            <Ionicons name="arrow-back" size={24} color="#1E293B" />
                        </TouchableOpacity>
                        <Text style={styles.stepIndicator}>Step {step} of 5</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${(step / 5) * 100}%` }]} />
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    {step === 1 && renderStep1_Intent()}
                    {step === 2 && renderStep2_Type()}
                    {step === 3 && renderStep3_Config()}
                    {step === 4 && renderStep4_Budget()}
                    {step === 5 && renderStep5_Location()}
                </ScrollView>

                {/* Footer - Full Width Button */}
                <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) + 15 }]}>
                    <TouchableOpacity
                        style={[styles.nextButton, loading && styles.disabledButton]}
                        onPress={step === 5 ? handleFinish : nextStep}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <LinearGradient
                                colors={['#0EA5E9', '#2563EB']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.nextButtonGradient}
                            >
                                <Text style={styles.nextButtonText}>{step === 5 ? 'Show Homes' : 'Next'}</Text>
                                <Ionicons name="arrow-forward" size={20} color="#FFF" />
                            </LinearGradient>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 20 : 30, // Base padding, insets added via view style if needed, or better:
        paddingBottom: 10,
    },
    headerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    headerBackBtn: {
        padding: 4,
        marginLeft: -4,
    },
    stepIndicator: {
        fontSize: 13,
        color: '#64748B',
        fontFamily: 'Poppins_600SemiBold',
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#2563EB',
        borderRadius: 3,
    },
    content: {
        padding: 24,
        flexGrow: 1,
        justifyContent: 'center',
        paddingTop: '15%',
    },
    footer: {
        backgroundColor: '#F8FAFC',
        // Standardized Safe Zone
    },
    question: {
        fontSize: 28,
        color: '#0F172A',
        marginBottom: 8,
        fontFamily: 'Poppins_700Bold',
    },
    subQuestion: {
        fontSize: 16,
        color: '#64748B',
        marginBottom: 32,
        fontFamily: 'Poppins_400Regular',
        lineHeight: 24,
    },
    stepContainer: {
        flex: 1,
    },
    row: {
        flexDirection: 'row',
        gap: 16,
    },
    bigOption: {
        flex: 1,
        height: 160,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 4,
        padding: 10,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    gridOption: {
        width: '47%', // roughly half
        aspectRatio: 1.2,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        elevation: 2,
    },
    gridOptionFull: {
        width: '100%',
        padding: 24,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        elevation: 2,
    },
    selectedOption: {
        backgroundColor: '#2563EB',
        borderColor: '#2563EB',
        shadowColor: '#2563EB',
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    optionText: {
        marginTop: 12,
        fontSize: 16,
        color: '#334155',
        fontFamily: 'Poppins_600SemiBold',
        textAlign: 'center',
    },
    selectedOptionText: {
        color: '#FFFFFF',
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    chip: {
        paddingVertical: 16,
        paddingHorizontal: 28,
        backgroundColor: '#FFFFFF',
        borderRadius: 30,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        minWidth: 80,
        alignItems: 'center',
    },
    chipText: {
        fontSize: 16,
        color: '#334155',
        fontFamily: 'Poppins_600SemiBold',
    },
    navButton: {
        // Redundant with updated nextButton
    },
    backButton: {
        // Redundant
    },
    nextButton: {
        width: '100%',
        paddingHorizontal: 24,
    },
    nextButtonGradient: {
        width: '100%',
        height: 62,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    disabledButton: {
        opacity: 0.7,
    },
    nextButtonText: {
        color: '#FFF',
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        marginRight: 8,
    },
    budgetDisplay: {
        marginBottom: 40,
        alignItems: 'center',
    },
    budgetValue: {
        fontSize: 32,
        color: '#2563EB',
        fontFamily: 'Poppins_700Bold',
    },
    limitLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    smallLabel: {
        color: '#94A3B8',
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
    },
    manualContainer: {
        marginTop: 20,
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 8,
        fontFamily: 'Poppins_500Medium',
    },
    input: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#334155',
        fontFamily: 'Poppins_500Medium',
    },
    toggleModeBtn: {
        marginTop: 24,
        alignSelf: 'center',
    },
    toggleModeText: {
        fontSize: 14,
        color: '#2563EB',
        fontFamily: 'Poppins_600SemiBold',
        textDecorationLine: 'underline',
    },
    suggestionsContainer: {
        marginTop: 6,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 8,
        paddingHorizontal: 5,
        // Stronger shadow for floating effect
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        position: 'absolute',
        width: '100%',
        top: '100%',
        zIndex: 200, // Top of everything
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    suggestionText: {
        flex: 1,
        color: '#334155',
        fontSize: 14,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
        lineHeight: 20,
    },
});
