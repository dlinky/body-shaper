package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** 그날 운동 화면. GET /api/workouts/{date}와 모든 변경 요청의 응답 */
public record WorkoutDayDto(
        LocalDate regDt,
        boolean started,
        LocalDateTime finishedAt,
        /** 시작 안 한 날에 새로 기록할 수 있는지 (이미 시작한 날은 true) */
        boolean canStart,
        String startBlockedReason,
        /** 새 날 시작을 막고 있는 안 마친 이전 날 (앱이 "마치고 넘어갈까요?"를 물을 때 씀). 없으면 null */
        LocalDate unfinishedDate,
        boolean canFinish,
        List<Exercise> exercises,
        List<Action> actions) {

    /** 종목 하나. 시작 안 한 종목(NOT_STARTED)의 무게/단계/목표는 현재 상태로 채운 미리보기다 */
    public record Exercise(
            int exerciseId,
            String name,
            String weightType,
            boolean unilateral,
            ExerciseStatus status,
            BigDecimal weight,
            int stage,
            int minCount,
            int targetCount,
            int setCount,
            List<SetCount> sets) {
    }

    public record SetCount(int setNo, int count) {
    }

    /** 결과 화면 버튼. done이면 이미 누른 버튼 */
    public record Action(
            ProgressAction action,
            String weightType,
            Integer exerciseId,
            String detail,
            boolean available,
            String reason,
            boolean done) {
    }
}
