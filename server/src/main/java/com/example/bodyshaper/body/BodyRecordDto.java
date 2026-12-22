package com.example.bodyshaper.body;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * 체형기록 요청/응답. 측정하지 않은 값은 null.
 * regDt는 응답에만 채운다. 요청에서는 무시하고 경로의 날짜를 쓴다.
 * 범위 검증은 입력 실수(예: 864)를 막는 정도다. null은 항상 통과한다.
 */
public record BodyRecordDto(
        LocalDate regDt,
        @JsonFormat(pattern = "HH:mm") LocalTime wakeup,
        @DecimalMin("0") @DecimalMax("300") BigDecimal weight,
        @DecimalMin("0") @DecimalMax("300") BigDecimal fat,
        @DecimalMin("0") @DecimalMax("300") BigDecimal muscle,
        @DecimalMin("0") @DecimalMax("300") BigDecimal belly,
        @DecimalMin("0") @DecimalMax("300") BigDecimal chest,
        @DecimalMin("0") @DecimalMax("300") BigDecimal shoulder,
        @DecimalMin("0") @DecimalMax("100") BigDecimal vfl,
        @Min(0) @Max(1000) Integer protein,
        Boolean aerobic,
        Boolean snack,
        @JsonFormat(pattern = "HH:mm") LocalTime sleep) {
}
