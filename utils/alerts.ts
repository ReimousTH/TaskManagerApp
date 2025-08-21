import { Platform, Alert, ToastAndroid } from 'react-native';

type AlertType = 'info' | 'success' | 'warning' | 'error';
type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
};

export const showAlert = (title: string, message: string, type: AlertType = 'info') => {
  if (Platform.OS === 'web') {
    alert(`${title}\n${message}`);
  } else {
    // Use Toast for non-critical notifications on Android
    if (Platform.OS === 'android' && type !== 'error') {
      ToastAndroid.showWithGravity(
        message,
        ToastAndroid.SHORT,
        ToastAndroid.BOTTOM
      );
    } else {
      Alert.alert(title, message);
    }
  }
};

export const showConfirm = async (options: ConfirmOptions): Promise<boolean> => {
  const {
    title,
    message,
    confirmText = 'OK',
    cancelText = 'Cancel'
  } = options;

  if (Platform.OS === 'web') {
    return confirm(`${title}\n${message}`);
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        {
          text: cancelText,
          style: 'cancel',
          onPress: () => resolve(false)
        },
        {
          text: confirmText,
          onPress: () => resolve(true)
        }
      ],
      { cancelable: true }
    );
  });
};

export const showToast = (message: string, duration: number = ToastAndroid.SHORT) => {
  if (Platform.OS === 'android') {
    ToastAndroid.showWithGravity(
      message,
      duration,
      ToastAndroid.BOTTOM
    );
  } else if (Platform.OS === 'web') {
    // Web fallback
    alert(message);
  }
  // iOS would use a different toast implementation
};