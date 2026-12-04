package com.example.bodyshaper;

import java.time.LocalTime;

/**
 * BodyData
 */
public record BodyData(
    LocalTime wakeup,
    Float weight,
    Float fat,
    Float muscle,
    Float belly,
    Float chest,
    Float shoulder,
    Float vfl,
    Float protein,
    boolean aerobic,
    boolean exercise,
    boolean snack,
    String sleep
) {}
