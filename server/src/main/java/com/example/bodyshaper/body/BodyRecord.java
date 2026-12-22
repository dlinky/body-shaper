package com.example.bodyshaper.body;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** body_record 한 행 (하루 1건) */
@Entity
@Table(name = "body_record")
public class BodyRecord {

    @Id
    private LocalDate regDt;

    private LocalTime wakeup;
    private BigDecimal weight;
    private BigDecimal fat;
    private BigDecimal muscle;
    private BigDecimal belly;
    private BigDecimal chest;
    private BigDecimal shoulder;
    private BigDecimal vfl;
    private Integer protein;
    private Boolean aerobic;
    private Boolean snack;
    private LocalTime sleep;

    protected BodyRecord() {
    }

    public BodyRecord(LocalDate regDt) {
        this.regDt = regDt;
    }

    /** 하루치를 통째로 덮어쓴다. dto에서 null인 값은 null로 저장된다. */
    public void update(BodyRecordDto dto) {
        this.wakeup = dto.wakeup();
        this.weight = dto.weight();
        this.fat = dto.fat();
        this.muscle = dto.muscle();
        this.belly = dto.belly();
        this.chest = dto.chest();
        this.shoulder = dto.shoulder();
        this.vfl = dto.vfl();
        this.protein = dto.protein();
        this.aerobic = dto.aerobic();
        this.snack = dto.snack();
        this.sleep = dto.sleep();
    }

    public BodyRecordDto toDto() {
        return new BodyRecordDto(regDt, wakeup, weight, fat, muscle, belly, chest, shoulder,
                vfl, protein, aerobic, snack, sleep);
    }
}
