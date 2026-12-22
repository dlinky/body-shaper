package com.example.bodyshaper.workout;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;

/** exercise_set 복합키 (reg_dt, exercise_id, set_no) */
public class ExerciseSetId implements Serializable {

    private LocalDate regDt;
    private Integer exerciseId;
    private Integer setNo;

    protected ExerciseSetId() {
    }

    public ExerciseSetId(LocalDate regDt, Integer exerciseId, Integer setNo) {
        this.regDt = regDt;
        this.exerciseId = exerciseId;
        this.setNo = setNo;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof ExerciseSetId other && Objects.equals(regDt, other.regDt)
                && Objects.equals(exerciseId, other.exerciseId) && Objects.equals(setNo, other.setNo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(regDt, exerciseId, setNo);
    }
}
