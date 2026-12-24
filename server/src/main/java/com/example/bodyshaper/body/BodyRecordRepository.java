package com.example.bodyshaper.body;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BodyRecordRepository extends JpaRepository<BodyRecord, LocalDate> {

    /** 기간의 기록(날짜순). from, to가 null이면 그쪽 끝을 두지 않는다 */
    @Query("""
            select b from BodyRecord b
            where (:from is null or b.regDt >= :from)
              and (:to is null or b.regDt <= :to)
            order by b.regDt
            """)
    List<BodyRecord> findInRange(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
