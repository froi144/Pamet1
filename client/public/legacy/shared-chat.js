// ── PametChat: shared Private Messages module used by every dashboard
// (member, trustee, treasurer, secretary, pro) ──────────────────────────
//
// Each role's legacy script defines its own authenticated apiFetch(path, opts)
// helper (memberApiFetch, trusteeApiFetch, ...). To reuse one chat
// implementation across all five dashboards, a role's getXMessages() should
// just do:
//
//   function getXMessages() {
//       setTimeout(() => PametChat.init(xApiFetch, '/x', 'X'), 0);
//       return PametChat.getMessagesHtml();
//   }
//
// where '/x' is that role's API route prefix (e.g. '/trustee') and 'X' is a
// short label used in a couple of empty-state messages.

const PametChat = (function () {
    let apiFetch = null;
    let routePrefix = '';
    let roleLabel = 'User';

    let conversationsCache = [];
    let activeConversationId = null;
    let messagesCache = {};      // conversationId -> messages[]
    let avatarUrlCache = {};     // avatar_path -> resolved signed URL
    let pollTimer = null;
    let searchTimer = null;

    // ── Online-status heartbeat ──────────────────────────────────────────
    // Runs as soon as this script loads (i.e. for as long as any dashboard
    // is open), independent of whether the Private Messages page is open,
    // so other users see this user go "online" the moment they log in.
    function sendHeartbeat() {
        const token = localStorage.getItem('pamet_token');
        if (!token) return;
        const base = window.__PAMET_API_BASE__ || 'http://localhost:4000/api';
        fetch(base + '/auth/heartbeat', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + token }
        }).catch(() => { /* silent — best effort */ });

        // Refresh the conversation list too, so other users' status dots
        // update while the Private Messages page is open (not just the
        // active thread, which already polls separately every 4s).
        if (document.getElementById('pametConversationList')) loadConversations();
    }
    sendHeartbeat();
    setInterval(sendHeartbeat, 20000);

    function statusDotHtml(isOnline) {
        return isOnline ? '<span class="msg-status-dot" title="Active now"></span>' : '';
    }

    function getMessagesHtml() {
        return `
            <h1 class="page-title">Private Messages</h1>
            <p class="page-subtitle">Send and receive direct messages. Search for any member or officer to start a new conversation.</p>
            <div class="msg-container">
                <div class="msg-list" id="msgList">
                    <div class="msg-search-wrap" style="display:flex;flex-direction:column;gap:8px;">
                        <input type="text" id="pametUserSearchInput" placeholder="Search people to message..." class="msg-search" oninput="PametChat.searchUsers(this.value)">
                        <div id="pametUserSearchResults" style="display:none;background:#fff;border:1px solid #e5e7eb;border-radius:8px;max-height:220px;overflow-y:auto;"></div>
                    </div>
                    <div id="pametConversationList">
                        <p style="font-size:12px;color:#6b7280;padding:14px;">Loading conversations…</p>
                    </div>
                </div>
                <div class="msg-thread" id="msgThread">
                    <div class="msg-empty-state">
                        <i class="fas fa-inbox"></i>
                        <p>Search for someone above or select a conversation to start messaging</p>
                    </div>
                </div>
            </div>`;
    }

    function init(apiFetchFn, prefix, label) {
        apiFetch = apiFetchFn;
        routePrefix = prefix;
        roleLabel = label || 'User';
        activeConversationId = null;
        loadConversations();
    }

    async function resolveAvatarUrl(avatarPath) {
        if (!avatarPath) return '';
        if (avatarUrlCache[avatarPath]) return avatarUrlCache[avatarPath];
        try {
            const signed = await apiFetch(routePrefix + '/documents/signed-url?path=' + encodeURIComponent(avatarPath));
            avatarUrlCache[avatarPath] = signed.url;
            return signed.url;
        } catch (e) {
            return '';
        }
    }

    function initialsOf(name) {
        return (name || 'U').split(' ').map((n) => n[0]).filter(Boolean).join('').toUpperCase().slice(0, 2) || 'U';
    }

    function roleTag(role) {
        const labels = { member: 'Member', trustee: 'Trustee', treasurer: 'Treasurer', secretary: 'Secretary', pro: 'PRO' };
        return labels[role] || role || '';
    }

    // "Active 5m ago" / "Active 3h ago" / "Active 2d ago" style label for
    // users who aren't currently online.
    function formatLastSeen(lastSeenAt) {
        if (!lastSeenAt) return 'Offline';
        const diffMs = Date.now() - new Date(lastSeenAt).getTime();
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) return 'Active just now';
        if (mins < 60) return 'Active ' + mins + 'm ago';
        const hours = Math.floor(mins / 60);
        if (hours < 24) return 'Active ' + hours + 'h ago';
        const days = Math.floor(hours / 24);
        return 'Active ' + days + 'd ago';
    }

    function presenceLabel(other) {
        return other.isOnline
            ? '<span style="color:#0c4206;">Active now</span>'
            : '<span style="color:#9ca3af;">' + formatLastSeen(other.last_seen_at) + '</span>';
    }

    async function loadConversations() {
        const list = document.getElementById('pametConversationList');
        try {
            const convos = await apiFetch(routePrefix + '/conversations');
            conversationsCache = convos;
            if (!list) return;

            if (!convos.length) {
                list.innerHTML = '<p style="font-size:12px;color:#6b7280;padding:14px;">No conversations yet. Search for someone above to start one.</p>';
                return;
            }

            list.innerHTML = convos.map((c) => {
                const other = c.otherUser || {};
                const name = other.full_name || 'Unknown User';
                const initials = initialsOf(name);
                return (
                    '<div class="msg-item ' + (c.unreadCount > 0 ? 'unread' : '') + '" data-convo-id="' + c.id + '" onclick="PametChat.openConversation(\'' + c.id + '\')">' +
                    '<div class="msg-avatar-wrap">' +
                    '<div class="msg-avatar chat-avatar-circle" style="background:#0c4206;" data-avatar-path="' + (other.avatar_path || '') + '">' + initials + '</div>' +
                    statusDotHtml(other.isOnline) +
                    '</div>' +
                    '<div class="msg-preview">' +
                    '<div class="msg-preview-header"><span class="msg-name">' + name + '</span><span class="msg-time">' + formatShortDate(c.last_message_at) + '</span></div>' +
                    '<p class="msg-snippet">' + (c.unreadCount > 0 ? c.unreadCount + ' new message(s)' : roleTag(other.role) + ' · ' + presenceLabel(other)) + '</p>' +
                    '</div>' +
                    (c.unreadCount > 0 ? '<span class="msg-unread-dot"></span>' : '') +
                    '</div>'
                );
            }).join('');

            list.querySelectorAll('.msg-avatar[data-avatar-path]').forEach(async (el) => {
                const path = el.getAttribute('data-avatar-path');
                if (!path) return;
                const url = await resolveAvatarUrl(path);
                if (url) el.innerHTML = '<img src="' + url + '" alt="">';
            });

            if (activeConversationId) {
                const activeEl = list.querySelector('[data-convo-id="' + activeConversationId + '"]');
                if (activeEl) activeEl.classList.add('active');
            }
        } catch (err) {
            if (list) list.innerHTML = '<p style="font-size:12px;color:#dc2626;padding:14px;">Failed to load conversations.</p>';
        }
    }

    function formatShortDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        const now = new Date();
        const sameDay = d.toDateString() === now.toDateString();
        return sameDay ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    function searchUsers(query) {
        clearTimeout(searchTimer);
        const resultsBox = document.getElementById('pametUserSearchResults');
        if (!resultsBox) return;
        if (!query.trim()) {
            resultsBox.style.display = 'none';
            resultsBox.innerHTML = '';
            return;
        }
        searchTimer = setTimeout(async () => {
            try {
                const users = await apiFetch(routePrefix + '/users?search=' + encodeURIComponent(query));
                if (!users.length) {
                    resultsBox.innerHTML = '<div style="padding:10px 14px;font-size:13px;color:#6b7280;">No users found.</div>';
                } else {
                    resultsBox.innerHTML = users.map((u) =>
                        '<div style="padding:10px 14px;font-size:13px;cursor:pointer;border-bottom:1px solid #f3f4f6;" onclick="PametChat.startConversation(\'' + u.id + '\')">' +
                        '<div style="font-weight:600;color:#1f2937;">' + u.full_name + ' <span style="font-weight:400;color:#9ca3af;font-size:11px;">(' + roleTag(u.role) + ')</span></div>' +
                        '<div style="font-size:11px;color:#6b7280;">' + u.email + '</div>' +
                        '</div>'
                    ).join('');
                }
                resultsBox.style.display = 'block';
            } catch (err) {
                resultsBox.innerHTML = '<div style="padding:10px 14px;font-size:13px;color:#dc2626;">Search failed.</div>';
                resultsBox.style.display = 'block';
            }
        }, 300);
    }

    async function startConversation(otherUserId) {
        try {
            const convo = await apiFetch(routePrefix + '/conversations', { method: 'POST', json: { otherUserId } });
            const input = document.getElementById('pametUserSearchInput');
            const resultsBox = document.getElementById('pametUserSearchResults');
            if (input) input.value = '';
            if (resultsBox) resultsBox.style.display = 'none';
            await loadConversations();
            openConversation(convo.id);
        } catch (err) {
            showModal('Error', err.message || 'Failed to start conversation.', 'error');
        }
    }

    async function openConversation(conversationId) {
        activeConversationId = conversationId;
        document.querySelectorAll('.msg-item').forEach((i) => i.classList.remove('active'));
        const activeEl = document.querySelector('.msg-item[data-convo-id="' + conversationId + '"]');
        if (activeEl) activeEl.classList.add('active');

        const convo = conversationsCache.find((c) => c.id === conversationId);
        const other = (convo && convo.otherUser) || {};
        const name = other.full_name || 'Unknown User';

        const thread = document.getElementById('msgThread');
        thread.innerHTML =
            '<div class="msg-thread-header">' +
            '<div class="msg-avatar-wrap" style="flex-shrink:0;">' +
            '<div class="msg-avatar chat-avatar-circle" id="pametThreadAvatar" style="background:#0c4206;">' + initialsOf(name) + '</div>' +
            statusDotHtml(other.isOnline) +
            '</div>' +
            '<div><div style="font-weight:700;font-size:15px;color:#1f2937;">' + name + '</div><div style="font-size:12px;color:#6b7280;">' + roleTag(other.role) + ' · ' + presenceLabel(other) + '</div></div>' +
            '</div>' +
            '<div class="msg-thread-body" id="msgThreadBody"><p style="font-size:12px;color:#6b7280;text-align:center;">Loading…</p></div>' +
            '<div class="msg-thread-input">' +
            '<input type="text" id="msgInput" placeholder="Type your reply..." class="msg-input" onkeydown="if(event.key===\'Enter\') PametChat.sendMessage()">' +
            '<button class="msg-send-btn" onclick="PametChat.sendMessage()"><i class="fas fa-paper-plane"></i></button>' +
            '</div>';

        if (other.avatar_path) {
            resolveAvatarUrl(other.avatar_path).then((url) => {
                const el = document.getElementById('pametThreadAvatar');
                if (url && el) el.innerHTML = '<img src="' + url + '" alt="">';
            });
        }

        // Render instantly from cache to avoid a loading flicker on re-open.
        if (messagesCache[conversationId]) {
            renderMessageBubbles(messagesCache[conversationId], other);
        }

        try {
            const messages = await apiFetch(routePrefix + '/conversations/' + conversationId + '/messages');
            messagesCache[conversationId] = messages;
            renderMessageBubbles(messages, other);
            loadConversations();
        } catch (err) {
            if (!messagesCache[conversationId]) document.getElementById('msgThreadBody').innerHTML = '<p style="color:#dc2626;text-align:center;">Failed to load messages.</p>';
        }

        startPolling();
    }

    // Poll the active conversation periodically so the other side's replies
    // show up without needing a manual refresh or reselect.
    function startPolling() {
        clearInterval(pollTimer);
        pollTimer = setInterval(async () => {
            if (!activeConversationId || !document.getElementById('msgThreadBody')) {
                clearInterval(pollTimer);
                return;
            }
            try {
                const convo = conversationsCache.find((c) => c.id === activeConversationId);
                const other = (convo && convo.otherUser) || {};
                const messages = await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages');
                const prev = messagesCache[activeConversationId] || [];
                if (JSON.stringify(prev) !== JSON.stringify(messages)) {
                    messagesCache[activeConversationId] = messages;
                    renderMessageBubbles(messages, other);
                }
            } catch (e) { /* silent — keep polling */ }
        }, 4000);
    }

    function myId() {
        return (window.__PAMET_USER__ && window.__PAMET_USER__.id) || null;
    }

    const REACTION_EMOJIS = ['😊', '😢', '😭', '😠', '❤️'];

    function reactionsBadgeHtml(reactions) {
        if (!reactions || !reactions.length) return '';
        const counts = {};
        reactions.forEach((r) => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
        const parts = Object.keys(counts).map((e) => e + (counts[e] > 1 ? ' ' + counts[e] : ''));
        return '<div class="msg-reactions-badge">' + parts.join('&nbsp;&nbsp;') + '</div>';
    }

    function closeReactionPicker() {
        const el = document.getElementById('msgReactionPicker');
        if (el) el.remove();
        document.removeEventListener('click', closeReactionPickerOnOutsideClick, true);
    }

    function closeReactionPickerOnOutsideClick(e) {
        const picker = document.getElementById('msgReactionPicker');
        if (picker && !picker.contains(e.target)) closeReactionPicker();
    }

    function openReactionPicker(bubbleEl, messageId) {
        closeReactionPicker();
        const rect = bubbleEl.getBoundingClientRect();
        const picker = document.createElement('div');
        picker.id = 'msgReactionPicker';
        picker.className = 'msg-reaction-picker';
        picker.style.cssText = 'position:fixed;z-index:10070;background:#fff;border-radius:24px;box-shadow:0 6px 20px rgba(0,0,0,0.22);padding:6px 10px;display:flex;gap:6px;top:' + Math.max(8, rect.top - 46) + 'px;left:' + Math.max(8, rect.left) + 'px;';
        picker.innerHTML = REACTION_EMOJIS.map((e) =>
            '<button style="font-size:20px;background:none;border:none;cursor:pointer;padding:2px;line-height:1;" onclick="PametChat.reactToMessage(\'' + messageId + '\', \'' + e + '\')">' + e + '</button>'
        ).join('');
        document.body.appendChild(picker);
        setTimeout(() => document.addEventListener('click', closeReactionPickerOnOutsideClick, true), 0);
    }

    // Long-press (hold-click) on a message bubble to open the emoji reaction
    // picker. Bound once via delegation on the thread body, since bubbles
    // themselves are re-rendered on every poll.
    function attachReactionLongPress() {
        const body = document.getElementById('msgThreadBody');
        if (!body || body.dataset.longpressBound) return;
        body.dataset.longpressBound = 'true';

        // A single click on a bubble opens the reaction picker; it stays
        // open until the user clicks anywhere outside it (handled by
        // closeReactionPickerOnOutsideClick).
        body.addEventListener('click', (e) => {
            const bubble = e.target.closest('.msg-bubble');
            if (!bubble) return;
            const wrap = bubble.closest('.msg-bubble-wrap');
            const messageId = wrap && wrap.getAttribute('data-msg-id');
            if (messageId) openReactionPicker(bubble, messageId);
        });
    }

    async function reactToMessage(messageId, emoji) {
        closeReactionPicker();
        try {
            await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages/' + messageId + '/react', { method: 'PUT', json: { emoji } });
            const messages = await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages');
            messagesCache[activeConversationId] = messages;
            const convo = conversationsCache.find((c) => c.id === activeConversationId);
            renderMessageBubbles(messages, convo && convo.otherUser);
        } catch (err) {
            showModal('Error', err.message || 'Failed to react to message.', 'error');
        }
    }

    function messageBubbleInner(m) {
        // The reaction badge is an absolutely-positioned child of the bubble
        // itself (never a flex/block sibling) — position:absolute pulls it
        // out of normal flow entirely, so it can't affect the bubble's own
        // width calculation the way a new wrapping element would.
        const badge = reactionsBadgeHtml(m.reactions);

        if (m.deleted_at) {
            return '<div class="msg-bubble ' + (m.sender_user_id === myId() ? 'outgoing' : 'incoming') + ' chat-text-unsent"><i class="fas fa-ban"></i> This message was unsent.' + badge + '</div>';
        }
        const editedTag = m.edited_at ? '<span class="chat-edited-tag">(edited)</span>' : '';
        const bubbleHtml = '<div class="msg-bubble ' + (m.sender_user_id === myId() ? 'outgoing' : 'incoming') + '">' + m.body + editedTag + badge + '</div>';
        if (m.sender_user_id !== myId()) return bubbleHtml;

        return (
            '<div class="chat-own-msg-wrap">' +
            bubbleHtml +
            '<div class="chat-msg-actions">' +
            '<button title="Edit" onclick="PametChat.editMessage(\'' + m.id + '\')"><i class="fas fa-pen"></i></button>' +
            '<button title="Unsend" onclick="PametChat.unsendMessage(\'' + m.id + '\')"><i class="fas fa-trash-alt"></i></button>' +
            '</div>' +
            '</div>'
        );
    }

    function renderMessageBubbles(messages, other) {
        const body = document.getElementById('msgThreadBody');
        if (!body) return;
        const my = myId();

        const lastMsg = messages[messages.length - 1];
        const showSeen = lastMsg && lastMsg.sender_user_id === my && !lastMsg.deleted_at && !!lastMsg.read_at;

        body.innerHTML = messages.length ? messages.map((m, idx) => {
            const isLast = idx === messages.length - 1;
            const seenTag = (isLast && showSeen) ? '<div class="chat-seen-tag">Seen</div>' : '';
            const outgoing = m.sender_user_id === my;
            return (
                '<div class="msg-bubble-wrap ' + (outgoing ? 'outgoing' : 'incoming') + '" data-msg-id="' + m.id + '">' +
                (!outgoing ? '<div class="msg-bubble-avatar chat-avatar-circle" data-other-avatar style="background:#0c4206;">' + initialsOf(other && other.full_name) + '</div>' : '') +
                messageBubbleInner(m) +
                seenTag +
                '</div>'
            );
        }).join('') : '<p style="font-size:12px;color:#6b7280;text-align:center;">No messages yet. Say hello!</p>';

        attachReactionLongPress();

        if (other && other.avatar_path) {
            resolveAvatarUrl(other.avatar_path).then((url) => {
                if (!url) return;
                body.querySelectorAll('[data-other-avatar]').forEach((el) => { el.innerHTML = '<img src="' + url + '" alt="">'; });
            });
        }

        body.scrollTop = body.scrollHeight;
    }

    async function sendMessage() {
        const input = document.getElementById('msgInput');
        if (!input || !input.value.trim() || !activeConversationId) return;
        const text = input.value.trim();
        input.value = '';
        try {
            await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages', { method: 'POST', json: { body: text } });
            const convo = conversationsCache.find((c) => c.id === activeConversationId);
            const messages = await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages');
            messagesCache[activeConversationId] = messages;
            renderMessageBubbles(messages, convo && convo.otherUser);
        } catch (err) {
            showModal('Error', err.message || 'Failed to send message.', 'error');
        }
    }

    async function editMessage(messageId) {
        const msg = (messagesCache[activeConversationId] || []).find((m) => m.id === messageId);
        if (!msg || msg.deleted_at) return;
        const newText = prompt('Edit your message:', msg.body);
        if (newText === null) return;
        if (!newText.trim()) { showModal('Empty Message', 'Message cannot be empty.', 'warning'); return; }

        try {
            await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages/' + messageId, { method: 'PATCH', json: { body: newText.trim() } });
            const convo = conversationsCache.find((c) => c.id === activeConversationId);
            const messages = await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages');
            messagesCache[activeConversationId] = messages;
            renderMessageBubbles(messages, convo && convo.otherUser);
        } catch (err) {
            showModal('Error', err.message || 'Failed to edit message.', 'error');
        }
    }

    async function unsendMessage(messageId) {
        if (!confirm('Unsend this message? This cannot be undone.')) return;
        try {
            await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages/' + messageId, { method: 'DELETE' });
            const convo = conversationsCache.find((c) => c.id === activeConversationId);
            const messages = await apiFetch(routePrefix + '/conversations/' + activeConversationId + '/messages');
            messagesCache[activeConversationId] = messages;
            renderMessageBubbles(messages, convo && convo.otherUser);
        } catch (err) {
            showModal('Error', err.message || 'Failed to unsend message.', 'error');
        }
    }

    return {
        getMessagesHtml,
        init,
        searchUsers,
        startConversation,
        openConversation,
        sendMessage,
        editMessage,
        unsendMessage,
        reactToMessage
    };
})();
