package com.example.bodyshaper;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api")
public class DataController {
    @PostMapping("/save")
    public DataRequest saveData(@RequestBody DataRequest request) {
        try {
            System.out.println(request);
            return request;
        } catch (Exception e) {
            System.out.println("에러 발생: "+e);
            return null;
        }
    }
}
