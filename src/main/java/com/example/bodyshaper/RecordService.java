package com.example.bodyshaper;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

@Service
public class RecordService {
    private final BodyDataRepository bodyDataRepository;
    private final ExerciseRepository exerciseRepository;

    public RecordService(
        BodyDataRepository bodyDataRepository,
        ExerciseRepository exerciseDataRepository
    ) {
        this.bodyDataRepository = bodyDataRepository;
        this.exerciseRepository = exerciseDataRepository;
    }

    @Transactional
    public DataRequest save(DataRequest request) {
        bodyDataRepository.save(new BodyDataEntity(request.regDt(), request.bodyData()));
        for (Exercise exercise : request.exerciseData()) {
            exerciseRepository.save(new ExerciseEntity(request.regDt(), exercise));
        }
        return request;
    }
}