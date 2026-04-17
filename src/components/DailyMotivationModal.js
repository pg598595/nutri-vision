import React, { useEffect, useRef } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  Image, Animated, Dimensions, Platform,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useAppTheme } from '../theme/useAppTheme';

const { width: SW, height: SH } = Dimensions.get('window');

// ─── 30 unique daily messages (cycles by day-of-year) ────────────────────────
const MESSAGES = [
  {
    emoji: '🌅', accent: '#FF6B35',
    title: 'Rise & Shine!',
    body:  'Every sunrise is a fresh opportunity to become the healthiest version of yourself. Small steps today, life-changing results tomorrow.',
    tag:   'Day 1 energy',
  },
  {
    emoji: '💪', accent: '#0CA789',
    title: 'You\'ve Got This!',
    body:  'Champions aren\'t born in gyms — they\'re built through one disciplined choice at a time. Today is your chance.',
    tag:   'Strength mode',
  },
  {
    emoji: '🔥', accent: '#E74C3C',
    title: 'Keep the Fire Burning!',
    body:  'Momentum is your superpower. Every meal you log, every goal you hit — it compounds into something extraordinary.',
    tag:   'On fire',
  },
  {
    emoji: '🥗', accent: '#27AE60',
    title: 'Fuel Your Future!',
    body:  'Your body is the most sophisticated machine ever built. Give it premium fuel and watch it perform miracles.',
    tag:   'Nutrition wisdom',
  },
  {
    emoji: '🚀', accent: '#8E44AD',
    title: 'Blast Off!',
    body:  'Progress isn\'t always visible, but it\'s always happening. Trust the process — your future self is grateful.',
    tag:   'Trust the process',
  },
  {
    emoji: '🌟', accent: '#F39C12',
    title: 'Shine Bright Today!',
    body:  'Excellence is not an act, it\'s a habit. You\'re building that habit every time you make a mindful food choice.',
    tag:   'Excellence',
  },
  {
    emoji: '🏆', accent: '#D4AC0D',
    title: 'Champion Mindset!',
    body:  'The difference between your current self and your goal self is consistency. You\'re already winning by showing up.',
    tag:   'Winner mentality',
  },
  {
    emoji: '🌿', accent: '#1ABC9C',
    title: 'Nourish to Flourish!',
    body:  'Real food is medicine. Every nutritious choice you make is an investment in energy, clarity, and longevity.',
    tag:   'Wholesome vibes',
  },
  {
    emoji: '⚡', accent: '#2980B9',
    title: 'Charge Up!',
    body:  'Energy flows where attention goes. Focus on how you want to feel today — strong, light, and unstoppable.',
    tag:   'High voltage',
  },
  {
    emoji: '🎯', accent: '#C0392B',
    title: 'Laser Focus!',
    body:  'Clear goals create clear paths. You know exactly where you\'re going — now go get it, one meal at a time.',
    tag:   'Goal locked',
  },
  {
    emoji: '🌈', accent: '#9B59B6',
    title: 'Color Your Plate!',
    body:  'A rainbow on your plate means a rainbow of nutrients. The more colorful your meals, the more vibrant your life.',
    tag:   'Eat the rainbow',
  },
  {
    emoji: '🦁', accent: '#E67E22',
    title: 'Unleash the Beast!',
    body:  'Inside you is a lion of discipline and determination. Feed your goals, not your doubts. Today you roar.',
    tag:   'Inner strength',
  },
  {
    emoji: '💧', accent: '#3498DB',
    title: 'Flow Like Water!',
    body:  'Hydration is your body\'s secret weapon. Drink up, stay sharp, and let your metabolism run at full speed.',
    tag:   'Stay hydrated',
  },
  {
    emoji: '🧘', accent: '#16A085',
    title: 'Balance is Power!',
    body:  'Healthy living isn\'t about perfection — it\'s about balance. One meal at a time, one day at a time.',
    tag:   'Mind-body harmony',
  },
  {
    emoji: '🌙', accent: '#2C3E50',
    title: 'Rest to Rebuild!',
    body:  'Recovery is part of the journey. Honor your body\'s need for rest — it is working for you even while you sleep.',
    tag:   'Renewal mode',
  },
  {
    emoji: '🍎', accent: '#E74C3C',
    title: 'An Apple Worth It!',
    body:  'Nature packed centuries of wisdom into every fruit and vegetable. Every bite of whole food is a gift to your cells.',
    tag:   'Whole food love',
  },
  {
    emoji: '🏃', accent: '#0CA789',
    title: 'Keep Moving!',
    body:  'Motion is the best medicine. Even small activity throughout your day multiplies the effect of your nutrition choices.',
    tag:   'Active energy',
  },
  {
    emoji: '🌸', accent: '#E91E8C',
    title: 'Bloom Where You Are!',
    body:  'Transformation doesn\'t happen overnight, but it happens. Every positive choice is a petal opening on your journey.',
    tag:   'Transformation',
  },
  {
    emoji: '🧠', accent: '#8E44AD',
    title: 'Feed Your Brain!',
    body:  'Your gut and brain are directly connected. Nourish your body well and your mind will thank you with clarity.',
    tag:   'Smart nutrition',
  },
  {
    emoji: '☀️', accent: '#F1C40F',
    title: 'Own This Day!',
    body:  'This day, this moment — it\'s yours. No one can make the choices for you. Own them, love them, celebrate them.',
    tag:   'Total ownership',
  },
  {
    emoji: '🎉', accent: '#FF6B35',
    title: 'Celebrate You!',
    body:  'Progress of any size deserves recognition. You\'re here, you\'re trying, you\'re succeeding in ways you can\'t yet see.',
    tag:   'Celebrate progress',
  },
  {
    emoji: '🌊', accent: '#1ABC9C',
    title: 'Ride the Wave!',
    body:  'Some days feel harder than others — that\'s okay. Ride the wave, stay consistent, and trust the tide to turn.',
    tag:   'Resilience',
  },
  {
    emoji: '🦋', accent: '#9B59B6',
    title: 'Transformation Loading…',
    body:  'The caterpillar had no idea it would become a butterfly. Just keep going — your metamorphosis is already underway.',
    tag:   'Becoming',
  },
  {
    emoji: '🥊', accent: '#E74C3C',
    title: 'Fight For It!',
    body:  'Nobody said change was easy — but easy doesn\'t build legends. Every logged meal is a punch toward your goal.',
    tag:   'Warrior mode',
  },
  {
    emoji: '🌍', accent: '#27AE60',
    title: 'Bigger Picture!',
    body:  'Your health ripples outward — to your family, your work, your community. Taking care of yourself is an act of love.',
    tag:   'Greater purpose',
  },
  {
    emoji: '🎶', accent: '#E91E8C',
    title: 'Find Your Rhythm!',
    body:  'Great habits have a rhythm. Once you find yours, healthy living becomes effortless — almost like music.',
    tag:   'Habit harmony',
  },
  {
    emoji: '🧲', accent: '#2980B9',
    title: 'Attract Results!',
    body:  'You attract what you consistently do, not what you occasionally wish for. Be consistent — results will follow.',
    tag:   'Consistency law',
  },
  {
    emoji: '🏔️', accent: '#7F8C8D',
    title: 'Climb Your Mountain!',
    body:  'Every great peak is climbed one step at a time. You don\'t need to see the summit — just the next step.',
    tag:   'Summit mindset',
  },
  {
    emoji: '💎', accent: '#1ABC9C',
    title: 'You Are Precious!',
    body:  'Diamonds are made under pressure. The challenges you\'re pushing through right now are polishing you into something rare.',
    tag:   'Pressure creates diamonds',
  },
  {
    emoji: '🦅', accent: '#E67E22',
    title: 'Soar Higher!',
    body:  'Eagles don\'t flock — they soar alone, above the clouds. Choosing health daily puts you in rare air. Keep flying.',
    tag:   'Rise above',
  },
];

// Pick message based on day of year (unique per day, cycles every 30 days)
const getDailyMessage = () => {
  const now  = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff  = now - start;
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return MESSAGES[dayOfYear % MESSAGES.length];
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function DailyMotivationModal({ visible, onClose }) {
  const THEME   = useAppTheme();
  const msg     = getDailyMessage();

  // Slide-up + fade animation
  const slideY  = useRef(new Animated.Value(SH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0, useNativeDriver: true,
          tension: 65, friction: 11,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1, duration: 300, useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideY.setValue(SH);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideY, { toValue: SH, duration: 280, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => onClose());
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      {/* Dim overlay */}
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose} />
      </Animated.View>

      {/* Slide-up card */}
      <Animated.View
        style={[
          styles.card,
          { backgroundColor: THEME.card, transform: [{ translateY: slideY }] },
        ]}
        pointerEvents="box-none"
      >
        {/* ── Header image ──────────────────────────────────────────── */}
        <View style={[styles.imageWrap, { backgroundColor: msg.accent + '22' }]}>
          <Image
            source={require('../../assets/motivation_header.png')}
            style={styles.headerImage}
            resizeMode="cover"
          />
          {/* Coloured tint overlay */}
          <View style={[styles.imageTint, { backgroundColor: msg.accent + '33' }]} />

          {/* Tag pill */}
          <View style={[styles.tagPill, { backgroundColor: msg.accent }]}>
            <Text style={styles.tagText}>{msg.tag}</Text>
          </View>

          {/* Close button */}
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
            <FontAwesome5 name="times" size={14} color="#FFF" />
          </TouchableOpacity>

          {/* Big emoji */}
          <View style={styles.emojiWrap}>
            <Text style={styles.emoji}>{msg.emoji}</Text>
          </View>
        </View>

        {/* ── Text body ─────────────────────────────────────────────── */}
        <View style={styles.body}>
          {/* Day badge */}
          <View style={[styles.dayBadge, { borderColor: msg.accent }]}>
            <FontAwesome5 name="fire" size={11} color={msg.accent} />
            <Text style={[styles.dayBadgeText, { color: msg.accent }]}>
              Today's Motivation
            </Text>
          </View>

          <Text style={[styles.title, { color: THEME.textMain }]}>{msg.title}</Text>
          <Text style={[styles.message, { color: THEME.textSub }]}>{msg.body}</Text>

          {/* CTA */}
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: msg.accent }]}
            onPress={handleClose}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>Let's Crush It! 💪</Text>
          </TouchableOpacity>

          {/* Skip */}
          <TouchableOpacity onPress={handleClose} style={styles.skipBtn}>
            <Text style={[styles.skipText, { color: THEME.textSub }]}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const CARD_RADIUS = 30;

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },

  card: {
    position:     'absolute',
    bottom:       0,
    left:         0,
    right:        0,
    borderTopLeftRadius:  CARD_RADIUS,
    borderTopRightRadius: CARD_RADIUS,
    overflow:     'hidden',
    shadowColor:  '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation:    24,
  },

  // Image header
  imageWrap: {
    height:   240,
    position: 'relative',
    overflow: 'hidden',
  },
  headerImage: {
    width:  '100%',
    height: '100%',
  },
  imageTint: {
    ...StyleSheet.absoluteFillObject,
  },

  // Close × button
  closeBtn: {
    position:        'absolute',
    top:             Platform.OS === 'ios' ? 20 : 16,
    right:           20,
    width:           34,
    height:          34,
    borderRadius:    17,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent:  'center',
    alignItems:      'center',
  },

  // Tag pill top-left
  tagPill: {
    position:      'absolute',
    top:           Platform.OS === 'ios' ? 20 : 16,
    left:          20,
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:  20,
  },
  tagText: { color: '#FFF', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  // Big central emoji
  emojiWrap: {
    position:       'absolute',
    bottom:         -30,
    alignSelf:      'center',
    width:          72,
    height:         72,
    borderRadius:   36,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems:     'center',
    shadowColor:    '#000',
    shadowOpacity:  0.15,
    shadowOffset:   { width: 0, height: 4 },
    shadowRadius:   8,
    elevation:      6,
  },
  emoji: { fontSize: 36 },

  // Body
  body: {
    paddingTop:        44,   // space for the emoji circle
    paddingHorizontal: 28,
    paddingBottom:     Platform.OS === 'ios' ? 44 : 28,
    alignItems:        'center',
  },

  dayBadge: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             6,
    borderWidth:     1.5,
    borderRadius:    20,
    paddingHorizontal: 14,
    paddingVertical:   6,
    marginBottom:    16,
  },
  dayBadgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },

  title: {
    fontSize:     26,
    fontWeight:   'bold',
    textAlign:    'center',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  message: {
    fontSize:     15,
    lineHeight:   24,
    textAlign:    'center',
    marginBottom: 28,
  },

  ctaBtn: {
    width:          '100%',
    paddingVertical: 17,
    borderRadius:   16,
    alignItems:     'center',
    marginBottom:   14,
    shadowOffset:   { width: 0, height: 6 },
    shadowOpacity:  0.3,
    shadowRadius:   12,
    elevation:      6,
  },
  ctaText: { color: '#FFF', fontSize: 17, fontWeight: 'bold', letterSpacing: 0.2 },

  skipBtn:  { paddingVertical: 6 },
  skipText: { fontSize: 14 },
});
