package com.example.bodyshaper.workout;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.bodyshaper.common.BadRequestException;
import com.example.bodyshaper.common.ConflictException;
import com.example.bodyshaper.common.NotFoundException;

/** DB 없이 컨트롤러만 띄워서 응답 형식과 에러 코드를 확인한다. */
@WebMvcTest(WorkoutController.class)
class WorkoutControllerTest {

    static final LocalDate DAY = LocalDate.of(2026, 12, 23);

    @Autowired
    MockMvc mvc;

    @MockitoBean
    WorkoutService service;

    static WorkoutDayDto finishedDay() {
        return new WorkoutDayDto(DAY, true, LocalDateTime.of(2026, 12, 23, 21, 30, 5), true, null, null, false,
                List.of(new WorkoutDayDto.Exercise(1, "인클라인 프레스", "W", false, ExerciseStatus.DONE,
                        new BigDecimal("8.50"), 1, 8, 12, 3,
                        List.of(new WorkoutDayDto.SetCount(1, 12), new WorkoutDayDto.SetCount(2, 12)))),
                List.of(new WorkoutDayDto.Action(ProgressAction.STAGE2_ENTER, "W", 1, "1→2단계", true, null, false)));
    }

    @Test
    void 그날_화면을_snake_case로_응답한다() throws Exception {
        given(service.day(DAY)).willReturn(finishedDay());

        mvc.perform(get("/api/workouts/2026-12-23"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reg_dt").value("2026-12-23"))
                .andExpect(jsonPath("$.finished_at").value("2026-12-23T21:30:05"))
                .andExpect(jsonPath("$.can_start").value(true))
                .andExpect(jsonPath("$.unfinished_date").isEmpty())
                .andExpect(jsonPath("$.exercises[0].exercise_id").value(1))
                .andExpect(jsonPath("$.exercises[0].status").value("DONE"))
                .andExpect(jsonPath("$.exercises[0].target_count").value(12))
                .andExpect(jsonPath("$.exercises[0].sets[1].set_no").value(2))
                .andExpect(jsonPath("$.actions[0].action").value("STAGE2_ENTER"))
                .andExpect(jsonPath("$.actions[0].detail").value("1→2단계"));
    }

    @Test
    void 최근_운동_날을_응답한다() throws Exception {
        given(service.latest()).willReturn(Optional.of(new LatestWorkoutDto(DAY, null)));

        mvc.perform(get("/api/workouts/latest"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reg_dt").value("2026-12-23"))
                .andExpect(jsonPath("$.finished_at").isEmpty());
    }

    @Test
    void 운동_기록이_없으면_latest는_404() throws Exception {
        given(service.latest()).willReturn(Optional.empty());

        mvc.perform(get("/api/workouts/latest"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void 세트_저장은_경로의_값으로_서비스를_부른다() throws Exception {
        given(service.saveSet(DAY, 1, 2, 11)).willReturn(finishedDay());

        mvc.perform(put("/api/workouts/2026-12-23/exercises/1/sets/2")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"count\":11}"))
                .andExpect(status().isOk());

        verify(service).saveSet(DAY, 1, 2, 11);
    }

    @Test
    void 횟수가_없거나_범위를_벗어나면_400() throws Exception {
        mvc.perform(put("/api/workouts/2026-12-23/exercises/1/sets/1")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("count: 값이 필요합니다"));
        mvc.perform(put("/api/workouts/2026-12-23/exercises/1/sets/1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"count\":101}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("count: 100 이하여야 합니다"));

        verify(service, never()).saveSet(eq(DAY), anyInt(), anyInt(), anyInt());
    }

    @Test
    void 서비스의_입력_오류는_400() throws Exception {
        given(service.saveSet(DAY, 1, 3, 10)).willThrow(new BadRequestException("2세트를 먼저 저장해 주세요"));

        mvc.perform(put("/api/workouts/2026-12-23/exercises/1/sets/3")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"count\":10}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("2세트를 먼저 저장해 주세요"));
    }

    @Test
    void 지금_상태에서_할_수_없는_요청은_409() throws Exception {
        given(service.finish(DAY, false)).willThrow(new ConflictException("끝나지 않은 종목이 있습니다: 원암 덤벨 로우. 완료하거나 건너뛴 뒤 '운동 마치기'를 눌러 주세요"));

        mvc.perform(post("/api/workouts/2026-12-23/finish"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("끝나지 않은 종목이 있습니다: 원암 덤벨 로우. 완료하거나 건너뛴 뒤 '운동 마치기'를 눌러 주세요"));
    }

    @Test
    void 마치기에_close_open을_넘긴다() throws Exception {
        given(service.finish(DAY, true)).willReturn(finishedDay());

        mvc.perform(post("/api/workouts/2026-12-23/finish?close_open=true")).andExpect(status().isOk());

        verify(service).finish(DAY, true);
    }

    @Test
    void 없는_종목은_404() throws Exception {
        given(service.skip(DAY, 9)).willThrow(new NotFoundException("없는 종목입니다: 9"));

        mvc.perform(post("/api/workouts/2026-12-23/exercises/9/skip"))
                .andExpect(status().isNotFound());
    }

    @Test
    void 세트_삭제와_종목_완료_경로() throws Exception {
        given(service.deleteSet(DAY, 1, 2)).willReturn(finishedDay());
        given(service.done(DAY, 1)).willReturn(finishedDay());

        mvc.perform(delete("/api/workouts/2026-12-23/exercises/1/sets/2")).andExpect(status().isOk());
        mvc.perform(post("/api/workouts/2026-12-23/exercises/1/done")).andExpect(status().isOk());
    }

    @Test
    void 버튼_실행_본문을_snake_case로_받는다() throws Exception {
        given(service.runAction(DAY, ProgressAction.WEIGHT_UP, "W", null)).willReturn(finishedDay());
        given(service.runAction(DAY, ProgressAction.STAGE2_ENTER, null, 1)).willReturn(finishedDay());

        mvc.perform(post("/api/workouts/2026-12-23/actions")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"WEIGHT_UP\",\"weight_type\":\"W\"}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/workouts/2026-12-23/actions")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"STAGE2_ENTER\",\"exercise_id\":1}"))
                .andExpect(status().isOk());

        verify(service).runAction(DAY, ProgressAction.WEIGHT_UP, "W", null);
        verify(service).runAction(DAY, ProgressAction.STAGE2_ENTER, null, 1);
    }

    @Test
    void 버튼_이름이_없거나_틀리면_400() throws Exception {
        mvc.perform(post("/api/workouts/2026-12-23/actions")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"weight_type\":\"W\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("action: 값이 필요합니다"));
        mvc.perform(post("/api/workouts/2026-12-23/actions")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"JUMP\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void 날짜_형식이_틀리면_400() throws Exception {
        mvc.perform(get("/api/workouts/2026-02-30")).andExpect(status().isBadRequest());
    }
}
