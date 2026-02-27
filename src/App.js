import { useState, useEffect, useRef, useCallback } from "react";

// ─── Math Generator ───────────────────────────────────────────────────────────
function generateQuestion() {
  const ops = ["+", "-", "×", "÷"];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a, b, answer;

  if (op === "+") {
    a = Math.floor(Math.random() * 90) + 10;
    b = Math.floor(Math.random() * 90) + 10;
    answer = a + b;
  } else if (op === "-") {
    a = Math.floor(Math.random() * 90) + 10;
    b = Math.floor(Math.random() * (a - 10)) + 1;
    answer = a - b;
  } else if (op === "×") {
    a = Math.floor(Math.random() * 12) + 3;
    b = Math.floor(Math.random() * 12) + 3;
    answer = a * b;
  } else {
    b = Math.floor(Math.random() * 11) + 2;
    answer = Math.floor(Math.random() * 20) + 2;
    a = b * answer;
  }

  return { a, b, op, answer };
}

// ─── Web Audio Drum Sounds ────────────────────────────────────────────────────
function useAudio() {
  const ctxRef = useRef(null);

  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  };

  const playKick = () => {
    const ctx = getCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.setValueAtTime(150, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    g.gain.setValueAtTime(1, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start(ctx.currentTime); o.stop(ctx.currentTime + 0.5);
  };

  const playSnare = () => {
    const ctx = getCtx();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass"; filter.frequency.value = 1000;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.8, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    src.start(ctx.currentTime); src.stop(ctx.currentTime + 0.2);
  };

  const playHihat = (open = false) => {
    const ctx = getCtx();
    const buf = ctx.createBuffer(1, ctx.sampleRate * (open ? 0.4 : 0.08), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass"; filter.frequency.value = 7000;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.5, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (open ? 0.4 : 0.08));
    src.start(); src.stop(ctx.currentTime + (open ? 0.4 : 0.08));
  };

  const playTom = (freq = 120) => {
    const ctx = getCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 0.3, ctx.currentTime + 0.3);
    g.gain.setValueAtTime(0.9, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    o.start(); o.stop(ctx.currentTime + 0.3);
  };

  const playCrash = () => {
    const ctx = getCtx();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 5000; filter.Q.value = 0.5;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.6, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    src.start(); src.stop(ctx.currentTime + 0.8);
  };

  return { playKick, playSnare, playHihat, playTom, playCrash };
}

// ─── Drum Kit Component ───────────────────────────────────────────────────────
function DrumKit({ timeLeft }) {
  const audio = useAudio();
  const [active, setActive] = useState(null);

  const hit = (id, fn) => {
    fn();
    setActive(id);
    setTimeout(() => setActive(null), 150);
  };

  const drums = [
    { id: "crash", label: "CRASH", emoji: "💥", color: "#ff6b6b", fn: audio.playCrash, size: "large", col: "1 / 3" },
    { id: "hihat-o", label: "OPEN HH", emoji: "🔔", color: "#ffd93d", fn: () => audio.playHihat(true), size: "medium" },
    { id: "hihat-c", label: "CLOSED HH", emoji: "🎵", color: "#ffd93d", fn: () => audio.playHihat(false), size: "medium" },
    { id: "tom1", label: "TOM 1", emoji: "🥁", color: "#6bcb77", fn: () => audio.playTom(200), size: "medium" },
    { id: "tom2", label: "TOM 2", emoji: "🥁", color: "#4d96ff", fn: () => audio.playTom(150), size: "medium" },
    { id: "snare", label: "SNARE", emoji: "💢", color: "#ff9f43", fn: audio.playSnare, size: "large", col: "1 / 3" },
    { id: "kick", label: "KICK", emoji: "💣", color: "#ee5a24", fn: audio.playKick, size: "large", col: "1 / 3" },
  ];

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <div style={{ padding: "16px", maxWidth: 420, margin: "0 auto" }}>
      <div style={{
        background: "linear-gradient(135deg, #1a1a2e, #16213e)",
        borderRadius: 20,
        padding: "20px",
        boxShadow: "0 0 40px rgba(255,107,107,0.3)"
      }}>
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: "#aaa", fontFamily: "monospace", letterSpacing: 3, textTransform: "uppercase" }}>
            Time Remaining
          </div>
          <div style={{
            fontSize: 52,
            fontFamily: "monospace",
            fontWeight: 900,
            color: timeLeft < 60 ? "#ff6b6b" : "#6bcb77",
            lineHeight: 1,
            textShadow: `0 0 20px ${timeLeft < 60 ? "#ff6b6b" : "#6bcb77"}`
          }}>
            {String(mins).padStart(2,"0")}:{String(secs).padStart(2,"0")}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {drums.map(d => (
            <button
              key={d.id}
              onPointerDown={() => hit(d.id, d.fn)}
              style={{
                gridColumn: d.col || undefined,
                background: active === d.id
                  ? d.color
                  : `radial-gradient(circle at 30% 30%, ${d.color}44, ${d.color}22)`,
                border: `2px solid ${d.color}`,
                borderRadius: 14,
                padding: d.size === "large" ? "18px 0" : "14px 0",
                cursor: "pointer",
                color: "#fff",
                fontFamily: "'Courier New', monospace",
                fontWeight: 700,
                fontSize: d.size === "large" ? 16 : 13,
                letterSpacing: 1,
                transform: active === d.id ? "scale(0.95)" : "scale(1)",
                transition: "all 0.1s",
                boxShadow: active === d.id ? `0 0 24px ${d.color}` : `0 0 8px ${d.color}44`,
                userSelect: "none",
                WebkitUserSelect: "none",
                touchAction: "manipulation",
              }}
            >
              <div style={{ fontSize: 22, lineHeight: 1 }}>{d.emoji}</div>
              <div style={{ marginTop: 4 }}>{d.label}</div>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 14, textAlign: "center", fontSize: 12, color: "#666", fontFamily: "monospace" }}>
          TAP THE PADS TO PLAY 🎶
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const TOTAL = 10;
  const PASS = 8;
  const REWARD_SECS = 2 * 60;

  const [screen, setScreen] = useState("home"); // home | quiz | result | reward
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState(null); // null | "correct" | "wrong"
  const [timeLeft, setTimeLeft] = useState(REWARD_SECS);
  const [results, setResults] = useState([]);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  const startQuiz = () => {
    const qs = Array.from({ length: TOTAL }, generateQuestion);
    setQuestions(qs);
    setCurrent(0);
    setScore(0);
    setInput("");
    setFeedback(null);
    setResults([]);
    setScreen("quiz");
  };

  useEffect(() => {
    if (screen === "quiz" && inputRef.current) inputRef.current.focus();
  }, [screen, current]);

  const submit = () => {
    if (!input.trim() || feedback) return;
    const q = questions[current];
    const correct = parseInt(input.trim()) === q.answer;
    const newScore = correct ? score + 1 : score;
    setFeedback(correct ? "correct" : "wrong");
    setResults(r => [...r, { ...q, userAnswer: parseInt(input.trim()), correct }]);

    setTimeout(() => {
      setFeedback(null);
      setInput("");
      if (current + 1 >= TOTAL) {
        setScore(newScore);
        if (newScore >= PASS) {
          setTimeLeft(REWARD_SECS);
          setScreen("reward");
          timerRef.current = setInterval(() => {
            setTimeLeft(t => {
              if (t <= 1) { clearInterval(timerRef.current); setScreen("result"); return 0; }
              return t - 1;
            });
          }, 1000);
        } else {
          setScore(newScore);
          setScreen("result");
        }
      } else {
        setCurrent(c => c + 1);
        if (correct) setScore(newScore);
      }
    }, 800);
  };

  // cleanup
  useEffect(() => () => clearInterval(timerRef.current), []);

  const q = questions[current];

  const bgStyle = {
    minHeight: "100vh",
    background: "linear-gradient(160deg, #0f0c29, #302b63, #24243e)",
    fontFamily: "'Trebuchet MS', sans-serif",
    color: "#fff",
    overflowX: "hidden",
  };

  // HOME
  if (screen === "home") return (
    <div style={{ ...bgStyle, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ fontSize: 64, marginBottom: 8 }}>🧮</div>
      <h1 style={{
        fontSize: "clamp(28px, 8vw, 48px)",
        fontWeight: 900,
        background: "linear-gradient(90deg, #ffd93d, #ff6b6b, #6bcb77)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        textAlign: "center",
        margin: "0 0 8px"
      }}>Maths Challenge</h1>
      <p style={{ color: "#aaa", marginBottom: 32, textAlign: "center", fontSize: 15 }}>
        Answer 10 questions.<br/>
        Score <strong style={{ color: "#ffd93d" }}>8 or more</strong> and unlock <strong style={{ color: "#6bcb77" }}>2 minutes of drums! 🥁</strong>
      </p>
      <button
        onClick={startQuiz}
        style={{
          background: "linear-gradient(135deg, #6bcb77, #4d96ff)",
          border: "none",
          borderRadius: 50,
          padding: "18px 48px",
          fontSize: 20,
          fontWeight: 800,
          color: "#fff",
          cursor: "pointer",
          boxShadow: "0 8px 32px rgba(107,203,119,0.4)",
          letterSpacing: 1,
        }}
      >
        LET'S GO! 🚀
      </button>
    </div>
  );

  // QUIZ
  if (screen === "quiz") return (
    <div style={{ ...bgStyle, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      {/* Progress */}
      <div style={{ width: "100%", maxWidth: 380, marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#aaa", marginBottom: 8 }}>
          <span>Question {current + 1} of {TOTAL}</span>
          <span>Score: {score}</span>
          <button
            onClick={startQuiz}
            style={{
              background: "transparent",
              border: "1px solid #ffffff33",
              borderRadius: 20,
              padding: "4px 12px",
              fontSize: 12,
              color: "#aaa",
              cursor: "pointer",
              fontWeight: 600,
              letterSpacing: 0.5,
            }}
          >
            🔁 Restart
          </button>
        </div>
        <div style={{ height: 8, background: "#ffffff22", borderRadius: 99 }}>
          <div style={{
            height: "100%",
            background: "linear-gradient(90deg, #6bcb77, #4d96ff)",
            borderRadius: 99,
            width: `${((current) / TOTAL) * 100}%`,
            transition: "width 0.4s"
          }} />
        </div>
      </div>

      {/* Card */}
      <div style={{
        background: feedback === "correct" ? "linear-gradient(135deg, #1a3a2a, #1a2a3a)"
          : feedback === "wrong" ? "linear-gradient(135deg, #3a1a1a, #2a1a3a)"
          : "linear-gradient(135deg, #1a1a2e, #16213e)",
        borderRadius: 24,
        padding: "36px 28px",
        width: "100%",
        maxWidth: 380,
        textAlign: "center",
        boxShadow: feedback === "correct" ? "0 0 40px #6bcb7766"
          : feedback === "wrong" ? "0 0 40px #ff6b6b66"
          : "0 8px 40px #00000066",
        transition: "all 0.3s",
        border: feedback ? `2px solid ${feedback === "correct" ? "#6bcb77" : "#ff6b6b"}` : "2px solid #ffffff11"
      }}>
        {feedback && (
          <div style={{ fontSize: 40, marginBottom: 8 }}>
            {feedback === "correct" ? "✅" : "❌"}
          </div>
        )}
        <div style={{ fontSize: 13, color: "#aaa", letterSpacing: 3, marginBottom: 16, textTransform: "uppercase" }}>
          What is
        </div>
        <div style={{
          fontSize: "clamp(36px, 12vw, 56px)",
          fontWeight: 900,
          letterSpacing: -1,
          marginBottom: 28,
          color: "#fff"
        }}>
          {q.a} {q.op} {q.b} = ?
        </div>

        <input
          ref={inputRef}
          type="number"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && submit()}
          disabled={!!feedback}
          placeholder="Your answer"
          style={{
            width: "100%",
            boxSizing: "border-box",
            background: "#ffffff11",
            border: "2px solid #ffffff33",
            borderRadius: 12,
            padding: "14px 16px",
            fontSize: 22,
            fontWeight: 700,
            color: "#fff",
            textAlign: "center",
            outline: "none",
            marginBottom: 16,
          }}
        />
        <button
          onClick={submit}
          disabled={!!feedback || !input.trim()}
          style={{
            width: "100%",
            padding: "16px",
            borderRadius: 12,
            border: "none",
            background: feedback || !input.trim()
              ? "#ffffff22"
              : "linear-gradient(135deg, #ffd93d, #ff6b6b)",
            color: "#fff",
            fontSize: 17,
            fontWeight: 800,
            cursor: feedback || !input.trim() ? "default" : "pointer",
            letterSpacing: 1,
            transition: "all 0.2s",
          }}
        >
          CHECK ✓
        </button>

        {feedback === "wrong" && (
          <div style={{ marginTop: 12, color: "#ffd93d", fontSize: 14 }}>
            The answer was <strong>{q.answer}</strong>
          </div>
        )}
      </div>
    </div>
  );

  // RESULT
  if (screen === "result") {
    const passed = score >= PASS;
    return (
      <div style={{ ...bgStyle, padding: 24, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ maxWidth: 420, width: "100%", textAlign: "center", paddingTop: 32 }}>
          <div style={{ fontSize: 72 }}>{passed ? "🏆" : "💪"}</div>
          <h2 style={{
            fontSize: "clamp(28px, 8vw, 40px)",
            fontWeight: 900,
            color: passed ? "#6bcb77" : "#ff6b6b",
            margin: "8px 0"
          }}>
            {passed ? "Awesome Work!" : "Almost There!"}
          </h2>
          <div style={{ fontSize: 22, color: "#aaa", marginBottom: 8 }}>
            You scored <span style={{ color: "#ffd93d", fontWeight: 900, fontSize: 28 }}>{score}/{TOTAL}</span>
          </div>
          {!passed && (
            <p style={{ color: "#aaa", fontSize: 14, marginBottom: 16 }}>
              You need {PASS} to unlock the drums. Keep practising!
            </p>
          )}

          {/* Results list */}
          <div style={{ marginBottom: 24, textAlign: "left" }}>
            {results.map((r, i) => (
              <div key={i} style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: r.correct ? "#6bcb7722" : "#ff6b6b22",
                border: `1px solid ${r.correct ? "#6bcb7744" : "#ff6b6b44"}`,
                borderRadius: 10,
                padding: "8px 14px",
                marginBottom: 6,
                fontSize: 14,
              }}>
                <span style={{ fontWeight: 700, color: "#fff" }}>{r.a} {r.op} {r.b}</span>
                <span style={{ color: "#aaa" }}>You: <strong style={{ color: "#fff" }}>{r.userAnswer}</strong></span>
                {!r.correct && <span style={{ color: "#ffd93d" }}>✓ {r.answer}</span>}
                <span>{r.correct ? "✅" : "❌"}</span>
              </div>
            ))}
          </div>

          <button
            onClick={startQuiz}
            style={{
              background: "linear-gradient(135deg, #4d96ff, #6bcb77)",
              border: "none",
              borderRadius: 50,
              padding: "16px 40px",
              fontSize: 17,
              fontWeight: 800,
              color: "#fff",
              cursor: "pointer",
              boxShadow: "0 8px 24px #4d96ff44",
              letterSpacing: 1,
            }}
          >
            TRY AGAIN 🔁
          </button>
        </div>
      </div>
    );
  }

  // REWARD - DRUMS
  if (screen === "reward") return (
    <div style={bgStyle}>
      <div style={{ textAlign: "center", padding: "20px 16px 0" }}>
        <div style={{ fontSize: 13, color: "#6bcb77", letterSpacing: 3, textTransform: "uppercase", fontWeight: 700 }}>
          🎉 Reward Unlocked
        </div>
        <h2 style={{ fontSize: "clamp(22px, 6vw, 32px)", fontWeight: 900, margin: "4px 0 0", color: "#fff" }}>
          DRUM SESSION 🥁
        </h2>
      </div>
      <DrumKit timeLeft={timeLeft} />
    </div>
  );
}
