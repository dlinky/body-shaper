package com.example.bodyshaper.common;

/** Bean Validation으로 잡지 못하는 입력 오류 (예: 세트 번호 범위). 400으로 응답한다. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
