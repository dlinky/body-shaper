package com.example.bodyshaper.workout;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** progress_log: 결과 화면 버튼을 누른 이력 */
@Entity
@Table(name = "progress_log")
public class ProgressLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 판정 기준이 된 운동 날짜 */
    private LocalDate regDt;

    private String action;

    /** 그룹 버튼(WEIGHT_*)의 그룹 */
    @Column(columnDefinition = "char(1)")
    private String weightType;

    /** 종목 버튼(STAGE2_ENTER, EXTRA_COUNT)의 종목 */
    private Integer exerciseId;

    private String detail;
    private LocalDateTime createdAt;

    protected ProgressLog() {
    }

    public ProgressLog(LocalDate regDt, ProgressAction action, String weightType, Integer exerciseId, String detail,
            LocalDateTime createdAt) {
        this.regDt = regDt;
        this.action = action.name();
        this.weightType = weightType;
        this.exerciseId = exerciseId;
        this.detail = detail;
        this.createdAt = createdAt;
    }

    public ProgressAction getAction() { return ProgressAction.valueOf(action); }
    public String getWeightType() { return weightType; }
    public Integer getExerciseId() { return exerciseId; }
    public String getDetail() { return detail; }
}
