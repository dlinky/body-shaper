package com.example.bodyshaper.goal;

import java.util.Comparator;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 목표치는 읽기만 하므로 서비스 없이 Repository를 바로 쓴다. */
@RestController
public class GoalController {

    /** 응답 순서: 시작 → 최소 → 목표 → 도전 */
    private static final List<String> ORDER = List.of("init", "min", "goal", "challenge");

    private final GoalRepository repository;

    public GoalController(GoalRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/api/goals")
    public List<GoalDto> list() {
        return repository.findAll().stream()
                .sorted(Comparator.comparingInt((Goal g) -> {
                    int i = ORDER.indexOf(g.getType());
                    return i < 0 ? Integer.MAX_VALUE : i;
                }))
                .map(Goal::toDto)
                .toList();
    }
}
