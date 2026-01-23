import React, { useState, useRef, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    Animated,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Alert,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { googleSignIn, isGoogleAuthAvailable } from '../lib/googleAuth';

const { width } = Dimensions.get('window');

interface LoginViewProps {
    onLoginSuccess: () => void;
}

type SubView = 'login' | 'verify';

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
    const scaleValue = useRef(new Animated.Value(1)).current;
    const [view, setView] = useState<SubView>('login');
    const [loading, setLoading] = useState(false);

    // Login State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Verification State
    const [otp, setOtp] = useState('');

    useEffect(() => {
        const heartbeat = Animated.loop(
            Animated.sequence([
                Animated.timing(scaleValue, {
                    toValue: 1.05,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleValue, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        );
        heartbeat.start();
        return () => heartbeat.stop();
    }, [scaleValue]);

    const handleEmailAuth = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password.');
            return;
        }
        setLoading(true);
        try {
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (signInError) {
                if (signInError.message.includes('Invalid login credentials')) {
                    const { error: signUpError } = await supabase.auth.signUp({
                        email,
                        password,
                    });

                    if (signUpError) {
                        Alert.alert('Signup Error', signUpError.message);
                    } else {
                        setView('verify');
                        Alert.alert('Verify Your Email', 'We sent a verification code to your email.');
                    }
                } else if (signInError.message.includes('Email not confirmed')) {
                    setView('verify');
                    Alert.alert('Not Verified', 'Please enter the 6-digit code sent to your email.');
                } else {
                    Alert.alert('Login Error', signInError.message);
                }
            } else {
                onLoginSuccess();
            }
        } catch (error: any) {
            Alert.alert('Unexpected Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp || otp.length < 6) {
            Alert.alert('Invalid Code', 'Please enter the full 6-digit code.');
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.verifyOtp({
                email: email.trim(),
                token: otp.trim(),
                type: 'signup',
            });

            if (error) {
                Alert.alert('Verification Failed', error.message);
            } else {
                Alert.alert('Success!', 'Email verified.');
                onLoginSuccess();
                setOtp('');
            }
        } catch (error: any) {
            Alert.alert('Verification Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderLoginView = () => (
        <View style={styles.mainContent}>
            <View style={styles.headerSection}>
                <Animated.Image
                    source={require('../assets/logo.png')}
                    style={[styles.logo, { transform: [{ scale: scaleValue }] }]}
                    resizeMode="contain"
                />
                <View style={styles.textSection}>
                    <Text style={styles.title}>ASHRAYE</Text>
                    <Text style={styles.subtitle}>Belongs To You </Text>
                </View>
            </View>

            <View style={styles.cardContainer}>
                <View style={styles.inputContainer}>
                    <View style={styles.fieldContainer}>
                        <TextInput
                            style={styles.fieldInput}
                            placeholder="Email address"
                            placeholderTextColor="#A0AEC0"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                    </View>

                    <View style={styles.fieldContainer}>
                        <TextInput
                            style={styles.fieldInput}
                            placeholder="Password"
                            placeholderTextColor="#A0AEC0"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowPassword(!showPassword)}
                        >
                            <Ionicons
                                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                size={22}
                                color="#A0AEC0"
                            />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={[styles.buttonWrapper, loading && styles.disabledButton]}
                        onPress={handleEmailAuth}
                        disabled={loading}
                    >
                        <LinearGradient
                            colors={['#0EA5E9', '#22D3EE']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.primaryButton}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.buttonText}>Log in or Register</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                <View style={styles.footerInner}>
                    <View style={styles.dividerContainer}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>OR</Text>
                        <View style={styles.dividerLine} />
                    </View>
                    <TouchableOpacity
                        style={[styles.googleButton, !isGoogleAuthAvailable() && styles.disabledGoogleButton]}
                        onPress={async () => {
                            const result = await googleSignIn();
                            if (result?.idToken) {
                                // Here we would handle Supabase login with the token
                                Alert.alert('Success', 'Google token received. Backend integration coming next!');
                            }
                        }}
                    >
                        <View style={styles.googleButtonInner}>
                            <Ionicons
                                name="logo-google"
                                size={20}
                                color={isGoogleAuthAvailable() ? "#4A5568" : "#A0AEC0"}
                                style={{ marginRight: 10 }}
                            />
                            <Text style={[styles.googleButtonText, !isGoogleAuthAvailable() && { color: "#A0AEC0" }]}>
                                {isGoogleAuthAvailable() ? "Sign in with Google" : "Google Login (Dev Build Only)"}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    const renderVerifyView = () => (
        <View style={styles.mainContent}>
            <View style={styles.headerSection}>
                <LinearGradient
                    colors={['#0EA5E9', '#E11D48']}
                    style={styles.iconCircle}
                >
                    <Ionicons name="mail-open-outline" size={32} color="#FFF" />
                </LinearGradient>
                <Text style={styles.verifyTitle}>Enter 6-digit Code</Text>
                <Text style={styles.verifySubtitle}>Sent to: {email}</Text>
            </View>

            <View style={styles.cardContainer}>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.otpInput}
                        placeholder="000 000"
                        placeholderTextColor="#CBD5E0"
                        value={otp}
                        onChangeText={setOtp}
                        keyboardType="number-pad"
                        maxLength={10}
                        autoFocus
                    />

                    <TouchableOpacity
                        style={[styles.buttonWrapper, loading && styles.disabledButton]}
                        onPress={handleVerifyOTP}
                        disabled={loading}
                    >
                        <LinearGradient
                            colors={['#E11D48', '#C026D3']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.primaryButton}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.buttonText}>Verify Account</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => setView('login')}
                    >
                        <Text style={styles.backButtonText}>Wrong email? Go back</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return view === 'login' ? renderLoginView() : renderVerifyView();
}

const styles = StyleSheet.create({
    mainContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25,
        backgroundColor: '#F8FAFC',
    },
    headerSection: {
        alignItems: 'center',
        marginBottom: 35,
    },
    logo: {
        width: 120,
        height: 120,
    },
    textSection: {
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1E293B',
        marginTop: -15,
        letterSpacing: 3,
        fontFamily: 'Poppins_700Bold',
    },
    subtitle: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 4,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    cardContainer: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 35,
        padding: 25,
        paddingTop: 35,
        // Soft Blue Shadow
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.1,
        shadowRadius: 25,
        elevation: 10,
    },
    inputContainer: {
        width: '100%',
        gap: 18,
    },
    fieldContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 50,
        width: '100%',
        paddingLeft: 25,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    fieldInput: {
        flex: 1,
        paddingVertical: 18,
        fontSize: 16,
        color: '#1E293B',
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    eyeIcon: {
        paddingRight: 20,
        paddingLeft: 10,
    },
    buttonWrapper: {
        width: '100%',
        borderRadius: 50,
        marginTop: 10,
        // Button Shadow
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 5,
    },
    primaryButton: {
        width: '100%',
        paddingVertical: 18,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabledButton: {
        opacity: 0.7,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 0.5,
        fontFamily: 'Poppins_600SemiBold',
    },
    footerInner: {
        width: '100%',
        marginTop: 35,
        alignItems: 'center',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 25,
        width: '100%',
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#F1F5F9',
    },
    dividerText: {
        marginHorizontal: 15,
        color: '#94A3B8',
        fontSize: 12,
        fontWeight: '700',
        fontFamily: 'Poppins_600SemiBold',
    },
    googleButton: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        paddingVertical: 16,
        borderRadius: 50,
        borderWidth: 1.5,
        borderColor: '#F1F5F9',
    },
    googleButtonInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    googleButtonText: {
        color: '#475569',
        fontSize: 15,
        fontWeight: '700',
        fontFamily: 'Poppins_600SemiBold',
    },
    disabledGoogleButton: {
        backgroundColor: '#F8FAFC',
        borderColor: '#E2E8F0',
    },
    iconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        elevation: 5,
        shadowColor: '#E11D48',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    verifyTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
        marginBottom: 10,
        textAlign: 'center',
        fontFamily: 'Poppins_700Bold',
    },
    verifySubtitle: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 10,
        fontWeight: '500',
        fontFamily: 'Poppins_400Regular',
    },
    otpInput: {
        backgroundColor: '#F1F5F9',
        paddingVertical: 20,
        borderRadius: 20,
        fontSize: 32,
        color: '#1E293B',
        textAlign: 'center',
        fontWeight: '900',
        letterSpacing: 8,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        fontFamily: 'Poppins_700Bold',
    },
    backButton: {
        marginTop: 15,
        alignItems: 'center',
    },
    backButtonText: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '600',
        textDecorationLine: 'underline',
        fontFamily: 'Poppins_600SemiBold',
    },
});
