import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  setNotificationChannelAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import { Alert, Vibration } from 'react-native';
import { useEffect } from 'react';

const identifier = 'workout-rest';
let pending = Promise.resolve();

async function scheduleAlert(deadline: number | null) {
  await cancelScheduledNotificationAsync(identifier);
  if (!deadline || deadline <= Date.now()) return;
  await setNotificationChannelAsync(identifier, {
    name: 'Rest timer',
    importance: AndroidImportance.HIGH,
    enableVibrate: true,
    vibrationPattern: [0, 400],
  });
  const permission = await getPermissionsAsync();
  if (
    !permission.granted &&
    (!permission.canAskAgain || !(await requestPermissionsAsync()).granted)
  )
    return;
  if (deadline > Date.now()) {
    await scheduleNotificationAsync({
      identifier,
      content: { title: 'Rest complete', body: 'Ready for your next set.' },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: deadline,
        channelId: identifier,
      },
    });
  }
}

export function useRestAlerts(deadline: number | null) {
  useEffect(() => {
    // Serialize replacements so a slow permission prompt cannot undo a skip.
    pending = pending
      .then(() => scheduleAlert(deadline))
      .catch((error) => {
        Alert.alert('Could not update rest notification', String(error));
      });
    if (!deadline || deadline <= Date.now()) return;
    const timer = setTimeout(() => Vibration.vibrate(400), deadline - Date.now());
    return () => clearTimeout(timer);
  }, [deadline]);
}
