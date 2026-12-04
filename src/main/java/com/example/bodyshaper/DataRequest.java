package com.example.bodyshaper;

import java.util.List;

public record DataRequest (
    String regDt,
    BodyData bodyData,
    List<Exercise> exerciseData
) {}