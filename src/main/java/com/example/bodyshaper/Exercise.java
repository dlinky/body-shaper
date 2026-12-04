package com.example.bodyshaper;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Exercise
 */
public record Exercise(
    int exerciseId,
    Integer weight,
    @JsonProperty("count_1")
    Integer count1,
    @JsonProperty("count_2")
    Integer count2,
    @JsonProperty("count_3")
    Integer count3
) {

}
