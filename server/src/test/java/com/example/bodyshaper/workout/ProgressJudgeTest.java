package com.example.bodyshaper.workout;

import static com.example.bodyshaper.workout.ExerciseStatus.DONE;
import static com.example.bodyshaper.workout.ExerciseStatus.IN_PROGRESS;
import static com.example.bodyshaper.workout.ExerciseStatus.NOT_STARTED;
import static com.example.bodyshaper.workout.ExerciseStatus.SKIPPED;
import static com.example.bodyshaper.workout.ProgressAction.EXTRA_COUNT;
import static com.example.bodyshaper.workout.ProgressAction.STAGE2_ENTER;
import static com.example.bodyshaper.workout.ProgressAction.WEIGHT_DOWN;
import static com.example.bodyshaper.workout.ProgressAction.WEIGHT_UP;
import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import com.example.bodyshaper.workout.ProgressJudge.Item;
import com.example.bodyshaper.workout.ProgressJudge.Suggestion;

/**
 * docs/재개발/진행-규칙.md 5~8절의 경우를 하나씩 옮긴 테스트.
 * 종목(시드와 같음): A 인클라인 프레스(W, min 8, max 12, 3세트), B 원암 덤벨 로우(W, min 10, max 12, 3세트),
 * C 덤벨 슈러그(W, min 15, max 15, 2세트), L 레터럴 레이즈(L, min 12, max 15, 3세트)
 */
class ProgressJudgeTest {

    static final List<BigDecimal> LADDER = Arrays.stream(new String[] {"2", "2.5", "4", "5", "6", "7", "8.5", "9.5", "11", "13.5"})
            .map(BigDecimal::new).toList();
    static final Map<String, List<BigDecimal>> LADDERS = Map.of("W", LADDER, "L", LADDER);
    static final BigDecimal W = new BigDecimal("8.50");
    static final BigDecimal L = new BigDecimal("2.50");

    // 종목 기록 만들기: stage, extra(추가 횟수), 세트 횟수
    static Item a(int stage, int extra, Integer... counts) {
        return item(1, "W", DONE, W, stage, 8, 12 + extra, 12, 3, counts);
    }

    static Item b(int stage, int extra, Integer... counts) {
        return item(2, "W", DONE, W, stage, 10, 12 + extra, 12, 3, counts);
    }

    static Item c(int stage, int extra, Integer... counts) {
        return item(3, "W", DONE, W, stage, 15, 15 + extra, 15, 2, counts);
    }

    static Item l(int stage, int extra, Integer... counts) {
        return item(4, "L", DONE, L, stage, 12, 15 + extra, 15, 3, counts);
    }

    static Item item(int id, String type, ExerciseStatus status, BigDecimal weight, int stage, int min, int target,
            int max, int setCount, Integer... counts) {
        return new Item(id, type, status, weight, stage, min, target, max, setCount, List.of(counts));
    }

    static Item skipped(Item i) {
        return new Item(i.exerciseId(), i.weightType(), SKIPPED, i.weight(), i.stage(), i.minCount(), i.targetCount(),
                i.maxCount(), i.setCount(), List.of());
    }

    static List<Suggestion> judge(Item... items) {
        return ProgressJudge.judge(List.of(items), LADDERS);
    }

    /** 비교하기 쉽게 "버튼:대상" 문자열로 (대상은 그룹 또는 종목 id) */
    static List<String> buttons(List<Suggestion> list) {
        return list.stream()
                .map(s -> s.action() + ":" + (s.action().isGroupAction() ? s.weightType() : s.exerciseId()))
                .toList();
    }

    @Nested
    class 무게_감량 {

        @Test
        void min_미달이_하나라도_있으면_그_그룹은_감량_버튼만() {
            // A, B는 1단계 max 달성이지만 C 한 세트가 min(15) 미달
            var result = judge(a(1, 0, 12, 12, 12), b(1, 0, 12, 12, 12), c(1, 0, 15, 14), l(1, 0, 15, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_DOWN:W", "STAGE2_ENTER:4");
            assertThat(result.get(0).detail()).isEqualTo("8.5→7");
            assertThat(result.get(0).newWeight()).isEqualByComparingTo("7");
        }

        @Test
        void 무게_증량_조건이_같이_있어도_감량만() {
            // A, B는 증량 경험 + C 2단계 max → 증량 조건이지만 B 한 세트 min 미달
            var result = judge(a(2, 1, 13, 13, 13), b(2, 1, 13, 9, 13), c(2, 0, 15, 15), l(1, 0, 13, 13, 13));

            assertThat(buttons(result)).containsExactly("WEIGHT_DOWN:W");
        }

        @Test
        void 단계표_맨_아래면_비활성() {
            Item low = item(4, "L", DONE, new BigDecimal("2.00"), 1, 12, 15, 15, 3, 10, 10, 10);

            var s = judge(low).get(0);

            assertThat(s.action()).isEqualTo(WEIGHT_DOWN);
            assertThat(s.available()).isFalse();
            assertThat(s.reason()).isEqualTo("최소 무게");
            assertThat(s.newWeight()).isNull();
        }
    }

    @Nested
    class 무게_증량 {

        @Test
        void 그룹_전원이_오늘_2단계_max면_증량_경험이_없어도_증량() {
            var result = judge(a(2, 0, 12, 12, 12), b(2, 0, 12, 12, 12), c(2, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_UP:W");
            assertThat(result.get(0).detail()).isEqualTo("8.5→9.5");
            assertThat(result.get(0).available()).isTrue();
        }

        @Test
        void 증량_경험과_오늘_2단계_max를_섞어도_증량() {
            // A, B는 증량 경험이 있고 오늘은 미달(min은 넘음), C는 오늘 2단계 max
            var result = judge(a(2, 1, 12, 12, 12), b(2, 1, 13, 11, 13), c(2, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_UP:W");
        }

        @Test
        void 증량_경험만_있고_오늘_2단계_max가_없으면_증량_아님() {
            var result = judge(a(2, 1, 12, 12, 12), b(2, 1, 12, 12, 12), c(2, 1, 15, 15));

            assertThat(result).isEmpty();
        }

        @Test
        void 일단계_종목이_섞이면_증량_아님() {
            // C가 1단계 max (증량 경험도 없고 2단계도 아님)
            var result = judge(a(2, 1, 13, 13, 13), b(2, 1, 13, 13, 13), c(1, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("EXTRA_COUNT:1", "EXTRA_COUNT:2", "STAGE2_ENTER:3");
        }

        @Test
        void L그룹은_종목이_하나라서_2단계_max면_바로_증량() {
            var result = judge(l(2, 0, 15, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_UP:L");
            assertThat(result.get(0).detail()).isEqualTo("2.5→4");
        }

        @Test
        void 단계표_맨_위면_비활성() {
            Item top = item(4, "L", DONE, new BigDecimal("13.50"), 2, 12, 15, 15, 3, 15, 15, 15);

            var s = judge(top).get(0);

            assertThat(s.action()).isEqualTo(WEIGHT_UP);
            assertThat(s.available()).isFalse();
            assertThat(s.reason()).isEqualTo("최대 무게");
            assertThat(s.detail()).isEqualTo("13.5kg");
        }

        @Test
        void 그룹마다_다른_버튼이_나올_수_있다() {
            var result = judge(a(1, 0, 7, 12, 12), b(1, 0, 12, 12, 12), c(1, 0, 15, 15), l(2, 0, 15, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_DOWN:W", "WEIGHT_UP:L");
        }
    }

    @Nested
    class 종목별_버튼 {

        @Test
        void 일단계_max면_2단계_진입() {
            assertThat(buttons(judge(a(1, 0, 12, 13, 12)))).containsExactly("STAGE2_ENTER:1");
        }

        @Test
        void 이단계_max면_횟수_증량_이미_증량했어도_또_나온다() {
            // 2단계, 목표 13 (추가 1) 달성. C는 1단계에 1세트만 하고 완료(max 아님)라 무게 증량은 아님
            var result = judge(a(2, 1, 13, 13, 13), c(1, 0, 15));

            assertThat(buttons(result)).containsExactly("EXTRA_COUNT:1");
            assertThat(result.get(0).detail()).isEqualTo("목표 13→14");
        }

        @Test
        void 이단계_미달이면_버튼_없음() {
            assertThat(judge(a(2, 0, 12, 11, 12), c(1, 0, 15, 15))).extracting(Suggestion::exerciseId)
                    .containsExactly(3);
        }

        @Test
        void 세트를_덜_하고_완료하면_승급도_감량도_아님() {
            // 3세트 중 2세트만 하고 종목 완료. 한 세트는 min 미달이 아니다
            assertThat(judge(a(1, 0, 12, 12))).isEmpty();
        }

        @Test
        void 진행_중인_종목은_판정하지_않는다() {
            Item inProgress = item(1, "W", IN_PROGRESS, W, 1, 8, 12, 12, 3, 5);

            assertThat(judge(inProgress)).isEmpty();
        }
    }

    @Nested
    class 건너뛴_종목 {

        @Test
        void 판정에서_빠진다_min_미달_세트도_없다() {
            var result = judge(a(1, 0, 12, 12, 12), skipped(b(1, 0)), c(1, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("STAGE2_ENTER:1", "STAGE2_ENTER:3");
        }

        @Test
        void 증량_경험이_없으면_무게_증량을_막는다() {
            // B를 건너뜀. A, C는 오늘 2단계 max지만 B가 조건을 채우지 못함
            var result = judge(a(2, 0, 12, 12, 12), skipped(b(2, 0)), c(2, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("EXTRA_COUNT:1", "EXTRA_COUNT:3");
        }

        @Test
        void 증량_경험이_있으면_무게_증량에_포함된다() {
            var result = judge(a(2, 0, 12, 12, 12), skipped(b(2, 1)), c(2, 0, 15, 15));

            assertThat(buttons(result)).containsExactly("WEIGHT_UP:W");
        }
    }

    /** 진행-규칙.md 8절 예시를 날짜 순서대로 */
    @Test
    void 예시_1일부터_4일까지() {
        // 1일: 전부 1단계. A, B max 달성, C 미달(min은 넘음)
        // C는 min = max = 15라서 세트를 다 하면 미달이면서 min 이상일 수 없다. 1세트만 하고 완료한 날로 본다.
        assertThat(buttons(judge(a(1, 0, 12, 12, 12), b(1, 0, 12, 12, 12), c(1, 0, 15))))
                .containsExactly("STAGE2_ENTER:1", "STAGE2_ENTER:2");

        // 2일: A, B 2단계 max. C 1단계 max → C가 증량 조건이 안 돼서 종목별 버튼
        assertThat(buttons(judge(a(2, 0, 12, 12, 12), b(2, 0, 12, 12, 12), c(1, 0, 15, 15))))
                .containsExactly("EXTRA_COUNT:1", "EXTRA_COUNT:2", "STAGE2_ENTER:3");

        // 3일: A, B 목표 13 달성(증량 경험 있음), C 2단계 max → 무게 증량만
        var day3 = judge(a(2, 1, 13, 13, 13), b(2, 1, 13, 13, 13), c(2, 0, 15, 15));
        assertThat(buttons(day3)).containsExactly("WEIGHT_UP:W");
        assertThat(day3.get(0).detail()).isEqualTo("8.5→9.5");

        // 4일: 9.5kg, 전부 1단계. B 한 세트 min 미달 → 무게 감량만
        BigDecimal w95 = new BigDecimal("9.50");
        var day4 = judge(
                item(1, "W", DONE, w95, 1, 8, 12, 12, 3, 12, 10, 9),
                item(2, "W", DONE, w95, 1, 10, 12, 12, 3, 11, 9, 10),
                item(3, "W", DONE, w95, 1, 15, 15, 15, 2, 15, 15));
        assertThat(buttons(day4)).containsExactly("WEIGHT_DOWN:W");
        assertThat(day4.get(0).detail()).isEqualTo("9.5→8.5");
    }

    /** 운동 중 판정 (R7): 그룹이 안 끝났으면 무게 버튼 없이 끝난 종목의 단계/횟수 버튼만 */
    @Nested
    class 운동_중 {

        static Item notStarted(int id, String type, int setCount) {
            return item(id, type, NOT_STARTED, null, 1, 0, 0, 0, setCount);
        }

        static Item inProgress(Item i) {
            return new Item(i.exerciseId(), i.weightType(), IN_PROGRESS, i.weight(), i.stage(), i.minCount(),
                    i.targetCount(), i.maxCount(), i.setCount(), i.counts());
        }

        @Test
        void 첫_종목이_max면_그룹이_안_끝나도_2단계_진입() {
            var result = judge(a(1, 0, 12, 12, 12), notStarted(2, "W", 3), notStarted(3, "W", 2), notStarted(4, "L", 3));
            assertThat(buttons(result)).containsExactly("STAGE2_ENTER:1");
        }

        @Test
        void 진행_중인_종목은_판정하지_않는다() {
            var result = judge(a(1, 0, 12, 12, 12), inProgress(b(1, 0, 12, 12)), notStarted(3, "W", 2),
                    notStarted(4, "L", 3));
            assertThat(buttons(result)).containsExactly("STAGE2_ENTER:1");
        }

        @Test
        void 끝난_종목에_min_미달이_있으면_그룹이_끝날_때까지_버튼_없음() {
            var result = judge(a(1, 0, 12, 12, 12), b(1, 0, 9, 12, 12), notStarted(3, "W", 2), notStarted(4, "L", 3));
            assertThat(result).isEmpty();
        }

        @Test
        void 그룹이_끝나면_min_미달은_감량만() {
            var result = judge(a(1, 0, 12, 12, 12), b(1, 0, 9, 12, 12), c(1, 0, 15, 15), notStarted(4, "L", 3));
            assertThat(buttons(result)).containsExactly("WEIGHT_DOWN:W");
        }

        @Test
        void 그룹이_안_끝나면_2단계_max여도_무게_증량은_없다() {
            var result = judge(a(2, 0, 12, 12, 12), b(2, 0, 12, 12, 12), notStarted(3, "W", 2), notStarted(4, "L", 3));
            assertThat(buttons(result)).containsExactly("EXTRA_COUNT:1", "EXTRA_COUNT:2");
        }

        @Test
        void 그룹이_끝나면_무게_증량만() {
            var result = judge(a(2, 0, 12, 12, 12), b(2, 0, 12, 12, 12), c(2, 0, 15, 15), notStarted(4, "L", 3));
            assertThat(buttons(result)).containsExactly("WEIGHT_UP:W");
        }

        @Test
        void 다른_그룹은_따로_판정한다() {
            var result = judge(notStarted(1, "W", 3), notStarted(2, "W", 3), notStarted(3, "W", 2), l(2, 0, 15, 15, 15));
            assertThat(buttons(result)).containsExactly("WEIGHT_UP:L");
        }
    }
}
