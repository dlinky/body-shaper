package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExerciseSetRepository extends JpaRepository<ExerciseSet, ExerciseSetId> {

    List<ExerciseSet> findByRegDtOrderByExerciseIdAscSetNoAsc(LocalDate regDt);

    List<ExerciseSet> findByRegDtAndExerciseIdOrderBySetNo(LocalDate regDt, Integer exerciseId);
}
