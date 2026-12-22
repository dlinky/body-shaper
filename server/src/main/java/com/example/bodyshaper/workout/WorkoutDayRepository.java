package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkoutDayRepository extends JpaRepository<WorkoutDay, LocalDate> {

    /** 가장 최근 운동 날 */
    Optional<WorkoutDay> findTopByOrderByRegDtDesc();

    boolean existsByRegDtAfter(LocalDate regDt);
}
