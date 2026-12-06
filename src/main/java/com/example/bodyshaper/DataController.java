package com.example.bodyshaper;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api")
public class DataController {
    private final RecordService recordService;

    public DataController(RecordService recordService) {
        this.recordService = recordService;
    }

    @PostMapping("/save")
    public DataRequest save(@RequestBody DataRequest request) {
        return recordService.save(request);
    }
}
