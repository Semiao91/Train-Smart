import { StatusBar } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import { initializeLog } from '@/modules/workout/services/log';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgramScreen } from '@/modules/program/screens/ProgramScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <SQLiteProvider databaseName="train-smart.db" onInit={initializeLog}>
        <ProgramScreen />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
