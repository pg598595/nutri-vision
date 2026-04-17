import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Platform, Animated, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';
import DailyMotivationModal from '../components/DailyMotivationModal';

const { width } = Dimensions.get('window');

// ── Colour constants for over-limit state ────────────────────────────────────
const OVER_BG      = '#C0392B';   // deep red header
const OVER_LIGHT   = '#E74C3C';   // lighter red accents
const WARN_BG      = '#FDEEEE';   // light red banner bg (light mode)
const WARN_BG_DARK = '#3D1515';   // dark mode banner bg

export default function HomeScreen({ navigation }) {
  const { profile, dailyLog, streak, lastMotivationDate, markMotivationShown, deleteMeal } = useStore();
  const THEME  = useAppTheme();
  const [showMotivation, setShowMotivation] = useState(false);

  // Show the daily motivation modal once per day
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    if (lastMotivationDate !== today) {
      // Small delay so the screen renders first
      const t = setTimeout(() => setShowMotivation(true), 600);
      return () => clearTimeout(t);
    }
  }, []);

  const target   = profile?.targetCalories || 2100;
  const consumed = dailyLog.caloriesConsumed;
  const calsLeft = target - consumed;                       // can be negative
  const isOver   = consumed >= target;
  const overBy   = isOver ? consumed - target : 0;
  const calPercent = Math.min(100, (consumed / (target || 1)) * 100);

  // ── Time-based greeting ──────────────────────────────────────────────────
  const getGreeting = () => {
    const h = new Date().getHours();
    if (h >= 5  && h < 12) return { text: 'Good morning',   emoji: '🌅' };
    if (h >= 12 && h < 17) return { text: 'Good afternoon', emoji: '☀️' };
    if (h >= 17 && h < 21) return { text: 'Good evening',   emoji: '🌆' };
    return                          { text: 'Good night',    emoji: '🌙' };
  };
  const greeting  = getGreeting();
  const firstName = profile?.name ? profile.name.split(' ')[0] : '';

  // ── Pulse animation for the warning badge ────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!isOver) { pulseAnim.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isOver]);

  const styles = getStyles(THEME, isOver);

  const formatTime = (timestamp) => {
    if (!timestamp) return '12:00 PM';
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getMealIcon = (index) => {
    if (index === 0) return 'coffee';
    if (index === 1) return 'utensils';
    return 'utensils';
  };

  const getMealName = (index, name) => {
    if (name)      return name;
    if (index === 0) return 'Breakfast';
    if (index === 1) return 'Lunch';
    if (index === 2) return 'Dinner';
    return 'Snack';
  };

  return (
    <View style={styles.flex1}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── TOP HEADER ─────────────────────────────────────────────────── */}
        <View style={styles.topHeader}>
          <SafeAreaView>
            {/* Logo row */}
            <View style={styles.headerRow}>
              <View style={styles.logoRow}>
                <FontAwesome5
                  name={isOver ? 'exclamation-triangle' : 'fire'}
                  size={22} color="#FFF"
                />
                <Text style={styles.logoText}>Calorix</Text>
              </View>

              <View style={styles.headerRight}>
                {/* Streak badge */}
                {streak > 0 && (
                  <View style={styles.streakBadge}>
                    <Text style={styles.streakEmoji}>🔥</Text>
                    <Text style={styles.streakCount}>{streak}</Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.headerIconBtn}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <FontAwesome5 name="heartbeat" size={16} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── PROGRESS SECTION ───────────────────────────────────────── */}
            <View style={styles.progressContainer}>
              {/* Personalised greeting */}
              <View style={styles.greetingRow}>
                <Text style={styles.greetingEmoji}>{greeting.emoji}</Text>
                <View>
                  <Text style={styles.greetingText}>
                    {greeting.text}{firstName ? `, ${firstName}` : ''}!
                  </Text>
                  <Text style={styles.progressLabel}>
                    {isOver ? '⚠️  Daily limit reached' : "Here's today's summary"}
                  </Text>
                </View>
              </View>

              {/* Big number */}
              {isOver ? (
                <>
                  <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <Text style={styles.calsOverText}>+{overBy}</Text>
                  </Animated.View>
                  <Text style={styles.calsRemainingLabel}>calories OVER your limit</Text>
                </>
              ) : (
                <>
                  <Text style={styles.calsLeftText}>{calsLeft}</Text>
                  <Text style={styles.calsRemainingLabel}>calories remaining</Text>
                </>
              )}

              {/* Stats card */}
              <View style={styles.statsCard}>
                <View style={styles.statsRow}>
                  <View style={styles.statCol}>
                    <Text style={styles.statTitle}>Goal</Text>
                    <Text style={styles.statValue}>{target}</Text>
                  </View>
                  <View style={[styles.statCol, { alignItems: 'center' }]}>
                    <Text style={styles.statTitle}>Eaten</Text>
                    <Text style={[styles.statValue, isOver && styles.statValueOver]}>
                      {consumed}
                    </Text>
                  </View>
                  <View style={[styles.statCol, { alignItems: 'flex-end' }]}>
                    <Text style={styles.statTitle}>{isOver ? 'Over by' : 'Remaining'}</Text>
                    <Text style={[styles.statValue, isOver && styles.statValueOver]}>
                      {isOver ? overBy : calsLeft}
                    </Text>
                  </View>
                </View>

                {/* Progress bar */}
                <View style={styles.progressBarTrack}>
                  {/* Baseline fill (0–100%) */}
                  <View style={[styles.progressBarFill, { width: `${calPercent}%` }]} />
                  {/* If over, show a full-width overflow bar on top */}
                  {isOver && <View style={styles.progressBarOverflow} />}
                </View>
                {isOver && (
                  <Text style={styles.progressBarLabel}>
                    {Math.round((consumed / target) * 100)}% of daily limit consumed
                  </Text>
                )}
              </View>
            </View>
          </SafeAreaView>
        </View>

        {/* ── OVER-LIMIT WARNING BANNER ───────────────────────────────────── */}
        {isOver && (
          <View style={styles.warningBanner}>
            <View style={styles.warningIconWrap}>
              <FontAwesome5 name="ban" size={24} color={OVER_LIGHT} />
            </View>
            <View style={styles.warningTextWrap}>
              <Text style={styles.warningTitle}>Don't eat anything else today!</Text>
              <Text style={styles.warningBody}>
                You've exceeded your {target.toLocaleString()} kcal daily goal by{' '}
                <Text style={{ fontWeight: 'bold' }}>{overBy} kcal</Text>. Rest,
                hydrate, and start fresh tomorrow 💪
              </Text>
            </View>
          </View>
        )}

        {/* ── MEALS LIST ─────────────────────────────────────────────────── */}
        <View style={styles.bottomSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Today's Meals</Text>
            <TouchableOpacity>
              <FontAwesome5 name="search" size={18} color={THEME.primary} />
            </TouchableOpacity>
          </View>

          {dailyLog.meals.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome5
                name="carrot" size={40} color={THEME.primary}
                style={{ opacity: 0.5, marginBottom: 15 }}
              />
              <Text style={styles.emptyText}>No meals logged yet today.</Text>
            </View>
          ) : (
            dailyLog.meals.map((meal, index) => (
              <View
                key={index}
                style={[
                  styles.mealCard,
                  isOver && styles.mealCardOver,
                ]}
              >
                <View style={[styles.mealIconWrapper, isOver && styles.mealIconWrapperOver]}>
                  <FontAwesome5
                    name={getMealIcon(index)} size={20}
                    color={isOver ? OVER_LIGHT : THEME.primary}
                  />
                </View>
                <View style={styles.mealInfo}>
                  <Text style={styles.mealName}>{getMealName(index, meal.name)}</Text>
                  <Text style={styles.mealTime}>{formatTime(meal.timestamp)}</Text>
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
                  <Text style={[styles.mealCalories, isOver && { color: OVER_LIGHT }]}>
                    {meal.calories} cal
                  </Text>
                  {/* Delete meal */}
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() =>
                      Alert.alert(
                        'Remove Meal',
                        `Remove "${getMealName(index, meal.name)}" (${meal.calories} cal)?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Remove', style: 'destructive', onPress: () => deleteMeal(index) },
                        ]
                      )
                    }
                  >
                    <FontAwesome5 name="trash-alt" size={13} color="#CCC" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {/* ── FAB: always active — users can log even when over limit ──────── */}
      <TouchableOpacity
        style={styles.fabBtn}
        onPress={() => navigation.navigate('Camera')}
        activeOpacity={0.8}
      >
        <FontAwesome5 name="plus" size={20} color="#FFF" />
      </TouchableOpacity>
      {/* ── Daily Motivation Modal ─────────────────────────────────── */}
      <DailyMotivationModal
        visible={showMotivation}
        onClose={() => {
          setShowMotivation(false);
          markMotivationShown();
        }}
      />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const getStyles = (THEME, isOver) =>
  StyleSheet.create({
    flex1:         { flex: 1, backgroundColor: THEME.bg },
    scrollContent: { flexGrow: 1 },

    // Header flips to red when over limit
    topHeader: {
      backgroundColor:        isOver ? OVER_BG : THEME.primary,
      borderBottomLeftRadius:  40,
      borderBottomRightRadius: 40,
      paddingBottom:           30,
      paddingTop:              Platform.OS === 'android' ? 40 : 0,
    },

    headerRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, marginTop: 10 },
    logoRow:      { flexDirection: 'row', alignItems: 'center' },
    logoText:     { fontSize: 22, fontWeight: 'bold', color: '#FFF', marginLeft: 10 },
    headerRight:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
    headerIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    streakBadge:  { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, gap: 4 },
    streakEmoji:  { fontSize: 16 },
    streakCount:  { color: '#FFF', fontWeight: 'bold', fontSize: 15 },

    progressContainer:   { paddingHorizontal: 25, marginTop: 28 },
    progressLabel:       { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '500', marginTop: 2 },

    // Greeting row
    greetingRow:   { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    greetingEmoji: { fontSize: 34 },
    greetingText:  { color: '#FFF', fontSize: 22, fontWeight: 'bold', letterSpacing: -0.3 },

    // Normal big number (green mode)
    calsLeftText:        { color: '#FFF', fontSize: 72, fontWeight: 'bold', marginVertical: -5, letterSpacing: -2 },
    // Over-limit big number (red/pulsing)
    calsOverText:        { color: '#FFD6D6', fontSize: 68, fontWeight: 'bold', letterSpacing: -2, marginVertical: -5 },

    calsRemainingLabel:  { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginBottom: 25 },

    statsCard:           { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 20 },
    statsRow:            { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    statCol:             { flex: 1 },
    statTitle:           { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '500', marginBottom: 5 },
    statValue:           { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
    statValueOver:       { color: '#FFD6D6' },  // pale red tint for "over" values

    // Progress bar
    progressBarTrack:    { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' },
    progressBarFill:     { height: 8, backgroundColor: isOver ? '#FF8A8A' : '#FFF', borderRadius: 4 },
    progressBarOverflow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FF4D4D', borderRadius: 4 },
    progressBarLabel:    { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 8, textAlign: 'right' },

    // ── Warning banner ─────────────────────────────────────────────────────
    warningBanner: {
      marginHorizontal: 20,
      marginTop:        20,
      borderRadius:     18,
      padding:          18,
      flexDirection:    'row',
      alignItems:       'flex-start',
      backgroundColor:  THEME.isDark ? WARN_BG_DARK : WARN_BG,
      borderWidth:      1.5,
      borderColor:      OVER_LIGHT + '55',
    },
    warningIconWrap: {
      width:            44,
      height:           44,
      borderRadius:     22,
      backgroundColor:  OVER_LIGHT + '20',
      justifyContent:   'center',
      alignItems:       'center',
      marginRight:      14,
    },
    warningTextWrap: { flex: 1 },
    warningTitle:    { fontSize: 15, fontWeight: 'bold', color: OVER_LIGHT, marginBottom: 5 },
    warningBody:     { fontSize: 13, color: THEME.textSub, lineHeight: 20 },

    // ── Bottom section ──────────────────────────────────────────────────────
    bottomSection:    { paddingHorizontal: 25, paddingTop: 30, backgroundColor: THEME.bg, flex: 1 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sectionTitle:     { fontSize: 20, fontWeight: 'bold', color: THEME.textMain },
    emptyState:       { alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
    emptyText:        { color: THEME.textSub, fontSize: 16 },

    // Meal cards — get a red border tint when over limit
    mealCard: {
      flexDirection:  'row',
      alignItems:     'center',
      padding:        15,
      borderRadius:   20,
      borderWidth:    1,
      borderColor:    THEME.cardOutline,
      marginBottom:   15,
    },
    mealCardOver: {
      borderColor: OVER_LIGHT + '55',
      backgroundColor: THEME.isDark ? '#2A1515' : '#FFF8F8',
    },
    mealIconWrapper:     { width: 55, height: 55, borderRadius: 16, backgroundColor: THEME.iconBg, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    mealIconWrapperOver: { backgroundColor: THEME.isDark ? '#3D1515' : '#FFE8E8' },

    mealInfo:     { flex: 1 },
    mealName:     { fontSize: 17, fontWeight: '700', color: THEME.textMain, marginBottom: 4 },
    mealTime:     { fontSize: 13, color: THEME.textSub, marginBottom: 8 },
    tagsRow:      { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag:          { backgroundColor: THEME.tagBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
    tagText:      { fontSize: 11, color: THEME.textSub, fontWeight: '500' },
    mealRight:    { flexDirection: 'row', alignItems: 'center', gap: 10 },
    mealCalories: { fontSize: 16, fontWeight: 'bold', color: THEME.primary },
    deleteBtn:    { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.isDark ? '#2A2A2A' : '#F5F5F5' },

    // FAB — always teal and active
    fabBtn: {
      position:        'absolute',
      bottom:          Platform.OS === 'ios' ? 40 : 30,
      right:           30,
      width:           65,
      height:          65,
      borderRadius:    32.5,
      backgroundColor: THEME.primary,
      justifyContent:  'center',
      alignItems:      'center',
      shadowColor:     THEME.primary,
      shadowOffset:    { width: 0, height: 10 },
      shadowOpacity:   0.3,
      shadowRadius:    15,
      elevation:       8,
    },
  });
