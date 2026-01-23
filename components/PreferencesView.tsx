import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert, SafeAreaView, Platform, StatusBar } from 'react-native';
import { updateUserProfile } from '../lib/supabase';
import Slider from '@react-native-community/slider';
import {
    Home,
    Map,
    DollarSign,
    CheckCircle,
    ArrowRight,
    ArrowLeft
} from 'lucide-react-native';

interface PreferencesViewProps {
    onComplete: () => void;
}

type Intent = 'buy' | 'rent';
type PropertyType = 'apartment' | 'villa' | 'plot';
type BHK = '1' | '2' | '3' | '4+';

export default function PreferencesView({ onComplete }: PreferencesViewProps) {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Preference State
    const [intent, setIntent] = useState<Intent | null>(null);
    const [propertyType, setPropertyType] = useState<PropertyType | null>(null);
    const [bhk, setBhk] = useState<BHK | null>(null);
    // Store values as numbers for logic, format string for display
    const [minPrice, setMinPrice] = useState('0');
    const [sliderValue, setSliderValue] = useState(0); // For slider, e.g. lakhs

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

        setStep(step + 1);
    };

    const prevStep = () => {
        if (step === 1) return;
        if (step === 4 && propertyType === 'plot') {
            setStep(2); // Go back to Type, skipping BHK
            return;
        }
        setStep(step - 1);
    };

    const handleFinish = async () => {
        if (maxPriceValue === 0) {
            Alert.alert('Required', 'Please set a max budget.');
            return;
        }

        setLoading(true);
        try {
            await updateUserProfile({
                preferences: {
                    intent,
                    propertyType,
                    bhk: propertyType === 'plot' ? null : bhk,
                    budgetMin: parseInt(minPrice),
                    budgetMax: maxPriceValue
                }
            });
            onComplete();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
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
                    <Text style={[styles.optionText, propertyType === 'apartment' && styles.selectedOptionText]}>Apartment</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.gridOption, propertyType === 'villa' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('villa')}
                >
                    <Text style={[styles.optionText, propertyType === 'villa' && styles.selectedOptionText]}>Villa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.gridOptionFull, propertyType === 'plot' && styles.selectedOption]}
                    activeOpacity={0.7}
                    onPress={() => setPropertyType('plot')}
                >
                    <Text style={[styles.optionText, propertyType === 'plot' && styles.selectedOptionText]}>Plot / Vacant Land</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep3_Config = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.question}>Bedrooms (BHK)</Text>
            <Text style={styles.subQuestion}>How many bedrooms do you need?</Text>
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

        // Derived display string
        let displayMax = '';
        if (isRent) {
            displayMax = sliderValue === 0 ? 'Any' : `Under ₹${sliderValue}k / mo`;
        } else {
            displayMax = sliderValue === 0 ? 'Any' : `Up to ₹${sliderValue} Lakhs`;
            if (sliderValue >= 100) displayMax = `Up to ₹${(sliderValue / 100).toFixed(1)} Cr`;
        }


        return (
            <View style={styles.stepContainer}>
                <Text style={styles.question}>Set your Budget</Text>
                <Text style={styles.subQuestion}>{label}</Text>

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

            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${(step / 4) * 100}%` }]} />
                    </View>
                    <Text style={styles.stepIndicator}>Step {step} of 4</Text>
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    {step === 1 && renderStep1_Intent()}
                    {step === 2 && renderStep2_Type()}
                    {step === 3 && renderStep3_Config()}
                    {step === 4 && renderStep4_Budget()}
                </ScrollView>

                {/* Footer - Safe area handled via padding */}
                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.navButton, styles.backButton, step === 1 && { opacity: 0 }]}
                        onPress={prevStep}
                        disabled={step === 1 || loading}
                    >
                        <ArrowLeft size={24} color="#64748B" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.navButton, styles.nextButton, loading && styles.disabledButton]}
                        onPress={step === 4 ? handleFinish : nextStep}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <>
                                <Text style={styles.nextButtonText}>{step === 4 ? 'Show Homes' : 'Next'}</Text>
                                <ArrowRight size={20} color="#FFF" />
                            </>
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
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 10,
    },
    stepIndicator: {
        fontSize: 12,
        color: '#94A3B8',
        fontFamily: 'Poppins_600SemiBold',
        marginTop: 8,
        textAlign: 'right',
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
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40, // Increased for safe area
        paddingTop: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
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
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButton: {
        width: 56,
        backgroundColor: '#E2E8F0',
    },
    nextButton: {
        flex: 1,
        marginLeft: 16,
        flexDirection: 'row',
        backgroundColor: '#2563EB', // Brand Blue
        shadowColor: '#2563EB',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
    },
    disabledButton: {
        opacity: 0.7,
    },
    nextButtonText: {
        color: '#FFF',
        fontSize: 16,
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
});
