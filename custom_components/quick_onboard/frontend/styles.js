/**
 * Quick Onboard — Refined Card-Grid UI Styles (HA theme variable native, light/dark adaptive).
 */

export const STYLES = `
:host {
  display: block;
  min-height: 100vh;
  background: var(--primary-background-color, #f4f6f9);
  color: var(--primary-text-color, #111827);
  font-family: var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", Roboto, sans-serif);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;

  --qo-bg: var(--primary-background-color, #f4f6f9);
  --qo-surface: var(--card-background-color, #ffffff);
  --qo-surface-subtle: rgba(127, 137, 154, 0.08);
  --qo-surface-hover: rgba(127, 137, 154, 0.14);
  --qo-border: var(--divider-color, rgba(15, 23, 42, 0.09));
  --qo-primary: var(--primary-color, #0284c7);
  --qo-primary-soft: rgba(2, 132, 199, 0.12);
  --qo-ai: #7c3aed;
  --qo-ai-soft: rgba(124, 58, 237, 0.12);
  --qo-text: var(--primary-text-color, #111827);
  --qo-muted: var(--secondary-text-color, #64748b);
  --qo-success: var(--success-color, #16a34a);
  --qo-success-soft: rgba(22, 163, 74, 0.12);
  --qo-warning: var(--warning-color, #d97706);
  --qo-warning-soft: rgba(217, 119, 6, 0.13);
  --qo-error: var(--error-color, #dc2626);
  --qo-error-soft: rgba(220, 38, 38, 0.12);
  --qo-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03);
  --qo-shadow-lg: 0 20px 50px rgba(0, 0, 0, 0.24);
  --qo-radius: 14px;
}

*, *::before, *::after { box-sizing: border-box; }

.qo-ic {
  width: 15px;
  height: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.qo-ic svg { width: 100%; height: 100%; }
.qo-ic-sm {
  width: 13px;
  height: 13px;
}

.qo-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* ---- Top App Bar ---- */
.qo-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--app-header-background-color, var(--qo-surface));
  color: var(--app-header-text-color, var(--qo-text));
  border-bottom: 1px solid var(--qo-border);
  backdrop-filter: blur(12px);
}

.qo-header-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 10px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.qo-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.qo-brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.qo-brand-icon .qo-ic { width: 17px; height: 17px; }

.qo-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.qo-header-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

/* ---- Buttons ---- */
.qo-btn {
  min-height: 35px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: background 0.14s ease, color 0.14s ease, transform 0.08s ease, border-color 0.14s ease;
  white-space: nowrap;
  position: relative;
}

.qo-btn:hover:not(:disabled) { background: var(--qo-surface-hover); }
.qo-btn:active:not(:disabled) { transform: scale(0.98); }
.qo-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.qo-btn-ghost {
  background: transparent;
  color: var(--qo-muted);
}
.qo-btn-ghost:hover:not(:disabled) {
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
}

.qo-btn-icon { width: 35px; padding: 0; }

.qo-btn-primary {
  background: var(--qo-primary);
  color: #ffffff;
}
.qo-btn-primary:hover:not(:disabled) { filter: brightness(1.06); background: var(--qo-primary); }

.qo-btn-tonal {
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
}
.qo-btn-tonal:hover:not(:disabled) { filter: brightness(0.95); background: var(--qo-primary-soft); }

.qo-btn-ai {
  background: var(--qo-ai-soft);
  color: var(--qo-ai);
}
.qo-btn-ai:hover:not(:disabled) { background: rgba(124, 58, 237, 0.2); }

.qo-btn-success {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}
.qo-btn-success:hover:not(:disabled) { background: rgba(22, 163, 74, 0.2); }

.qo-btn-warn {
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
}
.qo-btn-warn:hover:not(:disabled) { background: rgba(217, 119, 6, 0.2); }

.qo-btn-danger {
  background: var(--qo-error);
  color: #ffffff;
}
.qo-btn-danger:hover:not(:disabled) { filter: brightness(1.06); background: var(--qo-error); }

.qo-btn-danger-soft {
  background: var(--qo-error-soft);
  color: var(--qo-error);
}
.qo-btn-danger-soft:hover:not(:disabled) { background: rgba(220, 38, 38, 0.2); }

.qo-btn-live-on {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}

.qo-btn-sm {
  min-height: 31px;
  padding: 0 9px;
  font-size: 12.5px;
  border-radius: 8px;
}

.qo-badge-num {
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--qo-warning);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.qo-badge-num.danger { background: var(--qo-error); }

.qo-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--qo-success);
  animation: qoPulse 1.5s infinite;
}
@keyframes qoPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(1.4); }
}

/* ---- Main Workspace ---- */
.qo-main {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  padding: 16px 18px 104px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* ---- Banners (Active Flash / Live Catch / Room Walk) ---- */
.qo-banner {
  border-radius: var(--qo-radius);
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.qo-banner-warn {
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
}

.qo-banner-walk {
  background: linear-gradient(135deg, rgba(2, 132, 199, 0.13), rgba(124, 58, 237, 0.09));
  border: 1px solid rgba(2, 132, 199, 0.22);
  color: var(--qo-text);
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.qo-walk-left {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  font-weight: 600;
  min-width: 0;
  flex: 1 1 260px;
}

.qo-walk-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.qo-banner-live {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}

.qo-live-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  font-weight: 600;
}

.qo-live-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.qo-live-item {
  background: var(--qo-surface);
  color: var(--qo-text);
  border-radius: 10px;
  padding: 9px 13px;
  box-shadow: var(--qo-shadow);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.qo-live-name { font-size: 14px; font-weight: 600; }
.qo-live-sub { font-size: 12px; color: var(--qo-muted); margin-top: 2px; }

/* ---- Overview & Controls ---- */
.qo-controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qo-overview-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.qo-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 12px;
  background: var(--qo-surface-subtle);
  gap: 2px;
}

.qo-tab {
  min-height: 33px;
  padding: 0 13px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--qo-muted);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.qo-tab.active {
  background: var(--qo-surface);
  color: var(--qo-text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.qo-tab-num { font-size: 11.5px; font-weight: 600; opacity: 0.7; }

.qo-progress-inline {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 220px;
  flex: 0 1 320px;
}

.qo-progress-text {
  font-size: 12.5px;
  color: var(--qo-muted);
  white-space: nowrap;
}

.qo-progress-track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: var(--qo-surface-subtle);
  overflow: hidden;
  min-width: 80px;
}

.qo-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--qo-primary), #38bdf8);
  transition: width 0.3s ease;
}

.qo-toolbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-search-wrap {
  position: relative;
  flex: 1 1 220px;
  min-width: 170px;
}

.qo-search-wrap .qo-ic {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--qo-muted);
  pointer-events: none;
}

.qo-input, .qo-select, .qo-textarea {
  min-height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-text);
  font-size: 13.5px;
  font-family: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.qo-textarea {
  width: 100%;
  min-height: 190px;
  padding: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}

.qo-search-input { width: 100%; padding-left: 35px; }

.qo-input:focus, .qo-select:focus, .qo-textarea:focus {
  outline: none;
  border-color: var(--qo-primary);
  box-shadow: 0 0 0 3px var(--qo-primary-soft);
}

.qo-input:disabled {
  opacity: 0.6;
  background: var(--qo-surface-subtle);
  cursor: not-allowed;
}

.qo-select { max-width: 210px; cursor: pointer; }
.qo-select-sm { min-height: 32px; font-size: 12.5px; padding: 0 10px; }

.qo-filter-extras {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ---- Toggle Switch ---- */
.qo-switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--qo-text);
  cursor: pointer;
  user-select: none;
  min-height: 32px;
}
.qo-switch-label.muted { color: var(--qo-muted); font-size: 12.5px; }
.qo-switch-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.qo-switch-text .qo-ic {
  color: var(--qo-muted);
  transition: color 0.16s ease;
}
.qo-switch-label.is-on .qo-switch-text .qo-ic {
  color: var(--qo-primary);
}
.qo-switch-badge {
  font-size: 11px;
  font-weight: 650;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
}
.qo-switch-label.is-on .qo-switch-badge {
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
}

.qo-switch {
  position: relative;
  width: 36px;
  height: 20px;
  flex-shrink: 0;
}
.qo-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
.qo-switch-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(127, 137, 154, 0.34);
  transition: background 0.18s ease;
}
.qo-switch-track::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 0.18s ease;
}
.qo-switch input:checked + .qo-switch-track { background: var(--qo-primary); }
.qo-switch input:checked + .qo-switch-track::after { transform: translateX(16px); }
.qo-switch input:disabled + .qo-switch-track { opacity: 0.45; cursor: not-allowed; }

/* ---- Floor / Group Headings & Card Grid ---- */
.qo-floor-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 700;
  color: var(--qo-primary);
  margin: 14px 0 4px;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--qo-border);
}

.qo-group-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--qo-muted);
  letter-spacing: 0.015em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 2px 6px;
  margin-top: 4px;
}

.qo-group-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.qo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(316px, 1fr));
  gap: 12px;
}

/* ---- Refined Device Card ---- */
.qo-card {
  background: var(--qo-surface);
  border: 1px solid var(--qo-border);
  border-radius: var(--qo-radius);
  padding: 14px 15px;
  box-shadow: var(--qo-shadow);
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.12s ease, box-shadow 0.15s ease, border-color 0.15s ease, background 0.15s ease;
  position: relative;
}

.qo-card:hover {
  border-color: rgba(2, 132, 199, 0.35);
  box-shadow: 0 5px 18px rgba(15, 23, 42, 0.07);
}

.qo-card.selected {
  border-color: var(--qo-primary);
  box-shadow: 0 0 0 2px var(--qo-primary-soft), var(--qo-shadow);
  background: linear-gradient(180deg, var(--qo-primary-soft), var(--qo-surface) 38%);
}

.qo-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}

.qo-card-lead {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.qo-check-btn {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  border: 1.5px solid var(--qo-border);
  background: var(--qo-surface);
  color: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  margin-top: 2px;
  transition: all 0.14s ease;
}
.qo-check-btn:hover { border-color: var(--qo-primary); }
.qo-check-btn.checked {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}
.qo-check-btn .qo-ic { width: 13px; height: 13px; }

.qo-cat-badge {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
}
.qo-cat-badge .qo-ic { width: 17px; height: 17px; }
.qo-cat-badge.cat-light { background: rgba(245, 158, 11, 0.14); color: #d97706; }
.qo-cat-badge.cat-cover { background: rgba(6, 182, 212, 0.14); color: #0891b2; }
.qo-cat-badge.cat-switch { background: rgba(59, 130, 246, 0.13); color: #2563eb; }
.qo-cat-badge.cat-climate { background: rgba(239, 68, 68, 0.13); color: #dc2626; }
.qo-cat-badge.cat-sensor { background: rgba(16, 185, 129, 0.14); color: #059669; }
.qo-cat-badge.cat-remote { background: rgba(139, 92, 246, 0.14); color: #7c3aed; }
.qo-cat-badge.cat-lock { background: rgba(236, 72, 153, 0.14); color: #db2777; }
.qo-cat-badge.cat-fan { background: rgba(20, 184, 166, 0.14); color: #0d9488; }

.qo-card-title-group { min-width: 0; flex: 1; }

.qo-card-name {
  font-size: 15px;
  font-weight: 650;
  line-height: 1.32;
  color: var(--qo-text);
  display: flex;
  align-items: center;
  gap: 7px;
  word-break: break-word;
}

.qo-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.qo-status-dot.todo { background: var(--qo-warning); }
.qo-status-dot.done { background: var(--qo-success); }

.qo-card-meta {
  margin-top: 3px;
  font-size: 12px;
  color: var(--qo-muted);
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.qo-card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.qo-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 8px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 600;
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
}
.qo-live-pill.light-on { background: rgba(245, 158, 11, 0.16); color: #d97706; }
.qo-live-pill.on { background: var(--qo-success-soft); color: var(--qo-success); }
.qo-live-pill.off { background: var(--qo-surface-subtle); color: var(--qo-muted); }
.qo-live-pill.info { background: var(--qo-primary-soft); color: var(--qo-primary); }
.qo-live-pill.heat { background: rgba(239, 68, 68, 0.14); color: #dc2626; }
.qo-live-pill.cool { background: rgba(2, 132, 199, 0.14); color: #0284c7; }
.qo-live-pill.offline { background: var(--qo-error-soft); color: var(--qo-error); }
.qo-live-pill.lowbat, .qo-live-pill.warn { background: var(--qo-warning-soft); color: var(--qo-warning); }

.qo-area-tag {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
  max-width: 124px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qo-area-tag span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
}
.qo-area-tag.empty {
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
  font-weight: 500;
}

.qo-tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.qo-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2.5px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 550;
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
  border: 1px solid transparent;
}

.qo-tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.qo-tag-btn {
  min-height: 31px;
  padding: 0 10px;
  font-size: 12.5px;
  cursor: pointer;
  background: var(--qo-surface);
  border: 1px solid var(--qo-border);
  color: var(--qo-text);
  font-family: inherit;
  transition: all 0.14s ease;
}
.qo-tag-btn:hover { border-color: var(--qo-primary); }
.qo-tag-btn.selected { color: #ffffff; border-color: transparent; }
.qo-tag-btn.selected .qo-tag-dot { background: #ffffff !important; }

.qo-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--qo-border);
}

.qo-card-quick {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

/* ---- Floating Bottom Batch Action Bar ---- */
.qo-batch-dock {
  position: fixed;
  left: 50%;
  bottom: max(14px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 60;
  width: min(880px, calc(100vw - 24px));
  background: var(--qo-surface);
  border: 1px solid var(--qo-border);
  border-radius: 16px;
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.2);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  backdrop-filter: blur(14px);
}

.qo-batch-count {
  font-size: 13px;
  font-weight: 700;
  color: var(--qo-primary);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.qo-batch-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* ---- Modal & Focused Editor Sheet ---- */
.qo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.qo-sheet {
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  background: var(--qo-surface);
  border-radius: 18px;
  box-shadow: var(--qo-shadow-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.qo-sheet-sm { max-width: 460px; }
.qo-sheet-md { max-width: 640px; }

.qo-sheet-header {
  padding: 15px 20px;
  border-bottom: 1px solid var(--qo-border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.qo-sheet-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
  line-height: 1.3;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.qo-sheet-sub {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--qo-muted);
}

.qo-sheet-body {
  padding: 16px 20px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.qo-sheet-footer {
  padding: 13px 20px;
  border-top: 1px solid var(--qo-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-footer-right {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  margin-left: auto;
}

.qo-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qo-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-section-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--qo-muted);
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* ---- Smart Pre-fill Banner & Accordion ---- */
.qo-smart-bar {
  border-radius: 12px;
  padding: 10px 13px;
  background: linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(2, 132, 199, 0.1));
  border: 1px solid rgba(124, 58, 237, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.qo-smart-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 200px;
}

.qo-smart-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--qo-ai);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.qo-smart-reasons {
  font-size: 12px;
  color: var(--qo-muted);
}

.qo-accordion-btn {
  width: 100%;
  justify-content: space-between;
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
  border-radius: 11px;
  padding: 9px 13px;
  font-size: 12.5px;
}

.qo-area-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qo-area-pill {
  min-height: 34px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-text);
  font-size: 13px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s ease;
}
.qo-area-pill:hover { border-color: var(--qo-primary); }
.qo-area-pill.selected {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}

.qo-field { display: flex; flex-direction: column; gap: 5px; }
.qo-field-row { display: flex; gap: 8px; align-items: center; }
.qo-field-row .qo-input { flex: 1; min-width: 0; }

.qo-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--qo-muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.qo-segmented {
  display: inline-flex;
  padding: 2px;
  border-radius: 9px;
  background: var(--qo-surface-subtle);
}

.qo-seg-btn {
  min-height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--qo-muted);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.qo-seg-btn.active {
  background: var(--qo-surface);
  color: var(--qo-text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.qo-callout {
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 12.5px;
  line-height: 1.45;
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
  font-weight: 550;
}

.qo-hint { font-size: 12.5px; color: var(--qo-muted); line-height: 1.45; }

/* ---- Entity Cards Inside Editor ---- */
.qo-entity-card {
  border-radius: 12px;
  padding: 13px;
  background: var(--qo-surface-subtle);
  border: 1.5px solid transparent;
  display: flex;
  flex-direction: column;
  gap: 11px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}
.qo-entity-card.is-hidden { opacity: 0.65; }
.qo-entity-card.is-triggered {
  border-color: var(--qo-success);
  background: linear-gradient(135deg, var(--qo-success-soft), var(--qo-surface-subtle));
  box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.14);
}
.qo-trigger-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  background: var(--qo-success);
  color: #ffffff;
  animation: qoTriggerPop 0.35s ease;
}
@keyframes qoTriggerPop {
  0% { transform: scale(0.86); opacity: 0.4; }
  65% { transform: scale(1.04); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
.qo-listen-tip {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--qo-success-soft);
  color: var(--qo-success);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.qo-confirm-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 13px;
  color: var(--qo-muted);
  cursor: pointer;
  user-select: none;
}
.qo-confirm-check input {
  width: 16px;
  height: 16px;
  accent-color: var(--qo-primary);
  cursor: pointer;
}

.qo-entity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.qo-entity-title { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

.qo-domain-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  background: var(--qo-surface);
  color: var(--qo-text);
  border: 1px solid var(--qo-border);
}
.qo-domain-pill.dom-light { background: rgba(245, 158, 11, 0.14); color: #d97706; border-color: transparent; }
.qo-domain-pill.dom-switch { background: rgba(59, 130, 246, 0.13); color: #2563eb; border-color: transparent; }
.qo-domain-pill.dom-button { background: rgba(139, 92, 246, 0.14); color: #7c3aed; border-color: transparent; }
.qo-domain-pill.dom-cover { background: rgba(6, 182, 212, 0.14); color: #0891b2; border-color: transparent; }
.qo-domain-pill.dom-climate { background: rgba(239, 68, 68, 0.13); color: #dc2626; border-color: transparent; }
.qo-domain-pill.dom-sensor { background: rgba(16, 185, 129, 0.14); color: #059669; border-color: transparent; }
.qo-domain-pill.dom-fan { background: rgba(20, 184, 166, 0.14); color: #0d9488; border-color: transparent; }
.qo-domain-pill.dom-lock { background: rgba(236, 72, 153, 0.14); color: #db2777; border-color: transparent; }

.qo-state-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  background: var(--qo-surface);
  color: var(--qo-muted);
}
.qo-state-pill.light-on { background: rgba(245, 158, 11, 0.16); color: #d97706; }
.qo-state-pill.on { background: var(--qo-success-soft); color: var(--qo-success); }
.qo-state-pill.off { background: var(--qo-surface); color: var(--qo-muted); }
.qo-state-pill.info { background: var(--qo-primary-soft); color: var(--qo-primary); }
.qo-state-pill.heat { background: rgba(239, 68, 68, 0.14); color: #dc2626; }
.qo-state-pill.cool { background: rgba(2, 132, 199, 0.14); color: #0284c7; }
.qo-state-pill.offline { background: var(--qo-error-soft); color: var(--qo-error); }
.qo-state-pill.warn { background: var(--qo-warning-soft); color: var(--qo-warning); }

.qo-entity-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px;
}

.qo-entity-toggles {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

/* ---- v0.3.0 Entity Filter Bar, Quick Key Presets & Prefix Fix ---- */
.qo-ent-toolbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 11px;
  border-radius: 11px;
  background: var(--qo-surface-subtle);
}
.qo-ent-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.qo-pill-bar {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 5px;
}
.qo-filter-pill {
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-muted);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s ease;
}
.qo-filter-pill:hover { border-color: var(--qo-primary); color: var(--qo-text); }
.qo-filter-pill.active {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}
.qo-quick-keys {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.qo-key-chip {
  min-height: 25px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-text);
  font-size: 11.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.12s ease;
}
.qo-key-chip:hover {
  border-color: var(--qo-primary);
  color: var(--qo-primary);
  background: var(--qo-primary-soft);
}
.qo-prefix-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
  font-size: 12px;
  font-weight: 600;
}
.qo-rename-preview {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 240px;
  overflow-y: auto;
}
.qo-rename-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--qo-surface-subtle);
  font-size: 12.5px;
}
.qo-rename-sub {
  font-size: 11.5px;
  color: var(--qo-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

/* ---- Audit & Diff & Manage Cards ---- */
.qo-audit-card, .qo-diff-card, .qo-manage-row {
  border: 1px solid var(--qo-border);
  border-radius: 12px;
  padding: 13px 14px;
  background: var(--qo-surface);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.qo-audit-head, .qo-diff-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.qo-sev-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
}
.qo-sev-pill.high { background: var(--qo-error-soft); color: var(--qo-error); }
.qo-sev-pill.medium { background: var(--qo-warning-soft); color: var(--qo-warning); }
.qo-sev-pill.info { background: var(--qo-primary-soft); color: var(--qo-primary); }

.qo-audit-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qo-audit-chip {
  font-size: 12px;
  padding: 4px 9px;
  border-radius: 8px;
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
  border: none;
  cursor: pointer;
  font-family: inherit;
}
.qo-audit-chip:hover { background: var(--qo-surface-hover); color: var(--qo-primary); }

.qo-diff-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12.5px;
  padding: 5px 8px;
  border-radius: 8px;
  background: var(--qo-surface-subtle);
}
.qo-diff-key {
  font-weight: 650;
  color: var(--qo-muted);
  min-width: 72px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.qo-diff-old {
  color: var(--qo-muted);
  text-decoration: line-through;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.qo-diff-arrow { color: var(--qo-muted); }
.qo-diff-new {
  color: var(--qo-success);
  font-weight: 650;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.qo-diff-warn {
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.qo-manage-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 13px;
}
.qo-manage-meta { font-size: 12px; color: var(--qo-muted); margin-top: 2px; }

.qo-color-swatches { display: flex; flex-wrap: wrap; gap: 8px; }
.qo-swatch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.12s ease;
}
.qo-swatch.selected {
  box-shadow: 0 0 0 2px var(--qo-surface), 0 0 0 4px var(--qo-text);
  transform: scale(1.06);
}

.qo-pre {
  background: var(--qo-surface-subtle);
  border-radius: 12px;
  padding: 13px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  overflow: auto;
  max-height: 48vh;
  margin: 0;
  white-space: pre;
}

.qo-empty {
  text-align: center;
  padding: 52px 20px;
  color: var(--qo-muted);
  font-size: 14px;
  background: var(--qo-surface);
  border-radius: var(--qo-radius);
  border: 1px dashed var(--qo-border);
}

/* ---- Toasts (with clickable Undo action) ---- */
.qo-toast-wrap {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 200;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
  max-width: calc(100vw - 28px);
}

.qo-toast {
  pointer-events: auto;
  background: #111827;
  color: #f9fafb;
  padding: 10px 15px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 550;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.qo-toast.error { background: var(--qo-error); }
.qo-toast.success { background: #15803d; }
.qo-toast.warn { background: #b45309; }

.qo-toast-action {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  border: none;
  border-radius: 7px;
  padding: 4px 9px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}
.qo-toast-action:hover { background: rgba(255, 255, 255, 0.32); }

@media (max-width: 640px) {
  .qo-header-inner { padding: 8px 12px; }
  .qo-main { padding: 12px 12px 110px; gap: 11px; }
  .qo-grid { grid-template-columns: 1fr; }
  .qo-select { max-width: 100%; flex: 1 1 135px; }
  .qo-progress-inline { width: 100%; flex: 1 1 100%; }
  .qo-backdrop { padding: 0; align-items: flex-end; }
  .qo-sheet { max-width: 100%; max-height: 94vh; border-radius: 18px 18px 0 0; }
  .qo-sheet-header, .qo-sheet-body, .qo-sheet-footer { padding-left: 14px; padding-right: 14px; }
  .qo-footer-right { width: 100%; }
  .qo-footer-right .qo-btn { flex: 1 1 auto; }
  .qo-batch-dock { width: calc(100vw - 16px); padding: 10px; }
}
`;
