package com.example.bodyshaper.workout;

/** 그날 종목 상태. NOT_STARTED는 종목 기록(exercise_record) 행이 없다는 뜻이고 DB에는 저장하지 않는다. */
public enum ExerciseStatus {
    NOT_STARTED, IN_PROGRESS, DONE, SKIPPED;

    /** 운동 마치기를 막지 않는 상태 */
    public boolean isClosed() {
        return this == DONE || this == SKIPPED;
    }
}
