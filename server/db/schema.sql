-- BodyShaper 스키마 (docs/data-spec.md 기준)
-- root로 실행한다. 앱 계정(bodyshaper)은 데이터 읽기/쓰기 권한만 있다.
--
-- 경고: 이 스크립트는 기존 테이블을 모두 지우고 새로 만든다. 데이터도 함께 지워진다.
--       실행한 뒤 seed.sql을 이어서 실행한다.

CREATE DATABASE IF NOT EXISTS body_shaper
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE body_shaper;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS progress_log;
DROP TABLE IF EXISTS exercise_set;
DROP TABLE IF EXISTS exercise_record;
DROP TABLE IF EXISTS workout_day;
DROP TABLE IF EXISTS exercise_state;
DROP TABLE IF EXISTS weight_state;
DROP TABLE IF EXISTS weight_ladder;
DROP TABLE IF EXISTS exercise_info;
DROP TABLE IF EXISTS goal;
DROP TABLE IF EXISTS body_record;
SET FOREIGN_KEY_CHECKS = 1;

-- 체형기록 (하루 1건). 측정하지 않은 값은 null
CREATE TABLE body_record (
    reg_dt   DATE PRIMARY KEY,
    wakeup   TIME,
    weight   DECIMAL(5,2),
    fat      DECIMAL(5,2),
    muscle   DECIMAL(5,2),
    belly    DECIMAL(5,1),
    chest    DECIMAL(5,1),
    shoulder DECIMAL(5,1),
    vfl      DECIMAL(4,1),
    protein  INT,
    aerobic  BOOLEAN,
    snack    BOOLEAN,
    sleep    TIME
);

-- 목표치 (시드)
CREATE TABLE goal (
    type     VARCHAR(10) PRIMARY KEY,
    weight   DECIMAL(5,2),
    fat      DECIMAL(5,2),
    muscle   DECIMAL(5,2),
    belly    DECIMAL(5,1),
    chest    DECIMAL(5,1),
    shoulder DECIMAL(5,1),
    vfl      DECIMAL(4,1)
);

-- 운동 정보 (시드)
CREATE TABLE exercise_info (
    id          INT PRIMARY KEY,
    name        VARCHAR(50)  NOT NULL,
    target      VARCHAR(100) NOT NULL,
    setup       TEXT,
    howto       TEXT         NOT NULL,
    weight_type CHAR(1)      NOT NULL,
    unilateral  BOOLEAN      NOT NULL,
    min_count   INT          NOT NULL,
    max_count   INT          NOT NULL,
    set_count   INT          NOT NULL,
    sort_order  INT          NOT NULL,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    CHECK (weight_type IN ('W', 'L'))
);

-- 무게 단계표 (시드). 덤벨 하나 기준 kg
CREATE TABLE weight_ladder (
    weight_type CHAR(1)      NOT NULL,
    weight      DECIMAL(5,2) NOT NULL,
    PRIMARY KEY (weight_type, weight)
);

-- 그룹별 현재 무게. 항상 단계표에 있는 값
CREATE TABLE weight_state (
    weight_type CHAR(1) PRIMARY KEY,
    weight      DECIMAL(5,2) NOT NULL,
    FOREIGN KEY (weight_type, weight) REFERENCES weight_ladder (weight_type, weight)
);

-- 종목별 진행 상태
CREATE TABLE exercise_state (
    exercise_id INT PRIMARY KEY,
    stage       TINYINT NOT NULL DEFAULT 1,
    extra_count INT     NOT NULL DEFAULT 0,
    CHECK (stage IN (1, 2)),
    FOREIGN KEY (exercise_id) REFERENCES exercise_info (id)
);

-- 그날 운동
CREATE TABLE workout_day (
    reg_dt      DATE PRIMARY KEY,
    finished_at DATETIME
);

-- 그날 종목 기록. 기준값은 기록 시작 시 복사
CREATE TABLE exercise_record (
    reg_dt       DATE         NOT NULL,
    exercise_id  INT          NOT NULL,
    weight       DECIMAL(5,2) NOT NULL,
    stage        TINYINT      NOT NULL,
    min_count    INT          NOT NULL,
    target_count INT          NOT NULL,
    status       VARCHAR(12)  NOT NULL,
    PRIMARY KEY (reg_dt, exercise_id),
    CHECK (status IN ('IN_PROGRESS', 'DONE', 'SKIPPED')),
    FOREIGN KEY (reg_dt) REFERENCES workout_day (reg_dt),
    FOREIGN KEY (exercise_id) REFERENCES exercise_info (id)
);

-- 세트 기록. 하지 않은 세트는 행이 없음
CREATE TABLE exercise_set (
    reg_dt      DATE     NOT NULL,
    exercise_id INT      NOT NULL,
    set_no      INT      NOT NULL,
    count       INT      NOT NULL,
    created_at  DATETIME NOT NULL,
    PRIMARY KEY (reg_dt, exercise_id, set_no),
    FOREIGN KEY (reg_dt, exercise_id) REFERENCES exercise_record (reg_dt, exercise_id)
);

-- 승급/감량 이력
CREATE TABLE progress_log (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    reg_dt      DATE         NOT NULL,
    action      VARCHAR(20)  NOT NULL,
    weight_type CHAR(1),
    exercise_id INT,
    detail      VARCHAR(200),
    created_at  DATETIME     NOT NULL,
    CHECK (action IN ('STAGE2_ENTER', 'EXTRA_COUNT', 'WEIGHT_UP', 'WEIGHT_DOWN')),
    FOREIGN KEY (reg_dt) REFERENCES workout_day (reg_dt),
    FOREIGN KEY (exercise_id) REFERENCES exercise_info (id)
);
