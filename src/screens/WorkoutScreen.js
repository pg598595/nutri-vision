import React, { useState, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, Alert, Animated, Platform, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useAppTheme } from '../theme/useAppTheme';

const SW = Dimensions.get('window').width;
const CARD_GAP   = 12;
const CARD_MX    = 20;
const GRID_CARD_W = (SW - CARD_MX * 2 - CARD_GAP) / 2;

// ─── Filter categories ────────────────────────────────────────────────────────
const FILTERS = [
  { label: 'All',       color: '#0CA789' },
  { label: 'Full Body', color: '#E74C3C' },
  { label: 'Home',      color: '#27AE60' },
  { label: 'Gym',       color: '#8E44AD' },
  { label: 'Seated',    color: '#3498DB' },
  { label: 'HIIT',      color: '#E67E22' },
  { label: 'Yoga',      color: '#1ABC9C' },
  { label: 'Cardio',    color: '#F39C12' },
  { label: 'Core',      color: '#9B59B6' },
  { label: 'Stretch',   color: '#16A085' },
];

// ─── Quick workout database (54 entries) ──────────────────────────────────────
const QUICK_WORKOUTS = [
  // Full Body
  { id: 1,  name: 'Burpees',            type: 'Full Body', emoji: '🔥', duration: 10, calories: 120, intensity: 'High',     youtubeQuery: 'burpees full body workout beginners' },
  { id: 2,  name: 'Mountain Climbers',  type: 'Full Body', emoji: '⛰️', duration: 12, calories: 100, intensity: 'High',     youtubeQuery: 'mountain climbers exercise full body' },
  { id: 3,  name: 'Jumping Jacks',      type: 'Full Body', emoji: '⚡', duration: 15, calories: 110, intensity: 'Moderate', youtubeQuery: 'jumping jacks cardio workout full body' },
  { id: 4,  name: 'Bear Crawls',        type: 'Full Body', emoji: '🐻', duration: 10, calories: 90,  intensity: 'Moderate', youtubeQuery: 'bear crawl exercise full body strength' },
  { id: 5,  name: 'Inchworms',          type: 'Full Body', emoji: '🐛', duration: 10, calories: 70,  intensity: 'Low',      youtubeQuery: 'inchworm exercise full body tutorial' },
  { id: 6,  name: '7-Minute Blast',     type: 'Full Body', emoji: '7️⃣', duration: 7,  calories: 80,  intensity: 'High',     youtubeQuery: '7 minute full body workout home no equipment' },
  // Home
  { id: 7,  name: 'Push-ups',           type: 'Home', emoji: '💪', duration: 10, calories: 80,  intensity: 'Moderate', youtubeQuery: 'push ups home workout no equipment' },
  { id: 8,  name: 'Bodyweight Squats',  type: 'Home', emoji: '🦵', duration: 12, calories: 90,  intensity: 'Moderate', youtubeQuery: 'bodyweight squats home workout legs' },
  { id: 9,  name: 'Lunges',             type: 'Home', emoji: '🚶', duration: 12, calories: 85,  intensity: 'Moderate', youtubeQuery: 'lunges home workout legs glutes' },
  { id: 10, name: 'Plank Variations',   type: 'Home', emoji: '📐', duration: 8,  calories: 55,  intensity: 'Moderate', youtubeQuery: 'plank variations home workout core' },
  { id: 11, name: 'Tricep Dips',        type: 'Home', emoji: '🪑', duration: 10, calories: 65,  intensity: 'Low',      youtubeQuery: 'tricep dips chair home workout arms' },
  { id: 12, name: 'Wall Sit',           type: 'Home', emoji: '🧱', duration: 8,  calories: 50,  intensity: 'Moderate', youtubeQuery: 'wall sit exercise home legs' },
  // Gym
  { id: 13, name: 'Bench Press',        type: 'Gym', emoji: '🏋️', duration: 20, calories: 150, intensity: 'High',     youtubeQuery: 'bench press proper form tutorial gym' },
  { id: 14, name: 'Deadlift',           type: 'Gym', emoji: '⚙️', duration: 20, calories: 180, intensity: 'High',     youtubeQuery: 'deadlift proper form beginners gym' },
  { id: 15, name: 'Lat Pulldown',       type: 'Gym', emoji: '🔽', duration: 15, calories: 120, intensity: 'Moderate', youtubeQuery: 'lat pulldown gym back workout form' },
  { id: 16, name: 'Cable Rows',         type: 'Gym', emoji: '🚣', duration: 15, calories: 110, intensity: 'Moderate', youtubeQuery: 'cable rows back workout gym' },
  { id: 17, name: 'Leg Press',          type: 'Gym', emoji: '🦿', duration: 20, calories: 160, intensity: 'High',     youtubeQuery: 'leg press machine gym leg workout' },
  { id: 18, name: 'Shoulder Press',     type: 'Gym', emoji: '🔝', duration: 15, calories: 130, intensity: 'High',     youtubeQuery: 'shoulder press gym workout tutorial' },
  // Seated
  { id: 19, name: 'Seated Leg Lifts',   type: 'Seated', emoji: '🪑', duration: 8,  calories: 40, intensity: 'Low', youtubeQuery: 'seated leg lifts chair workout' },
  { id: 20, name: 'Desk Stretches',     type: 'Seated', emoji: '🖥️', duration: 5,  calories: 20, intensity: 'Low', youtubeQuery: 'desk stretches office workout sitting' },
  { id: 21, name: 'Seated Twists',      type: 'Seated', emoji: '🔄', duration: 8,  calories: 30, intensity: 'Low', youtubeQuery: 'seated twists core exercise chair' },
  { id: 22, name: 'Chair Squats',       type: 'Seated', emoji: '💺', duration: 10, calories: 55, intensity: 'Low', youtubeQuery: 'chair squats exercise desk office workout' },
  { id: 23, name: 'Seated Calf Raises', type: 'Seated', emoji: '🦶', duration: 8,  calories: 30, intensity: 'Low', youtubeQuery: 'seated calf raises office exercise' },
  { id: 24, name: 'Neck Rolls',         type: 'Seated', emoji: '🔃', duration: 5,  calories: 15, intensity: 'Low', youtubeQuery: 'neck rolls stretches office desk pain relief' },
  // HIIT
  { id: 25, name: 'Tabata Sprint',      type: 'HIIT', emoji: '💨', duration: 20, calories: 250, intensity: 'High', youtubeQuery: 'tabata sprint HIIT workout home' },
  { id: 26, name: 'Jump Rope HIIT',     type: 'HIIT', emoji: '🪢', duration: 15, calories: 200, intensity: 'High', youtubeQuery: 'jump rope HIIT workout home calorie burn' },
  { id: 27, name: 'Plyometric Squats',  type: 'HIIT', emoji: '🏀', duration: 12, calories: 130, intensity: 'High', youtubeQuery: 'plyometric jump squats HIIT cardio' },
  { id: 28, name: 'High Knees',         type: 'HIIT', emoji: '🏃', duration: 10, calories: 100, intensity: 'High', youtubeQuery: 'high knees HIIT cardio workout fat burn' },
  { id: 29, name: 'Sprint Intervals',   type: 'HIIT', emoji: '⚡', duration: 20, calories: 220, intensity: 'High', youtubeQuery: 'sprint interval training HIIT home' },
  { id: 30, name: 'Box Jumps',          type: 'HIIT', emoji: '📦', duration: 15, calories: 160, intensity: 'High', youtubeQuery: 'box jumps HIIT workout plyometric' },
  // Yoga
  { id: 31, name: 'Sun Salutation',     type: 'Yoga', emoji: '🌅', duration: 15, calories: 65,  intensity: 'Low',      youtubeQuery: 'sun salutation yoga beginners morning routine' },
  { id: 32, name: 'Vinyasa Flow',       type: 'Yoga', emoji: '🌊', duration: 20, calories: 90,  intensity: 'Moderate', youtubeQuery: 'vinyasa flow yoga full body beginners' },
  { id: 33, name: 'Power Yoga',         type: 'Yoga', emoji: '🔥', duration: 30, calories: 150, intensity: 'High',     youtubeQuery: 'power yoga full body workout strength' },
  { id: 34, name: 'Yin Yoga',           type: 'Yoga', emoji: '🕯️', duration: 30, calories: 55,  intensity: 'Low',      youtubeQuery: 'yin yoga deep stretch relaxing flexibility' },
  { id: 35, name: 'Yoga for Core',      type: 'Yoga', emoji: '🧘', duration: 20, calories: 80,  intensity: 'Moderate', youtubeQuery: 'yoga core workout abs strengthening' },
  { id: 36, name: 'Bedtime Yoga',       type: 'Yoga', emoji: '🌙', duration: 15, calories: 40,  intensity: 'Low',      youtubeQuery: 'bedtime yoga relaxing sleep night routine' },
  // Cardio
  { id: 37, name: 'Dance Cardio',       type: 'Cardio', emoji: '💃', duration: 30, calories: 240, intensity: 'Moderate', youtubeQuery: 'dance cardio workout home fun beginners' },
  { id: 38, name: 'Step Aerobics',      type: 'Cardio', emoji: '🪜', duration: 25, calories: 200, intensity: 'Moderate', youtubeQuery: 'step aerobics workout home cardio' },
  { id: 39, name: 'Shadow Boxing',      type: 'Cardio', emoji: '🥊', duration: 20, calories: 180, intensity: 'High',     youtubeQuery: 'shadow boxing cardio workout home fat burn' },
  { id: 40, name: 'Power Walking',      type: 'Cardio', emoji: '🚶', duration: 30, calories: 160, intensity: 'Low',      youtubeQuery: 'power walking exercise cardio treadmill' },
  { id: 41, name: 'Cycling Intervals',  type: 'Cardio', emoji: '🚴', duration: 25, calories: 220, intensity: 'High',     youtubeQuery: 'cycling interval cardio workout bike' },
  { id: 42, name: 'Stair Climbing',     type: 'Cardio', emoji: '🏗️', duration: 20, calories: 180, intensity: 'High',     youtubeQuery: 'stair climbing cardio home workout' },
  // Core
  { id: 43, name: 'Crunches',           type: 'Core', emoji: '🫁', duration: 10, calories: 60, intensity: 'Low',      youtubeQuery: 'crunches core ab workout proper form' },
  { id: 44, name: 'Russian Twists',     type: 'Core', emoji: '🔄', duration: 10, calories: 65, intensity: 'Moderate', youtubeQuery: 'russian twists core exercise obliques' },
  { id: 45, name: 'Bicycle Crunches',   type: 'Core', emoji: '🚲', duration: 10, calories: 70, intensity: 'Moderate', youtubeQuery: 'bicycle crunches core ab workout' },
  { id: 46, name: 'Flutter Kicks',      type: 'Core', emoji: '👟', duration: 8,  calories: 55, intensity: 'Moderate', youtubeQuery: 'flutter kicks ab core lower abs workout' },
  { id: 47, name: 'Dead Bug',           type: 'Core', emoji: '🐞', duration: 10, calories: 45, intensity: 'Low',      youtubeQuery: 'dead bug exercise core stability beginner' },
  { id: 48, name: 'Hollow Hold',        type: 'Core', emoji: '⚓', duration: 8,  calories: 40, intensity: 'Moderate', youtubeQuery: 'hollow hold core exercise gymnastics abs' },
  // Stretch
  { id: 49, name: 'Full Body Stretch',  type: 'Stretch', emoji: '🧘', duration: 10, calories: 25, intensity: 'Low', youtubeQuery: 'full body stretching routine morning flexibility' },
  { id: 50, name: 'Hip Flexor Stretch', type: 'Stretch', emoji: '🦵', duration: 8,  calories: 20, intensity: 'Low', youtubeQuery: 'hip flexor stretch tight hips pain relief' },
  { id: 51, name: 'Hamstring Stretch',  type: 'Stretch', emoji: '🦿', duration: 8,  calories: 15, intensity: 'Low', youtubeQuery: 'hamstring stretch flexibility increase' },
  { id: 52, name: 'Spinal Mobility',    type: 'Stretch', emoji: '🦴', duration: 10, calories: 20, intensity: 'Low', youtubeQuery: 'spinal mobility exercises back pain stiffness' },
  { id: 53, name: 'Chest Opener',       type: 'Stretch', emoji: '🫀', duration: 5,  calories: 12, intensity: 'Low', youtubeQuery: 'chest opener stretch posture improvement' },
  { id: 54, name: 'Foam Rolling',       type: 'Stretch', emoji: '🍙', duration: 15, calories: 30, intensity: 'Low', youtubeQuery: 'foam rolling full body recovery sore muscles' },
];

const INTENSITY_COLOR  = { Low: '#27AE60', Moderate: '#E67E22', High: '#E74C3C' };
const INTENSITY_FLAMES = { Low: '🔥', Moderate: '🔥🔥', High: '🔥🔥🔥' };

// ─── AI prompt builder ─────────────────────────────────────────────────────────
const buildPrompt = (profile, dailyLog) => {
  const target   = profile?.targetCalories || 2000;
  const consumed = dailyLog?.caloriesConsumed || 0;
  const isOver   = consumed > target;
  const diff     = Math.abs(target - consumed);
  const hour     = new Date().getHours();
  const timeOfDay = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  return `You are a certified personal trainer. Generate a personalised home workout plan.
USER: Goal=${profile?.goal}, Weight=${profile?.weight}kg, Height=${profile?.height}cm, Age=${profile?.age}, Gender=${profile?.gender}
Target: ${profile?.goal !== 'Maintain Weight' ? `${profile?.goal === 'Lose Weight' ? 'Lose' : 'Gain'} ${profile?.targetKg}kg in ${profile?.timelineWeeks}w` : 'Maintain'}
Calories: target=${target}, today=${consumed} (${isOver ? diff + ' OVER' : diff + ' remaining'}), Time=${timeOfDay}
Rules: ${isOver ? 'User exceeded calories — suggest higher-intensity workouts' : 'User on track — balanced plan'}. All workouts HOME, NO equipment. Exactly 5 workouts.
Respond ONLY with valid JSON (no markdown):
{"planTitle":"string","totalCalories":number,"message":"1-sentence personalised insight","workouts":[{"name":"string","duration":number,"caloriesBurned":number,"intensity":"Low"|"Moderate"|"High","category":"Cardio"|"Strength"|"HIIT"|"Yoga"|"Core"|"Flexibility","description":"2 sentences max","youtubeQuery":"specific optimised YouTube search query"}]}`.trim();
};

// ─────────────────────────────────────────────────────────────────────────────
export default function WorkoutScreen() {
  const { profile, dailyLog } = useStore();
  const THEME  = useAppTheme();
  const styles = getStyles(THEME);

  const [activeFilter, setActiveFilter] = useState('All');
  const [plan, setPlan]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const spinVal = useRef(new Animated.Value(0)).current;
  const spin = spinVal.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const startSpin = () => { spinVal.setValue(0); Animated.loop(Animated.timing(spinVal, { toValue: 1, duration: 900, useNativeDriver: true })).start(); };

  const target   = profile?.targetCalories || 2000;
  const consumed = dailyLog?.caloriesConsumed || 0;
  const isOver   = consumed > target;
  const diff     = Math.abs(target - consumed);

  // ── Filter workouts ────────────────────────────────────────────────────────
  const filtered = useMemo(() =>
    activeFilter === 'All'
      ? QUICK_WORKOUTS
      : QUICK_WORKOUTS.filter(w => w.type === activeFilter),
    [activeFilter]
  );

  // Counts per filter
  const counts = useMemo(() => {
    const c = { All: QUICK_WORKOUTS.length };
    FILTERS.slice(1).forEach(f => {
      c[f.label] = QUICK_WORKOUTS.filter(w => w.type === f.label).length;
    });
    return c;
  }, []);

  // Chunk into rows of 2 for the grid
  const rows = useMemo(() => {
    const r = [];
    for (let i = 0; i < filtered.length; i += 2) r.push([filtered[i], filtered[i + 1] || null]);
    return r;
  }, [filtered]);

  // ── AI generate ────────────────────────────────────────────────────────────
  const generatePlan = async () => {
    setLoading(true); setError(null); startSpin();
    try {
      const res = await fetch(
        'https://forgptuse.openai.azure.com/openai/deployments/gpt-4.1/chat/completions?api-version=2025-01-01-preview',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'api-key': 'ABEtZBzk4neYG7Jdk4Nh3LVzzzsHQqeNbWIpmQqLJKuH8guWtcTtJQQJ99CCACYeBjFXJ3w3AAABACOG7n8I' },
          body: JSON.stringify({ messages: [{ role: 'user', content: buildPrompt(profile, dailyLog) }], max_tokens: 1000, temperature: 0.7 }),
        }
      );
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      let content = (data.choices?.[0]?.message?.content ?? '').replace(/```json/gi, '').replace(/```/gi, '').trim();
      setPlan(JSON.parse(content));
    } catch (e) {
      setError('Could not generate plan. Check your connection and try again.');
    } finally {
      setLoading(false); spinVal.stopAnimation();
    }
  };

  const openYouTube = (query) => Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`);

  const filterColor = (label) => FILTERS.find(f => f.label === label)?.color ?? THEME.primary;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── HEADER ──────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🏋️ Workouts</Text>
          <Text style={styles.headerSub}>Quick workouts + AI personalised plan</Text>
        </View>

        {/* ── TODAY'S CALORIE CONTEXT ──────────────────────────────────── */}
        <View style={[styles.contextCard, { borderColor: isOver ? '#E74C3C55' : THEME.primary + '55' }]}>
          <View style={styles.contextRow}>
            <CtxStat label="Eaten"     value={consumed} color={THEME.textMain} THEME={THEME} />
            <View style={styles.ctxDiv} />
            <CtxStat label="Goal"      value={target}   color={THEME.textMain} THEME={THEME} />
            <View style={styles.ctxDiv} />
            <CtxStat label={isOver ? 'Over by' : 'Remaining'} value={isOver ? `+${diff}` : `−${diff}`} color={isOver ? '#E74C3C' : '#27AE60'} THEME={THEME} />
          </View>
          <View style={[styles.contextHint, { backgroundColor: isOver ? '#FFF0F0' : '#F0FDF8' }]}>
            <FontAwesome5 name={isOver ? 'fire' : 'check-circle'} size={12} color={isOver ? '#E74C3C' : '#27AE60'} />
            <Text style={[styles.contextHintText, { color: isOver ? '#E74C3C' : '#27AE60' }]}>
              {isOver ? `${diff} kcal over today — burn it with an intense workout!` : `${diff} kcal left — stay on track!`}
            </Text>
          </View>
        </View>

        {/* ════════════════════════════════════════════════════════════════
            SECTION 1 — QUICK WORKOUTS
        ════════════════════════════════════════════════════════════════ */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>⚡ Quick Workouts</Text>
          <Text style={styles.sectionSub}>{filtered.length} workouts</Text>
        </View>

        {/* ── FILTER PILLS ─────────────────────────────────────────────── */}
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
        >
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.label;
            const fColor   = f.color;
            return (
              <TouchableOpacity
                key={f.label}
                style={[
                  styles.pill,
                  isActive
                    ? { backgroundColor: fColor, borderColor: fColor }
                    : { backgroundColor: THEME.card, borderColor: THEME.border },
                ]}
                onPress={() => setActiveFilter(f.label)}
                activeOpacity={0.75}
              >
                <Text style={[styles.pillText, isActive && { color: '#FFF' }]}>{f.label}</Text>
                <View style={[styles.pillCount, isActive ? { backgroundColor: 'rgba(255,255,255,0.28)' } : { backgroundColor: THEME.border }]}>
                  <Text style={[styles.pillCountText, isActive && { color: '#FFF' }]}>{counts[f.label]}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── WORKOUT GRID ─────────────────────────────────────────────── */}
        <View style={styles.grid}>
          {rows.map((row, ri) => (
            <View key={ri} style={styles.gridRow}>
              {row.map((workout, wi) =>
                workout
                  ? <QuickCard key={workout.id} workout={workout} onYouTube={openYouTube} THEME={THEME} styles={styles} />
                  : <View key={wi} style={{ width: GRID_CARD_W }} />
              )}
            </View>
          ))}
        </View>

        {/* ════════════════════════════════════════════════════════════════
            SECTION 2 — AI PERSONALISED PLAN
        ════════════════════════════════════════════════════════════════ */}
        <View style={[styles.sectionHeader, { marginTop: 8 }]}>
          <Text style={styles.sectionTitle}>🤖 AI Personalised Plan</Text>
          <Text style={styles.sectionSub}>Tailored to you</Text>
        </View>

        <TouchableOpacity
          style={[styles.generateBtn, loading && { opacity: 0.75 }]}
          onPress={generatePlan} disabled={loading} activeOpacity={0.85}
        >
          {loading
            ? <><Animated.View style={{ transform: [{ rotate: spin }] }}><FontAwesome5 name="sync-alt" size={16} color="#FFF" /></Animated.View><Text style={styles.generateBtnText}>AI is building your plan…</Text></>
            : <><FontAwesome5 name="magic" size={16} color="#FFF" /><Text style={styles.generateBtnText}>{plan ? 'Regenerate ✨' : 'Generate My Plan ✨'}</Text></>
          }
        </TouchableOpacity>

        {error && (
          <View style={styles.errorCard}>
            <FontAwesome5 name="exclamation-circle" size={15} color="#E74C3C" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {plan && !loading && (
          <>
            <View style={styles.planMeta}>
              <Text style={styles.planTitle}>{plan.planTitle}</Text>
              <Text style={styles.planMessage}>{plan.message}</Text>
            </View>

            {plan.workouts?.map((w, i) => (
              <AiCard key={i} workout={w} onYouTube={openYouTube} THEME={THEME} styles={styles} />
            ))}

            {/* Total burn */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <SumStat icon="fire-alt"  iconColor="#E74C3C" label="Total burn"  value={`${plan.totalCalories} kcal`} THEME={THEME} />
                <View style={styles.sumDiv} />
                <SumStat icon="clock"     iconColor={THEME.primary} label="Total time"  value={`${plan.workouts?.reduce((s,w)=>s+(w.duration||0),0)} min`} THEME={THEME} />
                <View style={styles.sumDiv} />
                <SumStat icon="dumbbell"  iconColor="#8E44AD" label="Exercises"   value={plan.workouts?.length ?? 0} THEME={THEME} />
              </View>
              {(() => {
                const net = consumed - (plan.totalCalories ?? 0);
                const good = net < target;
                return (
                  <View style={[styles.netRow, { backgroundColor: good ? '#F0FDF8' : '#FFF8F0' }]}>
                    <FontAwesome5 name={good ? 'check-circle' : 'info-circle'} size={13} color={good ? '#27AE60' : '#E67E22'} />
                    <Text style={[styles.netText, { color: good ? '#27AE60' : '#E67E22' }]}>
                      {good
                        ? `All done → net ${net.toLocaleString()} kcal (${Math.abs(target - net).toLocaleString()} under goal) 🎯`
                        : `All done → net ${net.toLocaleString()} kcal (still ${Math.abs(net - target).toLocaleString()} over)`}
                    </Text>
                  </View>
                );
              })()}
            </View>
          </>
        )}

        {!plan && !loading && !error && (
          <View style={styles.aiEmpty}>
            <FontAwesome5 name="robot" size={40} color={THEME.border} />
            <Text style={styles.aiEmptyText}>
              Tap above and the AI will build a workout plan personalised specifically for your goal and today's calorie data.
            </Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Quick workout grid card ───────────────────────────────────────────────────
function QuickCard({ workout: w, onYouTube, THEME, styles }) {
  const iColor = INTENSITY_COLOR[w.intensity] ?? '#888';
  return (
    <View style={[styles.gridCard, { borderColor: THEME.border }]}>
      {/* Emoji + intensity */}
      <View style={styles.gridCardTop}>
        <Text style={styles.gridEmoji}>{w.emoji}</Text>
        <View style={[styles.intensityDot, { backgroundColor: iColor }]}>
          <Text style={styles.intensityDotText}>{w.intensity[0]}</Text>
        </View>
      </View>
      <Text style={styles.gridName} numberOfLines={2}>{w.name}</Text>
      <Text style={styles.gridType}>{w.type}</Text>
      {/* Stats */}
      <View style={styles.gridStats}>
        <View style={styles.gridStat}>
          <FontAwesome5 name="clock" size={9} color={THEME.textSub} />
          <Text style={styles.gridStatText}>{w.duration}m</Text>
        </View>
        <View style={[styles.gridStat, { backgroundColor: iColor + '18' }]}>
          <Text style={[styles.gridStatText, { color: iColor, fontWeight: '700' }]}>🔥{w.calories}</Text>
        </View>
      </View>
      <Text style={styles.flameRow}>{INTENSITY_FLAMES[w.intensity]}</Text>
      {/* YouTube */}
      <TouchableOpacity style={styles.gridYtBtn} onPress={() => onYouTube(w.youtubeQuery)} activeOpacity={0.8}>
        <FontAwesome5 name="youtube" size={11} color="#FFF" solid />
        <Text style={styles.gridYtText}>Watch</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── AI plan workout card ──────────────────────────────────────────────────────
const AI_CAT_META = {
  Cardio:      { icon: 'running',             color: '#E74C3C' },
  Strength:    { icon: 'dumbbell',            color: '#8E44AD' },
  HIIT:        { icon: 'bolt',                color: '#E67E22' },
  Yoga:        { icon: 'pray',                color: '#1ABC9C' },
  Core:        { icon: 'compress-arrows-alt', color: '#3498DB' },
  Flexibility: { icon: 'child',               color: '#27AE60' },
};

function AiCard({ workout: w, onYouTube, THEME, styles }) {
  const cat    = AI_CAT_META[w.category] ?? AI_CAT_META.Cardio;
  const iColor = INTENSITY_COLOR[w.intensity] ?? '#888';
  const flames = INTENSITY_FLAMES[w.intensity] ?? '🔥';
  return (
    <View style={styles.aiCard}>
      <View style={styles.aiCardTop}>
        <View style={[styles.aiCatIcon, { backgroundColor: cat.color + '20' }]}>
          <FontAwesome5 name={cat.icon} size={20} color={cat.color} />
        </View>
        <View style={styles.aiCardInfo}>
          <Text style={styles.aiName}>{w.name}</Text>
          <View style={styles.aiMeta}>
            <View style={[styles.aiTag, { backgroundColor: cat.color + '18' }]}>
              <Text style={[styles.aiTagText, { color: cat.color }]}>{w.category}</Text>
            </View>
            <FontAwesome5 name="clock" size={10} color={THEME.textSub} />
            <Text style={styles.aiMetaText}>{w.duration} min</Text>
          </View>
        </View>
        <View style={styles.aiCalBadge}>
          <Text style={styles.aiCalVal}>{w.caloriesBurned}</Text>
          <Text style={styles.aiCalLabel}>kcal</Text>
        </View>
      </View>
      <View style={styles.aiIntensityRow}>
        <View style={[styles.aiIntBar, { backgroundColor: iColor + '20' }]}>
          <View style={[styles.aiIntFill, { width: w.intensity==='Low'?'33%':w.intensity==='Moderate'?'66%':'100%', backgroundColor: iColor }]} />
        </View>
        <Text style={[styles.aiIntLabel, { color: iColor }]}>{flames} {w.intensity}</Text>
      </View>
      <Text style={styles.aiDesc}>{w.description}</Text>
      <TouchableOpacity style={styles.ytBtn} onPress={() => onYouTube(w.youtubeQuery)} activeOpacity={0.85}>
        <FontAwesome5 name="youtube" size={14} color="#FFF" solid />
        <Text style={styles.ytBtnText}>Watch on YouTube</Text>
        <FontAwesome5 name="external-link-alt" size={10} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

// ─── Tiny stat helpers ─────────────────────────────────────────────────────────
function CtxStat({ label, value, color, THEME }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color }}>{value}</Text>
      <Text style={{ fontSize: 11, color: THEME.textSub, marginTop: 2 }}>{label}</Text>
    </View>
  );
}
function SumStat({ icon, iconColor, label, value, THEME }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <FontAwesome5 name={icon} size={18} color={iconColor} />
      <Text style={{ fontSize: 16, fontWeight: 'bold', color: THEME.textMain }}>{value}</Text>
      <Text style={{ fontSize: 10, color: THEME.textSub }}>{label}</Text>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const getStyles = (THEME) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingBottom: 20 },

  header: {
    backgroundColor: THEME.primary, paddingHorizontal: 24,
    paddingTop: 20, paddingBottom: 28,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 18,
  },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#FFF' },
  headerSub:   { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },

  contextCard: {
    marginHorizontal: 20, borderRadius: 18, borderWidth: 1.5,
    backgroundColor: THEME.card, padding: 16, marginBottom: 20,
  },
  contextRow:     { flexDirection: 'row', marginBottom: 12 },
  ctxDiv:         { width: 1, backgroundColor: THEME.border, marginVertical: 4 },
  contextHint:    { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10 },
  contextHintText: { fontSize: 12, fontWeight: '600', flex: 1 },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.textMain },
  sectionSub:   { fontSize: 12, color: THEME.textSub },

  // Filter pills
  pillsScroll: { paddingHorizontal: 20, gap: 8, paddingBottom: 4 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 50, borderWidth: 1.5,
  },
  pillText:      { fontSize: 13, fontWeight: '600', color: THEME.textMain },
  pillCount:     { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, minWidth: 22, alignItems: 'center' },
  pillCountText: { fontSize: 10, fontWeight: 'bold', color: THEME.textSub },

  // Grid
  grid:    { paddingHorizontal: CARD_MX, marginTop: 14 },
  gridRow: { flexDirection: 'row', gap: CARD_GAP, marginBottom: CARD_GAP },

  gridCard: {
    width: GRID_CARD_W, backgroundColor: THEME.card, borderRadius: 18,
    padding: 14, borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.04, shadowOffset: { width: 0, height: 3 }, shadowRadius: 6, elevation: 2,
  },
  gridCardTop:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  gridEmoji:     { fontSize: 28 },
  intensityDot:  { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  intensityDotText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  gridName:      { fontSize: 14, fontWeight: 'bold', color: THEME.textMain, marginBottom: 2, lineHeight: 19 },
  gridType:      { fontSize: 10, color: THEME.textSub, marginBottom: 8, fontWeight: '600' },
  gridStats:     { flexDirection: 'row', gap: 6, marginBottom: 6 },
  gridStat:      { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: THEME.border + '88', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  gridStatText:  { fontSize: 10, color: THEME.textSub },
  flameRow:      { fontSize: 10, marginBottom: 10 },
  gridYtBtn:     { backgroundColor: '#FF0000', borderRadius: 10, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  gridYtText:    { color: '#FFF', fontSize: 11, fontWeight: 'bold' },

  // AI section
  generateBtn: {
    marginHorizontal: 20, backgroundColor: THEME.primary, borderRadius: 14,
    paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, marginBottom: 18,
    shadowColor: THEME.primary, shadowOpacity: 0.3, shadowOffset: { width: 0, height: 5 }, shadowRadius: 10, elevation: 6,
  },
  generateBtnText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },

  errorCard: {
    marginHorizontal: 20, backgroundColor: '#FFF0F0', borderRadius: 12,
    padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14,
  },
  errorText: { color: '#E74C3C', fontSize: 12, flex: 1, lineHeight: 18 },

  planMeta:    { marginHorizontal: 20, marginBottom: 10 },
  planTitle:   { fontSize: 18, fontWeight: 'bold', color: THEME.textMain, marginBottom: 4 },
  planMessage: { fontSize: 12, color: THEME.textSub, lineHeight: 18 },

  aiCard: {
    marginHorizontal: 20, marginBottom: 14, backgroundColor: THEME.card,
    borderRadius: 18, padding: 18, borderWidth: 1, borderColor: THEME.border,
    shadowColor: '#000', shadowOpacity: 0.04, shadowOffset: { width: 0, height: 3 }, shadowRadius: 6, elevation: 2,
  },
  aiCardTop:  { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  aiCatIcon:  { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  aiCardInfo: { flex: 1 },
  aiName:     { fontSize: 15, fontWeight: 'bold', color: THEME.textMain, marginBottom: 5 },
  aiMeta:     { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  aiTag:      { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  aiTagText:  { fontSize: 10, fontWeight: '700' },
  aiMetaText: { fontSize: 11, color: THEME.textSub },
  aiCalBadge: { alignItems: 'center', backgroundColor: '#FFF3E0', borderRadius: 10, padding: 8, minWidth: 54 },
  aiCalVal:   { fontSize: 16, fontWeight: 'bold', color: '#E67E22' },
  aiCalLabel: { fontSize: 9, color: '#E67E22', fontWeight: '600' },
  aiIntensityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  aiIntBar:       { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  aiIntFill:      { height: 5, borderRadius: 3 },
  aiIntLabel:     { fontSize: 11, fontWeight: '600' },
  aiDesc:         { fontSize: 12, color: THEME.textSub, lineHeight: 18, marginBottom: 14 },

  ytBtn: {
    backgroundColor: '#FF0000', borderRadius: 10, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  ytBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },

  summaryCard: {
    marginHorizontal: 20, backgroundColor: THEME.card, borderRadius: 18,
    borderWidth: 1, borderColor: THEME.border, overflow: 'hidden', marginBottom: 6,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', padding: 18 },
  sumDiv:     { width: 1, backgroundColor: THEME.border, marginVertical: 6 },
  netRow:     { padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderTopWidth: 1, borderTopColor: THEME.border },
  netText:    { fontSize: 12, fontWeight: '600', flex: 1, lineHeight: 18 },

  aiEmpty: {
    marginHorizontal: 20, alignItems: 'center', paddingVertical: 30, gap: 12,
  },
  aiEmptyText: { fontSize: 13, color: THEME.textSub, textAlign: 'center', lineHeight: 20 },
});
