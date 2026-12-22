package com.example.bodyshaper.common;

/** 지금 상태에서 할 수 없는 요청 (예: 마친 운동에 세트 추가). 409로 응답한다. */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
