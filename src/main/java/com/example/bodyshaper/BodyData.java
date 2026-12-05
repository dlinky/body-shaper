package com.example.bodyshaper;

import java.time.LocalTime;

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
    LocalTime sleep
) {}
