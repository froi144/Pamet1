// ── PametProfile: shared "My Profile" module for staff dashboards
// (trustee, treasurer, secretary, pro) ──────────────────────────────────
//
// Members have a richer profile (personal/professional info sourced from
// their approved application) handled separately in member.js. Staff
// accounts only have name/email/role in the database, so this shared module
// shows those real fields (locked) plus an editable profile photo — the
// same "only the photo can change" pattern used for members.
//
// A role's getXProfile() should just do:
//
//   function getXProfile() {
//       setTimeout(() => PametProfile.init(xApiFetch, '/x', { icon: 'fa-user-shield', title: 'Board of Trustees' }), 0);
//       return PametProfile.getProfileHtml();
//   }

const PametProfile = (function () {
    let apiFetch = null;
    let routePrefix = '';
    let options = {};

    function getProfileHtml() {
        return `
            <div class="prof-page" id="profilePageRoot">
                <p style="color:#6b7280;">Loading profile…</p>
            </div>
        `;
    }

    function init(apiFetchFn, prefix, opts) {
        apiFetch = apiFetchFn;
        routePrefix = prefix;
        options = opts || {};
        loadProfile();
    }

    function avatarInnerHtml(avatarUrl, fallbackIconClass) {
        return avatarUrl ? '<img src="' + avatarUrl + '" alt="Profile photo">' : '<i class="fas ' + (fallbackIconClass || 'fa-user') + '"></i>';
    }

    async function loadProfile() {
        const root = document.getElementById('profilePageRoot');
        if (!root) return;
        try {
            const profile = await apiFetch(routePrefix + '/profile');

            let avatarUrl = '';
            if (profile.avatar_path) {
                try {
                    const signed = await apiFetch(routePrefix + '/documents/signed-url?path=' + encodeURIComponent(profile.avatar_path));
                    avatarUrl = signed.url;
                } catch (e) { /* fall back to icon */ }
            }

            const icon = options.icon || 'fa-user';
            const roleTitle = options.title || 'Staff';
            const sinceDate = profile.created_at
                ? new Date(profile.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                : '—';

            root.innerHTML = `
                <div class="prof-hero-card">
                    <div class="prof-hero-bg"></div>
                    <div class="prof-hero-content">
                        <div class="prof-avatar-wrap">
                            <div class="prof-avatar-circle" id="profAvatarCircle">
                                ${avatarInnerHtml(avatarUrl, icon)}
                            </div>
                            <button class="prof-avatar-edit-btn" onclick="document.getElementById('profAvatarInput').click()" title="Change profile photo">
                                <i class="fas fa-camera"></i>
                            </button>
                            <input type="file" id="profAvatarInput" accept="image/jpeg,image/png" style="display:none;" onchange="PametProfile.uploadAvatar(event)">
                        </div>
                        <div class="prof-hero-info">
                            <h2 class="prof-greeting">Good Day, ${profile.fullName || 'User'}!</h2>
                            <p class="prof-title-text">${roleTitle}</p>
                            <p class="prof-since">On staff since ${sinceDate}</p>
                        </div>
                        <button class="prof-collapse-btn" onclick="PametProfile.toggleDetails(this)">
                            <i class="fas fa-chevron-down"></i>
                        </button>
                    </div>
                </div>

                <div class="prof-details" id="profileDetails">
                    <div class="prof-badges-row">
                        <span class="prof-badge" style="background:#ecfdf5;color:#0c4206;border:1px solid #bbf7d0;">
                            <i class="fas fa-check-circle"></i> Active Account
                        </span>
                        <span class="prof-badge" style="background:#dbeafe;color:#1d4ed8;border:1px solid #bfdbfe;">
                            <i class="fas ${icon}"></i> ${roleTitle}
                        </span>
                    </div>

                    <div class="prof-grid">
                        <div class="prof-section-card">
                            <div class="prof-section-header">
                                <i class="fas fa-user"></i>
                                <h3>Account Information</h3>
                            </div>
                            <div class="prof-info-list">
                                <div class="prof-info-row">
                                    <span class="prof-info-label">Full Name</span>
                                    <span class="prof-info-val">${profile.fullName || '—'}</span>
                                </div>
                                <div class="prof-info-row">
                                    <span class="prof-info-label">Email</span>
                                    <span class="prof-info-val">${profile.email || '—'}</span>
                                </div>
                                <div class="prof-info-row">
                                    <span class="prof-info-label">Role</span>
                                    <span class="prof-info-val">${roleTitle}</span>
                                </div>
                                <div class="prof-info-row">
                                    <span class="prof-info-label">Chapter</span>
                                    <span class="prof-info-val">Cavite Chapter</span>
                                </div>
                                <div class="prof-info-row">
                                    <span class="prof-info-label">On Staff Since</span>
                                    <span class="prof-info-val">${sinceDate}</span>
                                </div>
                                <div class="prof-info-row">
                                    <span class="prof-info-label">Status</span>
                                    <span class="trustee-badge badge-approved" style="font-size:11px;">Active</span>
                                </div>
                            </div>
                            <p class="prof-locked-note"><i class="fas fa-lock"></i> Your name, email, and role are managed by the chapter administrator and cannot be edited here. Only your profile photo can be changed.</p>
                        </div>
                    </div>

                    <div style="margin-top:20px;">
                        <button class="action-button secondary-action" onclick="document.getElementById('profAvatarInput').click()">
                            <i class="fas fa-camera"></i> Change Profile Photo
                        </button>
                    </div>
                </div>
            `;
        } catch (err) {
            root.innerHTML = '<p style="color:#dc2626;">Failed to load profile: ' + err.message + '</p>';
        }
    }

    async function uploadAvatar(event) {
        const file = event.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('avatar', file);

        try {
            await apiFetch(routePrefix + '/profile/avatar', { method: 'POST', body: formData });
            showModal('Profile Photo Updated', 'Your profile photo has been updated.', 'success');
            loadProfile();
            window.dispatchEvent(new Event('pamet:avatar-updated'));
        } catch (err) {
            showModal('Upload Failed', err.message || 'Failed to update profile photo.', 'error');
        } finally {
            event.target.value = '';
        }
    }

    function toggleDetails(btn) {
        const details = document.getElementById('profileDetails');
        const icon = btn.querySelector('i');
        const isOpen = details.style.display !== 'none';
        details.style.display = isOpen ? 'none' : 'block';
        icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
    }

    return { getProfileHtml, init, uploadAvatar, toggleDetails };
})();

// ── Image lightbox: click any uploaded ID picture / proof-of-payment thumbnail
// to view it full-size. Shared by every role script (trustee, treasurer, ...)
// since document review modals all follow the same "click to expand" need.
function openImageLightbox(url) {
    if (!url) return;
    let overlay = document.getElementById('pametImageLightbox');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'pametImageLightbox';
        overlay.style.cssText = 'display:none;position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,0.85);align-items:center;justify-content:center;cursor:zoom-out;';
        overlay.innerHTML = '<img id="pametImageLightboxImg" style="max-width:92vw;max-height:92vh;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,0.5);">' +
            '<button onclick="closeImageLightbox()" style="position:absolute;top:20px;right:28px;background:none;border:none;color:#fff;font-size:32px;cursor:pointer;line-height:1;">&times;</button>';
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeImageLightbox(); });
        document.body.appendChild(overlay);
    }
    document.getElementById('pametImageLightboxImg').src = url;
    overlay.style.display = 'flex';
}

function closeImageLightbox() {
    const overlay = document.getElementById('pametImageLightbox');
    if (overlay) overlay.style.display = 'none';
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeImageLightbox();
});
