package com.example.bodyshaper.body;

import java.math.BigDecimal;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class BelowWeightValidator implements ConstraintValidator<BelowWeight, BodyRecordDto> {

    @Override
    public boolean isValid(BodyRecordDto dto, ConstraintValidatorContext context) {
        if (dto == null || dto.weight() == null) {
            return true;
        }
        boolean valid = true;
        context.disableDefaultConstraintViolation();
        if (notBelow(dto.fat(), dto.weight())) {
            addViolation(context, "fat");
            valid = false;
        }
        if (notBelow(dto.muscle(), dto.weight())) {
            addViolation(context, "muscle");
            valid = false;
        }
        return valid;
    }

    private static boolean notBelow(BigDecimal value, BigDecimal weight) {
        return value != null && value.compareTo(weight) >= 0;
    }

    private static void addViolation(ConstraintValidatorContext context, String field) {
        context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
                .addPropertyNode(field)
                .addConstraintViolation();
    }
}
