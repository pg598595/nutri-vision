import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';  // ✅ Bug fix #2
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

export default function ProfileScreen({ navigation }) {
  const { profile, resetAll } = useStore();
  const THEME = useAppTheme();
  const styles = getStyles(THEME);

  const handleLogout = () => {
    resetAll();
  };

  const workouts = {
    'Lose Weight': [
      { id: 1, title: 'HIIT Cardio - 20 mins', icon: 'running', calories: 250 },
      { id: 2, title: 'Brisk Walk - 45 mins', icon: 'walking', calories: 200 }
    ],
    'Maintain Weight': [
      { id: 1, title: 'Full Body Yoga - 30 mins', icon: 'pray', calories: 150 },
      { id: 2, title: 'Light Jogging - 25 mins', icon: 'running', calories: 200 }
    ],
    'Gain Weight': [
      { id: 1, title: 'Upper Body Strength - 45 mins', icon: 'dumbbell', calories: 300 },
      { id: 2, title: 'Legs & Core - 45 mins', icon: 'dumbbell', calories: 350 }
    ],
  };

  const suggestedWorkouts = profile ? workouts[profile.goal] || workouts['Maintain Weight'] : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        
        <View style={styles.header}>
          <View style={styles.avatar}>
            <FontAwesome5 name="user" size={35} color="#FFF" />
          </View>
          <Text style={styles.name}>Your Profile</Text>
          <Text style={styles.meta}>Goal: {profile?.goal}</Text>
          {profile?.targetKg > 0 && profile?.timelineWeeks && (
            <Text style={styles.metaSub}>
              {profile.targetKg} kg in {profile.timelineWeeks < 52 ? `${profile.timelineWeeks} weeks` : '1 year'}
              {'  •  '}{profile.targetCalories?.toLocaleString()} kcal/day
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>Suggested Workouts</Text>
        {suggestedWorkouts.map(w => (
          <View key={w.id} style={styles.workoutCard}>
            <View style={styles.workoutIconContainer}>
              <FontAwesome5 name={w.icon} size={20} color="#0CA789" />
            </View>
            <View style={styles.workoutInfo}>
              <Text style={styles.workoutTitle}>{w.title}</Text>
              <Text style={styles.workoutMeta}>Est. Burn: {w.calories} kcal</Text>
            </View>
            <TouchableOpacity style={styles.playBtn}>
              <FontAwesome5 name="play" size={12} color="#FFF" />
            </TouchableOpacity>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Settings</Text>
        <TouchableOpacity style={styles.settingBtn} onPress={handleLogout}>
          <FontAwesome5 name="redo" size={14} color="#E36A6A" style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Reset Profile &amp; Start Over</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (THEME) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  container: { padding: 20, paddingBottom: Platform.OS === 'android' ? 40 : 20 },
  header: { alignItems: 'center', marginBottom: 30, backgroundColor: THEME.card, padding: 30, borderRadius: 24, borderWidth: 1, borderColor: THEME.border },
  avatar: { width: 90, height: 90, borderRadius: 45, backgroundColor: THEME.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  name: { fontSize: 24, fontWeight: 'bold', color: THEME.textMain },
  meta: { fontSize: 16, color: THEME.textSub, marginTop: 5, fontWeight: '500' },
  metaSub: { fontSize: 13, color: THEME.primary, marginTop: 4, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.textMain, marginBottom: 15, marginTop: 10 },
  workoutCard: { backgroundColor: THEME.card, padding: 20, borderRadius: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 15, borderWidth: 1, borderColor: THEME.border },
  workoutIconContainer: { width: 50, height: 50, borderRadius: 16, backgroundColor: THEME.iconBg, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  workoutInfo: { flex: 1 },
  workoutTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.textMain, marginBottom: 4 },
  workoutMeta: { fontSize: 13, color: THEME.textSub, fontWeight: '500' },
  playBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.primary, justifyContent: 'center', alignItems: 'center', paddingLeft: 3 },
  settingBtn: { backgroundColor: THEME.card, borderWidth: 1, borderColor: THEME.isDark ? '#442222' : '#FFdddd', padding: 20, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  logoutText: { color: '#E36A6A', fontWeight: 'bold', fontSize: 16 }
});
