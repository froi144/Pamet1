import { useState } from 'react';

/**
 * SRS 3.0 — Manage System Settings.
 * 3.1 General configuration (system name, maintenance mode toggle, etc.).
 * 3.2 Security & access controls (session timeout, password complexity toggles).
 * Edits stay in a local draft until "Save Changes" commits them to shared state.
 */
export default function SettingsSection({ settings, setSettings, notify }) {
  const [draft, setDraft] = useState(settings);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  function setGeneral(key, value) {
    setDraft((d) => ({ ...d, general: { ...d.general, [key]: value } }));
  }
  function setSecurity(key, value) {
    setDraft((d) => ({ ...d, security: { ...d.security, [key]: value } }));
  }

  function save() {
    setSettings(draft);
    notify('System settings saved.');
  }
  function reset() {
    setDraft(settings);
    notify('Changes discarded.');
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">System Settings</h1>
          <p className="adm-section-subtitle">Configure general options and security policies for the portal.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="adm-btn adm-btn-ghost" onClick={reset} disabled={!dirty}>
            <i className="fas fa-rotate-left"></i> Discard
          </button>
          <button className="adm-btn adm-btn-primary" onClick={save} disabled={!dirty}>
            <i className="fas fa-floppy-disk"></i> Save Changes
          </button>
        </div>
      </div>

      <div className="adm-two-col">
        {/* 3.1 General configuration */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-sliders-h"></i> General Configuration</div>
          </div>

          <div className="adm-field">
            <label htmlFor="s-name">System Name</label>
            <input
              id="s-name"
              type="text"
              value={draft.general.systemName}
              onChange={(e) => setGeneral('systemName', e.target.value)}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="s-support">Support Email</label>
            <input
              id="s-support"
              type="email"
              value={draft.general.supportEmail}
              onChange={(e) => setGeneral('supportEmail', e.target.value)}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="s-tz">Timezone</label>
            <select id="s-tz" value={draft.general.timezone} onChange={(e) => setGeneral('timezone', e.target.value)}>
              <option value="Asia/Manila">Asia/Manila (GMT+8)</option>
              <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
              <option value="UTC">UTC (GMT+0)</option>
            </select>
          </div>

          <ToggleRow
            name="Maintenance Mode"
            desc="Temporarily take the portal offline for members while you make changes."
            checked={draft.general.maintenanceMode}
            onChange={(v) => setGeneral('maintenanceMode', v)}
          />
        </div>

        {/* 3.2 Security & access controls */}
        <div className="adm-panel">
          <div className="adm-panel-head">
            <div className="adm-panel-title"><i className="fas fa-shield-halved"></i> Security &amp; Access Controls</div>
          </div>

          <div className="adm-field">
            <label htmlFor="s-timeout">Session Timeout (minutes)</label>
            <input
              id="s-timeout"
              type="number"
              min={5}
              max={240}
              value={draft.security.sessionTimeout}
              onChange={(e) => setSecurity('sessionTimeout', Number(e.target.value))}
            />
            <span className="adm-field-hint">Users are signed out automatically after this period of inactivity.</span>
          </div>

          <div className="adm-field">
            <label htmlFor="s-minlen">Minimum Password Length</label>
            <input
              id="s-minlen"
              type="number"
              min={6}
              max={32}
              value={draft.security.minPasswordLength}
              onChange={(e) => setSecurity('minPasswordLength', Number(e.target.value))}
            />
          </div>

          <div style={{ marginTop: 6 }}>
            <ToggleRow
              name="Require an uppercase letter"
              desc="Passwords must contain at least one capital letter."
              checked={draft.security.requireUppercase}
              onChange={(v) => setSecurity('requireUppercase', v)}
            />
            <ToggleRow
              name="Require a number"
              desc="Passwords must contain at least one digit."
              checked={draft.security.requireNumber}
              onChange={(v) => setSecurity('requireNumber', v)}
            />
            <ToggleRow
              name="Require a symbol"
              desc="Passwords must contain at least one special character."
              checked={draft.security.requireSymbol}
              onChange={(v) => setSecurity('requireSymbol', v)}
            />
            <ToggleRow
              name="Two-factor authentication"
              desc="Require a one-time code at sign-in for all administrators."
              checked={draft.security.twoFactor}
              onChange={(v) => setSecurity('twoFactor', v)}
            />
            <ToggleRow
              name="Enforce password expiry"
              desc="Prompt users to change their password every 90 days."
              checked={draft.security.enforcePasswordExpiry}
              onChange={(v) => setSecurity('enforcePasswordExpiry', v)}
            />
          </div>
        </div>
      </div>
    </>
  );
}

function ToggleRow({ name, desc, checked, onChange }) {
  return (
    <div className="adm-setting-row">
      <div className="adm-setting-info">
        <div className="adm-setting-name">{name}</div>
        <div className="adm-setting-desc">{desc}</div>
      </div>
      <label className="adm-toggle">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="adm-toggle-slider"></span>
      </label>
    </div>
  );
}
