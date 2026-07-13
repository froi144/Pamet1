import { useMemo, useState } from 'react';
import { SEED_CHATROOMS, CHATROOM_MESSAGES, SEED_USERS, USER_CLASSES } from '../presidentMockData';

/**
 * SRS 5.0 — Chatroom & Communication.
 * 5.1 & 5.2 Communication hub: available chatrooms + the active message feed.
 * 5.3 Direct Messaging: a list of users the President can start a DM thread
 *     with. Sending is mocked (appended to local state).
 */
export default function CommunicationSection({ notify }) {
  const rooms = useMemo(() => SEED_CHATROOMS.filter((r) => r.active), []);
  const [active, setActive] = useState({ type: 'room', id: rooms[0]?.id });
  const [draft, setDraft] = useState('');

  // Local, mutable message threads. Rooms seed from CHATROOM_MESSAGES; DMs
  // start empty until the President sends the first message.
  const [threads, setThreads] = useState(() => {
    const seeded = {};
    Object.entries(CHATROOM_MESSAGES).forEach(([roomId, msgs]) => {
      seeded[`room:${roomId}`] = msgs.map((m) => ({ ...m }));
    });
    return seeded;
  });

  const key = `${active.type}:${active.id}`;
  const messages = threads[key] || [];

  const activeRoom = active.type === 'room' ? rooms.find((r) => r.id === active.id) : null;
  const activeUser = active.type === 'dm' ? SEED_USERS.find((u) => u.id === active.id) : null;

  function send(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    const msg = {
      id: Date.now(),
      user: 'Dr. Jose Rizal',
      role: 'president',
      time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      text: draft.trim(),
      self: true,
    };
    setThreads((prev) => ({ ...prev, [key]: [...(prev[key] || []), msg] }));
    setDraft('');
  }

  function startDM(user) {
    setActive({ type: 'dm', id: user.id });
    if (!threads[`dm:${user.id}`]) {
      setThreads((prev) => ({ ...prev, [`dm:${user.id}`]: [] }));
    }
    notify(`Opened a direct message thread with ${user.name}.`);
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Chatroom &amp; Messages</h1>
          <p className="adm-section-subtitle">Follow chapter conversations and message officers or members directly.</p>
        </div>
      </div>

      <div className="adm-comm-layout">
        {/* Left: chatrooms + direct messages */}
        <div className="adm-comm-side">
          <div className="adm-panel" style={{ padding: 16 }}>
            <div className="adm-panel-title" style={{ marginBottom: 12 }}><i className="fas fa-hashtag"></i> Chatrooms</div>
            <div className="adm-comm-list">
              {rooms.map((r) => (
                <button
                  key={r.id}
                  className={`adm-comm-item ${active.type === 'room' && active.id === r.id ? 'active' : ''}`}
                  onClick={() => setActive({ type: 'room', id: r.id })}
                >
                  <div className="adm-comm-avatar"><i className={`fas ${r.visibility === 'private' ? 'fa-lock' : 'fa-hashtag'}`}></i></div>
                  <div className="adm-comm-item-body">
                    <div className="adm-comm-item-title">{r.name}</div>
                    <div className="adm-comm-item-sub">{r.members} members</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="adm-panel" style={{ padding: 16 }}>
            <div className="adm-panel-title" style={{ marginBottom: 12 }}><i className="fas fa-paper-plane"></i> Direct Messages</div>
            <div className="adm-comm-list">
              {SEED_USERS.map((u) => (
                <button
                  key={u.id}
                  className={`adm-comm-item ${active.type === 'dm' && active.id === u.id ? 'active' : ''}`}
                  onClick={() => startDM(u)}
                >
                  <div className="adm-comm-avatar dm">{initials(u.name)}</div>
                  <div className="adm-comm-item-body">
                    <div className="adm-comm-item-title">{u.name}</div>
                    <div className="adm-comm-item-sub">{roleLabel(u.role)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: message feed */}
        <div className="adm-panel adm-comm-feed">
          <div className="adm-comm-feed-head">
            <div className={`adm-comm-avatar ${active.type === 'dm' ? 'dm' : ''}`}>
              {active.type === 'room'
                ? <i className={`fas ${activeRoom?.visibility === 'private' ? 'fa-lock' : 'fa-hashtag'}`}></i>
                : initials(activeUser?.name || '?')}
            </div>
            <div>
              <div className="adm-comm-feed-title">
                {active.type === 'room' ? activeRoom?.name : activeUser?.name}
              </div>
              <div className="adm-comm-feed-sub">
                {active.type === 'room'
                  ? `${activeRoom?.members} members · ${activeRoom?.visibility === 'private' ? 'Private' : 'Public'}`
                  : `Direct message · ${roleLabel(activeUser?.role)}`}
              </div>
            </div>
          </div>

          <div className="adm-comm-scroll">
            {messages.length === 0 ? (
              <div className="adm-empty">
                <i className="fas fa-comment-dots"></i>
                <p>No messages yet. Say hello to start the conversation.</p>
              </div>
            ) : (
              messages.map((m) => (
                <div className={`adm-msg ${m.self ? '' : ''}`} key={m.id}>
                  <div className="adm-msg-avatar">{initials(m.user)}</div>
                  <div className="adm-msg-body">
                    <div className="adm-msg-head">
                      <span className="adm-msg-author">{m.user}</span>
                      <span className="adm-msg-time">{m.time}</span>
                      {m.self && <span className="adm-msg-muted-tag" style={{ color: 'var(--adm-green)', background: 'var(--adm-green-soft)', borderColor: 'var(--adm-green-border)' }}>You</span>}
                    </div>
                    <div className="adm-msg-text">{m.text}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form className="adm-comm-composer" onSubmit={send}>
            <input
              type="text"
              placeholder={`Message ${active.type === 'room' ? activeRoom?.name : activeUser?.name}…`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="adm-btn adm-btn-primary" disabled={!draft.trim()}>
              <i className="fas fa-paper-plane"></i> Send
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
function roleLabel(key) {
  return (USER_CLASSES.find((c) => c.key === key) || {}).label || key;
}
