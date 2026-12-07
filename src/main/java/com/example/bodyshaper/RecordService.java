package com.example.bodyshaper;

import java.time.LocalDate;
import java.util.List;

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

    @Transactional(readOnly = true)
    public DataRequest load(LocalDate regDt) {
        BodyData bodyData = bodyDataRepository.findById(regDt).map(s->s.toBodyData()).orElse(null);
        List<Exercise> exerciseData = exerciseRepository.findByIdRegDt(regDt).stream().map(entity->entity.toExercise()).toList();
        return new DataRequest(regDt, bodyData, exerciseData);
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