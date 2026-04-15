import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

import { useAppTheme } from '../theme/useAppTheme';

export default function ProgressScreen() {
  const THEME = useAppTheme();
  const styles = getStyles(THEME);
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FontAwesome5 name="chart-line" size={60} color={THEME.primary} style={{marginBottom: 20}} />
        <Text style={styles.title}>Your Progress Tracker</Text>
        <Text style={styles.subtitle}>Charts and analytical history will appear here.</Text>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (THEME) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bg },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: THEME.textMain, marginBottom: 10 },
  subtitle: { fontSize: 16, color: THEME.textSub, textAlign: 'center' }
});
