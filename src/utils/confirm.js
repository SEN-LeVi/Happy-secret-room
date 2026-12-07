/**
 * Cross-platform dialogs.
 *
 * React Native's Alert.alert shows native dialogs on Android and iOS, but on
 * web (react-native-web) it ignores multi-button alerts, so a delete
 * confirmation would silently do nothing. These helpers use the browser's
 * built-in dialogs on web and Alert.alert on phones.
 */
import { Alert, Platform } from 'react-native';

/** Asks "are you sure?" and runs onConfirm only if the user agrees. */
export function confirmAction({ title, message, confirmText = 'Delete', onConfirm }) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

/** Shows an information message with optional extra buttons (phones only). */
export function showMessage(title, message, buttons) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message, buttons);
}
