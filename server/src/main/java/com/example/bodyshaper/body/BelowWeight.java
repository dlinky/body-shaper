package com.example.bodyshaper.body;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/**
 * 체지방량·골격근량은 체중보다 작아야 한다. 둘 중 하나라도 null이면 비교하지 않는다.
 * 에러는 fat, muscle 필드 이름으로 나간다(앱이 그 칸 아래에 보여줌).
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = BelowWeightValidator.class)
public @interface BelowWeight {
    String message() default "체중보다 작아야 합니다";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
