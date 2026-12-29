import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuditLogsPage } from '../pages/admin/AdminAuditLogsPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminGalleriesRecordingsPage } from '../pages/admin/AdminGalleriesRecordingsPage';
import { AdminHistoryPage } from '../pages/admin/AdminHistoryPage';
import { AdminLoginHistoryPage } from '../pages/admin/AdminLoginHistoryPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { ADMIN_LOGIN_LOCKED } from '../utils/featureFlags';
import { AdminMasterDataPage } from '../pages/admin/AdminMasterDataPage';
import { AdminPlantConfigPage } from '../pages/admin/AdminPlantConfigPage';
import { AdminRolesUsersPage } from '../pages/admin/AdminRolesUsersPage';
import { BayAllocatorAwaitingPage } from '../pages/bay-allocator/BayAllocatorAwaitingPage';
import { BayAllocatorDetailPage } from '../pages/bay-allocator/BayAllocatorDetailPage';
import { BayAllocatorListingPage } from '../pages/bay-allocator/BayAllocatorListingPage';
import { BayAllocatorLoginPage } from '../pages/bay-allocator/BayAllocatorLoginPage';
import { BayAllocatorOverduePage } from '../pages/bay-allocator/BayAllocatorOverduePage';
import { BayCalendarPage } from '../pages/bay-allocator/BayCalendarPage';
import { BayMasterPage } from '../pages/bay-allocator/BayMasterPage';
import { BayOperatorDetailPage } from '../pages/bay-operator/BayOperatorDetailPage';
import { BayOperatorHistoryPage } from '../pages/bay-operator/BayOperatorHistoryPage';
import { BayOperatorHomePage } from '../pages/bay-operator/BayOperatorHomePage';
import { BayOperatorLoginPage } from '../pages/bay-operator/BayOperatorLoginPage';
import { BayOperatorMonitoringPage } from '../pages/bay-operator/BayOperatorMonitoringPage';
import { BayOperatorTerminalPage } from '../pages/bay-operator/BayOperatorTerminalPage';
import { BayOpsDetailPage } from '../pages/bay-ops/BayOpsDetailPage';
import { BayOpsLoginPage } from '../pages/bay-ops/BayOpsLoginPage';
import { BayOpsRecordsPage } from '../pages/bay-ops/BayOpsRecordsPage';
import { BayOpsTerminalPage } from '../pages/bay-ops/BayOpsTerminalPage';
import { BayQrScannerLoginPage } from '../pages/bay-qr-scanner/BayQrScannerLoginPage';
import { BayQrScannerPage } from '../pages/bay-qr-scanner/BayQrScannerPage';
import { HomePage } from '../pages/HomePage';
import { MainEntryGateDetailPage } from '../pages/main-entry-gate/MainEntryGateDetailPage';
import { MainEntryGateHistoryPage } from '../pages/main-entry-gate/MainEntryGateHistoryPage';
import { MainEntryGateLoginPage } from '../pages/main-entry-gate/MainEntryGateLoginPage';
import { MainEntryGatePage } from '../pages/main-entry-gate/MainEntryGatePage';
import { MainExitGateDetailPage } from '../pages/main-exit-gate/MainExitGateDetailPage';
import { MainExitGateHistoryPage } from '../pages/main-exit-gate/MainExitGateHistoryPage';
import { MainExitGateLoginPage } from '../pages/main-exit-gate/MainExitGateLoginPage';
import { MainExitGatePage } from '../pages/main-exit-gate/MainExitGatePage';
import { ParkingBayDisplayPage } from '../pages/parking-bay/ParkingBayDisplayPage';
import { ParkingBayLoginPage } from '../pages/parking-bay/ParkingBayLoginPage';
import { LoginPage } from '../pages/vehicle-entry-operator/LoginPage';
import { OperatorHomePage } from '../pages/vehicle-entry-operator/OperatorHomePage';
import { VehicleDetailPage } from '../pages/vehicle-entry-operator/VehicleDetailPage';
import { VehicleListingPage } from '../pages/vehicle-entry-operator/VehicleListingPage';
import { VehicleReentryPage } from '../pages/vehicle-entry-operator/VehicleReentryPage';
import { VehicleRegistrationPage } from '../pages/vehicle-entry-operator/VehicleRegistrationPage';
import { WeighbridgeHomePage } from '../pages/weighbridge-operator/WeighbridgeHomePage';
import { WeighbridgeLoginPage } from '../pages/weighbridge-operator/WeighbridgeLoginPage';
import { WeighbridgeOperatorLoginPage } from '../pages/weighbridge-operator/WeighbridgeOperatorLoginPage';
import { WeighbridgeRecordsPage } from '../pages/weighbridge-operator/WeighbridgeRecordsPage';
import { WeighbridgeTerminalPage } from '../pages/weighbridge-operator/WeighbridgeTerminalPage';
import { authService } from '../services/authService';
import { BayAllocatorListingView } from '../pages/bay-allocator/BayAllocatorListingView';
import { AdminFrame } from '../components/admin/AdminFrame';
import { DriverRecordsPage } from '../pages/admin/master-records/DriverRecordsPage';
import { DriverRecordDetailPage } from '../pages/admin/master-records/DriverRecordDetailPage';
import { VehicleRecordsPage } from '../pages/admin/master-records/VehicleRecordsPage';
import { VehicleRecordDetailPage } from '../pages/admin/master-records/VehicleRecordDetailPage';
import { VisitRecordsPage } from '../pages/admin/master-records/VisitRecordsPage';
import { VisitRecordDetailPage } from '../pages/admin/master-records/VisitRecordDetailPage';
import { NotFoundPage } from '../pages/errors/NotFoundPage';
import { RestrictedAccessPage } from '../pages/errors/RestrictedAccessPage';

function ProtectedRoute({ children, loginPath = '/login' }) {
  const session = authService.getStoredSession();
  if (!session) {
    return <Navigate to={loginPath} replace />;
  }
  // Admin pages: signed in, but not as Admin → 403 Restricted Access.
  if (loginPath === '/admin/login' && session.role !== 'Admin') {
    return <RestrictedAccessPage />;
  }
  return React.cloneElement(children, { session });
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/vehicle-entry-operator/home"
        element={
          <ProtectedRoute>
            <OperatorHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vehicle-entry-operator/vehicle-registration"
        element={
          <ProtectedRoute>
            <VehicleRegistrationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vehicle-entry-operator/re-entry"
        element={
          <ProtectedRoute>
            <VehicleReentryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vehicle-entry-operator/vehicle-listing"
        element={
          <ProtectedRoute>
            <VehicleListingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vehicle-entry-operator/vehicle-listing/:id"
        element={
          <ProtectedRoute>
            <VehicleDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="/bay-allocator/login" element={<BayAllocatorLoginPage />} />
      <Route
        path="/bay-allocator/awaiting-allotment"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayAllocatorAwaitingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-allocator/slot-overdue"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayAllocatorOverduePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-allocator/vehicle-listing"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayAllocatorListingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-allocator/vehicle-listing/:id"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayAllocatorDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-allocator/calendar"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayCalendarPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-allocator/bay-master"
        element={
          <ProtectedRoute loginPath="/bay-allocator/login">
            <BayMasterPage />
          </ProtectedRoute>
        }
      />
      <Route path="/parking-bay/login" element={<ParkingBayLoginPage />} />
      <Route
        path="/parking-bay/display"
        element={
          <ProtectedRoute loginPath="/parking-bay/login">
            <ParkingBayDisplayPage />
          </ProtectedRoute>
        }
      />
      <Route path="/weighment-terminal/login" element={<WeighbridgeLoginPage />} />
      <Route
        path="/weighment-terminal/home"
        element={
          <ProtectedRoute loginPath="/weighment-terminal/login">
            <WeighbridgeHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/weighment-terminal/terminal"
        element={
          <ProtectedRoute loginPath="/weighment-terminal/login">
            <WeighbridgeTerminalPage />
          </ProtectedRoute>
        }
      />
      <Route path="/weighbridge-operator/login" element={<WeighbridgeOperatorLoginPage />} />
      <Route
        path="/weighbridge-operator/records"
        element={
          <ProtectedRoute loginPath="/weighbridge-operator/login">
            <WeighbridgeRecordsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/weighbridge-operator/records/:id"
        element={
          <ProtectedRoute loginPath="/weighbridge-operator/login">
            <WeighbridgeRecordsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/main-entry-gate/login" element={<MainEntryGateLoginPage />} />
      <Route
        path="/main-entry-gate/terminal"
        element={
          <ProtectedRoute loginPath="/main-entry-gate/login">
            <MainEntryGatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/main-entry-gate/history"
        element={
          <ProtectedRoute loginPath="/main-entry-gate/login">
            <MainEntryGateHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/main-entry-gate/history/:id"
        element={
          <ProtectedRoute loginPath="/main-entry-gate/login">
            <MainEntryGateDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="/main-exit-gate/login" element={<MainExitGateLoginPage />} />
      <Route
        path="/main-exit-gate/terminal"
        element={
          <ProtectedRoute loginPath="/main-exit-gate/login">
            <MainExitGatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/main-exit-gate/history"
        element={
          <ProtectedRoute loginPath="/main-exit-gate/login">
            <MainExitGateHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/main-exit-gate/history/:id"
        element={
          <ProtectedRoute loginPath="/main-exit-gate/login">
            <MainExitGateDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="/bay-qr-scanner/login" element={<BayQrScannerLoginPage />} />
      <Route
        path="/bay-qr-scanner/terminal"
        element={
          <ProtectedRoute loginPath="/bay-qr-scanner/login">
            <BayQrScannerPage />
          </ProtectedRoute>
        }
      />
      <Route path="/microweighment-operator/login" element={<BayOperatorLoginPage />} />
      <Route
        path="/microweighment-operator/home"
        element={
          <ProtectedRoute loginPath="/microweighment-operator/login">
            <BayOperatorHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/microweighment-operator/terminal"
        element={
          <ProtectedRoute loginPath="/microweighment-operator/login">
            <BayOperatorMonitoringPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/microweighment-operator/monitoring"
        element={
          <ProtectedRoute loginPath="/microweighment-operator/login">
            <BayOperatorMonitoringPage />
          </ProtectedRoute>
        }
      />
      <Route path="/bay-operator/login" element={<BayOpsLoginPage />} />
      <Route
        path="/bay-operator/terminal"
        element={
          <ProtectedRoute loginPath="/bay-operator/login">
            <BayOpsTerminalPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-operator/records"
        element={
          <ProtectedRoute loginPath="/bay-operator/login">
            <BayOpsRecordsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-operator/weighments"
        element={
          <ProtectedRoute loginPath="/bay-operator/login">
            <BayOperatorHistoryPage mode="bay-ops" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-operator/weighments/:id"
        element={
          <ProtectedRoute loginPath="/bay-operator/login">
            <BayOperatorDetailPage mode="bay-ops" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bay-operator/records/:id"
        element={
          <ProtectedRoute loginPath="/bay-operator/login">
            <BayOpsDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/login"
        element={ADMIN_LOGIN_LOCKED ? <Navigate to="/" replace /> : <AdminLoginPage />}
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/plant-config"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminPlantConfigPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-master"
        element={<Navigate to="/admin/master-data" replace />}
      />
      <Route
        path="/admin/master-data"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminMasterDataPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminAuditLogsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/history"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/login-history"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminLoginHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/galleries-recordings"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminGalleriesRecordingsPage />
          </ProtectedRoute>
        }
      />
      {/* Admin master records: every vehicle / driver and their visits */}
      <Route
        path="/admin/master-records/vehicles"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VehicleRecordsPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/master-records/vehicles/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VehicleRecordDetailPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/master-records/drivers"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <DriverRecordsPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/master-records/drivers/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <DriverRecordDetailPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/master-records/visits"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VisitRecordsPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/master-records/visits/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VisitRecordDetailPage />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      {/* Admin read-only views of the operator listings (sidebar groups in ADMIN_NAV) */}
      <Route
        path="/admin/vehicle-entry/listing"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VehicleListingPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/vehicle-entry/listing/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <VehicleDetailPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-allocator/awaiting-allotment"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayAllocatorListingView admin title="Awaiting Allotment" awaitingOnly />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-allocator/slot-overdue"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayAllocatorListingView admin title="Slot Overdue" overdueOnly />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-allocator/vehicle-listing"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayAllocatorListingView admin title="Vehicle Listing" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-allocator/vehicle-listing/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayAllocatorDetailPage admin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-operator/records"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayOpsRecordsPage admin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-operator/records/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayOpsDetailPage admin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-operator/weighments"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayOperatorHistoryPage mode="admin" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bay-operator/weighments/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <BayOperatorDetailPage mode="admin" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/weighbridge/records"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <WeighbridgeRecordsPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/weighbridge/records/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <WeighbridgeRecordsPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/entry-gate/records"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <MainEntryGateHistoryPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/entry-gate/records/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <MainEntryGateDetailPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exit-gate/records"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <MainExitGateHistoryPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exit-gate/records/:id"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminFrame>
              <MainExitGateDetailPage admin />
            </AdminFrame>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/roles-users"
        element={
          <ProtectedRoute loginPath="/admin/login">
            <AdminRolesUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/restricted"
        element={<RestrictedAccessPage />}
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
