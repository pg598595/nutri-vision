import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Dimensions, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useAppTheme } from '../theme/useAppTheme';

const SCREEN_W   = Dimensions.get('window').width;
const CARD_PAD   = 20;          // card internal padding
const CARD_MX    = 20;          // card margin from screen edge
const CHART_W    = SCREEN_W - CARD_MX * 2 - CARD_PAD * 2;
const BAR_CHART_H = 170;
const LINE_CHART_H = 160;

// ─── Tiny helpers ──────────────────────────────────────────────────────────────
const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const fmtDateLong = (date) =>
  date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

const dayLabel = (iso, isToday) => {
  if (isToday) return 'Today';
  const d = new Date(iso);
  return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
};

// ─── Draw a line between two (x,y) points using a rotated View ────────────────
function Segment({ x1, y1, x2, y2, color, opacity = 1, height = 2, dashed = false }) {
  const dx = x2 - x1, dy = y2 - y1;
  const len   = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  const mx    = (x1 + x2) / 2;
  const my    = (y1 + y2) / 2;
  if (len < 1) return null;
  return (
    <View
      style={{
        position:        'absolute',
        left:            mx - len / 2,
        top:             my - height / 2,
        width:           len,
        height,
        backgroundColor: dashed ? 'transparent' : color,
        opacity,
        borderStyle:     dashed ? 'dashed' : 'solid',
        borderColor:     color,
        borderTopWidth:  dashed ? height : 0,
        transform:       [{ rotate: `${angle}rad` }],
      }}
    />
  );
}

// ─── Dot at a point ────────────────────────────────────────────────────────────
function Dot({ x, y, r = 5, color, border = '#FFF' }) {
  return (
    <View style={{
      position: 'absolute', left: x - r, top: y - r,
      width: r * 2, height: r * 2, borderRadius: r,
      backgroundColor: color, borderWidth: 2, borderColor: border,
    }} />
  );
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function ProgressScreen() {
  const { profile, dailyLog, dailyHistory, streak } = useStore();
  const THEME  = useAppTheme();
  const styles = getStyles(THEME);

  // ── Derived profile values ────────────────────────────────────────────────
  const target       = profile?.targetCalories || 2000;
  const startWeight  = profile?.weight         || 70;
  const targetKg     = profile?.targetKg       || 0;
  const timelineWks  = profile?.timelineWeeks  || 12;
  const goal         = profile?.goal           || 'Maintain Weight';

  const goalWeight = goal === 'Lose Weight'
    ? startWeight - targetKg
    : goal === 'Gain Weight'
      ? startWeight + targetKg
      : startWeight;

  // ── Sort history, take last 6 + today = 7 bars max ───────────────────────
  const sortedHistory = useMemo(() =>
    [...dailyHistory]
      .sort((a, b) => a.date?.localeCompare(b.date ?? '') ?? -1)
      .slice(-6),
    [dailyHistory]
  );

  const barsData = [
    ...sortedHistory.map(d => ({ ...d, isToday: false })),
    { ...dailyLog, isToday: true },
  ];

  // ── Summary stats ─────────────────────────────────────────────────────────
  const daysTracked = sortedHistory.length + (dailyLog.caloriesConsumed > 0 ? 1 : 0);
  const avgCalories = daysTracked === 0 ? target :
    Math.round(
      (sortedHistory.reduce((s, d) => s + d.caloriesConsumed, 0) +
       dailyLog.caloriesConsumed) / daysTracked
    );

  const adherentDays = [
    ...sortedHistory,
    dailyLog.caloriesConsumed > 0 ? dailyLog : null,
  ].filter(Boolean).filter(d => d.caloriesConsumed <= target && d.caloriesConsumed > 0).length;

  const adherencePct = daysTracked === 0 ? 100
    : Math.round((adherentDays / daysTracked) * 100);

  // ── Projection math ────────────────────────────────────────────────────────
  // TDEE approximation
  const bmrBase = 10 * startWeight +
    6.25 * (profile?.height || 170) -
    5   * (profile?.age    || 25) +
    (profile?.gender === 'Male' ? 5 : -161);
  const tdee = bmrBase * 1.55;

  // Actual daily deficit/surplus based on real average intake
  const actualDailyDelta = avgCalories > 0 ? Math.abs(tdee - avgCalories) : Math.abs(tdee - target);

  // Days to reach goal at current pace
  const daysToGoal = targetKg > 0 && actualDailyDelta > 0
    ? Math.round((targetKg * 7700) / actualDailyDelta)
    : timelineWks * 7;

  const projectedGoalDate = new Date(Date.now() + daysToGoal * 86400000);
  const plannedGoalDate   = new Date(Date.now() + timelineWks * 7 * 86400000);
  const daysDiff          = Math.round((projectedGoalDate - plannedGoalDate) / 86400000);
  const onTrack           = Math.abs(daysDiff) <= 7;
  const ahead             = daysDiff < -7;

  // ── BAR CHART rendering ────────────────────────────────────────────────────
  const maxCal    = Math.max(target * 1.4, ...barsData.map(d => d.caloriesConsumed), 100);
  const barSlot   = CHART_W / Math.max(barsData.length, 1);
  const barW      = Math.max(barSlot * 0.6, 8);
  const goalLineY = BAR_CHART_H - (target / maxCal) * BAR_CHART_H;

  // ── WEIGHT LINE CHART ──────────────────────────────────────────────────────
  const totalDays = timelineWks * 7;

  // Build weight data points: { dayOffset, weight }
  const weightPoints = useMemo(() => {
    const pts = [{ dayOffset: 0, weight: startWeight, projected: false }];
    let cumKcalDelta = 0;
    sortedHistory.forEach((day, i) => {
      const delta = target - day.caloriesConsumed; // positive = deficit for lose
      cumKcalDelta += delta;
      const kg = cumKcalDelta / 7700;
      const w  = goal === 'Lose Weight' ? startWeight - Math.abs(kg)
               : goal === 'Gain Weight' ? startWeight + Math.abs(kg)
               : startWeight;
      pts.push({ dayOffset: i + 1, weight: w, projected: false });
    });
    // Today
    if (dailyLog.caloriesConsumed > 0) {
      cumKcalDelta += target - dailyLog.caloriesConsumed;
      const kg = cumKcalDelta / 7700;
      const w  = goal === 'Lose Weight' ? startWeight - Math.abs(kg)
               : goal === 'Gain Weight' ? startWeight + Math.abs(kg)
               : startWeight;
      pts.push({ dayOffset: sortedHistory.length + 1, weight: w, projected: false });
    }
    return pts;
  }, [sortedHistory, dailyLog, startWeight, target, goal]);

  const lastActual = weightPoints[weightPoints.length - 1];
  const projPoints = lastActual
    ? [lastActual, { dayOffset: totalDays, weight: goalWeight, projected: true }]
    : [];

  // Coordinate mappers
  const wMin = Math.min(goalWeight, startWeight) - 1.5;
  const wMax = Math.max(goalWeight, startWeight) + 1.5;
  const toLineX = (dayOffset) => (dayOffset / totalDays) * CHART_W;
  const toLineY = (weight) => LINE_CHART_H - ((weight - wMin) / (wMax - wMin)) * LINE_CHART_H;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── HEADER ──────────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Progress</Text>
          <Text style={styles.headerSub}>
            {goal !== 'Maintain Weight' && targetKg > 0
              ? `${goal === 'Lose Weight' ? 'Lose' : 'Gain'} ${targetKg} kg in ${timelineWks} weeks`
              : 'Maintain your weight'}
          </Text>
        </View>

        {/* ── STATS ROW ────────────────────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard label="Avg Calories" value={avgCalories} sub="kcal/day" color={THEME.primary} THEME={THEME} />
          <StatCard label="Adherence" value={`${adherencePct}%`} sub={`${adherentDays}/${daysTracked} days`} color="#27AE60" THEME={THEME} />
          <StatCard label="Streak" value={streak} sub="days 🔥" color="#F39C12" THEME={THEME} />
        </View>

        {/* ── CALORIE BAR CHART ─────────────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📊 Daily Calories</Text>
          <Text style={styles.cardSub}>Last {barsData.length} days vs your {target.toLocaleString()} kcal goal</Text>

          {barsData.length === 0 || barsData.every(d => d.caloriesConsumed === 0) ? (
            <View style={styles.emptyChart}>
              <FontAwesome5 name="chart-bar" size={36} color={THEME.border} />
              <Text style={styles.emptyChartText}>Log meals to see your calorie chart</Text>
            </View>
          ) : (
            <>
              {/* Chart area */}
              <View style={{ height: BAR_CHART_H + 28, position: 'relative' }}>
                {/* Y-axis label */}
                <Text style={[styles.yLabel, { top: goalLineY - 10 }]}>{target}</Text>

                {/* Goal line */}
                <View style={[styles.goalLine, { top: goalLineY }]} />

                {/* Bars */}
                {barsData.map((day, i) => {
                  const cal    = day.caloriesConsumed;
                  const barH   = cal > 0 ? Math.max((cal / maxCal) * BAR_CHART_H, 4) : 0;
                  const x      = i * barSlot + (barSlot - barW) / 2;
                  const isOver = cal > target;
                  const barColor = day.isToday ? THEME.primary
                    : isOver ? '#E74C3C' : '#27AE60';

                  return (
                    <View key={i} style={{ position: 'absolute', left: x, bottom: 24 }}>
                      {/* Value label on top of bar */}
                      {cal > 0 && (
                        <Text style={[styles.barLabel, { color: barColor }]}>
                          {cal >= 1000 ? `${(cal/1000).toFixed(1)}k` : cal}
                        </Text>
                      )}
                      {/* Bar */}
                      <View style={{
                        width: barW, height: barH,
                        backgroundColor: barColor,
                        borderTopLeftRadius: 6, borderTopRightRadius: 6,
                        opacity: day.isToday ? 1 : 0.82,
                      }} />
                      {/* Day label */}
                      <Text style={styles.barDayLabel}>{dayLabel(day.date, day.isToday)}</Text>
                    </View>
                  );
                })}
              </View>

              {/* Legend */}
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#27AE60' }]} />
                  <Text style={styles.legendText}>Under goal</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#E74C3C' }]} />
                  <Text style={styles.legendText}>Over goal</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: THEME.primary }]} />
                  <Text style={styles.legendText}>Today</Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* ── WEIGHT TRAJECTORY LINE CHART ─────────────────────────────────── */}
        {goal !== 'Maintain Weight' && targetKg > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📈 Weight Journey</Text>
            <Text style={styles.cardSub}>
              {startWeight} kg → {goalWeight} kg  ·  {timelineWks} week timeline
            </Text>

            {/* Chart */}
            <View style={{ height: LINE_CHART_H + 30, position: 'relative', marginTop: 12 }}>
              {/* Y-axis labels */}
              <Text style={[styles.yLabel, { top: toLineY(startWeight) - 10 }]}>
                {startWeight}
              </Text>
              <Text style={[styles.yLabel, { top: toLineY(goalWeight) - 10, right: 0, left: undefined }]}>
                {goalWeight} kg
              </Text>

              {/* Goal line (horizontal dashed) */}
              <View style={[styles.goalLine, { top: toLineY(goalWeight), borderColor: '#27AE60', borderStyle: 'dashed' }]} />

              {/* Actual weight line segments */}
              {weightPoints.map((pt, i) => {
                if (i === 0) return null;
                const prev = weightPoints[i - 1];
                return (
                  <Segment
                    key={`act-${i}`}
                    x1={toLineX(prev.dayOffset)} y1={toLineY(prev.weight)}
                    x2={toLineX(pt.dayOffset)}   y2={toLineY(pt.weight)}
                    color={THEME.primary} height={3}
                  />
                );
              })}

              {/* Actual dots */}
              {weightPoints.map((pt, i) => (
                <Dot
                  key={`dot-${i}`}
                  x={toLineX(pt.dayOffset)} y={toLineY(pt.weight)}
                  color={i === 0 ? '#888' : THEME.primary} border={THEME.card}
                />
              ))}

              {/* Projected dashed line */}
              {projPoints.length === 2 && (
                <>
                  <Segment
                    x1={toLineX(projPoints[0].dayOffset)} y1={toLineY(projPoints[0].weight)}
                    x2={toLineX(projPoints[1].dayOffset)} y2={toLineY(projPoints[1].weight)}
                    color="#27AE60" height={2} dashed opacity={0.7}
                  />
                  <Dot
                    x={toLineX(projPoints[1].dayOffset)} y={toLineY(projPoints[1].weight)}
                    color="#27AE60" border={THEME.card} r={6}
                  />
                </>
              )}

              {/* X-axis labels */}
              <Text style={[styles.barDayLabel, { position: 'absolute', bottom: 0, left: 0 }]}>Start</Text>
              <Text style={[styles.barDayLabel, { position: 'absolute', bottom: 0, right: 0 }]}>
                Week {timelineWks}
              </Text>

              {/* "You are here" label */}
              {lastActual && (
                <View style={{
                  position: 'absolute',
                  left: toLineX(lastActual.dayOffset) - 28,
                  top:  toLineY(lastActual.weight) - 36,
                  backgroundColor: THEME.primary,
                  borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3,
                }}>
                  <Text style={{ color: '#FFF', fontSize: 10, fontWeight: 'bold' }}>
                    ~{lastActual.weight.toFixed(1)} kg
                  </Text>
                </View>
              )}
            </View>

            {/* Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendLine, { backgroundColor: THEME.primary }]} />
                <Text style={styles.legendText}>Actual progress</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendLine, { backgroundColor: '#27AE60', opacity: 0.7 }]} />
                <Text style={styles.legendText}>Projected to goal</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── PROJECTION SUMMARY CARD ───────────────────────────────────────── */}
        <View style={[styles.card, styles.projCard]}>
          <View style={styles.projIconWrap}>
            <FontAwesome5
              name={onTrack ? 'flag-checkered' : ahead ? 'rocket' : 'clock'}
              size={22} color={onTrack ? THEME.primary : ahead ? '#27AE60' : '#E67E22'}
            />
          </View>
          <Text style={styles.projTitle}>
            {onTrack ? '🎯 Right on Track!'
           : ahead   ? '🚀 Ahead of Schedule!'
                     : '⏳ Slightly Behind'}
          </Text>
          <Text style={styles.projBody}>
            {goal === 'Maintain Weight'
              ? `You've been maintaining your calorie balance for ${daysTracked} day${daysTracked !== 1 ? 's' : ''}. Keep it up!`
              : `At your current average of ${avgCalories} kcal/day, you're projected to reach your goal by `}
            {goal !== 'Maintain Weight' && (
              <Text style={styles.projDate}>{fmtDateLong(projectedGoalDate)}</Text>
            )}
            {goal !== 'Maintain Weight' && '.'}
          </Text>

          {goal !== 'Maintain Weight' && Math.abs(daysDiff) > 7 && (
            <View style={styles.projHint}>
              <FontAwesome5 name="lightbulb" size={13} color="#E67E22" />
              <Text style={styles.projHintText}>
                {ahead
                  ? `That's ${Math.abs(daysDiff)} days sooner than planned — great consistency!`
                  : `Eating ${Math.round(Math.abs(avgCalories - target))} kcal closer to your daily goal would get you back on track.`}
              </Text>
            </View>
          )}

          {/* Timeline bar */}
          {goal !== 'Maintain Weight' && (
            <View style={styles.timelineBar}>
              <View style={[
                styles.timelineFill,
                {
                  width: `${Math.min(100, (daysTracked / (timelineWks * 7)) * 100)}%`,
                  backgroundColor: onTrack || ahead ? THEME.primary : '#E67E22',
                }
              ]} />
            </View>
          )}
          {goal !== 'Maintain Weight' && (
            <View style={styles.timelineLabels}>
              <Text style={styles.timelineLabelText}>Day {daysTracked}</Text>
              <Text style={styles.timelineLabelText}>
                Day {timelineWks * 7} — {fmtDate(plannedGoalDate.toISOString())}
              </Text>
            </View>
          )}
        </View>

        {/* ── MACROS BREAKDOWN ──────────────────────────────────────────────── */}
        {daysTracked > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🥗 Average Macros This Week</Text>
            <MacroBar
              label="Protein" value={Math.round(dailyLog.proteinConsumed)}
              max={profile?.targetProtein || 120}
              color="#E67E22" THEME={THEME}
            />
            <MacroBar
              label="Carbs"
              value={Math.round(dailyLog.carbsConsumed)}
              max={Math.round(target * 0.5 / 4)}
              color="#3498DB" THEME={THEME}
            />
            <MacroBar
              label="Fats"
              value={Math.round(dailyLog.fatsConsumed)}
              max={Math.round(target * 0.3 / 9)}
              color="#9B59B6" THEME={THEME}
            />
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color, THEME }) {
  return (
    <View style={{
      flex: 1, backgroundColor: THEME.card,
      borderRadius: 16, padding: 14, marginHorizontal: 4,
      alignItems: 'center', borderWidth: 1, borderColor: THEME.border,
    }}>
      <Text style={{ fontSize: 22, fontWeight: 'bold', color }}>{value}</Text>
      <Text style={{ fontSize: 10, color: THEME.textSub, marginTop: 2, textAlign: 'center' }}>{sub}</Text>
      <Text style={{ fontSize: 11, color: THEME.textSub, marginTop: 3, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

function MacroBar({ label, value, max, color, THEME }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: THEME.textMain }}>{label}</Text>
        <Text style={{ fontSize: 12, color: THEME.textSub }}>{value}g / {max}g</Text>
      </View>
      <View style={{ height: 8, backgroundColor: THEME.border, borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 8, backgroundColor: color, borderRadius: 4 }} />
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const getStyles = (THEME) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingBottom: 20 },

  header: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 24, paddingTop: 20, paddingBottom: 30,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
    marginBottom: 20,
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFF' },
  headerSub:   { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 4 },

  statsRow: { flexDirection: 'row', paddingHorizontal: CARD_MX, marginBottom: 16 },

  card: {
    backgroundColor: THEME.card, marginHorizontal: CARD_MX,
    borderRadius: 20, padding: CARD_PAD,
    marginBottom: 16, borderWidth: 1, borderColor: THEME.border,
    shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8, elevation: 3,
  },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: THEME.textMain, marginBottom: 2 },
  cardSub:   { fontSize: 12, color: THEME.textSub, marginBottom: 12 },

  // Chart elements
  yLabel:   { position: 'absolute', fontSize: 10, color: THEME.textSub, left: 0 },
  goalLine: {
    position: 'absolute', left: 0, right: 0, height: 1.5,
    backgroundColor: 'transparent',
    borderTopWidth: 1.5, borderColor: THEME.textSub,
    borderStyle: 'dashed', opacity: 0.5,
  },
  barLabel:    { fontSize: 9, fontWeight: 'bold', textAlign: 'center', marginBottom: 3 },
  barDayLabel: { fontSize: 9, color: THEME.textSub, textAlign: 'center', marginTop: 4 },

  emptyChart: { height: BAR_CHART_H, justifyContent: 'center', alignItems: 'center', gap: 10 },
  emptyChartText: { color: THEME.textSub, fontSize: 14, textAlign: 'center' },

  legendRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:  { width: 10, height: 10, borderRadius: 5 },
  legendLine: { width: 20, height: 3, borderRadius: 2 },
  legendText: { fontSize: 11, color: THEME.textSub },

  // Projection card
  projCard:    { alignItems: 'center' },
  projIconWrap: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: THEME.isDark ? '#1C312E' : '#F0FDF8',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  projTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.textMain, marginBottom: 8 },
  projBody:  { fontSize: 14, color: THEME.textSub, textAlign: 'center', lineHeight: 22, marginBottom: 12 },
  projDate:  { fontWeight: 'bold', color: THEME.primary },
  projHint:  {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: THEME.isDark ? '#2D1F0A' : '#FFF8EE',
    padding: 12, borderRadius: 12, marginBottom: 16, width: '100%',
  },
  projHintText: { fontSize: 12, color: '#E67E22', flex: 1, lineHeight: 18 },

  timelineBar:    { height: 8, backgroundColor: THEME.border, borderRadius: 4, overflow: 'hidden', width: '100%', marginBottom: 6 },
  timelineFill:   { height: 8, borderRadius: 4 },
  timelineLabels: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  timelineLabelText: { fontSize: 11, color: THEME.textSub },
});
