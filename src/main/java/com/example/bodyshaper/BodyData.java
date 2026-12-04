package com.example.bodyshaper;

/**
 * BodyData
 */
public record BodyData(
    String wakeup,
    float weight,
    float fat,
    float muscle,
    float belly,
    float chest,
    float shoulder,
    float vfl,
    float protein,
    boolean aerobic,
    boolean exercise,
    boolean snack,
    String sleep
) {

}
