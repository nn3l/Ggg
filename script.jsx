import { useState, useEffect, useRef, useCallback } from "react";

const SYMBOLS = ["🍒", "🍋", "🍊", "🍇", "🔔", "⭐", "💎", "7️⃣"];
const WEIGHTS =  [ 20,   18,   16,   14,   12,   10,   7,    3  ];

const PAYOUTS = {
  "7️⃣-7️⃣-7️⃣": { label: "JACKPOT!!!",  mult: 500, color: "#FFD700" },
  "💎-💎-💎":   { label: "DIAMOND",     mult: 100, color: "#00FFFF" },
  "⭐-⭐-⭐":    { label: "STAR",        mult: 50,  color: "#FF69B4" },
  "🔔-🔔-🔔":   { label: "BELLS",       mult: 30,  color: "#FFA500" },
  "🍇-🍇-🍇":   { label: "GRAPES",      mult: 20,  color: "#9B59B6" },
  "🍊-🍊-🍊":   { label: "ORANGE",      mult: 15,  color: "#FF6600" },
  "🍋-🍋-🍋":   { label: "LEMON",       mult: 10,  color: "#FFFF00" },
  "🍒-🍒-🍒":   { label: "CHERRIES",    mult: 8,   color: "#FF1744" },
};

function weightedRandom() {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) return SYMBOLS[i];
  }
  return SYMBOLS[SYMBOLS.length - 1];
}

function generateReel() {
  return Array.from({ length: 20 }, () => weightedRandom());
}

function Particle({ x, y, color }) {
  const style = {
    position: "fixed",
    left: x,
    top: y,
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: color,
    pointerEvents: "none",
    animation: "particleFly 1.2s ease-out forwards",
    boxShadow: `0 0 6px ${color}`,
  };
  return <div style={style} />;
}

export default function SlotMachine() {
  const [coins, setCoins] = useState(1000);
  const [bet, setBet] = useState(10);
  const [reels, setReels] = useState([["🍒", "7️⃣", "💎"], ["🍋", "🔔", "⭐"], ["🍊", "🍇", "7️⃣"]]);
  const [spinning, setSpinning] = useState([false, false, false]);
  const [result, setResult] = useState(null);
  const [totalWon, setTotalWon] = useState(0);
  const [totalSpins, setTotalSpins] = useState(0);
  const [particles, setParticles] = useState([]);
  const [shaking, setShaking] = useState(false);
  const [glowing, setGlowing] = useState(false);
  const [history, setHistory] = useState([]);
  const spinIntervals = useRef([null, null, null]);
  const particleId = useRef(0);

  const spawnParticles = useCallback((color = "#FFD700") => {
    const newP = Array.from({ length: 40 }, () => ({
      id: particleId.current++,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight * 0.7,
      color,
    }));
    setParticles(p => [...p, ...newP]);
    setTimeout(() => setParticles(p => p.filter(x => !newP.find(n => n.id === x.id))), 1500);
  }, []);

  const spin = useCallback(() => {
    if (spinning.some(Boolean)) return;
    if (coins < bet) { setResult({ label: "TIDAK CUKUP KOIN!", mult: 0, color: "#ff4444" }); return; }

    setCoins(c => c - bet);
    setResult(null);
    setTotalSpins(s => s + 1);

    const finalSymbols = [weightedRandom(), weightedRandom(), weightedRandom()];
    const reelData = reels.map((_, i) => {
      const strip = generateReel();
      strip[strip.length - 1] = finalSymbols[i];
      return strip;
    });

    setSpinning([true, true, true]);

    reelData.forEach((strip, reelIdx) => {
      let frame = 0;
      const delay = reelIdx * 350;
      const stopFrame = 60 + reelIdx * 20;

      setTimeout(() => {
        spinIntervals.current[reelIdx] = setInterval(() => {
          frame++;
          setReels(prev => {
            const updated = [...prev];
            updated[reelIdx] = [
              strip[frame % strip.length],
              strip[(frame + 1) % strip.length],
              strip[(frame + 2) % strip.length],
            ];
            return updated;
          });
          if (frame >= stopFrame) {
            clearInterval(spinIntervals.current[reelIdx]);
            setReels(prev => {
              const updated = [...prev];
              updated[reelIdx] = [finalSymbols[reelIdx], finalSymbols[reelIdx], finalSymbols[reelIdx]];
              return updated;
            });
            setSpinning(prev => {
              const updated = [...prev];
              updated[reelIdx] = false;
              if (reelIdx === 2) {
                const key = finalSymbols.join("-");
                const payout = PAYOUTS[key];
                if (payout) {
                  const won = bet * payout.mult;
                  setCoins(c => c + won);
                  setTotalWon(t => t + won);
                  setResult({ ...payout, won });
                  setGlowing(true);
                  setTimeout(() => setGlowing(false), 2000);
                  spawnParticles(payout.color);
                  setHistory(h => [{ symbols: finalSymbols, won, label: payout.label }, ...h.slice(0, 9)]);
                } else {
                  // Check partial
                  if (finalSymbols[0] === finalSymbols[1] || finalSymbols[1] === finalSymbols[2]) {
                    const won = bet * 2;
                    setCoins(c => c + won);
                    setTotalWon(t => t + won);
                    setResult({ label: "HAMPIR!", mult: 2, color: "#aaaaff", won });
                    setHistory(h => [{ symbols: finalSymbols, won, label: "HAMPIR!" }, ...h.slice(0, 9)]);
                  } else {
                    setResult({ label: "TIDAK MENANG", mult: 0, color: "#666", won: 0 });
                    setShaking(true);
                    setTimeout(() => setShaking(false), 500);
                    setHistory(h => [{ symbols: finalSymbols, won: 0, label: "Kalah" }, ...h.slice(0, 9)]);
                  }
                }
              }
              return updated;
            });
          }
        }, 50);
      }, delay);
    });
  }, [spinning, coins, bet, reels, spawnParticles]);

  useEffect(() => {
    const handleKey = (e) => { if (e.code === "Space") spin(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [spin]);

  const adjustBet = (delta) => {
    setBet(b => Math.max(5, Math.min(b + delta, Math.min(500, coins))));
  };

  const isSpinning = spinning.some(Boolean);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Orbitron:wght@400;700;900&family=Space+Mono&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #000;
          min-height: 100vh;
          font-family: 'Space Mono', monospace;
        }

        .machine-wrap {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(ellipse at center, #1a0a2e 0%, #000 70%);
          padding: 20px;
          flex-direction: column;
          gap: 20px;
        }

        .machine {
          background: linear-gradient(160deg, #1c1c2e, #0d0d1a);
          border-radius: 24px;
          border: 2px solid #FFD700;
          box-shadow:
            0 0 60px rgba(255,215,0,0.3),
            0 0 120px rgba(255,215,0,0.1),
            inset 0 0 40px rgba(0,0,0,0.8);
          padding: 32px 28px 28px;
          width: 100%;
          max-width: 440px;
          position: relative;
          transition: box-shadow 0.3s;
        }

        .machine.glowing {
          box-shadow:
            0 0 80px rgba(255,215,0,0.6),
            0 0 160px rgba(255,215,0,0.3),
            inset 0 0 40px rgba(255,215,0,0.1);
        }

        .machine.shaking {
          animation: shake 0.4s ease-in-out;
        }

        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }

        .title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 3rem;
          letter-spacing: 8px;
          text-align: center;
          background: linear-gradient(135deg, #FFD700, #FFA500, #FFD700);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-shadow: none;
          margin-bottom: 8px;
          filter: drop-shadow(0 0 20px rgba(255,215,0,0.5));
        }

        .subtitle {
          text-align: center;
          font-size: 0.6rem;
          letter-spacing: 6px;
          color: #888;
          margin-bottom: 24px;
          text-transform: uppercase;
        }

        .reels-container {
          display: flex;
          gap: 10px;
          background: #000;
          border-radius: 16px;
          padding: 16px 12px;
          border: 2px solid #333;
          box-shadow: inset 0 0 30px rgba(0,0,0,0.9);
          margin-bottom: 20px;
          position: relative;
          overflow: hidden;
        }

        .reels-container::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 30%;
          background: linear-gradient(to bottom, rgba(0,0,0,0.8), transparent);
          pointer-events: none;
          z-index: 2;
        }

        .reels-container::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 30%;
          background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);
          pointer-events: none;
          z-index: 2;
        }

        .win-line {
          position: absolute;
          top: 50%; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, #FFD700, transparent);
          transform: translateY(-50%);
          z-index: 3;
          opacity: 0.6;
        }

        .reel {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
          align-items: center;
        }

        .symbol-cell {
          width: 100%;
          aspect-ratio: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2.8rem;
          border-radius: 10px;
          background: rgba(255,255,255,0.03);
          transition: all 0.05s;
          position: relative;
        }

        .symbol-cell.center {
          background: rgba(255,215,0,0.05);
          border: 1px solid rgba(255,215,0,0.15);
        }

        .spinning-reel .symbol-cell {
          animation: symbolBlur 0.1s ease-in-out infinite;
        }

        @keyframes symbolBlur {
          0%, 100% { filter: blur(0px); }
          50% { filter: blur(1px); }
        }

        .result-banner {
          text-align: center;
          padding: 12px;
          border-radius: 12px;
          margin-bottom: 16px;
          min-height: 60px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          transition: all 0.3s;
        }

        .result-label {
          font-family: 'Orbitron', sans-serif;
          font-size: 1.4rem;
          font-weight: 900;
          letter-spacing: 4px;
          filter: drop-shadow(0 0 8px currentColor);
        }

        .result-won {
          font-size: 0.75rem;
          opacity: 0.8;
          margin-top: 4px;
          letter-spacing: 2px;
        }

        .stats-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 8px;
          margin-bottom: 20px;
        }

        .stat-box {
          background: rgba(255,255,255,0.04);
          border: 1px solid #222;
          border-radius: 10px;
          padding: 10px 6px;
          text-align: center;
        }

        .stat-label {
          font-size: 0.5rem;
          letter-spacing: 2px;
          color: #666;
          text-transform: uppercase;
          margin-bottom: 4px;
        }

        .stat-value {
          font-family: 'Orbitron', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          color: #FFD700;
        }

        .bet-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
          justify-content: center;
        }

        .bet-btn {
          background: rgba(255,255,255,0.06);
          border: 1px solid #444;
          color: #fff;
          width: 36px; height: 36px;
          border-radius: 8px;
          font-size: 1.2rem;
          cursor: pointer;
          transition: all 0.15s;
          display: flex; align-items: center; justify-content: center;
        }

        .bet-btn:hover {
          background: rgba(255,215,0,0.1);
          border-color: #FFD700;
        }

        .bet-display {
          font-family: 'Orbitron', sans-serif;
          font-size: 1.1rem;
          font-weight: 700;
          color: #FFD700;
          min-width: 80px;
          text-align: center;
          background: rgba(0,0,0,0.5);
          border: 1px solid #333;
          padding: 8px 12px;
          border-radius: 8px;
        }

        .bet-label {
          font-size: 0.6rem;
          letter-spacing: 3px;
          color: #666;
          text-transform: uppercase;
        }

        .bet-presets {
          display: flex;
          gap: 6px;
          justify-content: center;
          margin-bottom: 16px;
        }

        .preset-btn {
          background: rgba(255,255,255,0.04);
          border: 1px solid #333;
          color: #aaa;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.65rem;
          font-family: 'Space Mono', monospace;
          cursor: pointer;
          transition: all 0.15s;
          letter-spacing: 1px;
        }

        .preset-btn:hover {
          background: rgba(255,215,0,0.08);
          border-color: #FFD700;
          color: #FFD700;
        }

        .spin-btn {
          width: 100%;
          padding: 18px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 1.8rem;
          letter-spacing: 8px;
          border: none;
          border-radius: 14px;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: all 0.2s;
          background: linear-gradient(135deg, #FFD700, #FFA500);
          color: #000;
          box-shadow: 0 0 20px rgba(255,165,0,0.4), 0 4px 15px rgba(0,0,0,0.3);
        }

        .spin-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 0 40px rgba(255,165,0,0.6), 0 6px 20px rgba(0,0,0,0.4);
        }

        .spin-btn:active:not(:disabled) {
          transform: translateY(1px);
        }

        .spin-btn:disabled {
          background: linear-gradient(135deg, #555, #333);
          color: #888;
          cursor: not-allowed;
          box-shadow: none;
        }

        .spin-btn::after {
          content: '';
          position: absolute;
          top: 0; left: -100%;
          width: 60%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          animation: shimmer 2s infinite;
        }

        @keyframes shimmer {
          0% { left: -100%; }
          100% { left: 200%; }
        }

        .paytable {
          margin-top: 16px;
          background: rgba(255,255,255,0.02);
          border: 1px solid #1a1a2e;
          border-radius: 12px;
          padding: 12px;
        }

        .paytable-title {
          font-size: 0.55rem;
          letter-spacing: 4px;
          color: #555;
          text-transform: uppercase;
          text-align: center;
          margin-bottom: 10px;
        }

        .paytable-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 5px;
        }

        .pay-item {
          text-align: center;
          padding: 6px 4px;
          border-radius: 6px;
          background: rgba(255,255,255,0.02);
          border: 1px solid #1a1a2e;
        }

        .pay-sym { font-size: 1.1rem; }
        .pay-mult {
          font-family: 'Orbitron', sans-serif;
          font-size: 0.55rem;
          font-weight: 700;
          margin-top: 2px;
        }

        @keyframes particleFly {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-200px) scale(0); opacity: 0; }
        }

        @keyframes winPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }

        .jackpot-text {
          animation: jackpotAnim 0.5s ease-in-out infinite;
        }

        @keyframes jackpotAnim {
          0%, 100% { transform: scale(1) rotate(-1deg); }
          50% { transform: scale(1.05) rotate(1deg); }
        }
      `}</style>

      <div className="machine-wrap">
        {particles.map(p => <Particle key={p.id} x={p.x} y={p.y} color={p.color} />)}

        <div className={`machine ${glowing ? "glowing" : ""} ${shaking ? "shaking" : ""}`}>
          <div className="title">LUCKY 777</div>
          <div className="subtitle">∙ Ultimate Casino Slots ∙</div>

          {/* Result Banner */}
          <div className="result-banner" style={{
            background: result ? `${result.color}15` : "rgba(255,255,255,0.02)",
            border: result ? `1px solid ${result.color}44` : "1px solid transparent",
          }}>
            {result ? (
              <>
                <div
                  className={`result-label ${result.mult >= 100 ? "jackpot-text" : ""}`}
                  style={{ color: result.color }}
                >
                  {result.label}
                </div>
                {result.won > 0 && (
                  <div className="result-won" style={{ color: result.color }}>
                    +{result.won.toLocaleString()} KOIN
                  </div>
                )}
              </>
            ) : (
              <div style={{ color: "#333", fontSize: "0.7rem", letterSpacing: "3px" }}>
                {isSpinning ? "⟳ MEMUTAR..." : "TEKAN SPIN"}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="stats-row">
            <div className="stat-box">
              <div className="stat-label">Koin</div>
              <div className="stat-value" style={{ fontSize: coins > 9999 ? "0.8rem" : "1rem" }}>
                {coins.toLocaleString()}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Total Menang</div>
              <div className="stat-value" style={{ fontSize: "0.8rem", color: "#4CAF50" }}>
                {totalWon.toLocaleString()}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Putaran</div>
              <div className="stat-value" style={{ color: "#888" }}>
                {totalSpins}
              </div>
            </div>
          </div>

          {/* Reels */}
          <div className="reels-container">
            <div className="win-line" />
            {reels.map((symbols, reelIdx) => (
              <div key={reelIdx} className={`reel ${spinning[reelIdx] ? "spinning-reel" : ""}`}>
                {symbols.map((sym, i) => (
                  <div key={i} className={`symbol-cell ${i === 1 ? "center" : ""}`}>
                    {sym}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Bet Controls */}
          <div className="bet-label" style={{ textAlign: "center", marginBottom: 8 }}>Taruhan</div>
          <div className="bet-row">
            <button className="bet-btn" onClick={() => adjustBet(-10)}>−</button>
            <button className="bet-btn" onClick={() => adjustBet(-50)} style={{ fontSize: "0.8rem" }}>−−</button>
            <div className="bet-display">🪙 {bet}</div>
            <button className="bet-btn" onClick={() => adjustBet(50)} style={{ fontSize: "0.8rem" }}>++</button>
            <button className="bet-btn" onClick={() => adjustBet(10)}>+</button>
          </div>

          <div className="bet-presets">
            {[5, 10, 25, 50, 100, 250].map(v => (
              <button key={v} className="preset-btn" onClick={() => setBet(Math.min(v, coins))}>
                {v}
              </button>
            ))}
          </div>

          {/* Spin Button */}
          <button className="spin-btn" onClick={spin} disabled={isSpinning || coins < bet}>
            {isSpinning ? "⟳  MEMUTAR" : "SPIN"}
          </button>

          {/* Paytable */}
          <div className="paytable">
            <div className="paytable-title">∙ Tabel Pembayaran ∙</div>
            <div className="paytable-grid">
              {Object.entries(PAYOUTS).map(([key, val]) => {
                const sym = key.split("-")[0];
                return (
                  <div key={key} className="pay-item" style={{ borderColor: `${val.color}22` }}>
                    <div className="pay-sym">{sym}{sym}{sym}</div>
                    <div className="pay-mult" style={{ color: val.color }}>×{val.mult}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ textAlign: "center", marginTop: 10, fontSize: "0.5rem", color: "#333", letterSpacing: "2px" }}>
            SPASI = SPIN CEPAT • 2 SAMA = ×2
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div style={{
            width: "100%", maxWidth: 440,
            background: "rgba(255,255,255,0.02)",
            border: "1px solid #1a1a2e",
            borderRadius: 12,
            padding: "12px 16px",
          }}>
            <div style={{ fontSize: "0.5rem", letterSpacing: 4, color: "#444", marginBottom: 8, textAlign: "center" }}>
              RIWAYAT TERAKHIR
            </div>
            {history.slice(0, 5).map((h, i) => (
              <div key={i} style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "4px 0",
                borderBottom: "1px solid #111",
                opacity: 1 - i * 0.15,
              }}>
                <span style={{ fontSize: "1rem" }}>{h.symbols.join(" ")}</span>
                <span style={{
                  fontFamily: "Orbitron, sans-serif",
                  fontSize: "0.65rem",
                  color: h.won > 0 ? "#4CAF50" : "#555",
                }}>
                  {h.won > 0 ? `+${h.won}` : h.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
