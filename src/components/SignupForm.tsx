import { colors } from '../theme/colors';
import { ChevronDown, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from './AppText';
import WebView from 'react-native-webview';
import { WEB_APP_URL } from '../config';
import { CountryCode, isValidPhoneNumber, validatePhoneNumberLength } from 'libphonenumber-js';
import { COUNTRIES, DEFAULT_COUNTRY_ISO } from '../constants/countryCodes';

interface SignupData {
    firstName: string;
    middleName?: string;
    lastName: string;
    email: string;
    countryCode: string;
    phone: string;
    dob: null;
    gender: null;
    termsAccepted: boolean;
}

interface SignupFormProps {
    onSubmit: (data: SignupData) => void;
    onBack?: () => void;
    isLoading?: boolean;
}

export const SignupForm: React.FC<SignupFormProps> = ({ onSubmit, onBack, isLoading = false }) => {
    const [firstName, setFirstName] = useState('');
    const [middleName, setMiddleName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY_ISO);
    const countryCode = COUNTRIES.find(c => c.iso === countryIso)?.dialCode ?? '+91';
    const [phoneError, setPhoneError] = useState('');
    const [phone, setPhone] = useState('');
    const [termsAccepted, setTermsAccepted] = useState(false);

    const [legalModalUrl, setLegalModalUrl] = useState<string | null>(null);
    const [legalModalTitle, setLegalModalTitle] = useState('');

    const [countryModalVisible, setCountryModalVisible] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');

    const closeCountryModal = () => {
        setCountryModalVisible(false);
        setCountrySearch('');
    };

    const filteredCountries = useMemo(() => {
        const q = countrySearch.trim().toLowerCase();
        if (!q) return COUNTRIES;
        return COUNTRIES.filter(c => c.name.toLowerCase().includes(q) || c.dialCode.includes(q));
    }, [countrySearch]);

    const handlePhoneChange = (text: string) => {
        const digits = text.replace(/\D/g, '');
        // Block extra digits once the number is longer than the country allows
        if (validatePhoneNumberLength(digits, countryIso as CountryCode) === 'TOO_LONG') return;
        setPhone(digits);
        setPhoneError('');
    };

    const handleSelectCountry = (iso: string) => {
        setCountryIso(iso);
        setPhone('');
        setPhoneError('');
    };

    const handleContinue = () => {
        if (!isValidPhoneNumber(phone, countryIso as CountryCode)) {
            setPhoneError('Enter a valid phone number for the selected country');
            return;
        }
        onSubmit({
            firstName,
            middleName,
            lastName,
            email,
            countryCode,
            phone,
            dob: null,
            gender: null,
            termsAccepted
        });
    };

    return (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Header */}
            
            <View className="gap-4">
                {/* First Name */}
                <View>
                    <Text className="text-text-primary font-medium mb-1.5 ml-1">First Name</Text>
                    <TextInput
                        value={firstName}
                        onChangeText={setFirstName}
                        placeholder="John"
                        className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                        placeholderTextColor={colors['text-muted']}
                    />
                </View>

                {/* Middle Name */}
                <View>
                    <Text className="text-text-primary font-medium mb-1.5 ml-1">Middle Name (Optional)</Text>
                    <TextInput
                        value={middleName}
                        onChangeText={setMiddleName}
                        placeholder="Enter Middle Name"
                        className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                        placeholderTextColor={colors['text-muted']}
                    />
                </View>

                 {/* Last Name */}
                 <View>
                    <Text className="text-text-primary font-medium mb-1.5 ml-1">Last Name</Text>
                    <TextInput
                        value={lastName}
                        onChangeText={setLastName}
                        placeholder="Carter"
                        className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                        placeholderTextColor={colors['text-muted']}
                    />
                </View>

                {/* Email */}
                <View>
                    <Text className="text-text-primary font-medium mb-1.5 ml-1">Email</Text>
                    <TextInput
                        value={email}
                        onChangeText={setEmail}
                        placeholder="john.carter@gmail.com"
                        keyboardType="email-address"
                        className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                        placeholderTextColor={colors['text-muted']}
                        autoCapitalize="none"
                    />
                </View>

                {/* Phone & Country Code */}
                <View className="flex-row gap-3">
                    <View className="w-1/3">
                        <Text className="text-text-primary font-medium mb-1.5 ml-1">Country Code</Text>
                        <TouchableOpacity
                            onPress={() => setCountryModalVisible(true)}
                            className="bg-white border border-gray-300 rounded-2xl px-3 h-12 flex-row items-center justify-between"
                        >
                             <Text className="text-text-primary">{countryCode}</Text>
                             <ChevronDown size={16} color="gray" />
                        </TouchableOpacity>
                    </View>
                    <View className="flex-1">
                        <Text className="text-text-primary font-medium mb-1.5 ml-1">Phone No.</Text>
                        <TextInput
                            value={phone}
                            onChangeText={handlePhoneChange}
                            placeholder="123456789"
                            keyboardType="phone-pad"
                            className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                            placeholderTextColor={colors['text-muted']}
                        />
                        {!!phoneError && <Text className="text-red-500 text-xs mt-1 ml-1">{phoneError}</Text>}
                    </View>
                </View>

                {/* View Terms & Privacy Policy */}
                <View className="mt-2 gap-2">
                    <Text className="text-text-primary font-medium ml-1 text-sm">Review before signing up:</Text>
                    <View className="flex-row gap-3">
                        <TouchableOpacity
                            onPress={() => { setLegalModalTitle('Terms & Conditions'); setLegalModalUrl(`${WEB_APP_URL}/terms-condition`); }}
                            className="flex-1 bg-surface border border-border rounded-full py-3 items-center"
                        >
                            <Text className="text-primary font-semibold text-sm">Terms & Conditions</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => { setLegalModalTitle('Privacy Policy'); setLegalModalUrl(`${WEB_APP_URL}/privacy-policy-mobile`); }}
                            className="flex-1 bg-surface border border-border rounded-full py-3 items-center"
                        >
                            <Text className="text-primary font-semibold text-sm">Privacy Policy</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Terms Checkbox */}
                <TouchableOpacity
                    className="flex-row items-center mt-2"
                    onPress={() => setTermsAccepted(!termsAccepted)}
                >
                    <View className={`w-5 h-5 rounded border mr-2 items-center justify-center ${termsAccepted ? 'bg-primary border-primary' : 'bg-white border-gray-400'}`}>
                        {termsAccepted && <Text className="text-white text-xs">✓</Text>}
                    </View>
                    <Text className="text-text-secondary text-xs flex-1">
                        I have read and accept the Terms & Conditions and Privacy Policy.
                    </Text>
                </TouchableOpacity>

                {/* Continue Button */}
                <TouchableOpacity 
                    onPress={handleContinue}
                    disabled={isLoading}
                    className="h-14 bg-primary rounded-full items-center justify-center mt-6 active:opacity-90 shadow-sm"
                >
                    {isLoading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text className="text-white font-semibold text-lg">Continue</Text>
                    )}
                </TouchableOpacity>

                 {/* Back to Login link if needed here, or handle in parent */}
                 {/* <TouchableOpacity onPress={onBack} className="items-center mt-4 mb-2">
                     <Text className="text-text-secondary">Already have an account? <Text className="text-primary font-medium">Log in</Text></Text>
                 </TouchableOpacity> */}
            </View>

            {/* Country Code Modal */}
            <Modal visible={countryModalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeCountryModal}>
                <View style={{ flex: 1, backgroundColor: colors.card, paddingTop: Platform.OS === 'ios' ? 56 : 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 }}>
                        <Text style={{ fontSize: 17, fontWeight: '600', color: colors['text-primary'] }}>Select Country Code</Text>
                        <TouchableOpacity onPress={closeCountryModal} style={{ padding: 4 }}>
                            <X size={24} color={colors['text-secondary']} />
                        </TouchableOpacity>
                    </View>
                    <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                        <TextInput
                            value={countrySearch}
                            onChangeText={setCountrySearch}
                            placeholder="Search country or code"
                            placeholderTextColor={colors['text-muted']}
                            className="bg-white border border-gray-300 rounded-2xl px-4 h-12 text-text-primary"
                        />
                    </View>
                    <FlatList
                        data={filteredCountries}
                        keyExtractor={(item) => `${item.iso}-${item.dialCode}`}
                        keyboardShouldPersistTaps="handled"
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                onPress={() => { handleSelectCountry(item.iso); closeCountryModal(); }}
                                style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}
                            >
                                <Text style={{ color: colors['text-primary'], flex: 1 }}>{item.name}</Text>
                                <Text style={{ color: colors['text-secondary'] }}>{item.dialCode}</Text>
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </Modal>

            {/* Legal Document Modal */}
            <Modal visible={!!legalModalUrl} animationType="slide" presentationStyle="pageSheet">
                <View style={{ flex: 1, backgroundColor: colors.card, paddingTop: Platform.OS === 'ios' ? 56 : 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                        <Text style={{ fontSize: 17, fontWeight: '600', color: colors['text-primary'] }}>{legalModalTitle}</Text>
                        <TouchableOpacity onPress={() => setLegalModalUrl(null)} style={{ padding: 4 }}>
                            <X size={24} color={colors['text-secondary']} />
                        </TouchableOpacity>
                    </View>
                    {legalModalUrl && (
                        <WebView
                            source={{ uri: legalModalUrl }}
                            style={{ flex: 1 }}
                            startInLoadingState
                            renderLoading={() => (
                                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                                    <ActivityIndicator size="large" color={colors.primary} />
                                </View>
                            )}
                        />
                    )}
                </View>
            </Modal>
        </ScrollView>
    );
};
