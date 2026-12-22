package com.example.bodyshaper.workout;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WeightStateRepository extends JpaRepository<WeightState, String> {

    /** 무게 단계표 (가벼운 순). 읽기만 해서 Entity 없이 조회한다. */
    @Query(value = "SELECT weight FROM weight_ladder WHERE weight_type = ?1 ORDER BY weight", nativeQuery = true)
    List<BigDecimal> findLadder(String weightType);
}
