import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, Platform, StatusBar, Modal, TextInput, KeyboardAvoidingView, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, User, Edit2, X, LogOut, Trash2 } from 'lucide-react-native';

interface ProfileData {
    fullName: string;
    phone: string;
    city: string;
}

interface UserProfileViewProps {
    onBack: () => void;
    onUpdate: (data: ProfileData) => Promise<void>;
    onLogout: () => void;
    onDeleteAccount: () => void;
    profileData: ProfileData;
}

export default function UserProfileView({ onBack, onUpdate, onLogout, onDeleteAccount, profileData }: UserProfileViewProps) {
    const insets = useSafeAreaInsets();
    const [editVisible, setEditVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<ProfileData>(profileData);

    useEffect(() => {
        setFormData(profileData);
    }, [profileData]);

    const handleSave = async () => {
        if (!formData.fullName || !formData.city) {
            Alert.alert('Error', 'Name and City are required');
            return;
        }
        setLoading(true);
        try {
            await onUpdate(formData);
            setEditVisible(false);
        } catch (error: any) {
            Alert.alert('Update Failed', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
            <View style={[styles.container, { paddingTop: insets.top }]}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <ChevronLeft size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Profile</Text>
                </View>

                {/* Content Area */}
                <View style={styles.content}>
                    {/* Horizontal Profile Header */}
                    <View style={styles.profileHeader}>
                        {/* Avatar */}
                        <View style={styles.avatarContainer}>
                            <User size={32} color="#64748B" />
                        </View>

                        {/* Name & Details */}
                        <View style={styles.infoContainer}>
                            <Text style={styles.userName}>{profileData.fullName || 'User Name'}</Text>
                            <Text style={styles.userPhone}>{profileData.phone || '+91'}</Text>
                        </View>

                        {/* Edit Icon */}
                        <TouchableOpacity style={styles.editButton} onPress={() => setEditVisible(true)}>
                            <Edit2 size={20} color="#64748B" />
                        </TouchableOpacity>
                    </View>

                    {/* Auth Actions Section */}
                    <View style={styles.authActions}>
                        <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
                            <View style={styles.logoutContent}>
                                <LogOut size={20} color="#64748B" />
                                <Text style={styles.logoutText}>Log Out</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.deleteButton} onPress={onDeleteAccount}>
                            <View style={styles.logoutContent}>
                                <Trash2 size={20} color="#E11D48" />
                                <Text style={styles.deleteText}>Delete Account</Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Edit Modal */}
                <Modal
                    visible={editVisible}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setEditVisible(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Edit Profile</Text>
                                <TouchableOpacity onPress={() => setEditVisible(false)}>
                                    <X size={24} color="#64748B" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView contentContainerStyle={styles.formContainer}>
                                <Text style={styles.label}>Full Name</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.fullName}
                                    onChangeText={(text) => setFormData({ ...formData, fullName: text })}
                                    placeholder="Enter full name"
                                />

                                <Text style={styles.label}>Phone Number</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.phone}
                                    onChangeText={(text) => setFormData({ ...formData, phone: text })}
                                    placeholder="Enter phone number"
                                    keyboardType="phone-pad"
                                />

                                <Text style={styles.label}>City/Location</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.city}
                                    onChangeText={(text) => setFormData({ ...formData, city: text })}
                                    placeholder="Enter city"
                                />

                                <TouchableOpacity
                                    style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                                    onPress={handleSave}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFF" />
                                    ) : (
                                        <Text style={styles.saveButtonText}>Save Changes</Text>
                                    )}
                                </TouchableOpacity>
                            </ScrollView>
                        </View>
                    </KeyboardAvoidingView>
                </Modal>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 20 : 30, // Base padding
        paddingBottom: 16,
    },
    backButton: {
        padding: 8,
        marginRight: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 20,
        fontFamily: 'Poppins_600SemiBold',
        color: '#1E293B',
    },
    content: {
        flex: 1,
        paddingTop: 20,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 10,
    },
    avatarContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F1F5F9', // Light slate
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    infoContainer: {
        flex: 1,
        marginLeft: 16,
        justifyContent: 'center',
    },
    userName: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
        marginBottom: 4,
    },
    userPhone: {
        fontSize: 14,
        fontFamily: 'Poppins_400Regular',
        color: '#64748B',
    },
    editButton: {
        padding: 8,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 40,
        minHeight: '50%',
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontFamily: 'Poppins_700Bold',
        color: '#1E293B',
    },
    formContainer: {
        paddingBottom: 20,
    },
    label: {
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
        color: '#64748B',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#1E293B',
        marginBottom: 20,
        fontFamily: 'Poppins_400Regular',
    },
    saveButton: {
        backgroundColor: '#0EA5E9',
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 10,
    },
    saveButtonDisabled: {
        opacity: 0.7,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
    },
    authActions: {
        marginTop: 40,
        paddingHorizontal: 24,
        gap: 16,
    },
    logoutButton: {
        backgroundColor: '#F8FAFC',
        padding: 18,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    deleteButton: {
        backgroundColor: '#FFF1F2',
        padding: 18,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#FFE4E6',
    },
    logoutContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    logoutText: {
        color: '#64748B',
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
    },
    deleteText: {
        color: '#E11D48',
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
    }
});
