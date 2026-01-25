import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, Image, Dimensions, Animated, PanResponder, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Search, MessageCircle, X, Heart, Wallet } from 'lucide-react-native';



const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

const DUMMY_PROPERTIES = [
    {
        id: 1,
        title: 'Luxury 3BHK Apartment',
        price: '₹2.5 Cr',
        image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        location: 'Banjara Hills, Hyderabad',
        bhk: '3 BHK',
        type: 'APARTMENT',
        area: '1800 sqft',
        amenities: ['Pool', 'Gym', 'Parking'],
        description: 'A beautiful luxury apartment in the heart of the city.',
        gallery: [
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80'
        ]
    },
    {
        id: 2,
        title: 'Modern Villa with Pool',
        price: '₹5.8 Cr',
        image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80',
        location: 'Jubilee Hills, Hyderabad',
        bhk: '4 BHK',
        type: 'VILLA',
        area: '4500 sqft',
        amenities: ['Pool', 'Garden', 'Security'],
        description: 'Exquisite modern villa featuring a private infinity pool.',
        gallery: [
            'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80'
        ]
    },
    {
        id: 3,
        title: 'Cozy Studio Suite',
        price: '₹85 Lakh',
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
        location: 'Gachibowli, Hyderabad',
        bhk: 'Studio',
        type: 'SUITE',
        area: '550 sqft',
        amenities: ['WiFi', 'Power Backup', 'Gym'],
        description: 'Perfect for young professionals, this studio offers modern living.',
        gallery: [
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80'
        ]
    }
];

export default function SwipeDeck({
    onLogout,
    onOpenProfile,
    onSelectProperty,
    userIntent = 'buy',
    userPropertyType,
    userName = 'User'
}: {
    onLogout: () => void,
    onOpenProfile: () => void,
    onSelectProperty: (property: any) => void,
    userIntent?: 'buy' | 'rent',
    userPropertyType?: string,
    userName?: string
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [activeTab, setActiveTab] = useState<'properties' | 'hives'>('properties');
    const position = useRef(new Animated.ValueXY()).current;

    // Filter Configuration - Fixed list as per user request
    const mainFilters = ['Apartment', 'Villa', 'House', 'Plot', 'See More'];

    // Mapping from DB value to Display Label
    const getLabelFromType = (type: string | undefined) => {
        if (!type) return null;
        const lower = type.toLowerCase();
        if (lower === 'apartment') return 'Apartment';
        if (lower === 'villa') return 'Villa';
        if (lower === 'independent') return 'House';
        if (lower === 'plot') return 'Plot';
        return null;
    };

    // Default Selection Logic
    const initialSelection = getLabelFromType(userPropertyType);
    const [selectedFilters, setSelectedFilters] = useState<string[]>(
        initialSelection ? [initialSelection] : ['Apartment']
    );

    const handleFilterPress = (filter: string) => {
        if (filter === 'See More') {
            console.log('See More pressed');
            return;
        }

        setSelectedFilters(prev => {
            if (prev.includes(filter)) {
                if (prev.length === 1) return prev;
                return prev.filter(f => f !== filter);
            } else {
                if (prev.length >= 2) {
                    return [...prev.slice(1), filter];
                }
                return [...prev, filter];
            }
        });
    };

    const rotate = position.x.interpolate({
        inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
        outputRange: ['-10deg', '0deg', '10deg'],
        extrapolate: 'clamp',
    });

    const nextCardScale = position.x.interpolate({
        inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
        outputRange: [1, 0.9, 1],
        extrapolate: 'clamp',
    });

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,
            onPanResponderMove: (_, gesture) => {
                position.setValue({ x: gesture.dx, y: gesture.dy });
            },
            onPanResponderRelease: (_, gesture) => {
                if (Math.abs(gesture.dx) > SWIPE_THRESHOLD) {
                    const direction = gesture.dx > 0 ? 1 : -1;
                    Animated.timing(position, {
                        toValue: { x: direction * SCREEN_WIDTH * 1.5, y: gesture.dy },
                        duration: 250,
                        useNativeDriver: false,
                    }).start(() => {
                        position.setValue({ x: 0, y: 0 });
                        setCurrentIndex((prev) => (prev + 1) % DUMMY_PROPERTIES.length);
                        console.log('Swiped', direction > 0 ? 'right' : 'left');
                    });
                } else {
                    Animated.spring(position, {
                        toValue: { x: 0, y: 0 },
                        useNativeDriver: false,
                    }).start();
                }
            },
        })
    ).current;

    const renderCards = () => {
        return DUMMY_PROPERTIES.map((item, index) => {
            if (index < currentIndex) return null;

            if (index === currentIndex) {
                return (
                    <Animated.View
                        key={item.id}
                        style={[
                            styles.card,
                            {
                                transform: [
                                    { translateX: position.x },
                                    { translateY: position.y },
                                    { rotate },
                                ],
                                zIndex: 10,
                            },
                        ]}
                        {...panResponder.panHandlers}
                    >
                        <TouchableOpacity
                            activeOpacity={1}
                            style={{ flex: 1 }}
                            onPress={() => onSelectProperty(item)}
                        >
                            <Image source={{ uri: item.image }} style={styles.image} />
                            <View style={styles.cardInfo}>
                                <Text style={styles.title}>{item.title}</Text>
                                <Text style={styles.location}>{item.location}</Text>
                                <Text style={styles.price}>{item.price}</Text>
                            </View>
                        </TouchableOpacity>
                    </Animated.View>
                );
            }

            if (index === currentIndex + 1) {
                return (
                    <Animated.View
                        key={item.id}
                        style={[
                            styles.card,
                            {
                                transform: [{ scale: nextCardScale }],
                                zIndex: 5,
                            },
                        ]}
                    >
                        <Image source={{ uri: item.image }} style={styles.image} />
                        <View style={styles.cardInfo}>
                            <Text style={styles.title}>{item.title}</Text>
                            <Text style={styles.location}>{item.location}</Text>
                            <Text style={styles.price}>{item.price}</Text>
                        </View>
                    </Animated.View>
                );
            }

            return null;
        }).reverse();
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                {/* Profile Button (Left) */}
                <TouchableOpacity
                    style={styles.avatarContainer}
                    activeOpacity={0.8}
                    onPress={onOpenProfile}
                >
                    <LinearGradient
                        colors={['#0EA5E9', '#8B5CF6', '#F43F5E']} // Premium Blue to Purple to Rose gradient (Story style)
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.avatarGlow}
                    >
                        <View style={styles.avatarInner}>
                            <Text style={styles.avatarText}>
                                {userName?.charAt(0).toUpperCase() || 'U'}
                            </Text>
                        </View>
                    </LinearGradient>
                </TouchableOpacity>

                {/* Right Icons (Search + Wallet) */}
                <View style={styles.rightIcons}>
                    <TouchableOpacity
                        style={styles.iconButton}
                        activeOpacity={0.7}
                    >
                        <Search size={22} color="#0EA5E9" strokeWidth={2.5} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.walletButton}
                        activeOpacity={0.7}
                    >
                        <Wallet size={20} color="#0EA5E9" strokeWidth={2.5} />
                        <Text style={styles.walletText}>0</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Tab Switcher */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    onPress={() => setActiveTab('properties')}
                    style={[styles.tabItem, activeTab === 'properties' && styles.activeTabItem]}
                >
                    <Text style={[styles.tabText, activeTab === 'properties' && styles.activeTabText]}>
                        PROPERTIES
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setActiveTab('hives')}
                    style={[styles.tabItem, activeTab === 'hives' && styles.activeTabItem]}
                >
                    <Text style={[styles.tabText, activeTab === 'hives' && styles.activeTabText]}>
                        HIVES
                    </Text>
                </TouchableOpacity>
            </View>

            {activeTab === 'properties' ? (
                <>
                    <View style={styles.deckContainer}>
                        {renderCards()}
                    </View>

                    {/* Bottom Action Buttons */}
                    <View style={styles.actionButtonsContainer}>
                        {/* Pass Button */}
                        <TouchableOpacity
                            style={[styles.actionButton, styles.passButton]}
                            activeOpacity={0.7}
                            onPress={() => console.log('Pass Pressed')}
                        >
                            <X size={28} color="#E11D48" />
                        </TouchableOpacity>

                        {/* Chat/SuperLike Button */}
                        <TouchableOpacity
                            style={[styles.actionButton, styles.chatButton]}
                            activeOpacity={0.7}
                            onPress={() => console.log('Chat Pressed')}
                        >
                            <MessageCircle size={32} color="#0EA5E9" fill="#0EA5E9" strokeWidth={2.5} />
                        </TouchableOpacity>

                        {/* Like Button */}
                        <TouchableOpacity
                            style={[styles.actionButton, styles.likeButton]}
                            activeOpacity={0.7}
                            onPress={() => console.log('Like Pressed')}
                        >
                            <Heart size={28} color="#10B981" fill="#10B981" />
                        </TouchableOpacity>
                    </View>
                </>
            ) : (
                <View style={styles.placeholderContainer}>
                    <Text style={styles.placeholderTitle}>Hives</Text>
                    <Text style={styles.placeholderSubtitle}>Coming soon to Ashraye community!</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 75 : 85, // Standardized header safe zone
        paddingBottom: 10,
        zIndex: 100,
    },
    rightIcons: {
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center', // Ensure internal vertical alignment
    },
    iconButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    avatarContainer: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarGlow: {
        width: 38,
        height: 38,
        borderRadius: 19,
        padding: 2, // Space for the ring effect
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    avatarInner: {
        width: '100%',
        height: '100%',
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#0EA5E9', // Brand Blue text
        fontSize: 14,
        fontWeight: '900',
    },

    card: {
        position: 'absolute',
        width: SCREEN_WIDTH * 0.9,
        height: SCREEN_HEIGHT * 0.6,
        backgroundColor: '#FFF',
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 20, // Reduced from 30 to lift card up
    },
    image: {
        width: '100%',
        height: '75%',
        resizeMode: 'cover',
    },
    cardInfo: {
        padding: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1E293B',
    },
    location: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 4,
    },
    price: {
        fontSize: 20,
        fontWeight: '900',
        color: '#0EA5E9',
        marginTop: 8,
    },
    filterContainer: {
        paddingVertical: 12,
        paddingBottom: 4, // Reduce space below
    },
    filterContent: {
        paddingHorizontal: 20,
        gap: 10,
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginRight: 0, // Gap handled by content container gap if supported, else assume margin
    },
    filterChipSelected: {
        backgroundColor: '#0EA5E9', // Brand Blue
        borderColor: '#0EA5E9',
    },
    seeMoreChip: {
        backgroundColor: '#FFF',
        borderColor: '#E2E8F0',
        borderStyle: 'dashed',
    },
    filterText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    filterTextSelected: {
        color: '#FFFFFF',
    },
    seeMoreText: {
        color: '#0EA5E9',
    },
    deckContainer: {
        flex: 1,
        justifyContent: 'flex-start', // Align to top to reduce gap
        alignItems: 'center',
        paddingTop: 0, // Removed padding to lift card up
    },
    tabContainer: {
        flexDirection: 'row',
        height: 50, // Fixed height for the whole row
        backgroundColor: '#FFF',
    },
    tabItem: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: 3, // Thicker line for visibility
        borderBottomColor: 'transparent',
    },
    activeTabItem: {
        borderBottomColor: '#0EA5E9',
    },
    tabText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#94A3B8',
        letterSpacing: 0.5,
        lineHeight: 18, // Locked baseline
    },
    activeTabText: {
        color: '#1E293B',
    },
    placeholderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    placeholderTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 10,
    },
    placeholderSubtitle: {
        fontSize: 16,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 24,
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        alignItems: 'center',
        paddingBottom: Platform.OS === 'ios' ? 95 : 85, // Standardized safe zone
        paddingHorizontal: 20,
        backgroundColor: 'transparent',
    },
    actionButton: {
        width: 54, // Slightly smaller side buttons
        height: 54,
        borderRadius: 27,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
    },
    passButton: {
        borderColor: '#E11D48',
    },
    likeButton: {
        borderColor: '#10B981',
    },
    walletButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'transparent',
        paddingHorizontal: 8,
        height: 40,
        gap: 6,
    },
    walletText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0EA5E9',
    },
    chatButton: {
        width: 68, // Bigger, prominent center button
        height: 68,
        borderRadius: 34,
        borderColor: '#0EA5E9', // Highlighted border
        borderWidth: 2, // Thicker border
        elevation: 8, // Higher elevation
        shadowOpacity: 0.2,
    },
});
