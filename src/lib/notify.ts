import { Alert, Platform } from 'react-native';

/**
 * Cross-platform alert. React Native's Alert.alert is a silent no-op in web
 * browsers, so on web we fall back to the browser's alert dialog. Used
 * everywhere the app needs to tell the user something happened.
 */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    (globalThis as { alert?: (msg: string) => void }).alert?.(
      message ? `${title}\n\n${message}` : title
    );
  } else {
    Alert.alert(title, message);
  }
}
