import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useBodyRecord, useBodyRecords } from '@/api/body';
import { errorMessage } from '@/api/client';
import { useGoals, type GoalKey } from '@/api/goal';
import { useExercises, useLatestWorkout } from '@/api/workout';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { LineChart } from '@/components/LineChart';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { ServerStatusCard } from '@/components/ServerStatusCard';
import { labels, numberSpecs } from '@/features/body/fields';
import { chartKeys, goalLines, periods, pointsOf, xRange, type Period } from '@/features/dashboard/chart';
import { formatDiff, formatValue, latestPoint, progressOf } from '@/features/dashboard/progress';
import { filledCount, workoutToday } from '@/features/dashboard/today';
import { formatWeight } from '@/features/workout/logic';
import { resultSubtitle } from '@/features/workout/result';
import { formatShortDate, todayKey, type DateKey } from '@/lib/date';
import { minTouch, spacing, useColors } from '@/theme';

export default function DashboardScreen() {
  const today = todayKey();
  return (
    <Screen
      title="대시보드"
      right={<IconButton icon="settings-outline" label="설정" onPress={() => router.push('/settings')} />}>
      <TodayCard today={today} />
      <ChartCard today={today} />
      <ProgressCard today={today} />
      <ExerciseCard />
      <ServerStatusCard />
    </Screen>
  );
}

/** 불러오는 중 / 실패 문구. 둘 다 아니면 null */
function loadState(query: { isPending: boolean; isError: boolean; error: unknown }) {
  if (query.isPending) return <ActivityIndicator />;
  if (query.isError) return <AppText color="danger">불러오기 실패: {errorMessage(query.error)}</AppText>;
  return null;
}

const unit = (key: GoalKey) => numberSpecs[key].unit ?? '';

// ---- 오늘 할 일 ----

function TodayCard({ today }: { today: DateKey }) {
  const record = useBodyRecord(today);
  const latest = useLatestWorkout();

  const bodyRows = (['아침', '저녁'] as const).map((section) => {
    const f = record.data === undefined ? null : filledCount(record.data, section);
    return (
      <TodoRow
        key={section}
        label={`${section} 기록`}
        done={f?.complete ?? false}
        value={f ? `${f.filled}/${f.total}` : record.isError ? '불러오기 실패' : '…'}
        onPress={() => router.navigate('/body')}
      />
    );
  });
  const workout = latest.data === undefined ? null : workoutToday(latest.data, today);

  return (
    <Card>
      <AppText variant="title">오늘 할 일</AppText>
      {bodyRows}
      <TodoRow
        label="운동"
        done={workout?.done ?? false}
        value={workout?.text ?? (latest.isError ? '불러오기 실패' : '…')}
        onPress={() => router.navigate('/workout')}
      />
    </Card>
  );
}

function TodoRow({ label, done, value, onPress }: { label: string; done: boolean; value: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${done ? '완료' : ''} ${value}`}
      onPress={onPress}
      style={({ pressed }) => [styles.todo, pressed && { opacity: 0.6 }]}>
      <Ionicons
        name={done ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={done ? colors.success : colors.textTertiary}
      />
      <AppText variant="label" style={styles.grow}>
        {label}
      </AppText>
      <AppText color="textSecondary" tabular>
        {value}
      </AppText>
      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
    </Pressable>
  );
}

// ---- 차트 ----

function ChartCard({ today }: { today: DateKey }) {
  const records = useBodyRecords();
  const goals = useGoals();
  const [key, setKey] = useState<GoalKey>('weight');
  const [period, setPeriod] = useState<Period>('1m');

  const state = loadState(records) ?? loadState(goals);
  let body = state;
  if (!state && records.data && goals.data) {
    const all = pointsOf(records.data, key);
    const { start, end } = xRange(period, today, all);
    const points = all.filter((p) => p.date >= start);
    body =
      points.length === 0 ? (
        <AppText color="textSecondary" style={styles.emptyChart}>
          이 기간에 기록이 없습니다
        </AppText>
      ) : (
        <LineChart points={points} start={start} end={end} lines={goalLines(goals.data, key)} />
      );
  }

  return (
    <Card>
      <Segmented scroll options={chartKeys.map((k) => ({ key: k, label: labels[k] }))} value={key} onChange={setKey} />
      <Segmented options={periods} value={period} onChange={setPeriod} />
      <AppText variant="caption" color="textTertiary">
        {labels[key]}
        {unit(key) ? ` (${unit(key)})` : ''}
      </AppText>
      {body}
    </Card>
  );
}

// ---- 목표 진행 ----

function ProgressCard({ today }: { today: DateKey }) {
  const records = useBodyRecords();
  const goals = useGoals();
  const state = loadState(records) ?? loadState(goals);

  return (
    <Card>
      <AppText variant="title">목표 진행</AppText>
      {state ??
        chartKeys.map((key) => {
          const latest = latestPoint(records.data ?? [], key);
          const p = progressOf(goals.data ?? [], key, latest?.value ?? null);
          if (!p) return null;
          const value = latest ? `${formatValue(latest.value)}${unit(key)}` : '기록 없음';
          const date = latest && latest.date !== today ? formatShortDate(latest.date) : null;
          return (
            <View key={key} style={styles.progress}>
              <View style={styles.progressHead}>
                <AppText variant="label" style={styles.grow}>
                  {labels[key]}
                </AppText>
                {date && (
                  <AppText variant="caption" color="textTertiary" tabular>
                    {date}
                  </AppText>
                )}
                <AppText tabular>{value}</AppText>
                {p.kind === 'bar' && (
                  <AppText variant="label" tabular style={styles.percent}>
                    {p.ratio === null ? '' : `${Math.round(p.ratio * 100)}%`}
                  </AppText>
                )}
              </View>
              {p.kind === 'bar' ? (
                <>
                  <ProgressBar
                    fill={(p.ratio ?? 0) / p.scaleMax}
                    ticks={[...(p.minAt === null ? [] : [p.minAt / p.scaleMax]), 1 / p.scaleMax]}
                    reached={(p.ratio ?? 0) >= 1}
                  />
                  <AppText variant="caption" color="textTertiary" tabular>
                    시작 {formatValue(p.init)} → 목표 {formatValue(p.goal)}
                  </AppText>
                </>
              ) : (
                <AppText variant="caption" color="textTertiary" tabular>
                  유지 목표 {formatValue(p.goal)}
                  {p.current !== null && p.diff !== null
                    ? ` · 현재 ${formatValue(p.current)}(${formatDiff(p.diff)})`
                    : ''}
                </AppText>
              )}
            </View>
          );
        })}
    </Card>
  );
}

// ---- 운동 상태 ----

function ExerciseCard() {
  const exercises = useExercises();
  const state = loadState(exercises);
  return (
    <Card>
      <AppText variant="title">운동 상태</AppText>
      {state ??
        exercises.data?.groups.map((g) => (
          <View key={g.weight_type} style={styles.group}>
            <AppText variant="label" color="textSecondary" tabular>
              {g.weight_type} 그룹 {formatWeight(g.weight)}kg
            </AppText>
            {exercises.data?.exercises
              .filter((e) => e.weight_type === g.weight_type)
              .map((e) => (
                <View key={e.id} style={styles.exercise}>
                  <AppText style={styles.grow}>{e.name}</AppText>
                  <AppText color="textSecondary" tabular>
                    {resultSubtitle(e)}
                  </AppText>
                </View>
              ))}
          </View>
        ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: minTouch },
  emptyChart: { paddingVertical: spacing.xxl, textAlign: 'center' },
  progress: { gap: spacing.xs, paddingVertical: spacing.xs },
  progressHead: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  percent: { minWidth: 48, textAlign: 'right' },
  group: { gap: spacing.xs, paddingTop: spacing.xs },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
