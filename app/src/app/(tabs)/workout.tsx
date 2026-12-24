import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';

import { errorMessage } from '@/api/client';
import {
  useExercises,
  useWorkoutCommand,
  useWorkoutDay,
  type ExerciseInfo,
  type WorkoutCommand,
  type WorkoutDay,
  type WorkoutExercise,
} from '@/api/workout';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CountDialog } from '@/components/CountDialog';
import { DateBar } from '@/components/DateBar';
import { ExerciseChips } from '@/components/ExerciseChips';
import { ExercisePage } from '@/components/ExercisePage';
import { RestBar } from '@/components/RestBar';
import { Screen } from '@/components/Screen';
import { SetRow } from '@/components/SetRow';
import { Stepper } from '@/components/Stepper';
import {
  DONE_WITHOUT_SETS_MESSAGE,
  exerciseSummary,
  finishConfirmMessage,
  formatSeconds,
  initialIndex,
  isClosed,
  nextOpenIndex,
  nextSetNo,
  openNames,
  remainingSeconds,
  setTone,
  skipWithSetsMessage,
} from '@/features/workout/logic';
import { useRestTimer, type RestEnded } from '@/features/workout/rest-timer';
import { formatMonthDay, todayKey, type DateKey } from '@/lib/date';
import { spacing } from '@/theme';

const TITLE = '운동기록';
const KEEP_AWAKE_TAG = 'workout';

/** 버튼을 누르라고 하지 않고 "넘어갈까요?"로 묻는다 (R5 1절) */
function confirm(message: string, yes: string, onYes: () => void) {
  Alert.alert(message, undefined, [
    { text: '취소', style: 'cancel' },
    { text: yes, onPress: onYes },
  ]);
}

export default function WorkoutScreen() {
  const [date, setDate] = useState<DateKey>(todayKey());
  const query = useWorkoutDay(date);
  const exercises = useExercises();
  const { notificationsAllowed, requestNotifications } = useRestTimer();
  const askedNotifications = useRef(false);

  // 운동기록 탭을 보는 동안만 화면을 켜 둔다
  useFocusEffect(
    useCallback(() => {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
      return () => {
        deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
      };
    }, []),
  );

  // 처음 들어오면 휴식 끝 알림 권한을 묻는다 (앱을 켤 때마다 한 번)
  useEffect(() => {
    if (notificationsAllowed === false && !askedNotifications.current) {
      askedNotifications.current = true;
      requestNotifications();
    }
  }, [notificationsAllowed, requestNotifications]);

  if (query.isSuccess) {
    return <DayView key={date} day={query.data} infos={exercises.data?.exercises} onDateChange={setDate} />;
  }

  return (
    <Screen title={TITLE} header={<DateBar date={date} onChange={setDate} />} footer={<RestBar />}>
      {query.isPending ? (
        <Card style={styles.center}>
          <ActivityIndicator />
          <AppText color="textSecondary">불러오는 중</AppText>
        </Card>
      ) : (
        // 불러오기 실패: 서버 상태를 모르는 채로 기록하지 않도록 입력을 보여주지 않는다
        <Card>
          <AppText variant="title">불러오기 실패</AppText>
          <AppText color="textSecondary">{errorMessage(query.error)}</AppText>
          <AppText variant="caption" color="textTertiary">
            다시 불러오기 전에는 기록할 수 없습니다.
          </AppText>
          <Button label="다시 시도" loading={query.isFetching} onPress={() => query.refetch()} />
        </Card>
      )}
    </Screen>
  );
}

type DayProps = {
  day: WorkoutDay;
  infos: ExerciseInfo[] | undefined;
  onDateChange: (date: DateKey) => void;
};

type Editing = { exerciseId: number; setNo: number };

function DayView({ day, infos, onDateChange }: DayProps) {
  const date = day.reg_dt;
  const today = todayKey();
  const command = useWorkoutCommand();
  const { timer, start: startRest, skip: skipRest, retarget: retargetRest, clear: clearRest, onEnd } = useRestTimer();
  const [message, setMessage] = useState<string | null>(null);
  const [index, setIndex] = useState(() => initialIndex(day.exercises));
  const [editing, setEditing] = useState<Editing | null>(null);
  const [width, setWidth] = useState(0);
  /** 입력 중인 다음 세트 횟수 ("종목-세트" → 횟수). 없으면 목표 횟수 */
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  /** 끝낸 뒤 세트를 더 하는 종목 */
  const [resuming, setResuming] = useState<number[]>([]);
  const listRef = useRef<FlatList<WorkoutExercise>>(null);

  const busy = command.isPending;
  const finished = day.finished_at != null;
  const mode: 'unfinished' | 'blocked' | 'finished' | 'active' =
    !day.started && day.unfinished_date
      ? 'unfinished'
      : !day.started && !day.can_start
        ? 'blocked'
        : finished
          ? 'finished'
          : 'active';

  function goTo(i: number) {
    setIndex(i);
    listRef.current?.scrollToIndex({ index: i, animated: true });
  }

  /** 요청을 보내고 실패하면 아래에 문구를 보여준다. 성공하면 그날 화면 */
  async function run(cmd: WorkoutCommand): Promise<WorkoutDay | null> {
    setMessage(null);
    try {
      return await command.mutateAsync(cmd);
    } catch (e) {
      setMessage(errorMessage(e));
      return null;
    }
  }

  /** 끝난 종목 다음의 안 끝난 종목으로 */
  function moveAfter(next: WorkoutDay, exerciseId: number) {
    const from = next.exercises.findIndex((e) => e.exercise_id === exerciseId);
    const to = nextOpenIndex(next.exercises, from);
    if (to != null) goTo(to);
  }

  // 마지막 세트 뒤의 휴식이 끝나면 다음 종목으로 넘긴다
  const handleRestEnd = useEffectEvent((ended: RestEnded) => {
    if (ended.afterLastSet && ended.date === date) moveAfter(day, ended.exerciseId);
  });
  useEffect(() => onEnd(handleRestEnd), [onEnd]);

  async function saveSet(ex: WorkoutExercise, setNo: number, count: number): Promise<boolean> {
    const isNew = !ex.sets.some((s) => s.set_no === setNo);
    const next = await run({ type: 'saveSet', date, exerciseId: ex.exercise_id, setNo, count });
    if (!next) return false;
    if (!isNew) return true;

    // 새 세트면 휴식 시작. 모든 종목이 끝났으면 휴식 없이 '운동 마치기'
    const i = next.exercises.findIndex((e) => e.exercise_id === ex.exercise_id);
    const saved = next.exercises[i];
    const afterLastSet = isClosed(saved.status);
    const target = afterLastSet ? nextOpenIndex(next.exercises, i) : i;
    if (target == null) {
      if (timer) await skipRest();
      return true;
    }
    const t = next.exercises[target];
    await startRest({
      nextLabel: `${t.name} ${t.sets.length + 1}세트`,
      afterLastSet,
      date,
      exerciseId: ex.exercise_id,
    });
    return true;
  }

  async function close(ex: WorkoutExercise, type: 'done' | 'skip') {
    const next = await run({ type, date, exerciseId: ex.exercise_id });
    if (!next) return;
    moveAfter(next, ex.exercise_id);
    // 휴식 중이면 다음 할 일을 새 종목으로 바꾼다. 남은 종목이 없으면 휴식을 끝낸다
    if (timer?.date === date) {
      const from = next.exercises.findIndex((e) => e.exercise_id === ex.exercise_id);
      const to = nextOpenIndex(next.exercises, from);
      if (to == null) await skipRest();
      else await retargetRest(`${next.exercises[to].name} ${next.exercises[to].sets.length + 1}세트`);
    }
  }

  function onDone(ex: WorkoutExercise) {
    if (ex.sets.length === 0) confirm(DONE_WITHOUT_SETS_MESSAGE, '건너뛰기', () => close(ex, 'skip'));
    else close(ex, 'done');
  }

  function onSkip(ex: WorkoutExercise) {
    if (ex.sets.length > 0) confirm(skipWithSetsMessage(ex.sets.length), '넘어가기', () => close(ex, 'done'));
    else close(ex, 'skip');
  }

  function onFinish() {
    const names = openNames(day.exercises);
    const finish = async () => {
      const next = await run({ type: 'finish', date, closeOpen: names.length > 0 });
      if (next && timer?.date === date) await skipRest();
    };
    if (names.length === 0) finish();
    else confirm(finishConfirmMessage(names), '마치기', finish);
  }

  function finishUnfinished(unfinished: DateKey) {
    confirm(`${formatMonthDay(unfinished)} 운동을 마치고 넘어갈까요?`, '마치고 넘어가기', async () => {
      // 전날을 마치고 전날 화면(마친 날 요약, R7부터 결과 버튼)을 먼저 보여준다
      if (await run({ type: 'finish', date: unfinished, closeOpen: true })) onDateChange(unfinished);
    });
  }

  // 화면 아래 고정 입력: 지금 보는 종목의 다음 세트
  const current = mode === 'active' ? day.exercises[index] : undefined;
  const currentNext = current ? nextSetNo(current) : null;
  const inputOpenFor = (ex: WorkoutExercise) =>
    nextSetNo(ex) != null && (!isClosed(ex.status) || resuming.includes(ex.exercise_id));
  const showInput = current != null && currentNext != null && inputOpenFor(current);
  const draftKey = current ? `${current.exercise_id}-${currentNext}` : '';
  const draft = current ? (drafts[draftKey] ?? current.target_count) : 0;

  function onSavePress() {
    if (!current || currentNext == null) return;
    const ex = current;
    const setNo = currentNext;
    const count = draft;
    const save = async () => {
      if (await saveSet(ex, setNo, count)) setResuming((ids) => ids.filter((id) => id !== ex.exercise_id));
    };
    // 휴식 중에 누르면 실수인지 묻는다
    const left = timer && timer.date === date ? remainingSeconds(timer.endAt, Date.now()) : 0;
    if (left > 0) confirm(`휴식이 ${formatSeconds(left)} 남았습니다. 지금 저장할까요?`, '저장', save);
    else save();
  }

  const editingEx = editing && day.exercises.find((e) => e.exercise_id === editing.exerciseId);
  const editingSet = editing && editingEx?.sets.find((s) => s.set_no === editing.setNo);

  const header = (
    <View>
      <DateBar date={date} onChange={onDateChange} />
      {mode === 'active' && <ExerciseChips exercises={day.exercises} index={index} onSelect={goTo} />}
    </View>
  );

  const showFinish = mode === 'active' && day.started;
  const footer = (
    <>
      {message && (
        <AppText variant="caption" color="danger">
          {message}
        </AppText>
      )}
      <RestBar />
      {showInput && current && (
        <View style={styles.inputRow}>
          <Stepper
            label={`${currentNext}세트 횟수`}
            value={draft}
            onChange={(n) => setDrafts((d) => ({ ...d, [draftKey]: n }))}
            min={0}
            max={100}
            size="large"
            disabled={busy}
          />
          <View style={styles.flex}>
            <Button
              label={`${currentNext}세트 저장`}
              size="large"
              loading={busy && command.variables?.type === 'saveSet'}
              disabled={busy}
              onPress={onSavePress}
            />
          </View>
        </View>
      )}
      {(showInput || showFinish) && (
        <View style={styles.bottomRow}>
          <AppText variant="caption" color="textTertiary" tabular style={styles.flex}>
            {showInput && current ? `${current.name} · 최소 ${current.min_count}회 · 목표 ${current.target_count}회` : ''}
          </AppText>
          {showFinish && (
            <Button
              label="운동 마치기"
              size="small"
              variant={day.exercises.every((e) => isClosed(e.status)) ? 'primary' : 'secondary'}
              loading={busy && command.variables?.type === 'finish'}
              disabled={busy}
              onPress={onFinish}
            />
          )}
        </View>
      )}
    </>
  );
  const hasFooter = message != null || timer != null || showInput || showFinish;

  return (
    <Screen title={TITLE} header={header} footer={hasFooter ? footer : undefined}>
      {mode === 'unfinished' && day.unfinished_date && (
        <Card>
          <AppText variant="title">{formatMonthDay(day.unfinished_date)} 운동을 마치지 않았습니다</AppText>
          <AppText color="textSecondary">
            마치면 세트가 있는 종목은 완료, 없는 종목은 건너뛴 것으로 정리합니다. 그 다음 이 날 운동을 시작할 수
            있습니다.
          </AppText>
          <Button
            label="마치고 넘어가기"
            loading={busy}
            onPress={() => finishUnfinished(day.unfinished_date as DateKey)}
          />
        </Card>
      )}

      {mode === 'blocked' && (
        <Card>
          <AppText variant="title">기록할 수 없는 날</AppText>
          <AppText color="textSecondary">{day.start_blocked_reason}</AppText>
        </Card>
      )}

      {mode === 'finished' && (
        <>
          <Card>
            <AppText variant="title">운동을 마쳤습니다</AppText>
            <AppText variant="caption" color="textSecondary">
              {day.finished_at?.slice(11, 16)}에 마침 · 세트를 누르면 횟수를 고칠 수 있습니다
            </AppText>
          </Card>
          {day.exercises.map((ex) => (
            <Card key={ex.exercise_id}>
              <View style={styles.titleRow}>
                <AppText variant="label" style={styles.flex}>
                  {ex.name}
                </AppText>
                <AppText variant="caption" color={ex.status === 'SKIPPED' ? 'textTertiary' : 'success'}>
                  {ex.status === 'SKIPPED' ? '건너뜀' : '완료'}
                </AppText>
              </View>
              <AppText variant="caption" color="textSecondary" tabular>
                {exerciseSummary(ex)}
              </AppText>
              {ex.sets.map((s) => (
                <SetRow
                  key={s.set_no}
                  setNo={s.set_no}
                  count={s.count}
                  tone={setTone(s.count, ex)}
                  onPress={busy ? undefined : () => setEditing({ exerciseId: ex.exercise_id, setNo: s.set_no })}
                />
              ))}
            </Card>
          ))}
          {date !== today && <Button label="오늘 운동 시작" onPress={() => onDateChange(today)} />}
        </>
      )}

      {mode === 'active' && (
        <>
          {!day.started && (
            <AppText variant="caption" color="textSecondary">
              아직 시작하지 않은 날입니다. 첫 세트를 저장하면 시작됩니다.
            </AppText>
          )}
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 && (
              <FlatList
                ref={listRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                data={day.exercises}
                extraData={busy}
                keyExtractor={(ex) => String(ex.exercise_id)}
                initialScrollIndex={index}
                getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                renderItem={({ item, index: i }) => (
                  <View style={{ width }}>
                    <ExercisePage
                      ex={item}
                      info={infos?.find((info) => info.id === item.exercise_id)}
                      position={`${i + 1} / ${day.exercises.length}`}
                      busy={busy}
                      inputOpen={inputOpenFor(item)}
                      onResume={() => setResuming((ids) => [...ids, item.exercise_id])}
                      onEditSet={(setNo) => setEditing({ exerciseId: item.exercise_id, setNo })}
                      onDone={() => onDone(item)}
                      onSkip={() => onSkip(item)}
                    />
                  </View>
                )}
              />
            )}
          </View>
        </>
      )}

      {editing && editingEx && editingSet && (
        <CountDialog
          title={`${editingEx.name} ${editing.setNo}세트`}
          initial={editingSet.count}
          busy={busy}
          canDelete={!finished && editing.setNo === editingEx.sets.length}
          onSave={async (count) => {
            await run({ type: 'saveSet', date, exerciseId: editing.exerciseId, setNo: editing.setNo, count });
            setEditing(null);
          }}
          onDelete={async () => {
            const next = await run({ type: 'deleteSet', date, exerciseId: editing.exerciseId, setNo: editing.setNo });
            // 지운 세트가 시작한 휴식이면 없앤다
            if (next && timer?.date === date && timer.exerciseId === editing.exerciseId) await clearRest();
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
