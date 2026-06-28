import { useState, useEffect, useCallback } from "react";

// ─── SUPABASE CLIENT ──────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://qongwokmoulzkcvwlwvz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvbmd3b2ttb3Vsemtjdndsd3Z6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2NjYxMzYsImV4cCI6MjA5ODI0MjEzNn0.N-sGzaWffOxp9p8z4j8y74ldVpO27rIBysVUwyWfY7E';

async function sbRequest(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      'apikey': SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  return { data, error: res.ok ? null : data };
}

async function sbAuth(endpoint, email, password) {
  return sbRequest(`/auth/v1/${endpoint}`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

async function sbInsert(table, row, token) {
  return sbRequest(`/rest/v1/${table}`, {
    method: 'POST',
    body: JSON.stringify(row),
    headers: { 'Authorization': `Bearer ${token}`, 'Prefer': 'return=representation' },
  });
}

async function sbSelect(table, filter, token) {
  return sbRequest(`/rest/v1/${table}?${filter}&order=played_at.desc`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
}

// ─── STRATEGY ENGINE (BJA H17 Chart) ──────────────────────────────────────────
function getBasicStrategy(playerCards, dealerUpcard) {
  const dealerVal = cardValue(dealerUpcard);
  if (playerCards.length === 2 && cardRank(playerCards[0]) === cardRank(playerCards[1])) {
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
  if (['10','J','Q','K'].includes(r)) return null;
  if (r === '9') return ([2,3,4,5,6,8,9].includes(d)) ? 'P' : 'S';
  if (r === '8') return 'P';
  if (r === '7') return (d >= 2 && d <= 7) ? 'P' : 'H';
  if (r === '6') return (d >= 2 && d <= 6) ? 'P' : 'H';
  if (r === '5') return null;
  if (r === '4') return ([5,6].includes(d)) ? 'P' : 'H';
  if (r === '3') return (d >= 2 && d <= 7) ? 'P' : 'H';
  if (r === '2') return (d >= 2 && d <= 7) ? 'P' : 'H';
  return null;
}

function getSoftStrategy(total, d) {
  if (total >= 20) return 'S';
  if (total === 19) return d === 6 ? 'Ds' : 'S';
  if (total === 18) { if (d >= 2 && d <= 6) return 'D'; if (d === 7 || d === 8) return 'S'; return 'H'; }
  if (total === 17) return (d >= 3 && d <= 6) ? 'D' : 'H';
  if (total === 16) return (d >= 4 && d <= 6) ? 'D' : 'H';
  if (total === 15) return (d >= 4 && d <= 6) ? 'D' : 'H';
  if (total === 14) return (d >= 5 && d <= 6) ? 'D' : 'H';
  if (total === 13) return (d >= 5 && d <= 6) ? 'D' : 'H';
  return 'H';
}

function getHardStrategy(total, d) {
  if (total >= 17) return 'S';
  if (total >= 13 && total <= 16) return (d >= 2 && d <= 6) ? 'S' : 'H';
  if (total === 12) return (d >= 4 && d <= 6) ? 'S' : 'H';
  if (total === 11) return 'D';
  if (total === 10) return (d >= 2 && d <= 9) ? 'D' : 'H';
  if (total === 9) return (d >= 3 && d <= 6) ? 'D' : 'H';
  return 'H';
}

// ─── CARD UTILITIES ────────────────────────────────────────────────────────────
function cardRank(card) { return card.rank; }
function cardValue(card) {
  if (!card) return 0;
  if (['J','Q','K'].includes(card.rank)) return 10;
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
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') { aces++; total += 11; }
    else if (['J','Q','K'].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}
function isSoftHand(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') { aces++; total += 11; }
    else if (['J','Q','K'].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  return aces > 0 && total <= 21;
}
function isBlackjack(cards) { return cards.length === 2 && handTotal(cards) === 21; }
function createDeck() {
  const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
  const suits = ['♠','♥','♦','♣'];
  return ranks.flatMap(rank => suits.map(suit => ({ rank, suit, id: Math.random() })));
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
  return { H:'Hit', S:'Stand', D:'Double (or Hit)', Ds:'Double (or Stand)', P:'Split', SUR:'Surrender' }[s] || s;
}
function actionMatchesStrategy(action, strategy, canDouble, canSurrender) {
  if (strategy === 'SUR') return canSurrender ? action === 'surrender' : action === 'hit';
  if (strategy === 'P') return action === 'split';
  if (strategy === 'D') return canDouble ? action === 'double' : action === 'hit';
  if (strategy === 'Ds') return canDouble ? action === 'double' : action === 'stand';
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
  return { win:'WIN', lose:'LOSE', push:'PUSH', blackjack:'BLACKJACK!', bust:'BUST', surrender:'SURRENDER' }[r] || '';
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
  const w = small ? 38 : 52, h = small ? 54 : 76;
  const fs = small ? 9 : 12, suitFs = small ? 13 : 18;
  if (faceDown) return (
    <div style={{ width: w, height: h, borderRadius: 7, border: '2px solid #c8a84b', background: 'repeating-linear-gradient(135deg,#1a3a5c 0px,#1a3a5c 4px,#0d2035 4px,#0d2035 8px)', flexShrink: 0, boxShadow: '0 2px 6px rgba(0,0,0,0.5)' }} />
  );
  return (
    <div style={{ width: w, height: h, borderRadius: 7, border: '1.5px solid #ccc', background: 'white', color: isRed ? '#c0392b' : '#1a1a2e', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '3px 4px', flexShrink: 0, boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
      <div style={{ fontSize: fs, fontWeight: 'bold', lineHeight: 1.1 }}>{card.rank}<br/>{card.suit}</div>
      <div style={{ fontSize: suitFs, textAlign: 'center' }}>{card.suit}</div>
      <div style={{ fontSize: fs, fontWeight: 'bold', lineHeight: 1.1, transform: 'rotate(180deg)', alignSelf: 'flex-end' }}>{card.rank}<br/>{card.suit}</div>
    </div>
  );
}

// ─── AUTH MODAL ───────────────────────────────────────────────────────────────
function AuthModal({ onAuth, onClose }) {
  const [mode, setMode] = useState('login'); // login | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit() {
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true); setError(''); setSuccess('');
    const { data, error: err } = await sbAuth(mode === 'login' ? 'token?grant_type=password' : 'signup', email, password);
    setLoading(false);
    if (err) { setError(err.error_description || err.msg || 'Something went wrong.'); return; }
    if (mode === 'signup' && !data.access_token) {
      setSuccess('Account created! Check your email to confirm, then log in.'); return;
    }
    onAuth({ token: data.access_token, user: data.user });
  }

  const inp = { background: '#1a3a5c', border: '1px solid #c8a84b33', borderRadius: 10, padding: '11px 14px', color: 'white', fontSize: 15, outline: 'none', width: '100%', boxSizing: 'border-box' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 20 }}>
      <div style={{ background: '#0f2535', border: '1px solid #c8a84b', borderRadius: 18, padding: 24, width: '100%', maxWidth: 360 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ color: '#c8a84b', fontSize: 18, fontWeight: 700, margin: 0 }}>{mode === 'login' ? 'Log In' : 'Create Account'}</h2>
          {onClose && <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 22, cursor: 'pointer' }}>×</button>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={inp} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={inp} onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>
        {error && <div style={{ color: '#f87171', fontSize: 12, marginBottom: 12 }}>{error}</div>}
        {success && <div style={{ color: '#4ade80', fontSize: 12, marginBottom: 12 }}>{success}</div>}
        <button onClick={handleSubmit} disabled={loading}
          style={{ width: '100%', padding: '13px', borderRadius: 12, fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#c8a84b,#a07c28)', color: '#0a1628', opacity: loading ? 0.7 : 1, marginBottom: 14 }}>
          {loading ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Sign Up'}
        </button>
        <div style={{ textAlign: 'center', fontSize: 13, color: '#6b7280' }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setSuccess(''); }}
            style={{ color: '#c8a84b', cursor: 'pointer', fontWeight: 600 }}>
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── HISTORY MODAL ────────────────────────────────────────────────────────────
function HistoryModal({ token, onClose }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    sbSelect('sessions', 'select=*&limit=20', token).then(({ data }) => {
      setSessions(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, [token]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
      <div style={{ background: '#0f2535', border: '1px solid #c8a84b', borderRadius: 18, padding: 20, width: '100%', maxWidth: 420, maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ color: '#c8a84b', fontSize: 18, fontWeight: 700, margin: 0 }}>Session History</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 22, cursor: 'pointer' }}>×</button>
        </div>
        {loading && <div style={{ color: '#6b7280', textAlign: 'center', padding: 20 }}>Loading…</div>}
        {!loading && sessions.length === 0 && <div style={{ color: '#6b7280', textAlign: 'center', padding: 20 }}>No saved sessions yet.</div>}
        {sessions.map((s, i) => {
          const date = new Date(s.played_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          const time = new Date(s.played_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
          const mistakes = s.mistakes || {};
          const weakHands = Object.entries(mistakes).sort((a,b) => b[1].count - a[1].count);
          const isOpen = expanded === i;
          return (
            <div key={s.id} style={{ background: '#1a3a5c', borderRadius: 12, marginBottom: 10, overflow: 'hidden' }}>
              <div onClick={() => setExpanded(isOpen ? null : i)} style={{ padding: '12px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{date} · {time}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{s.hands_played} hands · {s.accuracy_pct}% accuracy</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: s.dollars_net >= 0 ? '#4ade80' : '#f87171' }}>
                    {s.dollars_net >= 0 ? '+' : ''}${s.dollars_net}
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>{isOpen ? '▲' : '▼'}</div>
                </div>
              </div>
              {isOpen && weakHands.length > 0 && (
                <div style={{ padding: '0 14px 12px' }}>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 8 }}>Mistakes this session:</div>
                  {weakHands.map(([key, data]) => (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', background: '#0f2535', borderRadius: 8, padding: '6px 10px', marginBottom: 5 }}>
                      <div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'white' }}>{key}</span>
                        <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 6 }}>→ {strategyLabel(data.correct)}</span>
                      </div>
                      <span style={{ color: '#f87171', fontWeight: 700, fontSize: 12 }}>{data.count}×</span>
                    </div>
                  ))}
                </div>
              )}
              {isOpen && weakHands.length === 0 && (
                <div style={{ padding: '0 14px 12px', color: '#4ade80', fontSize: 12 }}>Perfect session — no mistakes!</div>
              )}
            </div>
          );
        })}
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
    <div style={{ minHeight: '100vh', background: '#0a1628', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'Inter',sans-serif", color: 'white' }}>
      <div style={{ fontSize: 48, marginBottom: 8 }}>🃏</div>
      <h1 style={{ color: '#c8a84b', fontSize: 26, fontWeight: 800, marginBottom: 4, letterSpacing: '-0.5px' }}>BJ Trainer</h1>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 32, textAlign: 'center' }}>Practice perfect blackjack strategy & card counting</p>

      <div style={{ background: '#0f2535', borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, border: '1px solid #1a3a5c' }}>
        <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 12 }}>Session bankroll</div>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#c8a84b', fontWeight: 700, fontSize: 18 }}>$</span>
          <input
            type="number" min="10" value={amount}
            onChange={e => setAmount(e.target.value)}
            style={{ width: '100%', background: '#1a3a5c', border: '1px solid #c8a84b55', borderRadius: 10, padding: '12px 14px 12px 30px', color: 'white', fontSize: 22, fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {presets.map(p => (
            <button key={p} onClick={() => setAmount(String(p))}
              style={{ flex: 1, minWidth: 48, padding: '7px 4px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer', background: parsed === p ? '#c8a84b' : '#1a3a5c', color: parsed === p ? '#0a1628' : '#c8a84b' }}>
              ${p}
            </button>
          ))}
        </div>
        <button onClick={() => parsed >= 10 && onStart(parsed)} disabled={parsed < 10}
          style={{ width: '100%', padding: '14px', borderRadius: 12, fontWeight: 700, fontSize: 16, border: 'none', cursor: parsed >= 10 ? 'pointer' : 'not-allowed', background: parsed >= 10 ? 'linear-gradient(135deg,#c8a84b,#a07c28)' : '#1a3a5c', color: parsed >= 10 ? '#0a1628' : '#374151' }}>
          Start Session
        </button>
      </div>
    </div>
  );
}

// ─── SESSION END SCREEN ───────────────────────────────────────────────────────
function SessionEnd({ startBankroll, bankroll, stats, onRestart, onSave, saveStatus, onLogin, isLoggedIn }) {
  const net = bankroll - startBankroll;
  const total = stats.correct + stats.incorrect;
  const pct = total === 0 ? 100 : Math.round((stats.correct / total) * 100);
  const weakHands = Object.entries(stats.mistakes).sort((a,b) => b[1].count - a[1].count).slice(0,5);
  return (
    <div style={{ minHeight: '100dvh', background: '#0a1628', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'Inter',sans-serif", color: 'white' }}>
      <div style={{ fontSize: 40, marginBottom: 8 }}>{net >= 0 ? '🎉' : '💸'}</div>
      <h2 style={{ color: '#c8a84b', fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Session Over</h2>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>You ran out of chips</p>

      <div style={{ background: '#0f2535', borderRadius: 16, padding: 20, width: '100%', maxWidth: 360, border: '1px solid #1a3a5c', marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
          {[['Started', `$${startBankroll}`], ['Net', `${net >= 0 ? '+' : ''}$${net}`], ['Accuracy', `${pct}%`]].map(([l,v],i) => (
            <div key={l} style={{ background: '#1a3a5c', borderRadius: 10, padding: '10px 6px', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: i === 1 ? (net >= 0 ? '#4ade80' : '#f87171') : '#c8a84b' }}>{v}</div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
        {weakHands.length > 0 && <>
          <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 10 }}>Top mistakes this session</div>
          {weakHands.map(([key, data]) => (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', background: '#1a3a5c', borderRadius: 8, padding: '8px 12px', marginBottom: 6 }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{key}</span>
                <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6 }}>→ {strategyLabel(data.correct)}</span>
              </div>
              <span style={{ color: '#f87171', fontWeight: 700, fontSize: 13 }}>{data.count}×</span>
            </div>
          ))}
        </>}
      </div>

      <div style={{ width: '100%', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button onClick={onSave} disabled={saveStatus === 'saving' || saveStatus === 'saved'}
          style={{ width: '100%', padding: '13px', borderRadius: 12, fontWeight: 700, fontSize: 15, border: '1.5px solid #c8a84b', cursor: 'pointer', background: saveStatus === 'saved' ? '#14532d' : '#0f2535', color: saveStatus === 'saved' ? '#4ade80' : '#c8a84b' }}>
          {saveStatus === 'saving' ? '💾 Saving…' : saveStatus === 'saved' ? '✓ Session Saved' : saveStatus === 'error' ? '✗ Save Failed — Retry' : isLoggedIn ? '💾 Save Session Stats' : '💾 Save Stats (Log In)'}
        </button>
        <button onClick={onRestart}
          style={{ width: '100%', padding: '13px', borderRadius: 12, fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#c8a84b,#a07c28)', color: '#0a1628' }}>
          New Session
        </button>
      </div>
    </div>
  );
}

function StatsModal({ stats, bankroll, startBankroll, onClose, onSave, saveStatus, isLoggedIn }) {
  const total = stats.correct + stats.incorrect;
  const pct = total === 0 ? 100 : Math.round((stats.correct / total) * 100);
  const net = bankroll - startBankroll;
  const weakHands = Object.entries(stats.mistakes).sort((a,b) => b[1].count - a[1].count).slice(0,10);
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#0f2535', border: '1px solid #c8a84b', borderRadius: 18, padding: 22, width: '100%', maxWidth: 400, maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ color: '#c8a84b', fontSize: 18, fontWeight: 700, margin: 0 }}>Session Stats</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 24, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
          {[['Hands', total], ['Correct', stats.correct], ['Accuracy', pct+'%'], ['Net', `${net>=0?'+':''}$${net}`]].map(([l,v],i) => (
            <div key={l} style={{ background: '#1a3a5c', borderRadius: 10, padding: '10px 6px', textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: i===3?(net>=0?'#4ade80':'#f87171'):'#c8a84b' }}>{v}</div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
        {weakHands.length > 0 ? <>
          <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 10 }}>Weak hands (most mistakes)</div>
          {weakHands.map(([key, data]) => (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1a3a5c', borderRadius: 8, padding: '8px 12px', marginBottom: 6 }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{key}</span>
                <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6 }}>→ {strategyLabel(data.correct)}</span>
              </div>
              <span style={{ color: '#f87171', fontWeight: 700, fontSize: 13 }}>{data.count}×</span>
            </div>
          ))}
        </> : <p style={{ color: '#4ade80', textAlign: 'center', fontSize: 14 }}>No mistakes yet — perfect play!</p>}
        <button onClick={onSave} disabled={saveStatus === 'saving' || saveStatus === 'saved'} style={{ width: '100%', marginTop: 16, padding: '11px', borderRadius: 10, fontWeight: 700, fontSize: 14, border: '1.5px solid #c8a84b', cursor: 'pointer', background: saveStatus === 'saved' ? '#14532d' : '#0f2535', color: saveStatus === 'saved' ? '#4ade80' : '#c8a84b' }}>
          {saveStatus === 'saving' ? '💾 Saving…' : saveStatus === 'saved' ? '✓ Saved' : saveStatus === 'error' ? '✗ Failed — Retry' : isLoggedIn ? '💾 Save Session' : '💾 Save (Log In First)'}
        </button>
      </div>
    </div>
  );
}

// ─── STRATEGY CHART MODAL ──────────────────────────────────────────────────────
const CELL_COLORS = {
  H:  { bg: '#7c2d12', fg: '#fed7aa' },
  S:  { bg: '#166534', fg: '#bbf7d0' },
  D:  { bg: '#1e40af', fg: '#bfdbfe' },
  Ds: { bg: '#1e3a8a', fg: '#bfdbfe' },
  P:  { bg: '#4c1d95', fg: '#ddd6fe' },
  SUR:{ bg: '#374151', fg: '#e5e7eb' },
};
const DEALER_COLS = [2,3,4,5,6,7,8,9,10,11]; // 11 = Ace

function ChartTable({ title, rows }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#c8a84b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{title}</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', fontSize: 11, minWidth: '100%' }}>
          <thead>
            <tr>
              <th style={{ padding: '4px 6px', color: '#6b7280', fontWeight: 600, textAlign: 'left' }}>You</th>
              {DEALER_COLS.map(d => (
                <th key={d} style={{ padding: '4px 5px', color: '#6b7280', fontWeight: 600 }}>{d === 11 ? 'A' : d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, getAction }) => (
              <tr key={label}>
                <td style={{ padding: '3px 6px', color: 'white', fontWeight: 600, whiteSpace: 'nowrap' }}>{label}</td>
                {DEALER_COLS.map(d => {
                  const action = getAction(d);
                  const c = CELL_COLORS[action] || { bg: '#1a3a5c', fg: 'white' };
                  return (
                    <td key={d} style={{ padding: 0 }}>
                      <div style={{ width: 26, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', background: c.bg, color: c.fg, fontWeight: 700, fontSize: 10, margin: 1, borderRadius: 4 }}>
                        {action}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StrategyChartModal({ onClose }) {
  const hardRows = [];
  for (let t = 17; t >= 5; t--) {
    hardRows.push({ label: t, getAction: d => t <= 8 ? 'H' : getHardStrategy(t, d) });
  }
  const softRows = [];
  for (let t = 20; t >= 13; t--) {
    const rank = t === 20 ? 'A,9' : t === 19 ? 'A,8' : t === 18 ? 'A,7' : t === 17 ? 'A,6' : t === 16 ? 'A,5' : t === 15 ? 'A,4' : t === 14 ? 'A,3' : 'A,2';
    softRows.push({ label: rank, getAction: d => getSoftStrategy(t, d) });
  }
  const pairRanks = ['A','10','9','8','7','6','5','4','3','2'];
  const pairRows = pairRanks.map(r => ({
    label: `${r},${r}`,
    getAction: d => {
      const result = getPairStrategy(r, d);
      if (result) return result;
      // Falls through to hard total strategy
      if (r === '5') return getHardStrategy(10, d);
      return getHardStrategy(20, d); // tens always stand
    }
  }));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#0f2535', border: '1px solid #c8a84b', borderRadius: 18, padding: 20, width: '100%', maxWidth: 480, maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ color: '#c8a84b', fontSize: 18, fontWeight: 700, margin: 0 }}>Basic Strategy Chart</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 24, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <p style={{ fontSize: 11, color: '#6b7280', marginTop: 0, marginBottom: 16 }}>Dealer upcard across the top · H17, surrender allowed (BJA chart)</p>

        <ChartTable title="Hard Totals" rows={hardRows} />
        <ChartTable title="Soft Totals" rows={softRows} />
        <ChartTable title="Pairs" rows={pairRows} />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {Object.entries({ H:'Hit', S:'Stand', D:'Double/Hit', Ds:'Double/Stand', P:'Split', SUR:'Surrender' }).map(([k,v]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 3, background: CELL_COLORS[k].bg }} />
              <span style={{ fontSize: 10, color: '#9ca3af' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── BET SELECTOR ─────────────────────────────────────────────────────────────
function BetSelector({ bankroll, currentBet, onBetChange, numHands, compact }) {
  const chips = [5, 10, 25, 50, 100, 500].filter(c => c <= bankroll);
  const maxBet = Math.floor(bankroll / numHands);
  function addChip(val) { onBetChange(Math.min(currentBet + val, maxBet)); }
  function clearBet() { onBetChange(0); }
  return (
    <div style={{ padding: compact ? '8px 12px' : '12px 16px', background: '#071020', borderTop: '1px solid #1a3a5c' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: compact ? 6 : 10 }}>
        <span style={{ fontSize: compact ? 11 : 12, color: '#9ca3af' }}>Bet per hand</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={clearBet} style={{ fontSize: 10, color: '#9ca3af', background: '#1a3a5c', border: 'none', borderRadius: 6, padding: compact ? '3px 8px' : '4px 10px', cursor: 'pointer' }}>Clear</button>
          <span style={{ fontSize: compact ? 16 : 20, fontWeight: 700, color: '#c8a84b' }}>${currentBet}</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: compact ? 5 : 8, flexWrap: 'wrap', marginBottom: compact ? 6 : 10 }}>
        {chips.map(c => (
          <button key={c} onClick={() => addChip(c)} disabled={currentBet >= maxBet}
            style={{ flex: 1, minWidth: compact ? 34 : 44, padding: compact ? '6px 2px' : '9px 4px', borderRadius: 50, fontWeight: 700, fontSize: compact ? 10 : 12, border: '2px solid #c8a84b44', cursor: currentBet >= maxBet ? 'not-allowed' : 'pointer', background: '#1a3a5c', color: '#c8a84b', opacity: currentBet >= maxBet ? 0.4 : 1 }}>
            +{c}
          </button>
        ))}
      </div>
      {numHands > 1 && <div style={{ fontSize: 10, color: '#6b7280', textAlign: 'center' }}>Total: ${currentBet * numHands} across {numHands} hands</div>}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function BlackjackTrainer() {
  // Auth
  const [authUser, setAuthUser] = useState(null); // { token, user }
  const [showAuth, setShowAuth] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saveStatus, setSaveStatus] = useState(''); // '', 'saving', 'saved', 'error'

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
  const [showChart, setShowChart] = useState(false);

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
  const [stats, setStats] = useState({ correct: 0, incorrect: 0, mistakes: {} });

  const totalCards = numDecks * 52;
  const deckPen = Math.round((cardsDealt / totalCards) * 100);
  const trueCount = cardsDealt > 0 ? (runningCount / ((totalCards - cardsDealt) / 52)).toFixed(1) : '0.0';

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

  async function saveSession() {
    if (!authUser) { setShowAuth(true); return; }
    setSaveStatus('saving');
    const total = stats.correct + stats.incorrect;
    const pct = total === 0 ? 100 : Math.round((stats.correct / total) * 100);
    const net = bankroll - startBankroll;
    const { error } = await sbInsert('sessions', {
      user_id: authUser.user.id,
      hands_played: total,
      dollars_net: net,
      accuracy_pct: pct,
      mistakes: stats.mistakes,
    }, authUser.token);
    setSaveStatus(error ? 'error' : 'saved');
    setTimeout(() => setSaveStatus(''), 3000);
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
      if (s.length < 10) { s = createShoe(numDecks); dealt = 0; }
      dealt++;
      return s.shift();
    }
    const newHands = Array.from({ length: numHands }, () => ({
      cards: [draw(), draw()],
      done: false, result: null, doubled: false, surrendered: false,
      actionCount: 0,
    }));
    const upCard = draw();
    const holeCard = s.shift(); dealt++; // hole card drawn but not counted yet
    const dCards = [upCard, holeCard];
    setShoe(s); setCardsDealt(dealt);
    setDealerCards(dCards);
    setHands(newHands);
    setActiveHand(0);
    setHandMistakes([]);
    setPhase('playing');
  }, [shoe, cardsDealt, numDecks, numHands, currentBet, bankroll]);

  // ── Player action ──────────────────────────────────────────────────────────
  const doAction = useCallback((action) => {
    let s = [...shoe];
    let dealt = cardsDealt;
    function draw() {
      if (s.length < 10) { s = createShoe(numDecks); dealt = 0; }
      dealt++;
      return s.shift();
    }

    setHands(prev => {
      const next = prev.map((h,i) => i === activeHand ? {...h} : h);
      const h = next[activeHand];

      // Evaluate strategy correctness for this action
      const strategy = getBasicStrategy(h.cards, dealerCards[0]);
      const canDouble = h.cards.length === 2 && !h.doubled;
      const canSurrender = h.cards.length === 2;
      const correct = actionMatchesStrategy(action, strategy, canDouble, canSurrender);
      h.actionCount = (h.actionCount || 0) + 1;

      setStats(p => {
        const nxt = { ...p, correct: p.correct + (correct?1:0), incorrect: p.incorrect + (correct?0:1) };
        if (!correct) {
          const key = `${handTotal(h.cards)}${isSoftHand(h.cards)?' soft':''} vs ${dealerCards[0].rank}`;
          const m = {...p.mistakes};
          m[key] = { count: (m[key]?.count||0)+1, correct: strategy };
          nxt.mistakes = m;
        }
        return nxt;
      });

      if (!correct) {
        setHandMistakes(pm => [...pm, { handIdx: activeHand, strategy }]);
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
        h.doubled = true; h.done = true;
      } else if (action === 'split') {
        const c1 = draw(), c2 = draw();
        next[activeHand] = { ...h, cards: [h.cards[0], c1], done: false, doubled: false, actionCount: 0 };
        next.splice(activeHand + 1, 0, { cards: [h.cards[1], c2], done: false, result: null, doubled: false, surrendered: false, actionCount: 0 });
      } else if (action === 'surrender') {
        h.surrendered = true; h.done = true;
      }
      return next;
    });

    setShoe(s); setCardsDealt(dealt);
  }, [shoe, cardsDealt, numDecks, activeHand, dealerCards]);

  // Advance active hand
  useEffect(() => {
    if (phase !== 'playing' || hands.length === 0) return;
    let next = -1;
    for (let i = activeHand; i < hands.length; i++) {
      if (!hands[i].done) { next = i; break; }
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
      if (s.length < 10) { s = createShoe(numDecks); dealt = 0; }
      dealt++;
      return s.shift();
    }
    let dc = [...dealerCards];
    while (handTotal(dc) < 17 || (isSoftHand(dc) && handTotal(dc) === 17)) dc.push(draw());
    const dealerTotal = handTotal(dc);
    const dealerBust = dealerTotal > 21;
    const dealerBJ = isBlackjack(dc);

    // Count ALL cards now visible: all dealer cards + all player cards
    const allPlayerCards = hands.flatMap(h => h.cards);
    const newRC = runningCount + dc.reduce((sum, c) => sum + hiLoValue(c), 0)
                              + allPlayerCards.reduce((sum, c) => sum + hiLoValue(c), 0);

    // Resolve hand results
    let bankrollDelta = 0;
    const resolvedHands = hands.map(h => {
      if (h.surrendered) { bankrollDelta -= Math.floor(currentBet / 2); return {...h, result:'surrender'}; }
      const pt = handTotal(h.cards), pBJ = isBlackjack(h.cards);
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
      return {...h, result};
    });

    setHands(resolvedHands);
    setDealerCards(dc);
    setShoe(s); setCardsDealt(dealt);
    setRunningCount(newRC);
    setBankroll(prev => prev + bankrollDelta);
    setPhase('done');
  }, [phase]);

  // Check bust after done
  useEffect(() => {
    if (phase === 'done') {
      setBankroll(prev => {
        if (prev <= 0) {
          setTimeout(() => setSessionState('end'), 1200);
        }
        return prev;
      });
    }
  }, [phase]);

  const currentHand = hands[activeHand];
  const canAct = phase === 'playing' && currentHand && !currentHand.done;
  const canDouble = canAct && currentHand.cards.length === 2 && currentBet * 2 <= bankroll;
  const canSplit = canAct && currentHand.cards.length === 2 && cardRank(currentHand.cards[0]) === cardRank(currentHand.cards[1]);
  const canSurrender = canAct && currentHand.cards.length === 2;

  if (sessionState === 'start') return <SessionStart onStart={startSession} />;
  if (sessionState === 'end') return <SessionEnd startBankroll={startBankroll} bankroll={bankroll} stats={stats} onRestart={() => setSessionState('start')} onSave={saveSession} saveStatus={saveStatus} isLoggedIn={!!authUser} />;

  const compact = window.innerWidth < 390;

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#0a1628', fontFamily: "'Inter',sans-serif", color: 'white' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: compact ? '6px 12px' : '10px 16px', background: '#071020', borderBottom: '1px solid #1a3a5c' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: compact ? 16 : 20 }}>🃏</span>
          <span style={{ fontWeight: 700, color: '#c8a84b', fontSize: compact ? 13 : 15, letterSpacing: '0.5px' }}>BJ Trainer</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: compact ? 5 : 8 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, color: '#6b7280' }}>Bankroll</div>
            <div style={{ fontSize: compact ? 14 : 17, fontWeight: 700, color: bankroll <= startBankroll * 0.25 ? '#f87171' : '#4ade80' }}>${bankroll}</div>
          </div>
          <button onClick={() => setShowChart(true)}
            style={{ display: 'flex', alignItems: 'center', padding: compact ? '5px 7px' : '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#1a3a5c', color: '#c8a84b', border: '1px solid #c8a84b33', cursor: 'pointer' }}>
            📋
          </button>
          <button onClick={() => setShowStats(true)}
            style={{ display: 'flex', alignItems: 'center', padding: compact ? '5px 7px' : '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#1a3a5c', color: '#c8a84b', border: '1px solid #c8a84b33', cursor: 'pointer' }}>
            📊
          </button>
          {authUser ? (
            <>
              <button onClick={() => setShowHistory(true)}
                style={{ display: 'flex', alignItems: 'center', padding: compact ? '5px 7px' : '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#1a3a5c', color: '#c8a84b', border: '1px solid #c8a84b33', cursor: 'pointer' }}>
                🕘
              </button>
              <button onClick={() => setAuthUser(null)}
                style={{ display: 'flex', alignItems: 'center', padding: compact ? '5px 7px' : '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: '#1a3a5c', color: '#9ca3af', border: '1px solid #ffffff11', cursor: 'pointer' }}>
                Out
              </button>
            </>
          ) : (
            <button onClick={() => setShowAuth(true)}
              style={{ display: 'flex', alignItems: 'center', padding: compact ? '5px 8px' : '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: '#c8a84b22', color: '#c8a84b', border: '1px solid #c8a84b55', cursor: 'pointer' }}>
              Log In
            </button>
          )}
        </div>
      </div>

      {/* Settings */}
      <div style={{ padding: compact ? '5px 12px' : '8px 16px', display: 'flex', flexWrap: 'wrap', gap: compact ? 6 : 10, alignItems: 'center', background: '#0d1e30', borderBottom: '1px solid #1a3a5c' }}>
        <SegControl label="Decks" options={[1,2,6,8]} value={numDecks} onChange={d => { setNumDecks(d); reshuffle(); }} compact={compact} />
        <SegControl label="Hands" options={[1,2,3]} value={numHands} onChange={setNumHands} compact={compact} />
        <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
          <Toggle label="Hint" active={showStrategy} onToggle={() => setShowStrategy(v=>!v)} compact={compact} />
          <Toggle label="Count" active={showCount} onToggle={() => setShowCount(v=>!v)} compact={compact} />
        </div>
      </div>

      {/* Count + Shoe */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: compact ? '4px 12px' : '6px 16px', background: '#0a1628' }}>
        {showCount ? (
          <div style={{ display: 'flex', gap: compact ? 12 : 20 }}>
            {[['Running', runningCount, String(runningCount)], ['True', parseFloat(trueCount), trueCount]].map(([l,v,disp]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 9, color: '#6b7280' }}>{l}</div>
                <div style={{ fontSize: compact ? 14 : 17, fontWeight: 700, color: v > 0 ? '#4ade80' : v < 0 ? '#f87171' : 'white' }}>
                  {v > 0 ? '+' : ''}{disp}
                </div>
              </div>
            ))}
          </div>
        ) : <div />}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 9, color: '#6b7280' }}>{cardsDealt}/{totalCards}</span>
          <div style={{ position: 'relative', width: compact ? 50 : 70, height: 6, borderRadius: 4, background: '#1a3a5c', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', borderRadius: 4, width: `${deckPen}%`, background: deckPen > 75 ? '#f87171' : deckPen > 50 ? '#facc15' : '#4ade80', transition: 'width 0.3s' }} />
          </div>
          <button onClick={reshuffle} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, background: '#1a3a5c', color: '#c8a84b', border: 'none', cursor: 'pointer' }}>🔀</button>
        </div>
      </div>

      {/* Table */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: compact ? '8px 12px' : '12px 16px', gap: compact ? 8 : 12 }}>

        {/* Dealer */}
        <div style={{ width: '100%', maxWidth: 480, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#6b7280', marginBottom: 4 }}>
            DEALER {phase === 'done' ? `— ${handTotal(dealerCards)}` : ''}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: compact ? 4 : 6, minHeight: compact ? 60 : 76 }}>
            {dealerCards.map((card, i) => (
              <PlayingCard key={card.id} card={card} faceDown={i === 1 && phase === 'playing'} small={compact} />
            ))}
          </div>
        </div>

        {/* Player hands */}
        <div style={{ width: '100%', maxWidth: 480, display: 'flex', gap: compact ? 6 : 10, justifyContent: 'center' }}>
          {hands.map((hand, idx) => {
            const total = handTotal(hand.cards);
            const isActive = idx === activeHand && phase === 'playing' && !hand.done;
            const mistake = phase === 'done' ? handMistakes.find(m => m.handIdx === idx) : null;

            return (
              <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: compact ? 4 : 6 }}>
                <div style={{ fontSize: 9, color: '#6b7280' }}>
                  {numHands > 1 ? `Hand ${idx+1}` : 'YOUR HAND'} — {total}{isSoftHand(hand.cards) ? ' soft' : ''}
                </div>
                <div style={{ borderRadius: 10, padding: compact ? 4 : 6, background: isActive ? '#0f2535' : 'transparent', border: isActive ? '1.5px solid #c8a84b55' : '1.5px solid transparent' }}>
                  <div style={{ display: 'flex', gap: compact ? 3 : 5, justifyContent: 'center' }}>
                    {hand.cards.map(card => <PlayingCard key={card.id} card={card} small={compact || numHands > 1} />)}
                  </div>
                </div>
                {hand.result && (
                  <div style={{ fontWeight: 700, fontSize: compact ? 11 : 13, color: resultColor(hand.result) }}>
                    {resultLabel(hand.result)}
                  </div>
                )}
                {phase === 'done' && hand.actionCount > 0 && (
                  <div style={{ fontSize: compact ? 10 : 11, padding: '3px 8px', borderRadius: 8, textAlign: 'center', background: mistake ? '#450a0a' : '#14532d', color: mistake ? '#f87171' : '#4ade80' }}>
                    {mistake ? `✗ Should ${strategyLabel(mistake.strategy)}` : '✓ Correct'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Strategy hint */}
        {showStrategy && phase === 'playing' && currentHand && !currentHand.done && (() => {
          const s = getBasicStrategy(currentHand.cards, dealerCards[0]);
          return (
            <div style={{ padding: compact ? '6px 14px' : '8px 18px', borderRadius: 10, fontSize: compact ? 12 : 13, fontWeight: 600, background: '#1a3a5c', color: '#c8a84b', border: '1px solid #c8a84b44' }}>
              Optimal: {strategyLabel(s)}
            </div>
          );
        })()}
      </div>

      {/* Bottom controls */}
      <div>
        {(phase === 'betting' || phase === 'done') && (
          <BetSelector bankroll={bankroll} currentBet={currentBet} onBetChange={setCurrentBet} numHands={numHands} compact={compact} />
        )}
        <div style={{ padding: compact ? '8px 12px 16px' : '10px 16px 24px', background: '#071020', borderTop: '1px solid #1a3a5c' }}>
          {(phase === 'betting' || phase === 'done') ? (
            <button onClick={dealHand} disabled={currentBet === 0 || currentBet * numHands > bankroll}
              style={{ width: '100%', padding: compact ? '12px' : '15px', borderRadius: 12, fontWeight: 700, fontSize: compact ? 15 : 17, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#c8a84b,#a07c28)', color: '#0a1628' }}>
              {phase === 'done' ? `Deal Next  ·  $${currentBet}${numHands>1?` × ${numHands}`:''}` : `Deal  ·  $${currentBet}${numHands>1?` × ${numHands}`:''}` }
            </button>
          ) : (
            <>
              {numHands > 1 && (
                <div style={{ textAlign: 'center', fontSize: compact ? 11 : 12, fontWeight: 600, color: '#c8a84b', marginBottom: 6, letterSpacing: '0.5px' }}>
                  ▶ Playing Hand {activeHand + 1} of {hands.length}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: compact ? 6 : 8 }}>
                <ABtn label="Hit" onClick={() => doAction('hit')} disabled={!canAct} color="#1e40af" compact={compact} />
                <ABtn label="Stand" onClick={() => doAction('stand')} disabled={!canAct} color="#166534" compact={compact} />
                <ABtn label="Double" onClick={() => doAction('double')} disabled={!canDouble} color="#7c2d12" compact={compact} />
                <ABtn label="Split" onClick={() => doAction('split')} disabled={!canSplit} color="#4c1d95" compact={compact} />
                <ABtn label="Surrender" onClick={() => doAction('surrender')} disabled={!canSurrender} color="#374151" full compact={compact} />
              </div>
            </>
          )}
        </div>
      </div>

      {showStats && <StatsModal stats={stats} bankroll={bankroll} startBankroll={startBankroll} onClose={() => setShowStats(false)} onSave={saveSession} saveStatus={saveStatus} isLoggedIn={!!authUser} />}
      {showChart && <StrategyChartModal onClose={() => setShowChart(false)} />}
      {showAuth && <AuthModal onAuth={u => { setAuthUser(u); setShowAuth(false); }} onClose={() => setShowAuth(false)} />}
      {showHistory && authUser && <HistoryModal token={authUser.token} onClose={() => setShowHistory(false)} />}
    </div>
  );
}

function SegControl({ label, options, value, onChange, compact }) {
  const sz = compact ? 24 : 28;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: compact ? 4 : 6 }}>
      <span style={{ fontSize: compact ? 10 : 11, color: '#6b7280' }}>{label}:</span>
      {options.map(o => (
        <button key={o} onClick={() => onChange(o)}
          style={{ width: sz, height: sz, borderRadius: 6, fontSize: compact ? 10 : 11, fontWeight: 700, border: 'none', cursor: 'pointer', background: value===o ? '#c8a84b' : '#1a3a5c', color: value===o ? '#0a1628' : '#c8a84b' }}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, active, onToggle, compact }) {
  return (
    <button onClick={onToggle}
      style={{ display: 'flex', alignItems: 'center', gap: compact ? 4 : 6, padding: compact ? '4px 8px' : '5px 10px', borderRadius: 8, fontSize: compact ? 10 : 11, fontWeight: 600, border: `1px solid ${active?'#c8a84b55':'transparent'}`, cursor: 'pointer', background: active ? '#c8a84b22' : '#1a3a5c', color: active ? '#c8a84b' : '#6b7280' }}>
      <div style={{ width: compact ? 12 : 14, height: compact ? 12 : 14, borderRadius: '50%', background: active ? '#c8a84b' : '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {active && <div style={{ width: compact ? 5 : 6, height: compact ? 5 : 6, borderRadius: '50%', background: 'white' }} />}
      </div>
      {label}
    </button>
  );
}

function ABtn({ label, onClick, disabled, color, full, compact }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ gridColumn: full ? 'span 2' : undefined, padding: compact ? '10px' : '13px', borderRadius: 11, fontWeight: 700, fontSize: compact ? 12 : 13, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', background: disabled ? '#1a2535' : color, color: disabled ? '#374151' : 'white', opacity: disabled ? 0.5 : 1, transition: 'opacity 0.15s' }}>
      {label}
    </button>
  );
}
