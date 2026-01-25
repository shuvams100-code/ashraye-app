import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Dimensions,
    Platform,
    TextInput,
    KeyboardAvoidingView,
    Keyboard
} from 'react-native';
import {
    ChevronLeft,
    Calendar,
    Zap,
    Clock,
    CalendarDays,
    Check
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface AvailabilityOption {
    id: string;
    label: string;
    subtitle: string;
    icon: any;
    value: string;
}

const PRESET_OPTIONS: AvailabilityOption[] = [
    { id: 'immediate', label: 'Immediate', subtitle: 'Ready to move in now', icon: Zap, value: 'Immediate' },
    { id: '7days', label: 'Within 7 Days', subtitle: 'Ready within a week', icon: Clock, value: 'Within 7 Days' },
    { id: '30days', label: 'Within 30 Days', subtitle: 'Ready within a month', icon: CalendarDays, value: 'Within 30 Days' },
];

interface AvailabilityPickerViewProps {
    onBack: () => void;
    onSave: (value: string) => void;
    initialValue: string;
}

export default function AvailabilityPickerView({ onBack, onSave, initialValue }: AvailabilityPickerViewProps) {
    const [selectedValue, setSelectedValue] = useState(initialValue);
    const [customDateText, setCustomDateText] = useState('');
    const [isCustomMode, setIsCustomMode] = useState(false);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

    // Keyboard Visibility Logic
    useEffect(() => {
        const showSubscription = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            () => setIsKeyboardVisible(true)
        );
        const hideSubscription = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => setIsKeyboardVisible(false)
        );

        return () => {
            showSubscription.remove();
            hideSubscription.remove();
        };
    }, []);

    const handleSelectOption = (value: string) => {
        setSelectedValue(value);
        setIsCustomMode(false);
    };

    const handleCustomSelect = () => {
        setIsCustomMode(true);
        if (customDateText) {
            setSelectedValue(customDateText);
        } else {
            // Default or previous
        }
    };

    const handleCustomTextChange = (text: string) => {
        setCustomDateText(text);
        setSelectedValue(text);
    };

    const isPresetSelected = PRESET_OPTIONS.some(opt => opt.value === selectedValue) && !isCustomMode;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={onBack}>
                    <ChevronLeft size={28} color="#1E293B" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Availability Timeline</Text>
                <View style={{ width: 44 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 100}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.introSection}>
                        <Text style={styles.title}>When will the property be available?</Text>
                        <Text style={styles.subtitle}>Select the timeline for move-in</Text>
                    </View>

                    <View style={styles.optionsContainer}>
                        {PRESET_OPTIONS.map((opt) => {
                            const isSelected = selectedValue === opt.value && !isCustomMode;
                            const IconComponent = opt.icon;

                            return (
                                <TouchableOpacity
                                    key={opt.id}
                                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                                    onPress={() => handleSelectOption(opt.value)}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.iconBox, isSelected && styles.iconBoxSelected]}>
                                        <IconComponent size={24} color={isSelected ? '#FFFFFF' : '#64748B'} />
                                    </View>
                                    <View style={styles.optionInfo}>
                                        <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                                            {opt.label}
                                        </Text>
                                        <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
                                    </View>
                                    {isSelected && (
                                        <View style={styles.checkCircle}>
                                            <Check size={14} color="#FFFFFF" strokeWidth={3} />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}

                        <View style={styles.divider} />

                        <TouchableOpacity
                            style={[styles.optionCard, isCustomMode && styles.optionCardSelected]}
                            onPress={handleCustomSelect}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.iconBox, isCustomMode && styles.iconBoxSelected]}>
                                <Calendar size={24} color={isCustomMode ? '#FFFFFF' : '#64748B'} />
                            </View>
                            <View style={styles.optionInfo}>
                                <Text style={[styles.optionLabel, isCustomMode && styles.optionLabelSelected]}>
                                    Pick Custom Date
                                </Text>
                                {isCustomMode ? (
                                    <View>
                                        <TextInput
                                            style={styles.customDateInput}
                                            placeholder="DD / MM / YYYY"
                                            placeholderTextColor="#94A3B8"
                                            value={customDateText}
                                            onChangeText={handleCustomTextChange}
                                            autoFocus
                                            maxLength={10}
                                            keyboardType="numeric"
                                        />
                                        <Text style={styles.inputHelperText}>Enter date (e.g. 15/08/2024)</Text>
                                    </View>
                                ) : (
                                    <Text style={styles.optionSubtitle}>Select a specific start date</Text>
                                )}
                            </View>
                            {isCustomMode && (
                                <View style={styles.checkCircle}>
                                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
                {!isKeyboardVisible && (
                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={styles.saveButtonContainer}
                            onPress={() => onSave(selectedValue)}
                        >
                            <LinearGradient
                                colors={['#8B5CF6', '#F43F5E']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.saveButton}
                            >
                                <Text style={styles.saveButtonText}>Confirm Availability</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                )}
            </KeyboardAvoidingView>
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
        paddingBottom: 300, // Drastically increased for keyboard visibility
    },
    introSection: {
        marginBottom: 40,
    },
    title: {
        fontSize: 22,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        lineHeight: 32,
    },
    subtitle: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        marginTop: 8,
    },
    optionsContainer: {
        gap: 16,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 2,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    optionCardSelected: {
        borderColor: '#FEE2E2',
        backgroundColor: '#FFF1F2',
    },
    iconBox: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconBoxSelected: {
        backgroundColor: '#F43F5E',
    },
    optionInfo: {
        flex: 1,
        marginLeft: 20,
    },
    optionLabel: {
        fontSize: 17,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    optionLabelSelected: {
        color: '#F43F5E',
    },
    optionSubtitle: {
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        marginTop: 2,
    },
    checkCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#F43F5E',
        justifyContent: 'center',
        alignItems: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginVertical: 8,
        width: '100%',
    },
    footer: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 95 : 85,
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
    customDateInput: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        paddingVertical: 0,
        height: 24,
        marginTop: 4,
        width: '100%',
    },
    inputHelperText: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        marginTop: 4,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
    },
});
