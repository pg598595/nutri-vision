import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  StatusBar,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';  // ✅ Bug fix #2
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0;

export default function CameraScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [photoData, setPhotoData]       = useState(null);
  const [manualMode, setManualMode]     = useState(false);
  const [userContext, setUserContext]   = useState('');
  const [analyzing, setAnalyzing]       = useState(false);
  const [aiResult, setAiResult]         = useState(null);

  const cameraRef = useRef(null);
  const addMeal   = useStore((state) => state.addMeal);
  const THEME     = useAppTheme();
  const styles    = getStyles(THEME);

  // ─── Permission loading ────────────────────────────────────────────────────
  if (!permission) return <View style={{ flex: 1, backgroundColor: '#0CA789' }} />;

  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <FontAwesome5 name="camera" size={48} color={THEME.primary} style={{ marginBottom: 20 }} />
        <Text style={styles.permissionTitle}>Camera Access Needed</Text>
        <Text style={styles.permissionText}>
          We need camera permission to let you snap and analyse your meals.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: THEME.border, marginTop: 12 }]}
          onPress={() => setManualMode(true)}
        >
          <Text style={[styles.btnText, { color: THEME.textMain }]}>Log Manually Instead</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Take picture ──────────────────────────────────────────────────────────
  const takePicture = async () => {
    if (!cameraRef.current) return;
    try {
      const data = await cameraRef.current.takePictureAsync({ quality: 0.6, base64: true });
      setPhotoData(data);
    } catch (err) {
      console.error('takePictureAsync error:', err);
      Alert.alert('Camera Error', 'Could not take a photo. Please try again.');
    }
  };

  // ─── Analyze via Azure OpenAI ──────────────────────────────────────────────
  const analyzePhoto = async (base64, details) => {
    const trimmedDetails = details?.trim() ?? '';
    if (!base64 && !trimmedDetails) {
      Alert.alert('Nothing to Analyse', 'Please enter a meal description or take a photo first.');
      return;
    }

    setAnalyzing(true);
    try {
      const contentArr = [
        {
          type: 'text',
          text: `Estimate the calories, protein, carbs, and fats in this meal accurately. Here are details from the user: ${trimmedDetails || 'No extra details provided.'}`,
        },
      ];
      if (base64) {
        contentArr.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } });
      }

      const response = await fetch(
        'https://forgptuse.openai.azure.com/openai/deployments/gpt-4.1/chat/completions?api-version=2025-01-01-preview',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': 'ABEtZBzk4neYG7Jdk4Nh3LVzzzsHQqeNbWIpmQqLJKuH8guWtcTtJQQJ99CCACYeBjFXJ3w3AAABACOG7n8I',
          },
          body: JSON.stringify({
            messages: [
              {
                role: 'system',
                content:
                  'You are a nutrition expert. Analyse the food in the prompt/image and estimate its macronutrients. Respond ONLY with a valid JSON object without any markdown wrapping: {"name": "Food Name", "calories": 100, "protein": 10, "carbs": 20, "fats": 5}',
              },
              { role: 'user', content: contentArr },
            ],
            max_tokens: 300,
            temperature: 0.2,
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        console.error('API error:', response.status, errText);
        Alert.alert('API Error', `Server returned ${response.status}. Please try again.`);
        return;
      }

      const data = await response.json();
      if (data.choices?.[0]?.message?.content) {
        let content = data.choices[0].message.content
          .replace(/```json/gi, '').replace(/```/gi, '').trim();
        setAiResult(JSON.parse(content));
      } else {
        Alert.alert('Parse Error', 'Could not understand AI response. Please try again.');
      }
    } catch (error) {
      console.error('analyzePhoto error:', error);
      Alert.alert('Network Error', 'Could not reach the AI service. Check your connection.');
    } finally {
      setAnalyzing(false);
    }
  };

  // ─── Log confirmed meal ────────────────────────────────────────────────────
  const confirmLog = () => {
    if (!aiResult) return;
    addMeal({
      ...aiResult,
      calories: Number(aiResult.calories) || 0,
      protein:  Number(aiResult.protein)  || 0,
      carbs:    Number(aiResult.carbs)    || 0,
      fats:     Number(aiResult.fats)     || 0,
      imageUri:  photoData?.uri ?? null,
      timestamp: Date.now(),
    });
    retake();
    navigation.navigate('Root', { screen: 'Dashboard' });
  };

  const retake = () => {
    setPhotoData(null);
    setAiResult(null);
    setUserContext('');
    setManualMode(false);
  };

  const isInCameraMode = !photoData && !manualMode;

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>

      {/* ══ LIVE CAMERA VIEW ══════════════════════════════════════════════════
          ✅ Bug fix #1: CameraView has NO children.
          All overlays are siblings inside a wrapper View with position:relative.
      */}
      {isInCameraMode && (
        <View style={styles.cameraWrapper}>
          {/* Camera fills the wrapper via absoluteFill */}
          <CameraView
            style={StyleSheet.absoluteFill}
            ref={cameraRef}
            facing="back"
          />

          {/* Header overlay — sibling of CameraView, not a child */}
          <SafeAreaView style={styles.cameraHeader} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <FontAwesome5 name="arrow-left" size={16} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.manualTypeBtn} onPress={() => setManualMode(true)}>
              <FontAwesome5 name="keyboard" size={14} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.manualTypeText}>Type Manually</Text>
            </TouchableOpacity>
          </SafeAreaView>

          {/* Capture button overlay */}
          <View style={styles.cameraOverlay} pointerEvents="box-none">
            <TouchableOpacity style={styles.captureBtn} onPress={takePicture} activeOpacity={0.8}>
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ══ PREVIEW / MANUAL / RESULT VIEW ══════════════════════════════════
          KeyboardAvoidingView is a flex column → bottomCard in normal flow
          → no black gap when keyboard opens/closes.
      */}
      {!isInCameraMode && (
        <KeyboardAvoidingView
          style={[styles.previewOuter, { backgroundColor: THEME.bg }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          {/* Background: photo or coloured fill */}
          <View style={styles.backgroundFill}>
            {photoData ? (
              <Image
                source={{ uri: photoData.uri }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.manualBg}>
                <FontAwesome5 name="utensils" size={80} color="rgba(255,255,255,0.12)" />
              </View>
            )}

            {/* Back button */}
            <SafeAreaView style={styles.previewHeader} pointerEvents="box-none">
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={retake}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <FontAwesome5 name="arrow-left" size={16} color="#FFF" />
              </TouchableOpacity>
            </SafeAreaView>

            {/* AI spinner */}
            {analyzing && (
              <View style={styles.aiOverlay}>
                <View style={styles.aiCard}>
                  <ActivityIndicator size="large" color={THEME.primary} />
                  <Text style={styles.aiText}>AI is analysing…</Text>
                </View>
              </View>
            )}
          </View>

          {/* ── Result card ── */}
          {!analyzing && aiResult && (
            <View style={styles.bottomCard}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.resultTitle}>{aiResult.name}</Text>
                <View style={styles.macrosGrid}>
                  <MacroChip icon="🔥" value={`${aiResult.calories}`} label="kcal"    color={THEME.primary} />
                  <MacroChip icon="🥩" value={`${aiResult.protein}g`} label="Protein" color="#E67E22" />
                  <MacroChip icon="🥖" value={`${aiResult.carbs}g`}   label="Carbs"   color="#3498DB" />
                  <MacroChip icon="🫒" value={`${aiResult.fats}g`}    label="Fats"    color="#9B59B6" />
                </View>
              </ScrollView>
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>{manualMode ? 'Cancel' : 'Retake'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={confirmLog}>
                  <FontAwesome5 name="check" size={14} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.confirmBtnText}>Log Meal</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ── Manual entry card ── */}
          {!analyzing && !aiResult && manualMode && (
            <View style={styles.bottomCard}>
              <Text style={styles.inputTitle}>Log Manually</Text>
              <Text style={styles.inputSubtitle}>Describe what you ate in detail</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 110, textAlignVertical: 'top' }]}
                placeholder="e.g. 2 slices of whole wheat toast with 1 tbsp peanut butter and a banana…"
                placeholderTextColor="#999"
                multiline
                value={userContext}
                onChangeText={setUserContext}
                returnKeyType="done"
                blurOnSubmit
              />
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.confirmBtn]}
                  onPress={() => analyzePhoto(null, userContext)}
                >
                  <FontAwesome5 name="magic" size={14} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.confirmBtnText}>Analyse</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ── Photo taken — optional context card ── */}
          {!analyzing && !aiResult && !manualMode && photoData && (
            <View style={styles.bottomCard}>
              <Text style={styles.inputTitle}>Add Details (Optional)</Text>
              <Text style={styles.inputSubtitle}>
                Help the AI with hidden ingredients like oils, brands, or portion sizes.
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Cooked in 1 tbsp olive oil…"
                placeholderTextColor="#999"
                value={userContext}
                onChangeText={setUserContext}
                returnKeyType="done"
              />
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.confirmBtn]}
                  onPress={() => analyzePhoto(photoData.base64, userContext)}
                >
                  <FontAwesome5 name="magic" size={14} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.confirmBtnText}>Analyse AI</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

// ─── Macro chip ───────────────────────────────────────────────────────────────
function MacroChip({ icon, value, label, color }) {
  return (
    <View style={chipStyles.wrapper}>
      <Text style={chipStyles.icon}>{icon}</Text>
      <Text style={[chipStyles.value, { color }]}>{value}</Text>
      <Text style={chipStyles.label}>{label}</Text>
    </View>
  );
}
const chipStyles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  icon:    { fontSize: 20, marginBottom: 4 },
  value:   { fontSize: 16, fontWeight: 'bold' },
  label:   { fontSize: 11, color: '#999', marginTop: 2 },
});

// ─── Styles ───────────────────────────────────────────────────────────────────
const getStyles = (THEME) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.bg },

    // Permission screen
    centerContainer:  { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, backgroundColor: THEME.bg },
    permissionTitle:  { fontSize: 22, fontWeight: 'bold', color: THEME.textMain, marginBottom: 10, textAlign: 'center' },
    permissionText:   { textAlign: 'center', marginBottom: 30, fontSize: 15, color: THEME.textSub, lineHeight: 22 },
    btn:              { backgroundColor: THEME.primary, paddingVertical: 16, paddingHorizontal: 32, borderRadius: 14, width: '100%', alignItems: 'center' },
    btnText:          { color: '#FFF', fontWeight: 'bold', fontSize: 16 },

    // ✅ Bug fix #1 — cameraWrapper is the positioned parent; CameraView fills it
    cameraWrapper: { flex: 1, position: 'relative' },

    // Camera overlays (siblings of CameraView, not children)
    cameraHeader: {
      position:       'absolute',
      top:            STATUSBAR_HEIGHT,
      left:           0,
      right:          0,
      flexDirection:  'row',
      justifyContent: 'space-between',
      alignItems:     'center',
      paddingHorizontal: 20,
      paddingTop:     Platform.OS === 'ios' ? 10 : 16,
      zIndex:         10,
    },
    iconBtn:       { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center' },
    manualTypeBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
    manualTypeText: { color: '#FFF', fontWeight: '600', fontSize: 14 },
    cameraOverlay: { position: 'absolute', bottom: Platform.OS === 'ios' ? 50 : 36, left: 0, right: 0, alignItems: 'center', zIndex: 10 },
    captureBtn:      { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
    captureBtnInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFF' },

    // Preview outer — flex column, no black bleed
    previewOuter:   { flex: 1, flexDirection: 'column', justifyContent: 'flex-end' },
    backgroundFill: { flex: 1, overflow: 'hidden' },
    manualBg:       { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.primary },
    previewHeader:  { position: 'absolute', top: STATUSBAR_HEIGHT, left: 0, right: 0, paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 10 : 16, zIndex: 10 },

    // AI spinner
    aiOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
    aiCard:    { backgroundColor: THEME.card, paddingVertical: 28, paddingHorizontal: 36, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16, elevation: 12 },
    aiText:    { color: THEME.textMain, marginTop: 14, fontSize: 16, fontWeight: '600' },

    // Bottom card (normal flow — keyboard fix)
    bottomCard: { backgroundColor: THEME.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: Platform.OS === 'ios' ? 36 : 24, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 10 },

    // Result
    resultTitle: { fontSize: 22, fontWeight: 'bold', color: THEME.textMain, marginBottom: 16, textAlign: 'center' },
    macrosGrid:  { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: THEME.bg, borderRadius: 16, paddingVertical: 12, marginBottom: 22 },

    // Input
    inputTitle:    { fontSize: 20, fontWeight: 'bold', color: THEME.textMain, marginBottom: 6 },
    inputSubtitle: { fontSize: 14, color: THEME.textSub, marginBottom: 16, lineHeight: 20 },
    textInput:     { borderWidth: 1.5, borderColor: THEME.border, borderRadius: 14, padding: 14, fontSize: 15, color: THEME.textMain, marginBottom: 18, backgroundColor: THEME.inputBg },

    // Action buttons
    actionRow:      { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    actionBtn:      { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 15, borderRadius: 16 },
    retakeBtn:      { backgroundColor: THEME.border },
    retakeBtnText:  { color: THEME.textMain, fontWeight: '600', fontSize: 15 },
    confirmBtn:     { backgroundColor: THEME.primary, shadowColor: THEME.primary, shadowOpacity: 0.35, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 6 },
    confirmBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  });
