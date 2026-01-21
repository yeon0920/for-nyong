const ASSETS = {
    boy: {
      base:  "assets/characters/boy/boy_base.png",
      happy: "assets/characters/boy/boy_happy.png",
      sulk:  "assets/characters/boy/boy_sulk.png",
      tired: "assets/characters/boy/boy_tired.png",
    },
    girl: {
      base: "assets/characters/girl/girl_base.png",
      love: "assets/characters/girl/girl_love.png",
    }
  };
  
  const ENDING_ART = {
    happy: "assets/bg/ending_happy.png",
    bad:   "assets/bg/ending_bad.png",
  };
  
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  
  const state = {
    day: 1,
    sec: 0,
    running: false,
    ended: false,
  
    // stats
    hunger: 80,   // 0~100 (높을수록 배부름)
    happy: 60,    // 0~100
    love: 50,     // 0~100 (엔딩 조건은 이것만)
    stress: 10,   // 0~100
    money: 20,    // 0+
  
    // talk control
    _lastTalkKey: "",
    _lastTalkAt: -9999,
    _talkCooldownSec: 6,   // 너무 자주 바뀌지 않게
  
    _tick: null,
  };
  
  const els = {
    boy: document.getElementById("boy"),
    girl: document.getElementById("girl"),
    speechText: document.getElementById("speech-text"),
    toast: document.getElementById("toast"),
  
    txtDay: document.getElementById("txt-day"),
    txtMoney: document.getElementById("txt-money"),
  
    txtHunger: document.getElementById("txt-hunger"),
    txtHappy: document.getElementById("txt-happy"),
    txtLove: document.getElementById("txt-love"),
    txtStress: document.getElementById("txt-stress"),
  
    barHunger: document.getElementById("bar-hunger"),
    barHappy: document.getElementById("bar-happy"),
    barLove: document.getElementById("bar-love"),
    barStress: document.getElementById("bar-stress"),
  
    reset: document.getElementById("btn-reset"),
  
    ending: document.getElementById("ending"),
    endingTitle: document.getElementById("ending-title"),
    endingDesc: document.getElementById("ending-desc"),
    endingArt: document.getElementById("ending-art"),
    endingReset: document.getElementById("ending-reset"),
  };
  
  function setActionsEnabled(enabled){
    document.querySelectorAll(".act").forEach(btn => {
      btn.disabled = !enabled;
    });
  }
  
  function setBoy(pose){
    els.boy.src = ASSETS.boy[pose] || ASSETS.boy.base;
  }
  function setGirl(pose){
    els.girl.src = ASSETS.girl[pose] || ASSETS.girl.base;
  }
  
  function toast(msg){
    els.toast.textContent = msg;
    els.toast.style.opacity = "1";
    clearTimeout(toast._t);
    toast._t = setTimeout(()=> (els.toast.style.opacity = "0"), 900);
  }
  
  function render(){
    els.txtDay.textContent = String(state.day);
    els.txtMoney.textContent = String(state.money);
  
    els.txtHunger.textContent = String(state.hunger);
    els.txtHappy.textContent = String(state.happy);
    els.txtLove.textContent = String(state.love);
    els.txtStress.textContent = String(state.stress);
  
    els.barHunger.style.width = `${state.hunger}%`;
    els.barHappy.style.width  = `${state.happy}%`;
    els.barLove.style.width   = `${state.love}%`;
    els.barStress.style.width = `${state.stress}%`;
  
    // colors
    els.barHunger.style.background = "var(--happy)"; // 초록(배부름)
    els.barHappy.style.background  = "var(--happy)";
    els.barLove.style.background   = "var(--love)";
    els.barStress.style.background = "var(--tired)"; // 노랑(스트레스)
  }
  
  /* ========= TALK (state-based, varied) ========= */
  
  const TALK = {
    hunger_low: [
      "배고파… 연복 밥줘~!",
      "배에서 꼬르륵 소리 나… 밥…!",
      "연복아 나 배고파… 같이 먹자!",
      "밥 안 먹으면 나 삐질 거야…!",
    ],
    hunger_critical: [
      "연복, 나 도시락 싸줘!",
      "나… 힘이 없어… 밥…",
      "연복… 밥… 제발…",
    ],
  
    stress_high: [
      "요즘 너무 바빠 보이는데… 괜찮아?",
      "뇽아치… 표정이 안 좋아. 쉬어도 돼.",
      "나랑 잠깐만 얘기할래…? 너무 까칠해졌어.",
    ],
    stress_critical: [
      "연복아… 나 무서워. 우리 괜찮은 거 맞지?",
      "이 분위기… 나 힘들어…",
    ],
  
    love_low: [
      "너 나한테 할말 있지 않아?",
      "뇽아치… 요즘 나한테 너무 무심해.",
      "나한테 관심 없어졌어…?",
      "곽인형. 나 할 말 있어.",
    ],
    love_mid: [
      "오늘 뭐 할까? 난 네가 좋으면 좋아!",
      "연복이랑 있으면 마음이 편해.",
      "연복치 뱃살 만질래.",
    ],
    love_high: [
      "연복아 사랑해!",
      "뇽아치이이이이~!!!!",
      "너랑 있으면 행복해…",
      "연보오오오오옥~!!!!!",
    ],
    love_max_near: [
      "연복! 우리, 결혼할까??",
      "연복치, 내 아를 낳아도!",
      "우리 아이는 무조건 딸이어야해.",
    ],
  
    happy_low: [
      "나… 요즘 좀 우울해.",
      "연복아… 나 기분이 안좋아…",
      "나 좀 안아주면 안 돼?",
    ],
    happy_high: [
      "오늘은 기분이 좋아! 우리 놀자!",
      "왠지 오늘 좋은 일이 생길 것 같아!",
    ],
  
    idle: [
      "오늘은 뭐 할까?",
      "연복아~ 나 여기 있어!",
      "흠… 심심해.",
      "우리 뭐 재밌는 거 하자!",
    ]
  };
  
  // talk selection with priority + cooldown
  function pickTalk(){
    // priority: hunger critical > hunger low > love very low > stress critical > stress high >
    // love near max > love high > happy low > happy high > love mid > idle
  
    const hungerKey = state.hunger <= 15 ? "hunger_critical" : state.hunger <= 30 ? "hunger_low" : null;
    if (hungerKey) return { key: hungerKey, text: rand(TALK[hungerKey]) };
  
    if (state.love <= 15) return { key: "love_low", text: rand(TALK.love_low) };
  
    if (state.stress >= 90) return { key: "stress_critical", text: rand(TALK.stress_critical) };
    if (state.stress >= 75) return { key: "stress_high", text: rand(TALK.stress_high) };
  
    if (state.love >= 92) return { key: "love_max_near", text: rand(TALK.love_max_near) };
    if (state.love >= 70) return { key: "love_high", text: rand(TALK.love_high) };
  
    if (state.happy <= 25) return { key: "happy_low", text: rand(TALK.happy_low) };
    if (state.happy >= 80) return { key: "happy_high", text: rand(TALK.happy_high) };
  
    if (state.love >= 35) return { key: "love_mid", text: rand(TALK.love_mid) };
  
    return { key: "idle", text: rand(TALK.idle) };
  }
  
  function applyTalk(force = false){
    const now = state.sec;
    const { key, text } = pickTalk();
  
    const cooled = (now - state._lastTalkAt) >= state._talkCooldownSec;
  
    // 같은 키가 계속 반복되는 것 방지: 쿨다운이 지나거나, force일 때만 바꿈
    if (!force && (!cooled || key === state._lastTalkKey)) return;
  
    state._lastTalkKey = key;
    state._lastTalkAt = now;
  
    els.speechText.textContent = text;
  
    // expression suggestions
    if (key.startsWith("love_") && (state.love >= 70)) setGirl("love");
    else setGirl("base");
  
    if (state.stress >= 75 || state.love <= 20) setBoy("sulk");
    else if (state.love >= 70) setBoy("happy");
    else setBoy("base");
  }
  
  /* ========= ENDING ========= */
  function endGame(type){
    state.ended = true;
    state.running = false;
    clearInterval(state._tick);
    setActionsEnabled(false);
  
    els.ending.classList.add("is-on");
    els.ending.setAttribute("aria-hidden", "false");
  
    if (type === "happy") {
      els.endingTitle.textContent = "해피엔딩 💍";
      els.endingDesc.textContent = "애정이 최고가 되었어!\n둘은 결혼을 약속했어.";
      els.endingArt.src = ENDING_ART.happy;
      els.endingArt.alt = "해피엔딩 일러스트";
      setGirl("love");
      setBoy("happy");
    } else {
      els.endingTitle.textContent = "배드엔딩 💔";
      els.endingDesc.textContent = "애정이 바닥을 쳤어…\n결국 헤어지고 말았어.";
      els.endingArt.src = ENDING_ART.bad;
      els.endingArt.alt = "배드엔딩 일러스트";
      setGirl("base");
      setBoy("sulk");
    }
  }
  
  function checkEnding(){
    if (state.love >= 100) endGame("happy");
    if (state.love <= 0) endGame("bad");
  }
  
  /* ========= SYSTEM TICK ========= */
  /**
   * 간접 영향 설계(베스트 시나리오)
   * - 배고픔이 낮으면: 행복이 서서히 하락 → 행복 낮음이 이어지면 애정도 하락
   * - 스트레스가 높으면: 행복 하락 + 애정 하락
   * - 행복이 매우 높으면: 애정이 아주 천천히 상승(관계가 잘 굴러감)
   * - 행복이 매우 낮으면: 애정이 아주 천천히 하락
   * - 배고픔은 20초마다 -1 (요청 반영)
   * - DAY는 60초마다 +1
   */
  function tick(){
    if (!state.running || state.ended) return;
  
    state.sec += 1;
  
    // day progression
    if (state.sec % 60 === 0) state.day += 1;
  
    // hunger decay
    if (state.sec % 20 === 0) state.hunger = clamp(state.hunger - 1, 0, 100);
  
    // stress natural ease (아주 약하게)
    if (state.stress > 0 && state.sec % 30 === 0) {
      state.stress = clamp(state.stress - 1, 0, 100);
    }
  
    // ---- indirect effects ----
  
    // hunger low -> happy down
    if (state.hunger <= 25 && state.sec % 20 === 0) {
      state.happy = clamp(state.happy - 1, 0, 100);
    }
    if (state.hunger <= 12 && state.sec % 10 === 0) {
      state.happy = clamp(state.happy - 1, 0, 100);
    }
  
    // high stress -> happy down + love down
    if (state.stress >= 75 && state.sec % 15 === 0) {
      state.happy = clamp(state.happy - 1, 0, 100);
    }
    if (state.stress >= 90 && state.sec % 15 === 0) {
      state.love = clamp(state.love - 1, 0, 100);
    }
  
    // happy very low -> love down slowly
    if (state.happy <= 20 && state.sec % 20 === 0) {
      state.love = clamp(state.love - 1, 0, 100);
    }
  
    // happy very high & stress not high -> love up slowly
    if (state.happy >= 85 && state.stress <= 45 && state.sec % 30 === 0) {
      state.love = clamp(state.love + 1, 0, 100);
    }
  
    // love low -> happy down slightly (관계 분위기 영향)
    if (state.love <= 20 && state.sec % 20 === 0) {
      state.happy = clamp(state.happy - 1, 0, 100);
    }
  
    // keep within bounds
    state.hunger = clamp(state.hunger, 0, 100);
    state.happy  = clamp(state.happy, 0, 100);
    state.love   = clamp(state.love, 0, 100);
    state.stress = clamp(state.stress, 0, 100);
  
    render();
    applyTalk(false);
    checkEnding();
  }
  
  /* ========= ACTIONS ========= */
  const COST = {
    meal: 5,
    date: 12,
    gift: 20,
    work: 0,
    rest: 0,
    scratch: 0,
  };
  
  function canPay(action){
    const c = COST[action] ?? 0;
    return state.money >= c;
  }
  function pay(action){
    const c = COST[action] ?? 0;
    state.money = Math.max(0, state.money - c);
  }
  
  function actMeal(){
    if (!canPay("meal")) return toast("돈이 부족해… (밥 비용 필요)");
    pay("meal");
    state.hunger = clamp(state.hunger + 20, 0, 100);
    state.happy  = clamp(state.happy + 4, 0, 100);
    state.stress = clamp(state.stress - 3, 0, 100);
    // 밥 챙겨주는 건 애정에 소폭 +
    state.love   = clamp(state.love + 1, 0, 100);
    toast("밥 먹자! 🍚");
    applyTalk(true);
  }
  
  function actDate(){
    if (!canPay("date")) return toast("돈이 부족해… (데이트 비용 필요)");
    pay("date");
    state.love   = clamp(state.love + 8, 0, 100);
    state.happy  = clamp(state.happy + 6, 0, 100);
    state.stress = clamp(state.stress - 12, 0, 100);
    // 놀면 배고픔 살짝 감소(선택)
    state.hunger = clamp(state.hunger - 2, 0, 100);
    toast("데이트 완료! 💕");
    applyTalk(true);
  }
  
  function actGift(){
    if (!canPay("gift")) return toast("돈이 부족해… (선물 비용 필요)");
    pay("gift");
    state.love   = clamp(state.love + 14, 0, 100);
    state.happy  = clamp(state.happy + 4, 0, 100);
    state.stress = clamp(state.stress - 3, 0, 100);
    toast("선물 성공! 🎁");
    applyTalk(true);
  }
  
  function actWork(){
    const earn = 10;
    state.money += earn;
    state.stress = clamp(state.stress + 12, 0, 100);
    state.happy  = clamp(state.happy - 2, 0, 100);
    state.hunger = clamp(state.hunger - 2, 0, 100);
  
    // 너무 자주 일만 하면 서운함(간접이 아니라 직접이지만, -1은 작게)
    state.love   = clamp(state.love - 1, 0, 100);
  
    toast(`일해서 +${earn}원 💼`);
    applyTalk(true);
  }
  
  function actRest(){
    state.stress = clamp(state.stress - 14, 0, 100);
    state.happy  = clamp(state.happy + 3, 0, 100);
    state.hunger = clamp(state.hunger - 1, 0, 100);
    toast("휴식으로 회복! 😴");
    applyTalk(true);
  }
  
  function actScratch(){
    state.stress = clamp(state.stress - 8, 0, 100);
    state.happy  = clamp(state.happy + 2, 0, 100);
    state.love   = clamp(state.love + 3, 0, 100);
    toast("등긁기 완료! 👍");
    applyTalk(true);
  }
  
  function handleAction(action){
    if (!state.running || state.ended) return;
  
    switch(action){
      case "meal":    actMeal(); break;
      case "date":    actDate(); break;
      case "gift":    actGift(); break;
      case "work":    actWork(); break;
      case "rest":    actRest(); break;
      case "scratch": actScratch(); break;
      default: break;
    }
  
    render();
    checkEnding();
  }
  
  function resetGame(){
    clearInterval(state._tick);
  
    state.day = 1;
    state.sec = 0;
    state.running = true;
    state.ended = false;
  
    state.hunger = 80;
    state.happy = 60;
    state.love = 50;
    state.stress = 10;
    state.money = 20;
  
    state._lastTalkKey = "";
    state._lastTalkAt = -9999;
  
    els.ending.classList.remove("is-on");
    els.ending.setAttribute("aria-hidden", "true");
    els.endingArt.src = "";
    els.endingArt.alt = "";
  
    setActionsEnabled(true);
    setBoy("base");
    setGirl("base");
  
    render();
    applyTalk(true);
  
    state._tick = setInterval(tick, 1000);
  }
  
  document.querySelectorAll(".act").forEach(btn => {
    btn.addEventListener("click", () => handleAction(btn.dataset.action));
  });
  els.reset.addEventListener("click", resetGame);
  els.endingReset.addEventListener("click", resetGame);
  
  // start
  resetGame();
  