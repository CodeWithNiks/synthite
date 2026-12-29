const OPERATOR_MEDIA_TEMPLATES = [
  {
    operator: 'Vehicle Entry',
    cameraId: 'CAM-ENTRY-01',
    title: 'ANPR Plate & Vehicle Capture',
    vehicleNumber: 'KL07CX4821',
    visitId: 'SYN-2026-7014',
    accent: '#1D4ED8',
    duration: '00:18',
  },
  {
    operator: 'Vehicle Entry',
    cameraId: 'CAM-DESK-02',
    title: 'Driver Photo Capture',
    vehicleNumber: 'KA01MG5590',
    visitId: null,
    accent: '#2563EB',
    duration: '00:12',
  },
  {
    operator: 'Gate Entry',
    cameraId: 'CAM-GATE-IN-01',
    title: 'Main Gate ANPR Verification',
    vehicleNumber: 'KL07CX4821',
    visitId: 'SYN-2026-7014',
    accent: '#16A34A',
    duration: '00:24',
  },
  {
    operator: 'Gate Entry',
    cameraId: 'CAM-GATE-IN-02',
    title: 'Unregistered Approach Capture',
    vehicleNumber: 'TN38AB9910',
    visitId: null,
    accent: '#DC2626',
    duration: '00:31',
  },
  {
    operator: 'Weighbridge',
    cameraId: 'CAM-ANPR-WB04',
    title: 'Weighbridge Full Vehicle',
    vehicleNumber: 'KL07CX4821',
    visitId: 'SYN-2026-7014',
    accent: '#0284C7',
    duration: '00:42',
  },
  {
    operator: 'Weighbridge',
    cameraId: 'CAM-OBJ-WB04',
    title: 'Foreign Object Platform Scan',
    vehicleNumber: 'AP16TR2241',
    visitId: 'SYN-2026-7011',
    accent: '#EA580C',
    duration: '00:27',
  },
  {
    operator: 'Micro-Weighment',
    cameraId: 'CAM-MWB-01',
    title: 'Micro-Scale Anomaly Capture',
    vehicleNumber: 'KL07CX4821',
    visitId: 'SYN-2026-7014',
    accent: '#DB2777',
    duration: '00:36',
  },
  {
    operator: 'Gate Exit',
    cameraId: 'CAM-GATE-OUT-01',
    title: 'Exit Gate ANPR Clearance',
    vehicleNumber: 'KL07CX4821',
    visitId: 'SYN-2026-7014',
    accent: '#7C3AED',
    duration: '00:22',
  },
  {
    operator: 'Gate Exit',
    cameraId: 'CAM-GATE-OUT-02',
    title: 'Exit Lane Motion Trigger',
    vehicleNumber: 'KL40R2290',
    visitId: null,
    accent: '#475569',
    duration: '00:19',
  },
];

function makeFrameSvg({ cameraId, vehicleNumber, visitId, accent, isRecording, duration }) {
  const tag = isRecording ? `REC ${duration}` : 'CAPTURE';
  const sub = visitId ? `VISIT: ${visitId}` : 'NO VISIT ID';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">
    <rect width="480" height="270" fill="#0F172A"/>
    <rect x="42" y="182" width="396" height="14" fill="#1E293B"/>
    <rect x="98" y="92" width="210" height="84" rx="4" fill="#1E3A8A" stroke="${accent}" stroke-width="2.5"/>
    <rect x="314" y="112" width="74" height="64" rx="4" fill="#1D4ED8" stroke="#60A5FA" stroke-width="2"/>
    <circle cx="148" cy="182" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="268" cy="182" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="352" cy="182" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <rect x="14" y="14" width="136" height="22" fill="${accent}"/>
    <text x="22" y="29" fill="#FFFFFF" font-family="monospace" font-size="11" font-weight="bold">${cameraId}</text>
    <rect x="372" y="14" width="94" height="22" fill="${isRecording ? '#DC2626' : '#334155'}"/>
    <text x="419" y="29" fill="#FFFFFF" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">${tag}</text>
    <rect x="175" y="214" width="130" height="28" fill="#FACC15"/>
    <text x="240" y="233" fill="#0F172A" font-family="monospace" font-size="14" font-weight="bold" text-anchor="middle">${vehicleNumber}</text>
    <text x="14" y="256" fill="#94A3B8" font-family="monospace" font-size="11">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildItems(isRecording) {
  const list = [];
  const base = new Date('2026-12-29T15:30:00');
  for (let i = 0; i < 36; i += 1) {
    const tpl = OPERATOR_MEDIA_TEMPLATES[i % OPERATOR_MEDIA_TEMPLATES.length];
    const dt = new Date(base.getTime() - i * 17 * 60000);
    const idPrefix = isRecording ? 'REC' : 'IMG';
    list.push({
      id: `${idPrefix}-${4036 - i}`,
      timestamp: dt.toISOString(),
      operator: tpl.operator,
      cameraId: tpl.cameraId,
      title: tpl.title,
      vehicleNumber: tpl.vehicleNumber,
      visitId: tpl.visitId,
      duration: tpl.duration,
      src: makeFrameSvg({ ...tpl, isRecording }),
    });
  }
  return list;
}

const GALLERY_ITEMS = buildItems(false);
const RECORDING_ITEMS = buildItems(true);

export const mediaGalleryService = {
  getGalleryItems() {
    return GALLERY_ITEMS;
  },
  getRecordingItems() {
    return RECORDING_ITEMS;
  },
};
