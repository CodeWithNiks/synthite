import React, { useState } from 'react';
import { BayMasterTab } from '../../components/admin/BayMasterTab';
import { CompaniesMasterTab } from '../../components/admin/CompaniesMasterTab';
import { ContainersMasterTab } from '../../components/admin/ContainersMasterTab';
import { MaterialsMasterTab } from '../../components/admin/MaterialsMasterTab';
import { MicroWeighbridgesMasterTab } from '../../components/admin/MicroWeighbridgesMasterTab';
import { PalletsMasterTab } from '../../components/admin/PalletsMasterTab';
import { VehicleTypesMasterTab } from '../../components/admin/VehicleTypesMasterTab';
import { WeighbridgesMasterTab } from '../../components/admin/WeighbridgesMasterTab';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { ADMIN_NAV } from './adminNav';

export function AdminMasterDataPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const [activeTab, setActiveTab] = useState('vehicle_types');

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={ADMIN_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content w-full mx-auto space-y-4">
            {/* Header Card — button-shaped tabs */}
            <div className="uws-card rounded-none p-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('vehicle_types')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'vehicle_types'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="local_shipping" size={16} />
                Vehicle Types
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('companies')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'companies'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="business" size={16} />
                Companies
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bay_master')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'bay_master'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="warehouse" size={16} />
                Bay Master
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('materials')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'materials'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="inventory_2" size={16} />
                Material Master
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('containers')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'containers'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="package_2" size={16} />
                Container Master
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('pallets')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'pallets'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="pallet" size={16} />
                Pallet Master
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('weighbridges')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'weighbridges'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="scale" size={16} />
                Weighbridge Master
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('micro_weighbridges')}
                className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'micro_weighbridges'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
              >
                <Icon name="monitor_weight" size={16} />
                Micro-Weighbridge Master
              </button>
            </div>

            {activeTab === 'vehicle_types' ? (
              <VehicleTypesMasterTab />
            ) : activeTab === 'companies' ? (
              <CompaniesMasterTab />
            ) : activeTab === 'bay_master' ? (
              <BayMasterTab session={session} />
            ) : activeTab === 'materials' ? (
              <MaterialsMasterTab />
            ) : activeTab === 'containers' ? (
              <ContainersMasterTab />
            ) : activeTab === 'pallets' ? (
              <PalletsMasterTab />
            ) : activeTab === 'weighbridges' ? (
              <WeighbridgesMasterTab />
            ) : (
              <MicroWeighbridgesMasterTab />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
