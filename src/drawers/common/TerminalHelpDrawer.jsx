import React from 'react';
import { BaseDrawer } from './BaseDrawer';
import { Icon } from '../../components/common/Icon';
import { StatusBadge } from '../../components/common/StatusBadge';
import { authService } from '../../services/authService';

export function TerminalHelpDrawer({ isOpen, onClose, onApplyDemoCredentials }) {
  const diag = authService.getTerminalDiagnostics();

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="settings_ethernet"
      title="Terminal Diagnostics & Access"
      subtitle="OFFLINE-FIRST NODE · RS-232 BRIDGE"
      footer={
        <>
          <span className="mr-auto font-mono text-mono-sm text-ink-secondary">
            BUILD {diag.buildVersion}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Close
          </button>
        </>
      }
    >
      <section className="uws-card rounded-none p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-label-lg text-ink-primary">Local Node Status</span>
          <StatusBadge variant="teal" mono>
            <span className="w-1.5 h-1.5 rounded-pill bg-tertiary" />
            READY
          </StatusBadge>
        </div>
        <dl className="divide-y divide-border-subtle text-body-sm">
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-ink-secondary">Operation Mode</dt>
            <dd className="font-mono text-mono-sm text-ink-primary">{diag.mode}</dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-ink-secondary">Weighbridge Serial</dt>
            <dd className="font-mono text-mono-sm text-ink-primary">{diag.scaleBridgeStatus}</dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <dt className="text-ink-secondary">Queued Offline Tickets</dt>
            <dd className="font-mono text-mono-sm text-ink-primary">{diag.localQueueCount}</dd>
          </div>
        </dl>
      </section>

      <section className="uws-card rounded-none p-4 space-y-3">
        <div className="flex items-center gap-2 text-ink-primary">
          <Icon name="badge" size={18} className="text-primary" />
          <h3 className="text-title-md">Demo Operator Credentials</h3>
        </div>
        <p className="text-body-sm text-ink-secondary">
          Use these local test accounts when working offline without a central directory server:
        </p>

        <div className="space-y-2">
          <div className="p-3 rounded bg-surface-low border border-border-subtle flex items-center justify-between gap-3">
            <div>
              <div className="text-label-lg text-ink-primary">Weighment Terminal</div>
              <div className="font-mono text-mono-sm text-ink-secondary">
                ID: UWS-1042 · Pass: uws2026
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onApplyDemoCredentials('UWS-1042', 'uws2026');
                onClose();
              }}
              className="uws-btn-secondary rounded-none px-3 text-body-sm"
            >
              Use
            </button>
          </div>

          <div className="p-3 rounded bg-surface-low border border-border-subtle flex items-center justify-between gap-3">
            <div>
              <div className="text-label-lg text-ink-primary">Plant Quality Supervisor</div>
              <div className="font-mono text-mono-sm text-ink-secondary">
                ID: ADMIN-01 · Pass: admin123
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onApplyDemoCredentials('ADMIN-01', 'admin123');
                onClose();
              }}
              className="uws-btn-secondary rounded-none px-3 text-body-sm"
            >
              Use
            </button>
          </div>
        </div>
      </section>
    </BaseDrawer>
  );
}
