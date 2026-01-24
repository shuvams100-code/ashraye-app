import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, Image, Dimensions, Animated, PanResponder, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { User, LogOut } from 'lucide-react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const MENU_WIDTH = SCREEN_WIDTH * 0.75;

const DUMMY_PROPERTIES = [
    {
        id: 1,
        title: 'Luxury 3BHK Apartment',
        price: '₹2.5 Cr',
        image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        location: 'Banjara Hills, Hyderabad'
    },
    {
        id: 2,
        title: 'Modern Villa with Pool',
        price: '₹5.8 Cr',
        image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80',
        location: 'Jubilee Hills, Hyderabad'
    },
    {
        id: 3,
        title: 'Cozy Studio Suite',
        price: '₹85 Lakh',
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
        location: 'Gachibowli, Hyderabad'
    }
];

export default function SwipeDeck({ onLogout }: { onLogout: () => void }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [menuVisible, setMenuVisible] = useState(false);
    const position = useRef(new Animated.ValueXY()).current;
    const slideAnim = useRef(new Animated.Value(-MENU_WIDTH)).current;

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
            onStartShouldSetPanResponder: () => true,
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

    const openMenu = () => {
        setMenuVisible(true);
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start();
    };

    const closeMenu = () => {
        Animated.timing(slideAnim, {
            toValue: -MENU_WIDTH,
            duration: 300,
            useNativeDriver: true,
        }).start(() => setMenuVisible(false));
    };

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
                        <Image source={{ uri: item.image }} style={styles.image} />
                        <View style={styles.cardInfo}>
                            <Text style={styles.title}>{item.title}</Text>
                            <Text style={styles.location}>{item.location}</Text>
                            <Text style={styles.price}>{item.price}</Text>
                        </View>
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
            {/* Profile Icon (Top Left) - Opens Menu */}
            <TouchableOpacity
                style={styles.profileIcon}
                activeOpacity={0.7}
                onPress={openMenu}
            >
                <User size={20} color="#1E293B" />
            </TouchableOpacity>

            <View style={styles.deckContainer}>
                {renderCards()}
            </View>

            {/* Side Menu Modal */}
            <Modal
                transparent={true}
                visible={menuVisible}
                animationType="none"
                onRequestClose={closeMenu}
            >
                {/* Overlay (Tap to close) */}
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeMenu}
                >
                    {/* Side Menu Content (Stop propagation) */}
                    <TouchableWithoutFeedback>
                        <Animated.View style={[styles.sideMenu, { transform: [{ translateX: slideAnim }] }]}>
                            <View style={styles.menuHeader}>
                                <Text style={styles.menuTitle}>Menu</Text>
                            </View>

                            <View style={{ flex: 1 }} />

                            {/* Logout Item */}
                            <TouchableOpacity
                                style={styles.menuItemBottom}
                                onPress={() => {
                                    closeMenu();
                                    // Small delay to allow animation to start/finish or just fire
                                    setTimeout(onLogout, 300);
                                }}
                            >
                                <LogOut size={20} color="#EF4444" style={{ marginRight: 12 }} />
                                <Text style={styles.menuItemTextRed}>Log Out</Text>
                            </TouchableOpacity>
                        </Animated.View>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    deckContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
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
        marginTop: -40, // Visual adjustment: push upward ~10%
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
    profileIcon: {
        position: 'absolute',
        top: 60,
        left: 20,
        width: 40,
        height: 40,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-start',
        // If we want it to slide from left, we just position sideMenu
    },
    sideMenu: {
        width: '75%',
        height: '100%',
        backgroundColor: '#FFFFFF',
        paddingTop: 60,
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    menuHeader: {
        marginBottom: 30,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    menuTitle: {
        fontSize: 24,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    menuItemBottom: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    menuItemTextRed: {
        fontSize: 16,
        color: '#EF4444',
        fontFamily: 'Poppins_600SemiBold',
    },
});
