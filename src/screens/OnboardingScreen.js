import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';  // ✅ Bug fix #2
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

// ─── Calorie math helpers ─────────────────────────────────────────────────────
const calcBMR = (weight, height, age, gender) => {
  const bmr = 10 * weight + 6.25 * height - 5 * age;
  return bmr + (gender === 'Male' ? 5 : -161);
};

const calcTDEE = (bmr) => bmr * 1.55; // moderate activity default

/**
 * Given total kg to change and total days, return the safe daily delta (kcal).
 * 1 kg of fat ≈ 7700 kcal; capped between 100–1000 kcal/day for safety.
 */
const calcDailyDelta = (kgTarget, days) => {
  if (!kgTarget || !days || days <= 0) return 500;
  const raw = (Math.abs(kgTarget) * 7700) / days;
  return Math.min(Math.max(Math.round(raw), 100), 1000);
};

// Timeline presets shown as chips
const WEEK_OPTIONS = [4, 8, 12, 16, 24, 36, 52];

const formatDate = (weeks) => {
  const d = new Date();
  d.setDate(d.getDate() + weeks * 7);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const [step, setStep]               = useState(1);
  const [name, setName]               = useState('');
  const [gender, setGender]           = useState(null);
  const [age, setAge]                 = useState('32');
  const [height, setHeight]           = useState('');
  const [weight, setWeight]           = useState('');
  const [goal, setGoal]               = useState(null);
  const [targetDiff, setTargetDiff]   = useState('');   // kg to lose / gain
  const [timelineWeeks, setTimelineWeeks] = useState(null); // selected weeks

  const setProfile = useStore((state) => state.setProfile);
  const THEME      = useAppTheme();
  const styles     = getStyles(THEME);

  const TOTAL_STEPS = 6; // 1 Gender 2 Age 3 Metrics 4 Goal 5 Timeline 6 Summary

  // ── Compute calorie targets from all inputs ──────────────────────────────
  const computeTargets = () => {
    const w   = parseFloat(weight)  || 70;
    const h   = parseFloat(height)  || 170;
    const a   = parseInt(age)       || 25;
    const kg  = parseFloat(targetDiff) || 0;
    const wks = timelineWeeks || 12;

    const bmr  = calcBMR(w, h, a, gender);
    const tdee = calcTDEE(bmr);
    const days = wks * 7;
    const dailyDelta = goal === 'Maintain Weight' ? 0 : calcDailyDelta(kg, days);

    let targetCalories = Math.round(tdee);
    if (goal === 'Lose Weight') targetCalories -= dailyDelta;
    if (goal === 'Gain Weight') targetCalories += dailyDelta;

    return {
      targetCalories,
      targetProtein: Math.round(w * 1.6),
      dailyDelta,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
    };
  };

  const handleFinish = () => {
    const { targetCalories, targetProtein } = computeTargets();
    setProfile({
      name:          name.trim(),
      age:           parseInt(age) || 25,
      gender,
      weight:        parseFloat(weight) || 70,
      height:        parseFloat(height) || 170,
      goal,
      targetKg:      parseFloat(targetDiff) || 0,
      timelineWeeks: timelineWeeks || 12,
      activityLevel: 'active',
      targetCalories,
      targetProtein,
    });
  };

  // ── Step renderers ─────────────────────────────────────────────────────────

  // Step 1 — Name + Gender
  const renderGender = () => (
    <View style={styles.card}>
      <View style={styles.logoRow}>
        <FontAwesome5 name="fire" size={24} color={THEME.primary} />
        <Text style={styles.logoText}>Calorix</Text>
      </View>
      <Text style={styles.title}>Welcome! 👋</Text>
      <Text style={styles.subtitle}>Let's personalise your calorie tracking journey</Text>

      {/* Name input */}
      <Text style={styles.inputLabel}>Your first name</Text>
      <TextInput
        style={[styles.input, { marginBottom: 24 }]}
        placeholder="e.g. Priya"
        placeholderTextColor="#999"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        returnKeyType="done"
      />

      <Text style={[styles.inputLabel, { marginTop: 0 }]}>Your gender</Text>
      <View style={[styles.optionsWrap, { marginTop: 8 }]}>
        {['Male', 'Female'].map((g) => (
          <TouchableOpacity
            key={g}
            style={[styles.outlineBtn, gender === g && styles.outlineBtnActive]}
            onPress={() => setGender(g)}
          >
            <FontAwesome5
              name={g === 'Male' ? 'mars' : 'venus'}
              size={20} color={gender === g ? THEME.primary : THEME.textSub}
              style={{ marginRight: 12 }}
            />
            <Text style={[styles.outlineBtnText, gender === g && styles.outlineBtnTextActive]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // Step 2 — Age
  const handleDecrement = () => { let c = parseInt(age); if (c > 13) setAge((c - 1).toString()); };
  const handleIncrement = () => { let c = parseInt(age); if (c < 100) setAge((c + 1).toString()); };

  const renderAge = () => {
    const ageVal = parseInt(age) || 32;
    const pct    = ((ageVal - 13) / (100 - 13)) * 100;
    return (
      <View style={styles.card}>
        <Text style={styles.title}>How old are you?</Text>
        <Text style={styles.subtitle}>Used to calculate your basal metabolic rate (BMR)</Text>

        <View style={styles.ageStepperBox}>
          <View style={styles.stepperRow}>
            <TouchableOpacity style={styles.stepperBtn} onPress={handleDecrement} activeOpacity={0.7}>
              <Text style={styles.stepperBtnText}>−</Text>
            </TouchableOpacity>
            <View style={styles.stepperCenter}>
              <Text style={styles.stepperMainVal}>{age}</Text>
              <Text style={styles.stepperLabel}>years old</Text>
            </View>
            <TouchableOpacity style={styles.stepperBtn} onPress={handleIncrement} activeOpacity={0.7}>
              <Text style={styles.stepperBtnText}>+</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.sliderContainer}>
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabelText}>13</Text>
              <Text style={styles.sliderLabelText}>100</Text>
            </View>
            <View style={styles.sliderTrack}>
              <View style={[styles.sliderFill, { width: `${pct}%` }]} />
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Step 3 — Measurements
  const renderMetrics = () => (
    <View style={styles.card}>
      <Text style={styles.title}>Your measurements</Text>
      <Text style={styles.subtitle}>We use these to personalise your calorie goals</Text>

      <Text style={styles.inputLabel}>Height (cm)</Text>
      <TextInput style={styles.input} placeholder="170" placeholderTextColor="#999"
        keyboardType="numeric" value={height} onChangeText={setHeight} />

      <Text style={styles.inputLabel}>Weight (kg)</Text>
      <TextInput style={styles.input} placeholder="70" placeholderTextColor="#999"
        keyboardType="numeric" value={weight} onChangeText={setWeight} />
    </View>
  );

  // Step 4 — Goal + kg target
  const renderGoal = () => (
    <View style={styles.card}>
      <Text style={styles.title}>What's your goal?</Text>
      <Text style={styles.subtitle}>We'll calibrate your daily calorie target accordingly</Text>

      <View style={styles.optionsWrap}>
        {[
          { key: 'Lose Weight',     sub: 'Burn fat, reduce body weight',    icon: 'arrow-down'  },
          { key: 'Maintain Weight', sub: 'Stay at your current weight',      icon: 'minus'       },
          { key: 'Gain Weight',     sub: 'Build muscle, increase body mass', icon: 'arrow-up'    },
        ].map((g) => (
          <TouchableOpacity
            key={g.key}
            style={[styles.longOptionBtn, goal === g.key && styles.outlineBtnActive]}
            onPress={() => { setGoal(g.key); if (g.key === 'Maintain Weight') setTargetDiff(''); }}
          >
            <FontAwesome5 name={g.icon} size={16} color={THEME.primary} style={{ marginRight: 15, width: 20 }} />
            <View>
              <Text style={[styles.longOptionTitle, goal === g.key && styles.outlineBtnTextActive]}>{g.key}</Text>
              <Text style={styles.longOptionSub}>{g.sub}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {goal && goal !== 'Maintain Weight' && (
        <View style={{ marginTop: 24 }}>
          <Text style={styles.inputLabel}>
            How many kg do you want to {goal === 'Lose Weight' ? 'lose' : 'gain'}?
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 10"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={targetDiff}
            onChangeText={setTargetDiff}
          />
        </View>
      )}
    </View>
  );

  // Step 5 — Timeline  ← NEW STEP
  const renderTimeline = () => {
    const kg  = parseFloat(targetDiff) || 0;
    const w   = parseFloat(weight) || 70;
    const h   = parseFloat(height) || 170;
    const a   = parseInt(age) || 25;
    const bmr  = calcBMR(w, h, a, gender);
    const tdee = calcTDEE(bmr);

    // Live preview card shown when a timeline is selected
    const preview = timelineWeeks
      ? (() => {
          const days       = timelineWeeks * 7;
          const delta      = calcDailyDelta(kg, days);
          const calories   = Math.round(goal === 'Lose Weight' ? tdee - delta : tdee + delta);
          const safe       = delta < (kg * 7700) / days - 1; // hit the 1000 kcal cap
          return { calories, delta, safe };
        })()
      : null;

    const verb = goal === 'Lose Weight' ? 'lose' : 'gain';

    return (
      <View style={styles.card}>
        <Text style={styles.title}>Set your timeline ⏱️</Text>
        <Text style={styles.subtitle}>
          {goal === 'Maintain Weight'
            ? 'How long do you want to track your progress?'
            : `When do you want to ${verb} ${kg > 0 ? kg + ' kg' : 'your target weight'}?`}
        </Text>

        {/* Week chip grid */}
        <View style={styles.chipGrid}>
          {WEEK_OPTIONS.map((wk) => {
            const isSelected = timelineWeeks === wk;
            const label = wk < 8 ? `${wk} weeks` : wk < 52 ? `${wk / 4} months` : '1 year';
            return (
              <TouchableOpacity
                key={wk}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => setTimelineWeeks(wk)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{label}</Text>
                {isSelected && (
                  <Text style={styles.chipDate}>{formatDate(wk)}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Custom week input */}
        <Text style={styles.inputLabel}>Or enter custom weeks</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 20"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={timelineWeeks && !WEEK_OPTIONS.includes(timelineWeeks) ? String(timelineWeeks) : ''}
          onChangeText={(val) => {
            const n = parseInt(val);
            if (!isNaN(n) && n > 0) setTimelineWeeks(n);
            else if (val === '') setTimelineWeeks(null);
          }}
        />

        {/* Live projection card */}
        {preview && goal !== 'Maintain Weight' && (
          <View style={styles.projectionCard}>
            <View style={styles.projectionRow}>
              <View style={styles.projectionItem}>
                <Text style={styles.projectionValue}>{preview.calories.toLocaleString()}</Text>
                <Text style={styles.projectionLabel}>kcal / day</Text>
              </View>
              <View style={styles.projectionDivider} />
              <View style={styles.projectionItem}>
                <Text style={styles.projectionValue}>
                  {Math.abs(preview.delta > 0 ? (goal === 'Lose Weight' ? -preview.delta : preview.delta) : 0)}
                </Text>
                <Text style={styles.projectionLabel}>kcal {goal === 'Lose Weight' ? 'deficit' : 'surplus'} / day</Text>
              </View>
              <View style={styles.projectionDivider} />
              <View style={styles.projectionItem}>
                <Text style={styles.projectionValue}>{formatDate(timelineWeeks).split(',')[0]}</Text>
                <Text style={styles.projectionLabel}>Goal date</Text>
              </View>
            </View>

            {/* Safety warning if goal is aggressive and was capped */}
            {preview.safe && (
              <View style={styles.warningRow}>
                <FontAwesome5 name="info-circle" size={13} color="#E67E22" />
                <Text style={styles.warningText}>
                  Capped at 1,000 kcal deficit/day for safety. Timeline may take longer.
                </Text>
              </View>
            )}

            <View style={styles.goalDateRow}>
              <FontAwesome5 name="flag-checkered" size={13} color={THEME.primary} />
              <Text style={styles.goalDateText}>
                Target date: <Text style={{ fontWeight: 'bold' }}>{formatDate(timelineWeeks)}</Text>
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  // Step 6 — Summary
  const renderSummary = () => {
    const { targetCalories, targetProtein, bmr, tdee, dailyDelta } = computeTargets();

    return (
      <View style={styles.card}>
        <Text style={styles.title}>You're all set! 🎉</Text>
        <Text style={styles.subtitle}>Your personalised nutrition plan is ready</Text>

        <View style={styles.summaryBox}>
          <Text style={styles.summaryBigNumber}>{targetCalories.toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Daily calorie goal</Text>
          <View style={styles.divider} />

          <View style={styles.summaryGrid}>
            <View style={styles.summaryCol}>
              <Text style={styles.gridLabel}>Age</Text>
              <Text style={styles.gridValue}>{age || '25'} yrs</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.gridLabel}>Weight</Text>
              <Text style={styles.gridValue}>{weight || '70'} kg</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.gridLabel}>Height</Text>
              <Text style={styles.gridValue}>{height || '170'} cm</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.gridLabel}>Goal</Text>
              <Text style={styles.gridValue}>{goal || 'Maintain'}</Text>
            </View>
            {goal !== 'Maintain Weight' && timelineWeeks && (
              <>
                <View style={styles.summaryCol}>
                  <Text style={styles.gridLabel}>Timeline</Text>
                  <Text style={styles.gridValue}>{timelineWeeks < 52 ? `${timelineWeeks} wks` : '1 yr'}</Text>
                </View>
                <View style={styles.summaryCol}>
                  <Text style={styles.gridLabel}>Target</Text>
                  <Text style={styles.gridValue}>{targetDiff || '0'} kg</Text>
                </View>
              </>
            )}
          </View>

          {/* Calorie breakdown */}
          <View style={styles.breakdownBox}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>BMR (resting burn)</Text>
              <Text style={styles.breakdownValue}>{bmr.toLocaleString()} kcal</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>TDEE (with activity)</Text>
              <Text style={styles.breakdownValue}>{tdee.toLocaleString()} kcal</Text>
            </View>
            {goal !== 'Maintain Weight' && dailyDelta > 0 && (
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>
                  Daily {goal === 'Lose Weight' ? 'deficit' : 'surplus'}
                </Text>
                <Text style={[styles.breakdownValue, { color: goal === 'Lose Weight' ? '#E74C3C' : '#27AE60' }]}>
                  {goal === 'Lose Weight' ? '−' : '+'}
                  {dailyDelta.toLocaleString()} kcal
                </Text>
              </View>
            )}
            {goal !== 'Maintain Weight' && timelineWeeks && (
              <View style={[styles.breakdownRow, { marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: THEME.border }]}>
                <Text style={styles.breakdownLabel}>🏁 Goal date</Text>
                <Text style={[styles.breakdownValue, { color: THEME.primary }]}>{formatDate(timelineWeeks)}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  // ── Navigation helpers ─────────────────────────────────────────────────────
  const isNextActive = () => {
    if (step === 1 && (!name.trim() || !gender)) return false;
    if (step === 2 && !age) return false;
    if (step === 3 && (!height || !weight)) return false;
    if (step === 4) {
      if (!goal) return false;
      if (goal !== 'Maintain Weight' && !targetDiff) return false;
    }
    if (step === 5 && !timelineWeeks) return false;
    return true;
  };

  const handleNext = () => {
    if (!isNextActive()) return;

    // Skip timeline step if goal is "Maintain Weight"
    if (step === 4 && goal === 'Maintain Weight') {
      setTimelineWeeks(12); // default for maintain
      setStep(6);           // jump to summary
      return;
    }

    if (step === TOTAL_STEPS) {
      handleFinish();
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    // Mirror the skip: going back from summary with Maintain Weight → go to step 4
    if (step === 6 && goal === 'Maintain Weight') { setStep(4); return; }
    setStep(step - 1);
  };

  // Adjust displayed step number for progress bar (maintain skips step 5)
  const displayStep  = step;
  const displayTotal = TOTAL_STEPS;
  const progressPct  = `${Math.round((displayStep / displayTotal) * 100)}%`;

  const pages = {
    1: renderGender(),
    2: renderAge(),
    3: renderMetrics(),
    4: renderGoal(),
    5: renderTimeline(),
    6: renderSummary(),
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : null}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Progress header */}
          <View style={styles.progressHeader}>
            <View style={styles.progressTextRow}>
              <Text style={styles.progressText}>Step {displayStep} of {displayTotal}</Text>
              <Text style={styles.progressText}>{progressPct}</Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: progressPct }]} />
            </View>
          </View>

          {/* Card */}
          <View style={{ flex: 1, paddingHorizontal: 20 }}>
            {pages[step]}
          </View>

          {/* Actions */}
          <View style={styles.bottomActions}>
            {step === TOTAL_STEPS ? (
              <>
                <TouchableOpacity style={[styles.mainBtn, styles.mainBtnActive]} onPress={handleFinish}>
                  <Text style={[styles.mainBtnText, { color: THEME.primary }]}>Start Tracking 🚀</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.mainBtn, isNextActive() ? styles.mainBtnActive : null]}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.mainBtnText}>Continue</Text>
                </TouchableOpacity>
                {step > 1 && (
                  <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>Back</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const getStyles = (THEME) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.primary, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0 },
  scrollContent: { flexGrow: 1, paddingBottom: 20 },

  progressHeader: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  progressBarTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  progressBarFill: { height: 4, backgroundColor: '#FFF', borderRadius: 2 },

  card: { backgroundColor: THEME.card, borderRadius: 28, padding: 28, marginTop: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
  logoText: { fontSize: 22, fontWeight: 'bold', color: THEME.textMain, marginLeft: 10 },

  title:    { fontSize: 26, fontWeight: 'bold', color: THEME.textMain, marginBottom: 10 },
  subtitle: { fontSize: 15, color: THEME.textSub, marginBottom: 30, lineHeight: 22 },

  optionsWrap:          { flexDirection: 'column', gap: 14 },
  outlineBtn:           { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 20, borderRadius: 16, borderWidth: 1.5, borderColor: THEME.border },
  outlineBtnActive:     { borderColor: THEME.primary, backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8' },
  outlineBtnText:       { fontSize: 16, fontWeight: '600', color: THEME.textMain },
  outlineBtnTextActive: { color: THEME.primary },

  inputLabel: { fontSize: 14, fontWeight: '600', color: THEME.textSub, marginBottom: 8, marginTop: 12 },
  input: { borderWidth: 1.5, borderColor: THEME.border, borderRadius: 16, padding: 16, fontSize: 18, color: THEME.textMain, marginBottom: 4, backgroundColor: THEME.inputBg },

  ageStepperBox: { borderRadius: 24, padding: 28, marginTop: 16, backgroundColor: THEME.isDark ? '#1E1E1E' : '#F9F9F9' },
  stepperRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepperBtn:    { width: 60, height: 60, borderRadius: 30, backgroundColor: THEME.card, justifyContent: 'center', alignItems: 'center', shadowColor: '#0CA789', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4 },
  stepperBtnText:  { fontSize: 32, color: THEME.primary, fontWeight: '300', marginTop: -4 },
  stepperCenter:   { alignItems: 'center' },
  stepperMainVal:  { fontSize: 80, fontWeight: 'bold', color: THEME.primary, letterSpacing: -2, lineHeight: 90 },
  stepperLabel:    { fontSize: 16, color: THEME.textSub, marginTop: -5 },
  sliderContainer: { marginTop: 36 },
  sliderLabels:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  sliderLabelText: { fontSize: 14, color: THEME.textSub, fontWeight: '500' },
  sliderTrack:     { height: 6, backgroundColor: THEME.border, borderRadius: 3, overflow: 'hidden' },
  sliderFill:      { height: 6, backgroundColor: THEME.primary, borderRadius: 3 },

  longOptionBtn:   { flexDirection: 'row', alignItems: 'center', padding: 18, borderWidth: 1.5, borderColor: THEME.border, borderRadius: 16, marginBottom: 12 },
  longOptionTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.textMain, marginBottom: 3 },
  longOptionSub:   { fontSize: 13, color: '#888' },

  // ── Timeline chips ───────────────────────────────────────────────────────
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14,
    borderWidth: 1.5, borderColor: THEME.border,
    backgroundColor: THEME.inputBg, alignItems: 'center',
  },
  chipActive: {
    borderColor: THEME.primary,
    backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8',
    flex: 1, minWidth: '100%',  // selected chip takes full width to show date
  },
  chipText:       { fontSize: 14, fontWeight: '600', color: THEME.textMain },
  chipTextActive: { color: THEME.primary },
  chipDate:       { fontSize: 12, color: THEME.textSub, marginTop: 2 },

  // ── Projection card ──────────────────────────────────────────────────────
  projectionCard: {
    marginTop: 20, backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8',
    borderRadius: 18, padding: 18, borderWidth: 1, borderColor: THEME.primary + '44',
  },
  projectionRow:     { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  projectionItem:    { alignItems: 'center', flex: 1 },
  projectionValue:   { fontSize: 16, fontWeight: 'bold', color: THEME.primary, textAlign: 'center' },
  projectionLabel:   { fontSize: 11, color: THEME.textSub, marginTop: 4, textAlign: 'center' },
  projectionDivider: { width: 1, backgroundColor: THEME.border },
  warningRow:  { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 8, padding: 10, backgroundColor: 'rgba(230,126,34,0.1)', borderRadius: 10 },
  warningText: { fontSize: 12, color: '#E67E22', flex: 1, lineHeight: 18 },
  goalDateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  goalDateText: { fontSize: 13, color: THEME.textSub },

  // ── Summary ──────────────────────────────────────────────────────────────
  summaryBox:       { backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8', padding: 24, borderRadius: 20, alignItems: 'center' },
  summaryBigNumber: { fontSize: 52, fontWeight: 'bold', color: THEME.primary },
  summaryLabel:     { fontSize: 14, color: THEME.textSub, marginBottom: 20 },
  divider:          { height: 1, backgroundColor: THEME.border, width: '100%', marginBottom: 20 },
  summaryGrid:      { flexDirection: 'row', flexWrap: 'wrap', width: '100%', marginBottom: 16 },
  summaryCol:       { width: '50%', marginBottom: 16 },
  gridLabel:        { fontSize: 12, color: '#888', marginBottom: 4 },
  gridValue:        { fontSize: 15, fontWeight: 'bold', color: THEME.textMain },

  breakdownBox: { width: '100%', backgroundColor: THEME.isDark ? '#152620' : '#E8F8F3', borderRadius: 14, padding: 16, gap: 8 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontSize: 13, color: THEME.textSub },
  breakdownValue: { fontSize: 13, fontWeight: 'bold', color: THEME.textMain },

  bottomActions: { paddingHorizontal: 20, marginTop: 36, paddingBottom: Platform.OS === 'android' ? 40 : 20 },
  mainBtn:       { backgroundColor: THEME.btnDisabled, paddingVertical: 18, borderRadius: 30, alignItems: 'center', marginBottom: 16 },
  mainBtnActive: { backgroundColor: THEME.card },
  mainBtnText:   { color: THEME.primary, fontSize: 18, fontWeight: 'bold' },
  backBtn:       { alignItems: 'center', paddingVertical: 10 },
  backBtnText:   { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
