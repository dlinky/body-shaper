package com.example.bodyshaper.body;

import java.time.LocalDate;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BodyRecordRepository extends JpaRepository<BodyRecord, LocalDate> {
}
