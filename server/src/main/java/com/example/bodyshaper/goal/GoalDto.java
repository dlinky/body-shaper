package com.example.bodyshaper.goal;

import java.math.BigDecimal;

public record GoalDto(
        String type,
        BigDecimal weight,
        BigDecimal fat,
        BigDecimal muscle,
        BigDecimal belly,
        BigDecimal chest,
        BigDecimal shoulder,
        BigDecimal vfl) {
}
