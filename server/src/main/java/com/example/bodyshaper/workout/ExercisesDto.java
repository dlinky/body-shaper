package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.util.List;

/** GET /api/exercises 응답 */
public record ExercisesDto(List<Group> groups, List<Exercise> exercises) {

    /** 무게 그룹: 현재 무게와 단계표 */
    public record Group(String weightType, BigDecimal weight, List<BigDecimal> ladder) {
    }

    /** 활성 종목: 운동 정보 + 현재 단계와 목표 횟수 */
    public record Exercise(
            int id,
            String name,
            String target,
            String setup,
            List<String> howto,
            String weightType,
            boolean unilateral,
            int minCount,
            int maxCount,
            int setCount,
            int sortOrder,
            int stage,
            int extraCount,
            int targetCount) {
    }
}
