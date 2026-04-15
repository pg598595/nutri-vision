import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Platform, TextInput, KeyboardAvoidingView, SafeAreaView, StatusBar } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useStore } from '../store/useStore';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

export default function CameraScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [photoData, setPhotoData] = useState(null);
  const [manualMode, setManualMode] = useState(false);
  const [userContext, setUserContext] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  
  const cameraRef = useRef(null);
  const addMeal = useStore(state => state.addMeal);
  const THEME = useAppTheme();
  const styles = getStyles(THEME);

  if (!permission) return <View style={{flex: 1, backgroundColor: '#0CA789'}} />;
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      const options = { quality: 0.5, base64: true };
      const data = await cameraRef.current.takePictureAsync(options);
      setPhotoData(data);
    }
  };

  const analyzePhoto = async (base64, details) => {
    if (!base64 && !details) {
      alert("Please enter meal details to analyze.");
      return;
    }

    setAnalyzing(true);
    try {
      let contentArr = [
        { type: 'text', text: `Estimate the calories, protein, carbs, and fats in this meal accurately. Here are some details from the user: ${details || 'No text provided.'}` }
      ];
      
      if (base64) {
        contentArr.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } });
      }

      const response = await fetch('https://forgptuse.openai.azure.com/openai/deployments/gpt-4.1/chat/completions?api-version=2025-01-01-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': 'ABEtZBzk4neYG7Jdk4Nh3LVzzzsHQqeNbWIpmQqLJKuH8guWtcTtJQQJ99CCACYeBjFXJ3w3AAABACOG7n8I'
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: 'You are a nutrition expert. Analyze the food in the prompt/image and estimate its macronutrients. Respond ONLY with a valid JSON object matching exactly this structure and key names without any markdown wrapping: {"name": "Food Name", "calories": 100, "protein": 10, "carbs": 20, "fats": 5}'
            },
            {
              role: 'user',
              content: contentArr
            }
          ],
          max_tokens: 300,
          temperature: 0.2
        })
      });

      const data = await response.json();
      
      if (data.choices && data.choices[0] && data.choices[0].message) {
        let content = data.choices[0].message.content;
        content = content.replace(/```json/gi, '').replace(/```/gi, '').trim();
        const result = JSON.parse(content);
        setAiResult(result);
      } else {
         console.error('Unexpected API Response:', data);
         alert('Failed to analyze correctly.');
      }
    } catch (error) {
      console.error('Error analyzing photo:', error);
      alert('Network or AI Error. Could not analyze.');
    } finally {
      setAnalyzing(false);
    }
  };

  const confirmLog = () => {
    if (aiResult) {
      addMeal({
        ...aiResult,
        imageUri: photoData ? photoData.uri : null,
        timestamp: Date.now()
      });
      retake();
      navigation.navigate('Root', { screen: 'Dashboard' });
    }
  };

  const retake = () => {
    setPhotoData(null);
    setAiResult(null);
    setUserContext('');
    setManualMode(false);
  };

  return (
    <View style={styles.container}>
      {(!photoData && !manualMode) ? (
        <CameraView style={styles.camera} ref={cameraRef} facing="back">
          <SafeAreaView style={styles.cameraHeader}>
             <TouchableOpacity style={styles.manualTypeBtn} onPress={() => setManualMode(true)}>
                <FontAwesome5 name="keyboard" size={16} color="#FFF" style={{marginRight: 8}}/>
                <Text style={styles.manualTypeText}>Type Manually</Text>
             </TouchableOpacity>
          </SafeAreaView>
          <View style={styles.cameraOverlay}>
            <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>
          </View>
        </CameraView>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 25} style={styles.previewContainer}>
          {photoData ? (
             <Image source={{ uri: photoData.uri }} style={styles.previewImage} />
          ) : (
             <View style={styles.manualBg}>
                <FontAwesome5 name="utensils" size={80} color="rgba(255,255,255,0.1)" />
             </View>
          )}
          
          {analyzing ? (
            <View style={styles.aiOverlay}>
              <ActivityIndicator size="large" color="#0CA789" />
              <Text style={styles.aiText}>AI is analyzing...</Text>
            </View>
          ) : aiResult ? (
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>{aiResult.name}</Text>
              <View style={styles.macrosRow}>
                <Text style={styles.macroText}>🔥 {aiResult.calories} kcal</Text>
                <Text style={styles.macroText}>🥩 {aiResult.protein}g P</Text>
                <Text style={styles.macroText}>🥖 {aiResult.carbs}g C</Text>
              </View>
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>{manualMode ? 'Cancel' : 'Retake'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={confirmLog}>
                  <Text style={styles.confirmBtnText}>Log Meal</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : manualMode ? (
            <View style={styles.inputCard}>
              <Text style={styles.inputTitle}>Log Manually</Text>
              <Text style={styles.inputSubtitle}>Describe what you ate in detail</Text>
              <TextInput 
                style={[styles.textInput, {minHeight: 120, textAlignVertical: 'top'}]} 
                placeholder="e.g. 2 slices of whole wheat toast with 1 tbsp peanut butter and a banana..."
                placeholderTextColor="#999"
                multiline
                value={userContext}
                onChangeText={setUserContext}
              />
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={() => analyzePhoto(null, userContext)}>
                  <Text style={styles.confirmBtnText}>Analyze</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.inputCard}>
              <Text style={styles.inputTitle}>Add Details (Optional)</Text>
              <Text style={styles.inputSubtitle}>Tell the AI about hidden ingredients like oils or specific brands.</Text>
              <TextInput 
                style={styles.textInput} 
                placeholder="e.g. Cooked in 1 tbsp olive oil..."
                placeholderTextColor="#999"
                value={userContext}
                onChangeText={setUserContext}
              />
              <View style={styles.actionRow}>
                <TouchableOpacity style={[styles.actionBtn, styles.retakeBtn]} onPress={retake}>
                  <Text style={styles.retakeBtnText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={() => analyzePhoto(photoData.base64, userContext)}>
                  <Text style={styles.confirmBtnText}>Analyze AI</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const getStyles = (THEME) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: THEME.bg },
  permissionText: { textAlign: 'center', marginBottom: 20, fontSize: 16, color: THEME.textMain, fontWeight: 'bold' },
  btn: { backgroundColor: THEME.primary, padding: 18, borderRadius: 12 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  camera: { flex: 1 },
  cameraHeader: { position: 'absolute', top: 0, width: '100%', flexDirection: 'row', justifyContent: 'flex-end', padding: 20, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 20 : 20, zIndex: 10 },
  manualTypeBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  manualTypeText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  cameraOverlay: { flex: 1, backgroundColor: 'transparent', flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginBottom: 40 },
  captureBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  captureBtnInner: { width: 65, height: 65, borderRadius: 32.5, backgroundColor: '#FFF' },
  previewContainer: { flex: 1, backgroundColor: THEME.bg },
  previewImage: { flex: 1, resizeMode: 'cover', opacity: 0.8 },
  manualBg: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.primary },
  
  inputCard: { position: 'absolute', bottom: 40, left: 20, right: 20, backgroundColor: THEME.card, borderRadius: 24, padding: 30, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, elevation: 10 },
  inputTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.textMain, marginBottom: 5 },
  inputSubtitle: { fontSize: 14, color: THEME.textSub, marginBottom: 20 },
  textInput: { borderWidth: 1.5, borderColor: THEME.border, borderRadius: 16, padding: 15, fontSize: 16, color: THEME.textMain, marginBottom: 20, backgroundColor: THEME.inputBg },

  aiOverlay: { position: 'absolute', top: '40%', alignSelf: 'center', backgroundColor: THEME.card, padding: 30, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, elevation: 10 },
  aiText: { color: THEME.textMain, marginTop: 15, fontSize: 16, fontWeight: 'bold' },
  resultCard: { position: 'absolute', bottom: 40, left: 20, right: 20, backgroundColor: THEME.card, borderRadius: 24, padding: 30, shadowColor: THEME.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, elevation: 10 },
  resultTitle: { fontSize: 24, fontWeight: 'bold', color: THEME.textMain, marginBottom: 20, textAlign: 'center' },
  macrosRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 30, backgroundColor: THEME.bg, padding: 15, borderRadius: 12 },
  macroText: { fontSize: 15, fontWeight: 'bold', color: THEME.primary },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { flex: 1, padding: 18, borderRadius: 16, alignItems: 'center', marginHorizontal: 5 },
  retakeBtn: { backgroundColor: THEME.border },
  retakeBtnText: { color: THEME.textMain, fontWeight: 'bold', fontSize: 16 },
  confirmBtn: { backgroundColor: THEME.primary, shadowColor: THEME.primary, shadowOpacity: 0.3, shadowOffset: {width:0, height:5}, elevation: 5 },
  confirmBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 }
});
