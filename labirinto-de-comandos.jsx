import { useState, useEffect, useCallback } from "react";

const CELL = { EMPTY: 0, WALL: 1, START: 2, GOAL: 3 };
const DIR = { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };

const LEVELS = [
  {
    id: 1,
    title: "Nível 1 — Caminho Direto",
    grid: [
      [1,1,1,1,1,1,1],
      [1,2,0,0,0,3,1],
      [1,1,1,1,1,1,1],
    ],
    start: { r:1, c:1, dir: DIR.RIGHT },
    hint: "Tente ir 4 vezes para Frente!",
  },
  {
    id: 2,
    title: "Nível 2 — Primeira Curva",
    grid: [
      [1,1,1,1,1,1,1],
      [1,2,0,0,1,1,1],
      [1,1,1,0,1,1,1],
      [1,1,1,0,0,3,1],
      [1,1,1,1,1,1,1],
    ],
    start: { r:1, c:1, dir: DIR.RIGHT },
    hint: "Frente, Frente, Direita, Frente, Direita, Frente, Frente",
  },
  {
    id: 3,
    title: "Nível 3 — Labirinto",
    grid: [
      [1,1,1,1,1,1,1,1,1],
      [1,2,0,1,0,0,0,0,1],
      [1,1,0,1,0,1,1,0,1],
      [1,0,0,0,0,1,0,0,1],
      [1,0,1,1,1,1,0,1,1],
      [1,0,0,0,0,0,0,3,1],
      [1,1,1,1,1,1,1,1,1],
    ],
    start: { r:1, c:1, dir: DIR.DOWN },
    hint: "Explore! Lembre-se que você pode girar antes de avançar.",
  },
];

const DIR_ARROWS = ["⬆️","➡️","⬇️","⬅️"];
const DIR_DELTA = [[-1,0],[0,1],[1,0],[0,-1]];
const DIR_NAMES = ["Cima","Direita","Baixo","Esquerda"];

const MESSAGES_WALL = [
  "🤖 Bum! O robô bateu na parede. Parece que há um obstáculo nessa direção. Tente um caminho diferente!",
  "🧱 Ops! Existe uma parede bloqueando o caminho. Lembre-se: verifique se há um desvio antes de avançar!",
  "💥 Colisão com parede! Algoritmos precisam prever obstáculos. Que tal tentar girar antes de avançar?",
];
const MESSAGES_BOUNDS = [
  "🌍 O robô tentou sair do labirinto! Fique dentro dos limites do mapa.",
  "🚫 Fora dos limites! O robô não pode andar por aí. Reveja sua sequência!",
];
const MESSAGES_WRONG = [
  "📍 O robô seguiu todos os comandos, mas não chegou ao objetivo. Será que falta algum passo?",
  "🔍 Sequência executada! Mas o destino ainda não foi alcançado. Analise onde o robô parou e ajuste.",
  "🗺️ Quase lá! O robô terminou os comandos em outro lugar. Tente adicionar ou mudar alguns passos.",
];
const MESSAGES_WIN = [
  "🎉 INCRÍVEL! O robô chegou ao objetivo! Seu algoritmo funcionou perfeitamente!",
  "🏆 PARABÉNS! Sequência perfeita! Você é um(a) programador(a) de primeira!",
  "✨ ALGORITMO CAMPEÃO! O robô seguiu suas instruções e chegou lá. Muito bem!",
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export default function LabirintoDeComandos() {
  const [levelIdx, setLevelIdx] = useState(0);
  const [sequence, setSequence] = useState([]);
  const [robotPos, setRobotPos] = useState(null);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const [status, setStatus] = useState(null); // null | 'win' | 'fail'
  const [message, setMessage] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [animPos, setAnimPos] = useState(null);
  const [trail, setTrail] = useState([]);

  const level = LEVELS[levelIdx];

  const resetLevel = useCallback(() => {
    setSequence([]);
    setRobotPos({ r: level.start.r, c: level.start.c, dir: level.start.dir });
    setRunning(false);
    setStep(-1);
    setStatus(null);
    setMessage("");
    setShowHint(false);
    setAnimPos(null);
    setTrail([]);
  }, [level]);

  useEffect(() => { resetLevel(); }, [resetLevel]);

  function addCmd(cmd) {
    if (running) return;
    if (sequence.length >= 20) return;
    setSequence(s => [...s, cmd]);
  }

  function removeCmd(i) {
    if (running) return;
    setSequence(s => s.filter((_, idx) => idx !== i));
  }

  async function execute() {
    if (running || sequence.length === 0) return;
    setRunning(true);
    setStatus(null);
    setMessage("");
    setTrail([]);

    let pos = { r: level.start.r, c: level.start.c, dir: level.start.dir };
    const trailPath = [{ r: pos.r, c: pos.c }];

    for (let i = 0; i < sequence.length; i++) {
      setStep(i);
      await sleep(380);

      const cmd = sequence[i];
      let newPos = { ...pos };

      if (cmd === "F") {
        const [dr, dc] = DIR_DELTA[pos.dir];
        const nr = pos.r + dr, nc = pos.c + dc;
        if (nr < 0 || nr >= level.grid.length || nc < 0 || nc >= level.grid[0].length) {
          setAnimPos({ r: pos.r, c: pos.c, shake: true });
          await sleep(500);
          setMessage(pick(MESSAGES_BOUNDS));
          setStatus("fail");
          setRunning(false);
          setStep(-1);
          return;
        }
        if (level.grid[nr][nc] === CELL.WALL) {
          setAnimPos({ r: pos.r, c: pos.c, shake: true });
          await sleep(500);
          setMessage(pick(MESSAGES_WALL));
          setStatus("fail");
          setRunning(false);
          setStep(-1);
          return;
        }
        newPos = { ...pos, r: nr, c: nc };
      } else if (cmd === "L") {
        newPos = { ...pos, dir: (pos.dir + 3) % 4 };
      } else if (cmd === "R") {
        newPos = { ...pos, dir: (pos.dir + 1) % 4 };
      }

      pos = newPos;
      trailPath.push({ r: pos.r, c: pos.c });
      setRobotPos({ ...pos });
      setTrail([...trailPath]);
      setAnimPos({ r: pos.r, c: pos.c, shake: false });
    }

    await sleep(300);
    setStep(-1);
    setRunning(false);

    const goalFound = level.grid.some((row, ri) =>
      row.some((cell, ci) => cell === CELL.GOAL && ri === pos.r && ci === pos.c)
    );

    if (goalFound) {
      setStatus("win");
      setMessage(pick(MESSAGES_WIN));
    } else {
      setStatus("fail");
      setMessage(pick(MESSAGES_WRONG));
    }
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  const COLS = level.grid[0].length;
  const ROWS = level.grid.length;
  const CELL_SIZE = Math.min(56, Math.floor(320 / Math.max(COLS, ROWS)));

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)",
      fontFamily: "'Courier New', monospace",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "24px 16px",
      color: "#e0e0ff",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{
          fontSize: 13, letterSpacing: 6, color: "#7ee8fa",
          textTransform: "uppercase", marginBottom: 6,
        }}>Programação nas Escolas</div>
        <h1 style={{
          fontSize: 28, fontWeight: 900, margin: 0,
          background: "linear-gradient(90deg, #7ee8fa, #eec0c6)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: 2,
        }}>🤖 Labirinto de Comandos</h1>
        <div style={{ fontSize: 13, color: "#a0a0c0", marginTop: 4 }}>{level.title}</div>
      </div>

      {/* Level Selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {LEVELS.map((l, i) => (
          <button key={i} onClick={() => { setLevelIdx(i); }}
            style={{
              padding: "6px 16px", borderRadius: 20,
              border: `2px solid ${levelIdx === i ? "#7ee8fa" : "#444466"}`,
              background: levelIdx === i ? "rgba(126,232,250,0.15)" : "transparent",
              color: levelIdx === i ? "#7ee8fa" : "#888",
              cursor: "pointer", fontSize: 12, fontFamily: "inherit",
              transition: "all 0.2s",
            }}>
            N{l.id}
          </button>
        ))}
      </div>

      <div style={{
        display: "flex", flexWrap: "wrap", gap: 24,
        justifyContent: "center", width: "100%", maxWidth: 760,
      }}>
        {/* Grid */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{
            padding: 10, borderRadius: 12,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(126,232,250,0.2)",
            boxShadow: "0 0 30px rgba(126,232,250,0.08)",
          }}>
            {level.grid.map((row, ri) => (
              <div key={ri} style={{ display: "flex" }}>
                {row.map((cell, ci) => {
                  const isRobot = robotPos && robotPos.r === ri && robotPos.c === ci;
                  const isGoal = cell === CELL.GOAL;
                  const isWall = cell === CELL.WALL;
                  const isTrail = trail.some(t => t.r === ri && t.c === ci) && !isRobot && !isWall;
                  const isShaking = animPos?.shake && animPos.r === ri && animPos.c === ci;

                  return (
                    <div key={ci} style={{
                      width: CELL_SIZE, height: CELL_SIZE,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: isWall
                        ? "linear-gradient(135deg, #1a1a3a, #2a2a5a)"
                        : isTrail
                        ? "rgba(126,232,250,0.08)"
                        : "rgba(255,255,255,0.03)",
                      border: isWall
                        ? "1px solid #3a3a6a"
                        : "1px solid rgba(255,255,255,0.05)",
                      borderRadius: 4,
                      fontSize: CELL_SIZE * 0.52,
                      transition: "background 0.3s",
                      animation: isShaking ? "shake 0.4s ease" : "none",
                      position: "relative",
                      overflow: "hidden",
                    }}>
                      {isWall && (
                        <div style={{
                          position: "absolute", inset: 0,
                          background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 8px)",
                        }} />
                      )}
                      {isTrail && (
                        <div style={{
                          width: 6, height: 6, borderRadius: "50%",
                          background: "rgba(126,232,250,0.4)",
                        }} />
                      )}
                      {isRobot && (
                        <span style={{
                          display: "inline-block",
                          transform: `rotate(${robotPos.dir * 90}deg)`,
                          transition: "transform 0.3s ease",
                          filter: "drop-shadow(0 0 6px rgba(126,232,250,0.8))",
                        }}>🤖</span>
                      )}
                      {!isRobot && isGoal && (
                        <span style={{
                          animation: "pulse 1.2s ease-in-out infinite",
                          filter: "drop-shadow(0 0 8px gold)",
                        }}>🏆</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: "#666688", textAlign: "center" }}>
            Robô olha para: {DIR_NAMES[robotPos?.dir ?? level.start.dir]} {DIR_ARROWS[robotPos?.dir ?? level.start.dir]}
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 240 }}>
          {/* Command Buttons */}
          <div style={{
            padding: 16, borderRadius: 12,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(126,232,250,0.15)",
          }}>
            <div style={{ fontSize: 11, letterSpacing: 3, color: "#7ee8fa", marginBottom: 12, textTransform: "uppercase" }}>
              Comandos
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { cmd: "L", label: "⬅ Esquerda", color: "#eec0c6" },
                { cmd: "F", label: "⬆ Frente", color: "#7ee8fa" },
                { cmd: "R", label: "Direita ➡", color: "#c6eec0" },
              ].map(({ cmd, label, color }) => (
                <button key={cmd} onClick={() => addCmd(cmd)}
                  disabled={running || sequence.length >= 20}
                  style={{
                    padding: "10px 14px", borderRadius: 8,
                    border: `1.5px solid ${color}44`,
                    background: `${color}18`,
                    color, cursor: "pointer", fontSize: 13,
                    fontFamily: "inherit", fontWeight: 700,
                    flex: cmd === "F" ? "0 0 100%" : "1",
                    textAlign: "center",
                    transition: "all 0.15s",
                    opacity: running ? 0.5 : 1,
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Sequence */}
          <div style={{
            padding: 16, borderRadius: 12,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(126,232,250,0.15)",
            minHeight: 90,
          }}>
            <div style={{ fontSize: 11, letterSpacing: 3, color: "#7ee8fa", marginBottom: 10, textTransform: "uppercase", display: "flex", justifyContent: "space-between" }}>
              <span>Sequência ({sequence.length}/20)</span>
              {sequence.length > 0 && !running && (
                <span style={{ cursor: "pointer", color: "#ff8888" }} onClick={() => setSequence([])}>✕ Limpar</span>
              )}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, minHeight: 36 }}>
              {sequence.length === 0 && (
                <span style={{ color: "#444466", fontSize: 12, alignSelf: "center" }}>Adicione comandos acima...</span>
              )}
              {sequence.map((cmd, i) => (
                <span key={i} onClick={() => removeCmd(i)}
                  style={{
                    padding: "4px 9px", borderRadius: 6,
                    background: step === i
                      ? "rgba(126,232,250,0.35)"
                      : "rgba(126,232,250,0.1)",
                    border: step === i
                      ? "1.5px solid #7ee8fa"
                      : "1.5px solid rgba(126,232,250,0.2)",
                    color: "#7ee8fa", fontSize: 13, cursor: running ? "default" : "pointer",
                    fontWeight: 700,
                    transform: step === i ? "scale(1.15)" : "scale(1)",
                    transition: "all 0.2s",
                    boxShadow: step === i ? "0 0 10px rgba(126,232,250,0.4)" : "none",
                  }}>
                  {cmd === "F" ? "⬆" : cmd === "L" ? "⬅" : "➡"}
                </span>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={execute}
              disabled={running || sequence.length === 0}
              style={{
                flex: 2, padding: "12px 0", borderRadius: 10,
                border: "none",
                background: running || sequence.length === 0
                  ? "#333355"
                  : "linear-gradient(90deg, #7ee8fa, #6ec6e8)",
                color: running || sequence.length === 0 ? "#666688" : "#0f0c29",
                cursor: running || sequence.length === 0 ? "not-allowed" : "pointer",
                fontSize: 14, fontWeight: 900, fontFamily: "inherit",
                letterSpacing: 1,
                transition: "all 0.2s",
              }}>
              {running ? "⏳ Executando..." : "▶ Executar"}
            </button>
            <button onClick={resetLevel} disabled={running}
              style={{
                flex: 1, padding: "12px 0", borderRadius: 10,
                border: "1.5px solid #444466",
                background: "transparent", color: "#888",
                cursor: running ? "not-allowed" : "pointer",
                fontSize: 13, fontFamily: "inherit",
              }}>
              ↺ Reset
            </button>
          </div>

          {/* Hint */}
          <div>
            <button onClick={() => setShowHint(h => !h)}
              style={{
                background: "transparent", border: "none",
                color: "#666688", cursor: "pointer", fontSize: 12,
                fontFamily: "inherit", textDecoration: "underline",
              }}>
              {showHint ? "🙈 Esconder dica" : "💡 Ver dica"}
            </button>
            {showHint && (
              <div style={{
                marginTop: 8, padding: "10px 14px", borderRadius: 8,
                background: "rgba(238,192,198,0.1)",
                border: "1px dashed rgba(238,192,198,0.3)",
                fontSize: 12, color: "#eec0c6", lineHeight: 1.6,
              }}>
                {level.hint}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div style={{
          marginTop: 24, maxWidth: 520, width: "100%",
          padding: "16px 20px", borderRadius: 12,
          background: status === "win"
            ? "rgba(198,238,192,0.12)"
            : "rgba(238,192,198,0.10)",
          border: `1.5px solid ${status === "win" ? "rgba(198,238,192,0.4)" : "rgba(238,192,198,0.35)"}`,
          color: status === "win" ? "#c6eec0" : "#eec0c6",
          fontSize: 14, lineHeight: 1.7, textAlign: "center",
          animation: "fadeIn 0.4s ease",
        }}>
          {message}
          {status === "win" && levelIdx < LEVELS.length - 1 && (
            <div style={{ marginTop: 12 }}>
              <button onClick={() => setLevelIdx(i => i + 1)}
                style={{
                  padding: "8px 20px", borderRadius: 8,
                  background: "rgba(198,238,192,0.2)",
                  border: "1.5px solid rgba(198,238,192,0.5)",
                  color: "#c6eec0", cursor: "pointer",
                  fontFamily: "inherit", fontSize: 13, fontWeight: 700,
                }}>
                Próximo Nível →
              </button>
            </div>
          )}
          {status === "win" && levelIdx === LEVELS.length - 1 && (
            <div style={{ marginTop: 8, fontSize: 12, color: "#a0c0a0" }}>
              🎓 Você completou todos os níveis! Você já sabe pensar como um programador!
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes shake {
          0%,100%{transform:translateX(0)}
          20%{transform:translateX(-5px)}
          40%{transform:translateX(5px)}
          60%{transform:translateX(-4px)}
          80%{transform:translateX(4px)}
        }
        @keyframes pulse {
          0%,100%{transform:scale(1)}
          50%{transform:scale(1.2)}
        }
        @keyframes fadeIn {
          from{opacity:0;transform:translateY(8px)}
          to{opacity:1;transform:translateY(0)}
        }
        button:not(:disabled):hover { opacity: 0.85; transform: translateY(-1px); }
      `}</style>
    </div>
  );
}
