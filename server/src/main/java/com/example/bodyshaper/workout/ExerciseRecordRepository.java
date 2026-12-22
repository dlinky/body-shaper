package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExerciseRecordRepository extends JpaRepository<ExerciseRecord, ExerciseRecordId> {

    List<ExerciseRecord> findByRegDt(LocalDate regDt);
}
