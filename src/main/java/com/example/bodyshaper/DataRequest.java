package com.example.bodyshaper;

import java.time.LocalDate;
import java.util.List;

public record DataRequest (
    LocalDate regDt,
    BodyData bodyData,
    List<Exercise> exerciseData
) {}