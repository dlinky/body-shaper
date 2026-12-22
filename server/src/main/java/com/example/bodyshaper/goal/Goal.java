package com.example.bodyshaper.goal;

import java.math.BigDecimal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** goal 한 행 (시드 데이터, 읽기 전용) */
@Entity
@Table(name = "goal")
public class Goal {

    @Id
    private String type;

    private BigDecimal weight;
    private BigDecimal fat;
    private BigDecimal muscle;
    private BigDecimal belly;
    private BigDecimal chest;
    private BigDecimal shoulder;
    private BigDecimal vfl;

    protected Goal() {
    }

    public String getType() {
        return type;
    }

    public GoalDto toDto() {
        return new GoalDto(type, weight, fat, muscle, belly, chest, shoulder, vfl);
    }
}
