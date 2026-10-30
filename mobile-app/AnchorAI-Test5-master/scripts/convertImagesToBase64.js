/**
 * convertImagesToBase64.js
 *
 * Run this from your project root:
 *   node scripts/convertImagesToBase64.js
 *
 * What it does:
 *   - Reads each evacuation center image from assets/images/
 *   - Converts it to a base64 data URI string
 *   - Rewrites data/evacuationCenters.ts with base64 strings
 *     instead of require() calls
 */

const fs = require("fs");
const path = require("path");

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const IMAGES_DIR = path.join(__dirname, "..", "assets", "images");
const OUTPUT_FILE = path.join(__dirname, "..", "data", "evacuationCenters.ts");
// ─────────────────────────────────────────────────────────────────────────────

// Map of filename → base64 data URI
const imageMap = {};

// Only convert the center images (skip app icons, splash, etc.)
const CENTER_IMAGES = [
  "Bagong Buhay I.png",
  "Bagong Buhay II.png",
  "Bagong Buhay III.png",
  "Citrus.png",
  "Citrus Court.png",
  "Fatima I.png",
  "Fatima II.png",
  "Fatima II Court.png",
  "Fatima III.png",
  "Fatima IV.png",
  "Fatima V.png",
  "Lawang Pari.png",
  "Minuyan I.png",
  "Minuyan II-A.png",
  "Minuyan III.png",
  "Minuyan IV.png",
  "Minuyan Proper.png",
  "San Martin De Porres.png",
  "San Martin De Porres Court.png",
  "San Martin II.png",
  "San Martin II Court.png",
  "San Martin III.png",
  "San Pedro.png",
  "San Rafael II replace.png",
  "San Rafael IV.png",
  "San Rafael V.png",
  "Sapang Palay Proper.png",
  "Sta. Cruz I.png",
  "Sta. Cruz II.png",
  "Sta. Cruz III.png",
  "Sta. Cruz III School.png",
  "Sta. Cruz IV basketball court.png",
  "Sta. Cruz V.png",
  "Sta. Cruz V Court.png",
  "Sto. Niño II.png",
  "Muzon Evacuation Center.png",
  "Tungkong Mangga Evacuation Center.png",
  "Tungkong Mangga Barangay Hall.png",
  "Muzon Proper Barangay Hall.png",
  "Muzon South Barangay Hall.png",
];

console.log("🔄 Converting images to base64...\n");

for (const filename of CENTER_IMAGES) {
  const filePath = path.join(IMAGES_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`⚠️  File not found, skipping: ${filename}`);
    continue;
  }
  const buffer = fs.readFileSync(filePath);
  const base64 = buffer.toString("base64");
  imageMap[filename] = `data:image/png;base64,${base64}`;
  const kb = Math.round(buffer.length / 1024);
  const b64kb = Math.round(base64.length / 1024);
  console.log(`✅ ${filename} (${kb} KB → ${b64kb} KB base64)`);
}

console.log("\n📝 Reading evacuationCenters.ts...");
let content = fs.readFileSync(OUTPUT_FILE, "utf8");

// ─── Update interface: image: any → image: string ────────────────────────────
content = content.replace(/image:\s*any;/, "image: string;");
console.log("✅ Updated interface: image: any → image: string");

// ─── Replace each require() with its base64 string ───────────────────────────
let replacedCount = 0;
for (const [filename, dataUri] of Object.entries(imageMap)) {
  // Escape special regex chars in filename
  const escapedName = filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const requirePattern = new RegExp(
    `require\\(['"]@/assets/images/${escapedName}['"]\\)`,
    "g",
  );
  const before = content;
  // Wrap in backtick string to handle the long base64 safely
  content = content.replace(requirePattern, `\`${dataUri}\``);
  if (content !== before) {
    replacedCount++;
  }
}

console.log(`✅ Replaced ${replacedCount} require() calls with base64 strings`);

// ─── Write output ─────────────────────────────────────────────────────────────
fs.writeFileSync(OUTPUT_FILE, content, "utf8");
console.log(`\n🎉 Done! evacuationCenters.ts has been updated.`);
console.log(`📁 Output: ${OUTPUT_FILE}`);
console.log(
  "\n⚠️  NOTE: Your evacuationCenters.ts file will be much larger now.",
);
console.log(
  "   This is expected — all images are now embedded as base64 strings.",
);
console.log("   The images will always work in both Expo Go and EAS builds.\n");
