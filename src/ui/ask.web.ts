import type { AlertButton } from 'react-native';

/** Browsers in the preview block confirm(), so the web build runs the confirming action directly. */
export function ask(_title: string, _message?: string, buttons?: AlertButton[]) {
  buttons?.find((b) => b.style !== 'cancel')?.onPress?.();
}
