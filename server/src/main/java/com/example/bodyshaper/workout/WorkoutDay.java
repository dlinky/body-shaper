package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** workout_day: 그날 운동. 첫 종목 기록을 만들 때 같이 만든다. */
@Entity
@Table(name = "workout_day")
public class WorkoutDay {

    @Id
    private LocalDate regDt;

    /** 운동 마치기를 누른 시각. null이면 진행 중 */
    private LocalDateTime finishedAt;

    protected WorkoutDay() {
    }

    public WorkoutDay(LocalDate regDt) {
        this.regDt = regDt;
    }

    public LocalDate getRegDt() { return regDt; }
    public LocalDateTime getFinishedAt() { return finishedAt; }

    public boolean isFinished() {
        return finishedAt != null;
    }

    public void finish(LocalDateTime at) {
        this.finishedAt = at;
    }
}
