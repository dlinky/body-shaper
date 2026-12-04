package com.example.bodyshaper;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Exercise
 */
public record Exercise(
    int exerciseId,
    int weight,
    @JsonProperty("count_1")
    int count1,
    @JsonProperty("count_2")
    int count2,
    @JsonProperty("count_3")
    Integer count3
) {

}
