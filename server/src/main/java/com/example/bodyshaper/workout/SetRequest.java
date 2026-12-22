package com.example.bodyshaper.workout;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** 세트 저장 본문. count는 인정 횟수 */
public record SetRequest(@NotNull @Min(0) @Max(100) Integer count) {
}
