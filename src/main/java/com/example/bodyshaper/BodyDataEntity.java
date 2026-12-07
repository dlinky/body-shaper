package com.example.bodyshaper;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="body_record")
public class BodyDataEntity {
    @Id private LocalDate regDt;
    private LocalTime wakeup;
    private Float weight;
    private Float fat;
    private Float muscle;
    private Float belly;
    private Float chest;
    private Float shoulder;
    private Float vfl;
    private Float protein;
    @Column(nullable=false)
    private boolean aerobic;
    @Column(nullable=false)
    private boolean exercise;
    @Column(nullable=false)
    private boolean snack;
    private LocalTime sleep;

    protected BodyDataEntity() {}

    public BodyDataEntity(LocalDate regDt, BodyData bodyData) {
        this.regDt = regDt;
        this.wakeup = bodyData.wakeup();
        this.weight = bodyData.weight();
        this.fat = bodyData.fat();
        this.muscle = bodyData.muscle();
        this.belly = bodyData.belly();
        this.chest = bodyData.chest();
        this.shoulder = bodyData.shoulder();
        this.vfl = bodyData.vfl();
        this.protein = bodyData.protein();
        this.aerobic = bodyData.aerobic();
        this.exercise = bodyData.exercise();
        this.snack = bodyData.snack();
        this.sleep = bodyData.sleep();
    }

    public BodyData toBodyData() {
        return new BodyData(
            this.wakeup, this.weight, this.fat,
            this.muscle, this.belly, this.chest,
            this.shoulder, this.vfl, this.protein,
            this.aerobic, this.exercise, this.snack, this.sleep
        );
    }
}
