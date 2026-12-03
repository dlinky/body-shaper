const exerciseForm = document.querySelector("#exerciseForm");
const exerciseLabel = ["종목", "무게", "단계", "세트1", "세트2", "세트3"];
const saveBtn = document.querySelector("#saveBtn");

let constData = {};
let bodyRecord = {};
let exerciseRecord = {};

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

async function init() {
  bodyRecord = JSON.parse(localStorage.getItem("body_record")) || {};
  exerciseRecord = JSON.parse(localStorage.getItem("exercise_record")) || {};
  constData = await loadJSON("./const.json");
  renderExerciseRows(constData.exercise_info);
}

async function loadJSON(path) {
  const response = await fetch(path);
  const data = await response.json().then((data) => {return data;});
  return data;
}

function saveBodyRecord() {
  const TIME_ZONE_KR = 9 * 60 * 60 * 1000;
  const keys = ['wakeup', 'weight', 'fat', 'muscle', 'belly', 'chest', 'shoulder', 'vfl', 'protein', 'aerobic', 'exercise', 'snack', 'sleep'];
  let today_data = {};
  
  const today = new Date(Date.now() + TIME_ZONE_KR).toISOString().slice(0, 10);
  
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
    today_data[key] = value;
    console.log("key: "+key+", value: "+value);
  }

  bodyRecord[today] = today_data;
  localStorage.setItem("body_record", JSON.stringify(bodyRecord));
  console.log(JSON.stringify(bodyRecord));
}

function saveExerciseRecord() {
  const TIME_ZONE_KR = 9 * 60 * 60 * 1000;
  const today = new Date(Date.now() + TIME_ZONE_KR).toISOString().slice(0, 10);
  let today_data = {};

  for (const exercise of constData["exercise_info"]) {
    const row = {};

    row["weight"] = document.querySelector("#exer"+exercise.id+"Weight").value;
    for (let i=1; i<=exercise.set_count; i++) {
      row["count_"+i] = document.querySelector("#exer"+exercise.id+"Count"+i).value;
    }
    today_data[exercise.id] = row;
  }

  exerciseRecord[today] = today_data;
  
  console.log(JSON.stringify(exerciseRecord));
  localStorage.setItem("exercise_record", JSON.stringify(exerciseRecord));
}

function saveRecord() {
  saveBodyRecord();
  saveExerciseRecord();
}

document.addEventListener("DOMContentLoaded", init);
saveBtn.addEventListener("click", saveRecord);