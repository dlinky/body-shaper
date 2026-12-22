package com.example.bodyshaper.workout;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExerciseService {

    private final ExerciseInfoRepository infoRepository;
    private final ExerciseStateRepository stateRepository;
    private final WeightStateRepository weightRepository;

    public ExerciseService(ExerciseInfoRepository infoRepository, ExerciseStateRepository stateRepository,
            WeightStateRepository weightRepository) {
        this.infoRepository = infoRepository;
        this.stateRepository = stateRepository;
        this.weightRepository = weightRepository;
    }

    /** 활성 종목과 현재 상태, 그룹별 현재 무게와 단계표 */
    @Transactional(readOnly = true)
    public ExercisesDto exercises() {
        List<ExercisesDto.Group> groups = weightRepository.findAll().stream()
                .sorted((a, b) -> groupOrder(a.getWeightType()) - groupOrder(b.getWeightType()))
                .map(w -> new ExercisesDto.Group(w.getWeightType(), w.getWeight(),
                        weightRepository.findLadder(w.getWeightType())))
                .toList();
        List<ExercisesDto.Exercise> exercises = infoRepository.findByActiveTrueOrderBySortOrder().stream()
                .map(this::toDto)
                .toList();
        return new ExercisesDto(groups, exercises);
    }

    private ExercisesDto.Exercise toDto(ExerciseInfo info) {
        ExerciseState state = stateRepository.findById(info.getId())
                .orElseThrow(() -> new IllegalStateException("exercise_state가 없습니다: " + info.getId()));
        return new ExercisesDto.Exercise(info.getId(), info.getName(), info.getTarget(), info.getSetup(),
                info.howtoLines(), info.getWeightType(), info.isUnilateral(), info.getMinCount(),
                info.getMaxCount(), info.getSetCount(), info.getSortOrder(), state.getStage(),
                state.getExtraCount(), info.getMaxCount() + state.getExtraCount());
    }

    /** W 다음 L */
    static int groupOrder(String weightType) {
        return "W".equals(weightType) ? 0 : 1;
    }
}
