package com.example.bodyshaper.body;

import java.time.LocalDate;
import java.util.List;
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

    /** 기간의 기록(날짜순). from, to는 null이면 처음부터/끝까지 */
    @Transactional(readOnly = true)
    public List<BodyRecordDto> findRange(LocalDate from, LocalDate to) {
        return repository.findInRange(from, to).stream().map(BodyRecord::toDto).toList();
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
