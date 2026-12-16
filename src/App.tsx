import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgramScreen } from '@/modules/program/screens/ProgramScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ProgramScreen />
    </SafeAreaProvider>
  );
}
