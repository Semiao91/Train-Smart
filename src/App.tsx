import { useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { schedule } from './program';

export default function App() {
  const [selected, setSelected] = useState(0);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.brand}>TRAIN SMART</Text>
          <View style={styles.hero}>
            <Text style={styles.title}>Upper / Lower</Text>
            <Text style={styles.detail}>10 weeks  /  3 days per week  /  30 workouts</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.weeks}>
            {schedule.map((_, index) => (
              <Pressable key={index} accessibilityRole="button"
                accessibilityState={{ selected: index === selected }}
                onPress={() => setSelected(index)}
                style={[styles.week, index === selected && styles.active]}>
                <Text style={styles.label}>Week {index + 1}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text accessibilityRole="header" style={styles.heading}>Week {selected + 1}</Text>
          {schedule[selected].map(({ day, workout }) => (
            <View key={day} style={styles.card}>
              <Text style={styles.detail}>Day {day}</Text>
              <Text style={styles.label}>{workout}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0e14' },
  content: { padding: 20, gap: 14 },
  brand: { color: '#83afff', fontWeight: '900', letterSpacing: 3, marginVertical: 12 },
  hero: { backgroundColor: '#182c50', padding: 22, borderRadius: 20, gap: 10 },
  title: { color: 'white', fontWeight: '900', fontSize: 32 },
  detail: { color: '#c1cee4', fontSize: 16 },
  weeks: { gap: 10, paddingVertical: 8 },
  week: { padding: 15, borderRadius: 14, backgroundColor: '#202735' },
  active: { backgroundColor: '#225cc6' },
  heading: { color: 'white', fontSize: 24, fontWeight: '800' },
  label: { color: 'white', fontSize: 17, fontWeight: '700' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap',
    padding: 22, backgroundColor: '#181d27', borderRadius: 16,
  },
});
