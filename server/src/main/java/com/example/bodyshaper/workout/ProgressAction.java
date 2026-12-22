package com.example.bodyshaper.workout;

/** 결과 화면 버튼 (progress_log.action) */
public enum ProgressAction {
    STAGE2_ENTER, EXTRA_COUNT, WEIGHT_UP, WEIGHT_DOWN;

    /** 그룹 전체에 적용하는 버튼인지 (아니면 종목 하나) */
    public boolean isGroupAction() {
        return this == WEIGHT_UP || this == WEIGHT_DOWN;
    }
}
