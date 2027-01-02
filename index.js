/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerBackgroundNotificationHandler } from './src/services/notificationService';

// Has to be registered before the app component, outside React.
registerBackgroundNotificationHandler();

AppRegistry.registerComponent(appName, () => App);
