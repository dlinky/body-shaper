package com.example.bodyshaper.body;

import java.time.LocalDate;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.bodyshaper.common.BadRequestException;
import com.example.bodyshaper.common.NotFoundException;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/body-records")
public class BodyRecordController {

    private final BodyRecordService service;

    public BodyRecordController(BodyRecordService service) {
        this.service = service;
    }

    /** 기간의 기록(날짜순). from, to는 생략하면 처음부터/끝까지 */
    @GetMapping
    public List<BodyRecordDto> list(@RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("from이 to보다 뒤입니다");
        }
        return service.findRange(from, to);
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
