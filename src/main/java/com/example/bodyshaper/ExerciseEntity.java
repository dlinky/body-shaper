package com.example.bodyshaper;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name="exercise_record")
public class ExerciseEntity {
    @EmbeddedId
    private ExerciseEntityPK id;
    private Float weight;
    @Column(name="count_1")
    private Integer count1;
    @Column(name="count_2")
    private Integer count2;
    @Column(name="count_3")
    private Integer count3;

    protected ExerciseEntity() {}

    public ExerciseEntity(LocalDate regDt, Exercise exercise) {
        this.id = new ExerciseEntityPK(regDt, exercise.exerciseId());
        this.weight = exercise.weight();
        this.count1 = exercise.count1();
        this.count2 = exercise.count2();
        this.count3 = exercise.count3();
    }

    public Exercise toExercise() {
        return new Exercise(
            this.id.getExerciseId(), this.weight,
            this.count1, this.count2, this.count3
        );
    }
}
