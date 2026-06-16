import { useState, useEffect, useCallback } from 'react';

// ─── STRATEGY ENGINE (BJA H17 Chart) ──────────────────────────────────────────
function getBasicStrategy(playerCards, dealerUpcard) {
  const dealerVal = cardValue(dealerUpcard);
  if (
    playerCards.length === 2 &&
    cardRank(playerCards[0]) === cardRank(playerCards[1])
  ) {
    const pairResult = getPairStrategy(cardRank(playerCards[0]), dealerVal);
    if (pairResult) return pairResult;
  }
  const total = handTotal(playerCards);
  const isSoft = isSoftHand(playerCards);
  if (playerCards.length === 2 && !isSoft) {
    if (total === 16 && [9, 10, 11].includes(dealerVal)) return 'SUR';
    if (total === 15 && dealerVal === 10) return 'SUR';
  }
  if (isSoft) return getSoftStrategy(total, dealerVal);
  return getHardStrategy(total, dealerVal);
}

function getPairStrategy(r, d) {
  if (r === 'A') return 'P';
  if (['10', 'J', 'Q', 'K'].includes(r)) return null;
  if (r === '9') return [2, 3, 4, 5, 6, 8, 9].includes(d) ? 'P' : 'S';
  if (r === '8') return 'P';
  if (r === '7') return d >= 2 && d <= 7 ? 'P' : 'H';
  if (r === '6') return d >= 2 && d <= 6 ? 'P' : 'H';
  if (r === '5') return null;
  if (r === '4') return [5, 6].includes(d) ? 'P' : 'H';
  if (r === '3') return d >= 2 && d <= 7 ? 'P' : 'H';
  if (r === '2') return d >= 2 && d <= 7 ? 'P' : 'H';
  return null;
}

function getSoftStrategy(total, d) {
  if (total >= 20) return 'S';
  if (total === 19) return d === 6 ? 'Ds' : 'S';
  if (total === 18) {
    if (d >= 2 && d <= 6) return 'D';
    if (d === 7 || d === 8) return 'S';
    return 'H';
  }
  if (total === 17) return d >= 3 && d <= 6 ? 'D' : 'H';
  if (total === 16) return d >= 4 && d <= 6 ? 'D' : 'H';
  if (total === 15) return d >= 4 && d <= 6 ? 'D' : 'H';
  if (total === 14) return d >= 5 && d <= 6 ? 'D' : 'H';
  if (total === 13) return d >= 5 && d <= 6 ? 'D' : 'H';
  return 'H';
}

function getHardStrategy(total, d) {
  if (total >= 17) return 'S';
  if (total >= 13 && total <= 16) return d >= 2 && d <= 6 ? 'S' : 'H';
  if (total === 12) return d >= 4 && d <= 6 ? 'S' : 'H';
  if (total === 11) return 'D';
  if (total === 10) return d >= 2 && d <= 9 ? 'D' : 'H';
  if (total === 9) return d >= 3 && d <= 6 ? 'D' : 'H';
  return 'H';
}

// ─── CARD UTILITIES ────────────────────────────────────────────────────────────
function cardRank(card) {
  return card.rank;
}
function cardValue(card) {
  if (!card) return 0;
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  if (card.rank === 'A') return 11;
  return parseInt(card.rank);
}
function hiLoValue(card) {
  const v = cardValue(card);
  if (v >= 2 && v <= 6) return 1;
  if (v >= 7 && v <= 9) return 0;
  return -1;
}
function handTotal(cards) {
  let total = 0,
    aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      total += 11;
    } else if (['J', 'Q', 'K'].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}
function isSoftHand(cards) {
  let total = 0,
    aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      total += 11;
    } else if (['J', 'Q', 'K'].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  return aces > 0 && total <= 21;
}
function isBlackjack(cards) {
  return cards.length === 2 && handTotal(cards) === 21;
}
function createDeck() {
  const ranks = [
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
    'K',
    'A',
  ];
  const suits = ['♠', '♥', '♦', '♣'];
  return ranks.flatMap((rank) =>
    suits.map((suit) => ({ rank, suit, id: Math.random() }))
  );
}
function createShoe(numDecks) {
  let shoe = [];
  for (let i = 0; i < numDecks; i++) shoe = shoe.concat(createDeck());
  return shuffle(shoe);
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function strategyLabel(s) {
  return (
    {
      H: 'Hit',
      S: 'Stand',
      D: 'Double (or Hit)',
      Ds: 'Double (or Stand)',
      P: 'Split',
      SUR: 'Surrender',
    }[s] || s
  );
}
function actionMatchesStrategy(action, strategy, canDouble, canSurrender) {
  if (strategy === 'SUR')
    return canSurrender ? action === 'surrender' : action === 'hit';
  if (strategy === 'P') return action === 'split';
  if (strategy === 'D')
    return canDouble ? action === 'double' : action === 'hit';
  if (strategy === 'Ds')
    return canDouble ? action === 'double' : action === 'stand';
  if (strategy === 'S') return action === 'stand';
  if (strategy === 'H') return action === 'hit';
  return false;
}
function resultColor(r) {
  if (r === 'win' || r === 'blackjack') return '#4ade80';
  if (r === 'lose' || r === 'bust') return '#f87171';
  if (r === 'push') return '#facc15';
  if (r === 'surrender') return '#a78bfa';
  return 'white';
}
function resultLabel(r) {
  return (
    {
      win: 'WIN',
      lose: 'LOSE',
      push: 'PUSH',
      blackjack: 'BLACKJACK!',
      bust: 'BUST',
      surrender: 'SURRENDER',
    }[r] || ''
  );
}
function payoutForResult(r, bet, doubled) {
  const b = doubled ? bet * 2 : bet;
  if (r === 'blackjack') return Math.floor(b * 1.5);
  if (r === 'win') return b;
  if (r === 'lose' || r === 'bust') return -b;
  if (r === 'surrender') return -Math.floor(b / 2);
  return 0; // push
}

// ─── PLAYING CARD ─────────────────────────────────────────────────────────────
function PlayingCard({ card, faceDown = false, small = false }) {
  const isRed = card && (card.suit === '♥' || card.suit === '♦');
  const w = small ? 38 : 52,
    h = small ? 54 : 76;
  const fs = small ? 9 : 12,
    suitFs = small ? 13 : 18;
  if (faceDown)
    return (
      <div
        style={{
          width: w,
          height: h,
          borderRadius: 7,
          border: '2px solid #c8a84b',
          background:
            'repeating-linear-gradient(135deg,#1a3a5c 0px,#1a3a5c 4px,#0d2035 4px,#0d2035 8px)',
          flexShrink: 0,
          boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
        }}
      />
    );
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 7,
        border: '1.5px solid #ccc',
        background: 'white',
        color: isRed ? '#c0392b' : '#1a1a2e',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '3px 4px',
        flexShrink: 0,
        boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
      }}
    >
      <div style={{ fontSize: fs, fontWeight: 'bold', lineHeight: 1.1 }}>
        {card.rank}
        <br />
        {card.suit}
      </div>
      <div style={{ fontSize: suitFs, textAlign: 'center' }}>{card.suit}</div>
      <div
        style={{
          fontSize: fs,
          fontWeight: 'bold',
          lineHeight: 1.1,
          transform: 'rotate(180deg)',
          alignSelf: 'flex-end',
        }}
      >
        {card.rank}
        <br />
        {card.suit}
      </div>
    </div>
  );
}

// ─── SESSION START SCREEN ─────────────────────────────────────────────────────
function SessionStart({ onStart }) {
  const [amount, setAmount] = useState('500');
  const presets = [100, 250, 500, 1000, 2500];
  const parsed = parseInt(amount.replace(/\D/g, '')) || 0;
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a1628',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: "'Inter',sans-serif",
        color: 'white',
      }}
    >
      <div style={{ fontSize: 48, marginBottom: 8 }}>🃏</div>
      <h1
        style={{
          color: '#c8a84b',
          fontSize: 26,
          fontWeight: 800,
          marginBottom: 4,
          letterSpacing: '-0.5px',
        }}
      >
        BJ Trainer
      </h1>
      <p
        style={{
          color: '#6b7280',
          fontSize: 13,
          marginBottom: 32,
          textAlign: 'center',
        }}
      >
        Practice perfect blackjack strategy & card counting
      </p>

      <div
        style={{
          background: '#0f2535',
          borderRadius: 16,
          padding: 24,
          width: '100%',
          maxWidth: 360,
          border: '1px solid #1a3a5c',
        }}
      >
        <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 12 }}>
          Session bankroll
        </div>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <span
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#c8a84b',
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            $
          </span>
          <input
            type="number"
            min="10"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{
              width: '100%',
              background: '#1a3a5c',
              border: '1px solid #c8a84b55',
              borderRadius: 10,
              padding: '12px 14px 12px 30px',
              color: 'white',
              fontSize: 22,
              fontWeight: 700,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 24,
            flexWrap: 'wrap',
          }}
        >
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => setAmount(String(p))}
              style={{
                flex: 1,
                minWidth: 48,
                padding: '7px 4px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                background: parsed === p ? '#c8a84b' : '#1a3a5c',
                color: parsed === p ? '#0a1628' : '#c8a84b',
              }}
            >
              ${p}
            </button>
          ))}
        </div>
        <button
          onClick={() => parsed >= 10 && onStart(parsed)}
          disabled={parsed < 10}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: 12,
            fontWeight: 700,
            fontSize: 16,
            border: 'none',
            cursor: parsed >= 10 ? 'pointer' : 'not-allowed',
            background:
              parsed >= 10
                ? 'linear-gradient(135deg,#c8a84b,#a07c28)'
                : '#1a3a5c',
            color: parsed >= 10 ? '#0a1628' : '#374151',
          }}
        >
          Start Session
        </button>
      </div>
    </div>
  );
}

// ─── SESSION END SCREEN ───────────────────────────────────────────────────────
function SessionEnd({ startBankroll, bankroll, stats, onRestart }) {
  const net = bankroll - startBankroll;
  const total = stats.correct + stats.incorrect;
  const pct = total === 0 ? 100 : Math.round((stats.correct / total) * 100);
  const weakHands = Object.entries(stats.mistakes)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5);
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a1628',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: "'Inter',sans-serif",
        color: 'white',
      }}
    >
      <div style={{ fontSize: 40, marginBottom: 8 }}>
        {net >= 0 ? '🎉' : '💸'}
      </div>
      <h2
        style={{
          color: '#c8a84b',
          fontSize: 22,
          fontWeight: 800,
          marginBottom: 4,
        }}
      >
        Session Over
      </h2>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>
        You ran out of chips
      </p>

      <div
        style={{
          background: '#0f2535',
          borderRadius: 16,
          padding: 20,
          width: '100%',
          maxWidth: 360,
          border: '1px solid #1a3a5c',
          marginBottom: 16,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 12,
            marginBottom: 20,
          }}
        >
          {[
            ['Started', `$${startBankroll}`],
            ['Net', `${net >= 0 ? '+' : ''}$${net}`],
            ['Accuracy', `${pct}%`],
          ].map(([l, v], i) => (
            <div
              key={l}
              style={{
                background: '#1a3a5c',
                borderRadius: 10,
                padding: '10px 6px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color:
                    i === 1 ? (net >= 0 ? '#4ade80' : '#f87171') : '#c8a84b',
                }}
              >
                {v}
              </div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>
                {l}
              </div>
            </div>
          ))}
        </div>

        {weakHands.length > 0 && (
          <>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 10 }}>
              Top mistakes this session
            </div>
            {weakHands.map(([key, data]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  background: '#1a3a5c',
                  borderRadius: 8,
                  padding: '8px 12px',
                  marginBottom: 6,
                }}
              >
                <div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{key}</span>
                  <span
                    style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6 }}
                  >
                    → {strategyLabel(data.correct)}
                  </span>
                </div>
                <span
                  style={{ color: '#f87171', fontWeight: 700, fontSize: 13 }}
                >
                  {data.count}×
                </span>
              </div>
            ))}
          </>
        )}
      </div>

      <button
        onClick={onRestart}
        style={{
          width: '100%',
          maxWidth: 360,
          padding: '14px',
          borderRadius: 12,
          fontWeight: 700,
          fontSize: 16,
          border: 'none',
          cursor: 'pointer',
          background: 'linear-gradient(135deg,#c8a84b,#a07c28)',
          color: '#0a1628',
        }}
      >
        New Session
      </button>
    </div>
  );
}

// ─── STATS MODAL ──────────────────────────────────────────────────────────────
function StatsModal({ stats, bankroll, startBankroll, onClose }) {
  const total = stats.correct + stats.incorrect;
  const pct = total === 0 ? 100 : Math.round((stats.correct / total) * 100);
  const net = bankroll - startBankroll;
  const weakHands = Object.entries(stats.mistakes)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10);
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
      }}
    >
      <div
        style={{
          background: '#0f2535',
          border: '1px solid #c8a84b',
          borderRadius: 18,
          padding: 22,
          width: '100%',
          maxWidth: 400,
          maxHeight: '85vh',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <h2
            style={{
              color: '#c8a84b',
              fontSize: 18,
              fontWeight: 700,
              margin: 0,
            }}
          >
            Session Stats
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#9ca3af',
              fontSize: 24,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: 10,
            marginBottom: 20,
          }}
        >
          {[
            ['Hands', total],
            ['Correct', stats.correct],
            ['Accuracy', pct + '%'],
            ['Net', `${net >= 0 ? '+' : ''}$${net}`],
          ].map(([l, v], i) => (
            <div
              key={l}
              style={{
                background: '#1a3a5c',
                borderRadius: 10,
                padding: '10px 6px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color:
                    i === 3 ? (net >= 0 ? '#4ade80' : '#f87171') : '#c8a84b',
                }}
              >
                {v}
              </div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>
                {l}
              </div>
            </div>
          ))}
        </div>
        {weakHands.length > 0 ? (
          <>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 10 }}>
              Weak hands (most mistakes)
            </div>
            {weakHands.map(([key, data]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#1a3a5c',
                  borderRadius: 8,
                  padding: '8px 12px',
                  marginBottom: 6,
                }}
              >
                <div>
                  <span
                    style={{ fontSize: 13, fontWeight: 600, color: 'white' }}
                  >
                    {key}
                  </span>
                  <span
                    style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6 }}
                  >
                    → {strategyLabel(data.correct)}
                  </span>
                </div>
                <span
                  style={{ color: '#f87171', fontWeight: 700, fontSize: 13 }}
                >
                  {data.count}×
                </span>
              </div>
            ))}
          </>
        ) : (
          <p style={{ color: '#4ade80', textAlign: 'center', fontSize: 14 }}>
            No mistakes yet — perfect play!
          </p>
        )}
      </div>
    </div>
  );
}

// ─── BET SELECTOR ─────────────────────────────────────────────────────────────
function BetSelector({ bankroll, currentBet, onBetChange, numHands }) {
  const chips = [5, 10, 25, 50, 100, 500].filter((c) => c <= bankroll);
  const maxBet = Math.floor(bankroll / numHands);

  function addChip(val) {
    const next = Math.min(currentBet + val, maxBet);
    onBetChange(next);
  }
  function clearBet() {
    onBetChange(Math.min(5, maxBet));
  }

  return (
    <div
      style={{
        padding: '12px 16px',
        background: '#071020',
        borderTop: '1px solid #1a3a5c',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <span style={{ fontSize: 12, color: '#9ca3af' }}>Bet per hand</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={clearBet}
            style={{
              fontSize: 11,
              color: '#9ca3af',
              background: '#1a3a5c',
              border: 'none',
              borderRadius: 6,
              padding: '4px 10px',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#c8a84b' }}>
            ${currentBet}
          </span>
        </div>
      </div>
      <div
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}
      >
        {chips.map((c) => (
          <button
            key={c}
            onClick={() => addChip(c)}
            disabled={currentBet >= maxBet}
            style={{
              flex: 1,
              minWidth: 44,
              padding: '9px 4px',
              borderRadius: 50,
              fontWeight: 700,
              fontSize: 12,
              border: '2px solid #c8a84b44',
              cursor: currentBet >= maxBet ? 'not-allowed' : 'pointer',
              background: '#1a3a5c',
              color: '#c8a84b',
              opacity: currentBet >= maxBet ? 0.4 : 1,
            }}
          >
            +{c}
          </button>
        ))}
      </div>
      {numHands > 1 && (
        <div
          style={{
            fontSize: 11,
            color: '#6b7280',
            textAlign: 'center',
            marginBottom: 8,
          }}
        >
          Total: ${currentBet * numHands} across {numHands} hands
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function BlackjackTrainer() {
  // Session
  const [sessionState, setSessionState] = useState('start'); // start | playing | end
  const [startBankroll, setStartBankroll] = useState(0);
  const [bankroll, setBankroll] = useState(0);
  const [currentBet, setCurrentBet] = useState(10);

  // Settings
  const [numDecks, setNumDecks] = useState(6);
  const [numHands, setNumHands] = useState(1);
  const [showStrategy, setShowStrategy] = useState(false);
  const [showCount, setShowCount] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Shoe
  const [shoe, setShoe] = useState(() => createShoe(6));
  const [cardsDealt, setCardsDealt] = useState(0);
  const [runningCount, setRunningCount] = useState(0);

  // Game
  const [phase, setPhase] = useState('betting'); // betting | playing | dealer | done
  const [dealerCards, setDealerCards] = useState([]);
  const [hands, setHands] = useState([]);
  const [activeHand, setActiveHand] = useState(0);
  // Track per-action mistakes during play (revealed at end)
  const [handMistakes, setHandMistakes] = useState([]); // [{handIdx, strategy}]

  // Stats
  const [stats, setStats] = useState({
    correct: 0,
    incorrect: 0,
    mistakes: {},
  });

  const totalCards = numDecks * 52;
  const deckPen = Math.round((cardsDealt / totalCards) * 100);
  const trueCount =
    cardsDealt > 0
      ? (runningCount / ((totalCards - cardsDealt) / 52)).toFixed(1)
      : '0.0';

  function startSession(amount) {
    setStartBankroll(amount);
    setBankroll(amount);
    setCurrentBet(Math.min(10, amount));
    setStats({ correct: 0, incorrect: 0, mistakes: {} });
    setShoe(createShoe(numDecks));
    setCardsDealt(0);
    setRunningCount(0);
    setPhase('betting');
    setHands([]);
    setDealerCards([]);
    setSessionState('playing');
  }

  const reshuffle = useCallback(() => {
    setShoe(createShoe(numDecks));
    setCardsDealt(0);
    setRunningCount(0);
    setPhase('betting');
    setHands([]);
    setDealerCards([]);
  }, [numDecks]);

  // ── Deal ────────────────────────────────────────────────────────────────────
  const dealHand = useCallback(() => {
    const totalBet = currentBet * numHands;
    if (totalBet > bankroll) return;

    let s = [...shoe];
    let dealt = cardsDealt;
    function draw() {
      if (s.length < 10) {
        s = createShoe(numDecks);
        dealt = 0;
      }
      dealt++;
      return s.shift();
    }
    const newHands = Array.from({ length: numHands }, () => ({
      cards: [draw(), draw()],
      done: false,
      result: null,
      doubled: false,
      surrendered: false,
      actionCount: 0,
    }));
    const upCard = draw();
    const holeCard = s.shift();
    dealt++; // hole card drawn but not counted yet
    const dCards = [upCard, holeCard];
    setShoe(s);
    setCardsDealt(dealt);
    setDealerCards(dCards);
    setHands(newHands);
    setActiveHand(0);
    setHandMistakes([]);
    setPhase('playing');
  }, [shoe, cardsDealt, numDecks, numHands, currentBet, bankroll]);

  // ── Player action ──────────────────────────────────────────────────────────
  const doAction = useCallback(
    (action) => {
      let s = [...shoe];
      let dealt = cardsDealt;
      function draw() {
        if (s.length < 10) {
          s = createShoe(numDecks);
          dealt = 0;
        }
        dealt++;
        return s.shift();
      }

      setHands((prev) => {
        const next = prev.map((h, i) => (i === activeHand ? { ...h } : h));
        const h = next[activeHand];

        // Evaluate strategy correctness for this action
        const strategy = getBasicStrategy(h.cards, dealerCards[0]);
        const canDouble = h.cards.length === 2 && !h.doubled;
        const canSurrender = h.cards.length === 2;
        const correct = actionMatchesStrategy(
          action,
          strategy,
          canDouble,
          canSurrender
        );
        h.actionCount = (h.actionCount || 0) + 1;

        setStats((p) => {
          const nxt = {
            ...p,
            correct: p.correct + (correct ? 1 : 0),
            incorrect: p.incorrect + (correct ? 0 : 1),
          };
          if (!correct) {
            const key = `${handTotal(h.cards)}${
              isSoftHand(h.cards) ? ' soft' : ''
            } vs ${dealerCards[0].rank}`;
            const m = { ...p.mistakes };
            m[key] = { count: (m[key]?.count || 0) + 1, correct: strategy };
            nxt.mistakes = m;
          }
          return nxt;
        });

        if (!correct) {
          setHandMistakes((pm) => [...pm, { handIdx: activeHand, strategy }]);
        }

        if (action === 'hit') {
          const card = draw();
          h.cards = [...h.cards, card];
          if (handTotal(h.cards) >= 21) h.done = true;
        } else if (action === 'stand') {
          h.done = true;
        } else if (action === 'double') {
          const card = draw();
          h.cards = [...h.cards, card];
          h.doubled = true;
          h.done = true;
        } else if (action === 'split') {
          const c1 = draw(),
            c2 = draw();
          next[activeHand] = {
            ...h,
            cards: [h.cards[0], c1],
            done: false,
            doubled: false,
            actionCount: 0,
          };
          next.splice(activeHand + 1, 0, {
            cards: [h.cards[1], c2],
            done: false,
            result: null,
            doubled: false,
            surrendered: false,
            actionCount: 0,
          });
        } else if (action === 'surrender') {
          h.surrendered = true;
          h.done = true;
        }
        return next;
      });

      setShoe(s);
      setCardsDealt(dealt);
    },
    [shoe, cardsDealt, numDecks, activeHand, dealerCards]
  );

  // Advance active hand
  useEffect(() => {
    if (phase !== 'playing' || hands.length === 0) return;
    let next = -1;
    for (let i = activeHand; i < hands.length; i++) {
      if (!hands[i].done) {
        next = i;
        break;
      }
    }
    if (next === -1) setPhase('dealer');
    else if (next !== activeHand) setActiveHand(next);
  }, [hands, activeHand, phase]);

  // Dealer plays — count ALL cards on table once hand is complete
  useEffect(() => {
    if (phase !== 'dealer') return;
    let s = [...shoe];
    let dealt = cardsDealt;
    function draw() {
      if (s.length < 10) {
        s = createShoe(numDecks);
        dealt = 0;
      }
      dealt++;
      return s.shift();
    }
    let dc = [...dealerCards];
    while (handTotal(dc) < 17 || (isSoftHand(dc) && handTotal(dc) === 17))
      dc.push(draw());
    const dealerTotal = handTotal(dc);
    const dealerBust = dealerTotal > 21;
    const dealerBJ = isBlackjack(dc);

    // Count ALL cards now visible: all dealer cards + all player cards
    const allPlayerCards = hands.flatMap((h) => h.cards);
    const newRC =
      runningCount +
      dc.reduce((sum, c) => sum + hiLoValue(c), 0) +
      allPlayerCards.reduce((sum, c) => sum + hiLoValue(c), 0);

    // Resolve hand results
    let bankrollDelta = 0;
    const resolvedHands = hands.map((h) => {
      if (h.surrendered) {
        bankrollDelta -= Math.floor(currentBet / 2);
        return { ...h, result: 'surrender' };
      }
      const pt = handTotal(h.cards),
        pBJ = isBlackjack(h.cards);
      let result;
      if (pt > 21) result = 'bust';
      else if (pBJ && dealerBJ) result = 'push';
      else if (pBJ) result = 'blackjack';
      else if (dealerBJ) result = 'lose';
      else if (dealerBust) result = 'win';
      else if (pt > dealerTotal) result = 'win';
      else if (pt === dealerTotal) result = 'push';
      else result = 'lose';
      bankrollDelta += payoutForResult(result, currentBet, h.doubled);
      return { ...h, result };
    });

    setHands(resolvedHands);
    setDealerCards(dc);
    setShoe(s);
    setCardsDealt(dealt);
    setRunningCount(newRC);
    setBankroll((prev) => prev + bankrollDelta);
    setPhase('done');
  }, [phase]);

  // Check bust after done
  useEffect(() => {
    if (phase === 'done') {
      setBankroll((prev) => {
        if (prev <= 0) {
          setTimeout(() => setSessionState('end'), 1200);
        }
        return prev;
      });
    }
  }, [phase]);

  const currentHand = hands[activeHand];
  const canAct = phase === 'playing' && currentHand && !currentHand.done;
  const canDouble =
    canAct && currentHand.cards.length === 2 && currentBet * 2 <= bankroll;
  const canSplit =
    canAct &&
    currentHand.cards.length === 2 &&
    cardRank(currentHand.cards[0]) === cardRank(currentHand.cards[1]);
  const canSurrender = canAct && currentHand.cards.length === 2;

  if (sessionState === 'start') return <SessionStart onStart={startSession} />;
  if (sessionState === 'end')
    return (
      <SessionEnd
        startBankroll={startBankroll}
        bankroll={bankroll}
        stats={stats}
        onRestart={() => setSessionState('start')}
      />
    );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#0a1628',
        fontFamily: "'Inter',sans-serif",
        color: 'white',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          background: '#071020',
          borderBottom: '1px solid #1a3a5c',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20 }}>🃏</span>
          <span
            style={{
              fontWeight: 700,
              color: '#c8a84b',
              fontSize: 15,
              letterSpacing: '0.5px',
            }}
          >
            BJ Trainer
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 10, color: '#6b7280' }}>Bankroll</div>
            <div
              style={{
                fontSize: 17,
                fontWeight: 700,
                color: bankroll <= startBankroll * 0.25 ? '#f87171' : '#4ade80',
              }}
            >
              ${bankroll}
            </div>
          </div>
          <button
            onClick={() => setShowStats(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              background: '#1a3a5c',
              color: '#c8a84b',
              border: '1px solid #c8a84b33',
              cursor: 'pointer',
            }}
          >
            📊 Stats
          </button>
        </div>
      </div>

      {/* Settings */}
      <div
        style={{
          padding: '8px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
          background: '#0d1e30',
          borderBottom: '1px solid #1a3a5c',
        }}
      >
        <SegControl
          label="Decks"
          options={[1, 2, 6, 8]}
          value={numDecks}
          onChange={(d) => {
            setNumDecks(d);
            reshuffle();
          }}
        />
        <SegControl
          label="Hands"
          options={[1, 2, 3]}
          value={numHands}
          onChange={setNumHands}
        />
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          <Toggle
            label="Hint"
            active={showStrategy}
            onToggle={() => setShowStrategy((v) => !v)}
          />
          <Toggle
            label="Count"
            active={showCount}
            onToggle={() => setShowCount((v) => !v)}
          />
        </div>
      </div>

      {/* Count + Shoe */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 16px',
          background: '#0a1628',
        }}
      >
        {showCount ? (
          <div style={{ display: 'flex', gap: 20 }}>
            {[
              ['Running', runningCount, String(runningCount)],
              ['True', parseFloat(trueCount), trueCount],
            ].map(([l, v, disp]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#6b7280' }}>{l}</div>
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: v > 0 ? '#4ade80' : v < 0 ? '#f87171' : 'white',
                  }}
                >
                  {v > 0 ? '+' : ''}
                  {disp}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, color: '#6b7280' }}>
            {cardsDealt}/{totalCards}
          </span>
          <div
            style={{
              position: 'relative',
              width: 70,
              height: 7,
              borderRadius: 4,
              background: '#1a3a5c',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                height: '100%',
                borderRadius: 4,
                width: `${deckPen}%`,
                background:
                  deckPen > 75
                    ? '#f87171'
                    : deckPen > 50
                    ? '#facc15'
                    : '#4ade80',
                transition: 'width 0.3s',
              }}
            />
          </div>
          <button
            onClick={reshuffle}
            style={{
              fontSize: 11,
              padding: '3px 8px',
              borderRadius: 6,
              background: '#1a3a5c',
              color: '#c8a84b',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            🔀
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '12px 16px',
          gap: 12,
        }}
      >
        {/* Dealer */}
        <div style={{ width: '100%', maxWidth: 480, textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 6 }}>
            DEALER {phase === 'done' ? `— ${handTotal(dealerCards)}` : ''}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 6,
              minHeight: 76,
            }}
          >
            {dealerCards.map((card, i) => (
              <PlayingCard
                key={card.id}
                card={card}
                faceDown={i === 1 && phase === 'playing'}
              />
            ))}
          </div>
        </div>

        {/* Player hands */}
        <div
          style={{
            width: '100%',
            maxWidth: 480,
            display: 'flex',
            gap: 10,
            justifyContent: 'center',
          }}
        >
          {hands.map((hand, idx) => {
            const total = handTotal(hand.cards);
            const isActive =
              idx === activeHand && phase === 'playing' && !hand.done;
            // Find mistake for this hand (shown only at end)
            const mistake =
              phase === 'done'
                ? handMistakes.find((m) => m.handIdx === idx)
                : null;

            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 10, color: '#6b7280' }}>
                  {numHands > 1 ? `Hand ${idx + 1}` : 'YOUR HAND'} — {total}
                  {isSoftHand(hand.cards) ? ' soft' : ''}
                </div>
                <div
                  style={{
                    borderRadius: 12,
                    padding: 6,
                    background: isActive ? '#0f2535' : 'transparent',
                    border: isActive
                      ? '1.5px solid #c8a84b55'
                      : '1.5px solid transparent',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      gap: 5,
                      justifyContent: 'center',
                    }}
                  >
                    {hand.cards.map((card) => (
                      <PlayingCard
                        key={card.id}
                        card={card}
                        small={numHands > 1}
                      />
                    ))}
                  </div>
                </div>
                {hand.result && (
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 13,
                      color: resultColor(hand.result),
                    }}
                  >
                    {resultLabel(hand.result)}
                  </div>
                )}
                {/* Strategy feedback — only shown at end of hand */}
                {phase === 'done' && hand.actionCount > 0 && (
                  <div
                    style={{
                      fontSize: 11,
                      padding: '4px 10px',
                      borderRadius: 8,
                      textAlign: 'center',
                      background: mistake ? '#450a0a' : '#14532d',
                      color: mistake ? '#f87171' : '#4ade80',
                    }}
                  >
                    {mistake
                      ? `✗ Should ${strategyLabel(mistake.strategy)}`
                      : '✓ Correct'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Strategy hint (shown during play if toggled) */}
        {showStrategy &&
          phase === 'playing' &&
          currentHand &&
          !currentHand.done &&
          (() => {
            const s = getBasicStrategy(currentHand.cards, dealerCards[0]);
            return (
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  background: '#1a3a5c',
                  color: '#c8a84b',
                  border: '1px solid #c8a84b44',
                }}
              >
                Optimal: {strategyLabel(s)}
              </div>
            );
          })()}
      </div>

      {/* Bottom controls */}
      <div>
        {(phase === 'betting' || phase === 'done') && (
          <BetSelector
            bankroll={bankroll}
            currentBet={currentBet}
            onBetChange={setCurrentBet}
            numHands={numHands}
          />
        )}
        <div
          style={{
            padding: '10px 16px 24px',
            background: '#071020',
            borderTop: '1px solid #1a3a5c',
          }}
        >
          {phase === 'betting' || phase === 'done' ? (
            <button
              onClick={dealHand}
              disabled={currentBet * numHands > bankroll}
              style={{
                width: '100%',
                padding: '15px',
                borderRadius: 12,
                fontWeight: 700,
                fontSize: 17,
                border: 'none',
                cursor: 'pointer',
                background: 'linear-gradient(135deg,#c8a84b,#a07c28)',
                color: '#0a1628',
              }}
            >
              {phase === 'done'
                ? `Deal Next Hand  ·  $${currentBet}${
                    numHands > 1 ? ` × ${numHands}` : ''
                  }`
                : `Deal  ·  $${currentBet}${
                    numHands > 1 ? ` × ${numHands}` : ''
                  }`}
            </button>
          ) : (
            <>
              {numHands > 1 && (
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#c8a84b',
                    marginBottom: 8,
                    letterSpacing: '0.5px',
                  }}
                >
                  ▶ Playing Hand {activeHand + 1} of {hands.length}
                </div>
              )}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                }}
              >
                <ABtn
                  label="Hit"
                  onClick={() => doAction('hit')}
                  disabled={!canAct}
                  color="#1e40af"
                />
                <ABtn
                  label="Stand"
                  onClick={() => doAction('stand')}
                  disabled={!canAct}
                  color="#166534"
                />
                <ABtn
                  label="Double"
                  onClick={() => doAction('double')}
                  disabled={!canDouble}
                  color="#7c2d12"
                />
                <ABtn
                  label="Split"
                  onClick={() => doAction('split')}
                  disabled={!canSplit}
                  color="#4c1d95"
                />
                <ABtn
                  label="Surrender"
                  onClick={() => doAction('surrender')}
                  disabled={!canSurrender}
                  color="#374151"
                  full
                />
              </div>
            </>
          )}
        </div>
      </div>

      {showStats && (
        <StatsModal
          stats={stats}
          bankroll={bankroll}
          startBankroll={startBankroll}
          onClose={() => setShowStats(false)}
        />
      )}
    </div>
  );
}

function SegControl({ label, options, value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 11, color: '#6b7280' }}>{label}:</span>
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          style={{
            width: 28,
            height: 28,
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
            background: value === o ? '#c8a84b' : '#1a3a5c',
            color: value === o ? '#0a1628' : '#c8a84b',
          }}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, active, onToggle }) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '5px 10px',
        borderRadius: 8,
        fontSize: 11,
        fontWeight: 600,
        border: `1px solid ${active ? '#c8a84b55' : 'transparent'}`,
        cursor: 'pointer',
        background: active ? '#c8a84b22' : '#1a3a5c',
        color: active ? '#c8a84b' : '#6b7280',
      }}
    >
      <div
        style={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: active ? '#c8a84b' : '#374151',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {active && (
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'white',
            }}
          />
        )}
      </div>
      {label}
    </button>
  );
}

function ABtn({ label, onClick, disabled, color, full }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        gridColumn: full ? 'span 2' : undefined,
        padding: '13px',
        borderRadius: 11,
        fontWeight: 700,
        fontSize: 13,
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        background: disabled ? '#1a2535' : color,
        color: disabled ? '#374151' : 'white',
        opacity: disabled ? 0.5 : 1,
        transition: 'opacity 0.15s',
      }}
    >
      {label}
    </button>
  );
}
