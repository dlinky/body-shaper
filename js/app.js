// json에 있는 데이터 구조 그대로 불러오기
function renderExerciseRows(exerciseInfo) {
  console.log(exerciseInfo);
}

async function init() {
  const constData = await loadJSON("./const.json");
  renderExerciseRows(constData.exercise_info);
}

async function loadJSON(path) {
  const response = await fetch(path);
  const data = await response.json().then((data) => {return data;});
  return data;
}

const testBtn = document.querySelector("#testBtn");
testBtn.addEventListener("click", init);