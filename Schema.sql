CREATE DATABASE body_shaper
	default character set utf8mb4
    default collate utf8mb4_0900_ai_ci;
    
USE body_shaper;

CREATE TABLE body_record (
	reg_dt DATE PRIMARY KEY,
    wakeup TIME,
    weight FLOAT,
    fat FLOAT,
    muscle FLOAT,
    belly FLOAT,
    chest FLOAT,
    shoulder FLOAT,
    vfl FLOAT,
    protein FLOAT,
    aerobic BOOLEAN NOT NULL,
    exercise BOOLEAN NOT NULL,
    snack BOOLEAN NOT NULL,
    sleep TIME
);

CREATE TABLE exercise_record (
    reg_dt DATE NOT NULL,
    exercise_id INT NOT NULL,
    weight FLOAT,
    count_1 INT,
    count_2 INT,
    count_3 INT,
    PRIMARY KEY (reg_dt, exercise_id)
);