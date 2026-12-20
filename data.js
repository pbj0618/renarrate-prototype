// 학습 콘텐츠 데이터
// ※ 지문(PASSAGE)은 HUFS Contents 앱 「THE ESSENCE OF WRITING 1」 Unit 1 Narration 원문을 옮긴 것입니다.
// ※ 그 밖의 단어 뜻·예문, 확인 문제, AI 튜터 답변, 발음 피드백, 쓰기 문항과 첨삭 예시는
//   생성형 AI(Claude)로 만든 프로토타입용 콘텐츠입니다.

const UNIT = {
  id: "unit1",
  course: "The Essence of Writing 1",
  code: "Unit 1",
  title: "Narration",
  titleKo: "서사 글쓰기, 일어난 일을 이야기로 쓰기",
  minutes: 40,
  sessions: [
    { id: "s1", skill: "듣기 · 읽기", title: "Listen & Read", desc: "음성에 맞춰 원문을 읽고 단어를 익혀요", minutes: 15 },
    { id: "s2", skill: "말하기", title: "Shadow & Speak", desc: "핵심 문장을 따라 말하고 발음 피드백을 받아요", minutes: 10 },
    { id: "s3", skill: "쓰기", title: "Write & Review", desc: "나만의 서사 단락을 쓰고 AI 첨삭을 받아요", minutes: 15 },
  ],
};

// 같은 단원의 다른 Unit (기존 앱 목록과 동일한 이름)
const NEXT_UNITS = ["Argument", "Comparison and Contrast", "Definition", "Cause and Effect"];

const PASSAGE_TITLE = "What Is Narration?";
const PASSAGE = [
  "Narrating is a writing strategy for representing action and events.",
  "When we narrate, we tell a story about what took place.",
  "Normally, we illustrate an event in a time order with information about who was in the event, where, when, why, and how it happened.",
  "We use narration in our everyday life.",
  "We tell our story by blogging, texting, or journaling.",
  "Our story might be about our daily life, travel, people, eating out, a fight with our friends, or even retelling others' stories from TV programs.",
  "Our life itself is a series of stories.",
  "Since our life is full of stories, narration is a must to practice as one important genre of writing, and at the same time, it enhances other genres of writing.",
  "For instance, we must write an argument essay about alternative medicine.",
  "Our essay will be more compelling if we include a personal anecdote about miraculous healing through one alternative medicine.",
  "In other words, narration can provide supporting evidence for other paragraph or essay patterns.",
];
// 새 문단이 시작되는 문장 번호
const PARA_STARTS = [3, 7];

// 탭하면 뜻이 나오는 단어 (소문자 기준)
const GLOSSARY = {
  narrate: { pos: "동사", ipa: "/ˈnær.eɪt/", ko: "(일어난 일을) 이야기하다, 서술하다", ex: "She narrated her first day at HUFS in a short blog post.", exKo: "그녀는 외대에서의 첫날을 짧은 블로그 글로 풀어냈다." },
  illustrate: { pos: "동사", ipa: "/ˈɪl.ə.streɪt/", ko: "(예를 들어) 보여주다, 설명하다", ex: "The professor illustrated the idea with a simple story.", exKo: "교수님은 간단한 이야기로 그 개념을 설명하셨다." },
  journaling: { pos: "명사", ipa: "/ˈdʒɝː.nəl.ɪŋ/", ko: "일기 쓰기, 저널 쓰기", ex: "Journaling in English is a good way to practice writing.", exKo: "영어로 일기를 쓰는 건 글쓰기 연습에 좋은 방법이다." },
  retelling: { pos: "동사 (-ing)", ipa: "/ˌriːˈtel.ɪŋ/", ko: "다시 이야기하기, 옮겨 말하기", ex: "He enjoys retelling movie plots to his friends.", exKo: "그는 친구들에게 영화 줄거리를 다시 들려주는 걸 좋아한다." },
  series: { pos: "명사", ipa: "/ˈsɪr.iːz/", ko: "연속, 일련", ex: "The semester was a series of small challenges.", exKo: "이번 학기는 작은 도전들의 연속이었다." },
  genre: { pos: "명사", ipa: "/ˈʒɑːn.rə/", ko: "장르, (글의) 유형", ex: "An essay and a diary are different genres of writing.", exKo: "에세이와 일기는 서로 다른 글쓰기 장르다." },
  enhances: { pos: "동사", ipa: "/ɪnˈhæn.sɪz/", ko: "높이다, 향상시키다", ex: "A good example enhances your argument.", exKo: "좋은 예시는 주장을 더 탄탄하게 만든다." },
  alternative: { pos: "형용사", ipa: "/ɑːlˈtɝː.nə.t̬ɪv/", ko: "대안의, 대체의 (alternative medicine: 대체의학)", ex: "Acupuncture is a form of alternative medicine.", exKo: "침술은 대체의학의 한 형태다." },
  compelling: { pos: "형용사", ipa: "/kəmˈpel.ɪŋ/", ko: "설득력 있는, 강렬한", ex: "Her speech was short but compelling.", exKo: "그녀의 연설은 짧았지만 설득력이 있었다." },
  anecdote: { pos: "명사", ipa: "/ˈæn.ɪk.doʊt/", ko: "(실제 겪은) 일화", ex: "He opened his presentation with a funny anecdote.", exKo: "그는 재미있는 일화로 발표를 시작했다." },
  miraculous: { pos: "형용사", ipa: "/mɪˈræk.jə.ləs/", ko: "기적 같은, 놀라운", ex: "The team made a miraculous comeback.", exKo: "팀은 기적 같은 역전승을 거뒀다." },
  evidence: { pos: "명사", ipa: "/ˈev.ə.dəns/", ko: "근거, 증거", ex: "Support each claim with evidence.", exKo: "주장마다 근거를 붙이세요." },
};

const QUIZ = [
  {
    q: "According to the passage, what is narrating?",
    options: [
      "A strategy for comparing two ideas",
      "A writing strategy for representing action and events",
      "A way of defining difficult words",
    ],
    answer: 1,
    ref: 0,
    why: "첫 문장이 정의예요. Narrating is a writing strategy for representing action and events. 비교(Comparison)와 정의(Definition)는 다음 Unit에서 배우는 다른 글쓰기 방식이에요.",
  },
  {
    q: "How do we normally illustrate an event in narration?",
    options: [
      "From the most important part to the least",
      "In a time order, with who, where, when, why, and how",
      "With numbers and statistics only",
    ],
    answer: 1,
    ref: 2,
    why: "3번째 문장에서 사건을 시간 순서(in a time order)대로, 누가·어디서·언제·왜·어떻게를 담아 보여준다고 해요. 이게 서사 글의 기본 뼈대예요.",
  },
  {
    q: "How can narration help an argument essay?",
    options: [
      "It can replace the main argument",
      "It makes the essay shorter",
      "A personal anecdote can provide supporting evidence",
    ],
    answer: 2,
    ref: 10,
    why: "마지막 두 문장의 핵심이에요. 개인적인 일화(personal anecdote)를 넣으면 글이 더 설득력 있어지고, 서사가 다른 글의 근거(supporting evidence)가 된다고 해요.",
  },
];

const TUTOR = [
  {
    q: "이 글을 한 문장으로 요약해줘",
    a: "서사(narration)는 일어난 일을 시간 순서대로 들려주는 글쓰기 방식이고, 우리 삶이 이야기로 가득하기 때문에 그 자체로도 중요하며 논증 같은 다른 글에서도 근거로 쓰인다는 내용이에요.\n\nIn English: Narration tells events in time order, and it also supports other kinds of writing.",
  },
  {
    q: "'anecdote' 예문 더 보여줘",
    a: "anecdote = 직접 겪은 짧은 일화\n\n• She shared an anecdote about her exchange semester.\n  그녀는 교환학생 시절 일화를 들려줬다.\n• Start your essay with a short anecdote.\n  짧은 일화로 에세이를 시작해 보세요.\n\n2번째 예문처럼 글의 도입에서 독자의 관심을 끌 때 자주 써요.",
  },
  {
    q: "3번 문장 쉽게 풀어줘",
    a: "Normally, we illustrate an event in a time order with information about who was in the event, where, when, why, and how it happened.\n\n→ 보통 사건을 일어난 순서대로 쓰면서, 누가 있었는지, 어디서, 언제, 왜, 어떻게 일어났는지를 함께 알려준다는 뜻이에요.\n\n쓰기 팁: Session 3에서 이 여섯 가지(누가·어디서·언제·무엇을·왜·어떻게)를 체크리스트로 써 보세요.",
  },
];

const SHADOW = [
  {
    text: "When we narrate, we tell a story about what took place.",
    score: 91,
    words: { when: "good", we: "good", narrate: "ok", tell: "good", story: "good", about: "good", what: "good", took: "good", place: "good" },
    tip: "narrate는 미국식으로 첫 음절 NAR에 강세를 줘요 /ˈnær.eɪt/. took place는 끊지 말고 한 덩어리로 이어 말하면 더 자연스러워요.",
  },
  {
    text: "Our life itself is a series of stories.",
    score: 76,
    words: { our: "good", life: "good", itself: "ok", series: "bad", of: "good", stories: "good" },
    tip: "series는 '시리즈'처럼 끝을 '즈'로 세게 내기보다 /ˈsɪr.iːz/로, 첫 음절을 길게 끌고 끝의 z는 성대만 살짝 울려요.",
  },
  {
    text: "Narration can provide supporting evidence.",
    score: 84,
    words: { narration: "good", can: "good", provide: "good", supporting: "good", evidence: "ok" },
    tip: "evidence는 첫 음절 EV에 강세가 와요 /ˈev.ə.dəns/. 지금은 e-VI-dence처럼 가운데가 세게 들렸어요.",
  },
];

const WRITING = {
  prompt: "Write a short narrative paragraph (4–5 sentences) about a memorable day on campus. Tell it in time order.",
  promptKo: "캠퍼스에서 기억에 남는 하루를 4~5문장의 서사 단락으로 써 보세요. 일어난 순서대로 써요.",
  checklist: ["누가", "언제", "어디서", "무엇을", "왜", "어떻게"],
  sample: "Last spring, I went to the HUFS festival for the first time. First, I visit the food booths with my friends. Then we watched a dance performance in front of the library. Finally, we take a lot of pictures and went home very late. It was a day I will never forget it.",
  // 첨삭 조각: 문자열은 그대로, [원문, 수정] 쌍은 첨삭 표시
  corrected: [
    "Last spring, I went to the HUFS festival for the first time. First, I ",
    ["visit", "visited"],
    " the food booths with my friends. Then",
    ["", ","],
    " we watched a dance performance in front of the library. Finally, we ",
    ["take", "took"],
    " a lot of pictures and went home very late. It was a day I will never forget",
    [" it", ""],
    ".",
  ],
  notes: [
    { tag: "시제", from: "I visit", to: "I visited", why: "지난 일을 이야기하는 서사 글이라 과거 시제로 맞춰요." },
    { tag: "시제", from: "we take", to: "we took", why: "같은 문장의 went와 시제를 맞춰요." },
    { tag: "문법", from: "never forget it", to: "never forget", why: "a day (that) I will never forget에서 a day가 이미 목적어라 it을 또 쓰지 않아요." },
    { tag: "표현", from: "Then we", to: "Then, we", why: "시간 순서를 알리는 말 뒤에 쉼표를 두면 First, Then, Finally의 흐름이 더 또렷해요." },
    { tag: "구성", from: "누가·언제·어디서·무엇을", to: "왜 한 문장 더", why: "시간 순서와 육하원칙이 잘 들어갔어요. 왜 잊지 못할 하루였는지 한 문장을 더하면 서사가 완성돼요." },
  ],
  rubric: [
    { k: "과제 수행", v: 92 },
    { k: "문법 정확성", v: 70 },
    { k: "어휘", v: 82 },
    { k: "구성", v: 90 },
  ],
  better: "Last spring, I went to the HUFS festival for the first time. First, I visited the food booths with my friends. Then, we watched a dance performance in front of the library. Finally, we took a lot of pictures and went home very late. It was the day I finally felt like a real HUFS student, and I will never forget it.",
};
