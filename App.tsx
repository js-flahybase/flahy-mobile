import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './global.css';
import { navigationRef } from './src/navigation/navigationRef';
import { RootNavigator } from './src/navigation/RootNavigator';
import { startNotificationListeners } from './src/services/notificationService';
import { colors } from './src/theme/colors';

// Cream behind every screen (safe areas, transitions) instead of the
// navigation library's default grey.
const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.card,
    text: colors['text-primary'],
    border: colors.border,
    primary: colors.primary,
  },
};

const App = () => {
  // Route notification taps to the right screen for as long as the app runs.
  useEffect(() => startNotificationListeners(), []);

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef} theme={navigationTheme}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

export default App;
