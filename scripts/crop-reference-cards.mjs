#!/usr/bin/env node
/**
 * Crops individual cards from multi-card reference scan images in Images/*.webp.
 *
 * Strategy: Detects card boundaries via colour discontinuity — specifically, a
 * regular grid of high-contrast edges (dark gaps between cards on a light or
 * dark background). Falls back to uniform grid slicing when edge detection
 * yields no sensible result.
 *
 * Output: public/cards/reference/<category>/<index>.webp
 *
 * Usage:
 *   node scripts/crop-reference-cards.mjs [--dry-run] [--input=Images/foo.webp]
 *
 * The output directory is gitignored (rights + file size). See .gitignore.
 *
 * Environment:
 *   CARD_COLS=N  — override detected column count
 *   CARD_ROWS=N  — override detected row count
 */

import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname, basename, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const DRY_RUN = process.argv.includes('--dry-run');
const inputArg = process.argv.find(a => a.startsWith('--input='));
const OVERRIDE_COLS = process.env.CARD_COLS ? parseInt(process.env.CARD_COLS) : null;
const OVERRIDE_ROWS = process.env.CARD_ROWS ? parseInt(process.env.CARD_ROWS) : null;

const IMAGES_DIR = join(ROOT, 'Images');
const OUT_BASE = join(ROOT, 'public', 'cards', 'reference');

// Known sheet categories based on filename hints
const CATEGORY_MAP = {
  'action_plot':         'plot',
  'basegame_characters': 'characters',
  'cardback':            'backs',
  'optional_characters_1': 'optional-1',
  'optional_characters_2': 'optional-2',
  'rogue_messenger':     'optional-misc',
  'succes_fail':         'quest',
  'vote_buttons':        'vote',
};

function categoryFromFilename(filename) {
  const lower = filename.toLowerCase().replace(/[^a-z0-9]/g, '_');
  for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(key)) return cat;
  }
  return basename(filename, extname(filename)).toLowerCase().replace(/\s+/g, '-');
}

/**
 * Builds a 1-D projection (sum of absolute pixel differences across rows or cols)
 * from a raw greyscale buffer. Returns array of length width or height.
 */
function buildProjection(grayBuf, width, height, axis) {
  const proj = new Float32Array(axis === 'x' ? width : height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width - 1; x++) {
      const diff = Math.abs(grayBuf[y * width + x] - grayBuf[y * width + x + 1]);
      if (axis === 'x') proj[x] += diff;
    }
  }
  if (axis === 'y') {
    for (let y = 0; y < height - 1; y++) {
      for (let x = 0; x < width; x++) {
        proj[y] += Math.abs(grayBuf[y * width + x] - grayBuf[(y + 1) * width + x]);
      }
    }
  }
  return proj;
}

/**
 * Finds n-1 valley positions (local minima below threshold) that divide the
 * projection into n roughly equal segments. Falls back to uniform division.
 */
function findDividers(proj, n, length) {
  if (n <= 1) return [];

  // Smoothed average for threshold
  const mean = proj.reduce((a, b) => a + b, 0) / proj.length;
  const threshold = mean * 0.5;

  // Find candidate valleys (below threshold)
  const valleys = [];
  const minGap = Math.floor(length / (n * 2));
  for (let i = minGap; i < length - minGap; i++) {
    if (proj[i] < threshold) {
      // Local minimum in a window
      let isMin = true;
      const w = Math.min(20, minGap);
      for (let j = Math.max(0, i - w); j <= Math.min(length - 1, i + w); j++) {
        if (proj[j] < proj[i]) { isMin = false; break; }
      }
      if (isMin) valleys.push(i);
    }
  }

  // If we have enough valleys, pick n-1 evenly spaced
  if (valleys.length >= n - 1) {
    const step = Math.floor(valleys.length / (n - 1));
    const selected = [];
    for (let i = 0; i < n - 1; i++) {
      selected.push(valleys[Math.min(i * step, valleys.length - 1)]);
    }
    return selected.sort((a, b) => a - b);
  }

  // Fallback: uniform division
  const dividers = [];
  for (let i = 1; i < n; i++) {
    dividers.push(Math.floor((length / n) * i));
  }
  return dividers;
}

/**
 * Given dividers [d1, d2, ...] and total length, returns array of {start, size} segments.
 */
function segmentsFrom(dividers, total, padding = 2) {
  const bounds = [0, ...dividers, total];
  const segs = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const start = Math.min(bounds[i] + padding, total - 1);
    const end = Math.max(bounds[i + 1] - padding, start + 1);
    segs.push({ start, size: end - start });
  }
  return segs;
}

async function processImage(imagePath, category) {
  const outDir = join(OUT_BASE, category);

  const img = sharp(imagePath);
  const meta = await img.metadata();
  const { width, height } = meta;

  console.log(`\nProcessing: ${basename(imagePath)} (${width}×${height}) → category: ${category}`);

  // Convert to greyscale raw buffer for projection analysis
  const { data: grayBuf } = await img
    .clone()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Determine grid size
  const cols = OVERRIDE_COLS ?? guessGridCount(grayBuf, width, height, 'x');
  const rows = OVERRIDE_ROWS ?? guessGridCount(grayBuf, width, height, 'y');

  console.log(`  Grid: ${cols} cols × ${rows} rows = ${cols * rows} cards`);

  if (DRY_RUN) {
    console.log(`  [dry-run] Would write ${cols * rows} WebP files to ${outDir}`);
    return;
  }

  mkdirSync(outDir, { recursive: true });

  const xProj = buildProjection(grayBuf, width, height, 'x');
  const yProj = buildProjection(grayBuf, width, height, 'y');

  const xDividers = findDividers(xProj, cols, width);
  const yDividers = findDividers(yProj, rows, height);

  const xSegs = segmentsFrom(xDividers, width);
  const ySegs = segmentsFrom(yDividers, height);

  let index = 0;
  for (let row = 0; row < ySegs.length; row++) {
    for (let col = 0; col < xSegs.length; col++) {
      const { start: left, size: w } = xSegs[col];
      const { start: top, size: h } = ySegs[row];

      const outPath = join(outDir, `${String(index).padStart(2, '0')}.webp`);

      await sharp(imagePath)
        .extract({ left, top, width: w, height: h })
        .webp({ quality: 85 })
        .toFile(outPath);

      console.log(`  Wrote ${outPath} (crop: ${left},${top} ${w}×${h})`);
      index++;
    }
  }
}

/**
 * Guesses the number of cards along an axis by finding peaks in the
 * inter-pixel discontinuity projection.
 */
function guessGridCount(grayBuf, width, height, axis) {
  const proj = buildProjection(grayBuf, width, height, axis);
  const length = axis === 'x' ? width : height;

  // Smooth the projection (moving average over ~2% of length)
  const winSize = Math.max(3, Math.floor(length * 0.02));
  const smoothed = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    let sum = 0, count = 0;
    for (let j = Math.max(0, i - winSize); j <= Math.min(length - 1, i + winSize); j++) {
      sum += proj[j]; count++;
    }
    smoothed[i] = sum / count;
  }

  // Count peaks above 70th percentile
  const sorted = [...smoothed].sort((a, b) => b - a);
  const p70 = sorted[Math.floor(sorted.length * 0.3)];

  // Find local maxima above threshold, spaced by at least 5% of length
  const peaks = [];
  const minPeakGap = Math.floor(length * 0.05);
  for (let i = 1; i < length - 1; i++) {
    if (smoothed[i] > p70 && smoothed[i] >= smoothed[i - 1] && smoothed[i] >= smoothed[i + 1]) {
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minPeakGap) {
        peaks.push(i);
      }
    }
  }

  // Grid count = peaks + 1, clamped to 1–8
  const count = Math.max(1, Math.min(8, peaks.length + 1));
  return count;
}

async function main() {
  let images;
  if (inputArg) {
    const p = inputArg.split('=')[1];
    images = [join(ROOT, p)];
  } else {
    images = readdirSync(IMAGES_DIR)
      .filter(f => /\.(webp|jpg|jpeg|png)$/i.test(f))
      .map(f => join(IMAGES_DIR, f));
  }

  if (images.length === 0) {
    console.log('No images found in Images/. Exiting.');
    process.exit(0);
  }

  for (const imgPath of images) {
    const filename = basename(imgPath);
    const category = categoryFromFilename(filename);
    try {
      await processImage(imgPath, category);
    } catch (err) {
      console.error(`Error processing ${filename}:`, err.message);
    }
  }

  console.log(`\n${DRY_RUN ? '[dry-run] ' : ''}Done.`);
}

main();
