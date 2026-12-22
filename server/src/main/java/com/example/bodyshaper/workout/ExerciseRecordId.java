package com.example.bodyshaper.workout;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;

/** exercise_record 복합키 (reg_dt, exercise_id) */
public class ExerciseRecordId implements Serializable {

    private LocalDate regDt;
    private Integer exerciseId;

    protected ExerciseRecordId() {
    }

    public ExerciseRecordId(LocalDate regDt, Integer exerciseId) {
        this.regDt = regDt;
        this.exerciseId = exerciseId;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof ExerciseRecordId other
                && Objects.equals(regDt, other.regDt) && Objects.equals(exerciseId, other.exerciseId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(regDt, exerciseId);
    }
}
