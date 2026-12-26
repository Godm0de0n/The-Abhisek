import * as THREE from 'three';

export interface ProceduralTextureSet {
  brushedMetalMap: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  anodizedBump: THREE.CanvasTexture;
  neuralRingMap: THREE.CanvasTexture;
  folderFrontMap: THREE.CanvasTexture;
  dataFileSheetMap: THREE.CanvasTexture;
  websiteScreenMap: THREE.CanvasTexture;
  dashboardScreenMap: THREE.CanvasTexture;
  legalDocMap: THREE.CanvasTexture;
  clauseCardMap: THREE.CanvasTexture;
  stageIngestMap: THREE.CanvasTexture;
  stageCleanMap: THREE.CanvasTexture;
  stageAnalyzeMap: THREE.CanvasTexture;
  stageModelMap: THREE.CanvasTexture;
  stageDeployMap: THREE.CanvasTexture;
  edaMiniScreenMap: THREE.CanvasTexture;
  deployMiniScreenMap: THREE.CanvasTexture;
  feedbackLoopMap: THREE.CanvasTexture;
  stepInternMap: THREE.CanvasTexture;
  stepAssociateMap: THREE.CanvasTexture;
  stepScientistMap: THREE.CanvasTexture;
  senderPhoneScreenMap: THREE.CanvasTexture;
  receiverPhoneScreenMap: THREE.CanvasTexture;
  contactTagYouMap: THREE.CanvasTexture;
  contactTagAbhisekMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  robotArmorMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeLabelPlate(
  eyebrow: string,
  title: string,
  accent: string,
  bg: string,
  aniso: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 192);
    ctx.stroke();
  }

  // Crisp left accent bar & outer hairline
  ctx.fillStyle = accent;
  ctx.fillRect(20, 26, 8, 140);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = accent;
  ctx.font = '700 22px monospace';
  ctx.fillText(eyebrow, 46, 74);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 40px sans-serif';
  ctx.fillText(title, 46, 134);

  return configureTexture(canvas, true, aniso);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Brushed Titanium / Aluminum (Albedo + Bump)
  const [bmCanvas, bmCtx] = makeCanvas(512, 512);
  const [bbCanvas, bbCtx] = makeCanvas(512, 512);
  const randMetal = seededRandom(42);
  bmCtx.fillStyle = '#aeb4bd';
  bmCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#808080';
  bbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const y = randMetal() * 512;
    const h = 0.6 + randMetal() * 1.4;
    const shade = Math.floor(158 + (randMetal() - 0.5) * 56);
    bmCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    bmCtx.fillRect(0, y, 512, h);
    const bShade = Math.floor(128 + (randMetal() - 0.5) * 90);
    bbCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bbCtx.fillRect(0, y, 512, h);
  }
  const brushedMetalMap = configureTexture(bmCanvas, true, aniso, 2, 2);
  const brushedMetalBump = configureTexture(bbCanvas, false, aniso, 2, 2);

  // 2. Micro-Bead Blasted Anodized Bump
  const [anCanvas, anCtx] = makeCanvas(256, 256);
  const imgData = anCtx.createImageData(256, 256);
  const randAn = seededRandom(101);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = Math.floor(105 + randAn() * 48);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  anCtx.putImageData(imgData, 0, 0);
  const anodizedBump = configureTexture(anCanvas, false, aniso, 3, 3);

  // 3. Precision Etched Neural Telemetry Ring Strip
  const [nrCanvas, nrCtx] = makeCanvas(1024, 128);
  nrCtx.fillStyle = '#14171f';
  nrCtx.fillRect(0, 0, 1024, 128);
  for (let x = 0; x < 1024; x += 16) {
    const big = x % 128 === 0;
    nrCtx.strokeStyle = big ? '#f59e0b' : 'rgba(226,232,240,0.28)';
    nrCtx.lineWidth = big ? 3 : 1.5;
    nrCtx.beginPath();
    nrCtx.moveTo(x, big ? 16 : 28);
    nrCtx.lineTo(x, 54);
    nrCtx.stroke();
  }
  const ringLabels = ['LLM', 'RAG', 'SQL', 'SPARK', 'PYTHON', 'MLOPS', 'DATABRICKS', 'GENAI'];
  nrCtx.font = '700 26px monospace';
  nrCtx.textAlign = 'center';
  ringLabels.forEach((lbl, i) => {
    nrCtx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#38bdf8';
    nrCtx.fillText(lbl, 64 + i * 128, 98);
  });
  const neuralRingMap = configureTexture(nrCanvas, true, aniso, 1, 1);
  neuralRingMap.wrapS = THREE.RepeatWrapping;

  // 4. DataMind 3D Pipeline Textures (Folder -> Website -> Dashboard)
  // 4a. Folder Front Faceplate
  const [ffCanvas, ffCtx] = makeCanvas(512, 384);
  const ffGrad = ffCtx.createLinearGradient(0, 0, 512, 384);
  ffGrad.addColorStop(0, '#f7b93e');
  ffGrad.addColorStop(0.55, '#e8951a');
  ffGrad.addColorStop(1, '#c9710c');
  ffCtx.fillStyle = ffGrad;
  ffCtx.fillRect(0, 0, 512, 384);

  // Subtle horizontal brushed groove lines
  ffCtx.strokeStyle = 'rgba(255,255,255,0.14)';
  ffCtx.lineWidth = 2;
  ffCtx.beginPath();
  ffCtx.moveTo(28, 36);
  ffCtx.lineTo(484, 36);
  ffCtx.stroke();
  ffCtx.fillStyle = 'rgba(120,53,15,0.18)';
  ffCtx.fillRect(0, 0, 512, 16);

  // Crisp subtle corner border frame
  ffCtx.strokeStyle = 'rgba(255,248,220,0.38)';
  ffCtx.lineWidth = 3;
  ffCtx.strokeRect(20, 24, 472, 336);

  // Minimal geometric data-stack icon centered upper-left
  ffCtx.fillStyle = '#291704';
  ffCtx.fillRect(46, 82, 54, 14);
  ffCtx.fillRect(46, 106, 86, 14);
  ffCtx.fillRect(46, 130, 68, 14);
  ffCtx.fillStyle = '#fffbeb';
  ffCtx.beginPath();
  ffCtx.arc(160, 113, 28, 0, Math.PI * 2);
  ffCtx.fill();
  ffCtx.strokeStyle = '#c9710c';
  ffCtx.lineWidth = 6;
  ffCtx.beginPath();
  ffCtx.moveTo(160, 128);
  ffCtx.lineTo(160, 99);
  ffCtx.moveTo(148, 111);
  ffCtx.lineTo(160, 98);
  ffCtx.lineTo(172, 111);
  ffCtx.stroke();

  // Folder title & format pill badges
  ffCtx.fillStyle = '#231303';
  ffCtx.font = '800 50px sans-serif';
  ffCtx.fillText('DATA FOLDER', 46, 232);

  const formats = ['CSV', 'XLSX', 'JSON', 'SQL'];
  formats.forEach((fmt, idx) => {
    const fx = 46 + idx * 106;
    ffCtx.fillStyle = 'rgba(35, 19, 3, 0.88)';
    ffCtx.fillRect(fx, 268, 92, 46);
    ffCtx.fillStyle = '#fde68a';
    ffCtx.font = '700 22px monospace';
    ffCtx.textAlign = 'center';
    ffCtx.fillText(fmt, fx + 46, 299);
  });
  ffCtx.textAlign = 'left';
  ffCtx.fillStyle = 'rgba(35,19,3,0.68)';
  ffCtx.font = '700 20px monospace';
  ffCtx.fillText('RAW FILES · 8 FORMATS', 46, 344);
  const folderFrontMap = configureTexture(ffCanvas, true, aniso);

  // 4b. Mini Data File Sheet peeking out of folder
  const [dsCanvas, dsCtx] = makeCanvas(384, 480);
  dsCtx.fillStyle = '#f8fafc';
  dsCtx.fillRect(0, 0, 384, 480);
  dsCtx.fillStyle = '#0f172a';
  dsCtx.fillRect(0, 0, 384, 72);
  dsCtx.fillStyle = '#38bdf8';
  dsCtx.font = '700 24px monospace';
  dsCtx.fillText('orders.csv', 24, 45);
  dsCtx.fillStyle = '#f59e0b';
  dsCtx.fillRect(306, 22, 54, 28);
  dsCtx.fillStyle = '#111827';
  dsCtx.font = '700 16px monospace';
  dsCtx.textAlign = 'center';
  dsCtx.fillText('CSV', 333, 42);
  dsCtx.textAlign = 'left';

  // Crisp spreadsheet rows
  for (let r = 0; r < 9; r++) {
    const ry = 92 + r * 38;
    dsCtx.fillStyle = r === 0 ? '#e2e8f0' : r % 2 === 0 ? '#f1f5f9' : '#ffffff';
    dsCtx.fillRect(18, ry, 348, 32);
    dsCtx.strokeStyle = '#cbd5e1';
    dsCtx.lineWidth = 1.5;
    dsCtx.strokeRect(18, ry, 348, 32);
    dsCtx.beginPath();
    dsCtx.moveTo(132, ry);
    dsCtx.lineTo(132, ry + 32);
    dsCtx.moveTo(256, ry);
    dsCtx.lineTo(256, ry + 32);
    dsCtx.stroke();

    const barCol = r === 0 ? '#334155' : r === 3 ? '#0284c7' : '#64748b';
    dsCtx.fillStyle = barCol;
    dsCtx.fillRect(30, ry + 11, 78, 9);
    dsCtx.fillRect(146, ry + 11, 86, 9);
    dsCtx.fillStyle = r === 0 ? '#334155' : '#10b981';
    dsCtx.fillRect(272, ry + 11, 72, 9);
  }
  const dataFileSheetMap = configureTexture(dsCanvas, true, aniso);

  // 4c. Website Browser Screen (Upload + SQL Guard + Transform)
  const [wsCanvas, wsCtx] = makeCanvas(640, 420);
  wsCtx.fillStyle = '#0c121d';
  wsCtx.fillRect(0, 0, 640, 420);

  // Browser top chrome bar
  wsCtx.fillStyle = '#182234';
  wsCtx.fillRect(0, 0, 640, 60);
  const winDots: Array<[number, string]> = [
    [28, '#f87171'],
    [52, '#fbbf24'],
    [76, '#34d399'],
  ];
  for (const [dx, col] of winDots) {
    wsCtx.fillStyle = col;
    wsCtx.beginPath();
    wsCtx.arc(dx, 30, 8, 0, Math.PI * 2);
    wsCtx.fill();
  }
  // URL Address bar
  wsCtx.fillStyle = '#0b101b';
  wsCtx.fillRect(114, 14, 412, 32);
  wsCtx.strokeStyle = 'rgba(56,189,248,0.45)';
  wsCtx.lineWidth = 2;
  wsCtx.strokeRect(114, 14, 412, 32);
  wsCtx.fillStyle = '#38bdf8';
  wsCtx.font = '700 18px monospace';
  wsCtx.fillText('https://datamind.ai/ingest', 132, 36);
  wsCtx.fillStyle = '#10b981';
  wsCtx.font = '700 15px monospace';
  wsCtx.fillText('READ-ONLY', 540, 36);

  // Left dashed upload dropzone panel inside website
  wsCtx.fillStyle = 'rgba(56,189,248,0.08)';
  wsCtx.fillRect(28, 86, 260, 214);
  wsCtx.save();
  wsCtx.setLineDash([12, 8]);
  wsCtx.strokeStyle = '#38bdf8';
  wsCtx.lineWidth = 3;
  wsCtx.strokeRect(28, 86, 260, 214);
  wsCtx.restore();

  // Upward upload icon inside dropzone
  wsCtx.strokeStyle = '#fbbf24';
  wsCtx.lineWidth = 7;
  wsCtx.beginPath();
  wsCtx.moveTo(158, 198);
  wsCtx.lineTo(158, 134);
  wsCtx.moveTo(132, 160);
  wsCtx.lineTo(158, 132);
  wsCtx.lineTo(184, 160);
  wsCtx.stroke();
  wsCtx.fillStyle = '#e2e8f0';
  wsCtx.font = '700 21px sans-serif';
  wsCtx.textAlign = 'center';
  wsCtx.fillText('INGEST FILES', 158, 240);
  wsCtx.fillStyle = '#38bdf8';
  wsCtx.font = '600 16px monospace';
  wsCtx.fillText('CSV · JSON · XLSX', 158, 270);
  wsCtx.textAlign = 'left';

  // Right SQL engine processing panel inside website
  wsCtx.fillStyle = '#111927';
  wsCtx.fillRect(312, 86, 300, 214);
  wsCtx.strokeStyle = 'rgba(148,163,184,0.28)';
  wsCtx.lineWidth = 2;
  wsCtx.strokeRect(312, 86, 300, 214);
  wsCtx.fillStyle = '#f59e0b';
  wsCtx.font = '700 17px monospace';
  wsCtx.fillText('SQLITE WASM · GUARD', 332, 120);

  const codeLines: Array<[string, string]> = [
    ['SELECT table_name,', '#38bdf8'],
    ['  iqr_outliers,', '#e2e8f0'],
    ['  quality_score', '#e2e8f0'],
    ['FROM profile_audit', '#fbbf24'],
    ['LIMIT 4;  -- OK', '#10b981'],
  ];
  codeLines.forEach(([line, col], i) => {
    wsCtx.fillStyle = col;
    wsCtx.font = '600 18px monospace';
    wsCtx.fillText(line, 332, 158 + i * 28);
  });

  // Bottom progress / status track strip
  wsCtx.fillStyle = '#162032';
  wsCtx.fillRect(28, 324, 584, 68);
  wsCtx.fillStyle = '#94a3b8';
  wsCtx.font = '700 16px monospace';
  wsCtx.fillText('PARSED -> GUARD VERIFIED -> SENT TO DASHBOARD', 46, 352);
  wsCtx.fillStyle = '#0f172a';
  wsCtx.fillRect(46, 366, 548, 12);
  const progGrad = wsCtx.createLinearGradient(46, 0, 594, 0);
  progGrad.addColorStop(0, '#f59e0b');
  progGrad.addColorStop(0.5, '#38bdf8');
  progGrad.addColorStop(1, '#10b981');
  wsCtx.fillStyle = progGrad;
  wsCtx.fillRect(46, 366, 468, 12);

  wsCtx.strokeStyle = '#38bdf8';
  wsCtx.lineWidth = 4;
  wsCtx.strokeRect(2, 2, 636, 416);
  const websiteScreenMap = configureTexture(wsCanvas, true, aniso);

  // 4d. Live Analytics Dashboard Screen (sits behind real animated 3D bars & donut chart)
  const [dbCanvas, dbCtx] = makeCanvas(512, 384);
  dbCtx.fillStyle = '#0b111b';
  dbCtx.fillRect(0, 0, 512, 384);

  // Top header bar
  dbCtx.fillStyle = '#111c2b';
  dbCtx.fillRect(0, 0, 512, 56);
  dbCtx.fillStyle = '#10b981';
  dbCtx.beginPath();
  dbCtx.arc(28, 28, 7, 0, Math.PI * 2);
  dbCtx.fill();
  dbCtx.fillStyle = '#f8fafc';
  dbCtx.font = '800 22px sans-serif';
  dbCtx.fillText('LIVE DASHBOARD', 46, 36);
  dbCtx.fillStyle = '#34d399';
  dbCtx.font = '700 16px monospace';
  dbCtx.textAlign = 'right';
  dbCtx.fillText('SYNCED', 488, 34);
  dbCtx.textAlign = 'left';

  // Top 3 KPI mini cards
  const kpis: Array<[string, string, string]> = [
    ['QUALITY', '99.1%', '#10b981'],
    ['OUTLIERS', '14', '#f59e0b'],
    ['TABLES', '4', '#38bdf8'],
  ];
  kpis.forEach(([label, value, color], idx) => {
    const kx = 20 + idx * 162;
    dbCtx.fillStyle = '#131d2d';
    dbCtx.fillRect(kx, 72, 148, 76);
    dbCtx.fillStyle = color;
    dbCtx.fillRect(kx, 72, 148, 4);
    dbCtx.fillStyle = '#94a3b8';
    dbCtx.font = '700 14px monospace';
    dbCtx.fillText(label, kx + 14, 98);
    dbCtx.fillStyle = '#f8fafc';
    dbCtx.font = '800 30px monospace';
    dbCtx.fillText(value, kx + 14, 134);
  });

  // Left chart grid frame (behind 3D animated bars)
  dbCtx.fillStyle = '#0f1826';
  dbCtx.fillRect(20, 166, 294, 194);
  dbCtx.strokeStyle = 'rgba(148,163,184,0.22)';
  dbCtx.lineWidth = 1.5;
  for (let g = 0; g < 5; g++) {
    const gy = 192 + g * 34;
    dbCtx.beginPath();
    dbCtx.moveTo(32, gy);
    dbCtx.lineTo(302, gy);
    dbCtx.stroke();
  }
  dbCtx.fillStyle = '#94a3b8';
  dbCtx.font = '700 13px monospace';
  dbCtx.fillText('ROWS / OUTLIERS', 32, 186);

  // Right donut chart frame (behind 3D rotating ring)
  dbCtx.fillStyle = '#0f1826';
  dbCtx.fillRect(328, 166, 164, 194);
  dbCtx.fillStyle = '#94a3b8';
  dbCtx.font = '700 13px monospace';
  dbCtx.fillText('SCHEMA MIX', 342, 186);
  dbCtx.fillStyle = '#38bdf8';
  dbCtx.fillRect(342, 326, 42, 7);
  dbCtx.fillStyle = '#f59e0b';
  dbCtx.fillRect(394, 326, 36, 7);
  dbCtx.fillStyle = '#10b981';
  dbCtx.fillRect(440, 326, 36, 7);
  dbCtx.fillStyle = '#e2e8f0';
  dbCtx.font = '600 12px monospace';
  dbCtx.fillText('SQL  JSON  CSV', 342, 348);

  dbCtx.strokeStyle = '#10b981';
  dbCtx.lineWidth = 4;
  dbCtx.strokeRect(2, 2, 508, 380);
  const dashboardScreenMap = configureTexture(dbCanvas, true, aniso);

  // 5. Realistic Legal Document Page with OCR Bounding Boxes
  const [ldCanvas, ldCtx] = makeCanvas(512, 640);
  ldCtx.fillStyle = '#f1ede4';
  ldCtx.fillRect(0, 0, 512, 640);
  // Subtle paper vignette border
  ldCtx.strokeStyle = '#d3cbbd';
  ldCtx.lineWidth = 6;
  ldCtx.strokeRect(12, 12, 488, 616);

  // Legal header
  ldCtx.fillStyle = '#1f2937';
  ldCtx.font = '700 26px serif';
  ldCtx.fillText('AGREEMENT · CLAUSE 4.2', 42, 74);
  ldCtx.fillStyle = '#475569';
  ldCtx.font = '600 15px monospace';
  ldCtx.fillText('REF: LEGAL-DOC-042 · 300 DPI SCAN', 42, 102);
  ldCtx.fillStyle = '#1f2937';
  ldCtx.fillRect(42, 118, 428, 3);

  // Paragraph ink bars
  const randDoc = seededRandom(55);
  for (let row = 0; row < 16; row++) {
    const y = 152 + row * 26;
    const lineW = row === 4 || row === 10 ? 280 : 350 + Math.floor(randDoc() * 76);
    ldCtx.fillStyle = row % 6 === 0 ? '#111827' : '#52525b';
    ldCtx.fillRect(42, y, lineW, row % 6 === 0 ? 11 : 7);
  }

  // Highlighted PaddleOCR detection boxes
  const ocrBoxes: Array<[number, number, number, number, string]> = [
    [36, 142, 434, 48, '#f59e0b'],
    [36, 298, 412, 74, '#0284c7'],
    [36, 456, 360, 48, '#f59e0b'],
  ];
  ocrBoxes.forEach(([x, y, w, h, color]) => {
    ldCtx.fillStyle = color === '#f59e0b' ? 'rgba(245,158,11,0.16)' : 'rgba(2,132,199,0.14)';
    ldCtx.fillRect(x, y, w, h);
    ldCtx.strokeStyle = color;
    ldCtx.lineWidth = 3;
    ldCtx.strokeRect(x, y, w, h);
  });

  // Official circular seal stamp
  ldCtx.strokeStyle = '#991b1b';
  ldCtx.lineWidth = 4;
  ldCtx.beginPath();
  ldCtx.arc(410, 560, 44, 0, Math.PI * 2);
  ldCtx.stroke();
  ldCtx.fillStyle = '#991b1b';
  ldCtx.font = '700 14px monospace';
  ldCtx.textAlign = 'center';
  ldCtx.fillText('VERIFIED', 410, 565);
  ldCtx.textAlign = 'left';
  const legalDocMap = configureTexture(ldCanvas, true, aniso);

  // 6. Extracted Structured Clause / JSON Card
  const [ccCanvas, ccCtx] = makeCanvas(512, 220);
  ccCtx.fillStyle = '#0f172a';
  ccCtx.fillRect(0, 0, 512, 220);
  ccCtx.strokeStyle = '#f59e0b';
  ccCtx.lineWidth = 5;
  ccCtx.strokeRect(6, 6, 500, 208);
  ccCtx.fillStyle = '#f59e0b';
  ccCtx.font = '700 22px monospace';
  ccCtx.fillText('GENKIT · DOC INSIGHT', 28, 48);
  ccCtx.fillStyle = '#38bdf8';
  ccCtx.font = '600 22px monospace';
  ccCtx.fillText('tool: "Lawyer Locator"', 28, 98);
  ccCtx.fillStyle = '#e2e8f0';
  ccCtx.fillText('stack: "Next.js+Firebase"', 28, 138);
  ccCtx.fillStyle = '#10b981';
  ccCtx.fillText('gain: "+60% accuracy"', 28, 178);
  const clauseCardMap = configureTexture(ccCanvas, true, aniso);

  // 7. End-to-End Data Professional Lifecycle Textures (5 stages + EDA/Deploy screens + Retrain Loop)
  const makeLifecyclePlate = (
    stepLabel: string,
    title: string,
    tags: string,
    accent: string,
    bg: string
  ): THREE.CanvasTexture => {
    const [canvas, ctx] = makeCanvas(640, 152);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 152);

    // Subtle crisp grid texture
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 40; x < 640; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 152);
      ctx.stroke();
    }

    // Thick left accent rail & outer border
    ctx.fillStyle = accent;
    ctx.fillRect(10, 14, 10, 124);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 632, 144);

    // Step eyebrow
    ctx.fillStyle = accent;
    ctx.font = '700 22px monospace';
    ctx.fillText(stepLabel, 36, 52);

    // Bold title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px sans-serif';
    ctx.fillText(title, 36, 108);

    // Right-aligned tool tag strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(424, 24, 194, 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(424, 24, 194, 40);
    ctx.fillStyle = accent;
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tags, 521, 50);
    ctx.textAlign = 'left';

    // Thin bottom progress indicator bar (proportional feel)
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(424, 96, 194, 8);
    ctx.fillStyle = accent;
    const stepNum = parseInt(stepLabel.slice(0, 2), 10) || 1;
    ctx.fillRect(424, 96, Math.round((194 * stepNum) / 5), 8);

    return configureTexture(canvas, true, aniso);
  };

  const stageIngestMap = makeLifecyclePlate('01 · COLLECT', 'RAW DATA', 'SQL · API · CSV', '#f59e0b', '#1a140e');
  const stageCleanMap = makeLifecyclePlate('02 · ENGINEER', 'CLEAN & ETL', 'PY · SPARK', '#38bdf8', '#0e1721');
  const stageAnalyzeMap = makeLifecyclePlate('03 · ANALYZE', 'EDA & FEATURES', 'STATS · BI', '#2dd4bf', '#0d1c1b');
  const stageModelMap = makeLifecyclePlate('04 · BUILD AI', 'ML & GENAI', 'ML · LLM · RAG', '#fbbf24', '#1a160c');
  const stageDeployMap = makeLifecyclePlate('05 · DELIVER', 'SHIP & MONITOR', 'MLOPS · DRIFT', '#34d399', '#0d1d17');

  // 7b. Mini EDA Scatter & Histogram Console Screen (Stage 03)
  const [edaCanvas, edaCtx] = makeCanvas(512, 288);
  edaCtx.fillStyle = '#09111a';
  edaCtx.fillRect(0, 0, 512, 288);
  edaCtx.fillStyle = '#101f30';
  edaCtx.fillRect(0, 0, 512, 42);
  edaCtx.fillStyle = '#2dd4bf';
  edaCtx.font = '700 18px monospace';
  edaCtx.fillText('EDA · CORRELATION & FEATURES', 18, 28);

  // Scatter plot frame (left)
  edaCtx.fillStyle = '#0d1826';
  edaCtx.fillRect(18, 56, 236, 206);
  edaCtx.strokeStyle = 'rgba(45,212,191,0.3)';
  edaCtx.lineWidth = 2;
  edaCtx.strokeRect(18, 56, 236, 206);
  // Subtle grid
  edaCtx.strokeStyle = 'rgba(148,163,184,0.14)';
  edaCtx.lineWidth = 1;
  for (let g = 1; g < 4; g++) {
    const gy = 56 + g * 51;
    edaCtx.beginPath();
    edaCtx.moveTo(18, gy);
    edaCtx.lineTo(254, gy);
    edaCtx.stroke();
  }
  // Regression trend line
  edaCtx.strokeStyle = '#f59e0b';
  edaCtx.lineWidth = 3;
  edaCtx.beginPath();
  edaCtx.moveTo(34, 236);
  edaCtx.lineTo(238, 82);
  edaCtx.stroke();
  // Scatter dots
  const randEda = seededRandom(77);
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const sx = 34 + t * 204 + (randEda() - 0.5) * 20;
    const sy = 236 - t * 154 + (randEda() - 0.5) * 44;
    edaCtx.fillStyle = i % 3 === 0 ? '#38bdf8' : '#2dd4bf';
    edaCtx.beginPath();
    edaCtx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    edaCtx.fill();
  }

  // Right histogram panel
  edaCtx.fillStyle = '#0d1826';
  edaCtx.fillRect(270, 56, 224, 206);
  edaCtx.strokeStyle = 'rgba(56,189,248,0.3)';
  edaCtx.lineWidth = 2;
  edaCtx.strokeRect(270, 56, 224, 206);
  const histHeights = [30, 58, 92, 134, 148, 118, 76, 42];
  histHeights.forEach((h, i) => {
    const bx = 286 + i * 24;
    edaCtx.fillStyle = i === 4 ? '#f59e0b' : '#38bdf8';
    edaCtx.fillRect(bx, 240 - h, 18, h);
  });
  // Bell curve overlay
  edaCtx.strokeStyle = '#fbbf24';
  edaCtx.lineWidth = 3;
  edaCtx.beginPath();
  histHeights.forEach((h, i) => {
    const cx = 295 + i * 24;
    const cy = 232 - h;
    if (i === 0) edaCtx.moveTo(cx, cy);
    else edaCtx.lineTo(cx, cy);
  });
  edaCtx.stroke();
  edaCtx.fillStyle = '#e2e8f0';
  edaCtx.font = '700 15px monospace';
  edaCtx.fillText('R2 = 0.89', 286, 82);
  edaCtx.strokeStyle = '#2dd4bf';
  edaCtx.lineWidth = 4;
  edaCtx.strokeRect(2, 2, 508, 284);
  const edaMiniScreenMap = configureTexture(edaCanvas, true, aniso);

  // 7c. Mini Deploy & Drift Monitor Screen (Stage 05)
  const [dmCanvas, dmCtx] = makeCanvas(512, 256);
  dmCtx.fillStyle = '#07120f';
  dmCtx.fillRect(0, 0, 512, 256);
  dmCtx.fillStyle = '#0f2620';
  dmCtx.fillRect(0, 0, 512, 46);
  dmCtx.fillStyle = '#34d399';
  dmCtx.beginPath();
  dmCtx.arc(24, 23, 7, 0, Math.PI * 2);
  dmCtx.fill();
  dmCtx.fillStyle = '#f8fafc';
  dmCtx.font = '800 19px monospace';
  dmCtx.fillText('PROD API · MONITOR', 42, 30);
  dmCtx.fillStyle = '#34d399';
  dmCtx.textAlign = 'right';
  dmCtx.fillText('99.98% OK', 494, 30);
  dmCtx.textAlign = 'left';

  // Live metrics row
  const mCards: Array<[string, string, string]> = [
    ['VAL F1', '0.94', '#34d399'],
    ['LATENCY', '42ms', '#38bdf8'],
    ['DRIFT', 'LOW', '#fbbf24'],
  ];
  mCards.forEach(([lbl, val, col], idx) => {
    const mx = 16 + idx * 162;
    dmCtx.fillStyle = '#0d201b';
    dmCtx.fillRect(mx, 60, 152, 66);
    dmCtx.fillStyle = col;
    dmCtx.fillRect(mx, 60, 152, 4);
    dmCtx.fillStyle = '#94a3b8';
    dmCtx.font = '700 13px monospace';
    dmCtx.fillText(lbl, mx + 12, 84);
    dmCtx.fillStyle = '#f8fafc';
    dmCtx.font = '800 28px monospace';
    dmCtx.fillText(val, mx + 12, 114);
  });

  // Live smooth KPI trend line
  dmCtx.fillStyle = '#0d201b';
  dmCtx.fillRect(16, 140, 480, 96);
  dmCtx.strokeStyle = 'rgba(52,211,153,0.22)';
  dmCtx.lineWidth = 1.5;
  dmCtx.strokeRect(16, 140, 480, 96);
  const trendPts = [212, 204, 198, 202, 186, 178, 182, 166, 162, 156];
  dmCtx.strokeStyle = '#34d399';
  dmCtx.lineWidth = 4;
  dmCtx.beginPath();
  trendPts.forEach((py, i) => {
    const px = 34 + i * 48;
    if (i === 0) dmCtx.moveTo(px, py);
    else dmCtx.lineTo(px, py);
  });
  dmCtx.stroke();
  trendPts.forEach((py, i) => {
    const px = 34 + i * 48;
    dmCtx.fillStyle = i === trendPts.length - 1 ? '#fbbf24' : '#34d399';
    dmCtx.beginPath();
    dmCtx.arc(px, py, i === trendPts.length - 1 ? 6 : 4, 0, Math.PI * 2);
    dmCtx.fill();
  });
  dmCtx.strokeStyle = '#34d399';
  dmCtx.lineWidth = 4;
  dmCtx.strokeRect(2, 2, 508, 252);
  const deployMiniScreenMap = configureTexture(dmCanvas, true, aniso);

  // 7d. Vertical Retrain / Feedback Loop Badge
  const [fbCanvas, fbCtx] = makeCanvas(256, 96);
  fbCtx.fillStyle = '#0f172a';
  fbCtx.fillRect(0, 0, 256, 96);
  fbCtx.strokeStyle = '#34d399';
  fbCtx.lineWidth = 4;
  fbCtx.strokeRect(4, 4, 248, 88);
  fbCtx.fillStyle = '#34d399';
  fbCtx.font = '800 22px monospace';
  fbCtx.textAlign = 'center';
  fbCtx.fillText('FEEDBACK', 128, 42);
  fbCtx.fillStyle = '#e2e8f0';
  fbCtx.font = '700 18px monospace';
  fbCtx.fillText('↻ RETRAIN', 128, 72);
  fbCtx.textAlign = 'left';
  const feedbackLoopMap = configureTexture(fbCanvas, true, aniso);

  // 8. Career Trajectory Step Plates
  const stepInternMap = makeLabelPlate('JUN–SEP 2025 · SKYQUEST', 'SDE INTERN (AI)', '#38bdf8', '#11161f', aniso);
  const stepAssociateMap = makeLabelPlate('SEP 2025 · v4c.ai', 'ASSOCIATE DS', '#f59e0b', '#181512', aniso);
  const stepScientistMap = makeLabelPlate('SEP 2026 · PROMOTED', 'DATA SCIENTIST', '#facc15', '#1d1a10', aniso);

  // 9. Contact 3D Message Relay Textures (Sender phone + Recipient phone + Tags)
  const drawChatBubble = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  };

  // 9a. Left Phone Screen — YOU (Sender Composer)
  const [spCanvas, spCtx] = makeCanvas(384, 640);
  spCtx.fillStyle = '#0d121a';
  spCtx.fillRect(0, 0, 384, 640);
  // Top status/header bar
  spCtx.fillStyle = '#151d29';
  spCtx.fillRect(0, 0, 384, 86);
  spCtx.fillStyle = '#f59e0b';
  spCtx.beginPath();
  spCtx.arc(46, 48, 18, 0, Math.PI * 2);
  spCtx.fill();
  spCtx.fillStyle = '#0f172a';
  spCtx.font = '800 18px sans-serif';
  spCtx.textAlign = 'center';
  spCtx.fillText('U', 46, 54);
  spCtx.textAlign = 'left';
  spCtx.fillStyle = '#f8fafc';
  spCtx.font = '800 24px sans-serif';
  spCtx.fillText('YOU', 78, 46);
  spCtx.fillStyle = '#f59e0b';
  spCtx.font = '700 15px monospace';
  spCtx.fillText('NEW MESSAGE', 78, 68);

  // Subtle outgoing chat bubbles
  drawChatBubble(spCtx, 28, 118, 256, 86, 18, '#1a2333', 'rgba(148,163,184,0.22)');
  spCtx.fillStyle = '#e2e8f0';
  spCtx.font = '700 20px sans-serif';
  spCtx.fillText('Hey Abhisek!', 50, 154);
  spCtx.fillStyle = '#94a3b8';
  spCtx.font = '600 17px sans-serif';
  spCtx.fillText('Got an idea for AI...', 50, 184);

  drawChatBubble(spCtx, 68, 228, 288, 108, 18, '#d97706');
  spCtx.fillStyle = '#0f172a';
  spCtx.font = '800 22px sans-serif';
  spCtx.fillText("Let's build", 94, 272);
  spCtx.fillText('something cool!', 94, 304);

  // Draft note preview panel
  drawChatBubble(spCtx, 28, 366, 328, 128, 16, '#141c28', 'rgba(245,158,11,0.45)');
  spCtx.fillStyle = '#fbbf24';
  spCtx.font = '700 15px monospace';
  spCtx.fillText('SUBJECT · ROLE / COLLAB', 48, 400);
  spCtx.fillStyle = '#cbd5e1';
  spCtx.fillRect(48, 422, 232, 10);
  spCtx.fillRect(48, 446, 178, 10);
  spCtx.fillStyle = '#f59e0b';
  spCtx.fillRect(48, 470, 88, 6);

  // Bottom glowing Send button bar
  drawChatBubble(spCtx, 28, 526, 328, 76, 38, '#f59e0b');
  spCtx.fillStyle = '#111827';
  spCtx.font = '800 26px sans-serif';
  spCtx.textAlign = 'center';
  spCtx.fillText('SEND MESSAGE →', 192, 573);
  spCtx.textAlign = 'left';

  // Subtle screen bezel line
  spCtx.strokeStyle = 'rgba(245,158,11,0.55)';
  spCtx.lineWidth = 4;
  spCtx.strokeRect(2, 2, 380, 636);
  const senderPhoneScreenMap = configureTexture(spCanvas, true, aniso);

  // 9b. Right Phone Screen — ABHISEK (Recipient Live Reply)
  const [rpCanvas, rpCtx] = makeCanvas(384, 640);
  rpCtx.fillStyle = '#0a1412';
  rpCtx.fillRect(0, 0, 384, 640);
  rpCtx.fillStyle = '#102420';
  rpCtx.fillRect(0, 0, 384, 86);
  rpCtx.fillStyle = '#10b981';
  rpCtx.beginPath();
  rpCtx.arc(46, 48, 18, 0, Math.PI * 2);
  rpCtx.fill();
  rpCtx.fillStyle = '#071412';
  rpCtx.font = '800 17px sans-serif';
  rpCtx.textAlign = 'center';
  rpCtx.fillText('AN', 46, 54);
  rpCtx.textAlign = 'left';
  rpCtx.fillStyle = '#f8fafc';
  rpCtx.font = '800 22px sans-serif';
  rpCtx.fillText('ABHISEK', 78, 45);
  rpCtx.fillStyle = '#34d399';
  rpCtx.font = '700 14px monospace';
  rpCtx.fillText('● PUNE, INDIA', 78, 68);

  // Incoming message notification bubble
  drawChatBubble(rpCtx, 28, 120, 294, 98, 18, '#132622', 'rgba(245,158,11,0.5)');
  rpCtx.fillStyle = '#fbbf24';
  rpCtx.font = '700 15px monospace';
  rpCtx.fillText('INCOMING NOTE', 50, 152);
  rpCtx.fillStyle = '#f8fafc';
  rpCtx.font = '700 21px sans-serif';
  rpCtx.fillText("Let's build together!", 50, 188);

  // Emerald outgoing reply bubble
  drawChatBubble(rpCtx, 74, 246, 282, 108, 18, '#10b981');
  rpCtx.fillStyle = '#052019';
  rpCtx.font = '800 22px sans-serif';
  rpCtx.fillText('Sounds awesome!', 100, 290);
  rpCtx.fillText("Let's connect →", 100, 322);

  // Typing / Status pills
  drawChatBubble(rpCtx, 28, 386, 328, 108, 16, '#0f201c', 'rgba(52,211,153,0.35)');
  rpCtx.fillStyle = '#34d399';
  rpCtx.font = '700 15px monospace';
  rpCtx.fillText('CONNECTED · DIRECT', 50, 420);
  rpCtx.fillStyle = '#e2e8f0';
  rpCtx.font = '600 18px sans-serif';
  rpCtx.fillText('Fast reply via Email', 50, 452);
  rpCtx.fillStyle = '#94a3b8';
  rpCtx.font = '600 16px monospace';
  rpCtx.fillText('abhisek7264@gmail.com', 50, 478);

  // Bottom quick action badge
  drawChatBubble(rpCtx, 28, 526, 328, 76, 38, '#133029', '#10b981');
  rpCtx.fillStyle = '#34d399';
  rpCtx.font = '800 23px monospace';
  rpCtx.textAlign = 'center';
  rpCtx.fillText('✓ MESSAGE READY', 192, 572);
  rpCtx.textAlign = 'left';

  rpCtx.strokeStyle = 'rgba(16,185,129,0.58)';
  rpCtx.lineWidth = 4;
  rpCtx.strokeRect(2, 2, 380, 636);
  const receiverPhoneScreenMap = configureTexture(rpCanvas, true, aniso);

  // 9c. Pedestal micro-nameplates
  const makeMiniTag = (label: string, accent: string, bg: string): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(256, 76);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 76);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 70);
    ctx.fillStyle = accent;
    ctx.font = '800 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, 47);
    ctx.textAlign = 'left';
    return configureTexture(c, true, aniso);
  };
  const contactTagYouMap = makeMiniTag('YOU · SEND', '#f59e0b', '#17130d');
  const contactTagAbhisekMap = makeMiniTag('ABHISEK · IN', '#34d399', '#0b1814');

  // 10. Soft Radial Contact Shadow Disc
  const [csCanvas, csCtx] = makeCanvas(256, 256);
  const csGrad = csCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
  csGrad.addColorStop(0.5, 'rgba(0,0,0,0.2)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0.0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = configureTexture(csCanvas, false, 1, 1, 1);

  // 11. Sleek Brushed Ceramic Robot Armor Panel Texture (micro seams, subtle hex vent accents, satin sheen)
  const [raCanvas, raCtx] = makeCanvas(512, 512);
  raCtx.fillStyle = '#e4e8ef';
  raCtx.fillRect(0, 0, 512, 512);

  // Subtle horizontal brushed ceramic micro-grain
  const randArmor = seededRandom(404);
  for (let y = 0; y < 512; y += 2) {
    const alpha = 0.015 + randArmor() * 0.025;
    raCtx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(30,40,56,${alpha})`;
    raCtx.fillRect(0, y, 512, 1);
  }

  // Crisp industrial panel seam lines & chamfered tech grooves
  raCtx.strokeStyle = 'rgba(30, 38, 52, 0.24)';
  raCtx.lineWidth = 3;
  raCtx.strokeRect(20, 20, 472, 472);

  raCtx.strokeStyle = 'rgba(22, 30, 44, 0.34)';
  raCtx.lineWidth = 2;
  raCtx.beginPath();
  raCtx.moveTo(20, 148);
  raCtx.lineTo(132, 148);
  raCtx.lineTo(164, 180);
  raCtx.lineTo(348, 180);
  raCtx.lineTo(380, 148);
  raCtx.lineTo(492, 148);
  raCtx.stroke();

  raCtx.beginPath();
  raCtx.moveTo(20, 392);
  raCtx.lineTo(492, 392);
  raCtx.moveTo(256, 20);
  raCtx.lineTo(256, 98);
  raCtx.stroke();

  // Subtle precision fastener rivets at panel corners
  const rivets: Array<[number, number]> = [
    [40, 40],
    [472, 40],
    [40, 472],
    [472, 472],
    [40, 372],
    [472, 372],
  ];
  for (const [rx, ry] of rivets) {
    raCtx.fillStyle = 'rgba(42, 52, 68, 0.42)';
    raCtx.beginPath();
    raCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    raCtx.fill();
    raCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    raCtx.beginPath();
    raCtx.arc(rx - 1, ry - 1, 2, 0, Math.PI * 2);
    raCtx.fill();
  }

  // Subtle amber racing stripe detail along bottom armor edge
  raCtx.fillStyle = 'rgba(245, 158, 11, 0.55)';
  raCtx.fillRect(192, 404, 128, 7);

  const robotArmorMap = configureTexture(raCanvas, true, aniso);

  return {
    brushedMetalMap,
    brushedMetalBump,
    anodizedBump,
    neuralRingMap,
    folderFrontMap,
    dataFileSheetMap,
    websiteScreenMap,
    dashboardScreenMap,
    legalDocMap,
    clauseCardMap,
    stageIngestMap,
    stageCleanMap,
    stageAnalyzeMap,
    stageModelMap,
    stageDeployMap,
    edaMiniScreenMap,
    deployMiniScreenMap,
    feedbackLoopMap,
    stepInternMap,
    stepAssociateMap,
    stepScientistMap,
    senderPhoneScreenMap,
    receiverPhoneScreenMap,
    contactTagYouMap,
    contactTagAbhisekMap,
    contactShadowMap,
    robotArmorMap,
    dispose: () => {
      [
        brushedMetalMap,
        brushedMetalBump,
        anodizedBump,
        neuralRingMap,
        folderFrontMap,
        dataFileSheetMap,
        websiteScreenMap,
        dashboardScreenMap,
        legalDocMap,
        clauseCardMap,
        stageIngestMap,
        stageCleanMap,
        stageAnalyzeMap,
        stageModelMap,
        stageDeployMap,
        edaMiniScreenMap,
        deployMiniScreenMap,
        feedbackLoopMap,
        stepInternMap,
        stepAssociateMap,
        stepScientistMap,
        senderPhoneScreenMap,
        receiverPhoneScreenMap,
        contactTagYouMap,
        contactTagAbhisekMap,
        contactShadowMap,
        robotArmorMap,
      ].forEach((t) => t.dispose());
    },
  };
}
