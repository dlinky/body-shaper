package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * 운동 마치기 후 결과 화면 버튼을 정한다. 규칙: docs/재개발/진행-규칙.md 5절.
 * DB와 상관없는 순수 계산이다. 입력은 그날 종목 기록(복사된 기준값과 세트)이다.
 */
public final class ProgressJudge {

    private ProgressJudge() {
    }

    /**
     * 그날 활성 종목 하나. 기록이 없는 종목은 status NOT_STARTED, weight null.
     *
     * @param maxCount 운동 정보의 기본 max_count. targetCount - maxCount ≥ 1이면 횟수 증량 경험이 있다.
     * @param setCount 운동 정보의 세트 수. 세트를 이만큼 모두 저장해야 max 달성이다.
     * @param counts   세트 횟수 (세트 번호 순)
     */
    public record Item(int exerciseId, String weightType, ExerciseStatus status, BigDecimal weight,
            int stage, int minCount, int targetCount, int maxCount, int setCount, List<Integer> counts) {

        /** 판정 대상: 그날 DONE인 종목 */
        boolean judged() {
            return status == ExerciseStatus.DONE;
        }

        boolean underMin() {
            return judged() && counts.stream().anyMatch(c -> c < minCount);
        }

        boolean maxReached() {
            return judged() && counts.size() >= setCount && counts.stream().allMatch(c -> c >= targetCount);
        }

        boolean stage2Max() {
            return stage == 2 && maxReached();
        }

        boolean hasExtra() {
            return targetCount - maxCount >= 1;
        }
    }

    /**
     * 버튼 하나.
     *
     * @param available 실행할 수 있는지. 단계표 끝의 무게 버튼은 false이고 reason에 이유가 있다.
     * @param newWeight 무게 버튼이 바꿀 무게 (그 외 null)
     */
    public record Suggestion(ProgressAction action, String weightType, Integer exerciseId, String detail,
            boolean available, String reason, BigDecimal newWeight) {

        /** 같은 대상에 같은 버튼인지 (progress_log와 맞춰 볼 때) */
        public boolean sameTarget(ProgressAction action, String weightType, Integer exerciseId) {
            if (this.action != action) {
                return false;
            }
            return action.isGroupAction()
                    ? Objects.equals(this.weightType, weightType)
                    : Objects.equals(this.exerciseId, exerciseId);
        }
    }

    /**
     * @param items   그날 활성 종목 전부 (운동 순서대로)
     * @param ladders 그룹별 무게 단계표 (가벼운 순)
     */
    public static List<Suggestion> judge(List<Item> items, Map<String, List<BigDecimal>> ladders) {
        Map<String, List<Item>> groups = new LinkedHashMap<>();
        for (Item item : items) {
            groups.computeIfAbsent(item.weightType(), k -> new ArrayList<>()).add(item);
        }
        List<Suggestion> result = new ArrayList<>();
        groups.forEach((type, group) -> result.addAll(judgeGroup(type, group, ladders.getOrDefault(type, List.of()))));
        return result;
    }

    private static List<Suggestion> judgeGroup(String type, List<Item> group, List<BigDecimal> ladder) {
        BigDecimal weight = group.stream().map(Item::weight).filter(Objects::nonNull).findFirst().orElse(null);
        if (weight == null) {
            return List.of(); // 그룹에 기록이 하나도 없음
        }

        // 그룹이 아직 안 끝났으면 무게 버튼은 정하지 않는다 (아직 안 한 종목에 바뀐 무게가 복사되지 않게).
        // 끝난 종목에 min 미달이 있으면 그룹이 끝날 때 감량이므로 버튼 없음, 아니면 끝난 종목별 단계/횟수 버튼
        boolean groupClosed = group.stream().allMatch(i -> i.status().isClosed());
        if (!groupClosed) {
            return group.stream().anyMatch(Item::underMin) ? List.of() : stageButtons(type, group);
        }

        // 1. min 미달이 하나라도 있으면 무게 감량만
        if (group.stream().anyMatch(Item::underMin)) {
            return List.of(weightButton(ProgressAction.WEIGHT_DOWN, type, weight, lower(ladder, weight), "최소 무게"));
        }

        // 2. 모든 활성 종목이 (횟수 증량 경험 또는 오늘 2단계 max)이고, 하나 이상이 오늘 2단계 max면 무게 증량만
        boolean allReady = group.stream().allMatch(i -> i.hasExtra() || i.stage2Max());
        boolean anyStage2Max = group.stream().anyMatch(Item::stage2Max);
        if (allReady && anyStage2Max) {
            return List.of(weightButton(ProgressAction.WEIGHT_UP, type, weight, higher(ladder, weight), "최대 무게"));
        }

        // 3. 종목마다
        return stageButtons(type, group);
    }

    /** max 달성한 종목마다 2단계 진입(1단계) 또는 횟수 증량(2단계) */
    private static List<Suggestion> stageButtons(String type, List<Item> group) {
        List<Suggestion> result = new ArrayList<>();
        for (Item i : group) {
            if (!i.maxReached()) {
                continue;
            }
            if (i.stage() == 1) {
                result.add(new Suggestion(ProgressAction.STAGE2_ENTER, type, i.exerciseId(), "1→2단계", true, null, null));
            } else {
                result.add(new Suggestion(ProgressAction.EXTRA_COUNT, type, i.exerciseId(),
                        "목표 " + i.targetCount() + "→" + (i.targetCount() + 1), true, null, null));
            }
        }
        return result;
    }

    private static Suggestion weightButton(ProgressAction action, String type, BigDecimal from, BigDecimal to,
            String endReason) {
        if (to == null) {
            return new Suggestion(action, type, null, format(from) + "kg", false, endReason, null);
        }
        return new Suggestion(action, type, null, format(from) + "→" + format(to), true, null, to);
    }

    /** 단계표에서 바로 위 무게. 없으면 null */
    static BigDecimal higher(List<BigDecimal> ladder, BigDecimal weight) {
        return ladder.stream().filter(w -> w.compareTo(weight) > 0).min(BigDecimal::compareTo).orElse(null);
    }

    /** 단계표에서 바로 아래 무게. 없으면 null */
    static BigDecimal lower(List<BigDecimal> ladder, BigDecimal weight) {
        return ladder.stream().filter(w -> w.compareTo(weight) < 0).max(BigDecimal::compareTo).orElse(null);
    }

    /** 8.50 → "8.5", 2.00 → "2" */
    public static String format(BigDecimal weight) {
        return weight.stripTrailingZeros().toPlainString();
    }
}
