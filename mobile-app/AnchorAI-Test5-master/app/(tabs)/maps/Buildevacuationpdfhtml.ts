/**
 * Builds the full HTML string for the Emergency Evacuation Guide PDF.
 * Pass a base64 data-URI for mapSnapshot and centerPhoto (or null).
 */
export function buildEvacuationPdfHtml(opts: {
  centerName: string;
  centerAddress: string;
  centerCoords: string;
  fromLabel: string;
  distanceKm: string;
  durationMin: string;
  steps: { instruction: string; distance: string }[];
  originLat: number | null;
  originLon: number | null;
  mapSnapshot: string | null; // base64 data-URI  e.g. "data:image/png;base64,..."
  centerPhoto: string | null; // base64 data-URI
  date: string;
}): string {
  const {
    centerName,
    centerAddress,
    centerCoords,
    fromLabel,
    distanceKm,
    steps,
    originLat,
    originLon,
    mapSnapshot,
    centerPhoto,
    date,
  } = opts;

  // Parse numbers for traffic estimates
  const distanceNum = parseFloat(distanceKm.replace(/[^\d.-]/g, "")) || 0;
  const baseMin = Math.ceil((distanceNum / 40) * 60);
  const normalMin = Math.round(baseMin * 1.3); // ? +30% for normal traffic
  const heavyMin = Math.round(baseMin * 1.7); // +70% for heavy traffic (unchanged)

  const stepsHtml = steps
    .map(
      (s, i) => `
    <div class="step-row">
      <div class="step-num">${i + 1}</div>
      <div class="step-body">
        <div class="step-instr">${s.instruction}</div>
        <div class="step-dist">${s.distance}</div>
      </div>
    </div>`,
    )
    .join("");

  const coordsText =
    originLat !== null && originLon !== null
      ? `${originLat.toFixed(4)}, ${originLon.toFixed(4)}`
      : "Current Location";

  const mapImgHtml = mapSnapshot
    ? `<img src="${mapSnapshot}" class="map-img" />`
    : `<div class="map-placeholder"><p>📍 Map snapshot not available</p></div>`;

  const centerPhotoHtml = centerPhoto
    ? `<img src="${centerPhoto}" class="center-photo" />`
    : `<div class="photo-placeholder"><p>📸 Center photo not available</p></div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; background: #fff; color: #222; }

  /* ── Header ─────────────────────────────────── */
  .header {
    background: linear-gradient(135deg, #1a3a5c 0%, #2e7fc1 100%);
    color: white; text-align: center;
    padding: 36px 24px 30px;
  }
  .header h1 { font-size: 26px; letter-spacing: 2px; font-weight: 800; margin-bottom: 14px; }
  .header p  { font-size: 13px; opacity: 0.9; line-height: 1.6; }

  /* ── Sections ─────────────────────────────── */
  .section {
    background: #f8f8f8; border-radius: 10px;
    margin: 20px 20px 0; padding: 20px;
  }
  .section-title {
    font-size: 17px; font-weight: 700; color: #1a1a1a;
    margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
  }
  .divider { border: none; border-top: 2px solid #4a90e2; margin-bottom: 16px; }

  /* ── Map ─────────────────────────────────── */
  .map-img {
    width: 100%;
    height: auto;
    min-height: 320px;
    max-height: 500px;
    object-fit: contain;
    border-radius: 8px;
    display: block;
    background: #e8f0f8;
  }
  .map-placeholder {
    width: 100%; height: 320px; background: #dde8f0;
    border-radius: 8px; display: flex; align-items: center;
    justify-content: center; color: #888; font-size: 14px;
  }
  .map-legend {
    text-align: center; font-size: 11px; color: #666;
    margin-top: 12px; line-height: 1.8;
  }

  /* ── Center Photo ────────────────────────── */
  .center-photo { width: 100%; max-height: 260px; object-fit: cover; border-radius: 8px; display: block; }
  .photo-placeholder {
    width: 100%; height: 180px; background: #eee;
    border-radius: 8px; display: flex; align-items: center;
    justify-content: center; color: #aaa; font-size: 14px;
  }
  .photo-caption { text-align: center; font-size: 12px; color: #777; margin-top: 8px; font-style: italic; }

  /* ── Route Summary ───────────────────────── */
  .summary-section {
    background: linear-gradient(135deg, #4a90e2 0%, #357abd 100%);
    border-radius: 10px; margin: 20px 20px 0; padding: 20px;
  }
  .summary-title { color: white; font-size: 16px; font-weight: 700; margin-bottom: 14px; }
  .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
  .stat-box {
    background: rgba(255,255,255,0.2); border-radius: 8px;
    padding: 14px; text-align: center;
  }
  .stat-value { color: white; font-size: 24px; font-weight: 800; }
  .stat-label { color: rgba(255,255,255,0.8); font-size: 11px; margin-top: 4px; }
  .info-table { background: white; border-radius: 8px; overflow: hidden; }
  .info-row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 10px 14px; border-bottom: 1px solid #eee;
  }
  .info-row:last-child { border-bottom: none; }
  .info-key { font-size: 13px; font-weight: 600; color: #555; }
  .info-val { font-size: 13px; color: #222; text-align: right; max-width: 60%; }

  /* ── Warning box ─────────────────────────── */
  .warning-box {
    background: #fffbe6; border: 1.5px solid #f5c842;
    border-radius: 8px; margin: 20px 20px 0; padding: 14px 16px;
  }
  .warning-title { font-size: 13px; font-weight: 700; color: #7a5a00; margin-bottom: 6px; }
  .warning-text { font-size: 12px; color: #5a4500; line-height: 1.6; }

  /* ── Directions ──────────────────────────── */
  .step-row {
    display: flex; align-items: flex-start;
    background: #fafafa; border-radius: 8px;
    padding: 12px; margin-bottom: 8px;
    border: 1px solid #f0f0f0;
  }
  .step-num {
    width: 28px; height: 28px; border-radius: 14px;
    background: #4a90e2; color: white;
    font-size: 13px; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; margin-right: 12px;
  }
  .step-instr { font-size: 13px; font-weight: 500; color: #222; }
  .step-dist  { font-size: 11px; color: #888; margin-top: 3px; }

  /* ── Center Details ──────────────────────── */
  .detail-table { background: white; border: 1px solid #eee; border-radius: 8px; overflow: hidden; }

  /* ── Emergency Contacts ──────────────────── */
  .contacts-section {
    background: #c44d56; border-radius: 10px;
    margin: 20px 20px 0; padding: 20px;
  }
  .contacts-title { color: white; font-size: 16px; font-weight: 700; margin-bottom: 6px; }
  .contacts-subtitle { color: rgba(255,255,255,0.85); font-size: 12px; margin-bottom: 14px; }
  .contacts-divider { border: none; border-top: 1px solid rgba(255,255,255,0.3); margin-bottom: 14px; }
  .contacts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .contact-card {
    background: rgba(255,255,255,0.15); border-radius: 6px; padding: 10px;
  }
  .contact-name { color: white; font-size: 12px; font-weight: 700; }
  .contact-num  { color: rgba(255,255,255,0.9); font-size: 12px; margin-top: 3px; }

  /* ── Footer ──────────────────────────────── */
  .footer {
    text-align: center; padding: 24px 20px 32px;
    margin: 20px 20px 0; background: #f0f0f0; border-radius: 10px;
    font-size: 12px; color: #888; line-height: 1.8;
  }
  .footer strong { color: #555; }

  /* ── Page break before Directions ───────── */
.page-break {
  page-break-before: always;
  break-before: page;
}
</style>
</head>
<body>

<!-- HEADER -->
<div class="header">
  <h1>EMERGENCY EVACUATION GUIDE</h1>
  <p>Route: ${fromLabel} → ${centerName}<br/>Generated: ${date}</p>
</div>

<!-- MAP OVERVIEW -->
<div class="section">
  <div class="section-title">📍 Route Map Overview</div>
  <hr class="divider"/>
  ${mapImgHtml}
  <div class="map-legend">
    MAP LEGEND:<br/>
    Blue Marker = Your Location &nbsp;|&nbsp; Green Marker = Destination<br/>
    Green Line = Route
  </div>
</div>

<!-- CENTER PHOTO -->
<div class="section page-break">
  <div class="section-title">📸 Evacuation Center Photo</div>
  <hr class="divider"/>
  ${centerPhotoHtml}
  <div class="photo-caption">${centerName} — Barangay Hall</div>
</div>

<!-- ROUTE SUMMARY -->
<div class="summary-section">
  <div class="summary-title">📍 ROUTE SUMMARY</div>
  <div class="stats-grid">
    <div class="stat-box">
      <div class="stat-value">${distanceKm}</div>
      <div class="stat-label">Distance</div>
    </div>
    <div class="stat-box">
      <div class="stat-value">${baseMin} min</div>
      <div class="stat-label">Base Time</div>
    </div>
    <div class="stat-box">
      <div class="stat-value">${normalMin} min</div>
      <div class="stat-label">Normal Traffic</div>
    </div>
    <div class="stat-box">
      <div class="stat-value">${heavyMin} min</div>
      <div class="stat-label">Heavy Traffic</div>
    </div>
  </div>
  <div class="info-table">
    <div class="info-row">
      <span class="info-key">Starting Point:</span>
      <span class="info-val">${fromLabel}</span>
    </div>
    <div class="info-row">
      <span class="info-key">Your Location:</span>
      <span class="info-val">${coordsText}</span>
    </div>
    <div class="info-row">
      <span class="info-key">Destination:</span>
      <span class="info-val">${centerName}</span>
    </div>
    <div class="info-row">
      <span class="info-key">Municipality:</span>
      <span class="info-val">San Jose del Monte City</span>
    </div>
  </div>
</div>

<!-- EMERGENCY WARNING -->
<div class="warning-box">
  <div class="warning-title">⚠️ EMERGENCY ROUTE</div>
  <div class="warning-text">
    Follow all traffic laws and emergency protocols. Contact authorities if roads are blocked.
    Times are estimates and may vary significantly based on traffic and road conditions.
  </div>
</div>

<!-- DIRECTIONS -->
<div class="section page-break">
  <div class="section-title">🗺 DIRECTIONS</div>
  <hr class="divider"/>
  ${stepsHtml}
</div>

<!-- CENTER DETAILS -->
<div class="section">
  <div class="section-title">📋 EVACUATION CENTER DETAILS</div>
  <hr class="divider"/>
  <div class="detail-table">
    <div class="info-row">
      <span class="info-key">Address:</span>
      <span class="info-val">${centerAddress}</span>
    </div>
    <div class="info-row">
      <span class="info-key">Coordinates:</span>
      <span class="info-val">${centerCoords}</span>
    </div>
  </div>
</div>

<!-- EMERGENCY CONTACTS -->
<div class="contacts-section">
  <div class="contacts-title">📞 KEEP SAFE, SAN JOSEÑOS!</div>
  <div class="contacts-subtitle">In case of emergency, you may contact the following hotline numbers:</div>
  <hr class="contacts-divider"/>
  <div class="contacts-grid">
    <div class="contact-card">
      <div class="contact-name">National Emergency</div>
      <div class="contact-num">911</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">City Health Office (CHO)</div>
      <div class="contact-num">0956-986-9417</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">SJDM City Police Station</div>
      <div class="contact-num">0916-432-0401</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">Bureau of Fire Protection (BFP)</div>
      <div class="contact-num">0932-373-2444</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">CDRRMO</div>
      <div class="contact-num">0932-600-0119</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">City Traffic Management (CTM-SCOO)</div>
      <div class="contact-num">0936-631-0799</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">Additional Hotline</div>
      <div class="contact-num">0955-206-7200</div>
    </div>
    <div class="contact-card">
      <div class="contact-name">Landline</div>
      <div class="contact-num">(044) 305-6474</div>
    </div>
  </div>
</div>

<!-- FOOTER -->
<div class="footer">
  <strong>AnchorAI Emergency Evacuation System</strong><br/>
  San Jose Del Monte, Bulacan, Philippines<br/>
  This guide was automatically generated for emergency preparedness.<br/>
  For the latest updates, contact local authorities or visit official channels.<br/>
  <strong>NOTE:</strong> Times are estimates only. Actual time may vary significantly.
</div>

</body>
</html>`;
}
