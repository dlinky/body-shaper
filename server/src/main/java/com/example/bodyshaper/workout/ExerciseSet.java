package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** exercise_set: 세트 한 개. 하지 않은 세트는 행이 없다. */
@Entity
@Table(name = "exercise_set")
@IdClass(ExerciseSetId.class)
public class ExerciseSet {

    @Id
    private LocalDate regDt;

    @Id
    private Integer exerciseId;

    @Id
    private Integer setNo;

    /** 인정 횟수 */
    private int count;

    private LocalDateTime createdAt;

    protected ExerciseSet() {
    }

    public ExerciseSet(LocalDate regDt, Integer exerciseId, Integer setNo, int count, LocalDateTime createdAt) {
        this.regDt = regDt;
        this.exerciseId = exerciseId;
        this.setNo = setNo;
        this.count = count;
        this.createdAt = createdAt;
    }

    public Integer getExerciseId() { return exerciseId; }
    public Integer getSetNo() { return setNo; }
    public int getCount() { return count; }

    public void changeCount(int count) {
        this.count = count;
    }
}
