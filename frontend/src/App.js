import React, { useState, useEffect } from 'react';

const API = 'http://localhost:8000/api';

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [credits, setCredits] = useState(0);
  const [modal, setModal] = useState(null);
  const [liveSession, setLiveSession] = useState(null);
  const [alert, setAlert] = useState(null);

  function showAlert(msg, type = 'success') {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 3500);
  }

  function handleLogin(u) { setUser(u); setCredits(u.credits); }

  async function handleBook(listing) {
    const data = await apiFetch('/sessions/book/', {
      method: 'POST',
      body: JSON.stringify({ user_id: user.id, listing_id: listing.id, slot: listing.availability[0] }),
    });
    if (data.success) {
      setCredits(data.new_credits);
      setModal(null);
      showAlert(`Session booked with ${listing.user_name}!`);
      setPage('sessions');
    } else {
      showAlert(data.error || 'Booking failed.', 'error');
    }
  }

  async function handleEndSession(sess) {
    // Demo sessions — skip API, just navigate back
    if (sess._demo || String(sess.id).startsWith('demo-')) {
      setLiveSession(null);
      setPage('sessions');
      return;
    }
    try {
      const data = await apiFetch('/sessions/end/', {
        method: 'POST',
        body: JSON.stringify({ session_id: sess.id }),
      });
      if (data.success) {
        setCredits(data.new_credits);
        setLiveSession(null);
        showAlert('Session completed! +1 credit earned.');
        setPage('wallet');
      } else {
        setLiveSession(null);
        setPage('sessions');
      }
    } catch {
      setLiveSession(null);
      setPage('sessions');
    }
  }

  if (!user) return <Login onLogin={handleLogin} />;
  if (liveSession) return <SessionScreen session={liveSession} user={user} onEnd={() => handleEndSession(liveSession)} />;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar page={page} setPage={setPage} user={user} credits={credits} onLogout={() => { setUser(null); setPage('dashboard'); }} />
      <div className="main" style={{ flex: 1, overflowY: 'auto', height: '100vh' }}>
        {alert && <div className={`alert alert-${alert.type}`} style={{ marginBottom: 16 }}>{alert.msg}</div>}
        {page === 'dashboard' && <Dashboard user={user} credits={credits} setPage={setPage} onJoin={setLiveSession} />}
        {page === 'discover' && <Discover onBook={l => setModal({ type: 'book', listing: l })} />}
        {page === 'matching' && <Matching onBook={l => setModal({ type: 'book', listing: l })} />}
        {page === 'sessions' && <Sessions user={user} onJoin={setLiveSession} />}
        {page === 'wallet' && <Wallet user={user} />}
        {page === 'verify' && <Verify user={user} showAlert={showAlert} />}
        {page === 'analytics' && <Analytics user={user} />}
        {page === 'profile' && <Profile user={user} setUser={setUser} credits={credits} showAlert={showAlert} />}
      </div>
      {modal?.type === 'book' && (
        <BookModal listing={modal.listing} credits={credits} onBook={() => handleBook(modal.listing)} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

function Login({ onLogin }) {
  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('gk@peercraft.in');
  const [pass, setPass] = useState('pass123');
  const [name, setName] = useState('');
  const [offer, setOffer] = useState('');
  const [want, setWant] = useState('');
  const [lang, setLang] = useState('Tamil');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true); setErr('');
    const data = await apiFetch('/login/', { method: 'POST', body: JSON.stringify({ email, password: pass }) });
    setLoading(false);
    if (data.success) onLogin(data.user);
    else setErr(data.error);
  }

  async function handleRegister() {
    setLoading(true); setErr('');
    const data = await apiFetch('/register/', { method: 'POST', body: JSON.stringify({ name, email, password: pass, skills_offer: offer, skills_want: want, language: lang }) });
    setLoading(false);
    if (data.success) onLogin(data.user);
    else setErr(data.error);
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">
          <div className="lg">⚡ PeerCraft</div>
          <div className="ls">Collaborative Skill Exchange Platform</div>
        </div>
        <div className="tab-bar">
          <div className={`tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setErr(''); }}>Sign In</div>
          <div className={`tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); setErr(''); }}>Register</div>
        </div>
        {err && <div className="alert alert-error">{err}</div>}
        {tab === 'login' && <>
          <div className="form-group"><label>Email</label><input value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" /></div>
          <div className="form-group"><label>Password</label><input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••" /></div>
          <button className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 15 }} onClick={handleLogin} disabled={loading}>{loading ? 'Signing in…' : 'Sign In →'}</button>
          <p style={{ fontSize: 12, color: '#888', marginTop: 14, textAlign: 'center' }}>Demo: gk@peercraft.in · pass123</p>
        </>}
        {tab === 'register' && <>
          <div className="form-group"><label>Full Name</label><input value={name} onChange={e => setName(e.target.value)} placeholder="Your Name" /></div>
          <div className="form-group"><label>Email</label><input value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" /></div>
          <div className="form-group"><label>Password</label><input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••" /></div>
          <div className="form-group"><label>Skills you can teach</label><input value={offer} onChange={e => setOffer(e.target.value)} placeholder="e.g. React, Guitar, Tamil" /></div>
          <div className="form-group"><label>Skills you want to learn</label><input value={want} onChange={e => setWant(e.target.value)} placeholder="e.g. Python, Figma" /></div>
          <div className="form-group"><label>Preferred Language</label>
            <select value={lang} onChange={e => setLang(e.target.value)}>
              <option>Tamil</option><option>Hindi</option><option>Telugu</option><option>Kannada</option><option>English</option>
            </select>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 15 }} onClick={handleRegister} disabled={loading}>{loading ? 'Creating…' : 'Create Account →'}</button>
        </>}
      </div>
    </div>
  );
}

function Sidebar({ page, setPage, user, credits, onLogout }) {
  const nav = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'discover', icon: '🔍', label: 'Discover Skills' },
    { id: 'matching', icon: '⚡', label: 'Smart Matching' },
    { id: 'sessions', icon: '🎯', label: 'My Sessions' },
    { id: 'wallet', icon: '💰', label: 'Credit Wallet' },
    { id: 'verify', icon: '✅', label: 'Skill Verify' },
    { id: 'analytics', icon: '📊', label: 'Analytics' },
    { id: 'profile', icon: '👤', label: 'My Profile' },
  ];
  return (
    <div className="sidebar" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="sidebar-logo" style={{ flexShrink: 0 }}>
        <div className="logo-text">⚡ PeerCraft</div>
        <div className="logo-sub">Skill Exchange Platform</div>
      </div>
      <div style={{ padding: '12px 0', flex: 1, overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.12) transparent' }}>
        <div className="nav-section">Main Menu</div>
        {nav.map(n => (
          <div key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => setPage(n.id)}>
            <span style={{ fontSize: 16, minWidth: 22 }}>{n.icon}</span>
            <span>{n.label}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: '0 14px 14px', flexShrink: 0 }}>
        <div className="credit-box">
          <div style={{ fontSize: 11, color: 'var(--purple)', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Time Credits</div>
          <div className="credit-num">{credits}</div>
          <div className="credit-label">credits available</div>
          <div style={{ marginTop: 10, height: 5, background: 'rgba(127,119,221,0.2)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: Math.min(credits * 5, 100) + '%', background: 'var(--purple)', borderRadius: 3, transition: 'width 0.5s' }} />
          </div>
          <div style={{ fontSize: 10, color: 'var(--purple)', marginTop: 5 }}>1 credit = 1 hour taught</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 2px 0', borderTop: '1px solid var(--border)', marginTop: 8 }}>
          <div className={`avatar ${user.color}`} style={{ width: 36, height: 36, fontSize: 13, cursor: 'pointer' }} onClick={() => setPage('profile')}>{user.initials}</div>
          <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => setPage('profile')}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
            <div style={{ fontSize: 11, color: '#888' }}>{user.language} · ★ {user.rating}</div>
          </div>
          <span title="Logout" style={{ fontSize: 14, color: '#bbb', cursor: 'pointer', padding: 4 }} onClick={onLogout}>↩</span>
        </div>
      </div>
    </div>
  );
}

function Profile({ user, setUser, credits, showAlert }) {
  const [name, setName] = useState(user.name);
  const [language, setLanguage] = useState(user.language);
  const [offerInput, setOfferInput] = useState(user.skills_offer.join(', '));
  const [wantInput, setWantInput] = useState(user.skills_want.join(', '));
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('info');
  const completeness = [name, language, offerInput, wantInput, user.verified_badges.length > 0].filter(Boolean).length;
  const completePct = Math.round((completeness / 5) * 100);

  function handleSave() {
    setSaving(true);
    setTimeout(() => {
      setUser({ ...user, name, language, skills_offer: offerInput.split(',').map(s => s.trim()).filter(Boolean), skills_want: wantInput.split(',').map(s => s.trim()).filter(Boolean) });
      setSaving(false);
      showAlert('Profile updated successfully!');
    }, 800);
  }

  return (<>
    <div className="page-title">My Profile</div>
    <div className="page-sub">Manage your personal info, skills and preferences</div>
    <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg,#f3f1ff,#fff)', border: '1px solid rgba(127,119,221,0.2)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Profile Completeness</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Complete your profile to improve match quality</div>
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--purple-dark)' }}>{completePct}%</div>
      </div>
      <div className="progress">
        <div className="progress-fill" style={{ width: completePct + '%', background: completePct === 100 ? 'var(--teal)' : 'var(--purple)' }} />
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
        {[{ label: 'Name', done: !!name }, { label: 'Language', done: !!language }, { label: 'Skills Offer', done: !!offerInput }, { label: 'Skills Want', done: !!wantInput }, { label: 'Verified Badge', done: user.verified_badges.length > 0 }].map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
            <span style={{ color: item.done ? 'var(--teal)' : '#ccc' }}>{item.done ? '✓' : '○'}</span>
            <span style={{ color: item.done ? 'var(--teal)' : '#aaa' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
    <div className="tab-bar">
      <div className={`tab ${tab === 'info' ? 'active' : ''}`} onClick={() => setTab('info')}>Personal Info</div>
      <div className={`tab ${tab === 'skills' ? 'active' : ''}`} onClick={() => setTab('skills')}>Skills</div>
      <div className={`tab ${tab === 'badges' ? 'active' : ''}`} onClick={() => setTab('badges')}>Badges & Stats</div>
    </div>
    {tab === 'info' && (
      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 32 }}>
          <div className={`avatar ${user.color}`} style={{ width: 90, height: 90, fontSize: 32, marginBottom: 16, boxShadow: '0 4px 20px rgba(127,119,221,0.2)' }}>{user.initials}</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#111', marginBottom: 4 }}>{user.name}</div>
          <div style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>{user.email}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="badge badge-purple">⚡ {credits} Credits</span>
            <span className="badge badge-teal">★ {user.rating}</span>
            <span className="badge badge-amber">{user.language}</span>
          </div>
          <div style={{ marginTop: 20, padding: '12px 16px', background: '#f8f7f4', borderRadius: 10, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Member since</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#333' }}>March 2026</div>
          </div>
        </div>
        <div className="card">
          <div className="section-title">Edit Information</div>
          <div className="form-group"><label>Full Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="form-group"><label>Email Address</label><input value={user.email} disabled style={{ background: '#f5f4f0', color: '#888' }} /><div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>Email cannot be changed</div></div>
          <div className="form-group"><label>Preferred Language</label>
            <select value={language} onChange={e => setLanguage(e.target.value)}>
              <option>Tamil</option><option>Hindi</option><option>Telugu</option><option>Kannada</option><option>English</option>
            </select>
          </div>
          <div className="form-group"><label>New Password (leave blank to keep)</label><input type="password" placeholder="••••••••" /></div>
          <button className="btn btn-primary" style={{ width: '100%', padding: 11, marginTop: 4 }} onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : '✓ Save Changes'}</button>
        </div>
      </div>
    )}
    {tab === 'skills' && (
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Skills You Offer</div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>Skills you teach → earn credits</div>
          <div className="form-group"><label>Edit (comma separated)</label><textarea rows={3} value={offerInput} onChange={e => setOfferInput(e.target.value)} style={{ resize: 'vertical' }} /></div>
          <div style={{ marginBottom: 10 }}>{offerInput.split(',').filter(s => s.trim()).map(s => <span key={s} className="skill-tag" style={{ background: 'var(--teal-light)', color: 'var(--teal-dark)' }}>{s.trim()}</span>)}</div>
          <div style={{ background: 'var(--teal-light)', borderRadius: 8, padding: 10, fontSize: 12, color: 'var(--teal-dark)' }}>💡 More specific = better matches</div>
        </div>
        <div className="card">
          <div className="section-title">Skills You Want</div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>Skills you learn → spend credits</div>
          <div className="form-group"><label>Edit (comma separated)</label><textarea rows={3} value={wantInput} onChange={e => setWantInput(e.target.value)} style={{ resize: 'vertical' }} /></div>
          <div style={{ marginBottom: 10 }}>{wantInput.split(',').filter(s => s.trim()).map(s => <span key={s} className="skill-tag" style={{ background: 'var(--purple-light)', color: 'var(--purple-dark)' }}>{s.trim()}</span>)}</div>
          <div style={{ background: 'var(--purple-light)', borderRadius: 8, padding: 10, fontSize: 12, color: 'var(--purple-dark)' }}>💡 Used by Smart Matching algorithm</div>
        </div>
        <div style={{ gridColumn: '1/-1' }}>
          <button className="btn btn-primary" style={{ padding: '11px 32px' }} onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : '✓ Save Skill Changes'}</button>
        </div>
      </div>
    )}
    {tab === 'badges' && (
      <div className="grid-2">
        <div className="card">
          <div className="section-title">Verified Skill Badges</div>
          {user.verified_badges.length > 0 ? user.verified_badges.map(b => (
            <div key={b} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: '0.5px solid var(--border)' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--teal-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>✓</div>
              <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 600 }}>{b}</div><div style={{ fontSize: 12, color: '#888' }}>Peer-reviewed · Community verified</div></div>
              <span className="badge badge-teal">Verified</span>
            </div>
          )) : (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#aaa' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🏅</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>No badges yet</div>
              <div style={{ fontSize: 12, marginTop: 6 }}>Submit a skill for peer review to earn badges</div>
            </div>
          )}
        </div>
        <div className="card">
          <div className="section-title">Your Stats</div>
          {[
            { label: 'Language', val: user.language, color: 'var(--purple-dark)' },
            { label: 'Average Rating', val: '★ ' + user.rating, color: 'var(--amber)' },
            { label: 'Skills Offered', val: user.skills_offer.length, color: 'var(--teal)' },
            { label: 'Skills Wanted', val: user.skills_want.length, color: 'var(--coral)' },
            { label: 'Verified Badges', val: user.verified_badges.length, color: 'var(--purple-dark)' },
            { label: 'Credits Balance', val: credits, color: 'var(--purple-dark)' },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: '0.5px solid var(--border)' }}>
              <span style={{ fontSize: 13, color: '#555' }}>{s.label}</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: s.color }}>{s.val}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </>);
}

function Dashboard({ user, credits, setPage, onJoin }) {
  const [sessions, setSessions] = useState([]);
  const [txns, setTxns] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch(`/sessions/?user_id=${user.id}`),
      apiFetch(`/wallet/?user_id=${user.id}`),
      apiFetch('/listings/'),
    ]).then(([s, w, l]) => {
      setSessions(s); setTxns(w.transactions || []); setListings(l); setLoading(false);
    });
  }, [user.id]);

  const live = sessions.find(s => s.status === 'live');
  const upcoming = sessions.filter(s => s.status === 'upcoming');
  const completed = sessions.filter(s => s.status === 'completed');
  const suggested = listings.filter(l => user.skills_want.some(w => l.tags && l.tags.some(t => t.toLowerCase().includes(w.toLowerCase())))).slice(0, 3);

  if (loading) return <div className="loading">Loading dashboard…</div>;

  return (<>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
      <div>
        <div className="page-title">Good morning, {user.name.split(' ')[0]}! 👋</div>
        <div className="page-sub">Welcome back to PeerCraft</div>
      </div>
      <button className="btn btn-outline btn-sm" onClick={() => setPage('profile')}>👤 Edit Profile</button>
    </div>
    <div className="grid-4">
      <div className="stat-card"><div className="stat-lab">Time Credits</div><div className="stat-val" style={{ color: 'var(--purple-dark)' }}>{credits}</div><div className="stat-delta up">↑ +2 this week</div></div>
      <div className="stat-card"><div className="stat-lab">Total Sessions</div><div className="stat-val">{sessions.length}</div><div className="stat-delta up">↑ {upcoming.length} upcoming</div></div>
      <div className="stat-card"><div className="stat-lab">Completed</div><div className="stat-val">{completed.length}</div><div className="stat-delta up">✓ Done</div></div>
      <div className="stat-card"><div className="stat-lab">Your Rating</div><div className="stat-val">{user.rating}</div><div className="stat-delta up">★ Excellent</div></div>
    </div>
    {live && (
      <div className="card" style={{ borderColor: 'var(--coral)', borderWidth: 1.5, marginBottom: 16, background: '#fff9f7' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className={`avatar ${live.instructor_color}`} style={{ width: 44, height: 44, fontSize: 15 }}>{live.instructor_initials}</div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="session-badge sb-live">● LIVE NOW</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{live.skill} with {live.instructor_name}</span>
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>{live.scheduled_time} · {live.credits} credit/hr</div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => onJoin(live)}>Join Session →</button>
        </div>
      </div>
    )}
    <div className="grid-2" style={{ marginBottom: 16 }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
          <div className={`avatar ${user.color}`} style={{ width: 52, height: 52, fontSize: 18 }}>{user.initials}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#111' }}>{user.name}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{user.language} · ★ {user.rating}</div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setPage('profile')}>Edit</button>
        </div>
        <div className="section-title">Skills you offer</div>
        <div style={{ marginBottom: 14 }}>{user.skills_offer.map(s => <span key={s} className="skill-tag">{s}</span>)}</div>
        <div className="section-title">Skills you want</div>
        <div style={{ marginBottom: 14 }}>{user.skills_want.map(s => <span key={s} className="skill-tag" style={{ background: 'var(--purple-light)', color: 'var(--purple-dark)' }}>{s}</span>)}</div>
        <div className="section-title">Verified Badges</div>
        <div style={{ marginBottom: 16 }}>
          {user.verified_badges.length > 0
            ? user.verified_badges.map(v => <span key={v} className="badge badge-teal" style={{ marginRight: 5, marginBottom: 4 }}>✓ {v}</span>)
            : <span style={{ fontSize: 12, color: '#999' }}>No badges yet — <span style={{ color: 'var(--purple)', cursor: 'pointer' }} onClick={() => setPage('verify')}>get verified</span></span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={() => setPage('matching')}>Find Matches</button>
          <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setPage('verify')}>Get Verified</button>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Recent Transactions</div>
          <button className="btn btn-outline btn-sm" onClick={() => setPage('wallet')}>View All →</button>
        </div>
        {txns.slice(0, 5).map(t => (
          <div key={t.id} className="tx-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: t.transaction_type === 'earn' ? 'var(--teal-light)' : 'var(--coral-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>
                {t.transaction_type === 'earn' ? '↑' : '↓'}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{t.description}</div>
                <div style={{ fontSize: 11, color: '#999', marginTop: 1 }}>{new Date(t.created_at).toLocaleDateString()}</div>
              </div>
            </div>
            <div className={t.transaction_type === 'earn' ? 'tx-earn' : 'tx-spend'}>{t.transaction_type === 'earn' ? '+' : '-'}{t.amount}</div>
          </div>
        ))}
        {txns.length === 0 && <p style={{ fontSize: 13, color: '#999', textAlign: 'center', padding: '20px 0' }}>No transactions yet</p>}
      </div>
    </div>
    {suggested.length > 0 && (
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <div className="section-title" style={{ marginBottom: 2 }}>⚡ Suggested Matches For You</div>
            <div style={{ fontSize: 12, color: '#888' }}>Based on: {user.skills_want.join(', ')}</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setPage('matching')}>Run Smart Match →</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {suggested.map(l => (
            <div key={l.id} style={{ background: '#f8f7f4', border: '1px solid var(--border)', borderRadius: 12, padding: 16, cursor: 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--purple)'; e.currentTarget.style.background = 'var(--purple-light)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = '#f8f7f4'; }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div className={`avatar ${l.user_color}`} style={{ width: 38, height: 38, fontSize: 13 }}>{l.user_initials}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{l.user_name}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>★ {l.rating}</div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--purple-dark)', fontWeight: 500, marginBottom: 4 }}>{l.skill}</div>
              <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>{l.sessions_count} sessions · {l.level}</div>
              <span className="badge badge-purple" style={{ fontSize: 10 }}>Smart match</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </>);
}

function Discover({ onBook }) {
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/listings/?category=${cat}&search=${search}`).then(data => { setListings(data); setLoading(false); });
  }, [cat, search]);

  return (<>
    <div className="page-title">Discover Skills</div>
    <div className="page-sub">Browse skill listings from the PeerCraft community</div>
    <div className="card" style={{ marginBottom: 16 }}>
      <input placeholder="Search skills, instructors, tags…" value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: 12 }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['All', 'Tech', 'Language', 'Music', 'Design'].map(c => (
          <button key={c} className={`btn btn-sm ${cat === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
    </div>
    {loading && <div className="loading">Loading listings…</div>}
    {listings.map(l => (
      <div key={l.id} className="match-card">
        <div className={`avatar ${l.user_color}`} style={{ width: 44, height: 44, fontSize: 15 }}>{l.user_initials}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{l.name}</span>
            {l.is_verified && <span className="badge badge-teal">✓ Verified</span>}
            <span className="badge badge-amber">{l.level}</span>
          </div>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>{l.description}</div>
          <div>{l.tags && l.tags.map(t => <span key={t} className="skill-tag">{t}</span>)}</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 6 }}>★ {l.rating} · {l.sessions_count} sessions · {l.credits_per_hour} credit/hr</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <button className="btn btn-primary btn-sm" onClick={() => onBook(l)}>Book</button>
          <div style={{ fontSize: 11, color: '#888' }}>{l.availability && l.availability[0]}</div>
        </div>
      </div>
    ))}
    {!loading && listings.length === 0 && <div className="card" style={{ textAlign: 'center', color: '#888', padding: 40 }}>No listings found.</div>}
  </>);
}

function Matching({ onBook }) {
  const [query, setQuery] = useState('Tamil language for beginner');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  async function runMatch() {
    setLoading(true);
    const data = await apiFetch('/match/', { method: 'POST', body: JSON.stringify({ query }) });
    setResults(data);
    setLoading(false);
  }

  return (<>
    <div className="page-title">Smart Skill Matching</div>
    <div className="page-sub">TF-IDF + rating + availability hybrid algorithm</div>
    <div className="card" style={{ marginBottom: 16 }}>
      <label>What do you want to learn?</label>
      <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. Tamil language for beginner" />
        <button className="btn btn-primary" onClick={runMatch} disabled={loading}>{loading ? 'Matching…' : 'Find Matches'}</button>
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: '#888' }}>S = 0.4 × cosine_similarity + 0.35 × rating_score + 0.25 × availability_overlap</div>
    </div>
    {loading && <div className="card" style={{ textAlign: 'center', padding: 40, color: '#888' }}><div style={{ fontSize: 28, marginBottom: 8 }}>⚡</div>Running hybrid matching algorithm…</div>}
    {results && <>
      <div style={{ fontSize: 13, color: '#888', marginBottom: 12 }}>Top {results.length} matches — sorted by compatibility score</div>
      {results.map((l, i) => (
        <div key={l.id} className={`match-card ${i === 0 ? 'top' : ''}`}>
          <div className={`score-circle ${l.score >= 80 ? 'sc-high' : l.score >= 65 ? 'sc-mid' : 'sc-low'}`}>{l.score}%</div>
          <div className={`avatar ${l.user_color}`} style={{ width: 38, height: 38, fontSize: 13 }}>{l.user_initials}</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>#{i + 1} {l.user_name}</span>
              {i === 0 && <span className="badge badge-teal">Best match</span>}
              {l.is_verified && <span className="badge badge-purple">✓ Verified</span>}
            </div>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>{l.tags && l.tags.slice(0, 3).join(' · ')} · {l.availability && l.availability[0]}</div>
            <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#888' }}>
              <span>Similarity {l.sim_pct}%</span><span>Rating {l.rating_pct}%</span><span>Availability {l.avail_pct}%</span>
            </div>
            <div className="score-bar" style={{ marginTop: 8 }}><div className="score-fill" style={{ width: l.score + '%' }} /></div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onBook(l)}>Book →</button>
        </div>
      ))}
    </>}
  </>);
}

// ── UPDATED Sessions ──
const DEMO_SESSIONS = [
  {
    id: 'demo-1', skill: 'Python for Data Science – Pandas Deep Dive',
    instructor_name: 'Ravi Kumar', instructor_initials: 'RK',
    status: 'live', scheduled_time: 'Today 6:00 PM',
    credits: 1, duration_hours: 1, watchers: 24, elapsed: '32 min in',
    _demo: true,
  },
  {
    id: 'demo-2', skill: 'React 19 – Concurrent Features & Server Components',
    instructor_name: 'Priya M', instructor_initials: 'PM',
    status: 'live', scheduled_time: 'Today 6:30 PM',
    credits: 1, duration_hours: 1, watchers: 11, elapsed: '8 min in',
    _demo: true,
  },
  {
    id: 'demo-3', skill: 'Tamil Literature – Sangam Poetry Appreciation',
    instructor_name: 'Arjun J', instructor_initials: 'AJ',
    status: 'live', scheduled_time: 'Today 5:30 PM',
    credits: 1, duration_hours: 1, watchers: 6, elapsed: '51 min in',
    _demo: true,
  },
  {
    id: 'demo-4', skill: 'UI/UX Design with Figma',
    instructor_name: 'Sneha R', instructor_initials: 'SR',
    status: 'upcoming', scheduled_time: 'Tomorrow 10:00 AM',
    credits: 1, duration_hours: 2, _demo: true,
  },
  {
    id: 'demo-5', skill: 'Node.js & REST APIs',
    instructor_name: 'Karthik V', instructor_initials: 'KV',
    status: 'completed', scheduled_time: 'Mar 20, 4:00 PM',
    credits: 1, duration_hours: 1, _demo: true,
  },
];

function Sessions({ user, onJoin }) {
  const [sessions, setSessions] = useState([]);
  const [tab, setTab] = useState('live');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/sessions/?user_id=${user.id}`)
      .then(data => {
        // Merge API data with demo sessions — demo fills in any missing statuses
        const apiStatuses = new Set((data || []).map(s => s.status));
        const demosNeeded = DEMO_SESSIONS.filter(d => !apiStatuses.has(d.status));
        setSessions([...(data || []), ...demosNeeded]);
        setLoading(false);
      })
      .catch(() => {
        setSessions(DEMO_SESSIONS);
        setLoading(false);
      });
  }, [user.id]);

  const filtered = tab === 'all' ? sessions : sessions.filter(s => s.status === tab);

  const avatarColors = ['#10b981', '#3b82f6', '#f97316', '#ec4899', '#8b5cf6', '#14b8a6'];
  function getColor(name) {
    const idx = (name ? name.charCodeAt(0) : 0) % avatarColors.length;
    return avatarColors[idx];
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f0f5', padding: '0 0 32px' }}>
      {/* Page header */}
      <div style={{ padding: '28px 32px 20px' }}>
        <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 26, fontWeight: 700, color: '#1e2140' }}>
          My Sessions
        </div>
        <div style={{ color: '#888', fontSize: 14, marginTop: 3 }}>
          Manage your booked and completed skill sessions
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', padding: '0 32px', borderBottom: '2px solid #e5e5f0', marginBottom: 28 }}>
        {['all', 'live', 'upcoming', 'completed'].map(t => (
          <div
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 20px', fontSize: 14, fontWeight: 500, cursor: 'pointer',
              textTransform: 'capitalize',
              color: tab === t ? '#7c3aed' : '#aaa',
              borderBottom: tab === t ? '2px solid #7c3aed' : '2px solid transparent',
              marginBottom: -2, transition: 'all 0.2s', position: 'relative',
            }}
          >
            {t}
            {t === 'live' && sessions.some(s => s.status === 'live') && (
              <span style={{
                position: 'absolute', top: 8, right: 6,
                width: 7, height: 7, borderRadius: '50%',
                background: '#dc2626', display: 'inline-block',
              }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ padding: '0 32px' }}>
        {/* Live Now section header */}
        {(tab === 'live' || tab === 'all') && filtered.some(s => s.status === 'live') && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: '#fee2e2', color: '#dc2626',
                fontSize: 11, fontWeight: 600, letterSpacing: '0.5px',
                padding: '3px 10px', borderRadius: 99, textTransform: 'uppercase',
              }}>
                <span style={{
                  width: 7, height: 7, borderRadius: '50%', background: '#dc2626',
                  display: 'inline-block', animation: 'livePulse 1.4s infinite',
                }} />
                Live Now
              </div>
              <span style={{ background: '#ede9fe', color: '#7c3aed', fontSize: 12, fontWeight: 600, padding: '2px 9px', borderRadius: 99 }}>
                {filtered.filter(s => s.status === 'live').length}
              </span>
            </div>
            <span style={{ fontSize: 13, color: '#7c3aed', cursor: 'pointer', fontWeight: 500 }}>View all →</span>
          </div>
        )}

        {loading && <div style={{ textAlign: 'center', color: '#888', padding: 40 }}>Loading sessions…</div>}

        {filtered.map((s, i) => (
          <div
            key={s.id}
            style={{
              background: '#fff', borderRadius: 18, padding: '20px 22px', marginBottom: 16,
              display: 'flex', alignItems: 'center', gap: 18,
              boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
              transition: 'transform 0.2s, box-shadow 0.2s',
              animation: `slideIn 0.4s ease ${i * 0.07}s both`,
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.05)'; }}
          >
            {/* Avatar */}
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: getColor(s.instructor_name),
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 18, color: '#fff', flexShrink: 0,
            }}>
              {s.instructor_initials}
            </div>

            {/* Info */}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 15, color: '#1e2140' }}>{s.skill}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: '#666' }}>with {s.instructor_name}</span>
                <span style={{ color: '#ccc' }}>·</span>
                <span style={{ background: '#f3f0ff', color: '#7c3aed', fontSize: 11, fontWeight: 500, padding: '2px 9px', borderRadius: 6 }}>
                  {s.skill}
                </span>
                <span style={{
                  background: s.status === 'live' ? '#fee2e2' : s.status === 'upcoming' ? '#fef9c3' : '#f0fdf4',
                  color: s.status === 'live' ? '#dc2626' : s.status === 'upcoming' ? '#a16207' : '#166534',
                  fontSize: 11, fontWeight: 600, padding: '2px 9px', borderRadius: 6,
                }}>
                  {s.status === 'live' ? '● Live' : s.status === 'upcoming' ? '↑ Upcoming' : '✓ Done'}
                </span>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <div style={{ fontSize: 13, color: '#888' }}>
                {s.status === 'live' ? `👥 ${s.watchers || 24} watching` : s.scheduled_time}
              </div>
              <div style={{ fontSize: 12, color: '#aaa', background: '#f7f7fc', padding: '3px 10px', borderRadius: 8 }}>
                {s.status === 'live' ? `🕐 ${s.elapsed || 'Live now'}` : `${s.credits} credit · ${s.duration_hours}hr`}
              </div>
            </div>

            {/* Action button */}
            {s.status === 'live' && (
              <button
                onClick={() => onJoin({
                  ...s,
                  instructor_color: s.instructor_color || 'av-green',
                  instructor_initials: s.instructor_initials || 'RK',
                  instructor_name: s.instructor_name || 'Instructor',
                })}
                style={{
                  padding: '9px 20px',
                  background: 'linear-gradient(135deg,#7c3aed,#6366f1)',
                  color: '#fff', border: 'none', borderRadius: 10,
                  fontWeight: 600, fontSize: 13, cursor: 'pointer',
                  transition: 'all 0.2s', whiteSpace: 'nowrap', flexShrink: 0,
                }}
                onMouseEnter={e => { e.currentTarget.style.opacity = '0.87'; e.currentTarget.style.transform = 'scale(1.03)'; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'scale(1)'; }}
              >
                Join Session
              </button>
            )}
            {s.status === 'upcoming' && (
              <span style={{ background: '#fef9c3', color: '#a16207', fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 8 }}>
                Scheduled
              </span>
            )}
            {s.status === 'completed' && (
              <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 500 }}>Completed ✓</span>
            )}
          </div>
        ))}

        {!loading && filtered.length === 0 && (
          <div style={{ background: '#fff', borderRadius: 18, padding: 40, textAlign: 'center', color: '#aaa', fontSize: 14, boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
            No {tab} sessions.
          </div>
        )}
      </div>

      <style>{`
        @keyframes livePulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.3)} }
        @keyframes slideIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}

function Wallet({ user }) {
  const [data, setData] = useState(null);
  useEffect(() => { apiFetch(`/wallet/?user_id=${user.id}`).then(setData); }, [user.id]);
  if (!data) return <div className="loading">Loading wallet…</div>;

  return (<>
    <div className="page-title">Time-Credit Wallet</div>
    <div className="page-sub">1 credit = 1 hour taught</div>
    <div className="grid-3" style={{ marginBottom: 20 }}>
      <div className="stat-card"><div className="stat-val" style={{ color: 'var(--purple-dark)' }}>{data.balance}</div><div className="stat-lab">Current Balance</div></div>
      <div className="stat-card"><div className="stat-val" style={{ color: 'var(--teal)' }}>{data.total_earned}</div><div className="stat-lab">Total Earned</div></div>
      <div className="stat-card"><div className="stat-val" style={{ color: 'var(--coral)' }}>{data.total_spent}</div><div className="stat-lab">Total Spent</div></div>
    </div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="section-title">Credits Earned vs Spent — Last 6 Weeks</div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', height: 100, padding: '8px 0' }}>
        {[{ earn: 2, spend: 1 }, { earn: 3, spend: 2 }, { earn: 1, spend: 1 }, { earn: 4, spend: 2 }, { earn: 2, spend: 3 }, { earn: data.total_earned, spend: data.total_spent }].map((w, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <div style={{ width: '100%', display: 'flex', gap: 2, alignItems: 'flex-end' }}>
              <div style={{ flex: 1, height: Math.min(w.earn, 5) * 18 + 'px', background: 'var(--teal)', borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
              <div style={{ flex: 1, height: Math.min(w.spend, 5) * 18 + 'px', background: 'var(--coral)', borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
            </div>
            <div style={{ fontSize: 10, color: '#888' }}>W{i + 1}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><div style={{ width: 12, height: 12, background: 'var(--teal)', borderRadius: 2 }} /> Earned</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><div style={{ width: 12, height: 12, background: 'var(--coral)', borderRadius: 2 }} /> Spent</div>
      </div>
    </div>
    <div className="card">
      <div className="section-title">Transaction History</div>
      {data.transactions.map(t => (
        <div key={t.id} className="tx-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: t.transaction_type === 'earn' ? 'var(--teal-light)' : 'var(--coral-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
              {t.transaction_type === 'earn' ? '↑' : '↓'}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t.description}</div>
              <div style={{ fontSize: 11, color: '#888' }}>{t.session_label} · {new Date(t.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          <div className={t.transaction_type === 'earn' ? 'tx-earn' : 'tx-spend'} style={{ fontSize: 15 }}>
            {t.transaction_type === 'earn' ? '+' : '-'}{t.amount}
          </div>
        </div>
      ))}
      {data.transactions.length === 0 && <p style={{ fontSize: 13, color: '#888' }}>No transactions yet.</p>}
    </div>
  </>);
}

function Verify({ user, showAlert }) {
  const [tab, setTab] = useState('review');
  const [queue, setQueue] = useState([]);
  const [skill, setSkill] = useState('React');
  const [link, setLink] = useState('');
  const [desc, setDesc] = useState('');
  const [stars, setStars] = useState({});

  useEffect(() => { apiFetch('/verify/').then(setQueue); }, []);

  async function approve(id) {
    await apiFetch('/verify/approve/', { method: 'POST', body: JSON.stringify({ submission_id: id }) });
    setQueue(q => q.map(x => x.id === id ? { ...x, status: 'approved' } : x));
    showAlert('Badge approved and awarded!');
  }

  async function submitVerify() {
    if (!link || !desc) { showAlert('Please fill all fields.', 'error'); return; }
    await apiFetch('/verify/submit/', { method: 'POST', body: JSON.stringify({ user_id: user.id, skill, artifact_link: link, description: desc }) });
    showAlert('Submitted for peer review!');
    setLink(''); setDesc('');
  }

  return (<>
    <div className="page-title">Skill Verification</div>
    <div className="page-sub">Earn credibility badges — peer-reviewed by community experts</div>
    <div className="tab-bar">
      <div className={`tab ${tab === 'review' ? 'active' : ''}`} onClick={() => setTab('review')}>Review Queue</div>
      <div className={`tab ${tab === 'submit' ? 'active' : ''}`} onClick={() => setTab('submit')}>Submit for Verification</div>
      <div className={`tab ${tab === 'badges' ? 'active' : ''}`} onClick={() => setTab('badges')}>My Badges</div>
    </div>
    {tab === 'review' && <>
      <div style={{ fontSize: 13, color: '#888', marginBottom: 14 }}>{queue.filter(q => q.status === 'pending').length} submissions pending</div>
      {queue.map(q => (
        <div key={q.id} className="verify-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div className={`avatar ${q.submitter_color}`} style={{ width: 42, height: 42, fontSize: 14 }}>{q.submitter_initials}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{q.submitter_name} — <span style={{ color: 'var(--purple-dark)' }}>{q.skill}</span></div>
              <div style={{ fontSize: 12, color: 'var(--teal)' }}>{q.artifact_link}</div>
            </div>
            <span className={`badge ${q.status === 'approved' ? 'badge-teal' : 'badge-amber'}`}>{q.status === 'approved' ? '✓ Approved' : 'Pending'}</span>
          </div>
          <div style={{ fontSize: 13, color: '#555', marginBottom: 12 }}>{q.description}</div>
          {q.status === 'pending' && <>
            {['Accuracy', 'Clarity', 'Depth'].map(r => (
              <div key={r} className="rubric-row">
                <span style={{ fontSize: 13 }}>{r}</span>
                <div>{[1, 2, 3, 4, 5].map(n => (
                  <span key={n} style={{ fontSize: 20, cursor: 'pointer', color: ((stars[q.id] || {})[r] || 0) >= n ? 'var(--amber)' : '#ddd' }}
                    onClick={() => setStars(s => ({ ...s, [q.id]: { ...(s[q.id] || {}), [r]: n } }))}>★</span>
                ))}</div>
              </div>
            ))}
            <button className="btn btn-teal btn-sm" style={{ marginTop: 12 }} onClick={() => approve(q.id)}>Approve Badge ✓</button>
          </>}
          {q.status === 'approved' && <div style={{ fontSize: 12, color: 'var(--teal)' }}>✓ Badge awarded</div>}
        </div>
      ))}
    </>}
    {tab === 'submit' && <div className="card">
      <div className="section-title">Submit Skill for Peer Review</div>
      <div className="form-group"><label>Skill to verify</label>
        <select value={skill} onChange={e => setSkill(e.target.value)}>
          <option>React</option><option>Python</option><option>Tamil Language</option><option>UI Design</option><option>Node.js</option>
        </select>
      </div>
      <div className="form-group"><label>Artifact link (GitHub / Figma / Drive)</label><input value={link} onChange={e => setLink(e.target.value)} placeholder="https://github.com/yourusername/project" /></div>
      <div className="form-group"><label>Describe what you built</label><textarea rows={4} value={desc} onChange={e => setDesc(e.target.value)} style={{ resize: 'vertical' }} /></div>
      <button className="btn btn-primary" onClick={submitVerify}>Submit for Review →</button>
      <div style={{ fontSize: 12, color: '#888', marginTop: 10 }}>Badge auto-awarded if 2/3 verifiers rate 4+/5.</div>
    </div>}
    {tab === 'badges' && <>
      {user.verified_badges.length > 0 ? user.verified_badges.map(b => (
        <div key={b} className="card" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--teal-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>✓</div>
          <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 500 }}>{b}</div><div style={{ fontSize: 12, color: '#888' }}>Peer-verified</div></div>
          <span className="badge badge-teal">Verified</span>
        </div>
      )) : <div className="card" style={{ textAlign: 'center', color: '#888', padding: 40 }}>No badges yet. Submit a skill!</div>}
    </>}
  </>);
}

function Analytics({ user }) {
  const [data, setData] = useState(null);
  useEffect(() => { apiFetch(`/analytics/?user_id=${user.id}`).then(setData); }, [user.id]);
  if (!data) return <div className="loading">Loading analytics…</div>;

  const skills = [{ name: 'React', hrs: 12 }, { name: 'Tamil', hrs: 8 }, { name: 'UI Design', hrs: 5 }, { name: 'Python', hrs: 3 }];
  const maxHrs = Math.max(...skills.map(s => s.hrs));

  return (<>
    <div className="page-title">Analytics Dashboard</div>
    <div className="page-sub">Track your learning progress and credit flow</div>
    <div className="grid-3" style={{ marginBottom: 20 }}>
      <div className="stat-card"><div className="stat-val">{data.total_earned}</div><div className="stat-lab">Credits Earned</div></div>
      <div className="stat-card"><div className="stat-val">{data.sessions_completed}</div><div className="stat-lab">Sessions Done</div></div>
      <div className="stat-card"><div className="stat-val">{data.match_accuracy}%</div><div className="stat-lab">Match Accuracy</div></div>
    </div>
    <div className="grid-2">
      <div className="card">
        <div className="section-title">Teaching Hours by Skill</div>
        {skills.map(s => (
          <div key={s.name} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>{s.name}</span><span style={{ color: '#888' }}>{s.hrs} hrs</span></div>
            <div className="progress"><div className="progress-fill" style={{ width: (s.hrs / maxHrs * 100) + '%', background: 'var(--purple)' }} /></div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="section-title">Platform Benchmarks</div>
        {[
          { label: 'PeerCraft Hybrid', val: data.match_accuracy, color: 'var(--teal)' },
          { label: 'Session Completion', val: data.session_completion_rate, color: 'var(--purple)' },
          { label: 'Keyword-only Baseline', val: data.keyword_baseline, color: 'var(--muted)' },
        ].map(m => (
          <div key={m.label} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>{m.label}</span><span style={{ fontWeight: 500, color: m.color }}>{m.val}%</span></div>
            <div className="progress"><div className="progress-fill" style={{ width: m.val + '%', background: m.color }} /></div>
          </div>
        ))}
        <hr className="divider" />
        <div style={{ fontSize: 12, color: '#888' }}>PeerCraft outperforms keyword-only by <strong>+26 points</strong></div>
      </div>
    </div>
    <div className="card" style={{ marginTop: 16 }}>
      <div className="section-title">Credit Circulation</div>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {[{ label: 'Avg earned/week', val: '3.4', unit: 'credits' }, { label: 'Avg spent/week', val: '2.8', unit: 'credits' }, { label: 'Circulation rate', val: data.circulation_rate + 'x', unit: 'healthy' }, { label: 'Low balance alerts', val: '8%', unit: 'of users' }].map(m => (
          <div key={m.label} style={{ flex: '1 1 120px' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--purple-dark)' }}>{m.val}</div>
            <div style={{ fontSize: 12, color: '#888' }}>{m.label}</div>
            <div style={{ fontSize: 11, color: 'var(--teal)' }}>{m.unit}</div>
          </div>
        ))}
      </div>
    </div>
  </>);
}

// ── UPDATED SessionScreen ──
function SessionScreen({ session, user, onEnd }) {
  const [panelTab, setPanelTab] = useState('chat');
  const [chatMsg, setChatMsg] = useState('');
  const [chat, setChat] = useState([
    { from: 'instructor', initials: session.instructor_initials || 'TR', name: session.instructor_name, msg: '👋 Hello! Welcome to the session. Ready to start?', time: '6:00 PM' },
    { from: 'student', initials: user.initials, name: user.name.split(' ')[0], msg: "Yes, super excited! Let's begin 🙌", time: '6:00 PM' },
    { from: 'instructor', initials: session.instructor_initials || 'TR', name: session.instructor_name, msg: "Great! I've opened the whiteboard. We'll cover the basics first.", time: '6:01 PM' },
  ]);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [speaking, setSpeaking] = useState('instructor');
  const [timerSecs, setTimerSecs] = useState(32 * 60 + 14);

  useEffect(() => {
    const t = setInterval(() => setTimerSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setSpeaking(s => s === 'instructor' ? 'student' : 'instructor'), 4000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const msgs = [
      { from: 'instructor', initials: session.instructor_initials || 'TR', name: session.instructor_name, msg: 'Let me explain the vowel structure — look at the whiteboard 👆' },
      { from: 'student', initials: user.initials, name: user.name.split(' ')[0], msg: "Got it! So 'அ' is like the 'a' in apple?" },
      { from: 'instructor', initials: session.instructor_initials || 'TR', name: session.instructor_name, msg: 'Exactly! Short vowel. Now try typing it yourself in the code tab.' },
      { from: 'student', initials: user.initials, name: user.name.split(' ')[0], msg: "I ran the code — it printed 'a'. This is so cool! 😄" },
      { from: 'instructor', initials: session.instructor_initials || 'TR', name: session.instructor_name, msg: "Perfect! You're picking this up really fast 🎉" },
    ];
    msgs.forEach((msg, i) => {
      setTimeout(() => {
        setChat(c => [...c, { ...msg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
      }, (i + 1) * 8000);
    });
  }, []);

  const hh = String(Math.floor(timerSecs / 3600)).padStart(2, '0');
  const mm = String(Math.floor((timerSecs % 3600) / 60)).padStart(2, '0');
  const ss = String(timerSecs % 60).padStart(2, '0');

  function sendChat() {
    if (!chatMsg.trim()) return;
    setChat(c => [...c, { from: 'student', initials: user.initials, name: user.name.split(' ')[0], msg: chatMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setChatMsg('');
  }

  const participants = [
    { initials: session.instructor_initials || 'RK', name: session.instructor_name, role: 'Host', bg: '#7c3aed', icons: '🎙 📹' },
    { initials: user.initials, name: user.name, role: 'You', bg: '#10b981', icons: '🎙', isMe: true },
    { initials: 'AM', name: 'Anjali M', role: '', bg: '#3b82f6', icons: '🔇 📹' },
    { initials: 'SK', name: 'Suresh K', role: '', bg: '#f97316', icons: '🎙' },
    { initials: 'PR', name: 'Pooja R', role: '', bg: '#ec4899', icons: '🔇' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0f1117', color: '#fff', overflow: 'hidden' }}>

      {/* TOP BAR */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#161b27', borderBottom: '0.5px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 500, padding: '3px 9px', borderRadius: 99, display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, background: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.3s infinite' }} />
            Live
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{session.skill}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>Hosted by {session.instructor_name} · 24 participants</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.07)', padding: '4px 12px', borderRadius: 8, fontVariantNumeric: 'tabular-nums' }}>
            {hh}:{mm}:{ss}
          </div>
          <button onClick={onEnd} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
            Leave
          </button>
        </div>
      </div>

      {/* ROOM BODY */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* VIDEO AREA */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 12, gap: 10, overflow: 'hidden' }}>

          {/* Main screen share */}
          <div style={{ flex: 1, background: '#1a2035', borderRadius: 12, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'flex-start', padding: 16, flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                {session.instructor_name.toLowerCase().replace(' ', '_')} is sharing screen
              </span>
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#a9b1d6', lineHeight: 1.8 }}>
              <span style={{ color: '#565f89' }}># Load and explore dataset</span><br />
              <span style={{ color: '#bb9af7' }}>import</span> pandas <span style={{ color: '#bb9af7' }}>as</span> pd<br />
              <span style={{ color: '#bb9af7' }}>import</span> numpy <span style={{ color: '#bb9af7' }}>as</span> np<br /><br />
              df = pd.<span style={{ color: '#7aa2f7' }}>read_csv</span>(<span style={{ color: '#9ece6a' }}>'sales_data.csv'</span>)<br />
              df.<span style={{ color: '#7aa2f7' }}>head</span>()<br /><br />
              <span style={{ color: '#565f89' }}># Group by region</span><br />
              result = df.<span style={{ color: '#7aa2f7' }}>groupby</span>(<span style={{ color: '#9ece6a' }}>'region'</span>)[<span style={{ color: '#9ece6a' }}>'revenue'</span>].<span style={{ color: '#7aa2f7' }}>agg</span>([<span style={{ color: '#9ece6a' }}>'mean'</span>, <span style={{ color: '#9ece6a' }}>'sum'</span>])<br />
              result
            </div>
            <div style={{ position: 'absolute', bottom: 10, left: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#fff' }}>
                {session.instructor_initials || 'RK'}
              </div>
              <div style={{ background: 'rgba(0,0,0,0.6)', padding: '3px 10px', borderRadius: 6, fontSize: 12, color: '#fff' }}>{session.instructor_name} (Host)</div>
              <div style={{ background: 'rgba(0,0,0,0.6)', padding: '3px 8px', borderRadius: 6, fontSize: 11, color: '#10b981' }}>● mic on</div>
            </div>
          </div>

          {/* Participant tiles */}
          <div style={{ display: 'flex', gap: 8, height: 100, flexShrink: 0 }}>
            <div style={{ flex: 1, background: '#1a2035', borderRadius: 10, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', border: speaking === 'student' ? '2px solid #7c3aed' : '2px solid transparent', transition: 'border-color 0.3s' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: '#fff' }}>{user.initials}</div>
              <div style={{ position: 'absolute', bottom: 5, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>You</div>
            </div>
            {[
              { initials: 'AM', bg: '#3b82f6', name: 'Anjali M', muted: true },
              { initials: 'SK', bg: '#f97316', name: 'Suresh K', muted: false },
              { initials: 'PR', bg: '#ec4899', name: 'Pooja R', muted: true },
              { initials: 'VN', bg: '#8b5cf6', name: 'Vijay N', muted: false },
            ].map(p => (
              <div key={p.initials} style={{ flex: 1, background: '#1a2035', borderRadius: 10, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid transparent' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: p.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: '#fff' }}>{p.initials}</div>
                <div style={{ position: 'absolute', bottom: 5, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>{p.name}</div>
                {p.muted && <div style={{ position: 'absolute', top: 5, right: 5, background: '#dc2626', borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9 }}>🔇</div>}
              </div>
            ))}
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)' }}>+19</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>more</div>
            </div>
          </div>
        </div>

        {/* SIDEBAR PANEL */}
        <div style={{ width: 280, background: '#161b27', borderLeft: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          <div style={{ display: 'flex', borderBottom: '0.5px solid rgba(255,255,255,0.08)' }}>
            {['chat', 'people', 'board'].map(t => (
              <div key={t} onClick={() => setPanelTab(t)} style={{ flex: 1, padding: '10px 0', textAlign: 'center', fontSize: 12, color: panelTab === t ? '#a78bfa' : 'rgba(255,255,255,0.4)', cursor: 'pointer', borderBottom: panelTab === t ? '2px solid #7c3aed' : '2px solid transparent', textTransform: 'capitalize' }}>
                {t}
              </div>
            ))}
          </div>

          {panelTab === 'chat' && (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {chat.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, background: c.from === 'student' ? '#10b981' : '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600, color: '#fff' }}>{c.initials}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: c.from === 'student' ? '#10b981' : '#a78bfa' }}>{c.name}</span>
                        <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{c.time}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2, lineHeight: 1.5 }}>{c.msg}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '10px 12px', borderTop: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', gap: 8 }}>
                <input value={chatMsg} onChange={e => setChatMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} placeholder="Type a message..." style={{ flex: 1, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '7px 12px', fontSize: 13, color: '#fff', outline: 'none' }} />
                <button onClick={sendChat} style={{ background: '#7c3aed', border: 'none', borderRadius: 8, width: 34, cursor: 'pointer', color: '#fff', fontSize: 14 }}>➤</button>
              </div>
            </div>
          )}

          {panelTab === 'people' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>24 participants</div>
              {participants.map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: p.isMe ? 'rgba(124,58,237,0.1)' : 'rgba(255,255,255,0.04)', border: p.isMe ? '1px solid rgba(124,58,237,0.3)' : 'none' }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: p.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#fff' }}>{p.initials}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{p.name}</div>
                    {p.role && <div style={{ fontSize: 11, color: p.isMe ? '#10b981' : '#a78bfa' }}>{p.role}</div>}
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>{p.icons}</div>
                </div>
              ))}
              <div style={{ padding: '8px 10px', fontSize: 11, color: 'rgba(255,255,255,0.25)', textAlign: 'center' }}>+ 19 more participants</div>
            </div>
          )}

          {panelTab === 'board' && (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.25)', fontSize: 13 }}>
                <div style={{ fontSize: 28, marginBottom: 6, opacity: 0.3 }}>✏️</div>
                <div>Whiteboard coming soon</div>
                <div style={{ fontSize: 11, marginTop: 4, opacity: 0.6 }}>Collaborate with diagrams & notes</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CONTROLS BAR */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '10px 16px', background: '#161b27', borderTop: '0.5px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
        {[
          { icon: mic ? '🎙' : '🔇', label: 'Mute', active: mic, onClick: () => setMic(m => !m) },
          { icon: cam ? '📹' : '🚫', label: 'Camera', active: cam, onClick: () => setCam(c => !c) },
          { icon: '🖥', label: 'Share', active: false, onClick: () => {} },
          { icon: '✋', label: 'Hand', active: handRaised, onClick: () => setHandRaised(h => !h) },
          { icon: '😊', label: 'React', active: false, onClick: () => {
            const emojis = ['👏', '🙌', '❤️', '💡', '🔥'];
            const e = emojis[Math.floor(Math.random() * emojis.length)];
            setChat(c => [...c, { from: 'student', initials: user.initials, name: user.name.split(' ')[0], msg: e, time: 'now' }]);
            setPanelTab('chat');
          }},
        ].map(btn => (
          <button key={btn.label} onClick={btn.onClick} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, background: btn.active ? 'rgba(124,58,237,0.3)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', color: btn.active ? '#a78bfa' : 'rgba(255,255,255,0.7)', fontSize: 18, minWidth: 56, transition: 'background 0.2s' }}>
            {btn.icon}
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>{btn.label}</span>
          </button>
        ))}
        <button onClick={onEnd} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, background: 'rgba(220,38,38,0.2)', border: 'none', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', color: '#f87171', fontSize: 18, minWidth: 56 }}>
          📵
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>Leave</span>
        </button>
      </div>

      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
    </div>
  );
}

function BookModal({ listing, credits, onBook, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>×</button>
        <div className="modal-title">Book Session</div>
        <div className="modal-sub">Confirm booking with {listing.user_name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderTop: '0.5px solid var(--border)', borderBottom: '0.5px solid var(--border)', marginBottom: 16 }}>
          <div className={`avatar ${listing.user_color}`} style={{ width: 44, height: 44, fontSize: 15 }}>{listing.user_initials}</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{listing.name}</div>
            <div style={{ fontSize: 12, color: '#888' }}>★ {listing.rating} · {listing.sessions_count} sessions</div>
          </div>
          {listing.is_verified && <span className="badge badge-teal">✓ Verified</span>}
        </div>
        <div className="form-group"><label>Select time slot</label>
          <select>{listing.availability && listing.availability.map(a => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="form-group"><label>Duration</label>
          <select><option>1 hour (1 credit)</option><option>2 hours (2 credits)</option></select>
        </div>
        <div style={{ background: 'var(--purple-light)', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Session cost</span><span style={{ fontWeight: 600 }}>1 credit</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, color: '#888' }}><span>Balance after booking</span><span>{credits - listing.credits_per_hour} credits</span></div>
        </div>
        {credits < listing.credits_per_hour && <div className="alert alert-error">Insufficient credits. Teach a skill first.</div>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={onBook} disabled={credits < listing.credits_per_hour}>Confirm Booking →</button>
        </div>
      </div>
    </div>
  );
}