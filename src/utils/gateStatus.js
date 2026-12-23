/**
 * Gate status → solid pill colour, shared by the gate pages.
 * ENTERED = green, RE-ENTERED = purple, REJECTED = red, anything else = slate.
 */
export function getGateStatusPillClass(status) {
  if (status === 'ENTERED') return 'bg-[#16A34A] text-white';
  if (status === 'RE-ENTERED') return 'bg-[#7C3AED] text-white';
  if (status === 'REJECTED') return 'bg-[#DC2626] text-white';
  return 'bg-[#64748B] text-white';
}
