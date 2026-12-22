package com.example.bodyshaper.body;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BodyRecordService {

    private final BodyRecordRepository repository;

    public BodyRecordService(BodyRecordRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Optional<BodyRecordDto> find(LocalDate regDt) {
        return repository.findById(regDt).map(BodyRecord::toDto);
    }

    /** 있으면 덮어쓰고, 없으면 새로 만든다. */
    @Transactional
    public BodyRecordDto save(LocalDate regDt, BodyRecordDto dto) {
        BodyRecord record = repository.findById(regDt)
                .orElseGet(() -> repository.save(new BodyRecord(regDt)));
        record.update(dto);
        return record.toDto();
    }
}
