package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.bodyshaper.common.BadRequestException;
import com.example.bodyshaper.common.ConflictException;
import com.example.bodyshaper.common.NotFoundException;

/**
 * 그날 운동 기록과 운동 마치기. 운영 규칙: docs/재개발/R5-운동기록-API.md 1절.
 * 변경 메서드는 모두 그날 화면(WorkoutDayDto)을 돌려준다.
 */
@Service
public class WorkoutService {

    static final String FINISHED = "이미 '운동 마치기'를 한 날입니다. 저장한 세트의 횟수만 고칠 수 있습니다";

    private final ExerciseInfoRepository infoRepository;
    private final ExerciseStateRepository stateRepository;
    private final WeightStateRepository weightRepository;
    private final WorkoutDayRepository dayRepository;
    private final ExerciseRecordRepository recordRepository;
    private final ExerciseSetRepository setRepository;
    private final ProgressLogRepository logRepository;
    private final Clock clock;

    public WorkoutService(ExerciseInfoRepository infoRepository, ExerciseStateRepository stateRepository,
            WeightStateRepository weightRepository, WorkoutDayRepository dayRepository,
            ExerciseRecordRepository recordRepository, ExerciseSetRepository setRepository,
            ProgressLogRepository logRepository, Clock clock) {
        this.infoRepository = infoRepository;
        this.stateRepository = stateRepository;
        this.weightRepository = weightRepository;
        this.dayRepository = dayRepository;
        this.recordRepository = recordRepository;
        this.setRepository = setRepository;
        this.logRepository = logRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Optional<LatestWorkoutDto> latest() {
        return dayRepository.findTopByOrderByRegDtDesc()
                .map(d -> new LatestWorkoutDto(d.getRegDt(), d.getFinishedAt()));
    }

    @Transactional(readOnly = true)
    public WorkoutDayDto day(LocalDate date) {
        return buildDay(date);
    }

    /** 세트 저장. 같은 번호가 있으면 횟수만 고치고(상태 그대로), 없으면 다음 번호로 새로 저장한다. */
    @Transactional
    public WorkoutDayDto saveSet(LocalDate date, int exerciseId, int setNo, int count) {
        checkNotFuture(date);
        ExerciseInfo info = activeExercise(exerciseId);
        if (setNo < 1 || setNo > info.getSetCount()) {
            throw new BadRequestException("set_no: 1~" + info.getSetCount() + " 사이여야 합니다");
        }
        Optional<WorkoutDay> existing = dayRepository.findById(date);
        if (existing.isPresent() && existing.get().isFinished()) {
            ExerciseSet set = setRepository.findById(new ExerciseSetId(date, exerciseId, setNo))
                    .orElseThrow(() -> new ConflictException(FINISHED));
            set.changeCount(count);
            return buildDay(date);
        }
        if (existing.isEmpty()) {
            startDay(date);
        }
        ExerciseRecord record = recordFor(date, info);
        List<ExerciseSet> sets = setRepository.findByRegDtAndExerciseIdOrderBySetNo(date, exerciseId);
        Optional<ExerciseSet> same = sets.stream().filter(s -> s.getSetNo() == setNo).findFirst();
        if (same.isPresent()) {
            same.get().changeCount(count);
            return buildDay(date);
        }
        int next = sets.size() + 1;
        if (setNo != next) {
            throw new BadRequestException(next + "세트를 먼저 저장해 주세요");
        }
        setRepository.save(new ExerciseSet(date, exerciseId, setNo, count, now()));
        // 새 세트를 저장하면 상태를 다시 정한다 (건너뛰었거나 종목 완료로 끝낸 종목도 다시 열림)
        record.changeStatus(setNo >= info.getSetCount() ? ExerciseStatus.DONE : ExerciseStatus.IN_PROGRESS);
        return buildDay(date);
    }

    /** 마지막 세트 삭제 (마치기 전만) */
    @Transactional
    public WorkoutDayDto deleteSet(LocalDate date, int exerciseId, int setNo) {
        activeExercise(exerciseId);
        WorkoutDay day = dayRepository.findById(date).orElseThrow(() -> new NotFoundException("세트가 없습니다"));
        if (day.isFinished()) {
            throw new ConflictException(FINISHED);
        }
        List<ExerciseSet> sets = setRepository.findByRegDtAndExerciseIdOrderBySetNo(date, exerciseId);
        ExerciseSet target = sets.stream().filter(s -> s.getSetNo() == setNo).findFirst()
                .orElseThrow(() -> new NotFoundException("세트가 없습니다"));
        if (setNo != sets.size()) {
            throw new ConflictException("마지막 세트만 지울 수 있습니다");
        }
        setRepository.delete(target);
        record(date, exerciseId).changeStatus(ExerciseStatus.IN_PROGRESS);
        return buildDay(date);
    }

    /** 종목 완료: 세트를 덜 하고 끝낼 때 */
    @Transactional
    public WorkoutDayDto done(LocalDate date, int exerciseId) {
        activeExercise(exerciseId);
        checkNotFinished(date);
        if (setRepository.findByRegDtAndExerciseIdOrderBySetNo(date, exerciseId).isEmpty()) {
            throw new ConflictException("저장한 세트가 없습니다. 하지 않은 종목은 '건너뛰기'를 눌러 주세요");
        }
        record(date, exerciseId).changeStatus(ExerciseStatus.DONE);
        return buildDay(date);
    }

    /** 건너뛰기: 세트가 없을 때만 */
    @Transactional
    public WorkoutDayDto skip(LocalDate date, int exerciseId) {
        checkNotFuture(date);
        ExerciseInfo info = activeExercise(exerciseId);
        Optional<WorkoutDay> existing = dayRepository.findById(date);
        if (existing.isPresent() && existing.get().isFinished()) {
            throw new ConflictException(FINISHED);
        }
        if (existing.isEmpty()) {
            startDay(date);
        }
        if (!setRepository.findByRegDtAndExerciseIdOrderBySetNo(date, exerciseId).isEmpty()) {
            throw new ConflictException("저장한 세트가 있어 건너뛸 수 없습니다. 여기서 끝내려면 '종목 완료'를 눌러 주세요");
        }
        recordFor(date, info).changeStatus(ExerciseStatus.SKIPPED);
        return buildDay(date);
    }

    /**
     * 운동 마치기. 모든 활성 종목이 완료나 건너뛰기여야 한다.
     * closeOpen이면 남은 종목을 먼저 정리한다: 세트가 있으면 완료, 없으면 건너뛰기 (앱의 "넘어가고 마칠까요?")
     */
    @Transactional
    public WorkoutDayDto finish(LocalDate date, boolean closeOpen) {
        WorkoutDay day = dayRepository.findById(date)
                .orElseThrow(() -> new ConflictException("이 날 운동 기록이 없습니다"));
        if (day.isFinished()) {
            throw new ConflictException("이미 마친 운동입니다");
        }
        List<ExerciseInfo> infos = infoRepository.findByActiveTrueOrderBySortOrder();
        if (closeOpen) {
            Map<Integer, ExerciseRecord> records = recordsById(date);
            for (ExerciseInfo info : infos) {
                if (statusOf(records.get(info.getId())).isClosed()) {
                    continue;
                }
                boolean hasSets = !setRepository.findByRegDtAndExerciseIdOrderBySetNo(date, info.getId()).isEmpty();
                recordFor(date, info).changeStatus(hasSets ? ExerciseStatus.DONE : ExerciseStatus.SKIPPED);
            }
        }
        Map<Integer, ExerciseRecord> records = recordsById(date);
        String open = infos.stream()
                .filter(i -> !statusOf(records.get(i.getId())).isClosed())
                .map(ExerciseInfo::getName)
                .collect(Collectors.joining(", "));
        if (!open.isEmpty()) {
            throw new ConflictException("끝나지 않은 종목이 있습니다: " + open
                    + ". 완료하거나 건너뛴 뒤 '운동 마치기'를 눌러 주세요");
        }
        day.finish(now());
        return buildDay(date);
    }

    /**
     * 승급/감량 버튼 실행. 지금 나오는 버튼만 실행할 수 있고, 같은 날 같은 대상의 같은 버튼은 한 번만 된다.
     * 상태 변경과 progress_log 기록을 한 트랜잭션으로 한다. 바뀐 상태는 다음 운동부터 적용된다.
     */
    @Transactional
    public WorkoutDayDto runAction(LocalDate date, ProgressAction action, String weightType, Integer exerciseId) {
        if (action.isGroupAction() && weightType == null) {
            throw new BadRequestException("weight_type: 값이 필요합니다");
        }
        if (!action.isGroupAction() && exerciseId == null) {
            throw new BadRequestException("exercise_id: 값이 필요합니다");
        }
        if (!actionsOpen(date, dayRepository.existsById(date))) {
            throw new ConflictException("승급/감량 버튼은 가장 최근 운동 날에만 누를 수 있습니다");
        }
        List<ExerciseInfo> infos = infoRepository.findByActiveTrueOrderBySortOrder();
        ProgressJudge.Suggestion suggestion = ProgressJudge.judge(judgeItems(infos, exercises(date, infos)), ladders())
                .stream()
                .filter(s -> s.sameTarget(action, weightType, exerciseId))
                .findFirst()
                .orElseThrow(() -> new ConflictException("지금 실행할 수 있는 버튼이 아닙니다"));
        boolean pressed = logRepository.findByRegDtOrderById(date).stream()
                .anyMatch(l -> suggestion.sameTarget(l.getAction(), l.getWeightType(), l.getExerciseId()));
        if (pressed) {
            throw new ConflictException("이미 실행한 버튼입니다");
        }
        if (!suggestion.available()) {
            throw new ConflictException(suggestion.reason());
        }

        switch (action) {
            case STAGE2_ENTER -> state(exerciseId).enterStage2();
            case EXTRA_COUNT -> state(exerciseId).addExtraCount();
            case WEIGHT_UP, WEIGHT_DOWN -> {
                weightRepository.findById(weightType)
                        .orElseThrow(() -> new IllegalStateException("weight_state가 없습니다: " + weightType))
                        .changeWeight(suggestion.newWeight());
                // 무게가 바뀌면 그룹 전 종목이 1단계, 추가 횟수 0부터 다시
                infoRepository.findByWeightType(weightType).forEach(i -> state(i.getId()).reset());
            }
        }
        logRepository.save(new ProgressLog(date, action, action.isGroupAction() ? weightType : null,
                action.isGroupAction() ? null : exerciseId, suggestion.detail(), now()));
        return buildDay(date);
    }

    private ExerciseState state(int exerciseId) {
        return stateRepository.findById(exerciseId)
                .orElseThrow(() -> new IllegalStateException("exercise_state가 없습니다: " + exerciseId));
    }

    // ---- 그날 화면 ----

    WorkoutDayDto buildDay(LocalDate date) {
        List<ExerciseInfo> infos = infoRepository.findByActiveTrueOrderBySortOrder();
        Optional<WorkoutDay> day = dayRepository.findById(date);
        List<WorkoutDayDto.Exercise> exercises = exercises(date, infos);

        boolean started = day.isPresent();
        boolean finished = started && day.get().isFinished();
        String blocked = started ? null : startBlockedReason(date);
        LocalDate unfinished = started ? null : unfinishedBefore(date);
        boolean canFinish = started && !finished && exercises.stream().allMatch(e -> e.status().isClosed());
        return new WorkoutDayDto(date, started, day.map(WorkoutDay::getFinishedAt).orElse(null),
                blocked == null, blocked, unfinished, canFinish, exercises,
                actions(date, started, infos, exercises));
    }

    /** 그날 활성 종목. 기록이 있으면 복사된 기준값, 없으면 현재 상태로 채운 미리보기 */
    List<WorkoutDayDto.Exercise> exercises(LocalDate date, List<ExerciseInfo> infos) {
        Map<Integer, ExerciseRecord> records = recordsById(date);
        Map<Integer, List<WorkoutDayDto.SetCount>> sets = setRepository.findByRegDtOrderByExerciseIdAscSetNoAsc(date)
                .stream()
                .collect(Collectors.groupingBy(ExerciseSet::getExerciseId,
                        Collectors.mapping(s -> new WorkoutDayDto.SetCount(s.getSetNo(), s.getCount()),
                                Collectors.toList())));
        Map<Integer, ExerciseState> states = stateRepository.findAll().stream()
                .collect(Collectors.toMap(ExerciseState::getExerciseId, Function.identity()));
        Map<String, BigDecimal> weights = weightRepository.findAll().stream()
                .collect(Collectors.toMap(WeightState::getWeightType, WeightState::getWeight));

        List<WorkoutDayDto.Exercise> exercises = new ArrayList<>();
        for (ExerciseInfo info : infos) {
            ExerciseRecord r = records.get(info.getId());
            List<WorkoutDayDto.SetCount> s = sets.getOrDefault(info.getId(), List.of());
            if (r != null) {
                exercises.add(new WorkoutDayDto.Exercise(info.getId(), info.getName(), info.getWeightType(),
                        info.isUnilateral(), r.getStatus(), r.getWeight(), r.getStage(), r.getMinCount(),
                        r.getTargetCount(), info.getSetCount(), s));
            } else {
                ExerciseState st = states.get(info.getId());
                exercises.add(new WorkoutDayDto.Exercise(info.getId(), info.getName(), info.getWeightType(),
                        info.isUnilateral(), ExerciseStatus.NOT_STARTED, weights.get(info.getWeightType()),
                        st.getStage(), info.getMinCount(), info.getMaxCount() + st.getExtraCount(),
                        info.getSetCount(), s));
            }
        }
        return exercises;
    }

    /** 결과 화면 버튼: 실행할 수 있는 버튼(가장 최근에 마친 날만) + 이미 누른 버튼 */
    private List<WorkoutDayDto.Action> actions(LocalDate date, boolean started, List<ExerciseInfo> infos,
            List<WorkoutDayDto.Exercise> exercises) {
        List<ProgressLog> logs = logRepository.findByRegDtOrderById(date);
        List<ProgressJudge.Suggestion> suggestions = actionsOpen(date, started)
                ? ProgressJudge.judge(judgeItems(infos, exercises), ladders())
                : List.of();

        List<WorkoutDayDto.Action> result = new ArrayList<>();
        for (ProgressJudge.Suggestion s : suggestions) {
            boolean done = logs.stream().anyMatch(l -> s.sameTarget(l.getAction(), l.getWeightType(), l.getExerciseId()));
            result.add(new WorkoutDayDto.Action(s.action(), s.weightType(), s.exerciseId(), s.detail(),
                    s.available() && !done, done ? null : s.reason(), done));
        }
        Map<Integer, String> typeOf = infoRepository.findAll().stream()
                .collect(Collectors.toMap(ExerciseInfo::getId, ExerciseInfo::getWeightType));
        for (ProgressLog l : logs) {
            boolean shown = suggestions.stream()
                    .anyMatch(s -> s.sameTarget(l.getAction(), l.getWeightType(), l.getExerciseId()));
            if (!shown) {
                String type = l.getWeightType() != null ? l.getWeightType() : typeOf.get(l.getExerciseId());
                result.add(new WorkoutDayDto.Action(l.getAction(), type, l.getExerciseId(), l.getDetail(),
                        false, null, true));
            }
        }
        return result;
    }

    /** 버튼은 시작한 날(진행 중이든 마쳤든)이고 그 뒤에 운동 날이 없을 때만 나온다 (진행 규칙 7절) */
    boolean actionsOpen(LocalDate date, boolean started) {
        return started && !dayRepository.existsByRegDtAfter(date);
    }

    List<ProgressJudge.Item> judgeItems(List<ExerciseInfo> infos, List<WorkoutDayDto.Exercise> exercises) {
        Map<Integer, ExerciseInfo> byId = infos.stream()
                .collect(Collectors.toMap(ExerciseInfo::getId, Function.identity()));
        return exercises.stream().map(e -> {
            ExerciseInfo info = byId.get(e.exerciseId());
            boolean recorded = e.status() != ExerciseStatus.NOT_STARTED;
            return new ProgressJudge.Item(e.exerciseId(), e.weightType(), e.status(), recorded ? e.weight() : null,
                    e.stage(), e.minCount(), e.targetCount(), info.getMaxCount(), info.getSetCount(),
                    e.sets().stream().map(WorkoutDayDto.SetCount::count).toList());
        }).toList();
    }

    Map<String, List<BigDecimal>> ladders() {
        Map<String, List<BigDecimal>> ladders = new HashMap<>();
        for (WeightState w : weightRepository.findAll()) {
            ladders.put(w.getWeightType(), weightRepository.findLadder(w.getWeightType()));
        }
        return ladders;
    }

    // ---- 도움 메서드 ----

    /** 새 운동 날을 시작할 수 없는 이유. 시작할 수 있으면 null (R5 문서 1절) */
    String startBlockedReason(LocalDate date) {
        if (date.isAfter(today())) {
            return "미래 날짜에는 기록할 수 없습니다";
        }
        Optional<WorkoutDay> latest = dayRepository.findTopByOrderByRegDtDesc();
        if (latest.isPresent()) {
            WorkoutDay last = latest.get();
            if (last.getRegDt().isAfter(date)) {
                return label(last.getRegDt()) + "에 운동 기록이 있어 그보다 이전 날짜에는 새로 기록할 수 없습니다";
            }
            if (!last.isFinished()) {
                String day = label(last.getRegDt());
                return day + " 운동을 아직 마치지 않았습니다. " + day
                        + " 화면에서 남은 종목을 완료하거나 건너뛴 뒤 '운동 마치기'를 눌러 주세요";
            }
        }
        return null;
    }

    /** 이 날짜 시작을 막고 있는 "안 마친 이전 운동 날". 없으면 null */
    LocalDate unfinishedBefore(LocalDate date) {
        if (date.isAfter(today())) {
            return null;
        }
        return dayRepository.findTopByOrderByRegDtDesc()
                .filter(last -> !last.isFinished() && last.getRegDt().isBefore(date))
                .map(WorkoutDay::getRegDt)
                .orElse(null);
    }

    private void startDay(LocalDate date) {
        String blocked = startBlockedReason(date);
        if (blocked != null) {
            throw new ConflictException(blocked);
        }
        dayRepository.save(new WorkoutDay(date));
    }

    /** 그날 종목 기록. 없으면 현재 상태를 복사해서 만든다 */
    private ExerciseRecord recordFor(LocalDate date, ExerciseInfo info) {
        return recordRepository.findById(new ExerciseRecordId(date, info.getId())).orElseGet(() -> {
            ExerciseState state = stateRepository.findById(info.getId())
                    .orElseThrow(() -> new IllegalStateException("exercise_state가 없습니다: " + info.getId()));
            WeightState weight = weightRepository.findById(info.getWeightType())
                    .orElseThrow(() -> new IllegalStateException("weight_state가 없습니다: " + info.getWeightType()));
            return recordRepository.save(ExerciseRecord.start(date, info, state, weight.getWeight()));
        });
    }

    private ExerciseRecord record(LocalDate date, int exerciseId) {
        return recordRepository.findById(new ExerciseRecordId(date, exerciseId))
                .orElseThrow(() -> new ConflictException("저장한 세트가 없습니다. 하지 않은 종목은 '건너뛰기'를 눌러 주세요"));
    }

    private Map<Integer, ExerciseRecord> recordsById(LocalDate date) {
        return recordRepository.findByRegDt(date).stream()
                .collect(Collectors.toMap(ExerciseRecord::getExerciseId, Function.identity()));
    }

    private static ExerciseStatus statusOf(ExerciseRecord record) {
        return record == null ? ExerciseStatus.NOT_STARTED : record.getStatus();
    }

    ExerciseInfo activeExercise(int exerciseId) {
        return infoRepository.findById(exerciseId).filter(ExerciseInfo::isActive)
                .orElseThrow(() -> new NotFoundException("없는 종목입니다: " + exerciseId));
    }

    private void checkNotFinished(LocalDate date) {
        if (dayRepository.findById(date).map(WorkoutDay::isFinished).orElse(false)) {
            throw new ConflictException(FINISHED);
        }
    }

    private void checkNotFuture(LocalDate date) {
        if (date.isAfter(today())) {
            throw new BadRequestException("미래 날짜에는 기록할 수 없습니다");
        }
    }

    LocalDateTime now() {
        return LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    /** 12월 22일 */
    static String label(LocalDate date) {
        return date.getMonthValue() + "월 " + date.getDayOfMonth() + "일";
    }
}
