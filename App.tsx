import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';

export default function App() {
  // Animation value for the heart beat effect
  const scaleValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Heartbeat animation sequence
    const heartbeat = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.05, // Slight increase
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(scaleValue, {
          toValue: 1, // Return to original
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    heartbeat.start();

    // Clean up animation on unmount
    return () => heartbeat.stop();
  }, [scaleValue]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Main content area */}
      <View style={styles.mainContent}>

        {/* Header Section: Wrapped to force elements together */}
        <View style={styles.headerSection}>
          <Animated.Image
            source={require('./assets/logo.png')}
            style={[
              styles.logo,
              { transform: [{ scale: scaleValue }] } // Bind animation to scale
            ]}
            resizeMode="contain"
          />

          <View style={styles.textSection}>
            <Text style={styles.title}>ASHRAYE</Text>
            <Text style={styles.subtitle}>Belongs To You </Text>
          </View>
        </View>

      </View>

      {/* Login Button Section: Positioned absolutely for reliability across screen sizes */}
      <TouchableOpacity
        style={styles.premiumButton}
        activeOpacity={0.8}
        onPress={() => console.log('Google Sign-In Pressed')}
      >
        <Text style={styles.buttonText}>Sign in with Google</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative', // Ensure absolute children position relative to this
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '-10%', // Offset upwards slightly to avoid exact center overlap with higher button
  },
  logo: {
    width: 150,
    height: 150,
  },
  textSection: {
    alignItems: 'center',
    marginTop: 0,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginTop: -20, // Precision gap adjustment
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    marginTop: 4,
  },
  premiumButton: {
    position: 'absolute',
    bottom: '20%', // 20% from the bottom of the screen
    width: '85%', // Responsive width
    alignSelf: 'center', // Center horizontally
    backgroundColor: '#000000',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
