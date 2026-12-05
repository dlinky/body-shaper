package com.example.bodyshaper;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api")
public class DataController {
    private final BodyDataRepository bodyDataRepository;
    private final ExerciseRepository exerciseRepository;

    public DataController(
        BodyDataRepository bodyDataRepository,
        ExerciseRepository exerciseDataRepository
    ) {
        this.bodyDataRepository = bodyDataRepository;
        this.exerciseRepository = exerciseDataRepository;
    }

    @PostMapping("/save")
    public DataRequest saveData(@RequestBody DataRequest request) {
        try {
            System.out.println(request);
            bodyDataRepository.save(new BodyDataEntity(request.regDt(), request.bodyData()));
            for (Exercise exercise : request.exerciseData()) {
                exerciseRepository.save(new ExerciseEntity(request.regDt(), exercise));
            }
            return request;
        } catch (Exception e) {
            System.out.println("에러 발생: "+e);
            return null;
        }
    }
}
