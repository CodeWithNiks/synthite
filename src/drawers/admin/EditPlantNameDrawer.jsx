import React, { useEffect, useState } from 'react';
import { BaseDrawer } from '../common/BaseDrawer';

export function EditPlantNameDrawer({ isOpen, onClose, plantCode, plantName, onSave }) {
  const [draftPlantName, setDraftPlantName] = useState(plantName || '');

  useEffect(() => {
    if (isOpen) {
      setDraftPlantName(plantName || '');
    }
  }, [isOpen, plantName]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(draftPlantName);
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="edit"
      title="Edit Plant Name"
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
          <button type="submit" className="uws-btn-primary rounded-none h-9 px-4 text-body-sm">
            Save
          </button>
        </>
      }
    >
      <div>
        <label
          htmlFor="drawerPlantCode"
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
        >
          Plant Code
        </label>
        <input
          id="drawerPlantCode"
          type="text"
          value={plantCode || ''}
          readOnly
          disabled
          className="uws-input rounded-none h-9 text-[13px] font-mono opacity-70 cursor-not-allowed"
        />
      </div>

      <div>
        <label
          htmlFor="drawerPlantName"
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
        >
          Plant Name
        </label>
        <input
          id="drawerPlantName"
          type="text"
          value={draftPlantName}
          onChange={(e) => setDraftPlantName(e.target.value)}
          placeholder="Enter plant name"
          className="uws-input rounded-none h-9 text-[13px]"
        />
      </div>
    </BaseDrawer>
  );
}
