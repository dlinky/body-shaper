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
  const today = getToday();
  inputDate.value = today;
  for (const column of bodyForm.childNodes) {
    for (const item of column.childNodes) {

    }
  }
}

async function init() {
  constData = await loadJSON("./const.json");
  renderExerciseRows(constData.exercise_info);
  updateForm();
}

async function loadJSON(path) {
  const response = await fetch(path);
  const data = await response.json().then((data) => {return data;});
  return data;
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
    const today = getToday();
    const bodyData = getBodyRecord();
    const exerciseData = getExerciseRecord();
    const data = {
      "reg_dt": today,
      "body_data": bodyData,
      "exercise_data": exerciseData
    };
  
    console.log(JSON.stringify(data));
  
    try {
      const response = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const answer = await response.json().catch(() => ({}));
      console.log("answer: ", answer);
    } catch (error) {
      console.log("error", "전송 실패");
    }
  }
}

document.addEventListener("DOMContentLoaded", init);
saveBtn.addEventListener("click", saveRecord);
inputDate.addEventListener("change", updateForm);