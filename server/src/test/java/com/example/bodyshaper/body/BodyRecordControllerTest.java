package com.example.bodyshaper.body;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** DB 없이 컨트롤러만 띄워서 응답 형식과 에러 처리를 확인한다. */
@WebMvcTest(BodyRecordController.class)
class BodyRecordControllerTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 21);

    @Autowired
    MockMvc mvc;

    @MockitoBean
    BodyRecordService service;

    @Test
    void 기록이_있으면_snake_case와_HH_mm으로_응답한다() throws Exception {
        given(service.find(DAY)).willReturn(Optional.of(new BodyRecordDto(
                DAY, LocalTime.of(7, 10), new BigDecimal("86.40"), null, null,
                null, null, null, null, 120, true, null, null)));

        mvc.perform(get("/api/body-records/2026-12-21"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reg_dt").value("2026-12-21"))
                .andExpect(jsonPath("$.wakeup").value("07:10"))
                .andExpect(jsonPath("$.weight").value(86.4))
                .andExpect(jsonPath("$.fat").isEmpty())
                .andExpect(jsonPath("$.protein").value(120))
                .andExpect(jsonPath("$.aerobic").value(true))
                .andExpect(jsonPath("$.snack").isEmpty());
    }

    @Test
    void 기간_조회는_날짜순_목록을_돌려준다() throws Exception {
        LocalDate from = LocalDate.of(2026, 12, 1);
        given(service.findRange(from, DAY)).willReturn(List.of(
                new BodyRecordDto(from, null, new BigDecimal("87.40"), null, null,
                        null, null, null, null, null, null, null, null),
                new BodyRecordDto(DAY, null, new BigDecimal("86.40"), null, null,
                        null, null, null, null, null, null, null, null)));

        mvc.perform(get("/api/body-records").param("from", "2026-12-01").param("to", "2026-12-21"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].reg_dt").value("2026-12-01"))
                .andExpect(jsonPath("$[1].weight").value(86.4));
    }

    @Test
    void 기간을_생략하면_null로_전체를_조회한다() throws Exception {
        given(service.findRange(null, null)).willReturn(List.of());

        mvc.perform(get("/api/body-records"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        verify(service).findRange(null, null);
    }

    @Test
    void from이_to보다_뒤면_400() throws Exception {
        mvc.perform(get("/api/body-records").param("from", "2026-12-22").param("to", "2026-12-21"))
                .andExpect(status().isBadRequest());

        verify(service, never()).findRange(any(), any());
    }

    @Test
    void 기간_날짜_형식이_틀리면_400() throws Exception {
        mvc.perform(get("/api/body-records").param("from", "12월"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("from")));
    }

    @Test
    void 기록이_없으면_404() throws Exception {
        given(service.find(DAY)).willReturn(Optional.empty());

        mvc.perform(get("/api/body-records/2026-12-21"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void 날짜_형식이_틀리면_400() throws Exception {
        mvc.perform(get("/api/body-records/2026-13-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("date")));
    }

    @Test
    void 저장하면_경로의_날짜로_서비스를_부른다() throws Exception {
        given(service.save(eq(DAY), any())).willAnswer(inv -> {
            BodyRecordDto in = inv.getArgument(1);
            return new BodyRecordDto(DAY, in.wakeup(), in.weight(), null, null,
                    null, null, null, null, null, null, null, null);
        });

        mvc.perform(put("/api/body-records/2026-12-21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"wakeup\":\"06:50\",\"weight\":86.4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reg_dt").value("2026-12-21"))
                .andExpect(jsonPath("$.wakeup").value("06:50"));
    }

    @Test
    void 범위를_벗어난_값은_400이고_필드_이름을_알려준다() throws Exception {
        mvc.perform(put("/api/body-records/2026-12-21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"weight\":864}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("weight")));

        verify(service, never()).save(any(), any());
    }

    @Test
    void 체중은_30_이상_200_미만() throws Exception {
        expectBadRequest("{\"weight\":29.99}", "weight: 30 이상이어야 합니다");
        expectBadRequest("{\"weight\":200}", "weight: 200 미만이어야 합니다");
    }

    @Test
    void 체지방량과_골격근량은_체중보다_작아야_한다() throws Exception {
        expectBadRequest("{\"weight\":97,\"fat\":97}", "fat: 체중보다 작아야 합니다");
        expectBadRequest("{\"weight\":97,\"muscle\":120}", "muscle: 체중보다 작아야 합니다");
    }

    @Test
    void 체중이_없으면_체지방량은_200_미만만_본다() throws Exception {
        given(service.save(eq(DAY), any())).willAnswer(inv -> inv.getArgument(1));

        mvc.perform(put("/api/body-records/2026-12-21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fat\":150}"))
                .andExpect(status().isOk());
        expectBadRequest("{\"fat\":300}", "fat: 200 미만이어야 합니다");
    }

    private void expectBadRequest(String body, String message) throws Exception {
        mvc.perform(put("/api/body-records/2026-12-21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(message));
    }

    @Test
    void 시각_형식이_틀리면_400() throws Exception {
        mvc.perform(put("/api/body-records/2026-12-21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"wakeup\":\"7시\"}"))
                .andExpect(status().isBadRequest());

        verify(service, never()).save(any(), any());
    }
}
