import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TextInput,
    TouchableOpacity,
    Image,
    Alert,
    SafeAreaView,
    StatusBar,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/ApiService';
import PhoneInput from 'react-native-phone-number-input';

const AdminPersonalInfo = ({ navigation }) => {
    const { user, updateUser, callApiWithRefresh } = useAuth();
    const [formData, setFormData] = useState({
        username: user?.username || '',
        fullName: user?.fullName || '',
        email: user?.email || '',
        phone: user?.phone || '',
        countryCode: user?.countryCode || 'PK',
        rawPhone: user?.phone || '',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [originalData, setOriginalData] = useState({});
    const [hasChanges, setHasChanges] = useState(false);
    const [phoneValid, setPhoneValid] = useState(true);
    const phoneInput = React.useRef(null);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        const initialData = {
            username: user?.username || '',
            fullName: user?.fullName || '',
            email: user?.email || '',
            phone: user?.phone || '',
            countryCode: user?.countryCode || 'PK',
            rawPhone: user?.phone || '',
        };
        setFormData(initialData);
        setOriginalData(initialData);
    }, [user]);

    useEffect(() => {
        const changesDetected = 
            formData.username !== originalData.username ||
            formData.fullName !== originalData.fullName ||
            formData.email !== originalData.email ||
            formData.phone !== originalData.phone ||
            formData.countryCode !== originalData.countryCode;
        
        setHasChanges(changesDetected);
    }, [formData, originalData]);

    const handlePhoneChange = (text, country) => {
        const rawPhone = text.replace(/\D/g, '');
        const isValid = phoneInput.current?.isValidNumber(text);
        
        setFormData(prev => ({
            ...prev,
            phone: text,
            rawPhone,
            countryCode: country?.cca2 || 'PK'
        }));
        
        setPhoneValid(isValid || false);
        
        if (errors.phone) {
            setErrors(prev => ({ 
                ...prev, 
                phone: isValid ? '' : 'Invalid phone number' 
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        
        if (!formData.username.trim()) {
            newErrors.username = 'Username is required';
        } else if (formData.username.length < 5) {
            newErrors.username = 'Minimum 5 characters';
        } else if (!/^[a-zA-Z0-9_.-]+$/.test(formData.username)) {
            newErrors.username = 'Only letters, numbers, ., _, - allowed';
        }

        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Full name is required';
        } else if (formData.fullName.length < 3) {
            newErrors.fullName = 'Minimum 3 characters';
        } else if (!/^[a-zA-Z\s'-]+$/.test(formData.fullName)) {
            newErrors.fullName = 'Only letters, spaces, hyphens allowed';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Invalid email format';
        }

        if (!formData.phone.trim()) {
            newErrors.phone = 'Phone number is required';
        } else if (!phoneValid) {
            newErrors.phone = 'Invalid phone number';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const response = await callApiWithRefresh(async () => {
                return await authAPI.updateProfile({
                    username: formData.username,
                    fullName: formData.fullName,
                    email: formData.email,
                    phone: formData.rawPhone,
                    countryCode: formData.countryCode
                });
            });
            
            if (response.data.success) {
                const updatedUser = response.data.data.user;
                updateUser(updatedUser);
                
                const message = response.data.changes 
                    ? 'Profile updated successfully! A confirmation email has been sent to your email address.'
                    : 'Profile updated successfully!';
                    
                Alert.alert('Success', message);
                setIsEditing(false);
            }
        } catch (error) {
            console.error('Update profile error:', error);
            
            if (error.response?.data?.message === 'Email already exists') {
                Alert.alert('Error', 'This email is already registered with another account');
            } else if (error.response?.data?.message === 'Username already taken') {
                Alert.alert('Error', 'This username is already taken. Please choose another one.');
            } else if (error.message.includes('Session expired')) {
                Alert.alert('Session Expired', 'Please log in again', [
                    { text: 'OK', onPress: () => navigation.replace('AdminLoginScreen') }
                ]);
            } else {
                Alert.alert('Error', 'Failed to update profile. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: '' }));
        }
    };

    const handleCancel = () => {
        if (hasChanges) {
            Alert.alert(
                'Discard Changes?',
                'You have unsaved changes. Are you sure you want to discard them?',
                [
                    {
                        text: 'Cancel',
                        style: 'cancel',
                    },
                    {
                        text: 'Discard',
                        style: 'destructive',
                        onPress: () => {
                            setFormData(originalData);
                            setIsEditing(false);
                            setErrors({});
                        },
                    },
                ]
            );
        } else {
            setIsEditing(false);
            setErrors({});
        }
    };

    const handleEdit = () => {
        setIsEditing(true);
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <SafeAreaView style={styles.container}>
                    <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
                    
                    {loading && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color="#003366" />
                        </View>
                    )}

                    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                        {/* Personal Details Form */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Personal Details</Text>

                            <View style={styles.formRow}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Username *</Text>
                                    <TextInput
                                        style={[styles.input, !isEditing && styles.disabledInput, errors.username && styles.errorInput]}
                                        value={formData.username}
                                        onChangeText={(value) => handleInputChange('username', value)}
                                        editable={isEditing}
                                        placeholder="username (5-30 chars)"
                                        placeholderTextColor="#999"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                    {errors.username && (
                                        <Text style={styles.errorText}>{errors.username}</Text>
                                    )}
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Full Name *</Text>
                                    <TextInput
                                        style={[styles.input, !isEditing && styles.disabledInput, errors.fullName && styles.errorInput]}
                                        value={formData.fullName}
                                        onChangeText={(value) => handleInputChange('fullName', value)}
                                        editable={isEditing}
                                        placeholder="First Last"
                                        placeholderTextColor="#999"
                                        autoCapitalize="words"
                                    />
                                    {errors.fullName && (
                                        <Text style={styles.errorText}>{errors.fullName}</Text>
                                    )}
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Email Address *</Text>
                                <TextInput
                                    style={[styles.input, !isEditing && styles.disabledInput, errors.email && styles.errorInput]}
                                    value={formData.email}
                                    onChangeText={(value) => handleInputChange('email', value)}
                                    editable={isEditing}
                                    placeholder="your@email.com"
                                    placeholderTextColor="#999"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                                {errors.email && (
                                    <Text style={styles.errorText}>{errors.email}</Text>
                                )}
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Phone Number *</Text>
                                <PhoneInput
                                    ref={phoneInput}
                                    defaultValue={formData.phone}
                                    defaultCode="PK"
                                    layout="first"
                                    onChangeText={(text) => {
                                        setFormData(prev => ({ ...prev, phone: text }));
                                        if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                                    }}
                                    onChangeFormattedText={handlePhoneChange}
                                    containerStyle={[styles.phoneContainer, !isEditing && styles.disabledInput]}
                                    textContainerStyle={styles.phoneTextContainer}
                                    textInputStyle={styles.phoneTextInput}
                                    codeTextStyle={styles.phoneCodeText}
                                    withDarkTheme={false}
                                    withShadow={false}
                                    autoFocus={false}
                                    disabled={!isEditing}
                                />
                                {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
                            </View>
                        </View>

                        {/* Action Buttons */}
                        {isEditing ? (
                            <View style={styles.actionButtons}>
                                <TouchableOpacity 
                                    style={styles.cancelButton} 
                                    onPress={handleCancel}
                                    disabled={loading}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.saveButton, (!hasChanges || loading) && styles.disabledButton]} 
                                    onPress={handleSave}
                                    disabled={!hasChanges || loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator size="small" color="white" />
                                    ) : (
                                        <Text style={styles.saveButtonText}>Save Changes</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={styles.editButton}
                                onPress={handleEdit}
                            >
                                <Ionicons name="create-outline" size={20} color="#002244" />
                                <Text style={styles.editButtonText}>Edit Information</Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                </SafeAreaView>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    scrollView: {
        flex: 1,
    },
    section: {
        backgroundColor: '#FFF',
        padding: 20,
        marginTop: 20,
        marginHorizontal: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 16,
    },
    formRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    inputGroup: {
        flex: 1,
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#DDD',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        backgroundColor: '#FFF',
    },
    disabledInput: {
        backgroundColor: '#F5F5F5',
        color: '#666',
    },
    errorInput: {
        borderColor: '#e74c3c',
    },
    errorText: {
        color: '#e74c3c',
        fontSize: 12,
        marginTop: 5,
    },
    phoneContainer: {
        width: '100%',
        height: 50,
        borderWidth: 1,
        borderColor: '#DDD',
        borderRadius: 8,
        backgroundColor: '#FFF',
    },
    phoneTextContainer: {
        backgroundColor: '#FFF',
        paddingVertical: 0,
        height: 48,
    },
    phoneTextInput: {
        height: 48,
    },
    phoneCodeText: {
        height: 25,
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 20,
        marginTop: 16,
    },
    cancelButton: {
        flex: 1,
        padding: 16,
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#DDD',
        borderRadius: 8,
        marginRight: 12,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButton: {
        flex: 1,
        padding: 16,
        backgroundColor: '#002244',
        borderRadius: 8,
        marginLeft: 12,
        alignItems: 'center',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    editButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#002244',
        borderRadius: 8,
        margin: 20,
        marginTop: 30,
    },
    editButtonText: {
        color: '#002244',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
});

export default AdminPersonalInfo;