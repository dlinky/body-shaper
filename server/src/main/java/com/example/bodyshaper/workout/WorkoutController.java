package com.example.bodyshaper.workout;

import java.time.LocalDate;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/** 그날 운동. 모든 요청이 그날 화면 전체를 돌려준다 */
@RestController
@RequestMapping("/api/workouts/{date}")
public class WorkoutController {

    private final WorkoutService service;

    public WorkoutController(WorkoutService service) {
        this.service = service;
    }

    /** 기록이 없는 날도 200 (시작 안 한 화면) */
    @GetMapping
    public WorkoutDayDto get(@PathVariable LocalDate date) {
        return service.day(date);
    }

    @PutMapping("/exercises/{id}/sets/{setNo}")
    public WorkoutDayDto saveSet(@PathVariable LocalDate date, @PathVariable int id, @PathVariable int setNo,
            @Valid @RequestBody SetRequest body) {
        return service.saveSet(date, id, setNo, body.count());
    }

    @DeleteMapping("/exercises/{id}/sets/{setNo}")
    public WorkoutDayDto deleteSet(@PathVariable LocalDate date, @PathVariable int id, @PathVariable int setNo) {
        return service.deleteSet(date, id, setNo);
    }

    @PostMapping("/exercises/{id}/done")
    public WorkoutDayDto done(@PathVariable LocalDate date, @PathVariable int id) {
        return service.done(date, id);
    }

    @PostMapping("/exercises/{id}/skip")
    public WorkoutDayDto skip(@PathVariable LocalDate date, @PathVariable int id) {
        return service.skip(date, id);
    }

    /** close_open=true면 남은 종목을 정리하고 마친다 (세트 있으면 완료, 없으면 건너뛰기) */
    @PostMapping("/finish")
    public WorkoutDayDto finish(@PathVariable LocalDate date,
            @RequestParam(name = "close_open", defaultValue = "false") boolean closeOpen) {
        return service.finish(date, closeOpen);
    }

    /** 결과 화면 버튼 실행 */
    @PostMapping("/actions")
    public WorkoutDayDto action(@PathVariable LocalDate date, @Valid @RequestBody ActionRequest body) {
        return service.runAction(date, body.action(), body.weightType(), body.exerciseId());
    }
}
