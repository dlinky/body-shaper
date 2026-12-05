package com.example.bodyshaper;

import java.time.LocalDate;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BodyDataRepository extends JpaRepository<BodyDataEntity, LocalDate> {
    
}
