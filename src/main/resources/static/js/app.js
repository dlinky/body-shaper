const inputDate = document.querySelector("#inputDate");
const bodyForm = document.querySelector("#bodyForm");
const exerciseForm = document.querySelector("#exerciseForm");
const exerciseLabel = ["종목", "무게", "단계", "세트1", "세트2", "세트3"];
const saveBtn = document.querySelector("#saveBtn");

let constData = {};

function getToday() {
  const TIME_ZONE_KR = 9 * 60 * 60 * 1000;
  return new Date(Date.now() + TIME_ZONE_KR).toISOString().slice(0, 10);
}

function createElementWithInfo(type, id) {
  const item = document.createElement(type);
  item.id = id;
  return item;
}

function renderExerciseRows(exerciseInfo) {
  exerciseForm.replaceChildren();
  const exerciseIndex = document.createElement("div");
  exerciseIndex.className = "exercise-form-index";

  for (const exercise of exerciseLabel) {
    const indexItem = document.createElement("span");
    indexItem.textContent = exercise;
    exerciseIndex.append(indexItem);
  }
  exerciseForm.append(exerciseIndex);

  // 종목별 입력칸 생성
  for (const exercise of exerciseInfo) {
    const row = createElementWithInfo("div", "exer"+exercise.id);
    row.className = "exer-row";
    const name = createElementWithInfo("label", "exer"+exercise.id+"Name");
    name.textContent = exercise.name;
    const weight = createElementWithInfo("input", "exer"+exercise.id+"Weight");
    weight.type = "number";
    const level = createElementWithInfo("label", "exer"+exercise.id+"Level");

    row.append(name, weight, level);

    for (let i=1; i<=exercise.set_count; i++) {
      const item = createElementWithInfo("input", "exer"+exercise.id+"Count"+i);
      item.type = "number";
      row.append(item);
    }
    exerciseForm.append(row);
  }
}

async function updateForm() {
  bodyForm.reset();
  exerciseForm.reset();
  const itemsBlank = document.querySelectorAll(".input-blank");
  for (const itemBlank of itemsBlank) {
    itemBlank.classList.remove("input-blank");
  }
  let data = {};
  saveBtn.disabled = true;

  try {
    const response = await fetch("/api/load"+"?regDt="+inputDate.value);
    if (!response.ok) {
      alert("데이터가 수신되지 않았습니다.");
      return;
    } else {
      saveBtn.disabled = false;
      data = await response.json();
    }
  } catch (error) {
    console.log("서버 연결 실패"+error);
    return;
  }
  setBodyRecord(data.body_data);
  setExerciseRecord(data.exercise_data);
}

async function init() {
  inputDate.value = getToday();
  constData = await loadJSON("./const.json");
  renderExerciseRows(constData.exercise_info);
  updateForm();
}

async function loadJSON(path) {
  const response = await fetch(path);
  const data = await response.json().then((data) => {return data;});
  return data;
}

function setBodyRecord(bodyData) {
  if (bodyData == null) return;
  const keys = ['wakeup', 'weight', 'fat', 'muscle', 'belly', 'chest', 'shoulder', 'vfl', 'protein', 'aerobic', 'exercise', 'snack', 'sleep'];
  for (const key of keys) {
    const item = document.querySelector("#"+key);
    if (bodyData[key] == null) {
      item.classList.add("input-blank");
      continue;
    }

    if (item.type === "time") {
      item.value = bodyData[key];
    } else if (item.type === "number") {
      item.value = bodyData[key];
    } else if (item.type === "checkbox") {
      item.checked = bodyData[key];
    }
  }
}

function setExerciseRecord(exerciseData) {
  for (const row of exerciseData) {
    const exercise = constData["exercise_info"].find((item) => item.id == row["exercise_id"]);

    if (row["weight"] == null) document.querySelector("#exer"+exercise.id+"Weight").classList.add("input-blank");
    else document.querySelector("#exer"+exercise.id+"Weight").value = row["weight"];

    for (let i=1; i<=exercise.set_count; i++) {
      if (row["count_"+i] == null) document.querySelector("#exer"+exercise.id+"Count"+i).classList.add("input-blank");
      else document.querySelector("#exer"+exercise.id+"Count"+i).value = row["count_"+i];
    }
  }
}

function getBodyRecord() {
  const keys = ['wakeup', 'weight', 'fat', 'muscle', 'belly', 'chest', 'shoulder', 'vfl', 'protein', 'aerobic', 'exercise', 'snack', 'sleep'];
  let data = {};
  
  for (const key of keys) {
    const item = document.querySelector("#"+key);
    let value = "";
    if (item.type === "time") {
      value = item.value;
    } else if (item.type === "number") {
      value = Number(item.value);
    } else if (item.type === "checkbox") {
      value = item.checked;
    }
    if (value === "" || value === 0) value = null;
    data[key] = value;
  }
  return data;
}

function getExerciseRecord() {
  let data = [];

  for (const exercise of constData["exercise_info"]) {
    let row = {};
    row["exercise_id"] = exercise.id;
    let weight = Number(document.querySelector("#exer"+exercise.id+"Weight").value);
    if (weight == 0) weight = null;
    row["weight"] = weight;
    for (let i=1; i<=exercise.set_count; i++) {
      let count = Number(document.querySelector("#exer"+exercise.id+"Count"+i).value);
      if (count == 0) count = null;
      row["count_"+i] = count;
    }
    data.push(row);
  }
  return data;
}

async function saveRecord() {
  const result = confirm("정말 저장하시겠습니까?");
  
  if (result) {
    const bodyData = getBodyRecord();
    const exerciseData = getExerciseRecord();
    const data = {
      "reg_dt": inputDate.value,
      "body_data": bodyData,
      "exercise_data": exerciseData
    };
  
    try {
      const response = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!response.ok) alert("저장 실패");
    } catch (error) {console.log("서버 통신 실패: " + error);}
  }
}

document.addEventListener("DOMContentLoaded", init);
saveBtn.addEventListener("click", saveRecord);
inputDate.addEventListener("change", updateForm);