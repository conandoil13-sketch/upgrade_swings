const albumSources = [
  "./assets/album_cover/upgrade1-1.webp",
  "./assets/album_cover/upgrade2-2.webp",
  "./assets/album_cover/upgrade3-3.webp",
  "./assets/album_cover/upgrade4-0.webp",
  "./assets/album_cover/upgrade5-4.webp",
  "./assets/album_cover/upgrade6-5.webp",
];

const hammerFrames = [
  "./assets/swing_hammering/swings_wait.png",
  "./assets/swing_hammering/swings_hit.png",
];

const faceSources = {
  normal: "./assets/swings_face/swings_normal.webp",
  success: "./assets/swings_face/swings_sucess.png",
  fail: "./assets/swings_face/swings_fail.png",
};

const speechOptions = [
  "움모멘토",
  "쟤가 날 갠소",
  "하고싶댔소",
  "나 선물했소",
];

const upgradeTable = [
  { success: 0.68, reset: 0.0 },
  { success: 0.44, reset: 0.14 },
  { success: 0.3, reset: 0.18 },
  { success: 0.19, reset: 0.24 },
  { success: 0.11, reset: 0.3 },
  { success: 0.06, reset: 0.36 },
];

const state = {
  level: 1,
  isAnimating: false,
  hammerIntervalId: null,
  soundTimeoutIds: [],
  attempts: 0,
  finalCandidates: [],
};

const hammerSound = new Audio("./assets/sfx/hammer-clang.wav");
hammerSound.preload = "auto";

const albumImage = document.querySelector("#album-image");
const currentLevel = document.querySelector("#current-level");
const attemptCount = document.querySelector("#attempt-count");
const chanceText = document.querySelector("#chance-text");
const progressFill = document.querySelector("#progress-fill");
const resultText = document.querySelector("#result-text");
const speechBubble = document.querySelector("#speech-bubble");
const faceImage = document.querySelector("#face-image");
const upgradeButton = document.querySelector("#upgrade-button");
const resetButton = document.querySelector("#reset-button");
const giftSection = document.querySelector("#gift-section");
const giftCopy = document.querySelector("#gift-copy");
const candidateList = document.querySelector("#candidate-list");
const rerollButton = document.querySelector("#reroll-button");
const upgradeModal = document.querySelector("#upgrade-modal");
const upgradeModalPanel = document.querySelector(".upgrade-modal__panel");
const modalSpeech = document.querySelector("#modal-speech");
const modalAlbumImage = document.querySelector("#modal-album-image");
const modalHammerImage = document.querySelector("#modal-hammer-image");

function getCurrentConfig() {
  return upgradeTable[Math.max(0, state.level - 1)];
}

function updateAlbumView() {
  albumImage.src = albumSources[state.level - 1];
  albumImage.alt = `${state.level}강 앨범 이미지`;
  currentLevel.textContent = String(state.level);
  attemptCount.textContent = String(state.attempts);
  progressFill.style.width = `${(state.level / 6) * 100}%`;

  if (state.level >= 6) {
    chanceText.textContent = "최종 강화 완료. 이제 선물할 대상을 뽑아보세요.";
    return;
  }

  const nextConfig = getCurrentConfig();
  chanceText.textContent = `다음 강화 성공 ${(nextConfig.success * 100).toFixed(0)}% / 초기화 ${(nextConfig.reset * 100).toFixed(0)}%`;
}

function setFace(type) {
  faceImage.src = faceSources[type];
}

function randomSpeech() {
  const pick = speechOptions[Math.floor(Math.random() * speechOptions.length)];
  speechBubble.textContent = pick;
  modalSpeech.textContent = pick;
}

function syncModalAlbum() {
  modalAlbumImage.src = albumSources[state.level - 1];
  modalAlbumImage.alt = `${state.level}강 강화 중인 앨범`;
}

function openUpgradeModal() {
  syncModalAlbum();
  upgradeModal.classList.remove("hidden");
  upgradeModal.setAttribute("aria-hidden", "false");
}

function closeUpgradeModal() {
  upgradeModal.classList.add("hidden");
  upgradeModal.setAttribute("aria-hidden", "true");
}

function stopHammering() {
  if (state.hammerIntervalId) {
    clearInterval(state.hammerIntervalId);
    state.hammerIntervalId = null;
  }
  state.soundTimeoutIds.forEach((timeoutId) => clearTimeout(timeoutId));
  state.soundTimeoutIds = [];
  hammerSound.pause();
  hammerSound.currentTime = 0;
  modalHammerImage.src = hammerFrames[0];
  upgradeModalPanel.classList.remove("is-hammering");
}

function playHammerClangPattern() {
  state.soundTimeoutIds.forEach((timeoutId) => clearTimeout(timeoutId));
  state.soundTimeoutIds = [];

  [0, 320, 640].forEach((delay) => {
    const timeoutId = window.setTimeout(() => {
      hammerSound.currentTime = 0;
      hammerSound.play().catch(() => {});
    }, delay);
    state.soundTimeoutIds.push(timeoutId);
  });
}

function startHammering() {
  let index = 0;
  openUpgradeModal();
  upgradeModalPanel.classList.add("is-hammering");
  modalHammerImage.src = hammerFrames[index];
  playHammerClangPattern();
  state.hammerIntervalId = window.setInterval(() => {
    index = index === 0 ? 1 : 0;
    modalHammerImage.src = hammerFrames[index];
  }, 170);
}

function resetGiftSelection() {
  candidateList.innerHTML = "";
  giftSection.classList.add("hidden");
  state.finalCandidates = [];
}

function buildCandidateCards(candidates) {
  candidateList.innerHTML = "";

  candidates.forEach((candidate) => {
    const card = document.createElement("article");
    card.className = "candidate-card";

    const title = document.createElement("h3");
    title.textContent = candidate.name;

    const button = document.createElement("button");
    button.className = "pick-button";
    button.textContent = "이 사람에게 선물하기";
    button.addEventListener("click", () => {
      giftCopy.textContent = `${state.attempts}트 만에 풀강 성공. ${candidate.name}에게 6강 앨범 선물 완료.`;
      candidateList.innerHTML = "";
      rerollButton.disabled = true;
    });

    card.append(title, button);
    candidateList.append(card);
  });
}

function pickRandomCandidates() {
  const giftTargets = [
    // 여기에 선물 후보를 원하는 만큼 추가하면 됩니다.
    // 형식 예시:
    // { name: "홍길동" },
    // { name: "김움모" },
    { name: "키드밀리" },
    { name: "기리보이" },
    { name: "노엘" },
    { name: "양홍원" },
    { name: "그냥노창" },
    { name: "블랙넛" },
    { name: "씨잼" },
    { name: "제프리화이트" },
    { name: "라프산두" },
    { name: "메이슨홈" },
    { name: "빅나티" },
    { name: "식케이" },
  ];

  if (giftTargets.length < 3) {
    giftCopy.textContent =
      "여기에 선물 대상 리스트를 3명 이상 넣어주면 후보 3명이 랜덤으로 표시됩니다.";
    candidateList.innerHTML = "";
    const placeholder = document.createElement("article");
    placeholder.className = "candidate-card";
    placeholder.innerHTML =
      "<h3>후보 리스트가 아직 비어 있어요</h3><p><code>script.js</code>의 <code>giftTargets</code> 배열에 3명 이상 추가해주세요.</p>";
    candidateList.append(placeholder);
    rerollButton.disabled = true;
    return;
  }

  rerollButton.disabled = false;
  const pool = [...giftTargets];
  const picks = [];

  while (picks.length < 3 && pool.length > 0) {
    const randomIndex = Math.floor(Math.random() * pool.length);
    picks.push(pool.splice(randomIndex, 1)[0]);
  }

  state.finalCandidates = picks;
  giftCopy.textContent = "후보 3명이 랜덤으로 골라졌어요. 한 명을 선택해보세요.";
  buildCandidateCards(picks);
}

function unlockGiftSelection() {
  giftSection.classList.remove("hidden");
  pickRandomCandidates();
}

function setResultMessage(message, tone = "normal") {
  resultText.textContent = message;
  resultText.style.color =
    tone === "success" ? "var(--safe)" : tone === "fail" ? "var(--danger)" : "var(--text-sub)";
}

function resetGame(fullMessage = "다시 1강부터 시작합니다.") {
  state.level = 1;
  state.isAnimating = false;
  state.attempts = 0;
  stopHammering();
  closeUpgradeModal();
  setFace("normal");
  updateAlbumView();
  resetGiftSelection();
  rerollButton.disabled = false;
  upgradeButton.disabled = false;
  randomSpeech();
  setResultMessage(fullMessage);
}

function finishUpgrade(resultKey) {
  stopHammering();
  state.isAnimating = false;

  window.setTimeout(() => {
    closeUpgradeModal();

    if (resultKey === "success") {
      setFace("success");

      if (state.level < 6) {
        state.level += 1;
        updateAlbumView();
        if (state.level >= 6) {
          setResultMessage(`${state.attempts}트 만에 6강 성공. 이제 선물할 대상을 고를 수 있어요.`, "success");
          upgradeButton.disabled = true;
          unlockGiftSelection();
        } else {
          setResultMessage(`${state.attempts}트째에 ${state.level}강 성공. 다음 강화를 노려보세요.`, "success");
        }
        return;
      }
    }

    if (resultKey === "reset") {
      state.level = 1;
      updateAlbumView();
      setFace("fail");
      resetGiftSelection();
      setResultMessage(`${state.attempts}트째에 강화가 터졌습니다. 1강부터 다시 시작해요.`, "fail");
      return;
    }

    setFace("fail");
    updateAlbumView();
    setResultMessage(`${state.attempts}트째 강화 실패. ${state.level}강은 유지됐지만 분위기가 심상치 않아요.`, "fail");
  }, 420);
}

function runUpgrade() {
  if (state.isAnimating || state.level >= 6) {
    return;
  }

  state.isAnimating = true;
  state.attempts += 1;
  upgradeButton.disabled = true;
  resetButton.disabled = true;
  randomSpeech();
  setFace("normal");
  updateAlbumView();
  setResultMessage(`${state.attempts}트째 도전. ${state.level}강에서 망치질 시작. 제발 붙어라...`);
  startHammering();

  window.setTimeout(() => {
    const { success, reset } = getCurrentConfig();
    const roll = Math.random();

    let resultKey = "fail";
    if (roll < success) {
      resultKey = "success";
    } else if (roll < success + reset) {
      resultKey = "reset";
    }

    finishUpgrade(resultKey);
    upgradeButton.disabled = state.level >= 6;
    resetButton.disabled = false;
  }, 1600);
}

upgradeButton.addEventListener("click", runUpgrade);
resetButton.addEventListener("click", () => {
  resetGame("플레이어가 직접 리셋했습니다. 새 마음으로 다시 갑니다.");
});
rerollButton.addEventListener("click", pickRandomCandidates);

resetGame("6강까지 달리기 시작. 첫 강화 버튼을 눌러보세요.");
