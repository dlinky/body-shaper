package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/**
 * exercise_record: 그날 종목 기록. 기록을 시작할 때 그날 기준값(무게, 단계, 최소/목표 횟수)을 복사해 둔다.
 * 그래서 나중에 상태가 바뀌어도 그날 판정은 그대로다.
 */
@Entity
@Table(name = "exercise_record")
@IdClass(ExerciseRecordId.class)
public class ExerciseRecord {

    @Id
    private LocalDate regDt;

    @Id
    private Integer exerciseId;

    private BigDecimal weight;

    @Column(columnDefinition = "tinyint")
    private int stage;

    private int minCount;
    private int targetCount;

    /** IN_PROGRESS / DONE / SKIPPED. enum 컬럼 타입 검사를 피하려고 문자열로 둔다 */
    private String status;

    protected ExerciseRecord() {
    }

    /** 현재 상태를 복사해서 그날 기록을 시작한다 */
    public static ExerciseRecord start(LocalDate regDt, ExerciseInfo info, ExerciseState state, BigDecimal weight) {
        ExerciseRecord r = new ExerciseRecord();
        r.regDt = regDt;
        r.exerciseId = info.getId();
        r.weight = weight;
        r.stage = state.getStage();
        r.minCount = info.getMinCount();
        r.targetCount = info.getMaxCount() + state.getExtraCount();
        r.status = ExerciseStatus.IN_PROGRESS.name();
        return r;
    }

    public LocalDate getRegDt() { return regDt; }
    public Integer getExerciseId() { return exerciseId; }
    public BigDecimal getWeight() { return weight; }
    public int getStage() { return stage; }
    public int getMinCount() { return minCount; }
    public int getTargetCount() { return targetCount; }

    public ExerciseStatus getStatus() {
        return ExerciseStatus.valueOf(status);
    }

    public void changeStatus(ExerciseStatus status) {
        if (status == ExerciseStatus.NOT_STARTED) {
            throw new IllegalArgumentException("NOT_STARTED는 저장하지 않는다");
        }
        this.status = status.name();
    }
}
