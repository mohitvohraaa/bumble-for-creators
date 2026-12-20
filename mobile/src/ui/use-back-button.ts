import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Android's back button runs `onBack` instead of closing the app. Pass null to leave it alone. */
export function useBackButton(onBack: (() => void) | null) {
  useEffect(() => {
    if (!onBack) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);
}
