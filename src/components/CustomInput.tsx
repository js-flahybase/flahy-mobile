import React from 'react';
import { StyleSheet, TextInputProps, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { colors } from '../theme/colors';

interface CustomInputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export const CustomInput: React.FC<CustomInputProps> = ({
  label,
  error,
  style,
  ...props
}) => {
  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputContainer, error && styles.inputError]}>
        <TextInput
          placeholderTextColor={colors['text-muted']}
          style={[styles.input, style]}
          {...props}
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    color: colors['text-primary'],
    fontWeight: '500',
    fontSize: 16,
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors['surface-strong'],
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  inputError: {
    borderColor: colors.error,
  },
  input: {
    color: colors['text-primary'],
    fontSize: 16,
    fontWeight: '500',
    padding: 0,
    margin: 0,
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
});
