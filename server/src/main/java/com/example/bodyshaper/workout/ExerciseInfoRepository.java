package com.example.bodyshaper.workout;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExerciseInfoRepository extends JpaRepository<ExerciseInfo, Integer> {

    List<ExerciseInfo> findByActiveTrueOrderBySortOrder();

    List<ExerciseInfo> findByWeightType(String weightType);
}
