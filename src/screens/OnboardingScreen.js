import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView, StatusBar } from 'react-native';
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

export default function OnboardingScreen() {
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState(null);
  const [age, setAge] = useState('32');
  const [height, setHeight] = useState(''); 
  const [weight, setWeight] = useState(''); 
  const [goal, setGoal] = useState(null); 
  const [targetDiff, setTargetDiff] = useState(''); 

  const setProfile = useStore(state => state.setProfile);
  const THEME = useAppTheme();
  const styles = getStyles(THEME);

  const calculateTargets = () => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseInt(age);

    let bmr = 10 * w + 6.25 * h - 5 * a;
    bmr += gender === 'Male' ? 5 : -161;

    let activityMultiplier = 1.55; // Defaulted to active for simplicity
    let tdee = bmr * activityMultiplier;

    let diffKcal = 500;
    if (goal !== 'Maintain Weight' && targetDiff) {
       let kg = parseFloat(targetDiff) || 0;
       let daily = (kg * 7700) / 30; // 30 day target estimation
       diffKcal = Math.min(Math.max(daily, 100), 1000); // Between 100 and 1000 daily deficit/surplus safety bound
    }

    if (goal === 'Lose Weight') tdee -= diffKcal;
    if (goal === 'Gain Weight') tdee += diffKcal;

    const targetCalories = Math.round(tdee);
    let targetProtein = Math.round(w * 1.6); 

    setProfile({ age: a, gender, weight: w, height: h, goal, activityLevel: 'active', targetCalories, targetProtein });
  };

  // Step 1: Gender
  const renderGender = () => (
    <View style={styles.card}>
      <View style={styles.logoRow}>
        <FontAwesome5 name="fire" size={24} color={THEME.primary} />
        <Text style={styles.logoText}>Calorix</Text>
      </View>
      <Text style={styles.title}>Welcome!</Text>
      <Text style={styles.subtitle}>Let's personalize your calorie tracking journey</Text>
      
      <View style={styles.optionsWrap}>
        {['Male', 'Female'].map(g => (
          <TouchableOpacity key={g} style={[styles.outlineBtn, gender === g && styles.outlineBtnActive]} onPress={() => setGender(g)}>
            <Text style={[styles.outlineBtnText, gender === g && styles.outlineBtnTextActive]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const handleDecrement = () => {
    let curr = parseInt(age);
    if (curr > 13) setAge((curr - 1).toString());
  };

  const handleIncrement = () => {
    let curr = parseInt(age);
    if (curr < 100) setAge((curr + 1).toString());
  };

  // Step 2: Age
  const renderAge = () => {
    const ageVal = parseInt(age) || 32;
    const progressPercent = ((ageVal - 13) / (100 - 13)) * 100;

    return (
      <View style={styles.card}>
        <Text style={styles.title}>What's your age?</Text>
        <Text style={styles.subtitle}>We use this to calculate your daily calorie needs</Text>
        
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
              <View style={[styles.sliderFill, { width: `${progressPercent}%` }]} />
            </View>
          </View>
        </View>
      </View>
    );
  };

  // Step 3: Measurements
  const renderMetrics = () => (
    <View style={styles.card}>
      <Text style={styles.title}>Your measurements</Text>
      <Text style={styles.subtitle}>Help us personalize your calorie goals</Text>
      
      <Text style={styles.inputLabel}>Height (cm)</Text>
      <TextInput 
        style={styles.input} 
        placeholder="170" 
        placeholderTextColor="#999" 
        keyboardType="numeric" 
        value={height} 
        onChangeText={setHeight} 
      />

      <Text style={styles.inputLabel}>Weight (kg)</Text>
      <TextInput 
        style={styles.input} 
        placeholder="70" 
        placeholderTextColor="#999" 
        keyboardType="numeric" 
        value={weight} 
        onChangeText={setWeight} 
      />
    </View>
  );

  // Step 4: Goal
  const renderGoal = () => (
    <View style={styles.card}>
      <Text style={styles.title}>What's your goal?</Text>
      <Text style={styles.subtitle}>We'll adjust your calorie target accordingly</Text>
      
      <View style={styles.optionsWrap}>
        {[
          { key: 'Lose Weight', sub: 'Reduce daily calorie intake', icon: 'arrow-down' },
          { key: 'Maintain Weight', sub: 'Keep current calorie balance', icon: 'minus' },
          { key: 'Gain Weight', sub: 'Increase daily calorie intake', icon: 'arrow-up' }
        ].map(g => (
          <TouchableOpacity key={g.key} style={[styles.longOptionBtn, goal === g.key && styles.outlineBtnActive]} onPress={() => { setGoal(g.key); if (g.key === 'Maintain Weight') setTargetDiff(''); }}>
            <FontAwesome5 name={g.icon} size={16} color={THEME.primary} style={{marginRight: 15, width: 20}} />
            <View>
              <Text style={[styles.longOptionTitle, goal === g.key && styles.outlineBtnTextActive]}>{g.key}</Text>
              <Text style={styles.longOptionSub}>{g.sub}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {goal && goal !== 'Maintain Weight' && (
        <View style={{marginTop: 20}}>
          <Text style={styles.inputLabel}>How many kg do you target to {goal === 'Lose Weight' ? 'lose' : 'gain'}?</Text>
          <TextInput 
            style={styles.input} 
            placeholder="e.g. 5" 
            placeholderTextColor="#999" 
            keyboardType="numeric" 
            value={targetDiff} 
            onChangeText={setTargetDiff} 
          />
        </View>
      )}
    </View>
  );

  // Step 5: Summary
  const renderSummary = () => {
    // Calculate preview Cals
    let bmr = 10 * (parseFloat(weight)||70) + 6.25 * (parseFloat(height)||170) - 5 * (parseInt(age)||25);
    bmr += gender === 'Male' ? 5 : -161;
    let previewCals = Math.round(bmr * 1.55);

    let diffKcal = 500;
    if (goal !== 'Maintain Weight' && targetDiff) {
       let kg = parseFloat(targetDiff) || 0;
       let daily = (kg * 7700) / 30;
       diffKcal = Math.min(Math.max(daily, 100), 1000); 
    }

    if (goal === 'Lose Weight') previewCals -= Math.round(diffKcal);
    if (goal === 'Gain Weight') previewCals += Math.round(diffKcal);

    return (
      <View style={styles.card}>
        <Text style={styles.title}>You're all set!</Text>
        <Text style={styles.subtitle}>Your personalized plan is ready</Text>
        
        <View style={styles.summaryBox}>
          <Text style={styles.summaryBigNumber}>{(previewCals || 2100).toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Daily calorie goal</Text>
          <View style={styles.divider} />
          
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCol}>
              <Text style={styles.gridLabel}>Age</Text>
              <Text style={styles.gridValue}>{age || '25'} years</Text>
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
          </View>
        </View>
      </View>
    );
  };

  const pages = { 1: renderGender(), 2: renderAge(), 3: renderMetrics(), 4: renderGoal(), 5: renderSummary() };
  const percents = { 1: '20%', 2: '40%', 3: '60%', 4: '80%', 5: '100%' };

  const handleNext = () => {
    if (step === 1 && !gender) return;
    if (step === 2 && !age) return;
    if (step === 3 && (!height || !weight)) return;
    if (step === 4) {
      if (!goal) return;
      if (goal !== 'Maintain Weight' && !targetDiff) {
        alert("Please enter the target change in kg.");
        return;
      }
    }
    
    if (step === 5) {
      calculateTargets();
    } else {
      setStep(step + 1);
    }
  };

  const isNextActive = () => {
    if (step === 1 && !gender) return false;
    if (step === 2 && !age) return false;
    if (step === 3 && (!height || !weight)) return false;
    if (step === 4) {
      if (!goal) return false;
      if (goal !== 'Maintain Weight' && !targetDiff) return false;
    }
    return true;
  };

  const renderBottomAction = () => {
    const active = isNextActive();
    
    if (step === 5) {
      return (
        <View style={styles.bottomActions}>
          <TouchableOpacity style={[styles.mainBtn, {backgroundColor: '#FFF'}]} onPress={handleNext}>
            <Text style={[styles.mainBtnText, {color: THEME.primary}]}>Start Tracking</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.backBtn}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.bottomActions}>
         <TouchableOpacity 
           style={[styles.mainBtn, active ? styles.mainBtnActive : null]} 
           onPress={active ? handleNext : null} 
           activeOpacity={0.8}
         >
           <Text style={styles.mainBtnText}>Continue</Text>
         </TouchableOpacity>
         {step > 1 && (
           <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.backBtn}>
             <Text style={styles.backBtnText}>Back</Text>
           </TouchableOpacity>
         )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : null}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          {/* Progress Header */}
          <View style={styles.progressHeader}>
            <View style={styles.progressTextRow}>
              <Text style={styles.progressText}>Step {step} of 5</Text>
              <Text style={styles.progressText}>{percents[step]}</Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: percents[step] }]} />
            </View>
          </View>

          {/* Main Card */}
          <View style={{flex: 1, paddingHorizontal: 20}}>
            {pages[step]}
          </View>

          {/* Bottom Actions */}
          {renderBottomAction()}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}



const getStyles = (THEME) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  scrollContent: { flexGrow: 1, paddingBottom: 20 },
  
  progressHeader: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  progressBarTrack: { height: 4, backgroundColor: THEME.progressBg, borderRadius: 2 },
  progressBarFill: { height: 4, backgroundColor: '#FFF', borderRadius: 2 },

  card: { backgroundColor: THEME.card, borderRadius: 25, padding: 30, minHeight: 400, marginTop: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
  logoText: { fontSize: 22, fontWeight: 'bold', color: THEME.textMain, marginLeft: 10 },
  
  title: { fontSize: 26, fontWeight: 'bold', color: THEME.textMain, marginBottom: 10 },
  subtitle: { fontSize: 16, color: THEME.textSub, marginBottom: 35, lineHeight: 22 },

  optionsWrap: { display: 'flex', flexDirection: 'column', gap: 15 },
  outlineBtn: { paddingVertical: 18, borderRadius: 16, borderWidth: 1.5, borderColor: THEME.border, alignItems: 'center' },
  outlineBtnActive: { borderColor: THEME.primary },
  outlineBtnText: { fontSize: 16, fontWeight: '600', color: THEME.textMain },
  outlineBtnTextActive: { color: THEME.primary },

  inputLabel: { fontSize: 14, fontWeight: '600', color: THEME.textSub, marginBottom: 8, marginTop: 15 },
  input: { borderWidth: 1.5, borderColor: THEME.border, borderRadius: 16, padding: 18, fontSize: 18, color: THEME.textMain, marginBottom: 5 },

  ageStepperBox: { backgroundColor: THEME.card, borderRadius: 24, padding: 30, marginTop: 20 },
  stepperRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepperBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: THEME.isDark ? '#2A2A2A' : '#FFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#0CA789', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
  stepperBtnText: { fontSize: 32, color: THEME.primary, fontWeight: '300', marginTop: -4 },
  stepperCenter: { alignItems: 'center' },
  stepperMainVal: { fontSize: 80, fontWeight: 'bold', color: THEME.primary, letterSpacing: -2, lineHeight: 90 },
  stepperLabel: { fontSize: 16, color: THEME.textSub, marginTop: -5 },
  sliderContainer: { marginTop: 40 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  sliderLabelText: { fontSize: 14, color: THEME.textSub, fontWeight: '500' },
  sliderTrack: { height: 6, backgroundColor: THEME.border, borderRadius: 3, overflow: 'hidden' },
  sliderFill: { height: 6, backgroundColor: THEME.primary, borderRadius: 3 },

  longOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 20, borderWidth: 1.5, borderColor: THEME.border, borderRadius: 16, marginBottom: 15 },
  longOptionTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.textMain, marginBottom: 4 },
  longOptionSub: { fontSize: 14, color: '#888' },

  summaryBox: { backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8', padding: 25, borderRadius: 20, alignItems: 'center' },
  summaryBigNumber: { fontSize: 48, fontWeight: 'bold', color: THEME.primary },
  summaryLabel: { fontSize: 14, color: THEME.textSub, marginBottom: 20 },
  divider: { height: 1, backgroundColor: THEME.border, width: '100%', marginBottom: 20 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
  summaryCol: { width: '50%', marginBottom: 20 },
  gridLabel: { fontSize: 12, color: '#888', marginBottom: 5 },
  gridValue: { fontSize: 16, fontWeight: 'bold', color: THEME.textMain },

  bottomActions: { paddingHorizontal: 20, marginTop: 40, paddingBottom: Platform.OS === 'android' ? 40 : 20 },
  mainBtn: { backgroundColor: THEME.btnDisabled, paddingVertical: 18, borderRadius: 30, alignItems: 'center', marginBottom: 20 },
  mainBtnActive: { backgroundColor: THEME.card },
  mainBtnText: { color: THEME.primary, fontSize: 18, fontWeight: 'bold' },
  backBtn: { alignItems: 'center', paddingVertical: 10 },
  backBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' }
});
