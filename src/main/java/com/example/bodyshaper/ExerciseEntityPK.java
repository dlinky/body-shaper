package com.example.bodyshaper;

import java.io.Serializable;
import java.time.LocalDate;

import jakarta.persistence.Embeddable;

@Embeddable
public class ExerciseEntityPK implements Serializable {
    private LocalDate regDt;
    private int exerciseId;

    protected ExerciseEntityPK() {}

    public ExerciseEntityPK(LocalDate regDt, int exerciseId) {
        this.regDt = regDt;
        this.exerciseId = exerciseId;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((regDt == null) ? 0 : regDt.hashCode());
        result = prime * result + exerciseId;
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj)
            return true;
        if (obj == null)
            return false;
        if (getClass() != obj.getClass())
            return false;
        ExerciseEntityPK other = (ExerciseEntityPK) obj;
        if (regDt == null) {
            if (other.regDt != null)
                return false;
        } else if (!regDt.equals(other.regDt))
            return false;
        if (exerciseId != other.exerciseId)
            return false;
        return true;
    }

    public LocalDate getRegDt() {
        return regDt;
    }

    public int getExerciseId() {
        return exerciseId;
    }
    
    
}
