package com.example.bodyshaper.common;

/** 요청한 데이터가 없을 때. 404로 응답한다. */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
