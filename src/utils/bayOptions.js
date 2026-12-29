import { BAY_MASTER } from '../models/vehicleRegistrationModel';

/** Bay dropdown options for admin views of bay operator records (all bays of the plant). */
export const BAY_FILTER_OPTIONS = BAY_MASTER.map((b) => ({ value: b.value, label: b.label }));
