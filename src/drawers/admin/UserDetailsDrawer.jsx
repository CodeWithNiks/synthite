import React from 'react';
import { BaseDrawer } from '../common/BaseDrawer';
import { formatDateTime } from '../../utils/dateFormat';

export function UserDetailsDrawer({
  user,
  onClose,
  weighbridgeOptions,
  bayOptions,
  allMicroWeighbridges,
  plantConfig,
}) {
  const isOpen = Boolean(user);

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="person"
      title={user?.operatorId || 'User Details'}
      subtitle={user?.role}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
        >
          Close
        </button>
      }
    >
      {user && (
        <div className="space-y-4 text-body-sm">
          <div className="uws-card rounded-none p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">
                Operator ID
              </span>
              <span className="font-mono font-bold text-primary dark:text-primary-tint">
                {user.operatorId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">
                Operator Name
              </span>
              <span className="font-semibold text-ink-primary">{user.name}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">Role</span>
              <span className="font-medium text-ink-primary">{user.role}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">
                Status
              </span>
              <span
                className={`font-mono text-[11px] font-bold uppercase ${
                  user.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                }`}
              >
                {user.active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">
                Account Lock
              </span>
              <span
                className={`font-mono text-[11px] font-bold uppercase ${
                  user.locked ? 'text-[#DC2626]' : 'text-[#16A34A]'
                }`}
              >
                {user.locked ? 'LOCKED' : 'UNLOCKED'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-sm uppercase font-bold text-ink-secondary">
                Last Login
              </span>
              <span className="font-mono text-[12px] font-semibold text-ink-primary">
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never'}
              </span>
            </div>
          </div>

          {/* Specific Unit Name & Value */}
          <div className="uws-card rounded-none p-4 space-y-3">
            {user.assignedWeighbridgeId && (
              <div className="space-y-1">
                <div className="text-label-sm uppercase font-bold text-ink-secondary">
                  Weighbridge
                </div>
                <div className="font-mono font-semibold text-ink-primary">
                  {weighbridgeOptions.find((wb) => wb.value === user.assignedWeighbridgeId)
                    ?.label || user.assignedWeighbridgeId}
                </div>
              </div>
            )}

            {user.assignedBayId && (
              <div className="space-y-1">
                <div className="text-label-sm uppercase font-bold text-ink-secondary">Bay</div>
                <div className="font-mono font-semibold text-ink-primary">
                  {bayOptions.find((b) => b.value === user.assignedBayId)?.label ||
                    user.assignedBayId}
                </div>
              </div>
            )}

            {user.assignedMicroWeighbridgeId && (
              <div className="space-y-1 pt-2 border-t border-border-subtle">
                <div className="text-label-sm uppercase font-bold text-ink-secondary">
                  Special Micro-Weighbridge
                </div>
                <div className="font-mono font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
                  {(() => {
                    const found = allMicroWeighbridges.find(
                      (m) => m.code === user.assignedMicroWeighbridgeId
                    );
                    return found
                      ? `${found.code} — ${found.name}`
                      : user.assignedMicroWeighbridgeId;
                  })()}
                </div>
              </div>
            )}

            {!user.assignedWeighbridgeId && !user.assignedBayId && (
              <div className="space-y-1">
                <div className="text-label-sm uppercase font-bold text-ink-secondary">
                  Plant
                </div>
                <div className="font-medium text-ink-primary">
                  {plantConfig.plantName || 'TastePark Plant'} (
                  {plantConfig.plantCode || 'KAD-01'})
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </BaseDrawer>
  );
}
