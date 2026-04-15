import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

import { useAppTheme } from '../theme/useAppTheme';

export default function HomeScreen({ navigation }) {
  const { profile, dailyLog } = useStore();
  const THEME = useAppTheme();
  const styles = getStyles(THEME);

  const calsLeft = Math.max(0, profile.targetCalories - dailyLog.caloriesConsumed);
  const calPercent = Math.min(100, (dailyLog.caloriesConsumed / (profile.targetCalories || 1)) * 100);

  const formatTime = (timestamp) => {
    if (!timestamp) return '12:00 PM';
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getMealIcon = (index) => {
    if (index === 0) return 'coffee'; // breakfast
    if (index === 1) return 'utensils'; // lunch
    return 'utensils'; // dinner/snack
  };

  const getMealName = (index, name) => {
    if (name) return name;
    if (index === 0) return 'Breakfast';
    if (index === 1) return 'Lunch';
    if (index === 2) return 'Dinner';
    return 'Snack';
  };

  return (
    <View style={styles.flex1}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} bounces={false}>
        
        {/* Top Teal Header Section */}
        <View style={styles.topHeader}>
          <SafeAreaView>
            <View style={styles.headerRow}>
              <View style={styles.logoRow}>
                <FontAwesome5 name="fire" size={24} color="#FFF" />
                <Text style={styles.logoText}>Calorix</Text>
              </View>
              <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Profile')}>
                <FontAwesome5 name="heartbeat" size={16} color="#FFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.progressContainer}>
              <Text style={styles.progressLabel}>Today's Progress</Text>
              <Text style={styles.calsLeftText}>{calsLeft}</Text>
              <Text style={styles.calsRemainingLabel}>calories remaining</Text>

              <View style={styles.statsCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statCol}>
                    <Text style={styles.statTitle}>Goal</Text>
                    <Text style={styles.statValue}>{profile.targetCalories || 2100}</Text>
                  </View>
                  <View style={[styles.statCol, {alignItems: 'center'}]}>
                    <Text style={styles.statTitle}>Eaten</Text>
                    <Text style={styles.statValue}>{dailyLog.caloriesConsumed}</Text>
                  </View>
                  <View style={[styles.statCol, {alignItems: 'flex-end'}]}>
                    <Text style={styles.statTitle}>Remaining</Text>
                    <Text style={styles.statValue}>{calsLeft}</Text>
                  </View>
                </View>

                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${calPercent}%` }]} />
                </View>
              </View>
            </View>
          </SafeAreaView>
        </View>

        {/* Bottom White Section */}
        <View style={styles.bottomSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Today's Meals</Text>
            <TouchableOpacity>
              <FontAwesome5 name="search" size={18} color={THEME.primary} />
            </TouchableOpacity>
          </View>

          {dailyLog.meals.length === 0 ? (
             <View style={styles.emptyState}>
               <FontAwesome5 name="carrot" size={40} color={THEME.primary} style={{opacity: 0.5, marginBottom: 15}} />
               <Text style={styles.emptyText}>No meals logged yet today.</Text>
             </View>
          ) : (
            dailyLog.meals.map((meal, index) => (
              <View key={index} style={styles.mealCard}>
                <View style={styles.mealIconWrapper}>
                  <FontAwesome5 name={getMealIcon(index)} size={20} color={THEME.primary} />
                </View>
                <View style={styles.mealInfo}>
                  <Text style={styles.mealName}>{getMealName(index, meal.name)}</Text>
                  <Text style={styles.mealTime}>{formatTime(meal.timestamp)}</Text>
                  
                  {/* Mock tags based on macros/name */}
                  <View style={styles.tagsRow}>
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>{meal.protein}g Protein</Text>
                    </View>
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>{meal.carbs}g Carbs</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.mealRight}>
                  <Text style={styles.mealCalories}>{meal.calories} cal</Text>
                  <FontAwesome5 name="chevron-right" size={14} color="#CCC" style={{marginLeft: 10}} />
                </View>
              </View>
            ))
          )}
          
          <View style={{height: 120}} />
        </View>
      </ScrollView>

      {/* Floating Action Button - Camera */}
      <TouchableOpacity style={styles.fabBtn} onPress={() => navigation.navigate('Camera')} activeOpacity={0.8}>
        <FontAwesome5 name="plus" size={20} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (THEME) => StyleSheet.create({
  flex1: { flex: 1, backgroundColor: THEME.bg },
  scrollContent: { flexGrow: 1 },
  
  topHeader: { backgroundColor: THEME.primary, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, paddingBottom: 30, paddingTop: Platform.OS === 'android' ? 40 : 0 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, marginTop: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoText: { fontSize: 22, fontWeight: 'bold', color: '#FFF', marginLeft: 10 },
  headerIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  
  progressContainer: { paddingHorizontal: 25, marginTop: 40 },
  progressLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '600' },
  calsLeftText: { color: '#FFF', fontSize: 72, fontWeight: 'bold', marginVertical: -5, letterSpacing: -2 },
  calsRemainingLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginBottom: 25 },

  statsCard: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  statCol: { flex: 1 },
  statTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '500', marginBottom: 5 },
  statValue: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },

  progressBarTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: 6, backgroundColor: '#FFF', borderRadius: 3 },

  bottomSection: { paddingHorizontal: 25, paddingTop: 30, backgroundColor: THEME.bg, flex: 1 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.textMain },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
  emptyText: { color: THEME.textSub, fontSize: 16 },

  mealCard: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 20, borderWidth: 1, borderColor: THEME.cardOutline, marginBottom: 15 },
  mealIconWrapper: { width: 55, height: 55, borderRadius: 16, backgroundColor: THEME.iconBg, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  mealInfo: { flex: 1 },
  mealName: { fontSize: 17, fontWeight: '700', color: THEME.textMain, marginBottom: 4 },
  mealTime: { fontSize: 13, color: THEME.textSub, marginBottom: 8 },
  
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { backgroundColor: THEME.tagBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  tagText: { fontSize: 11, color: THEME.textSub, fontWeight: '500' },

  mealRight: { flexDirection: 'row', alignItems: 'center' },
  mealCalories: { fontSize: 16, fontWeight: 'bold', color: THEME.primary },

  fabBtn: { position: 'absolute', bottom: Platform.OS === 'ios' ? 40 : 30, right: 30, width: 65, height: 65, borderRadius: 32.5, backgroundColor: THEME.primary, justifyContent: 'center', alignItems: 'center', shadowColor: THEME.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 15, elevation: 8 }
});
