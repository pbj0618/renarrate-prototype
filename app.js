/* HUFS Contents 영어 학습 개선 프로토타입 (Re:Narrate)
   의존성 없는 바닐라 JS. 해시 라우팅: #/home, #/unit, #/s1, #/s1/q/0, #/s2/0, #/s3, #/s3/result, #/done/s1, #/report, #/words */

(() => {
  const $view = document.getElementById("view");
  const $sheetLayer = document.getElementById("sheetLayer");
  const $sheet = document.getElementById("sheet");
  const $toast = document.getElementById("toast");

  /* ---------------- 아이콘 ---------------- */
  const svg = (p, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
  const I = {
    back: svg('<path d="M15 18l-6-6 6-6"/>'),
    chev: svg('<path d="M9 18l6-6-6-6"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'),
    close: svg('<path d="M18 6L6 18M6 6l12 12"/>'),
    play: svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>'),
    pause: svg('<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>'),
    stop: svg('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>'),
    speaker: svg('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>'),
    spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
    home: svg('<path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z"/>'),
    book: svg('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M9 7h6"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    shield: svg('<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),
    trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    send: svg('<path d="M4 12l16-8-6 16-2.5-6.5z"/>'),
    bulb: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>'),
  };

  /* ---------------- 상태 ---------------- */
  const KEY = "renarrate-proto-v2"; // 콘텐츠가 바뀌면 버전을 올려 예전 기록과 섞이지 않게 한다
  const fresh = () => ({
    onboarded: false,       // 처음 열 때 시작 안내(#/start)를 봤는지
    resumeSent: 0,          // 마지막으로 들은 다음 문장 ('이어서 학습하기')
    s1: { done: false, answers: [null, null, null] },
    s2: { done: false, scores: [null, null, null] },
    s3: { done: false, text: "", score: null, usedSample: false },
    words: [],
    remind: true,
    spentMs: 0,
    // MY 설정
    goal: 20,        // 하루 목표(분)
    textSize: 0,     // 지문 글자 크기 0 보통 · 1 크게 · 2 아주 크게
    rate: 1,         // 기본 재생 속도
    contrast: false, // 명도 대비 높이기
  });
  let S;
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { S = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  // 학습 시간 측정 (세션 화면에 머문 시간)
  let sessionClock = null;
  const clockOn = () => { if (!sessionClock) sessionClock = Date.now(); };
  const clockOff = () => { if (sessionClock) { S.spentMs += Date.now() - sessionClock; sessionClock = null; save(); } };

  const doneCount = () => ["s1", "s2", "s3"].filter((k) => S[k].done).length;
  const nextSession = () => ["s1", "s2", "s3"].find((k) => !S[k].done) || null;
  const quizRight = () => S.s1.answers.filter((a, i) => a === QUIZ[i].answer).length;
  const speakAvg = () => { const v = S.s2.scores.filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };

  /* ---------------- 공통 UI ---------------- */
  // 화면에 딸린 지연 작업. 화면을 벗어나면 render()에서 모두 취소한다.
  let pending = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); pending.push(id); return id; };
  const cancelPending = () => { pending.forEach(clearTimeout); pending = []; };
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollMode = () => (calm() ? "auto" : "smooth");
  // 의미 있는 순간에만 짧은 진동(안드로이드). 정답·오답·저장·녹음 시작/결과
  const buzz = (p) => navigator.vibrate && navigator.vibrate(p);

  let toastTimer;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.remove("is-on"), 2200);
  }

  /* ---------------- 바텀시트 ----------------
     올라온 길로 내려가며, 손잡이를 잡아 끌어내릴 수 있다. */
  const $scrim = $sheetLayer.querySelector(".sheet-scrim");
  let sheetTimer, sheetReturn = null, drag = null;
  function openSheet(html, onMount) {
    clearTimeout(sheetTimer);
    if (!$sheetLayer.classList.contains("is-open")) sheetReturn = document.activeElement;
    $sheet.innerHTML = `<div class="grab" aria-hidden="true"></div>${html}`;
    $sheetLayer.hidden = false;
    $view.inert = true; // 시트 뒤 화면으로 포커스가 가지 않게
    $sheet.offsetHeight; // 닫힌 위치를 먼저 그려야 올라오는 전환이 생긴다
    $sheetLayer.classList.add("is-open");
    onMount && onMount($sheet);
    const f = $sheet.querySelector("button, input");
    f && f.focus({ preventScroll: true });
  }
  function removeSheet() {
    $sheet.style.transitionDuration = "";
    $sheetLayer.hidden = true;
    $sheet.innerHTML = "";
  }
  function closeSheet(instant = false) {
    if ($sheetLayer.hidden) return;
    clearTimeout(sheetTimer);
    drag = null;
    $sheetLayer.classList.remove("is-open", "is-dragging");
    $sheet.style.transform = $scrim.style.opacity = "";
    $view.inert = false;
    if (!instant && sheetReturn && sheetReturn.isConnected) sheetReturn.focus({ preventScroll: true });
    if (instant) removeSheet();
    else sheetTimer = setTimeout(removeSheet, 350);
  }
  $sheetLayer.addEventListener("click", (e) => { if (e.target.closest("[data-close-sheet]")) closeSheet(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  $sheet.addEventListener("pointerdown", (e) => {
    if (drag || e.button !== 0 || e.target.closest("button, input, .sheet-scroll, .chips")) return;
    // 움직이는 중에 잡아도 지금 보이는 위치에서 이어간다
    const base = new DOMMatrix(getComputedStyle($sheet).transform).m42;
    drag = { id: e.pointerId, start: e.clientY - base, dy: base, trail: [[e.timeStamp, e.clientY]] };
    $sheet.setPointerCapture(e.pointerId);
    $sheetLayer.classList.add("is-dragging");
    $sheet.style.transform = `translateY(${base}px)`;
  });
  $sheet.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const h = $sheet.offsetHeight;
    let dy = e.clientY - drag.start;
    if (dy < 0) dy = -((-dy * h * 0.55) / (h + 0.55 * -dy)); // 위쪽 끝은 고무줄처럼 저항
    drag.dy = dy;
    drag.trail.push([e.timeStamp, e.clientY]);
    while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 100) drag.trail.shift();
    $sheet.style.transform = `translateY(${dy}px)`;
    $scrim.style.opacity = 1 - Math.max(0, dy) / h;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [t0, y0] = drag.trail[0];
    const v = e.type === "pointerup" && e.timeStamp > t0 ? ((e.clientY - y0) / (e.timeStamp - t0)) * 1000 : 0;
    const projected = drag.dy + (v / 1000) * (0.998 / (1 - 0.998)); // 던진 힘까지 본 도착 지점
    const drag_dy = drag.dy;
    drag = null;
    if (projected > $sheet.offsetHeight / 2) {
      // 손을 뗀 속도 그대로 이어서 내려가도록 남은 거리/속도로 시간을 맞춘다
      if (v > 0) $sheet.style.transitionDuration = Math.min(0.35, Math.max(0.12, ($sheet.offsetHeight - drag_dy) / v)) + "s";
      return closeSheet();
    }
    $sheetLayer.classList.remove("is-dragging");
    $sheet.style.transform = $scrim.style.opacity = "";
  };
  $sheet.addEventListener("pointerup", endDrag);
  $sheet.addEventListener("pointercancel", endDrag);

  // iOS Safari는 touchstart 리스너가 있어야 :active 눌림 표시를 보여준다
  document.addEventListener("touchstart", () => {}, { passive: true });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const go = (h) => { location.hash = h; };

  const bar = (title, backTo, right = '<span class="bar-spacer"></span>') => `
    <header class="bar">
      <button class="icon-btn" data-act="nav" data-to="${backTo}" aria-label="뒤로">${I.back}</button>
      <h1 class="bar-title">${title}</h1>
      ${right}
    </header>`;
  const progress = (pct, label) => `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><p class="step-label">${label}</p>`;
  const tabs = (cur) => `
    <nav class="tabs" aria-label="주 메뉴">
      <button class="tab" data-act="nav" data-to="#/home" ${cur === "home" ? 'aria-current="page"' : ""}>${I.home}홈</button>
      <button class="tab" data-act="nav" data-to="#/words" ${cur === "words" ? 'aria-current="page"' : ""}>${I.book}단어장</button>
      <button class="tab" data-act="nav" data-to="#/record" ${cur === "record" ? 'aria-current="page"' : ""}>${I.chart}학습 기록</button>
      <button class="tab" data-act="nav" data-to="#/me" ${cur === "me" ? 'aria-current="page"' : ""}>${I.user}MY</button>
    </nav>`;
  const aiTag = (t) => `<span class="ai-tag">${I.spark}${t}</span>`;

  /* ---------------- 음성 (TTS) ----------------
     브라우저 내장 음성합성을 사용. 음성이 없는 환경이면 타이머로 하이라이트만 진행. */
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  let voice = null;
  function pickVoice() {
    if (!synth) return null;
    const vs = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    voice = vs.find((v) => /en[-_]US/i.test(v.lang) && /Google|Samantha|Aria|Jenny|Natural/i.test(v.name)) || vs.find((v) => /en[-_]US/i.test(v.lang)) || vs[0] || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }

  let speakToken = 0;
  function stopSpeech() { speakToken++; if (synth) synth.cancel(); }
  // text를 읽고 끝나면 onEnd 호출. onWord(charIndex)는 단어 경계 이벤트(지원 브라우저만).
  function speak(text, { rate = 1, onEnd, onWord } = {}) {
    stopSpeech();
    const my = ++speakToken;
    const finish = () => { if (my === speakToken) onEnd && onEnd(); };
    const fallback = () => setTimeout(finish, (text.split(/\s+/).length * 330) / rate + 300);
    if (!synth || !voice) { fallback(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = rate;
    let started = false;
    u.onstart = () => { started = true; };
    u.onboundary = (e) => { if (my === speakToken && e.name === "word" && onWord) onWord(e.charIndex); };
    u.onend = finish;
    u.onerror = () => { if (!started) fallback(); };
    synth.speak(u);
    setTimeout(() => { if (!started && my === speakToken) { synth.cancel(); fallback(); } }, 1500);
  }

  /* ---------------- 단어 쪼개기 ---------------- */
  function tokenize(sentence, cls = "") {
    let out = "";
    const re = /[A-Za-z]+(?:'[A-Za-z]+)?/g;
    let last = 0, m;
    while ((m = re.exec(sentence))) {
      out += esc(sentence.slice(last, m.index));
      const w = m[0].toLowerCase();
      const g = GLOSSARY[w] ? " has-gloss" : "";
      const saved = S.words.includes(w) ? " is-saved" : "";
      out += `<span class="w${g}${saved} ${cls}" data-w="${w}" data-at="${m.index}">${esc(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + esc(sentence.slice(last));
  }

  /* ---------------- 단어 시트 ---------------- */
  function openWord(w) {
    const g = GLOSSARY[w];
    if (!g) return;
    const saved = () => S.words.includes(w);
    const label = w === "aside" ? "set aside" : w;
    openSheet(`
      <div class="sheet-scroll">
        <div class="word-h"><h3>${label}</h3><span class="word-pos">${g.pos}</span></div>
        <p class="word-ipa">${g.ipa}</p>
        <p class="word-ko">${g.ko}</p>
        <div class="word-ex"><p class="en">${g.ex}</p><p class="ko">${g.exKo}</p></div>
        ${aiTag("AI가 지문 맥락에 맞춰 고른 뜻과 예문")}
      </div>
      <div class="sheet-foot">
        <button class="btn btn-ghost" data-s="say">${I.speaker}발음 듣기</button>
        <button class="btn btn-primary ${saved() ? "is-saved" : ""}" data-s="save">${saved() ? I.check + "저장됨" : "단어장에 저장"}</button>
      </div>`, (el) => {
      el.querySelector('[data-s="say"]').onclick = () => speak(label, { rate: 0.85 });
      const b = el.querySelector('[data-s="save"]');
      b.onclick = () => {
        if (saved()) { S.words = S.words.filter((x) => x !== w); toast(`'${label}'을(를) 단어장에서 뺐어요`); }
        else { S.words.push(w); toast(`'${label}'을(를) 단어장에 저장했어요`); }
        save(); buzz(10);
        b.classList.toggle("is-saved", saved());
        b.innerHTML = saved() ? I.check + "저장됨" : "단어장에 저장";
        document.querySelectorAll(`.w[data-w="${w}"]`).forEach((n) => n.classList.toggle("is-saved", saved()));
      };
    });
  }

  /* ---------------- AI 튜터 시트 ---------------- */
  function openTutor() {
    const asked = new Set();
    openSheet(`
      <div class="tutor-h">${I.spark}<h3>AI 튜터</h3></div>
      <p class="tutor-sub">지금 읽는 지문을 바탕으로 답해요</p>
      <div class="sheet-scroll"><div class="chat" id="chat">
        <div class="msg ai">어떤 게 궁금한가요? 아래 질문을 누르거나 직접 물어보세요.</div>
      </div></div>
      <div class="chips" id="chips">${TUTOR.map((t, i) => `<button class="chip" data-i="${i}">${t.q}</button>`).join("")}</div>
      <form class="tutor-input" id="tform"><input id="tin" placeholder="지문에 대해 물어보세요" aria-label="질문 입력"><button class="icon-btn" aria-label="보내기">${I.send}</button></form>
    `, (el) => {
      const chat = el.querySelector("#chat");
      const scroller = el.querySelector(".sheet-scroll");
      const ask = (q, a) => {
        chat.insertAdjacentHTML("beforeend", `<div class="msg me">${esc(q)}</div><div class="msg ai typing">답변을 쓰고 있어요…</div>`);
        scroller.scrollTop = scroller.scrollHeight;
        setTimeout(() => {
          const t = chat.querySelector(".typing");
          t.classList.remove("typing");
          t.textContent = a;
          scroller.scrollTop = scroller.scrollHeight;
        }, 800);
      };
      el.querySelector("#chips").onclick = (e) => {
        const c = e.target.closest(".chip");
        if (!c || asked.has(c.dataset.i)) return;
        asked.add(c.dataset.i); c.disabled = true;
        const t = TUTOR[+c.dataset.i];
        ask(t.q, t.a);
      };
      el.querySelector("#tform").onsubmit = (e) => {
        e.preventDefault();
        const v = el.querySelector("#tin").value.trim();
        if (!v) return;
        el.querySelector("#tin").value = "";
        ask(v, "프로토타입에서는 위의 추천 질문에만 답할 수 있어요. 실제 서비스에서는 지문과 학습 기록을 바탕으로 자유롭게 답해요.");
      };
    });
  }

  /* =========================================================
     화면들
     ========================================================= */
  const R = {};
  let acts = {};

  /* ---------- 홈 ---------- */
  R.home = () => {
    const nx = nextSession();
    const pct = Math.round((doneCount() / 3) * 100);
    let meta, quote, cta, to;
    if (nx === "s1") {
      meta = S.resumeSent ? `Session 1 Listen &amp; Read 진행 중, ${PASSAGE.length}문장 중 ${S.resumeSent + 1}번째` : "첫 순서: Session 1 Listen &amp; Read";
      quote = `<mark>${esc(PASSAGE[S.resumeSent])}</mark>`;
      cta = S.resumeSent ? "이어서 학습하기" : "학습 시작하기"; to = "#/s1";
    } else if (nx === "s2") {
      meta = "다음 순서: Session 2 Shadow &amp; Speak";
      quote = `<mark>${esc(SHADOW[0].text)}</mark>`;
      cta = "말하기 시작하기"; to = "#/s2/0";
    } else if (nx === "s3") {
      meta = "다음 순서: Session 3 Write &amp; Review";
      quote = esc(WRITING.prompt);
      cta = "쓰기 시작하기"; to = "#/s3";
    } else {
      meta = `${UNIT.code}을 모두 마쳤어요`;
      quote = `<mark>${esc(PASSAGE[6])}</mark>`;
      cta = "결과 리포트 보기"; to = "#/report";
    }
    $view.innerHTML = `
      <div class="screen">
        <div class="home-top">
          <p class="wordmark"><span class="motif" aria-hidden="true"></span>HUFS Contents</p>
          <span class="sso">${I.shield}포털 계정으로 자동 로그인</span>
        </div>
        <div class="scroll">
          <button class="lang" data-act="demoLang" aria-label="학습 언어 바꾸기, 지금은 English">학습 언어 <b>English</b>${I.back}</button>
          <h1 class="greet">오늘은 ${S.goal}분만<br>${doneCount() || S.resumeSent ? "이어서" : "같이 시작해"} 볼까요?</h1>
          <section class="resume" aria-label="이어서 학습하기">
            <p class="resume-meta">${UNIT.code} ${UNIT.title}<br>${meta}</p>
            <p class="resume-quote">${quote}</p>
            <div class="resume-foot">
              <div class="resume-bar"><i style="width:${Math.max(pct, 8)}%"></i></div>
              <span class="resume-pct">${doneCount()}/3 세션</span>
            </div>
            <button class="btn" data-act="nav" data-to="${to}">${cta}</button>
          </section>

          <div class="section-h"><h2>${UNIT.course}</h2><span>다운로드 없이 바로 학습</span></div>
          <div>
            <button class="unit-row" data-act="nav" data-to="#/unit"><span class="unit-badge">1</span>
              <span class="unit-info"><strong>Unit 1. ${UNIT.title}</strong><span>세션 3개, 약 ${UNIT.minutes}분</span></span><span class="unit-state">${pct}%</span></button>
            ${NEXT_UNITS.slice(0, 3).map((name, i) => {
              const open = i === 0 && doneCount() === 3;
              return `<button class="unit-row ${open ? "" : "is-locked"}" data-act="demoOnly"><span class="unit-badge">${open ? i + 2 : I.lock}</span>
              <span class="unit-info"><strong>Unit ${i + 2}. ${name}</strong><span>${open ? "새로 열렸어요" : `Unit ${i + 1}을 마치면 열려요`}</span></span></button>`;
            }).join("")}
          </div>
        </div>
        ${tabs("home")}
      </div>`;
    acts.demoOnly = () => toast(`프로토타입에서는 ${UNIT.code}만 체험할 수 있어요`);
    acts.demoLang = () => toast("프로토타입에서는 English만 체험할 수 있어요");
  };

  // 브라우저 기본 확인창(confirm) 대신 앱 안의 시트로 묻는다. 내장 브라우저·웹뷰에서도 동작한다.
  function askReset() {
    openSheet(`
      <div class="sheet-scroll"><h3 class="confirm-h">학습 기록을 지울까요?</h3>
        <p class="confirm-p">세션 진행, 확인 문제 답, 저장한 단어가 모두 지워지고 처음 상태로 돌아가요.</p></div>
      <div class="sheet-foot">
        <button class="btn btn-ghost" data-close-sheet>취소</button>
        <button class="btn btn-danger" data-s="reset">기록 지우기</button>
      </div>`, (el) => {
      el.querySelector('[data-s="reset"]').onclick = () => { localStorage.removeItem(KEY); S = fresh(); applyPrefs(); go("#/start"); toast("처음 상태로 돌렸어요"); };
    });
  };

  /* ---------- 유닛 ---------- */
  R.unit = () => {
    const nx = nextSession();
    const all = doneCount() === 3;
    const stops = UNIT.sessions.map((s, i) => {
      const st = S[s.id].done ? "is-done" : s.id === nx ? "is-current" : "";
      const to = s.id === "s2" ? "#/s2/0" : `#/${s.id}`;
      return `<li class="${st}"><button class="stop" data-act="nav" data-to="${to}">
        <span class="stop-dot">${S[s.id].done ? I.check : i + 1}</span>
        <span class="stop-body"><span class="stop-skill">${s.skill}</span><span class="stop-title">${s.title}</span><span class="stop-desc">${s.desc}</span></span>
        <span class="stop-min">${s.minutes}분</span></button></li>`;
    }).join("");
    $view.innerHTML = `
      <div class="screen">
        ${bar("", "#/home")}
        <div class="scroll">
          <div class="unit-head">
            <p class="unit-code">${UNIT.course}, ${UNIT.code}</p>
            <h1 class="unit-title">${UNIT.title}</h1>
            <p class="unit-ko">${UNIT.titleKo}</p>
          </div>
          <div class="facts"><span class="fact">세션 3개</span><span class="fact">약 ${UNIT.minutes}분</span><span class="fact">듣기, 읽기, 말하기, 쓰기</span></div>
          <ol class="path">${stops}
            <li class="${all ? "is-current" : "is-locked"}"><button class="stop" data-act="nav" data-to="#/report" ${all ? "" : "disabled"}>
              <span class="stop-dot">${all ? I.chart : I.lock}</span>
              <span class="stop-body"><span class="stop-skill">마무리</span><span class="stop-title">결과 리포트</span><span class="stop-desc">${all ? "세션별 성취와 다음 복습 계획을 확인해요" : "세션 3개를 마치면 열려요"}</span></span></button></li>
          </ol>
        </div>
        <div class="dock"><button class="btn btn-primary" data-act="nav" data-to="${nx === "s2" ? "#/s2/0" : nx ? "#/" + nx : "#/report"}">${nx ? `Session ${nx[1]} ${S.s1.done || nx !== "s1" ? "시작하기" : "이어서 학습하기"}` : "결과 리포트 보기"}</button></div>
      </div>`;
  };

  /* ---------- 세션 1: 듣고 읽기 ---------- */
  let reading = { playing: false, idx: 0, rate: 1 };
  R.s1 = () => {
    clockOn();
    reading.idx = S.s1.done ? 0 : S.resumeSent;
    reading.playing = false;
    const sents = PASSAGE.map((t, i) => `${PARA_STARTS.includes(i) ? '<span class="para-gap" aria-hidden="true"></span>' : i ? " " : ""}<span class="sent ${i < reading.idx ? "is-read" : ""}" data-i="${i}">${tokenize(t)}</span>`).join("");
    $view.innerHTML = `
      <div class="screen">
        ${bar("Session 1", "#/unit", `<button class="tutor-pill" data-act="tutor">${I.spark}AI 튜터</button>`)}
        ${progress(50, "1단계 지문 듣고 읽기, 다음은 확인 문제 3개")}
        <div class="scroll" id="readScroll">
          <div class="reader-head"><h2>${PASSAGE_TITLE}</h2><span class="src-tag">${I.book}HUFS Contents 원문</span></div>
          <p class="passage" id="passage">${sents}</p>
          <p class="hint-line"><i></i>점선 단어를 누르면 AI가 뜻과 예문을 알려줘요</p>
          <p class="hint-line">문장을 누르면 그 문장부터 다시 들어요</p>
        </div>
        <div class="player">
          <div class="player-row">
            <button class="play" id="playBtn" data-act="toggle" aria-label="재생">${I.play}</button>
            <div class="player-info"><strong id="pInfo">${reading.idx > 0 ? `${reading.idx + 1}번째 문장부터 이어 듣기` : "지문 읽어주기"}</strong><span id="pSub">문장 ${reading.idx + 1} / ${PASSAGE.length}</span></div>
            <div class="speed" role="group" aria-label="재생 속도">
              ${[0.8, 1, 1.2].map((r) => `<button data-act="rate" data-r="${r}" aria-pressed="${r === reading.rate}">${r}x</button>`).join("")}
            </div>
          </div>
          <div class="player-next"><button class="btn btn-primary" data-act="nav" data-to="#/s1/q/0">확인 문제 풀기</button></div>
        </div>
      </div>`;

    const $p = document.getElementById("passage");
    const $btn = document.getElementById("playBtn");
    const $info = document.getElementById("pInfo");
    const $sub = document.getElementById("pSub");

    const paint = () => {
      $p.querySelectorAll(".sent").forEach((n) => {
        const i = +n.dataset.i;
        n.classList.toggle("is-reading", reading.playing && i === reading.idx);
        n.classList.toggle("is-read", i < reading.idx);
      });
      $btn.innerHTML = reading.playing ? I.pause : I.play;
      $btn.setAttribute("aria-label", reading.playing ? "일시정지" : "재생");
      $sub.textContent = `문장 ${Math.min(reading.idx + 1, PASSAGE.length)} / ${PASSAGE.length}`;
    };
    const playFrom = (i) => {
      reading.idx = i; reading.playing = true;
      $info.textContent = "읽는 중";
      paint();
      const cur = $p.querySelector(`.sent[data-i="${i}"]`);
      cur.scrollIntoView({ block: "center", behavior: scrollMode() });
      speak(PASSAGE[i], {
        rate: reading.rate,
        onWord: (at) => {
          cur.querySelectorAll(".w").forEach((w) => w.classList.toggle("is-word", +w.dataset.at === at));
        },
        onEnd: () => {
          cur.querySelectorAll(".is-word").forEach((w) => w.classList.remove("is-word"));
          S.resumeSent = Math.min(i + 1, PASSAGE.length - 1); save();
          if (!reading.playing) return;
          if (i + 1 < PASSAGE.length) playFrom(i + 1);
          else { reading.playing = false; reading.idx = PASSAGE.length; paint(); $info.textContent = "다 들었어요. 확인 문제를 풀어 보세요"; }
        },
      });
    };
    const pause = () => { reading.playing = false; stopSpeech(); $p.querySelectorAll(".is-word").forEach((w) => w.classList.remove("is-word")); $info.textContent = "일시정지"; paint(); };

    acts.toggle = () => (reading.playing ? pause() : playFrom(reading.idx >= PASSAGE.length ? 0 : reading.idx));
    acts.rate = (el) => {
      reading.rate = +el.dataset.r;
      document.querySelectorAll('[data-act="rate"]').forEach((b) => b.setAttribute("aria-pressed", b === el));
      if (reading.playing) playFrom(reading.idx);
    };
    acts.tutor = () => { if (reading.playing) pause(); openTutor(); };
    $p.addEventListener("click", (e) => {
      const w = e.target.closest(".w.has-gloss");
      if (w) { if (reading.playing) pause(); openWord(w.dataset.w); return; }
      const s = e.target.closest(".sent");
      if (s) playFrom(+s.dataset.i);
    });
  };

  /* ---------- 세션 1: 확인 문제 ---------- */
  R.quiz = (n) => {
    clockOn();
    n = Math.max(0, Math.min(QUIZ.length - 1, n | 0));
    const q = QUIZ[n];
    const picked = S.s1.answers[n];
    const answered = picked != null;
    const right = picked === q.answer;
    const opts = q.options.map((o, i) => {
      let cls = "";
      if (answered) { if (i === q.answer) cls = "is-right"; else if (i === picked) cls = "is-wrong"; }
      return `<button class="opt ${cls}" data-act="pick" data-i="${i}" ${answered ? "disabled" : ""}><span class="opt-key">${"ABC"[i]}</span>${esc(o)}</button>`;
    }).join("");
    const last = n === QUIZ.length - 1;
    $view.innerHTML = `
      <div class="screen">
        ${bar("Session 1", n === 0 ? "#/s1" : `#/s1/q/${n - 1}`)}
        ${progress(50 + Math.round(((n + (answered ? 1 : 0)) / QUIZ.length) * 50), `2단계 확인 문제 ${n + 1} / ${QUIZ.length}`)}
        <div class="scroll">
          <p class="q-num">Question ${n + 1}</p>
          <h2 class="q-text">${esc(q.q)}</h2>
          <div class="options">${opts}</div>
          ${answered ? `
          <div class="explain">
            <p class="explain-h">${I.spark}${right ? "정답이에요" : "AI 해설"}</p>
            <p>${q.why}</p>
            <blockquote>${esc(PASSAGE[q.ref])}</blockquote>
            <button class="link-btn" data-act="hear" style="margin-top:6px">${"이 문장 다시 듣기"}</button>
          </div>` : ""}
        </div>
        <div class="dock">
          <button class="btn btn-primary" data-act="next" ${answered ? "" : "disabled"}>${last ? "Session 1 마치기" : "다음 문제"}</button>
        </div>
      </div>`;
    acts.pick = (el) => {
      S.s1.answers[n] = +el.dataset.i; save(); R.quiz(n);
      buzz(+el.dataset.i === q.answer ? 12 : [18, 60, 18]);
      const ex = document.querySelector(".explain");
      ex && later(() => ex.scrollIntoView({ behavior: scrollMode(), block: "nearest" }), 60);
    };
    acts.hear = () => speak(PASSAGE[q.ref], { rate: reading.rate });
    acts.next = () => {
      if (!last) return go(`#/s1/q/${n + 1}`);
      S.s1.done = true; S.resumeSent = 0; save(); go("#/done/s1");
    };
  };

  /* ---------- 세션 2: 따라 말하기 ---------- */
  R.s2 = (n) => {
    clockOn();
    n = Math.max(0, Math.min(SHADOW.length - 1, n | 0));
    const item = SHADOW[n];
    let phase = S.s2.scores[n] != null ? "result" : "idle";
    let recTimer;

    const words = (colored) => {
      const re = /[A-Za-z]+(?:'[A-Za-z]+)?/g;
      let out = "", last = 0, m;
      while ((m = re.exec(item.text))) {
        out += esc(item.text.slice(last, m.index));
        const k = m[0].toLowerCase();
        const c = colored ? item.words[k] || "good" : "";
        out += `<span class="w ${c}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
      }
      return out + esc(item.text.slice(last));
    };

    const draw = () => {
      const score = S.s2.scores[n];
      const head = score >= 90 ? "원어민에 가까워요" : score >= 80 ? "잘했어요" : "한 단어만 더 다듬어 봐요";
      let zone = "";
      if (phase === "idle") zone = `<div class="mic-zone"><button class="mic" data-act="rec" aria-label="녹음 시작">${I.mic}</button><p class="mic-label">버튼을 누르고 문장을 소리 내 읽어 보세요</p></div>`;
      if (phase === "rec") zone = `<div class="mic-zone"><button class="mic is-rec" data-act="stopRec" aria-label="녹음 끝내기">${I.stop}</button><div class="wave" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="animation-delay:${(i * 73) % 600}ms"></i>`).join("")}</div><p class="mic-label">듣고 있어요. 다 읽으면 버튼을 다시 누르세요</p></div>`;
      if (phase === "analyzing") zone = `<div class="analyzing"><div class="spinner"></div>AI가 발음과 억양을 분석하고 있어요</div>`;
      if (phase === "result") zone = `
        <section class="fb" aria-label="발음 피드백">
          <div class="fb-top">
            <div class="ring" style="--v:${score};--c:${score >= 85 ? "var(--good)" : "var(--warn)"}"><span>${score}</span></div>
            <div><h3>${head}</h3><p>발음 정확도, 강세, 속도를 함께 본 점수예요</p></div>
          </div>
          <p class="legend"><span><b style="background:var(--good)"></b>정확</span><span><b style="background:var(--warn)"></b>조금 어색</span><span><b style="background:var(--fix)"></b>다시 연습</span></p>
          <p class="fb-tip">${I.bulb}<span>${item.tip}</span></p>
        </section>`;

      $view.innerHTML = `
        <div class="screen">
          ${bar("Session 2", n === 0 ? "#/unit" : `#/s2/${n - 1}`)}
          ${progress(Math.round(((n + (phase === "result" ? 1 : 0)) / SHADOW.length) * 100), `따라 말하기 ${n + 1} / ${SHADOW.length}`)}
          <div class="scroll">
            <section class="shadow-card">
              <p class="label">원어민 음성을 듣고 똑같이 따라 말해 보세요</p>
              <p class="shadow-text">${words(phase === "result")}</p>
              <button class="listen-btn" data-act="listen">${I.speaker}원어민 음성 듣기</button>
              <button class="listen-btn" data-act="slow" style="margin-left:6px">0.7x 천천히</button>
            </section>
            ${zone}
            <p class="demo-note">프로토타입에서는 실제 음성 인식 대신 미리 만든 예시 점수와 피드백을 보여줘요.</p>
          </div>
          ${phase === "result" ? `<div class="dock"><button class="btn btn-ghost" data-act="again">다시 말하기</button><button class="btn btn-primary" data-act="next">${n === SHADOW.length - 1 ? "Session 2 마치기" : "다음 문장"}</button></div>` : ""}
        </div>`;
    };

    const stopRec = () => {
      clearTimeout(recTimer);
      phase = "analyzing"; draw();
      later(() => {
        S.s2.scores[n] = item.score; save();
        phase = "result"; draw(); buzz(10);
      }, 1300);
    };
    acts.listen = () => speak(item.text, { rate: 1 });
    acts.slow = () => speak(item.text, { rate: 0.7 });
    acts.rec = () => { stopSpeech(); buzz(15); phase = "rec"; draw(); recTimer = later(stopRec, 4500); };
    acts.stopRec = stopRec;
    acts.again = () => { phase = "idle"; draw(); };
    acts.next = () => {
      if (n < SHADOW.length - 1) return go(`#/s2/${n + 1}`);
      S.s2.done = true; save(); go("#/done/s2");
    };
    draw();
  };

  /* ---------- 세션 3: 쓰기 ---------- */
  const countWords = (t) => (t.trim().match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || []).length;
  const countSents = (t) => (t.match(/[^.!?]+[.!?]+/g) || []).length;

  R.s3 = () => {
    clockOn();
    $view.innerHTML = `
      <div class="screen">
        ${bar("Session 3", "#/unit")}
        ${progress(S.s3.text ? 40 : 10, "1단계 글쓰기, 다음은 AI 첨삭")}
        <div class="scroll" id="wScroll">
          <section class="prompt">
            <p class="en">${esc(WRITING.prompt)}</p>
            <p class="ko">${esc(WRITING.promptKo)}</p>
            <p class="checklist" aria-label="원문 3번째 문장의 서사 요소">${WRITING.checklist.map((c) => `<span>${c}</span>`).join("")}</p>
            <div style="margin-top:12px">${aiTag("AI 생성 문항")}</div>
          </section>
          <div class="writer">
            <label for="essay" class="step-label" style="margin:0 0 6px;display:block">내 답안</label>
            <textarea id="essay" placeholder="Last spring, I..." spellcheck="false">${esc(S.s3.text)}</textarea>
            <div class="writer-meta"><span id="wc"></span><span>
              <button class="link-btn" data-act="starter">AI 첫 문장 추천</button>
              <button class="link-btn" data-act="sample" id="sampleBtn"></button></span></div>
          </div>
        </div>
        <div class="dock"><button class="btn btn-primary" id="submit" data-act="submit">${I.spark}AI 첨삭 받기</button></div>
      </div>`;
    const $t = document.getElementById("essay");
    const $wc = document.getElementById("wc");
    const $sub = document.getElementById("submit");
    const upd = () => {
      S.s3.text = $t.value; save();
      const w = countWords($t.value), s = countSents($t.value);
      $wc.textContent = `${w}단어, ${s}문장`;
      $sub.disabled = w < 10;
    };
    // 예시 답안이 내 글을 덮어쓰면, 직접 고치기 전까지 같은 버튼으로 되돌릴 수 있다
    const $sample = document.getElementById("sampleBtn");
    const paintSample = () => { $sample.textContent = S.s3.backup ? "내 글로 되돌리기" : "예시 답안 넣기"; };
    const dropBackup = () => { delete S.s3.backup; paintSample(); };
    $t.addEventListener("input", () => { dropBackup(); upd(); });
    upd();
    paintSample();
    acts.sample = () => {
      if (S.s3.backup) {
        $t.value = S.s3.backup; dropBackup(); upd(); toast("내가 쓴 글로 되돌렸어요");
        return;
      }
      const mine = $t.value;
      if (mine.trim() && mine !== WRITING.sample) S.s3.backup = mine;
      $t.value = WRITING.sample; upd(); paintSample(); toast("예시 답안을 넣었어요. 일부러 틀린 곳이 있어요");
    };
    acts.starter = () => {
      openSheet(`
        <div class="tutor-h">${I.spark}<h3>이렇게 시작해 보세요</h3></div>
        <p class="tutor-sub">누르면 답안 맨 앞에 들어가요</p>
        <div class="sheet-scroll" style="display:grid;gap:10px">
          ${["Last semester, I", "One day on campus,", "I still remember the day when"].map((s) => `<button class="opt" data-st="${esc(s)}">${esc(s)} …</button>`).join("")}
        </div>`, (el) => {
        el.querySelectorAll("[data-st]").forEach((b) => (b.onclick = () => {
          $t.value = b.dataset.st + " " + $t.value; dropBackup(); upd(); closeSheet(); $t.focus();
          $t.setSelectionRange(b.dataset.st.length + 1, b.dataset.st.length + 1);
        }));
      });
    };
    acts.submit = () => {
      S.s3.usedSample = $t.value.trim() === WRITING.sample; save();
      document.getElementById("wScroll").innerHTML = `<div class="analyzing" style="padding-top:120px"><div class="spinner"></div>AI가 문법, 어휘, 구성을 살펴보고 있어요</div>`;
      $sub.disabled = true;
      later(() => go("#/s3/result"), 1500);
    };
  };

  R.s3result = () => {
    clockOn();
    const text = S.s3.text.trim();
    if (!text) return go("#/s3");
    const sample = S.s3.usedSample;
    let marked, notes, rubric, better;
    if (sample) {
      marked = WRITING.corrected.map((p) => (typeof p === "string" ? esc(p) : `${p[0] ? `<del>${esc(p[0])}</del>` : ""}${p[1] ? `<ins>${esc(p[1])}</ins>` : ""}`)).join("");
      notes = WRITING.notes;
      rubric = WRITING.rubric;
      better = WRITING.better;
    } else {
      const w = countWords(text), s = countSents(text);
      marked = esc(text);
      notes = [
        { tag: s >= 4 && s <= 5 ? "표현" : "구성", from: `${s}문장`, to: "4~5문장", why: s >= 4 && s <= 5 ? "문장 수 조건을 지켰어요." : "문항에서 요구한 4~5문장에 맞춰 보세요." },
        { tag: "구성", from: `${w}단어`, to: "육하원칙 확인", why: "서사 단락에는 누가·언제·어디서·무엇을·왜·어떻게가 들어가야 해요. 빠진 것이 없는지 확인해 보세요." },
      ];
      rubric = [{ k: "과제 수행", v: s >= 4 ? 88 : 70 }, { k: "문법 정확성", v: 80 }, { k: "어휘", v: 80 }, { k: "구성", v: s >= 4 ? 85 : 72 }];
      better = text;
    }
    const score = Math.round(rubric.reduce((a, r) => a + r.v, 0) / rubric.length);
    S.s3.score = score; save();
    let tab = "fix";
    const draw = () => {
      $view.innerHTML = `
        <div class="screen">
          ${bar("Session 3", "#/s3")}
          ${progress(100, `2단계 AI 첨삭 결과, 종합 ${score}점`)}
          <div class="scroll">
            <div class="seg" role="tablist">
              <button role="tab" aria-selected="${tab === "fix"}" data-act="tab" data-t="fix">첨삭 보기</button>
              <button role="tab" aria-selected="${tab === "better"}" data-act="tab" data-t="better">다듬은 글</button>
            </div>
            ${tab === "fix" ? `
              <p class="marked">${marked}</p>
              <ul class="notes">${notes.map((x) => `<li class="note"><div class="note-top"><span class="note-tag t-${x.tag}">${x.tag}</span><del>${esc(x.from)}</del><span aria-hidden="true">›</span><b>${esc(x.to)}</b></div><p>${x.why}</p></li>`).join("")}</ul>
              <div class="rubric">${rubric.map((r) => `<div class="rubric-row"><span>${r.k}</span><span class="meter"><i style="width:${r.v}%"></i></span><b>${r.v}</b></div>`).join("")}</div>
            ` : `
              <p class="marked">${esc(better)}</p>
              <button class="listen-btn" data-act="say" style="margin-top:12px">${I.speaker}다듬은 글 들어보기</button>
            `}
            <p class="demo-note">${sample ? "AI 첨삭 예시는 생성형 AI로 만든 프로토타입용 결과예요." : "프로토타입은 '예시 답안 넣기'로 쓴 글에만 문장별 첨삭을 보여줘요. 실제 서비스에서는 AI가 쓴 글 전체를 문장 단위로 첨삭해요."}</p>
          </div>
          <div class="dock"><button class="btn btn-ghost" data-act="nav" data-to="#/s3">고쳐 쓰기</button><button class="btn btn-primary" data-act="finish">Session 3 마치기</button></div>
        </div>`;
    };
    acts.tab = (el) => { tab = el.dataset.t; draw(); };
    acts.say = () => speak(better, { rate: 0.95 });
    acts.finish = () => { S.s3.done = true; save(); go("#/done/s3"); };
    draw();
  };

  /* ---------- 세션 완료 ---------- */
  R.done = (id) => {
    clockOff();
    const n = +id[1];
    const info = {
      s1: `확인 문제 ${quizRight()}/3 정답, 단어 ${S.words.length}개 저장`,
      s2: `따라 말하기 평균 ${speakAvg() ?? "-"}점`,
      s3: `쓰기 종합 ${S.s3.score ?? "-"}점`,
    }[id];
    const nx = nextSession();
    const primary = nx ? { t: `Session ${nx[1]} 시작하기`, to: nx === "s2" ? "#/s2/0" : `#/${nx}` } : { t: "결과 리포트 보기", to: "#/report" };
    $view.innerHTML = `
      <div class="screen">
        <div class="done-wrap">
          <div class="done-mark">${I.check}</div>
          <h1>Session ${n} 완료</h1>
          <p>${info}</p>
          ${nx ? `<p class="done-next">다음은 Session ${nx[1]} ${UNIT.sessions[+nx[1] - 1].title}<br>${UNIT.sessions[+nx[1] - 1].skill} 약 ${UNIT.sessions[+nx[1] - 1].minutes}분</p>` : `<p class="done-next">세 세션을 모두 마쳤어요.<br>리포트에서 복습할 내용을 확인하세요.</p>`}
        </div>
        <div class="dock"><button class="btn btn-ghost" data-act="nav" data-to="#/unit">유닛으로</button><button class="btn btn-primary" data-act="nav" data-to="${primary.to}">${primary.t}</button></div>
      </div>`;
  };

  /* ---------- 결과 리포트 ---------- */
  R.report = () => {
    clockOff();
    if (doneCount() < 3) { toast("세션 3개를 마치면 리포트가 열려요"); return go("#/unit"); }
    const qr = quizRight();
    const sp = speakAvg() ?? 0;
    const wr = S.s3.score ?? 0;
    const mins = Math.max(1, Math.round(S.spentMs / 60000));
    const coach = [];
    if (qr < 3) coach.push("확인 문제에서 틀린 근거 문장을 한 번 더 들어 보세요.");
    const weak = SHADOW.map((s, i) => [s, S.s2.scores[i]]).filter(([, v]) => v != null && v < 85);
    if (weak.length) coach.push(`말하기: ${weak.map(([s]) => Object.keys(s.words).find((k) => s.words[k] === "bad") || Object.keys(s.words).find((k) => s.words[k] === "ok")).join(", ")} 발음을 내일 다시 연습해요.`);
    if (S.s3.usedSample) coach.push("쓰기: 지난 일을 쓸 때 과거 시제를 끝까지 맞춰요(visited, took). 다음 Unit Argument에서 오늘 쓴 일화를 근거로 써 볼 수 있어요.");
    else coach.push("쓰기: 누가·언제·어디서·무엇을·왜·어떻게가 다 들어갔는지 확인하고, 일어난 순서대로 써 보세요.");
    $view.innerHTML = `
      <div class="screen">
        ${bar("결과 리포트", "#/unit")}
        <div class="scroll">
          <div class="report-hero">
            <p class="unit-code">${UNIT.code} ${UNIT.title}</p>
            <h1>세 가지 방식으로<br>한 지문을 끝까지 익혔어요</h1>
            <p>듣고 읽기, 따라 말하기, 쓰기를 모두 마쳤어요.</p>
          </div>
          <div class="stats">
            <div class="stat"><b>${mins}분</b><span>학습 시간</span></div>
            <div class="stat"><b>${S.words.length}개</b><span>저장한 단어</span></div>
            <div class="stat"><b>4일</b><span>연속 학습</span></div>
          </div>
          <div class="skill-list">
            <div class="skill"><strong>듣기·읽기 이해</strong><em>${qr}/3</em><span class="meter"><i style="width:${(qr / 3) * 100}%"></i></span><small>확인 문제 첫 시도 기준</small></div>
            <div class="skill"><strong>말하기 발음</strong><em>${sp}점</em><span class="meter"><i style="width:${sp}%"></i></span><small>문장 3개 평균</small></div>
            <div class="skill"><strong>쓰기</strong><em>${wr}점</em><span class="meter"><i style="width:${wr}%"></i></span><small>과제 수행, 문법, 어휘, 구성 평균</small></div>
          </div>
          <section class="coach">
            <h3>${I.spark}AI 코치의 다음 복습 제안</h3>
            <ul>${coach.map((c) => `<li>${c}</li>`).join("")}</ul>
          </section>
          <div class="section-h"><h2>이번 유닛에서 저장한 단어</h2></div>
          ${S.words.length ? `<div class="word-chips">${S.words.map((w) => `<span class="word-chip">${w === "aside" ? "set aside" : w}</span>`).join("")}</div>` : `<p class="page-sub" style="margin:0">저장한 단어가 없어요. 지문의 점선 단어를 누르면 저장할 수 있어요.</p>`}
          <div class="section-h"><h2>복습 알림</h2></div>
          <div class="remind"><div><strong>내일 오후 9시 단어 복습</strong><span>저장한 단어로 3분 퀴즈를 보내 드려요</span></div>
            <button class="switch" role="switch" aria-checked="${S.remind}" aria-label="복습 알림" data-act="remind"></button></div>
        </div>
        <div class="dock"><button class="btn btn-primary" data-act="nav" data-to="#/home">홈으로</button></div>
      </div>`;
    acts.remind = (el) => { S.remind = !S.remind; save(); el.setAttribute("aria-checked", S.remind); toast(S.remind ? "내일 오후 9시에 알려 드릴게요" : "복습 알림을 껐어요"); };
  };

  /* ---------- 단어장 ---------- */
  R.words = () => {
    $view.innerHTML = `
      <div class="screen">
        <h1 class="page-title">단어장</h1>
        <p class="page-sub">지문에서 저장한 단어가 모여요</p>
        <div class="scroll">
          ${S.words.length ? `<ul class="vocab">${S.words.map((w) => `<li><div class="v-main"><strong>${w === "aside" ? "set aside" : w}</strong><span>${GLOSSARY[w].ko}</span></div>
            <button class="icon-btn" data-act="say" data-w="${w}" aria-label="${w} 발음 듣기">${I.speaker}</button>
            <button class="icon-btn" data-act="del" data-w="${w}" aria-label="${w} 삭제">${I.trash}</button></li>`).join("")}</ul>`
          : `<div class="empty">${I.book}<h2>아직 저장한 단어가 없어요</h2><p>Session 1 지문에서 점선 단어를 누르고<br>'단어장에 저장'을 눌러 보세요.</p><button class="btn btn-primary" data-act="nav" data-to="#/s1" style="flex:none">Session 1로 가기</button></div>`}
        </div>
        ${tabs("words")}
      </div>`;
    acts.say = (el) => speak(el.dataset.w === "aside" ? "set aside" : el.dataset.w, { rate: 0.85 });
    acts.del = (el) => { S.words = S.words.filter((x) => x !== el.dataset.w); save(); R.words(); toast("단어장에서 뺐어요"); };
  };

  /* ---------- 학습 기록 탭 ---------- */
  R.record = () => {
    if (doneCount() === 3) return go("#/report");
    $view.innerHTML = `
      <div class="screen">
        <h1 class="page-title">학습 기록</h1>
        <p class="page-sub">${UNIT.code} 진행 상황</p>
        <div class="scroll">
          <div class="skill-list" style="margin-top:12px">
            ${UNIT.sessions.map((s) => `<div class="skill"><strong>Session ${s.id[1]} ${s.title}</strong><em>${S[s.id].done ? "완료" : "진행 전"}</em><span class="meter"><i style="width:${S[s.id].done ? 100 : 0}%"></i></span></div>`).join("")}
          </div>
          <div class="empty" style="padding-top:36px"><p>세션 3개를 마치면 결과 리포트가 여기에 생겨요.</p><button class="btn btn-primary" data-act="nav" data-to="#/unit" style="flex:none">이어서 학습하기</button></div>
        </div>
        ${tabs("record")}
      </div>`;
  };

  /* ---------------- MY: 내 정보와 설정 ---------------- */
  function applyPrefs() {
    const r = document.documentElement;
    r.style.setProperty("--read-scale", [1, 1.12, 1.25][S.textSize] || 1);
    r.classList.toggle("hc", !!S.contrast);
    reading.rate = S.rate;
  }
  R.me = () => {
    const seg = (k, opts, label) => `<div class="mini-seg" role="radiogroup" aria-label="${label}">${opts.map(([v, t]) =>
      `<button role="radio" aria-checked="${S[k] === v}" data-act="pref" data-k="${k}" data-v="${v}">${t}</button>`).join("")}</div>`;
    const sw = (k, label) => `<button class="switch" role="switch" aria-checked="${!!S[k]}" aria-label="${label}" data-act="toggle" data-k="${k}"></button>`;
    $view.innerHTML = `
      <div class="screen">
        <h1 class="page-title">MY</h1>
        <div class="scroll">
          <section class="profile" aria-label="내 정보">
            <span class="avatar" aria-hidden="true">외</span>
            <div class="profile-info"><strong>김외대</strong><span>영어통번역학부 3학년</span></div>
            <span class="sso">${I.shield}포털 연결됨</span>
          </section>
          <div class="stats">
            <div><b>${Math.round(S.spentMs / 60000)}분</b><span>누적 학습</span></div>
            <div><b>${S.words.length}개</b><span>저장 단어</span></div>
            <div><b>${doneCount()}/3</b><span>완료 세션</span></div>
          </div>

          <h2 class="group-h">학습</h2>
          <div class="group">
            <div class="row"><span>하루 목표</span>${seg("goal", [[10, "10분"], [20, "20분"], [30, "30분"]], "하루 목표")}</div>
            <div class="row"><span>복습 알림<small>매일 오후 9시, 저장한 단어로 3분 퀴즈</small></span>${sw("remind", "복습 알림")}</div>
            <button class="row" data-act="demoLang"><span>학습 언어</span><em>English${I.chev}</em></button>
          </div>

          <h2 class="group-h">읽기와 듣기</h2>
          <div class="group">
            <div class="row"><span>지문 글자 크기</span>${seg("textSize", [[0, "보통"], [1, "크게"], [2, "아주 크게"]], "지문 글자 크기")}</div>
            <div class="row"><span>기본 재생 속도</span>${seg("rate", [[0.8, "0.8x"], [1, "1x"], [1.2, "1.2x"]], "기본 재생 속도")}</div>
            <div class="row"><span>명도 대비 높이기<small>글자와 선을 더 진하게 보여줘요</small></span>${sw("contrast", "명도 대비 높이기")}</div>
          </div>

          <h2 class="group-h">AI와 데이터</h2>
          <div class="group">
            <button class="row" data-act="aiInfo"><span>AI가 만든 콘텐츠 안내</span><em>${I.chev}</em></button>
            <div class="row"><span>다운로드한 강의<small>다운로드 없이 바로 학습해요</small></span><em>0 MB</em></div>
          </div>

          <h2 class="group-h">지원</h2>
          <div class="group">
            <button class="row" data-act="nav" data-to="#/start"><span>시작 안내 다시 보기</span><em>${I.chev}</em></button>
            <button class="row" data-act="contact"><span>원격교육지원센터 문의</span><em>${I.chev}</em></button>
            <div class="row"><span>앱 버전</span><em>프로토타입 1.0</em></div>
          </div>

          <div class="group group-last"><button class="row is-danger" data-act="reset">학습 기록 초기화</button></div>
        </div>
        ${tabs("me")}
      </div>`;
    acts.pref = (el) => {
      S[el.dataset.k] = +el.dataset.v; save(); applyPrefs();
      el.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", b === el));
    };
    acts.toggle = (el) => {
      const k = el.dataset.k;
      S[k] = !S[k]; save(); applyPrefs(); el.setAttribute("aria-checked", S[k]);
      if (k === "remind") toast(S.remind ? "매일 오후 9시에 알려 드릴게요" : "복습 알림을 껐어요");
    };
    acts.demoLang = () => toast("프로토타입에서는 English만 체험할 수 있어요");
    acts.contact = () => toast("프로토타입에서는 문의를 보낼 수 없어요");
    acts.reset = askReset;
    acts.aiInfo = () => openSheet(`
      <div class="sheet-scroll"><h3 class="confirm-h">AI가 만든 콘텐츠 안내</h3>
        <p class="confirm-p"><b>지문</b>은 HUFS Contents 원문이에요. 화면에 'HUFS Contents 원문'으로 표시돼요.</p>
        <p class="confirm-p"><b>단어 뜻과 예문, 확인 문제와 해설, AI 튜터 답변, 발음 피드백, 쓰기 문항과 첨삭</b>은 생성형 AI가 만들었어요. 화면에 ${aiTag("AI")} 표시가 붙어요.</p>
        <p class="confirm-p">AI 답변은 틀릴 수 있어요. 시험이나 과제 전에는 교재와 교수님 안내를 함께 확인해 주세요.</p>
        <p class="confirm-p">학습 기록은 이 기기에만 저장돼요. 녹음은 발음 분석에만 쓰고 보관하지 않는 것을 원칙으로 해요.</p></div>
      <div class="sheet-foot"><button class="btn btn-primary" data-close-sheet>확인</button></div>`);
  };

  /* ---------------- 처음 열 때: 시작 안내 3장 ----------------
     포털 자동 로그인이라 가입·실력 테스트는 없다. 계정 확인, 하루 목표, 첫 단원 소개만 하고 건너뛸 수 있다. */
  R.start = (step) => {
    const n = [1, 2].includes(step) ? step : 0;
    const dots = `<div class="ob-dots" role="img" aria-label="3단계 중 ${n + 1}단계">${[0, 1, 2].map((i) => `<i class="${i === n ? "is-on" : ""}"></i>`).join("")}</div>`;
    const top = `<header class="bar">
        ${n ? `<button class="icon-btn" data-act="nav" data-to="#/start/${n - 1}" aria-label="뒤로">${I.back}</button>` : '<span class="bar-spacer"></span>'}
        ${dots}
        ${n < 2 ? '<button class="link-btn" data-act="obDone" data-to="#/home">건너뛰기</button>' : '<span class="bar-spacer"></span>'}
      </header>`;
    let body, foot;
    if (n === 0) {
      body = `
        <p class="wordmark"><span class="motif" aria-hidden="true"></span>HUFS Contents</p>
        <h1 class="ob-h">포털 계정으로<br>연결됐어요</h1>
        <p class="ob-p">따로 가입하지 않아도 돼요. 수강 중인 강의와 학습 기록이 이 계정으로 이어져요.</p>
        <section class="profile" aria-label="연결된 계정">
          <span class="avatar" aria-hidden="true">외</span>
          <div class="profile-info"><strong>김외대</strong><span>영어통번역학부 3학년</span></div>
          <span class="sso">${I.shield}포털 연결됨</span>
        </section>
        <p class="ob-note">내 계정이 아니면 포털에서 로그아웃한 뒤 다시 열어 주세요.</p>`;
      foot = `<button class="btn btn-primary" data-act="nav" data-to="#/start/1">계속</button>`;
    } else if (n === 1) {
      const goals = [[10, "가볍게", "하루에 세션 하나, 4일이면 한 단원"], [20, "꾸준히", "이틀이면 한 단원"], [30, "집중해서", "하루에 세션 두 개씩"]];
      body = `
        <h1 class="ob-h">하루에 얼마나<br>공부할까요?</h1>
        <p class="ob-p">목표 시간에 맞춰 홈에서 오늘 할 분량을 알려 드려요. MY에서 언제든 바꿀 수 있어요.</p>
        <div class="options" role="radiogroup" aria-label="하루 목표">
          ${goals.map(([v, t, d]) => `<button class="opt ob-goal" role="radio" aria-checked="${S.goal === v}" data-act="obGoal" data-v="${v}">
            <span class="ob-min">${v}분</span><span class="ob-goal-t"><strong>${t}</strong><small>${d}</small></span><span class="ob-tick">${I.check}</span></button>`).join("")}
        </div>`;
      foot = `<button class="btn btn-primary" data-act="nav" data-to="#/start/2">계속</button>`;
    } else {
      body = `
        <h1 class="ob-h">Unit 1. ${UNIT.title}부터<br>시작해요</h1>
        <p class="ob-p">${UNIT.course}의 첫 단원이에요. 하루 ${S.goal}분이면 ${Math.ceil(UNIT.minutes / S.goal)}일 정도 걸려요.</p>
        <ol class="ob-steps">
          ${UNIT.sessions.map((s, i) => `<li><span class="unit-badge">${i + 1}</span><span class="unit-info"><strong>${s.title}</strong><span>${s.desc}</span></span><span class="unit-state">${s.minutes}분</span></li>`).join("")}
        </ol>`;
      foot = `<button class="btn btn-ghost" data-act="obDone" data-to="#/home">홈 둘러보기</button>
        <button class="btn btn-primary" data-act="obDone" data-to="#/s1">첫 세션 시작</button>`;
    }
    $view.innerHTML = `<div class="screen">${top}<div class="scroll ob">${body}</div><div class="dock">${foot}</div></div>`;
    acts.obGoal = (el) => {
      S.goal = +el.dataset.v; save();
      el.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", b === el));
    };
    acts.obDone = (el) => { S.onboarded = true; save(); go(el.dataset.to); };
  };

  /* ---------------- 라우터 ---------------- */
  function render() {
    stopSpeech();
    cancelPending();
    closeSheet(true);
    acts = {};
    const parts = (location.hash.replace(/^#\/?/, "") || "home").split("/");
    const [a, b, c] = parts;
    const inSession = ["s1", "s2", "s3"].includes(a);
    if (!inSession) clockOff();
    if (a === "s1" && b === "q") R.quiz(+c);
    else if (a === "s1") R.s1();
    else if (a === "s2") R.s2(+b || 0);
    else if (a === "s3" && b === "result") R.s3result();
    else if (a === "s3") R.s3();
    else if (a === "done" && ["s1", "s2", "s3"].includes(b)) R.done(b);
    else if (a === "start") R.start(+b || 0);
    else if (R[a] && !["quiz", "done", "s3result"].includes(a)) R[a]();
    else R.home();
    $view.focus({ preventScroll: true });
  }

  $view.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    if (act === "nav") return go(el.dataset.to);
    acts[act] && acts[act](el, e);
  });
  // 화면 전환: 깊이 들어가면 오른쪽에서 밀려 들어오고(push), 나오면 되돌아 나간다(pop). 탭끼리는 겹쳐 바뀐다.
  const depth = (h) => {
    const [a, b] = (h.replace(/^#\/?/, "") || "home").split("/");
    if (a === "start") return 10 + (+b || 0); // 시작 안내는 장끼리만 밀고 당긴다
    return ["home", "words", "record", "me"].includes(a) ? 0 : a === "unit" ? 1 : b == null || a === "report" ? 2 : 3;
  };
  // 처음 열면 홈 대신 시작 안내부터. 다른 화면 주소로 바로 들어온 경우(시연·심사용 링크)는 막지 않는다.
  if (!S.onboarded && /^(#\/?(home)?)?$/.test(location.hash)) history.replaceState(null, "", "#/start");
  let lastHash = location.hash;
  window.addEventListener("hashchange", (e) => {
    const from = depth(lastHash), to = depth(location.hash);
    lastHash = location.hash;
    // iOS 사파리의 가장자리 스와이프 뒤로가기는 자체 애니메이션이 있어 겹치지 않게 그냥 바꾼다
    if (!document.startViewTransition || e.hasUAVisualTransition) return render();
    const leaveStart = from >= 10 && to < 10; // 시작 안내를 마치고 앱으로 들어갈 때는 겹쳐 바꾼다
    document.documentElement.dataset.nav = calm() || leaveStart || (to === 0 && from === 0) ? "fade" : to < from ? "pop" : "push";
    document.startViewTransition(render);
  });

  // 반투명 아래 바 밑으로 내용이 지나가게, 바 높이만큼 스크롤 끝 여백을 준다
  new MutationObserver(() => {
    const b = $view.querySelector(".screen > .tabs, .screen > .dock, .screen > .player");
    $view.style.setProperty("--chrome-b", (b ? b.offsetHeight : 0) + "px");
  }).observe($view, { childList: true, subtree: true });
  applyPrefs();
  render();
})();
