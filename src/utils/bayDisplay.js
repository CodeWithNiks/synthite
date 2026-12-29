import { BAY_MASTER } from '../models/vehicleRegistrationModel';
import { bayMasterService } from '../services/bayMasterService';

const BAY_OPERATOR_ROLES = ['Bay Operator'];

/** Bay assigned to the logged-in bay operator ('' for other roles). */
export function getSessionBayId(session) {
  if (!session) return '';
  if (session.assignedBayId) return session.assignedBayId;
  return BAY_OPERATOR_ROLES.includes(session.role) ? 'BAY-01' : '';
}

/** Code, name and zone of a bay from the bay master (works for BAY-01 and BAY-001 ids). */
export function getBayDisplay(bayId) {
  if (!bayId) return null;
  const seeded = BAY_MASTER.find((b) => b.value === bayId || b.code === bayId);
  if (seeded) return { code: seeded.code, name: seeded.name, zone: seeded.zone || '', label: seeded.label };
  let master = null;
  try {
    master = bayMasterService.getAll().find((b) => b.bayId === bayId || b.id === bayId) || null;
  } catch {
    master = null;
  }
  if (master) {
    const [, zone = ''] = String(master.bayName || '').split(' — ');
    return { code: master.bayId, name: master.bayName || master.bayId, zone, label: master.bayName || master.bayId };
  }
  return { code: bayId, name: bayId, zone: '', label: bayId };
}

/** Bay master entry for any id format ('Bay 01', 'BAY-01', 'BAY-001'). */
export function getBayDisplayAny(bayId) {
  const n = getBayNumber(bayId);
  return n === null ? getBayDisplay(bayId) : getBayDisplay(`BAY-${String(n).padStart(2, '0')}`);
}

/** Bay number from any id format ('Bay 01', 'BAY-01', 'BAY-001' → 1); null if none. */
export function getBayNumber(bayId) {
  const m = String(bayId || '').match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

/** True when two bay ids point to the same bay, whatever their format. */
export function isSameBay(a, b) {
  const na = getBayNumber(a);
  return na !== null && na === getBayNumber(b);
}
