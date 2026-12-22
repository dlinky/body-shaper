package com.example.bodyshaper.common;

/** 모든 에러 응답의 공통 형식 */
public record ApiError(int status, String error, String message) {
}
