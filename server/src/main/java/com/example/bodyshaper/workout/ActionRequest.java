package com.example.bodyshaper.workout;

import jakarta.validation.constraints.NotNull;

/**
 * 결과 화면 버튼 실행 본문.
 * 그룹 버튼(WEIGHT_UP, WEIGHT_DOWN)은 weight_type, 종목 버튼(STAGE2_ENTER, EXTRA_COUNT)은 exercise_id가 필요하다.
 */
public record ActionRequest(@NotNull ProgressAction action, String weightType, Integer exerciseId) {
}
