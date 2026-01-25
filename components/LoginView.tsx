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
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { googleSignIn, isGoogleAuthAvailable } from '../lib/googleAuth';
import GoogleIcon from './GoogleIcon';

const { width } = Dimensions.get('window');

interface LoginViewProps {
    onLoginSuccess: () => void;
}

type SubView = 'login' | 'verify';

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
    const scaleValue = useRef(new Animated.Value(1)).current;
    const insets = useSafeAreaInsets();
    const [view, setView] = useState<SubView>('login');
    const [loading, setLoading] = useState(false);

    // Login State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Verification State
    const [otp, setOtp] = useState('');

    const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');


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

    const handleLogin = async () => {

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
                if (signInError.message.includes('Email not confirmed')) {
                    setView('verify');
                    Alert.alert('Not Verified', 'Please enter the 6-digit code sent to your email.');
                } else {
                    Alert.alert('Login Failed', signInError.message);
                }
            } else {
                onLoginSuccess();
            }
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSignup = async () => {

        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password.');
            return;
        }
        setLoading(true);
        try {
            // 1. Silent Login Attempt (Check if user exists and password matches)
            console.log('Attempting silent login for:', email);
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            console.log('Silent Login Result:', { session: !!signInData.session, error: signInError?.message });

            if (signInData.session) {
                // User exists and password matches!
                // Ask them if they want to login instead of auto-login
                Alert.alert(
                    'Account Already Exists',
                    'It looks like you already have an account with these credentials. Do you want to log in instead?',
                    [
                        {
                            text: 'Cancel',
                            style: 'cancel',
                            onPress: () => {
                                // Provide an option to go back to login view manually if they cancelled
                                // or just stay here. 
                                // Ideally, we sign them out if they cancel? No, the session is created.
                                // We must sign them out if they say NO, otherwise next app load will auto-login!
                                supabase.auth.signOut();
                            }
                        },
                        {
                            text: 'Yes, Log In',
                            onPress: () => {
                                onLoginSuccess();
                            }
                        }
                    ]
                );
                return;
            }

            // 2. If Silent Login fails, proceed with actual Signup
            console.log('Silent login failed, proceeding to SignUp...');
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                email,
                password,
            });

            console.log('SignUp Result:', { user: !!signUpData.user, session: !!signUpData.session, error: signUpError?.message });

            if (signUpError) {
                // Handle "User already registered" specifically (if exposed)
                if (signUpError.message.includes('already registered') || signUpError.message.includes('User already exists')) {
                    Alert.alert(
                        'Account Exists',
                        'This email is already registered. Please log in instead.',
                        [
                            { text: 'Log In', onPress: () => setAuthMode('login') }
                        ]
                    );
                } else {
                    Alert.alert('Signup Error', signUpError.message);
                }
            } else {
                setView('verify');
                Alert.alert('Verify Your Email', 'We sent a verification code to your email.');
            }
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setLoading(true);
        try {
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email: email.trim(),
            });

            if (error) {
                Alert.alert('Error', error.message);
            } else {
                Alert.alert('Sent!', 'A new verification code has been sent to your email.');
            }
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp || otp.length < 6) {
            Alert.alert('Invalid Code', 'Please enter the verification code sent to your email.');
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
                if (authMode === 'signup') {
                    // Force navigation to profile for new signups
                    // But wait, the parent checkUserStatus will see empty profile and route there!
                    // So we can just call onLoginSuccess().
                    // OR do we want to be explicit?
                    // User requested explicit separate flows.
                    // But checkUserStatus handles "New User" correctly (No Profile -> Profile Setup).
                    // So onLoginSuccess() is actually correct for both!
                    onLoginSuccess();
                } else {
                    onLoginSuccess();
                }
                setOtp('');
            }
        } catch (error: any) {
            Alert.alert('Verification Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderLoginView = () => (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 20}
        >
            <ScrollView
                contentContainerStyle={[
                    styles.scrollContainer,
                    { paddingTop: Math.max(insets.top, 20) + 10, paddingBottom: Math.max(insets.bottom, 20) + 20 }
                ]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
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
                        {/* 1. Google Button (Top) */}
                        <TouchableOpacity
                            style={[styles.googleButton, !isGoogleAuthAvailable() && styles.disabledGoogleButton]}
                            onPress={async () => {
                                const result = await googleSignIn();
                                if (result?.idToken) {
                                    Alert.alert('Success', 'Google token received. Backend integration in progress.');
                                }
                            }}
                        >
                            <View style={styles.googleButtonInner}>
                                <GoogleIcon width={20} height={20} />
                                <Text style={[styles.googleButtonText, !isGoogleAuthAvailable() && { color: "#A0AEC0" }]}>
                                    {authMode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {/* 2. Divider */}
                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>or with email</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        {/* 3. Email Inputs */}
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
                                onPress={authMode === 'login' ? handleLogin : handleSignup}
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
                                        <Text style={styles.buttonText}>{authMode === 'login' ? 'Log In' : 'Sign Up'}</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>


                        </View>

                        {/* 4. Footer Switch */}
                        <View style={styles.footerInner}>
                            {authMode === 'login' ? (
                                <Text style={styles.footerText}>
                                    First time here? <Text style={styles.linkText} onPress={() => setAuthMode('signup')}>Create account</Text>
                                </Text>
                            ) : (
                                <Text style={styles.footerText}>
                                    Already have an account? <Text style={styles.linkText} onPress={() => setAuthMode('login')}>Log In</Text>
                                </Text>
                            )}
                        </View>

                        {/* Passive Disclaimer - Moved Below Footer */}
                        <View style={{ marginTop: 15, alignItems: 'center' }}>
                            <Text style={styles.disclaimerText}>By continuing, you agree to our</Text>
                            <Text style={[styles.linkTextInline, { color: '#0EA5E9', marginTop: 2 }]}>Terms and Privacy Policy</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );

    const renderVerifyView = () => (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 20}
        >
            <ScrollView
                contentContainerStyle={[
                    styles.scrollContainer,
                    { paddingTop: Math.max(insets.top, 20) + 10, paddingBottom: Math.max(insets.bottom, 20) + 20 }
                ]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.mainContent}>
                    <View style={styles.headerSection}>
                        <LinearGradient
                            colors={['#0EA5E9', '#E11D48']}
                            style={styles.iconCircle}
                        >
                            <Ionicons name="mail-open-outline" size={32} color="#FFF" />
                        </LinearGradient>
                        <Text style={styles.verifyTitle}>Enter Verification Code</Text>
                        <Text style={styles.verifySubtitle}>Sent to: {email}</Text>
                    </View>

                    <View style={styles.cardContainer}>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.otpInput}
                                // User said "do not show any zeros... do not mention a number"
                                // Let's use a simple text placeholder or empty
                                placeholder="Enter Code"
                                placeholderTextColor="#CBD5E0"
                                value={otp}
                                onChangeText={setOtp}
                                keyboardType="number-pad"
                                maxLength={12} // Increased to 12 just in case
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
                                        <Text style={styles.buttonText}>Verify & Continue</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.resendButton}
                                onPress={handleResendOTP}
                                disabled={loading}
                            >
                                <Text style={styles.resendText}>Didn't receive code? Resend</Text>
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
            </ScrollView>
        </KeyboardAvoidingView>
    );

    return view === 'login' ? renderLoginView() : renderVerifyView();
}

const styles = StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25,
        backgroundColor: '#F8FAFC',
    },
    headerSection: {
        alignItems: 'center',
        marginBottom: 20, // Reduced from 35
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
        padding: 20, // Reduced from 25
        paddingTop: 25, // Reduced from 35
        // Soft Blue Shadow
        shadowColor: '#0EA5E9',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.1,
        shadowRadius: 25,
        elevation: 10,
    },
    inputContainer: {
        width: '100%',
        gap: 12, // Reduced from 18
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
        marginTop: 15, // Reduced from 20
        alignItems: 'center',
    },
    footerText: {
        color: '#64748B',
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 15, // Reduced from 20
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
        paddingVertical: 14,
        borderRadius: 50,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    googleButtonInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    googleButtonText: {
        color: '#1E293B',
        fontSize: 16,
        fontWeight: '600',
        fontFamily: 'Poppins_600SemiBold',
        marginLeft: 8, // Reduced from 15
        includeFontPadding: false, // Fix Android vertical alignment
        textAlignVertical: 'center',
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
    linkText: {
        color: '#0EA5E9',
        fontSize: 16,
        fontWeight: '700',
        fontFamily: 'Poppins_700Bold',
    },
    resendButton: {
        marginTop: 20,
        alignItems: 'center',
    },
    resendText: {
        color: '#0EA5E9',
        fontSize: 14,
        fontWeight: '600',
        fontFamily: 'Poppins_600SemiBold',
    },

    linkTextInline: {
        color: '#0EA5E9',
        fontWeight: '700',
        fontFamily: 'Poppins_700Bold',
    },
    disclaimerText: {
        textAlign: 'center',
        marginTop: 15,
        fontSize: 12,
        color: '#94A3B8',
        fontFamily: 'Poppins_400Regular',
    }
});
