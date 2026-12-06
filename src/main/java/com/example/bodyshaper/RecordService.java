package com.example.bodyshaper;

import org.springframework.stereotype.Service;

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

    public DataRequest save(DataRequest request) {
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
