package com.example.bodyshaper;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExerciseRepository extends JpaRepository<ExerciseEntity, ExerciseEntityPK> {
    List<ExerciseEntity> findByIdRegDt(LocalDate regDt);
}
