package com.example.bodyshaper.workout;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** exercise_state: 종목별 현재 단계와 추가 횟수 */
@Entity
@Table(name = "exercise_state")
public class ExerciseState {

    @Id
    private Integer exerciseId;

    @Column(columnDefinition = "tinyint")
    private int stage;

    private int extraCount;

    protected ExerciseState() {
    }

    public ExerciseState(Integer exerciseId, int stage, int extraCount) {
        this.exerciseId = exerciseId;
        this.stage = stage;
        this.extraCount = extraCount;
    }

    public Integer getExerciseId() { return exerciseId; }
    public int getStage() { return stage; }
    public int getExtraCount() { return extraCount; }

    public void enterStage2() {
        this.stage = 2;
    }

    public void addExtraCount() {
        this.extraCount++;
    }

    /** 무게가 바뀌면 처음부터 다시 */
    public void reset() {
        this.stage = 1;
        this.extraCount = 0;
    }
}
