document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("customer-name-input");
  const addBtn = document.getElementById("add-customer-btn");
  const timersContainer = document.getElementById("timers-container");
  const template = document.getElementById("timer-card-template");

  const customerTimers = {};

  addBtn.addEventListener("click", addCustomer);
  nameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addCustomer();
  });

  function addCustomer() {
    const name = nameInput.value.trim();
    if (!name) {
      alert("손님 이름을 입력해주세요.");
      return;
    }
    if (customerTimers[name]) {
      alert("이미 존재하는 이름입니다.");
      return;
    }

    const newCard = template.content.cloneNode(true);
    const cardElement = newCard.querySelector(".timer-card");
    cardElement.querySelector(".customer-name").textContent = name;
    timersContainer.appendChild(cardElement);

    customerTimers[name] = {
      elapsedSeconds: 0,
      sessionCount: 1,
      log: [],
      isRunning: false,
      intervalId: null,
      element: timersContainer.lastElementChild,
    };

    const timer = customerTimers[name];
    timer.element
      .querySelector(".delete-customer-btn")
      .addEventListener("click", () => deleteCustomer(name));
    timer.element
      .querySelector(".start-stop-btn")
      .addEventListener("click", () => toggleTimer(name));
    timer.element
      .querySelector(".reset-btn")
      .addEventListener("click", () => resetTimer(name));
    timer.element
      .querySelector(".add-time-btn")
      .addEventListener("click", () => modifyTime(name, "add"));
    timer.element
      .querySelector(".subtract-time-btn")
      .addEventListener("click", () => modifyTime(name, "subtract"));
    timer.element
      .querySelector(".session-plus-btn")
      .addEventListener("click", () => changeSession(name, 1));
    timer.element
      .querySelector(".session-minus-btn")
      .addEventListener("click", () => changeSession(name, -1));
    timer.element
      .querySelector(".toggle-controls-btn")
      .addEventListener("click", () => toggleExtraControls(name));

    nameInput.value = "";
    recalculateAndUpdate(name);
  }

  function deleteCustomer(name) {
    if (confirm(`'${name}' 님의 모든 정보를 삭제하시겠습니까?`)) {
      const timer = customerTimers[name];
      if (timer.isRunning) clearInterval(timer.intervalId);
      timer.element.remove();
      delete customerTimers[name];
    }
  }

  // ★★★ 기능 수정: 이용가치 계산 로직 변경
  function recalculateAndUpdate(name) {
    const timer = customerTimers[name];

    let usageValue = 0;
    if (timer.elapsedSeconds > 0) {
      // 경과 시간을 300초(5분)로 나누어 올림 처리 (1초라도 지나면 1블록으로 계산)
      const blocks = Math.ceil(timer.elapsedSeconds / 300);
      const rawValue = blocks * 400;
      // 이용가치는 최대 4,000원을 넘지 않음
      usageValue = Math.min(rawValue, 4000);
    }

    const baseFee = 4000;
    const difference = baseFee - usageValue;

    const mins = Math.floor(timer.elapsedSeconds / 60)
      .toString()
      .padStart(2, "0");
    const secs = (timer.elapsedSeconds % 60).toString().padStart(2, "0");
    timer.element.querySelector(
      ".time-display"
    ).textContent = `${mins}:${secs}`;
    timer.element.querySelector(
      ".usage-value"
    ).textContent = `${usageValue.toLocaleString()}원`;
    timer.element.querySelector(
      ".fee-difference"
    ).textContent = `${difference.toLocaleString()}원`;

    const loggedFee = timer.log.reduce(
      (sum, currentLog) => sum + currentLog.fee,
      0
    );
    const currentSessionFee = timer.elapsedSeconds > 0 ? baseFee : 0;
    const totalAccumulatedFee = loggedFee + currentSessionFee;

    timer.element.querySelector(
      ".total-fee-amount"
    ).textContent = `${totalAccumulatedFee.toLocaleString()}원`;
    timer.element.querySelector(".session-count").textContent =
      timer.sessionCount;
  }

  function updateLogDisplay(name) {
    const timer = customerTimers[name];
    const logEntriesContainer = timer.element.querySelector(".log-entries");
    logEntriesContainer.innerHTML = "";

    [...timer.log].reverse().forEach((entry, index) => {
      const originalIndex = timer.log.length - 1 - index;
      const entryDiv = document.createElement("div");
      entryDiv.className = "log-entry";
      const textSpan = document.createElement("span");
      textSpan.textContent = entry.text;
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "delete-log-btn";
      deleteBtn.textContent = "삭제";
      deleteBtn.addEventListener("click", () =>
        deleteLogEntry(name, originalIndex)
      );
      entryDiv.appendChild(textSpan);
      entryDiv.appendChild(deleteBtn);
      logEntriesContainer.appendChild(entryDiv);
    });

    recalculateAndUpdate(name);
  }

  function deleteLogEntry(name, index) {
    customerTimers[name].log.splice(index, 1);
    updateLogDisplay(name);
  }

  function toggleTimer(name) {
    const timer = customerTimers[name];
    timer.isRunning = !timer.isRunning;
    const startStopBtn = timer.element.querySelector(".start-stop-btn");
    if (timer.isRunning) {
      startStopBtn.textContent = "정지";
      startStopBtn.classList.add("running");
      timer.intervalId = setInterval(() => updateTimer(name), 1000);
    } else {
      startStopBtn.textContent = "다시 시작";
      startStopBtn.classList.remove("running");
      clearInterval(timer.intervalId);
    }
  }

  function updateTimer(name) {
    const timer = customerTimers[name];
    if (timer.elapsedSeconds >= 3000) {
      if (timer.isRunning) toggleTimer(name);
      resetTimer(name);
      return;
    }
    timer.elapsedSeconds++;
    recalculateAndUpdate(name);
  }

  function resetTimer(name) {
    const timer = customerTimers[name];
    if (timer.isRunning) toggleTimer(name);

    if (timer.elapsedSeconds > 0) {
      const mins = Math.floor(timer.elapsedSeconds / 60);
      const secs = timer.elapsedSeconds % 60;

      // ★★★ 기능 수정: 기록 시점의 차액도 새로운 로직으로 계산
      let usageValue = 0;
      if (timer.elapsedSeconds > 0) {
        const blocks = Math.ceil(timer.elapsedSeconds / 300);
        const rawValue = blocks * 400;
        usageValue = Math.min(rawValue, 4000);
      }
      const difference = 4000 - usageValue;

      const logEntry = {
        text: `${
          timer.sessionCount
        }판: ${mins}분 ${secs}초 (남은 차액: ${difference.toLocaleString()}원)`,
        fee: 4000,
      };
      timer.log.push(logEntry);
      updateLogDisplay(name);
    }

    changeSession(name, 1);
    timer.elapsedSeconds = 0;
    recalculateAndUpdate(name);

    const startStopBtn = timer.element.querySelector(".start-stop-btn");
    startStopBtn.textContent = "시작";
    startStopBtn.classList.remove("running");
    startStopBtn.disabled = false;
  }

  function modifyTime(name, operation) {
    const timer = customerTimers[name];
    const minutesInput = timer.element.querySelector(".minutes-input");
    const secondsInput = timer.element.querySelector(".seconds-input");
    const minutes = parseInt(minutesInput.value) || 0;
    const seconds = parseInt(secondsInput.value) || 0;

    if (minutes < 0 || seconds < 0) {
      alert("시간은 음수가 될 수 없습니다.");
      return;
    }
    if (minutes === 0 && seconds === 0) {
      alert("추가하거나 뺄 시간을 입력해주세요.");
      return;
    }

    const secondsToModify = minutes * 60 + seconds;
    if (operation === "add") {
      timer.elapsedSeconds += secondsToModify;
    } else if (operation === "subtract") {
      timer.elapsedSeconds = Math.max(
        0,
        timer.elapsedSeconds - secondsToModify
      );
    }
    recalculateAndUpdate(name);
    minutesInput.value = "";
    secondsInput.value = "";
  }

  function changeSession(name, amount) {
    const timer = customerTimers[name];
    const newCount = timer.sessionCount + amount;
    if (newCount >= 1) {
      timer.sessionCount = newCount;
      recalculateAndUpdate(name);
    }
  }

  function toggleExtraControls(name) {
    const timer = customerTimers[name];
    const controls = timer.element.querySelector(".extra-controls");
    const toggleBtn = timer.element.querySelector(".toggle-controls-btn");
    const isHidden = controls.classList.toggle("hidden");
    toggleBtn.textContent = isHidden ? "부가 기능" : "부가 기능 닫기";
  }
});
