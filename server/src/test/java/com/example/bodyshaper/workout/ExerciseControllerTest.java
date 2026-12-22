package com.example.bodyshaper.workout;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ExerciseController.class)
class ExerciseControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    ExerciseService service;

    @Test
    void 종목과_그룹을_snake_case로_응답한다() throws Exception {
        given(service.exercises()).willReturn(new ExercisesDto(
                List.of(new ExercisesDto.Group("W", new BigDecimal("8.50"),
                        List.of(new BigDecimal("8.50"), new BigDecimal("9.50")))),
                List.of(new ExercisesDto.Exercise(1, "인클라인 프레스", "상부 대흉근", null,
                        List.of("위로 민다", "천천히 내린다"), "W", false, 8, 12, 3, 1, 2, 1, 13))));

        mvc.perform(get("/api/exercises"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.groups[0].weight_type").value("W"))
                .andExpect(jsonPath("$.groups[0].ladder[1]").value(9.5))
                .andExpect(jsonPath("$.exercises[0].howto[1]").value("천천히 내린다"))
                .andExpect(jsonPath("$.exercises[0].target_count").value(13))
                .andExpect(jsonPath("$.exercises[0].extra_count").value(1));
    }
}
