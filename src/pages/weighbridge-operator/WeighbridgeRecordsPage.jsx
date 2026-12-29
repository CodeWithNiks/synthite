import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { WeighbridgeRecordsView } from '../../components/weighbridge/WeighbridgeRecordsView';

export function WeighbridgeRecordsPage({ session, admin = false }) {
  const base = admin ? '/admin/weighbridge/records' : '/weighbridge-operator/records';
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 p-4 lg:p-5 flex flex-col">
        <div className="max-w-content w-full mx-auto flex-1 flex flex-col">
          <WeighbridgeRecordsView
            recordId={id}
            onSelectRecord={(rec) => navigate(`${base}/${rec.id}`)}
            onBackToRecords={() => navigate(base)}
            recordsBasePath={base}
          />
        </div>
      </main>
    </div>
  );
}
