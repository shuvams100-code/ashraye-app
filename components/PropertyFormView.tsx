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
    Dimensions,
    ActivityIndicator,
    KeyboardAvoidingView,
    Keyboard
} from 'react-native';
import { ChevronLeft, Pencil, Image as ImageIcon, Plus, X, CheckCircle2, Home, ChevronDown, MapPin, ChevronRight, Sparkles, Building2, Maximize2, BedDouble, Share2, Heart, AlignLeft, Layers, Compass, Calendar, DollarSign, Car, Info, Zap, Star, MessageSquare, BarChart3, ArrowUpRight, User, Clock, ArrowUpCircle } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { TextInput, Modal, Switch } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../lib/supabase';
import { geminiService } from '../services/gemini';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapPickerView from './MapPickerView';
import AmenitiesPickerView from './AmenitiesPickerView';
import AvailabilityPickerView from './AvailabilityPickerView';

const { width } = Dimensions.get('window');
const GRID_SPACING = 12;
const REVIEW_IMAGE_SIZE = (width - 48 - (GRID_SPACING * 2)) / 3; // 3 items per row

interface PropertyFormViewProps {
    plotNumber: number;
    initialData?: any;
    onBack: () => void;
    onSuccess: () => void;
    initialViewMode?: 'form' | 'listing_review';
}

export default function PropertyFormView({ plotNumber, initialData, onBack, onSuccess, initialViewMode = 'form' }: PropertyFormViewProps) {
    const insets = useSafeAreaInsets();
    // We'll use a fixed array of 15 for the "working" images to keep slot positions
    const [images, setImages] = useState<string[]>([]);
    const [propertyName, setPropertyName] = useState('');
    const [propertyType, setPropertyType] = useState<string | null>(null);
    const [areaValue, setAreaValue] = useState('');
    const [areaUnit, setAreaUnit] = useState('sq.ft');
    const [priceValue, setPriceValue] = useState('');
    const [isNegotiable, setIsNegotiable] = useState(false);
    const [showUnitPicker, setShowUnitPicker] = useState(false);
    const [tempImages, setTempImages] = useState<(string | null)[]>(Array(15).fill(null));
    const [viewMode, setViewMode] = useState<'form' | 'images_view' | 'listing_review' | 'map' | 'amenities' | 'availability_picker'>(initialViewMode);
    const [isImageStepComplete, setIsImageStepComplete] = useState(false);
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [isAreaFocused, setIsAreaFocused] = useState(false);
    const [isPriceFocused, setIsPriceFocused] = useState(false);
    const [depositValue, setDepositValue] = useState('');
    const [isDepositFocused, setIsDepositFocused] = useState(false);
    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [address, setAddress] = useState('');
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
    const [transactionType, setTransactionType] = useState<'sell' | 'rent'>('sell');
    const [selectedBHK, setSelectedBHK] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // AI State
    const [isMagicWriting, setIsMagicWriting] = useState(false);
    const [priceWarning, setPriceWarning] = useState<{ status: string, message: string } | null>(null);
    const [isAnalyzingPrice, setIsAnalyzingPrice] = useState(false);
    const [detectedTags, setDetectedTags] = useState<string[]>([]);

    // Compliance State
    const [ownershipType, setOwnershipType] = useState<'owner' | 'agent'>('owner');
    const [reraId, setReraId] = useState('');

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [scrollOffset, setScrollOffset] = useState(0);
    const scrollViewRef = React.useRef<ScrollView>(null);

    // Advanced Details State
    const [description, setDescription] = useState('');
    const [isDescriptionFocused, setIsDescriptionFocused] = useState(false);
    const [furnishingStatus, setFurnishingStatus] = useState<string | null>(null);
    const [floorNumber, setFloorNumber] = useState('');
    const [totalFloors, setTotalFloors] = useState('');
    const [parking, setParking] = useState<string | null>(null);
    const [facing, setFacing] = useState<string | null>(null);
    const [availableFrom, setAvailableFrom] = useState('');
    const [maintenanceAmount, setMaintenanceAmount] = useState('');
    const [isMaintenanceIncluded, setIsMaintenanceIncluded] = useState(false);
    const [isUrgent, setIsUrgent] = useState(false);
    const [isFloorFocused, setIsFloorFocused] = useState(false);
    const [isTotalFloorsFocused, setIsTotalFloorsFocused] = useState(false);
    const [isMaintenanceFocused, setIsMaintenanceFocused] = useState(false);

    // New Valuation Factors
    const [hasLift, setHasLift] = useState(false);
    const [propertyAge, setPropertyAge] = useState('');
    const [isAgeFocused, setIsAgeFocused] = useState(false);
    const [totalStories, setTotalStories] = useState('');
    const [isStoriesFocused, setIsStoriesFocused] = useState(false);

    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const [pulseCount] = useState(Math.floor(Math.random() * 4) + 1);
    const [stats] = useState({
        impressions: initialData?.impressions || 0,
        taps: initialData?.taps || 0,
        hearts: initialData?.hearts || 0,
        shares: initialData?.shares || 0
    });

    // Tracks if the user has touched the form during this session
    // Used to show/hide "Confirm & Go Live" button on the summary screen
    const [isReviewingNewChanges, setIsReviewingNewChanges] = useState(false);

    const propertyTypes = ['Apartment', 'House', 'Villa', 'Plot'];
    const bhkOptions = ['1 BHK', '2 BHK', '3 BHK', '4+ BHK'];
    const areaUnits = ['sq.ft', 'Gaj', 'sq.yards', 'Acres'];
    const furnishingOptions = ['Unfurnished', 'Semi-furnished', 'Fully-furnished'];
    const parkingOptions = ['None', 'Covered', 'Open', 'Both'];
    const facingOptions = ['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'];

    const pickImages = async (targetIndex?: number) => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'We need access to your gallery to upload images.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: 15,
            quality: 0.8,
        });

        if (!result.canceled) {
            const newUris = result.assets.map(asset => asset.uri);

            // Trigger AI Analysis on the first image if we haven't detected tags yet
            if (newUris.length > 0 && detectedTags.length === 0) {
                analyzeImage(newUris[0]);
            }

            setTempImages(prev => {
                const next = [...prev];
                let currentNewIndex = 0;

                // If a specific slot was clicked, start filling from there if it was empty, 
                // or just fill available slots if it was a general add.
                const startPos = targetIndex !== undefined ? targetIndex : next.findIndex(val => val === null);

                for (let i = (startPos === -1 ? 0 : startPos); i < 15 && currentNewIndex < newUris.length; i++) {
                    if (next[i] === null || i === targetIndex) {
                        next[i] = newUris[currentNewIndex];
                        currentNewIndex++;
                    }
                }
                return next;
            });

            // Navigate to the grid view to review/add more
            setViewMode('images_view');
        }
    };

    const analyzeImage = async (uri: string) => {
        try {
            const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
            const analysis = await geminiService.analyzePropertyImage(base64);
            if (analysis && analysis.features) {
                // Auto-add detected tags to amenities or description
                setDetectedTags(prev => [...new Set([...prev, ...analysis.features])]);
                if (!description) {
                    setDescription(`Features: ${analysis.features.join(', ')}`);
                }
            }
        } catch (e) {
            console.log("Vision analysis skipped");
        }
    };

    const handleSaveImages = () => {
        const validImages = tempImages.filter((img): img is string => img !== null);
        if (validImages.length < 8) {
            Alert.alert('Minimum Required', `Please ensure you have at least 8 images. Currently: ${validImages.length}`);
            return;
        }
        setImages(validImages);
        setIsImageStepComplete(true);
        setViewMode('form');
    };

    const handleEditImages = () => {
        // Populate tempImages with current selection, keeping the 15 slots
        const nextTemp = Array(15).fill(null);
        images.forEach((uri, i) => nextTemp[i] = uri);
        setTempImages(nextTemp);
        setViewMode('images_view');
    };

    const removeTempImage = (index: number) => {
        setTempImages(prev => {
            const next = [...prev];
            next[index] = null;
            return next;
        });
    };

    const handleConfirmLocation = (coords: { lat: number, lng: number }, addr: string) => {
        setLocation(coords);
        setAddress(addr);
        setViewMode('form');
    };

    const handleSaveAmenities = (amenityIds: string[]) => {
        setSelectedAmenities(amenityIds);
        setViewMode('form');
    };

    const handleSaveAvailability = (value: string) => {
        setAvailableFrom(value);
        setViewMode('form');
    };

    // Populate data for Edit Mode
    React.useEffect(() => {
        if (initialData) {
            setPropertyName(initialData.property_name || '');
            setPropertyType(initialData.property_type || null);
            setAreaValue(initialData.area_value?.toString() || '');
            setAreaUnit(initialData.area_unit || 'sq.ft');
            setPriceValue(initialData.price?.toString() || '');
            setIsNegotiable(initialData.is_negotiable || false);
            setDepositValue(initialData.deposit?.toString() || '');
            setLocation(initialData.location || null);
            setAddress(initialData.address || '');
            setSelectedAmenities(initialData.amenities || []);
            setTransactionType(initialData.transaction_type || 'sell');
            setSelectedBHK(initialData.bhk || null);
            setDescription(initialData.description || '');
            setFurnishingStatus(initialData.furnishing_status || null);
            setFloorNumber(initialData.floor_number?.toString() || '');
            setTotalFloors(initialData.total_floors?.toString() || '');
            setParking(initialData.parking || null);
            setFacing(initialData.facing || null);
            setAvailableFrom(initialData.available_from || '');
            setMaintenanceAmount(initialData.maintenance_amount?.toString() || '');
            setIsMaintenanceIncluded(initialData.is_maintenance_included || false);
            setIsUrgent(initialData.is_urgent || false);
            setOwnershipType(initialData.is_agent ? 'agent' : 'owner');
            setReraId(initialData.rera_registration_number || '');

            // New Valuation Factors
            setHasLift(initialData.has_lift || false);
            setPropertyAge(initialData.property_age?.toString() || '');
            setTotalStories(initialData.total_stories?.toString() || '');

            if (initialData.images && initialData.images.length > 0) {
                setImages(initialData.images);
                const nextTemp = Array(15).fill(null);
                initialData.images.forEach((url: string, i: number) => {
                    if (i < 15) nextTemp[i] = url;
                });
                setTempImages(nextTemp);
                setIsImageStepComplete(true);
            }
        }
    }, [initialData]);

    // Scroll Position Retention
    React.useEffect(() => {
        if (viewMode === 'form' && scrollOffset > 0) {
            // Short delay to ensure layout is ready
            const timer = setTimeout(() => {
                scrollViewRef.current?.scrollTo({ y: scrollOffset, animated: false });
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [viewMode]);

    const navigateToSubScreen = (mode: 'map' | 'amenities' | 'availability_picker') => {
        setViewMode(mode);
    };

    // Keyboard Visibility Logic
    React.useEffect(() => {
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

    const uploadImage = async (uri: string, userId: string, propertyId: string, index: number) => {
        try {
            // If it's already a URL, skip upload
            if (uri.startsWith('http')) return uri;

            // Read file as base64 string
            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: 'base64',
            });

            // Convert base64 to ArrayBuffer (bulletproof for Supabase Storage)
            const filePath = `${userId}/${propertyId}/image_${index}_${Date.now()}.jpg`;
            const contentType = 'image/jpeg';

            const { decode } = require('base64-arraybuffer');
            const arrayBuffer = decode(base64);

            const { error: uploadError } = await supabase.storage
                .from('property-images')
                .upload(filePath, arrayBuffer, {
                    contentType,
                    upsert: true
                });

            if (uploadError) throw uploadError;

            const { data } = supabase.storage
                .from('property-images')
                .getPublicUrl(filePath);

            return data.publicUrl;
        } catch (error) {
            console.error('Error in uploadImage:', error);
            throw error;
        }
    };

    const renderListingReview = () => {
        const reviewImages = tempImages.filter(img => img !== null) as string[];

        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

                {/* Floating Header */}
                <View style={styles.reviewFloatingHeader}>
                    <TouchableOpacity
                        onPress={() => isReviewingNewChanges ? setViewMode('form') : onBack()}
                        style={styles.floatingHeaderButton}
                    >
                        <ChevronLeft size={24} color="#1E293B" />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                    {/* Immersive Hero Gallery */}
                    <View style={styles.reviewHeroContainer}>
                        <ScrollView
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onScroll={(e) => {
                                const offset = e.nativeEvent.contentOffset.x;
                                const index = Math.round(offset / width);
                                setActiveImageIndex(index);
                            }}
                            scrollEventThrottle={16}
                        >
                            {reviewImages.map((img, index) => (
                                <Image key={index} source={{ uri: img }} style={styles.reviewHeroImage} />
                            ))}
                        </ScrollView>

                        {/* Pagination Counter Overlay */}
                        <View style={styles.heroCounterBadge}>
                            <ImageIcon size={12} color="#FFFFFF" style={{ marginRight: 6 }} />
                            <Text style={styles.heroCounterText}>
                                {activeImageIndex + 1} / {reviewImages.length} Photos
                            </Text>
                        </View>

                        {/* Gradient Overlay for bottom smoothing */}
                        <LinearGradient
                            colors={['transparent', 'rgba(0,0,0,0.3)']}
                            style={styles.heroGradient}
                        />
                    </View>

                    {/* Content Sheet - Pulls up over the image */}
                    <View style={styles.reviewContentSheet}>
                        <View style={styles.dragHandle} />

                        <View style={styles.reviewBadgeRow}>
                            <View style={styles.propertyStatusBadge}>
                                <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
                                <Text style={styles.propertyStatusText}>READY TO LIST</Text>
                            </View>
                            <View style={styles.pulseBadge}>
                                <View style={styles.pulseDot} />
                                <Text style={styles.pulseText}>{pulseCount} viewing now</Text>
                            </View>
                            {transactionType === 'sell' ? (
                                <View style={[styles.propertyStatusBadge, { backgroundColor: '#EFF6FF' }]}>
                                    <Text style={[styles.propertyStatusText, { color: '#3B82F6' }]}>FOR SALE</Text>
                                </View>
                            ) : (
                                <View style={[styles.propertyStatusBadge, { backgroundColor: '#F5F3FF' }]}>
                                    <Text style={[styles.propertyStatusText, { color: '#0EA5E9' }]}>FOR RENT</Text>
                                </View>
                            )}
                        </View>

                        <Text style={styles.reviewMainPrice}>
                            ₹ {parseInt(priceValue || '0').toLocaleString('en-IN')}
                            {transactionType === 'rent' && <Text style={styles.pricePeriodText}> /month</Text>}
                        </Text>

                        {transactionType === 'rent' && depositValue && (
                            <View style={styles.reviewDepositRow}>
                                <Text style={styles.reviewDepositLabel}>Security Deposit:</Text>
                                <Text style={styles.reviewDepositValue}>₹ {parseInt(depositValue).toLocaleString('en-IN')}</Text>
                            </View>
                        )}

                        <Text style={styles.reviewTitleText}>{propertyName || 'Unnamed Property'}</Text>

                        {/* Description Section */}
                        {description.length > 0 && (
                            <View style={styles.reviewDescriptionSection}>
                                <Text style={styles.reviewDescriptionText}>{description}</Text>
                            </View>
                        )}

                        <View style={styles.dividerLight} />

                        {/* Specs Icon Grid */}
                        <View style={styles.specsIconGrid}>
                            {['Apartment', 'House', 'Villa'].includes(propertyType || '') && (
                                <View style={styles.specItem}>
                                    <View style={[styles.specIconCircle, { backgroundColor: '#F0F9FF' }]}>
                                        <BedDouble size={20} color="#0EA5E9" />
                                    </View>
                                    <Text style={styles.specLabel}>{selectedBHK || '--'}</Text>
                                    <Text style={styles.specSubLabel}>BHK</Text>
                                </View>
                            )}
                            <View style={styles.specItem}>
                                <View style={[styles.specIconCircle, { backgroundColor: '#F0F9FF' }]}>
                                    <Building2 size={20} color="#0EA5E9" />
                                </View>
                                <Text style={styles.specLabel}>{propertyType}</Text>
                                <Text style={styles.specSubLabel}>Type</Text>
                            </View>
                            <View style={styles.specItem}>
                                <View style={[styles.specIconCircle, { backgroundColor: '#F0F9FF' }]}>
                                    <Maximize2 size={20} color="#0EA5E9" />
                                </View>
                                <Text style={styles.specLabel}>{areaValue}</Text>
                                <Text style={styles.specSubLabel}>{areaUnit}</Text>
                            </View>
                        </View>

                        <View style={styles.dividerLight} />

                        {/* Additional Quick Details Grid */}
                        <View style={styles.quickDetailsGrid}>
                            {propertyType && propertyType !== 'Plot' && propertyAge && (
                                <View style={styles.quickDetailBox}>
                                    <Clock size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Property Age</Text>
                                    <Text style={styles.quickDetailValue}>{propertyAge} Years</Text>
                                </View>
                            )}
                            {propertyType === 'Apartment' && (
                                <View style={styles.quickDetailBox}>
                                    <ArrowUpCircle size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Lift</Text>
                                    <Text style={styles.quickDetailValue}>{hasLift ? 'Available' : 'No Lift'}</Text>
                                </View>
                            )}
                            {(propertyType === 'House' || propertyType === 'Villa') && totalStories && (
                                <View style={styles.quickDetailBox}>
                                    <Layers size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Storeys</Text>
                                    <Text style={styles.quickDetailValue}>{totalStories} Storeys</Text>
                                </View>
                            )}
                            {furnishingStatus && (
                                <View style={styles.quickDetailBox}>
                                    <Home size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Furnishing</Text>
                                    <Text style={styles.quickDetailValue}>{furnishingStatus}</Text>
                                </View>
                            )}
                            {floorNumber && propertyType === 'Apartment' && (
                                <View style={styles.quickDetailBox}>
                                    <Layers size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Floor</Text>
                                    <Text style={styles.quickDetailValue}>{floorNumber}{totalFloors ? ` of ${totalFloors}` : ''}</Text>
                                </View>
                            )}
                            {facing && (
                                <View style={styles.quickDetailBox}>
                                    <Compass size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Facing</Text>
                                    <Text style={styles.quickDetailValue}>{facing}</Text>
                                </View>
                            )}
                            {parking && (
                                <View style={styles.quickDetailBox}>
                                    <Car size={16} color="#64748B" />
                                    <Text style={styles.quickDetailLabel}>Parking</Text>
                                    <Text style={styles.quickDetailValue}>{parking}</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.dividerLight} />

                        {/* Availability and Maintenance Info */}
                        <View style={styles.infoHighlightRow}>
                            <View style={styles.infoHighlightItem}>
                                <Calendar size={18} color="#0EA5E9" />
                                <View>
                                    <Text style={styles.infoHighlightLabel}>Availability</Text>
                                    <Text style={styles.infoHighlightValue}>{availableFrom || 'Immediate'}</Text>
                                </View>
                            </View>
                            <View style={styles.infoHighlightItem}>
                                <DollarSign size={18} color="#F59E0B" />
                                <View>
                                    <Text style={styles.infoHighlightLabel}>Maintenance</Text>
                                    <Text style={styles.infoHighlightValue}>
                                        {isMaintenanceIncluded ? 'Included' : `₹${maintenanceAmount || '0'} /mo`}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View style={styles.dividerLight} />

                        {/* Location Section */}
                        <View style={styles.reviewDetailSection}>
                            <View style={styles.sectionHeaderCompact}>
                                <MapPin size={18} color="#64748B" />
                                <Text style={styles.sectionTitleCompact}>Location Detail</Text>
                            </View>
                            <View style={styles.addressCard}>
                                <Text style={styles.addressMainText}>{address || 'Plot ' + plotNumber}</Text>
                                {location && (
                                    <View style={styles.coordsBadge}>
                                        <Text style={styles.coordsText}>{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* Amenities Section */}
                        {selectedAmenities.length > 0 && (
                            <View style={styles.reviewDetailSection}>
                                <View style={styles.sectionHeaderCompact}>
                                    <Sparkles size={18} color="#64748B" />
                                    <Text style={styles.sectionTitleCompact}>Property Amenities</Text>
                                </View>
                                <View style={styles.modernAmenitiesGrid}>
                                    {selectedAmenities.map((amenity, index) => (
                                        <View key={index} style={styles.modernAmenityTag}>
                                            <CheckCircle2 size={12} color="#10B981" />
                                            <Text style={styles.modernAmenityText}>{amenity}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}

                        <View style={styles.dividerLight} />

                        {/* Listing Performance Section */}
                        <View style={styles.reviewDetailSection}>
                            <View style={styles.sectionHeaderCompact}>
                                <BarChart3 size={18} color="#64748B" />
                                <Text style={styles.sectionTitleCompact}>Listing Performance</Text>
                            </View>

                            <View style={styles.statsRow}>
                                <View style={styles.statCard}>
                                    <View style={[styles.statIconBox, { backgroundColor: '#F0F9FF' }]}>
                                        <Maximize2 size={16} color="#0EA5E9" />
                                    </View>
                                    <Text style={styles.statValue}>{stats.impressions}</Text>
                                    <Text style={styles.statLabelMini}>Impressions</Text>
                                </View>
                                <View style={styles.statCard}>
                                    <View style={[styles.statIconBox, { backgroundColor: '#E0F2FE' }]}>
                                        <ArrowUpRight size={16} color="#0EA5E9" />
                                    </View>
                                    <Text style={styles.statValue}>{stats.taps}</Text>
                                    <Text style={styles.statLabelMini}>Taps</Text>
                                </View>
                                <View style={styles.statCard}>
                                    <View style={[styles.statIconBox, { backgroundColor: '#FFF1F2' }]}>
                                        <Heart size={16} color="#F43F5E" fill="#F43F5E" />
                                    </View>
                                    <Text style={styles.statValue}>{stats.hearts}</Text>
                                    <Text style={styles.statLabelMini}>Hearts</Text>
                                </View>
                                <View style={styles.statCard}>
                                    <View style={[styles.statIconBox, { backgroundColor: '#F0FDF4' }]}>
                                        <Share2 size={16} color="#10B981" />
                                    </View>
                                    <Text style={styles.statValue}>{stats.shares}</Text>
                                    <Text style={styles.statLabelMini}>Shares</Text>
                                </View>
                            </View>

                            {/* Smart Coach Section */}
                            <LinearGradient
                                colors={['#F8FAFC', '#F1F5F9']}
                                style={styles.coachCard}
                            >
                                <View style={styles.coachHeader}>
                                    <View style={styles.coachAvatar}>
                                        <Sparkles size={16} color="#FFFFFF" />
                                    </View>
                                    <Text style={styles.coachTitle}>Smart Coach</Text>
                                </View>

                                <View style={styles.coachInsights}>
                                    {reviewImages.length < 12 && (
                                        <View style={styles.insightTag}>
                                            <Info size={14} color="#0EA5E9" />
                                            <Text style={styles.insightText}>Add {12 - reviewImages.length} more photos for 30% more interest.</Text>
                                        </View>
                                    )}
                                    {(!description || description.length < 50) && (
                                        <View style={styles.insightTag}>
                                            <AlignLeft size={14} color="#0EA5E9" />
                                            <Text style={styles.insightText}>Write a longer description to build buyer trust.</Text>
                                        </View>
                                    )}
                                    <View style={styles.insightTag}>
                                        <Zap size={14} color="#F59E0B" />
                                        <Text style={styles.insightText}>Property is pricing well for {address?.split(',').pop()?.trim() || 'this area'}.</Text>
                                    </View>
                                </View>
                            </LinearGradient>
                        </View>

                        <View style={{ height: 180 }} />
                    </View>
                </ScrollView>

                {/* Confirm Footer */}
                <View style={[styles.reviewFooter, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]}>
                    {!isReviewingNewChanges ? (
                        <TouchableOpacity
                            style={styles.reviewConfirmButtonWrapper}
                            onPress={() => setViewMode('form')}
                        >
                            <LinearGradient
                                colors={['#0EA5E9', '#2563EB']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.reviewConfirmButton}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Pencil size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                                    <Text style={styles.reviewConfirmButtonText}>Edit Property Details</Text>
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={[styles.reviewConfirmButtonWrapper, { flex: 1 }]}
                            onPress={handleFinalSubmit}
                            disabled={isSubmitting}
                        >
                            <LinearGradient
                                colors={['#0EA5E9', '#2563EB']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.reviewConfirmButton}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.reviewConfirmButtonText}>Confirm & Go Live</Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                    )}
                </View>
            </View >
        );
    };

    const handleSubmit = () => {
        // Validation
        if (ownershipType === 'agent' && !reraId.trim()) {
            Alert.alert('Compliance Required', 'As a real estate agent, you must provide your RERA Registration Number.');
            return;
        }

        if (images.length < 8) {
            Alert.alert('Images Required', 'Please ensure you have at least 8 images.');
            return;
        }
        if (!propertyName.trim()) {
            Alert.alert('Name Required', 'Please give your property a name.');
            return;
        }
        if (!propertyType) {
            Alert.alert('Type Required', 'Please select a property type.');
            return;
        }
        if (!areaValue) {
            Alert.alert('Area Required', 'Please specify the area/size.');
            return;
        }
        if (!priceValue) {
            Alert.alert('Price Required', 'Please specify the price/rent.');
            return;
        }
        if (!location) {
            Alert.alert('Location Required', 'Please pinpoint the location on the map.');
            return;
        }



        // Show Agent Disclosure Alert
        if (ownershipType === 'agent') {
            Alert.alert(
                'Agent Declaration',
                'By proceeding, you confirm that your RERA ID is valid and active. False declarations may attract penalties under RERA Act, 2016.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'I Confirm', onPress: () => { setIsReviewingNewChanges(true); setViewMode('listing_review'); } }
                ]
            );
            return;
        }

        setIsReviewingNewChanges(true);
        setViewMode('listing_review');
    };

    const handleFinalSubmit = async () => {
        setIsSubmitting(true);
        try {
            const { data: userData, error: userError } = await supabase.auth.getUser();
            if (userError || !userData.user) throw new Error('User not found');

            // Generate a temporary ID for the folder structure or use existing if editing
            const propertyId = initialData?.id || Math.random().toString(36).substring(7);

            // 1. Upload Images to Storage
            const uploadPromises = images.map((uri, index) =>
                uploadImage(uri, userData.user.id, propertyId, index)
            );

            const publicUrls = await Promise.all(uploadPromises);

            // 2. Insert or Update Record in DB
            const propertyPayload = {
                seller_id: userData.user.id,
                property_name: propertyName,
                property_type: propertyType,
                transaction_type: transactionType,
                bhk: selectedBHK,
                area_value: parseFloat(areaValue),
                area_unit: areaUnit,
                price: parseFloat(priceValue),
                is_negotiable: isNegotiable,
                deposit: depositValue ? parseFloat(depositValue) : null,
                address: address,
                location: location,
                amenities: selectedAmenities,
                images: publicUrls,
                plot_number: plotNumber,
                description: description,
                furnishing_status: furnishingStatus,
                floor_number: floorNumber,
                total_floors: totalFloors,
                parking: parking,
                facing: facing,
                available_from: availableFrom,
                maintenance_amount: maintenanceAmount ? parseFloat(maintenanceAmount) : null,
                is_maintenance_included: isMaintenanceIncluded,
                is_urgent: isUrgent,
                is_agent: ownershipType === 'agent',
                rera_registration_number: ownershipType === 'agent' ? reraId : null,
                has_lift: hasLift,
                property_age: propertyAge ? parseInt(propertyAge) : 0,
                total_stories: totalStories ? parseInt(totalStories) : 1
            };

            let error;
            if (initialData?.id) {
                const { error: updateError } = await supabase
                    .from('properties')
                    .update(propertyPayload)
                    .eq('id', initialData.id);
                error = updateError;
            } else {
                const { error: insertError } = await supabase
                    .from('properties')
                    .insert(propertyPayload);
                error = insertError;
            }

            if (error) throw error;

            Alert.alert('Success!', initialData?.id ? 'Your property details have been updated.' : 'Your property is now live on Ashraye.');
            onSuccess();
        } catch (err: any) {
            console.error('Submission error:', err);
            Alert.alert('Error', err.message || 'Failed to save property. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (viewMode === 'map') {
        return (
            <MapPickerView
                onBack={() => setViewMode('form')}
                onConfirm={handleConfirmLocation}
                initialLocation={location}
            />
        );
    }

    if (viewMode === 'listing_review') {
        return renderListingReview();
    }

    if (viewMode === 'amenities') {
        return (
            <AmenitiesPickerView
                onBack={() => setViewMode('form')}
                onSave={handleSaveAmenities}
                initialSelected={selectedAmenities}
            />
        );
    }

    if (viewMode === 'availability_picker') {
        return (
            <AvailabilityPickerView
                onBack={() => setViewMode('form')}
                onSave={handleSaveAvailability}
                initialValue={availableFrom}
            />
        );
    }

    if (viewMode === 'images_view') {
        const filledCount = tempImages.filter(img => img !== null).length;

        return (
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="dark-content" />
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => setViewMode('form')}>
                        <ChevronLeft size={28} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Review Photos</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={styles.reviewScroll} showsVerticalScrollIndicator={false}>
                    <View style={styles.reviewTextSection}>
                        <Text style={styles.reviewCountText}>{filledCount} / 15 Photos</Text>
                        <Text style={styles.reviewSubtitleText}>
                            {filledCount < 8 ? `Add ${8 - filledCount} more for the minimum` : 'Looking good!'}
                        </Text>
                    </View>

                    <View style={styles.reviewGrid}>
                        {tempImages.map((uri, index) => (
                            <View key={index} style={styles.reviewImageWrapper}>
                                {uri ? (
                                    <>
                                        <Image source={{ uri }} style={styles.reviewImage} />
                                        <TouchableOpacity
                                            style={styles.removeBadge}
                                            onPress={() => removeTempImage(index)}
                                            activeOpacity={0.8}
                                        >
                                            <X size={14} color="#FFFFFF" strokeWidth={3} />
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <TouchableOpacity
                                        style={styles.emptySlot}
                                        onPress={() => pickImages(index)}
                                        activeOpacity={0.6}
                                    >
                                        <Plus size={24} color="#94A3B8" strokeWidth={1.5} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        ))}
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    <TouchableOpacity
                        style={styles.saveButtonContainer}
                        onPress={handleSaveImages}
                        disabled={filledCount < 8}
                        activeOpacity={0.8}
                    >
                        {filledCount < 8 ? (
                            <View style={[styles.saveButton, styles.saveButtonDisabled]}>
                                <Text style={styles.saveButtonText}>Save and Continue</Text>
                            </View>
                        ) : (
                            <LinearGradient
                                colors={['#0EA5E9', '#2563EB']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.saveButton}
                            >
                                <Text style={styles.saveButtonText}>Save and Continue</Text>
                            </LinearGradient>
                        )}
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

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
                </View>
                <View style={{ width: 44 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} // Adjust if header overlaps
            >
                <ScrollView
                    ref={scrollViewRef}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    onScroll={(e) => {
                        if (viewMode === 'form') {
                            setScrollOffset(e.nativeEvent.contentOffset.y);
                        }
                    }}
                    scrollEventThrottle={16}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={styles.sectionHeading}>Add images of your property</Text>

                    <TouchableOpacity
                        style={[
                            styles.uploadPlaceholder,
                            isImageStepComplete && styles.uploadPlaceholderComplete
                        ]}
                        activeOpacity={0.7}
                        onPress={isImageStepComplete ? handleEditImages : () => pickImages()}
                    >
                        {!isImageStepComplete ? (
                            <>
                                {/* Tilted Images Effect */}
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
                                    <Text style={styles.uploadSubText}>At least 8 images required (Max 15)</Text>
                                </View>
                            </>
                        ) : (
                            /* Success State */
                            <View style={styles.successContainer}>
                                <View style={styles.collageContainer}>
                                    {images.slice(0, 4).map((uri, i) => (
                                        <Image
                                            key={i}
                                            source={{ uri }}
                                            style={[
                                                styles.collageImage,
                                                i === 3 && images.length > 4 && styles.collageImageOverlay
                                            ]}
                                        />
                                    ))}
                                    {images.length > 4 && (
                                        <View style={styles.moreImagesCounter}>
                                            <Text style={styles.moreImagesText}>+{images.length - 3}</Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.successInfo}>
                                    <View style={styles.successRow}>
                                        <Text style={styles.successTitle}>Images Uploaded</Text>
                                        <CheckCircle2 size={20} color="#10B981" />
                                    </View>
                                    <Text style={styles.successSubtitle}>Tap to manage your {images.length} photos</Text>
                                </View>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Property Name Section */}
                    <View style={styles.nameSection}>
                        <Text style={styles.sectionHeading}>What should we call your property?</Text>
                        <View style={[
                            styles.unifiedInputWrapper,
                            isInputFocused && styles.inputWrapperFocused
                        ]}>
                            <Home size={20} color={isInputFocused ? "#0EA5E9" : "#94A3B8"} />
                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. Skyline Apartments, Plot 420"
                                placeholderTextColor="#94A3B8"
                                value={propertyName}
                                onChangeText={(text) => setPropertyName(text.slice(0, 50))}
                                onFocus={() => setIsInputFocused(true)}
                                onBlur={() => setIsInputFocused(false)}
                            />
                            <Text style={styles.charCounter}>{propertyName.length}/50</Text>
                        </View>
                    </View>

                    {/* Transaction Type Section */}
                    <View style={styles.transactionSection}>
                        <Text style={styles.sectionHeading}>What's your plan for this property?</Text>
                        <View style={styles.transactionContainer}>
                            <TouchableOpacity
                                style={[styles.transactionButton, transactionType === 'sell' && styles.transactionButtonActive]}
                                onPress={() => setTransactionType('sell')}
                            >
                                <Text style={[styles.transactionText, transactionType === 'sell' && styles.transactionTextActive]}>I want to Sell</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.transactionButton, transactionType === 'rent' && styles.transactionButtonActive]}
                                onPress={() => setTransactionType('rent')}
                            >
                                <Text style={[styles.transactionText, transactionType === 'rent' && styles.transactionTextActive]}>I want to Rent</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Property Type Section */}
                    <View style={styles.typeSection}>
                        <Text style={styles.sectionHeading}>What type of property is this?</Text>
                        <View style={styles.chipContainer}>
                            {propertyTypes.map((type) => {
                                const isSelected = propertyType === type;
                                return (
                                    <TouchableOpacity
                                        key={type}
                                        style={[
                                            styles.chip,
                                            isSelected && styles.chipSelected
                                        ]}
                                        onPress={() => setPropertyType(type)}
                                        activeOpacity={0.7}
                                    >
                                        {isSelected ? (
                                            <LinearGradient
                                                colors={['#0EA5E9', '#2563EB']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 0 }}
                                                style={styles.chipGradient}
                                            >
                                                <Text style={styles.chipTextSelected}>{type}</Text>
                                            </LinearGradient>
                                        ) : (
                                            <Text style={styles.chipText}>{type}</Text>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* Configuration Section (BHK) - Only for residential */}
                    {propertyType && ['Apartment', 'House', 'Villa'].includes(propertyType) && (
                        <View style={styles.configSection}>
                            <Text style={styles.sectionHeading}>How many bedrooms does it have?</Text>
                            <View style={styles.chipContainer}>
                                {bhkOptions.map((bhk) => {
                                    const isSelected = selectedBHK === bhk;
                                    return (
                                        <TouchableOpacity
                                            key={bhk}
                                            style={[styles.chip, isSelected && styles.chipSelected]}
                                            onPress={() => setSelectedBHK(isSelected ? null : bhk)}
                                            activeOpacity={0.7}
                                        >
                                            {isSelected ? (
                                                <LinearGradient
                                                    colors={['#0EA5E9', '#2563EB']}
                                                    start={{ x: 0, y: 0 }}
                                                    end={{ x: 1, y: 0 }}
                                                    style={styles.chipGradient}
                                                >
                                                    <Text style={styles.chipTextSelected}>{bhk}</Text>
                                                </LinearGradient>
                                            ) : (
                                                <Text style={styles.chipText}>{bhk}</Text>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>
                    )}

                    {/* Area Section */}
                    <View style={styles.areaSection}>
                        <Text style={styles.sectionHeading}>What is the size of your property?</Text>
                        <View style={[
                            styles.unifiedInputWrapper,
                            isAreaFocused && styles.inputWrapperFocused
                        ]}>
                            <TextInput
                                style={styles.areaInputSleek}
                                placeholder="0.00"
                                placeholderTextColor="#94A3B8"
                                keyboardType="numeric"
                                value={areaValue}
                                onChangeText={setAreaValue}
                                onFocus={() => setIsAreaFocused(true)}
                                onBlur={() => setIsAreaFocused(false)}
                            />
                            <View style={styles.verticalDivider} />
                            <TouchableOpacity
                                style={styles.unitSelectorInline}
                                activeOpacity={0.7}
                                onPress={() => setShowUnitPicker(true)}
                            >
                                <Text style={styles.unitTextInline}>{areaUnit}</Text>
                                <ChevronDown size={14} color="#0EA5E9" strokeWidth={2.5} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Unit Picker Modal */}
                    <Modal
                        visible={showUnitPicker}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={() => setShowUnitPicker(false)}
                    >
                        <TouchableOpacity
                            style={styles.modalOverlay}
                            activeOpacity={1}
                            onPress={() => setShowUnitPicker(false)}
                        >
                            <View style={styles.unitMenu}>
                                {areaUnits.map((unit) => (
                                    <TouchableOpacity
                                        key={unit}
                                        style={styles.unitOption}
                                        onPress={() => {
                                            setAreaUnit(unit);
                                            setShowUnitPicker(false);
                                        }}
                                    >
                                        <Text style={[
                                            styles.unitOptionText,
                                            areaUnit === unit && styles.unitOptionTextActive
                                        ]}>{unit}</Text>
                                        {areaUnit === unit && <CheckCircle2 size={16} color="#0EA5E9" />}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </TouchableOpacity>
                    </Modal>

                    {/* Price Section */}
                    <View style={styles.priceSection}>
                        <Text style={styles.sectionHeading}>
                            {transactionType === 'sell' ? 'What is your asking price?' : 'What is the monthly rent?'}
                        </Text>
                        <View style={[
                            styles.unifiedInputWrapper,
                            isPriceFocused && styles.inputWrapperFocused
                        ]}>
                            <View style={styles.currencyPrefixContainer}>
                                <Text style={styles.currencyPrefix}>₹</Text>
                            </View>
                            <View style={styles.verticalDivider} />
                            <TextInput
                                style={styles.priceInput}
                                placeholder="0.00"
                                placeholderTextColor="#94A3B8"
                                keyboardType="numeric"
                                value={priceValue}
                                onChangeText={setPriceValue}
                                onFocus={() => setIsPriceFocused(true)}
                                onBlur={() => {
                                    setIsPriceFocused(false);
                                    if (priceValue) {
                                        // User requested comprehensive validation to avoid wasted calls
                                        // We now require Type, Area, and Location to be present
                                        if (address && propertyType && areaValue) {
                                            setIsAnalyzingPrice(true);

                                            // Construct full details object
                                            const details = {
                                                type: propertyType,
                                                bhk: selectedBHK || 'Proeprty',
                                                area: `${areaValue} ${areaUnit}`,
                                                price: parseFloat(priceValue),
                                                location: address,
                                                amenities: selectedAmenities,
                                                furnishing: furnishingStatus || 'Not specified',
                                                floor: floorNumber ? `${floorNumber} of ${totalFloors}` : 'Not specified',
                                                facing: facing || 'Not specified',
                                                parking: parking || 'Not specified',
                                                transactionType: transactionType
                                            };

                                            geminiService.validateListingPrice(details)
                                                .then(res => {
                                                    if (res) setPriceWarning(res);
                                                })
                                                .finally(() => setIsAnalyzingPrice(false));
                                        } else if (!address) {
                                            Alert.alert("AI Price Check Paused", "Please select a location on the map to get AI pricing advice.");
                                        } else {
                                            // Silently skip if type/area are missing, or arguably prompt them?
                                            // User said "waste a lot of calls", so skipping without data is better.
                                            // But let's give a subtle hint if they want the advice.
                                            console.log("Skipping AI price check: Validation requires Type and Area.");
                                        }
                                    }
                                }}
                            />
                        </View>

                        {/* AI Price Warning */}
                        {isAnalyzingPrice && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                                <ActivityIndicator size="small" color="#0EA5E9" />
                                <Text style={{ marginLeft: 8, color: '#64748B', fontSize: 12 }}>AI is checking market value...</Text>
                            </View>
                        )}
                        {priceWarning && (
                            <View style={{
                                backgroundColor: priceWarning.status === 'High' ? '#FEF2F2' : (priceWarning.status === 'Low' ? '#FFFBEB' : '#F0FDF4'),
                                padding: 12, borderRadius: 12, marginTop: 12, borderWidth: 1,
                                borderColor: priceWarning.status === 'High' ? '#FECACA' : (priceWarning.status === 'Low' ? '#FDE68A' : '#BBF7D0'),
                                flexDirection: 'row', gap: 10
                            }}>
                                <Info size={20} color={priceWarning.status === 'High' ? '#EF4444' : (priceWarning.status === 'Low' ? '#F59E0B' : '#10B981')} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontWeight: '700', color: priceWarning.status === 'High' ? '#B91C1C' : (priceWarning.status === 'Low' ? '#B45309' : '#15803D'), marginBottom: 2 }}>
                                        Price seems {priceWarning.status}
                                    </Text>
                                    <Text style={{ fontSize: 12, color: '#334155' }}>{priceWarning.message}</Text>
                                </View>
                            </View>
                        )}

                        {priceValue.length > 3 && (
                            <Text style={styles.priceHelperText}>
                                {(() => {
                                    const num = parseInt(priceValue);
                                    if (isNaN(num)) return '';
                                    let formatted = '';
                                    if (num >= 10000000) formatted = `₹ ${(num / 10000000).toFixed(2)} Crores`;
                                    else if (num >= 100000) formatted = `₹ ${(num / 100000).toFixed(2)} Lakhs`;
                                    else formatted = `₹ ${num.toLocaleString('en-IN')}`;

                                    return transactionType === 'rent' ? `${formatted} /month` : formatted;
                                })()}
                            </Text>
                        )}

                        <View
                            style={[styles.negotiableToggle, isNegotiable && styles.negotiableToggleActive]}
                        >
                            <Text style={[styles.negotiableText, isNegotiable && styles.negotiableTextActive]}>
                                {transactionType === 'sell' ? 'Price is Negotiable' : 'Rent is Negotiable'}
                            </Text>
                            <Switch
                                trackColor={{ false: '#E2E8F0', true: '#BBF7D0' }}
                                thumbColor={isNegotiable ? '#10B981' : '#F1F5F9'}
                                ios_backgroundColor="#E2E8F0"
                                onValueChange={(value) => setIsNegotiable(value)}
                                value={isNegotiable}
                            />
                        </View>
                    </View>

                    {/* Security Deposit Section (Rent Only) */}
                    {transactionType === 'rent' && (
                        <View style={styles.depositSection}>
                            <Text style={styles.sectionHeading}>What is the security deposit?</Text>
                            <View style={[
                                styles.unifiedInputWrapper,
                                isDepositFocused && styles.inputWrapperFocused
                            ]}>
                                <View style={styles.currencyPrefixContainer}>
                                    <Text style={styles.currencyPrefix}>₹</Text>
                                </View>
                                <View style={styles.verticalDivider} />
                                <TextInput
                                    style={styles.priceInput}
                                    placeholder="0.00"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={depositValue}
                                    onChangeText={setDepositValue}
                                    onFocus={() => setIsDepositFocused(true)}
                                    onBlur={() => setIsDepositFocused(false)}
                                />
                            </View>
                            {depositValue.length > 0 && priceValue.length > 0 && (
                                <Text style={styles.depositHelperText}>
                                    {(() => {
                                        const deposit = parseInt(depositValue);
                                        const rent = parseInt(priceValue);
                                        if (isNaN(deposit) || isNaN(rent) || rent === 0) return '';
                                        const months = (deposit / rent).toFixed(1);
                                        return `Equivalent to ${months} months rent`;
                                    })()}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Location Section */}
                    <View style={styles.locationSection}>
                        <Text style={styles.sectionHeading}>Where is it located?</Text>
                        <TouchableOpacity
                            style={styles.locationCard}
                            activeOpacity={0.8}
                            onPress={() => setViewMode('map')}
                        >
                            <View style={styles.mapCircle}>
                                <MapPin size={24} color="#0EA5E9" />
                            </View>
                            <View style={styles.locationTextGroup}>
                                <Text style={styles.locationMainText}>
                                    {address || 'Pinpoint on Map'}
                                </Text>
                                <Text style={styles.locationSubText}>
                                    {location ? 'Location coordinates saved' : 'Tap to select the exact location'}
                                </Text>
                            </View>
                            <ChevronRight size={20} color="#94A3B8" />
                        </TouchableOpacity>
                    </View>



                    {/* Amenities Section - Hide for Plot */}
                    {propertyType && propertyType !== 'Plot' && (
                        <View style={styles.amenitiesSection}>
                            <Text style={styles.sectionHeading}>Property Amenities</Text>
                            <TouchableOpacity
                                style={styles.amenitiesCard}
                                activeOpacity={0.8}
                                onPress={() => setViewMode('amenities')}
                            >
                                <View style={styles.amenitiesIconCircle}>
                                    <Sparkles size={24} color="#8B5CF6" />
                                </View>
                                <View style={styles.amenitiesTextGroup}>
                                    <Text style={styles.amenitiesMainText}>
                                        {selectedAmenities.length > 0
                                            ? `${selectedAmenities.length} Amenities Selected`
                                            : 'Add Property Features'}
                                    </Text>
                                    <Text style={styles.amenitiesSubText}>
                                        {selectedAmenities.length > 0
                                            ? 'Tap to manage features'
                                            : 'Tap to add gym, pool, security, etc.'}
                                    </Text>
                                </View>
                                <ChevronRight size={20} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Description Section - Show for all */}
                    <View style={styles.descriptionSection}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>Description</Text>
                            <TouchableOpacity
                                style={{
                                    flexDirection: 'row', alignItems: 'center', gap: 6,
                                    backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
                                    borderWidth: 1, borderColor: '#BFDBFE'
                                }}
                                onPress={async () => {
                                    if (!propertyName || !priceValue || !address) {
                                        Alert.alert("More Info Needed", "Please fill in Name, Price and Address first.");
                                        return;
                                    }
                                    setIsMagicWriting(true);
                                    const desc = await geminiService.generateListingDescription({
                                        type: propertyType,
                                        bhk: selectedBHK,
                                        area: `${areaValue} ${areaUnit}`,
                                        location: address,
                                        amenities: selectedAmenities,
                                        propertyAge,
                                        hasLift
                                    });
                                    if (desc) setDescription(desc);
                                    setIsMagicWriting(false);
                                }}
                            >
                                {isMagicWriting ? <ActivityIndicator size="small" color="#2563EB" /> : <Sparkles size={14} color="#2563EB" />}
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563EB' }}>
                                    {isMagicWriting ? 'Writing...' : 'AI Magic Write'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        <View style={[
                            styles.textAreaWrapper,
                            isDescriptionFocused && styles.inputWrapperFocused
                        ]}>
                            <AlignLeft size={20} color={isDescriptionFocused ? "#0EA5E9" : "#94A3B8"} style={styles.textAreaIcon} />
                            <TextInput
                                style={styles.textArea}
                                placeholder="Describe features, neighborhood highlights, why you're selling, etc."
                                placeholderTextColor="#94A3B8"
                                multiline
                                numberOfLines={4}
                                value={description}
                                onChangeText={(text) => setDescription(text.slice(0, 500))}
                                onFocus={() => setIsDescriptionFocused(true)}
                                onBlur={() => setIsDescriptionFocused(false)}
                                textAlignVertical="top"
                            />
                            <Text style={styles.textAreaCharCounter}>{description.length}/500</Text>
                        </View>
                    </View>

                    {/* Property Age Section - Only for Buildings */}
                    {propertyType && propertyType !== 'Plot' && (
                        <View style={styles.ageSection}>
                            <Text style={styles.sectionHeading}>How old is this building?</Text>
                            <View style={[
                                styles.unifiedInputWrapper,
                                isAgeFocused && styles.inputWrapperFocused
                            ]}>
                                <Calendar size={20} color={isAgeFocused ? "#0EA5E9" : "#94A3B8"} />
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Enter age in years (e.g. 5, 25)"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={propertyAge}
                                    onChangeText={setPropertyAge}
                                    onFocus={() => setIsAgeFocused(true)}
                                    onBlur={() => setIsAgeFocused(false)}
                                />
                                <Text style={styles.pmpRow}>Years Old</Text>
                            </View>
                        </View>
                    )}

                    {/* Furnishing Status - Hide for Plot */}
                    {propertyType && propertyType !== 'Plot' && (
                        <View style={styles.furnishingSection}>
                            <Text style={styles.sectionHeading}>How is the property furnished?</Text>
                            <View style={styles.chipContainer}>
                                {furnishingOptions.map((option) => {
                                    const isSelected = furnishingStatus === option;
                                    return (
                                        <TouchableOpacity
                                            key={option}
                                            style={[styles.smallChip, isSelected && styles.chipSelected]}
                                            onPress={() => setFurnishingStatus(isSelected ? null : option)}
                                        >
                                            {isSelected ? (
                                                <LinearGradient
                                                    colors={['#0EA5E9', '#2563EB']}
                                                    start={{ x: 0, y: 0 }}
                                                    end={{ x: 1, y: 0 }}
                                                    style={styles.chipGradient}
                                                >
                                                    <Text style={styles.chipTextSelected}>{option}</Text>
                                                </LinearGradient>
                                            ) : (
                                                <Text style={styles.chipText}>{option}</Text>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>
                    )}

                    {/* Floor & Lift Details - Specific Logic */}
                    {propertyType === 'Apartment' && (
                        <View style={styles.floorSection}>
                            <Text style={styles.sectionHeading}>Floor & Lift Details</Text>
                            <View style={styles.dualInputRow}>
                                <View style={[styles.dualInputWrapper, isFloorFocused && styles.inputWrapperFocused]}>
                                    <Layers size={18} color={isFloorFocused ? "#0EA5E9" : "#94A3B8"} />
                                    <TextInput
                                        style={styles.dualInput}
                                        placeholder="Floor No."
                                        placeholderTextColor="#94A3B8"
                                        keyboardType="numeric"
                                        value={floorNumber}
                                        onChangeText={setFloorNumber}
                                        onFocus={() => setIsFloorFocused(true)}
                                        onBlur={() => setIsFloorFocused(false)}
                                    />
                                </View>
                                <View style={[styles.dualInputWrapper, isTotalFloorsFocused && styles.inputWrapperFocused]}>
                                    <Building2 size={18} color={isTotalFloorsFocused ? "#0EA5E9" : "#94A3B8"} />
                                    <TextInput
                                        style={styles.dualInput}
                                        placeholder="Total Floors"
                                        placeholderTextColor="#94A3B8"
                                        keyboardType="numeric"
                                        value={totalFloors}
                                        onChangeText={setTotalFloors}
                                        onFocus={() => setIsTotalFloorsFocused(true)}
                                        onBlur={() => setIsTotalFloorsFocused(false)}
                                    />
                                </View>
                            </View>

                            {/* Lift Toggle - Only for Apartments */}
                            <View style={[styles.negotiableToggle, hasLift && styles.negotiableToggleActive, { marginTop: 12 }]}>
                                <Text style={[styles.negotiableText, hasLift && styles.negotiableTextActive]}>
                                    Is there a functional Lift?
                                </Text>
                                <Switch
                                    trackColor={{ false: '#E2E8F0', true: '#BBF7D0' }}
                                    thumbColor={hasLift ? '#10B981' : '#F1F5F9'}
                                    onValueChange={setHasLift}
                                    value={hasLift}
                                />
                            </View>
                        </View>
                    )}

                    {/* Storeys - Only for Houses/Villas */}
                    {(propertyType === 'House' || propertyType === 'Villa') && (
                        <View style={styles.storiesSection}>
                            <Text style={styles.sectionHeading}>House Statistics</Text>
                            <View style={[styles.unifiedInputWrapper, isStoriesFocused && styles.inputWrapperFocused]}>
                                <Layers size={18} color={isStoriesFocused ? "#0EA5E9" : "#94A3B8"} />
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Number of Storeys (e.g. 2, 3)"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={totalStories}
                                    onChangeText={setTotalStories}
                                    onFocus={() => setIsStoriesFocused(true)}
                                    onBlur={() => setIsStoriesFocused(false)}
                                />
                            </View>
                        </View>
                    )}

                    {/* Facing - Hide for Plot */}
                    {propertyType && propertyType !== 'Plot' && (
                        <View style={styles.facingSection}>
                            <Text style={styles.sectionHeading}>Which direction does it face?</Text>
                            <View style={styles.chipContainerWrap}>
                                {facingOptions.map((option) => (
                                    <TouchableOpacity
                                        key={option}
                                        style={[styles.categoryChip, facing === option && styles.chipSelected]}
                                        onPress={() => setFacing(facing === option ? null : option)}
                                    >
                                        {facing === option ? (
                                            <LinearGradient
                                                colors={['#0EA5E9', '#2563EB']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 0 }}
                                                style={styles.chipGradientSmall}
                                            >
                                                <Text style={styles.chipTextSelectedSmall}>{option}</Text>
                                            </LinearGradient>
                                        ) : (
                                            <Text style={styles.chipTextSmall}>{option}</Text>
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Parking & Availability */}
                    <View style={styles.stackedSection}>
                        {propertyType && propertyType !== 'Plot' && (
                            <View style={styles.parkingSubSection}>
                                <Text style={styles.sectionHeading}>Parking</Text>
                                <View style={styles.chipContainerWrap}>
                                    {parkingOptions.map((option) => (
                                        <TouchableOpacity
                                            key={option}
                                            style={[styles.smallChip, parking === option && styles.chipSelected]}
                                            onPress={() => setParking(parking === option ? null : option)}
                                        >
                                            {parking === option ? (
                                                <LinearGradient
                                                    colors={['#0EA5E9', '#2563EB']}
                                                    start={{ x: 0, y: 0 }}
                                                    end={{ x: 1, y: 0 }}
                                                    style={styles.chipGradientSmall}
                                                >
                                                    <Text style={styles.chipTextSelectedSmall}>{option}</Text>
                                                </LinearGradient>
                                            ) : (
                                                <Text style={styles.chipTextSmall}>{option}</Text>
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        <View style={styles.availabilitySubSection}>
                            <Text style={styles.sectionHeading}>Availability</Text>
                            <TouchableOpacity
                                style={styles.unifiedInputWrapper}
                                onPress={() => navigateToSubScreen('availability_picker')}
                            >
                                <Calendar size={18} color="#94A3B8" />
                                <Text style={[styles.textInput, !availableFrom && { color: '#94A3B8' }]}>
                                    {availableFrom || 'Select timeline...'}
                                </Text>
                                <ChevronRight size={18} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Maintenance Section - Hide for Plot */}
                    {propertyType && propertyType !== 'Plot' && (
                        <View style={styles.maintenanceSection}>
                            <Text style={styles.sectionHeading}>Maintenance Charges</Text>
                            <View style={[styles.maintenanceMainRow, isMaintenanceIncluded && styles.maintenanceIncludedActive]}>
                                <Text style={[styles.maintenanceIncludedText, isMaintenanceIncluded && styles.maintenanceIncludedTextActive]}>Included in Price</Text>
                                <Switch
                                    trackColor={{ false: '#E2E8F0', true: '#BBF7D0' }}
                                    thumbColor={isMaintenanceIncluded ? '#10B981' : '#F1F5F9'}
                                    onValueChange={setIsMaintenanceIncluded}
                                    value={isMaintenanceIncluded}
                                />
                            </View>

                            {!isMaintenanceIncluded && (
                                <View style={[styles.unifiedInputWrapper, isMaintenanceFocused && styles.inputWrapperFocused, { marginTop: 12 }]}>
                                    <View style={styles.currencyPrefixContainer}>
                                        <Text style={styles.currencyPrefix}>₹</Text>
                                    </View>
                                    <View style={styles.verticalDivider} />
                                    <TextInput
                                        style={styles.priceInput}
                                        placeholder="Maintenance Amt"
                                        placeholderTextColor="#94A3B8"
                                        keyboardType="numeric"
                                        value={maintenanceAmount}
                                        onChangeText={setMaintenanceAmount}
                                        onFocus={() => setIsMaintenanceFocused(true)}
                                        onBlur={() => setIsMaintenanceFocused(false)}
                                    />
                                    <Text style={styles.pmpRow}>/mo</Text>
                                </View>
                            )}
                        </View>
                    )}

                    {/* Ownership Section - Moved Bottom */}
                    <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                        <Text style={styles.sectionTitle}>Ownership</Text>
                        <Text style={styles.sectionRequired}>*</Text>
                    </View>

                    <View style={styles.ownershipContainer}>
                        <TouchableOpacity
                            style={[styles.ownershipOption, ownershipType === 'owner' && styles.ownershipOptionActive]}
                            onPress={() => setOwnershipType('owner')}
                        >
                            <User size={20} color={ownershipType === 'owner' ? '#0EA5E9' : '#64748B'} />
                            <Text style={[styles.ownershipText, ownershipType === 'owner' && styles.ownershipTextActive]}>I am Owner</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.ownershipOption, ownershipType === 'agent' && styles.ownershipOptionActive]}
                            onPress={() => setOwnershipType('agent')}
                        >
                            <Building2 size={20} color={ownershipType === 'agent' ? '#0EA5E9' : '#64748B'} />
                            <Text style={[styles.ownershipText, ownershipType === 'agent' && styles.ownershipTextActive]}>I am Agent</Text>
                        </TouchableOpacity>
                    </View>

                    {ownershipType === 'agent' && (
                        <View style={styles.reraInputContainer}>
                            <View style={styles.reraHeader}>
                                <Text style={styles.label}>RERA Registration ID</Text>
                                <View style={styles.badgeRequired}>
                                    <Text style={styles.badgeText}>REQUIRED</Text>
                                </View>
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. A51900001234"
                                placeholderTextColor="#94A3B8"
                                value={reraId}
                                onChangeText={setReraId}
                            />
                            <View style={styles.reraInfoBox}>
                                <Info size={14} color="#64748B" />
                                <Text style={styles.reraInfoText}>
                                    Mandatory under RERA Act, 2016 for all agents.
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* Performance Booster: Urgent Listing */}
                    <TouchableOpacity
                        style={[styles.urgentCard, isUrgent && styles.urgentCardActive]}
                        activeOpacity={0.9}
                        onPress={() => setIsUrgent(!isUrgent)}
                    >
                        <View style={[styles.urgentIconCircle, isUrgent && styles.urgentIconCircleActive]}>
                            <Zap size={24} color={isUrgent ? "#FFFFFF" : "#F59E0B"} fill={isUrgent ? "#FFFFFF" : "transparent"} />
                        </View>
                        <View style={styles.urgentTextContent}>
                            <Text style={styles.urgentTitle}>Mark Listing as Urgent</Text>
                            <Text style={styles.urgentSubtitle}>Signals to buyers that you want to close quickly</Text>
                        </View>
                        <View style={[styles.urgentCheckbox, isUrgent && styles.urgentCheckboxActive]}>
                            {isUrgent && <CheckCircle2 size={16} color="#FFFFFF" />}
                        </View>
                    </TouchableOpacity>

                    <View style={styles.formContainer} />
                </ScrollView>
                {/* Sticky Submission Footer */}
                {!isKeyboardVisible && (
                    <View style={[styles.formFooter, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]}>
                        <TouchableOpacity
                            style={styles.submitButtonContainer}
                            onPress={handleSubmit}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={['#0EA5E9', '#2563EB']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.submitButton}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Text style={styles.submitButtonText}>Review & List Property</Text>
                                        <Sparkles size={20} color="#FFFFFF" />
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                )}
            </KeyboardAvoidingView>
        </SafeAreaView >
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
    uploadPlaceholderComplete: {
        borderStyle: 'solid',
        borderColor: '#10B981',
        backgroundColor: '#F0FDF4',
        padding: 12,
        height: 100,
        flexDirection: 'row',
        justifyContent: 'flex-start',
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
    successContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    collageContainer: {
        width: 76,
        height: 76,
        borderRadius: 14,
        overflow: 'hidden',
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: '#E2E8F0',
    },
    collageImage: {
        width: '50%',
        height: '50%',
        borderWidth: 0.5,
        borderColor: '#FFFFFF',
    },
    collageImageOverlay: {
        opacity: 0.6,
    },
    moreImagesCounter: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: '50%',
        height: '50%',
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    moreImagesText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
    },
    successInfo: {
        flex: 1,
    },
    successRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    successTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#065F46',
    },
    successSubtitle: {
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#059669',
        marginTop: 2,
    },
    reviewScroll: {
        padding: 24,
    },
    reviewTextSection: {
        marginBottom: 24,
    },
    reviewCountText: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    reviewSubtitleText: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        marginTop: 4,
    },
    reviewGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: GRID_SPACING,
        paddingBottom: 40,
    },
    reviewImageWrapper: {
        width: REVIEW_IMAGE_SIZE,
        height: REVIEW_IMAGE_SIZE,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    reviewImage: {
        width: '100%',
        height: '100%',
    },
    emptySlot: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderStyle: 'dashed',
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
    },
    removeBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(225, 29, 72, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
    },
    footer: {
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 45,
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
    saveButtonDisabled: {
        backgroundColor: '#94A3B8',
    },
    reviewConfirmButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
    },
    // RERA Styles
    ownershipContainer: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 4,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    ownershipOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
    },
    ownershipOptionActive: {
        backgroundColor: '#F0F9FF',
        borderWidth: 1,
        borderColor: '#0EA5E9',
    },
    ownershipText: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#64748B',
    },
    ownershipTextActive: {
        color: '#0EA5E9',
    },
    reraInputContainer: {
        marginTop: 5,
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    reraHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    badgeRequired: {
        backgroundColor: '#FFE4E6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    badgeText: {
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
        color: '#E11D48',
    },
    reraInfoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        gap: 6,
    },
    reraInfoText: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
        flex: 1,
    },
    nameSection: {
        marginTop: 32,
    },
    typeSection: {
        marginTop: 32,
    },
    transactionSection: {
        marginTop: 32,
    },
    transactionContainer: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
        padding: 4,
        gap: 4,
    },
    transactionButton: {
        flex: 1,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    transactionButtonActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    transactionText: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    transactionTextActive: {
        color: '#1E293B',
        fontFamily: 'Poppins_600SemiBold',
    },
    configSection: {
        marginTop: 32,
    },
    areaSection: {
        marginTop: 32,
    },
    areaInputContainer: {
        flexDirection: 'row',
        gap: 12,
        height: 60,
    },
    areaInputWrapper: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    areaInputWrapperFocused: {
        borderColor: '#0EA5E9',
    },

    unitSelector: {
        width: 100,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    unitMenu: {
        width: width * 0.7,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    unitOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderRadius: 16,
    },
    unitOptionText: {
        fontSize: 16,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    unitOptionTextActive: {
        color: '#1E293B',
        fontFamily: 'Poppins_700Bold',
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'nowrap',
        gap: 8,
        justifyContent: 'space-between',
    },
    chip: {
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    chipSelected: {
        borderColor: 'transparent',
        shadowColor: '#F43F5E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    chipGradient: {
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    chipText: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 13,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    chipTextSelected: {
        fontSize: 14,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },

    unifiedInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        paddingLeft: 16,
        height: 54, // Unified and sleeker
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    verticalDivider: {
        width: 1.5,
        height: 24,
        backgroundColor: '#F1F5F9',
        marginHorizontal: 4,
    },
    unitSelectorInline: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        height: '100%',
        gap: 6,
    },
    areaInputSleek: {
        flex: 1,
        fontSize: 18,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        textAlignVertical: 'center',
        paddingVertical: 0,
        paddingTop: 4, // Deepened nudge down
    },
    unitTextInline: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    priceSection: {
        marginTop: 32,
    },
    depositSection: {
        marginTop: 32,
    },
    depositHelperText: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#8B5CF6', // Different color (Purple) to distinguish from rent
        marginTop: 8,
        marginLeft: 4,
    },
    locationSection: {
        marginTop: 32,
    },
    amenitiesSection: {
        marginTop: 32,
        marginBottom: 32,
    },
    amenitiesCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    amenitiesIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F5F3FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    amenitiesTextGroup: {
        flex: 1,
        marginLeft: 16,
    },
    amenitiesMainText: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    amenitiesSubText: {
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        marginTop: 2,
    },
    locationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    mapCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F0F9FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationTextGroup: {
        flex: 1,
        marginLeft: 16,
    },
    locationMainText: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    locationSubText: {
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
        marginTop: 2,
    },
    currencyPrefixContainer: {
        width: 50,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    currencyPrefix: {
        fontSize: 22,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        includeFontPadding: false,
        textAlignVertical: 'center',
    },
    priceInput: {
        flex: 1,
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        paddingLeft: 12,
        textAlignVertical: 'center',
        paddingVertical: 0,
        paddingTop: 4, // Deepened nudge down
    },
    priceHelperText: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#0EA5E9',
        marginTop: 8,
        marginLeft: 4,
    },
    negotiableToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 16,
        paddingVertical: 8,
        paddingHorizontal: 16,
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
    },
    negotiableToggleActive: {
        backgroundColor: '#F0FDF4',
        borderColor: '#BBF7D0',
        // Highlights only, no layout shifts
    },
    negotiableText: {
        fontSize: 15,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    negotiableTextActive: {
        color: '#065F46',
    },
    inputWrapperFocused: {
        borderColor: '#0EA5E9',
        backgroundColor: '#FFFFFF',
        shadowOpacity: 0.1,
        shadowRadius: 12,
    },
    textInput: {
        flex: 1,
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        textAlignVertical: 'center',
        paddingVertical: 0,
        paddingTop: 3, // Deepened nudge down
    },
    charCounter: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#94A3B8',
    },
    formContainer: {
        height: 120, // More space for sticky footer
    },
    formFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: Platform.OS === 'ios' ? 95 : 85, // Pushed up by ~8% to clear system nav
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
        elevation: 15,
    },
    submitButtonContainer: {
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    submitButton: {
        height: 62, // Slightly taller for premium feel
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    submitButtonText: {
        fontSize: 17,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
    // Immersive Review Screen Styles
    reviewFloatingHeader: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 55 : 45,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        zIndex: 100,
    },
    floatingHeaderButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    floatingHeaderEdit: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.9)',
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    floatingHeaderText: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    reviewHeroContainer: {
        width: '100%',
        height: 450,
        backgroundColor: '#F1F5F9',
    },
    reviewHeroImage: {
        width: width,
        height: 450,
        resizeMode: 'cover',
    },
    heroCounterBadge: {
        position: 'absolute',
        bottom: 50,
        right: 24,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    heroCounterText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
    },
    heroGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 100,
    },
    reviewContentSheet: {
        backgroundColor: '#FFFFFF',
        marginTop: -40,
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 40,
        minHeight: 500,
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        alignSelf: 'center',
        marginBottom: 24,
    },
    reviewBadgeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    propertyStatusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
    },
    propertyStatusText: {
        fontSize: 10,
        fontFamily: 'Poppins_700Bold',
        color: '#10B981',
        letterSpacing: 0.5,
    },
    reviewMainPrice: {
        fontSize: 32,
        fontFamily: 'Poppins_800ExtraBold',
        color: '#F43F5E',
        marginBottom: 4,
    },
    pricePeriodText: {
        fontSize: 16,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
    },
    reviewDepositRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 12,
    },
    reviewDepositLabel: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    reviewDepositValue: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    reviewTitleText: {
        fontSize: 22,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        marginBottom: 20,
    },
    dividerLight: {
        height: 1,
        backgroundColor: '#F1F5F9',
        width: '100%',
        marginVertical: 20,
    },
    specsIconGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
    },
    specItem: {
        alignItems: 'center',
        flex: 1,
    },
    specIconCircle: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    specLabel: {
        fontSize: 15,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    specSubLabel: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
        marginTop: 1,
    },
    reviewDetailSection: {
        marginBottom: 32,
    },
    sectionHeaderCompact: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    sectionTitleCompact: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    addressCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    addressMainText: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#475569',
        lineHeight: 22,
    },
    coordsBadge: {
        alignSelf: 'flex-start',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        marginTop: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    coordsText: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
    },
    modernAmenitiesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    modernAmenityTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        width: '100%',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginRight: 4,
    },
    sectionRequired: {
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
        color: '#EF4444',
    },
    label: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#475569',
    },
    input: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#1E293B',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    modernAmenityText: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#475569',
    },
    reviewFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        paddingTop: 16,
        flexDirection: 'row',
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
    },
    reviewCancelButton: {
        flex: 1,
        height: 60,
        borderRadius: 18,
        backgroundColor: '#F1F5F9',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    reviewCancelButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#64748B',
    },
    reviewConfirmButtonWrapper: {
        flex: 2,
        borderRadius: 18,
        overflow: 'hidden',
    },
    reviewConfirmButton: {
        flex: 1,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },

    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
    },
    // New Advanced Details Styles
    descriptionSection: {
        marginTop: 32,
    },
    ageSection: {
        marginTop: 32,
    },
    storiesSection: {
        marginTop: 32,
    },
    textAreaWrapper: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        padding: 16,
        marginTop: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    textArea: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#1E293B',
        minHeight: 120,
        paddingTop: 8,
        paddingLeft: 35,
    },
    textAreaIcon: {
        position: 'absolute',
        top: 24,
        left: 16,
    },
    textAreaCharCounter: {
        alignSelf: 'flex-end',
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
        marginTop: 8,
    },
    furnishingSection: {
        marginTop: 32,
    },
    smallChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    floorSection: {
        marginTop: 32,
    },
    dualInputRow: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 12,
    },
    dualInputWrapper: {
        flex: 1,
        height: 56,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    dualInput: {
        flex: 1,
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    facingSection: {
        marginTop: 32,
    },
    categoryChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: '#F8FAFC',
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    combinedSection: {
        marginTop: 32,
        flexDirection: 'row',
        gap: 24,
    },
    parkingSubSection: {
        flex: 1,
    },
    availabilitySubSection: {
        flex: 1,
    },
    maintenanceSection: {
        marginTop: 32,
    },
    maintenanceMainRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
    },
    maintenanceIncludedActive: {
        borderColor: '#BBF7D0',
        backgroundColor: '#F0FDF4',
    },
    maintenanceIncludedText: {
        fontSize: 15,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    maintenanceIncludedTextActive: {
        color: '#10B981',
        fontFamily: 'Poppins_600SemiBold',
    },
    pmpRow: {
        fontSize: 14,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
        marginRight: 12,
    },
    urgentCard: {
        marginTop: 40,
        marginBottom: 80, // Extra margin to clear footer
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFBEB',
        padding: 20,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: '#FEF3C7',
        gap: 16,
    },
    urgentCardActive: {
        borderColor: '#F59E0B',
        backgroundColor: '#FFF7ED',
    },
    urgentIconCircle: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    urgentIconCircleActive: {
        backgroundColor: '#F59E0B',
    },
    urgentTextContent: {
        flex: 1,
    },
    urgentTitle: {
        fontSize: 16,
        fontFamily: 'Poppins_700Bold',
        color: '#92400E',
    },
    urgentSubtitle: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        color: '#B45309',
        marginTop: 2,
        lineHeight: 16,
    },
    urgentCheckbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#F59E0B',
        justifyContent: 'center',
        alignItems: 'center',
    },
    urgentCheckboxActive: {
        backgroundColor: '#F59E0B',
        borderColor: '#F59E0B',
    },
    // New Advanced Details Styles Refinement
    chipContainerWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 12,
    },
    chipGradientSmall: {
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    chipTextSmall: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 13,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
    },
    chipTextSelectedSmall: {
        fontSize: 13,
        fontFamily: 'Poppins_700Bold',
        color: '#FFFFFF',
    },
    stackedSection: {
        marginTop: 32,
        gap: 24,
    },

    // Review Redesign - New Sections
    reviewDescriptionSection: {
        marginBottom: 20,
    },
    reviewDescriptionText: {
        fontSize: 15,
        fontFamily: 'Poppins_400Regular',
        color: '#475569',
        lineHeight: 24,
    },
    quickDetailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    quickDetailBox: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: '#F8FAFC',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    quickDetailLabel: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
        marginTop: 8,
    },
    quickDetailValue: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginTop: 2,
    },
    infoHighlightRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 20,
    },
    infoHighlightItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoHighlightLabel: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#94A3B8',
    },
    infoHighlightValue: {
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
        marginTop: 2,
    },
    // Seller Analytics Styles
    pulseBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 6,
    },
    pulseDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#10B981',
    },
    pulseText: {
        fontSize: 11,
        fontFamily: 'Poppins_700Bold',
        color: '#10B981',
    },
    statsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginTop: 16,
    },
    statCard: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        alignItems: 'center',
    },
    statIconBox: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    statValue: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    statLabelMini: {
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        color: '#64748B',
        marginTop: 2,
    },
    coachCard: {
        marginTop: 24,
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    coachHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    coachAvatar: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#8B5CF6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    coachTitle: {
        fontSize: 15,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    coachInsights: {
        gap: 12,
    },
    insightTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    insightText: {
        flex: 1,
        fontSize: 13,
        fontFamily: 'Poppins_500Medium',
        color: '#475569',
        lineHeight: 18,
    },
});
