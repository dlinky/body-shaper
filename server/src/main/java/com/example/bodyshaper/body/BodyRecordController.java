package com.example.bodyshaper.body;

import java.time.LocalDate;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.bodyshaper.common.NotFoundException;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/body-records")
public class BodyRecordController {

    private final BodyRecordService service;

    public BodyRecordController(BodyRecordService service) {
        this.service = service;
    }

    /** 그날 기록. 없으면 404 (앱은 빈 폼으로 처리) */
    @GetMapping("/{date}")
    public BodyRecordDto get(@PathVariable LocalDate date) {
        return service.find(date)
                .orElseThrow(() -> new NotFoundException(date + " 체형기록이 없습니다"));
    }

    /** 그날 기록을 통째로 덮어쓴다 */
    @PutMapping("/{date}")
    public BodyRecordDto put(@PathVariable LocalDate date, @Valid @RequestBody BodyRecordDto dto) {
        return service.save(date, dto);
    }
}
