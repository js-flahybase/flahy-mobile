import React from 'react';
import {
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
} from 'react-native';
import { fontFamily } from '../theme/colors';

// Drop-in replacements for React Native's Text and TextInput that default to
// the brand font. A fontFamily passed via `style` (e.g. monospace for code)
// still wins because it comes later in the style array.
const baseStyle = { fontFamily };

export const Text = ({
  style,
  ...props
}: TextProps & { ref?: React.Ref<RNText> }) => (
  <RNText {...props} style={[baseStyle, style]} />
);

export const TextInput = ({
  style,
  ...props
}: TextInputProps & { ref?: React.Ref<RNTextInput> }) => (
  <RNTextInput {...props} style={[baseStyle, style]} />
);

// Lets `useRef<TextInput>(null)` keep working with the wrapper.
export type TextInput = RNTextInput;
