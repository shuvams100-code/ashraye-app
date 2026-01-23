import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, Image, Dimensions, Animated, PanResponder, TouchableOpacity } from 'react-native';
import { X, Flame } from 'lucide-react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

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
    const position = useRef(new Animated.ValueXY()).current;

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
            <View style={styles.deckContainer}>
                {renderCards()}
            </View>
            <View style={styles.bottomButtons}>
                <View style={styles.passButton}><X size={32} color="#EF4444" /></View>
                <View style={styles.heartButton}><Flame size={32} color="#F97316" /></View>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
                <Text style={styles.logoutText}>Log Out / Reset</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    deckContainer: {
        flex: 0.85,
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
    bottomButtons: {
        flex: 0.15,
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        alignItems: 'center',
        paddingBottom: 20,
    },
    passButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    heartButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FFF1F2',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FFE4E6',
    },
    logoutButton: {
        position: 'absolute',
        top: 60,
        right: 20,
        padding: 10,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
        zIndex: 100,
    },
    logoutText: {
        fontSize: 12,
        color: '#64748B',
        fontFamily: 'Poppins_600SemiBold',
    },
});
