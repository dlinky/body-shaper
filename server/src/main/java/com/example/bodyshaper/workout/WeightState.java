package com.example.bodyshaper.workout;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** weight_state: 그룹별 현재 무게 (항상 weight_ladder에 있는 값) */
@Entity
@Table(name = "weight_state")
public class WeightState {

    @Id
    @Column(columnDefinition = "char(1)")
    private String weightType;

    private BigDecimal weight;

    protected WeightState() {
    }

    public WeightState(String weightType, BigDecimal weight) {
        this.weightType = weightType;
        this.weight = weight;
    }

    public String getWeightType() { return weightType; }
    public BigDecimal getWeight() { return weight; }

    public void changeWeight(BigDecimal weight) {
        this.weight = weight;
    }
}
