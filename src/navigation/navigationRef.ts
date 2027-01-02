import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from './types';

// Lets code outside React components (e.g. notification taps) navigate.
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
