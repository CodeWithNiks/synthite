import React, { useEffect, useMemo, useState } from 'react';
import { BaseDrawer } from '../common/BaseDrawer';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { getRoleAssignmentType } from '../../services/adminUsersService';

export function CreateUserDrawer({
  isOpen,
  onClose,
  roleOptions,
  weighbridgeOptions,
  bayOptions,
  allMicroWeighbridges,
  onCreate,
}) {
  const [formRole, setFormRole] = useState('Weighment Terminal');
  const [formOperatorId, setFormOperatorId] = useState('');
  const [formName, setFormName] = useState('');
  const [formWeighbridgeId, setFormWeighbridgeId] = useState('');
  const [formBayId, setFormBayId] = useState('');
  const [formMicroWeighbridgeId, setFormMicroWeighbridgeId] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormRole('Weighment Terminal');
      setFormOperatorId('');
      setFormName('');
      setFormWeighbridgeId('');
      setFormBayId('');
      setFormMicroWeighbridgeId('');
    }
  }, [isOpen]);

  const assignmentType = getRoleAssignmentType(formRole);

  const microWeighbridgeOptions = useMemo(() => {
    if (!formBayId) return [];
    return allMicroWeighbridges
      .filter((m) => m.bayId === formBayId && m.active)
      .map((m) => ({
        value: m.code,
        label: `${m.code} — ${m.name}`,
      }));
  }, [formBayId, allMicroWeighbridges]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate({
      role: formRole,
      operatorId: formOperatorId,
      name: formName,
      assignedWeighbridgeId: formWeighbridgeId,
      assignedBayId: formBayId,
      assignedMicroWeighbridgeId: formMicroWeighbridgeId,
      assignmentType,
    });
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="person_add"
      title="Create User"
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 px-4 rounded-none bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
          >
            Create User
          </button>
        </>
      }
    >
      <div>
        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
          Role
        </label>
        <SearchableSelect
          value={formRole}
          onChange={(val) => {
            setFormRole(val);
            setFormWeighbridgeId('');
            setFormBayId('');
            setFormMicroWeighbridgeId('');
          }}
          options={roleOptions}
          placeholder="Select role"
        />
      </div>

      <div>
        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
          Operator ID (Username)
        </label>
        <input
          type="text"
          value={formOperatorId}
          onChange={(e) => setFormOperatorId(e.target.value)}
          placeholder="e.g. WBR-402 or BOP-802"
          className="uws-input rounded-none h-9 text-[13px] font-mono uppercase"
        />
      </div>

      <div>
        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
          Operator Name
        </label>
        <input
          type="text"
          value={formName}
          onChange={(e) => setFormName(e.target.value)}
          placeholder="Enter operator full name"
          className="uws-input rounded-none h-9 text-[13px]"
        />
      </div>

      {assignmentType === 'weighbridge' && (
        <div>
          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
            Weighbridge
          </label>
          <SearchableSelect
            value={formWeighbridgeId}
            onChange={setFormWeighbridgeId}
            options={weighbridgeOptions}
            placeholder="Select weighbridge"
          />
        </div>
      )}

      {assignmentType === 'bay' && (
        <>
          <div>
            <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
              Bay
            </label>
            <SearchableSelect
              value={formBayId}
              onChange={(val) => {
                setFormBayId(val);
                setFormMicroWeighbridgeId('');
              }}
              options={bayOptions}
              placeholder="Select bay"
            />
          </div>

          {formRole === 'Microweighment Operator' && (
            <div>
              <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                Special Micro-Weighbridge (Optional)
              </label>
              <SearchableSelect
                value={formMicroWeighbridgeId}
                onChange={setFormMicroWeighbridgeId}
                options={microWeighbridgeOptions}
                allLabel="None (standard bay)"
                placeholder={
                  !formBayId
                    ? 'Select a bay first...'
                    : microWeighbridgeOptions.length === 0
                      ? 'No micro-weighbridge for this bay'
                      : 'Select micro-weighbridge'
                }
                disabled={!formBayId || microWeighbridgeOptions.length === 0}
              />
            </div>
          )}
        </>
      )}
    </BaseDrawer>
  );
}
