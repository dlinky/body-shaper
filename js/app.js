const exerciseForm = document.querySelector("#exerciseForm");
const exerciseLabel = ["종목", "무게", "단계", "세트1", "세트2", "세트3"];
const saveBtn = document.querySelector("#saveBtn");

let constData = {};
let bodyRecord = [];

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
      const item = createElementWithInfo("input", "exer"+exercise.id+"set"+i);
      item.type = "number";
      row.append(item);
    }
    exerciseForm.append(row);
  }
}

async function init() {
  bodyRecord = JSON.parse(localStorage.getItem("body_record")) || [];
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
  const data = {};
  
  const today = new Date(Date.now() + TIME_ZONE_KR).toISOString().slice(0, 10);
  data["reg_dt"] = today;
  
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
    data[key] = value;
  }

  bodyRecord = bodyRecord.filter((item) => item.reg_dt !== today);
  bodyRecord.push(data);
  localStorage.setItem("body_record", JSON.stringify(bodyRecord));
}

document.addEventListener("DOMContentLoaded", init);
saveBtn.addEventListener("click", saveBodyRecord);