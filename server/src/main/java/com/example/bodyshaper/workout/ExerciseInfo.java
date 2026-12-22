package com.example.bodyshaper.workout;

import java.util.Arrays;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** exercise_info 한 행 (시드 데이터, 읽기 전용) */
@Entity
@Table(name = "exercise_info")
public class ExerciseInfo {

    @Id
    private Integer id;

    private String name;
    private String target;

    @Column(columnDefinition = "text")
    private String setup;

    @Column(columnDefinition = "text")
    private String howto;

    @Column(columnDefinition = "char(1)")
    private String weightType;

    private boolean unilateral;
    private int minCount;
    private int maxCount;
    private int setCount;
    private int sortOrder;
    private boolean active;

    protected ExerciseInfo() {
    }

    /** 테스트용 */
    public ExerciseInfo(Integer id, String name, String weightType, int minCount, int maxCount, int setCount, int sortOrder) {
        this.id = id;
        this.name = name;
        this.target = "";
        this.howto = "";
        this.weightType = weightType;
        this.minCount = minCount;
        this.maxCount = maxCount;
        this.setCount = setCount;
        this.sortOrder = sortOrder;
        this.active = true;
    }

    public Integer getId() { return id; }
    public String getName() { return name; }
    public String getTarget() { return target; }
    public String getSetup() { return setup; }
    public String getWeightType() { return weightType; }
    public boolean isUnilateral() { return unilateral; }
    public int getMinCount() { return minCount; }
    public int getMaxCount() { return maxCount; }
    public int getSetCount() { return setCount; }
    public int getSortOrder() { return sortOrder; }
    public boolean isActive() { return active; }

    /** 동작 요령. DB에는 한 줄에 하나씩 들어 있다. */
    public List<String> howtoLines() {
        if (howto == null || howto.isBlank()) {
            return List.of();
        }
        return Arrays.stream(howto.split("\\R")).map(String::strip).filter(s -> !s.isEmpty()).toList();
    }
}
