// Interview Coach — static app (no build tools)
const STORAGE_KEY = "interview_coach_static_v1";

const QUESTION_BANK = [
  { id: "b1", category: "Behavioral", difficulty: "Easy", prompt: "Tell me about yourself (tailor it to the role)." },
  { id: "b2", category: "Behavioral", difficulty: "Easy", prompt: "Why do you want this role and why this company?" },
  { id: "b3", category: "Behavioral", difficulty: "Medium", prompt: "Describe a time you handled a difficult stakeholder or teammate." },
  { id: "b4", category: "Behavioral", difficulty: "Medium", prompt: "Tell me about a time you made a mistake. What did you do next?" },
  { id: "b5", category: "Behavioral", difficulty: "Hard", prompt: "Describe a time you disagreed with your manager. How did you handle it?" },

  { id: "r1", category: "React", difficulty: "Easy", prompt: "Explain props vs state with an example." },
  { id: "r2", category: "React", difficulty: "Medium", prompt: "What is useEffect? Common pitfalls and how to avoid them." },
  { id: "r3", category: "React", difficulty: "Medium", prompt: "How do you optimize performance in React apps?" },
  { id: "r4", category: "React", difficulty: "Hard", prompt: "Explain rendering, reconciliation, and memoization strategies." },

  { id: "s1", category: "SQL", difficulty: "Easy", prompt: "Explain INNER JOIN vs LEFT JOIN with a real example." },
  { id: "s2", category: "SQL", difficulty: "Medium", prompt: "How would you find duplicate records and keep only the latest?" },
  { id: "s3", category: "SQL", difficulty: "Medium", prompt: "Explain window functions and one scenario you used them for." },
  { id: "s4", category: "SQL", difficulty: "Hard", prompt: "Design a query to compute 7-day rolling retention for users." },

  { id: "a1", category: "APIs", difficulty: "Easy", prompt: "Explain REST principles and status codes you commonly use." },
  { id: "a2", category: "APIs", difficulty: "Medium", prompt: "How do you handle authentication vs authorization in an API?" },
  { id: "a3", category: "APIs", difficulty: "Hard", prompt: "How would you design rate limiting for a public API?" },

  { id: "d1", category: "System Design", difficulty: "Medium", prompt: "Design a URL shortener (high level)." },
  { id: "d2", category: "System Design", difficulty: "Hard", prompt: "Design a real-time chat system (high level)." },

  { id: "c1", category: "CS", difficulty: "Easy", prompt: "Explain time vs space complexity with an example." },
  { id: "c2", category: "CS", difficulty: "Medium", prompt: "Explain how hashing works and collision handling." },
];

const els = {
  startMockBtn: $("#startMockBtn"),
  exportBtn: $("#exportBtn"),
  exportSessionsBtn: $("#exportSessionsBtn"),
  clearBtn: $("#clearBtn"),

  modeLabel: $("#modeLabel"),
  mockProgress: $("#mockProgress"),
  matchCount: $("#matchCount"),

  searchInput: $("#searchInput"),
  catSelect: $("#catSelect"),
  diffSelect: $("#diffSelect"),
  timeSelect: $("#timeSelect"),

  questionList: $("#questionList"),

  activePrompt: $("#activePrompt"),
  activeMeta: $("#activeMeta"),
  timer: $("#timer"),

  startBtn: $("#startBtn"),
  pauseBtn: $("#pauseBtn"),
  evaluateBtn: $("#evaluateBtn"),
  saveBtn: $("#saveBtn"),
  nextBtn: $("#nextBtn"),

  answerBox: $("#answerBox"),
  dictateBtn: $("#dictateBtn"),
  stopDictateBtn: $("#stopDictateBtn"),
  starBtn: $("#starBtn"),
  clearAnswerBtn: $("#clearAnswerBtn"),

  scoreBadge: $("#scoreBadge"),
  wordsBadge: $("#wordsBadge"),
  fillersBadge: $("#fillersBadge"),
  weakBadge: $("#weakBadge"),
  notesList: $("#notesList"),
  structureTip: $("#structureTip"),

  historyList: $("#historyList"),
};

function $(sel){ return document.querySelector(sel); }
function escapeHtml(s){ return (s ?? "").replace(/[&<>"']/g, (c)=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function nowISO(){ return new Date().toISOString(); }

function safeParse(v, fallback){ try{ return JSON.parse(v); } catch { return fallback; } }
function shuffle(arr){
  const a = [...arr];
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function formatTime(sec){
  const s = Math.max(0, sec);
  const mm = String(Math.floor(s/60)).padStart(2,"0");
  const ss = String(s%60).padStart(2,"0");
  return `${mm}:${ss}`;
}
function wordCount(text){
  const t = (text||"").trim();
  if(!t) return 0;
  return t.split(/\s+/).filter(Boolean).length;
}
function countMatches(text, patterns){
  const lower = (text||"").toLowerCase();
  let count = 0;
  for(const p of patterns){
    const re = new RegExp(`\\b${p}\\b`, "g");
    const m = lower.match(re);
    if(m) count += m.length;
  }
  return count;
}

function getFeedback(answer, category){
  const wc = wordCount(answer);
  const fillers = ["um","uh","like","basically","actually","literally","you know","kind of","sort of"];
  const fillerCount = countMatches(answer, fillers.map(f=>f.replace(/\s+/g,"\\s+")));

  const weakVerbs = ["helped","worked","did","was responsible","participated"];
  const weakCount = countMatches(answer, weakVerbs.map(v=>v.replace(/\s+/g,"\\s+")));

  const hasNumbers = /\b\d+%|\b\d+\b/.test(answer);
  const hasOutcomeWords = /\b(result|impact|improved|reduced|increased|decreased|saved|optimized|delivered|achieved)\b/i.test(answer);

  let score = 60;
  if(wc >= 120) score += 10;
  if(wc >= 200) score += 5;
  if(fillerCount === 0) score += 8;
  if(weakCount === 0) score += 6;
  if(hasNumbers) score += 6;
  if(hasOutcomeWords) score += 5;

  if(category === "Behavioral"){
    const hasSTAR = /\b(situation|task|action|result)\b/i.test(answer);
    if(hasSTAR) score += 6;
    else score -= 4;
  }
  if(["SQL","React","APIs","CS","System Design"].includes(category)){
    const hasExample = /\b(example|for instance|e\.g\.)\b/i.test(answer);
    if(hasExample) score += 4;
  }

  score = Math.max(0, Math.min(100, score));

  const notes = [];
  if(wc < 80) notes.push("Answer feels short — add more context + one concrete example.");
  if(fillerCount > 0) notes.push(`Reduce filler words (found ~${fillerCount}). Pause silently instead.`);
  if(weakCount > 0) notes.push(`Use stronger action verbs (found ~${weakCount} weak phrases).`);
  if(!hasNumbers) notes.push("Add one measurable metric (%, time saved, latency, revenue, etc.).");
  if(!hasOutcomeWords) notes.push("State the outcome/impact clearly (what changed because of you).");

  return { score, wc, fillerCount, weakCount, notes };
}

function downloadJSON(data, filename){
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// App state
let state = safeParse(localStorage.getItem(STORAGE_KEY), null) || {
  profile: {
    focus: ["Behavioral","React","SQL"],
    timePerQuestionSec: 180
  },
  sessions: [] // {id, createdAt, mode, items:[{qid,prompt,category,difficulty,answer,feedback,secondsSpent}]}
};

let filters = { search:"", category:"All", difficulty:"All" };

let mode = "Practice"; // Practice | Mock
let activeQId = QUESTION_BANK[0].id;

// Current run
let run = {
  runId: null,
  isRunning: false,
  startedAt: null,
  queue: [],
  index: 0,
  answers: {} // qid -> {answer, secondsSpent, feedback}
};

let secondsLeft = state.profile.timePerQuestionSec;
let timerHandle = null;

// Dictation
let listening = false;
let recognition = null;

// Init selects
const categories = ["All", ...Array.from(new Set(QUESTION_BANK.map(q=>q.category)))];
const difficulties = ["All","Easy","Medium","Hard"];
els.catSelect.innerHTML = categories.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
els.diffSelect.innerHTML = difficulties.map(d=>`<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");

els.timeSelect.value = String(state.profile.timePerQuestionSec);

// Render all
renderAll();

// Events
els.searchInput.addEventListener("input", ()=>{ filters.search = els.searchInput.value; renderQuestions(); });
els.catSelect.addEventListener("change", ()=>{ filters.category = els.catSelect.value; renderQuestions(); });
els.diffSelect.addEventListener("change", ()=>{ filters.difficulty = els.diffSelect.value; renderQuestions(); });

els.timeSelect.addEventListener("change", ()=>{
  state.profile.timePerQuestionSec = Number(els.timeSelect.value);
  secondsLeft = state.profile.timePerQuestionSec;
  persist();
  renderCoach();
});

els.startMockBtn.addEventListener("click", beginMock);
els.startBtn.addEventListener("click", ()=> beginPractice(activeQId));
els.pauseBtn.addEventListener("click", pauseRun);
els.evaluateBtn.addEventListener("click", evaluateActive);
els.saveBtn.addEventListener("click", savePracticeOne);
els.nextBtn.addEventListener("click", nextInMock);

els.clearBtn.addEventListener("click", ()=>{
  if(confirm("Clear all saved sessions?")){
    state.sessions = [];
    persist();
    renderHistory();
    toast("History cleared.");
  }
});

els.exportBtn.addEventListener("click", ()=> downloadJSON(state, "interview-coach-export.json"));
els.exportSessionsBtn.addEventListener("click", ()=> downloadJSON(state.sessions, "interview-coach-sessions.json"));

els.starBtn.addEventListener("click", ()=>{
  const tpl = "Situation:\nTask:\nAction:\nResult (with metrics):";
  els.answerBox.value = (els.answerBox.value ? (els.answerBox.value + "\n\n" + tpl) : tpl);
  onAnswerChange();
});

els.clearAnswerBtn.addEventListener("click", ()=>{
  els.answerBox.value = "";
  onAnswerChange();
});

els.answerBox.addEventListener("input", onAnswerChange);

els.dictateBtn.addEventListener("click", startDictation);
els.stopDictateBtn.addEventListener("click", stopDictation);

window.addEventListener("keydown", (e)=>{
  if((e.ctrlKey || e.metaKey) && e.key === "Enter"){
    e.preventDefault();
    evaluateActive();
  }
});

// Functions
function persist(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function filteredQuestions(){
  const s = (filters.search||"").trim().toLowerCase();
  return QUESTION_BANK.filter(q=>{
    if(filters.category !== "All" && q.category !== filters.category) return false;
    if(filters.difficulty !== "All" && q.difficulty !== filters.difficulty) return false;
    if(s && !q.prompt.toLowerCase().includes(s)) return false;
    return true;
  });
}

function setActiveQuestion(qid){
  activeQId = qid;
  // load draft
  const saved = run.answers[qid]?.answer ?? "";
  els.answerBox.value = saved;
  secondsLeft = state.profile.timePerQuestionSec;
  renderCoach();
  renderQuestions();
}

function getActiveQ(){
  return QUESTION_BANK.find(q=>q.id === activeQId) || QUESTION_BANK[0];
}

function renderQuestions(){
  const list = filteredQuestions();
  els.matchCount.textContent = `${list.length} questions match your filters`;

  els.questionList.innerHTML = list.map(q=>{
    const isActive = q.id === activeQId;
    return `
      <div class="qitem" data-qid="${q.id}" style="${isActive ? "outline:2px solid rgba(124,58,237,0.55)" : ""}">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
          <div style="font-weight:800">${escapeHtml(q.prompt)}</div>
          <span class="badge">${escapeHtml(q.category)} • ${escapeHtml(q.difficulty)}</span>
        </div>
        <div class="small" style="margin-top:6px">
          Tip: ${q.category === "Behavioral" ? "Use STAR + measurable impact." : (q.category === "System Design" ? "Requirements → components → scaling → tradeoffs." : "Define → explain → example → tradeoffs.")}
        </div>
      </div>
    `;
  }).join("");

  els.questionList.querySelectorAll(".qitem").forEach(item=>{
    item.addEventListener("click", ()=>{
      const qid = item.getAttribute("data-qid");
      setActiveQuestion(qid);
      if(mode === "Practice") beginPractice(qid);
    });
  });
}

function renderCoach(){
  const q = getActiveQ();
  els.activePrompt.textContent = q.prompt;
  els.activeMeta.textContent = `${q.category} • ${q.difficulty}`;
  els.timer.textContent = formatTime(secondsLeft);

  els.modeLabel.textContent = mode;
  els.mockProgress.textContent = (mode === "Mock" && run.queue.length) ? `• ${run.index+1}/${run.queue.length}` : "";

  // Buttons visibility
  els.nextBtn.style.display = (mode === "Mock") ? "inline-flex" : "none";
  els.pauseBtn.style.display = run.isRunning ? "inline-flex" : "none";
  els.startBtn.style.display = run.isRunning ? "none" : "inline-flex";

  // Dictation buttons
  els.dictateBtn.style.display = listening ? "none" : "inline-flex";
  els.stopDictateBtn.style.display = listening ? "inline-flex" : "none";

  // Feedback
  const ans = els.answerBox.value || "";
  const fb = run.answers[q.id]?.feedback || getFeedback(ans, q.category);
  setBadge(els.scoreBadge, `Score: ${fb.score}`, fb.score);
  els.wordsBadge.textContent = `Words: ${fb.wc}`;
  els.fillersBadge.textContent = `Fillers: ${fb.fillerCount}`;
  els.weakBadge.textContent = `Weak verbs: ${fb.weakCount}`;

  // Notes list
  const notes = fb.notes.length ? fb.notes : ["Solid structure. Add one more specific example if you have time."];
  els.notesList.innerHTML = notes.map(n=>`<div class="qitem" style="cursor:default">${escapeHtml(n)}</div>`).join("");

  // Structure tip
  els.structureTip.textContent =
    (q.category === "Behavioral")
      ? "STAR: Situation → Task → Action → Result. End with measurable impact."
      : (q.category === "System Design")
        ? "Requirements → API/Data model → components → scaling/bottlenecks → tradeoffs."
        : "Define concept → how it works → example → edge cases → tradeoffs/performance.";
}

function setBadge(el, text, score){
  el.textContent = text;
  el.classList.remove("good","warn","bad");
  if(score >= 80) el.classList.add("good");
  else if(score >= 65) el.classList.add("warn");
  else el.classList.add("bad");
}

function renderHistory(){
  if(!state.sessions.length){
    els.historyList.innerHTML = `<div class="qitem" style="cursor:default">No sessions yet. Start Practice or run a Mock interview.</div>`;
    return;
  }
  const top = state.sessions.slice(0, 8);
  els.historyList.innerHTML = top.map(s=>{
    const scores = s.items.map(i => i.feedback?.score ?? 0);
    const avg = Math.round(scores.reduce((a,b)=>a+b,0) / Math.max(1, scores.length));
    const date = new Date(s.createdAt).toLocaleString();
    return `
      <div class="qitem" style="cursor:default">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
          <div style="font-weight:900">${escapeHtml(s.mode)} • ${escapeHtml(date)}</div>
          <span class="badge ${avg>=80?"good":avg>=65?"warn":"bad"}">Avg: ${avg}</span>
        </div>
        <div class="small" style="margin-top:6px">
          Questions: ${escapeHtml(s.items.map(i=>i.category).join(", "))}
        </div>
      </div>
    `;
  }).join("");
}

function renderAll(){
  renderQuestions();
  renderCoach();
  renderHistory();
}

// Timer control
function startTimer(){
  stopTimer();
  timerHandle = setInterval(()=>{
    secondsLeft -= 1;
    if(secondsLeft <= 0){
      secondsLeft = 0;
      els.timer.textContent = formatTime(secondsLeft);
      if(run.isRunning){
        if(mode === "Mock") nextInMock();
        else pauseRun();
      }
      return;
    }
    els.timer.textContent = formatTime(secondsLeft);
  }, 1000);
}

function stopTimer(){
  if(timerHandle) clearInterval(timerHandle);
  timerHandle = null;
}

// Run modes
function beginMock(){
  mode = "Mock";
  const pool = QUESTION_BANK.filter(q => state.profile.focus.includes(q.category));
  const pick = shuffle(pool).slice(0, 6);
  const queue = pick.map(q=>q.id);

  run = { runId:`run_${Date.now()}`, isRunning:true, startedAt:nowISO(), queue, index:0, answers:{} };
  setActiveQuestion(queue[0]);
  secondsLeft = state.profile.timePerQuestionSec;
  startTimer();
  renderCoach();
  toast("Mock started.");
}

function beginPractice(qid){
  mode = "Practice";
  if(!run.runId) run.runId = `practice_${Date.now()}`;
  run.isRunning = true;
  setActiveQuestion(qid);
  secondsLeft = state.profile.timePerQuestionSec;
  startTimer();
  renderCoach();
}

function pauseRun(){
  run.isRunning = false;
  stopTimer();
  renderCoach();
}

function saveAnswerAndFeedback(qid){
  const q = QUESTION_BANK.find(x=>x.id===qid);
  const spent = state.profile.timePerQuestionSec - secondsLeft;
  const answer = els.answerBox.value || "";
  const feedback = getFeedback(answer, q.category);

  const prev = run.answers[qid] || { answer:"", secondsSpent:0, feedback:null };
  run.answers[qid] = {
    answer,
    secondsSpent: prev.secondsSpent + Math.max(0, spent),
    feedback
  };
}

function evaluateActive(){
  const q = getActiveQ();
  saveAnswerAndFeedback(q.id);
  renderCoach();
  toast("Evaluated ✅");
}

function savePracticeOne(){
  const q = getActiveQ();
  saveAnswerAndFeedback(q.id);

  const a = run.answers[q.id];
  if(!a) return;

  const session = {
    id: `practice_${Date.now()}`,
    createdAt: nowISO(),
    mode: "Practice",
    items: [{
      qid: q.id,
      prompt: q.prompt,
      category: q.category,
      difficulty: q.difficulty,
      answer: a.answer,
      feedback: a.feedback,
      secondsSpent: a.secondsSpent
    }]
  };
  state.sessions = [session, ...state.sessions].slice(0, 30);
  persist();
  renderHistory();
  renderCoach();
  toast("Saved ✅");
}

function nextInMock(){
  if(mode !== "Mock"){ pauseRun(); return; }

  const currentQ = getActiveQ();
  saveAnswerAndFeedback(currentQ.id);

  const nextIndex = run.index + 1;
  if(nextIndex >= run.queue.length){
    finishMock();
    return;
  }
  run.index = nextIndex;
  const nextQId = run.queue[nextIndex];
  setActiveQuestion(nextQId);
  secondsLeft = state.profile.timePerQuestionSec;
  startTimer();
  renderCoach();
}

function finishMock(){
  stopTimer();
  run.isRunning = false;

  const items = run.queue.map(qid=>{
    const q = QUESTION_BANK.find(x=>x.id===qid);
    const a = run.answers[qid] || { answer:"", secondsSpent:0, feedback:getFeedback("", q.category) };
    return {
      qid,
      prompt: q.prompt,
      category: q.category,
      difficulty: q.difficulty,
      answer: a.answer,
      feedback: a.feedback,
      secondsSpent: a.secondsSpent
    };
  });

  const session = {
    id: run.runId || `run_${Date.now()}`,
    createdAt: run.startedAt || nowISO(),
    mode: "Mock",
    items
  };
  state.sessions = [session, ...state.sessions].slice(0, 30);
  persist();
  renderHistory();
  renderCoach();
  toast("Mock finished ✅ Saved to history.");
}

// Answer change (live feedback)
function onAnswerChange(){
  renderCoach();
}

// Dictation
function startDictation(){
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SpeechRecognition){
    alert("Speech recognition not supported here. Try Chrome.");
    return;
  }
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  let finalText = "";

  recognition.onresult = (event)=>{
    let interim = "";
    for(let i = event.resultIndex; i < event.results.length; i++){
      const transcript = event.results[i][0].transcript;
      if(event.results[i].isFinal) finalText += transcript + " ";
      else interim += transcript;
    }
    const combined = (els.answerBox.value + " " + finalText + interim).replace(/\s+/g," ").trimStart();
    els.answerBox.value = combined;
    finalText = "";
    onAnswerChange();
  };
  recognition.onend = ()=> { listening = false; renderCoach(); };
  recognition.onerror = ()=> { listening = false; renderCoach(); };

  listening = true;
  renderCoach();
  recognition.start();
}

function stopDictation(){
  if(recognition){
    recognition.stop();
    recognition = null;
  }
  listening = false;
  renderCoach();
}

// Toast (tiny)
let toastTimer = null;
function toast(msg){
  let el = document.getElementById("toast");
  if(!el){
    el = document.createElement("div");
    el.id = "toast";
    el.style.position = "fixed";
    el.style.bottom = "18px";
    el.style.left = "50%";
    el.style.transform = "translateX(-50%)";
    el.style.padding = "10px 12px";
    el.style.borderRadius = "999px";
    el.style.border = "1px solid rgba(255,255,255,0.14)";
    el.style.background = "rgba(0,0,0,0.55)";
    el.style.backdropFilter = "blur(10px)";
    el.style.color = "rgba(255,255,255,0.88)";
    el.style.fontSize = "12px";
    el.style.zIndex = "9999";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = "1";
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ el.style.opacity = "0"; }, 1600);
}
