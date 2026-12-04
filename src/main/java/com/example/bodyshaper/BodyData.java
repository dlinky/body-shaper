package com.example.bodyshaper;

/**
 * BodyData
 */
public record BodyData(
    String wakeup,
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
