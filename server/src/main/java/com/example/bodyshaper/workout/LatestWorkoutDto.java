package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** 가장 최근 운동 날. finishedAt이 null이면 진행 중 */
public record LatestWorkoutDto(LocalDate regDt, LocalDateTime finishedAt) {
}
