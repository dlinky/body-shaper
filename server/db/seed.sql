-- BodyShaper 시드 데이터 (docs/data-spec.md 기준)
-- root로 schema.sql을 실행한 뒤 이어서 실행한다.

USE body_shaper;

INSERT INTO goal (type, weight, fat, muscle, belly, chest, shoulder, vfl) VALUES
    ('init',      87.4, 21.3, 37.7, 98, 97, 118, 8.6),
    ('min',       85.5, 19.7, 37.7, 95, 97, 118, 8.6),
    ('goal',      84.5, 18.2, 38.0, 93, 97, 119, 8.0),
    ('challenge', 83.5, 17.1, 38.5, 91, 97, 120, 7.0);

INSERT INTO exercise_info
    (id, name, target, setup, howto, weight_type, unilateral, min_count, max_count, set_count, sort_order, active)
VALUES
    (1, '인클라인 프레스', '상부 대흉근, 전면 삼각근',
     '베개를 받쳐 15~20° 경사를 만들고 눕는다. 덤벨은 쇄골 3~5cm 아래에서 시작한다.',
     '팔이 곧게 펴질 때까지 위로 민다\n위로 밀어 올린다는 느낌으로 힘을 준다\n내릴 때는 시작점까지 천천히 내린다',
     'W', FALSE, 8, 12, 3, 1, TRUE),
    (2, '원암 덤벨 로우', '광배근, 등',
     '침대나 의자에 한 손과 한 무릎을 올리고 등을 평평하게 편다.',
     '덤벨을 골반 쪽으로 당긴다\n팔꿈치는 몸통 가까이 붙인다\n한쪽 세트를 마치면 반대쪽도 같은 횟수로 한다',
     'W', TRUE, 10, 12, 3, 2, TRUE),
    (3, '덤벨 슈러그', '상부 승모근',
     '덤벨을 양손에 들고 팔을 편 채로 선다.',
     '어깨를 귀 뒤쪽으로 끌어올린다\n팔꿈치를 굽히지 않는다\n목이 앞으로 나오지 않게 한다',
     'W', FALSE, 15, 15, 2, 3, TRUE),
    (4, '레터럴 레이즈', '측면 삼각근',
     '덤벨을 양손에 들고 몸을 살짝 앞으로 기울인다.',
     '팔을 몸 옆에서 살짝 앞쪽으로 들어 올린다\n어깨 높이까지 올린다\n팔꿈치는 살짝 굽힌 채로 유지한다',
     'L', FALSE, 12, 15, 3, 4, TRUE);

INSERT INTO weight_ladder (weight_type, weight)
SELECT t.weight_type, w.weight
FROM (SELECT 'W' AS weight_type UNION ALL SELECT 'L') t
CROSS JOIN (
    SELECT 2 AS weight UNION ALL SELECT 2.5 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
    UNION ALL SELECT 7 UNION ALL SELECT 8.5 UNION ALL SELECT 9.5 UNION ALL SELECT 11 UNION ALL SELECT 13.5
) w;

INSERT INTO weight_state (weight_type, weight) VALUES
    ('W', 8.5),
    ('L', 2.5);

INSERT INTO exercise_state (exercise_id, stage, extra_count)
SELECT id, 1, 0 FROM exercise_info;
