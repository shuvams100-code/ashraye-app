import React, { useState } from 'react';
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
    Alert,
    Dimensions
} from 'react-native';
import { ChevronLeft, Pencil, Image as ImageIcon, Plus, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';

const { width } = Dimensions.get('window');
const GRID_SPACING = 12;
const IMAGE_SIZE = (width - 48 - (GRID_SPACING * 2)) / 3;

interface PropertyFormViewProps {
    plotNumber: number;
    onBack: () => void;
}

export default function PropertyFormView({ plotNumber, onBack }: PropertyFormViewProps) {
    const [images, setImages] = useState<string[]>([]);

    const pickImages = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'We need access to your gallery to upload images.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: 15, // High limit, but reminder for 8
            quality: 0.8,
        });

        if (!result.canceled) {
            const newUris = result.assets.map(asset => asset.uri);
            setImages(prev => [...prev, ...newUris].slice(0, 15)); // Limit to 15 total
        }
    };

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Main Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={onBack}
                    activeOpacity={0.7}
                >
                    <ChevronLeft size={28} color="#1E293B" />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>Plot {plotNumber}</Text>
                    <TouchableOpacity style={styles.headerEditButton}>
                        <Pencil size={18} color="#0EA5E9" strokeWidth={2.5} />
                    </TouchableOpacity>
                </View>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <Text style={styles.sectionHeading}>Add images of your property</Text>

                {images.length === 0 ? (
                    /* Initial Upload Placeholder */
                    <TouchableOpacity
                        style={styles.uploadPlaceholder}
                        activeOpacity={0.7}
                        onPress={pickImages}
                    >
                        <View style={styles.tiltedStackContainer}>
                            <View style={[styles.tiltedCard, styles.tiltedCardLeft]} />
                            <View style={[styles.tiltedCard, styles.tiltedCardRight]} />
                            <View style={styles.centerCard}>
                                <ImageIcon size={28} color="#94A3B8" />
                                <View style={styles.plusIconBadge}>
                                    <Plus size={14} color="#FFFFFF" strokeWidth={3} />
                                </View>
                            </View>
                        </View>

                        <View style={styles.uploadTextGroup}>
                            <Text style={styles.uploadMainText}>Please upload images of your properties</Text>
                            <Text style={styles.uploadSubText}>At least 8 images required</Text>
                        </View>
                    </TouchableOpacity>
                ) : (
                    /* Image Grid Preview */
                    <View style={styles.imageGrid}>
                        {images.map((uri, index) => (
                            <View key={index} style={styles.imageWrapper}>
                                <Image source={{ uri }} style={styles.previewImage} />
                                <TouchableOpacity
                                    style={styles.removeBadge}
                                    onPress={() => removeImage(index)}
                                >
                                    <X size={12} color="#FFFFFF" strokeWidth={3} />
                                </TouchableOpacity>
                            </View>
                        ))}

                        {/* Add More Button */}
                        {images.length < 15 && (
                            <TouchableOpacity
                                style={styles.addMoreButton}
                                onPress={pickImages}
                            >
                                <Plus size={24} color="#94A3B8" />
                                <Text style={styles.addMoreText}>Add</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {images.length > 0 && images.length < 8 && (
                    <Text style={styles.warningText}>
                        You need {8 - images.length} more images to reach the minimum of 8.
                    </Text>
                )}

                {/* Future form fields will go here */}
                <View style={styles.formContainer} />
            </ScrollView>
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
        paddingTop: Platform.OS === 'ios' ? 10 : 40,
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
    headerTitleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    headerTitle: {
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        includeFontPadding: false,
    },
    headerEditButton: {
        padding: 4,
        marginTop: Platform.OS === 'ios' ? 0 : -2,
    },
    scrollContent: {
        padding: 24,
    },
    sectionHeading: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginBottom: 20,
    },
    uploadPlaceholder: {
        width: '100%',
        height: 180,
        backgroundColor: '#F8FAFC',
        borderRadius: 24,
        borderWidth: 2,
        borderColor: '#E2E8F0',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    tiltedStackContainer: {
        width: 80,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    tiltedCard: {
        position: 'absolute',
        width: 45,
        height: 45,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tiltedCardLeft: {
        transform: [{ rotate: '-15deg' }, { translateX: -15 }],
        backgroundColor: '#F1F5F9',
        zIndex: 1,
    },
    tiltedCardRight: {
        transform: [{ rotate: '15deg' }, { translateX: 15 }],
        backgroundColor: '#F1F5F9',
        zIndex: 1,
    },
    centerCard: {
        width: 50,
        height: 50,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        zIndex: 3,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
    },
    plusIconBadge: {
        position: 'absolute',
        bottom: -6,
        right: -6,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#0EA5E9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    uploadTextGroup: {
        alignItems: 'center',
    },
    uploadMainText: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
        textAlign: 'center',
    },
    uploadSubText: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        marginTop: 4,
    },
    imageGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: GRID_SPACING,
    },
    imageWrapper: {
        width: IMAGE_SIZE,
        height: IMAGE_SIZE,
        borderRadius: 16,
        overflow: 'hidden',
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    removeBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addMoreButton: {
        width: IMAGE_SIZE,
        height: IMAGE_SIZE,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        borderStyle: 'dashed',
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addMoreText: {
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        color: '#94A3B8',
        marginTop: 4,
    },
    warningText: {
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
        color: '#E11D48',
        marginTop: 12,
        textAlign: 'center',
    },
    formContainer: {
        height: 100,
    },
});
