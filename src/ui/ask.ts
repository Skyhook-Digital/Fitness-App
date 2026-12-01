import { Alert, type AlertButton } from 'react-native';

/** Confirmation dialog. Native: the system alert. Web preview (ask.web.ts): runs the confirming action. */
export function ask(title: string, message?: string, buttons?: AlertButton[]) {
  Alert.alert(title, message, buttons);
}
