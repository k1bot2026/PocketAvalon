#!/usr/bin/env node
/**
 * Tier-2 AI portrait generation for PocketAvalon roles.
 *
 * Sends per-role prompts to a configurable image-generation provider and
 * writes outputs to public/cards/portraits/<slug>.png (or .webp).
 * Skips gracefully when no provider is configured.
 *
 * Supported providers (set IMAGE_PROVIDER env var):
 *   vertex  — Google Vertex AI Imagen (default when IMAGE_API_KEY set)
 *   openai  — OpenAI DALL-E 3
 *   stub    — Writes a placeholder text file; useful for CI dry-runs
 *
 * Required env vars (provider-dependent):
 *   IMAGE_API_KEY          — API key or service-account JSON path
 *   IMAGE_PROJECT_ID       — GCP project ID (vertex only)
 *   IMAGE_LOCATION         — GCP region, default us-central1 (vertex only)
 *   IMAGE_PROVIDER         — provider name (default: vertex if key present)
 *
 * Optional:
 *   IMAGE_SIZE             — output size, default "1024x1024"
 *   IMAGE_FORMAT           — "png" or "webp", default "png"
 *   ROLES                  — comma-separated slugs to generate (default: all)
 *   OVERWRITE              — "1" to regenerate even if file exists
 *
 * Usage:
 *   node scripts/generate-portraits.mjs [--dry-run] [--role=merlin]
 *
 * Human review is required before merging any generated portrait.
 * See docs/checklists/portrait-review.md.
 */

import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'public', 'cards', 'portraits');

const DRY_RUN = process.argv.includes('--dry-run');
const roleArg = process.argv.find(a => a.startsWith('--role='));
const OVERWRITE = process.env.OVERWRITE === '1';
const IMAGE_SIZE = process.env.IMAGE_SIZE ?? '1024x1024';
const IMAGE_FORMAT = process.env.IMAGE_FORMAT ?? 'png';

// ── Art language shared preamble ──────────────────────────────────────────────
const ART_PREAMBLE = `
Cubist geometric medieval fantasy portrait, flat angular planes, limited palette.
Colors: gold (#D4A843), crimson (#A93431), teal (#468E8E), midnight blue (#0B1A2E), cream (#F3E6C8).
Style: bold geometric facets, no photorealism, hard edges, ornate medieval heraldry.
Format: portrait orientation (3:4 aspect ratio), subject centered in frame.
`.trim();

// ── Per-role prompt definitions ───────────────────────────────────────────────
// Each entry:
//   slug     — matches public/cards/portraits/<slug>.svg
//   prompt   — role-specific scene description (appended to ART_PREAMBLE)
//   negPrompt — things to exclude (optional)

const ROLE_PROMPTS = [
  {
    slug: 'merlin',
    prompt: 'An ancient wizard in midnight blue robes with gold trim, long white beard, holding a glowing crystal staff. Allegiance: Good. Background: deep midnight blue with gold geometric lattice.',
    negPrompt: 'photorealistic, dark evil tones',
  },
  {
    slug: 'percival',
    prompt: 'A young knight in teal and gold plate armor, earnest expression, carrying a white shield with a teal cross. Allegiance: Good.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'assassin',
    prompt: 'A cloaked figure in midnight black with a crimson dagger, cold calculating eyes, shadows and angular planes. Allegiance: Evil.',
    negPrompt: 'photorealistic, gory',
  },
  {
    slug: 'morgana',
    prompt: 'A sorceress in crimson and black robes, silver crown, duplicitous half-smile that mirrors Merlin. Allegiance: Evil. Hint of gold in details.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'mordred',
    prompt: 'A dark knight in black plate armor with crimson visor, unknowable threat, no visible allegiance symbol. Hidden allegiance. Background: deep midnight.',
    negPrompt: 'photorealistic, obvious evil symbols',
  },
  {
    slug: 'oberon',
    prompt: 'An isolated figure in midnight blue cloak, teal accents, alone in shadow. Hidden even from evil allies. Background: deep midnight, teal highlights.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'cleric',
    prompt: 'A holy monk in cream and teal robes, tonsured head, raised thumb gesture, serene wisdom. Allegiance: Good. Gold halo fragment.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'lunatic',
    prompt: 'An unhinged jester in crimson and black motley, wild eyes, compelled to fail every quest. Allegiance: Evil.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'brute',
    prompt: 'A massive armored enforcer in black and crimson plate, blunt and unstoppable, limited intelligence. Allegiance: Evil.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'revealer',
    prompt: 'A sneering evil agent who will eventually unmask themselves, tattered crimson cloak half-open revealing a red sigil. Allegiance: Evil.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'trickster',
    prompt: 'A two-faced figure split down the middle, one side good teal and cream, one side evil crimson, pointing both ways. Allegiance: Evil trickster.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'troublemaker',
    prompt: 'A well-meaning good knight whose allegiance always comes out backwards, wearing good teal armor with a confused expression, compass pointing wrong way. Allegiance: Good but misleads.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'untrustworthy-servant',
    prompt: 'A loyal-looking servant in teal livery with a hidden crimson lining, knowing glance. Appears good but Merlin sees evil. Hidden allegiance.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'sorcerer',
    prompt: 'A teal-robed sorcerer studying two glowing orbs representing Merlin candidates, analytical gaze. Allegiance: Evil.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'lancelot-good',
    prompt: 'A noble knight in teal and gold armor, face open and proud, loyal. Allegiance: Good (for now). Dynamic pose.',
    negPrompt: 'photorealistic',
  },
  {
    slug: 'lancelot-evil',
    prompt: 'The same noble knight as Lancelot Good but with crimson replacing teal, conflicted expression, torn allegiance. Allegiance: Evil (swapped).',
    negPrompt: 'photorealistic',
  },
  // Loyal servant variants (6)
  ...Array.from({ length: 6 }, (_, i) => ({
    slug: `loyal-servant-${i + 1}`,
    prompt: `A faithful servant of Arthur in teal and gold livery, variant ${i + 1} of 6 — unique face and pose but same uniform. Allegiance: Good.`,
    negPrompt: 'photorealistic',
  })),
  // Minion variants (3)
  ...Array.from({ length: 3 }, (_, i) => ({
    slug: `minion-${i + 1}`,
    prompt: `A minion of Mordred in dark crimson and black, variant ${i + 1} of 3 — unique face and pose but same sinister uniform. Allegiance: Evil.`,
    negPrompt: 'photorealistic',
  })),
];

// ── Provider implementations ──────────────────────────────────────────────────

async function generateViaVertex(role, fullPrompt, negPrompt, outPath) {
  const projectId = process.env.IMAGE_PROJECT_ID;
  const location = process.env.IMAGE_LOCATION ?? 'us-central1';
  const apiKey = process.env.IMAGE_API_KEY;

  if (!projectId || !apiKey) {
    throw new Error('Vertex provider requires IMAGE_PROJECT_ID and IMAGE_API_KEY');
  }

  // Dynamic import — only needed when provider is actually used
  const { default: fetch } = await import('node-fetch').catch(() => {
    throw new Error('node-fetch not installed. Run: npm install --save-dev node-fetch');
  });

  const endpoint = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/imagegeneration:predict`;

  const body = JSON.stringify({
    instances: [{ prompt: fullPrompt, negativePrompt: negPrompt ?? '' }],
    parameters: {
      sampleCount: 1,
      aspectRatio: '3:4',
      outputMimeType: `image/${IMAGE_FORMAT}`,
    },
  });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vertex API error ${res.status}: ${text}`);
  }

  const json = await res.json();
  const b64 = json.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('Vertex response missing bytesBase64Encoded');

  writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

async function generateViaOpenAI(role, fullPrompt, _negPrompt, outPath) {
  const apiKey = process.env.IMAGE_API_KEY;
  if (!apiKey) throw new Error('OpenAI provider requires IMAGE_API_KEY');

  const { default: fetch } = await import('node-fetch').catch(() => {
    throw new Error('node-fetch not installed. Run: npm install --save-dev node-fetch');
  });

  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt: fullPrompt,
      n: 1,
      size: IMAGE_SIZE,
      response_format: 'b64_json',
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI API error ${res.status}: ${text}`);
  }

  const json = await res.json();
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error('OpenAI response missing b64_json');

  writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

function generateStub(role, fullPrompt, _negPrompt, outPath) {
  const stubPath = outPath.replace(/\.(png|webp)$/, '.stub.txt');
  writeFileSync(stubPath, `STUB — role: ${role.slug}\nPROMPT:\n${fullPrompt}\n`);
  console.log(`  Stub written: ${stubPath}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const provider = process.env.IMAGE_PROVIDER
    ?? (process.env.IMAGE_API_KEY ? 'vertex' : null);

  if (!provider) {
    console.log(
      'Portrait generation skipped: provider not configured.\n' +
      'Set IMAGE_API_KEY (and optionally IMAGE_PROVIDER, IMAGE_PROJECT_ID) to enable.\n' +
      'See docs/checklists/portrait-review.md for setup instructions.'
    );
    process.exit(0);
  }

  console.log(`Provider: ${provider}`);

  // Determine which roles to process
  const slugFilter = roleArg
    ? [roleArg.split('=')[1]]
    : process.env.ROLES
    ? process.env.ROLES.split(',').map(s => s.trim())
    : null;

  const roles = slugFilter
    ? ROLE_PROMPTS.filter(r => slugFilter.includes(r.slug))
    : ROLE_PROMPTS;

  if (roles.length === 0) {
    console.error('No matching roles found. Check --role= or ROLES env var.');
    process.exit(1);
  }

  mkdirSync(OUT_DIR, { recursive: true });

  let generated = 0, skipped = 0, errors = 0;

  for (const role of roles) {
    const ext = IMAGE_FORMAT;
    const outPath = join(OUT_DIR, `${role.slug}.${ext}`);

    if (!OVERWRITE && existsSync(outPath)) {
      console.log(`  Skipping ${role.slug} — file exists (set OVERWRITE=1 to regenerate)`);
      skipped++;
      continue;
    }

    const fullPrompt = `${ART_PREAMBLE}\n\n${role.prompt}`;

    if (DRY_RUN) {
      console.log(`[dry-run] ${role.slug}`);
      console.log(`  Prompt: ${fullPrompt.slice(0, 120)}...`);
      skipped++;
      continue;
    }

    console.log(`Generating: ${role.slug}...`);
    try {
      if (provider === 'vertex') {
        await generateViaVertex(role, fullPrompt, role.negPrompt, outPath);
      } else if (provider === 'openai') {
        await generateViaOpenAI(role, fullPrompt, role.negPrompt, outPath);
      } else if (provider === 'stub') {
        generateStub(role, fullPrompt, role.negPrompt, outPath);
      } else {
        throw new Error(`Unknown provider: ${provider}. Supported: vertex, openai, stub`);
      }
      console.log(`  Wrote ${outPath}`);
      generated++;
    } catch (err) {
      console.error(`  ERROR on ${role.slug}: ${err.message}`);
      errors++;
    }
  }

  console.log(`\nDone — generated: ${generated}, skipped: ${skipped}, errors: ${errors}`);
  if (errors > 0) process.exit(1);
}

main();
