import { useState } from 'react';
import { CHATROOM_MESSAGES } from '../adminMockData';

/**
 * SRS 4.0 — Manage Chatroom.
 * 4.1–4.3 Grid of chatroom cards with "Add New Chatroom", per-card "Edit"
 * configuration, and a destructive "Delete" guarded by a confirmation dialog.
 * 4.4 Per-chatroom Moderation panel: recent message log with inline
 * "Delete Message", "Mute User", and "Remove User" actions.
 */
export default function ChatroomsSection({ chatrooms, setChatrooms, notify }) {
  const [editing, setEditing] = useState(null); // { mode, room } | null
  const [deleting, setDeleting] = useState(null); // room | null
  const [moderating, setModerating] = useState(null); // room | null

  function handleSave(form) {
    if (editing.mode === 'create') {
      const id = Math.max(0, ...chatrooms.map((c) => c.id)) + 1;
      setChatrooms((prev) => [...prev, { id, members: 0, active: true, ...form }]);
      notify(`Chatroom "${form.name}" created.`);
    } else {
      setChatrooms((prev) => prev.map((c) => (c.id === editing.room.id ? { ...c, ...form } : c)));
      notify(`Chatroom "${form.name}" updated.`);
    }
    setEditing(null);
  }

  function toggleActive(room) {
    setChatrooms((prev) => prev.map((c) => (c.id === room.id ? { ...c, active: !c.active } : c)));
    notify(`"${room.name}" ${room.active ? 'archived' : 'activated'}.`);
  }

  function confirmDelete() {
    setChatrooms((prev) => prev.filter((c) => c.id !== deleting.id));
    notify(`Chatroom "${deleting.name}" deleted.`);
    setDeleting(null);
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Manage Chatroom</h1>
          <p className="adm-section-subtitle">Create, configure, and moderate community discussion spaces.</p>
        </div>
        <button className="adm-btn adm-btn-primary" onClick={() => setEditing({ mode: 'create', room: null })}>
          <i className="fas fa-plus"></i> Add New Chatroom
        </button>
      </div>

      <div className="adm-chat-grid">
        {chatrooms.map((room) => (
          <div className="adm-chat-card" key={room.id}>
            <div className="adm-chat-card-head">
              <div className="adm-chat-icon">
                <i className={`fas ${room.visibility === 'private' ? 'fa-lock' : 'fa-hashtag'}`}></i>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="adm-chat-title">{room.name}</h3>
                <p className="adm-chat-desc">{room.description}</p>
              </div>
              <span className={`adm-badge ${room.active ? 'adm-badge-active' : 'adm-badge-inactive'}`}>
                {room.active ? 'Active' : 'Archived'}
              </span>
            </div>

            <div className="adm-chat-meta">
              <span className="adm-chat-meta-item"><i className="fas fa-users"></i> {room.members} members</span>
              <span className="adm-chat-meta-item">
                <i className={`fas ${room.visibility === 'private' ? 'fa-user-lock' : 'fa-globe'}`}></i>
                {room.visibility === 'private' ? 'Private' : 'Public'}
              </span>
            </div>

            <div className="adm-chat-foot">
              {room.active && (
                <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setModerating(room)}>
                  <i className="fas fa-shield-halved"></i> Moderate
                </button>
              )}
              <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setEditing({ mode: 'edit', room })}>
                <i className="fas fa-gear"></i> Edit
              </button>
              <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleActive(room)}>
                <i className={`fas ${room.active ? 'fa-box-archive' : 'fa-circle-play'}`}></i>
                {room.active ? 'Archive' : 'Activate'}
              </button>
              <button className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => setDeleting(room)}>
                <i className="fas fa-trash"></i> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ChatroomModal
          mode={editing.mode}
          room={editing.room}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      {deleting && (
        <div className="adm-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeleting(null); }}>
          <div className="adm-modal adm-modal-sm">
            <div className="adm-modal-body" style={{ textAlign: 'center' }}>
              <div className="adm-modal-icon danger"><i className="fas fa-triangle-exclamation"></i></div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 8 }}>Delete chatroom?</h3>
              <p style={{ fontSize: 14, color: '#6b7280', lineHeight: 1.55 }}>
                You're about to permanently delete <strong>{deleting.name}</strong> and all of its messages.
                This action cannot be undone.
              </p>
            </div>
            <div className="adm-modal-foot" style={{ justifyContent: 'center' }}>
              <button className="adm-btn adm-btn-ghost" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="adm-btn adm-btn-danger-solid" onClick={confirmDelete}>
                <i className="fas fa-trash"></i> Delete Chatroom
              </button>
            </div>
          </div>
        </div>
      )}

      {moderating && (
        <ModerationModal
          room={moderating}
          onClose={() => setModerating(null)}
          notify={notify}
        />
      )}
    </>
  );
}

/* ── 4.4 Chatroom Moderation ──────────────────────────────────────────── */
function ModerationModal({ room, onClose, notify }) {
  // Local, mutable copy of the room's recent messages so moderation actions
  // feel real before the backend exists.
  const [messages, setMessages] = useState(() => (CHATROOM_MESSAGES[room.id] || []).map((m) => ({ ...m })));

  function isSpam(text) {
    return /https?:|click this|buy cheap|followers/i.test(text);
  }

  function deleteMessage(id) {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    notify('Message deleted.');
  }

  function toggleMute(user) {
    setMessages((prev) => prev.map((m) => (m.user === user ? { ...m, muted: !m.muted } : m)));
    const nowMuted = !messages.find((m) => m.user === user)?.muted;
    notify(`${user} ${nowMuted ? 'muted' : 'unmuted'} in "${room.name}".`);
  }

  function removeUser(user) {
    setMessages((prev) => prev.filter((m) => m.user !== user));
    notify(`${user} removed from "${room.name}".`);
  }

  return (
    <div className="adm-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-modal">
        <div className="adm-modal-head">
          <div>
            <h3>Moderate — {room.name}</h3>
            <p>Review recent messages and take moderation actions.</p>
          </div>
          <button className="adm-modal-close" onClick={onClose} aria-label="Close"><i className="fas fa-times"></i></button>
        </div>
        <div className="adm-modal-body">
          {messages.length === 0 ? (
            <div className="adm-empty">
              <i className="fas fa-comment-slash"></i>
              <p>No messages to moderate.</p>
            </div>
          ) : (
            <div className="adm-msg-log">
              {messages.map((m) => (
                <div className={`adm-msg ${isSpam(m.text) ? 'flagged' : ''}`} key={m.id}>
                  <div className="adm-msg-avatar">{initials(m.user)}</div>
                  <div className="adm-msg-body">
                    <div className="adm-msg-head">
                      <span className="adm-msg-author">{m.user}</span>
                      <span className="adm-msg-time">{m.time}</span>
                      {m.muted && <span className="adm-msg-muted-tag"><i className="fas fa-volume-xmark"></i> Muted</span>}
                    </div>
                    <div className="adm-msg-text">{m.text}</div>
                    <div className="adm-msg-actions">
                      <button className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => deleteMessage(m.id)}>
                        <i className="fas fa-trash"></i> Delete Message
                      </button>
                      <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleMute(m.user)}>
                        <i className={`fas ${m.muted ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
                        {m.muted ? 'Unmute User' : 'Mute User'}
                      </button>
                      <button className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => removeUser(m.user)}>
                        <i className="fas fa-user-slash"></i> Remove User
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="adm-modal-foot">
          <button className="adm-btn adm-btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

function ChatroomModal({ mode, room, onClose, onSave }) {
  const [name, setName] = useState(room?.name || '');
  const [description, setDescription] = useState(room?.description || '');
  const [visibility, setVisibility] = useState(room?.visibility || 'public');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Chatroom name is required.');
      return;
    }
    onSave({ name: name.trim(), description: description.trim(), visibility });
  }

  return (
    <div className="adm-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-modal">
        <div className="adm-modal-head">
          <div>
            <h3>{mode === 'create' ? 'Add New Chatroom' : 'Edit Chatroom'}</h3>
            <p>{mode === 'create' ? 'Create a new discussion space.' : `Update "${room.name}" configuration.`}</p>
          </div>
          <button className="adm-modal-close" onClick={onClose} aria-label="Close"><i className="fas fa-times"></i></button>
        </div>
        <div className="adm-modal-body">
          <form id="adm-chat-form" onSubmit={handleSubmit}>
            {error && <div className="login-error-banner" style={{ marginBottom: 14 }}>{error}</div>}
            <div className="adm-field">
              <label htmlFor="c-name">Chatroom Name</label>
              <input id="c-name" type="text" value={name} placeholder="e.g. CPD & Seminars"
                onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="adm-field">
              <label htmlFor="c-desc">Description</label>
              <textarea id="c-desc" rows={3} value={description} placeholder="What is this chatroom for?"
                onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="adm-field">
              <label htmlFor="c-vis">Visibility</label>
              <select id="c-vis" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="public">Public — visible to all members</option>
                <option value="private">Private — invite only</option>
              </select>
            </div>
          </form>
        </div>
        <div className="adm-modal-foot">
          <button className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="adm-chat-form" className="adm-btn adm-btn-primary">
            <i className="fas fa-check"></i> {mode === 'create' ? 'Create Chatroom' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
