# Portrait Review Checklist

Human review required before merging any AI-generated portrait into `public/cards/portraits/`.

## Setup

1. Run the generator for a single role to verify credentials:
   ```
   IMAGE_PROVIDER=vertex IMAGE_API_KEY=<key> IMAGE_PROJECT_ID=<project> \
     node scripts/generate-portraits.mjs --role=merlin
   ```
2. Open `public/cards/portraits/merlin.png` in a browser (or the `/__dev__/cards.html` gallery).
3. If the image looks correct, run for all roles: remove `--role=` flag.

---

## Review criteria (check each box per portrait)

### Art language consistency
- [ ] Cubist / geometric style — no photorealism, no smooth shading
- [ ] Hard angular planes dominate the silhouette
- [ ] Subject is clearly recognisable as a medieval-fantasy figure (armor, robes, helm, or equivalent)
- [ ] No modern objects or anachronisms

### Palette adherence
- [ ] Primary colors drawn from: gold (#D4A843 / #B8922E), crimson (#A93431 / #7A1C1E), teal (#468E8E / #5AA068), midnight (#0B1A2E / #1E3048), cream (#F3E6C8)
- [ ] No neon, no pastels outside the palette
- [ ] Background uses midnight blue as the dominant tone

### Allegiance color coding
- [ ] **Good roles** (merlin, percival, loyal-servant-*, cleric, lancelot-good, troublemaker): teal + gold dominant, no crimson as a lead color
- [ ] **Evil roles** (assassin, morgana, minion-*, lunatic, brute, revealer, trickster, sorcerer, lancelot-evil): crimson + midnight dominant
- [ ] **Hidden allegiance** (mordred, oberon, untrustworthy-servant): midnight + muted palette, no strong allegiance cue

### Badge / symbol placement
- [ ] Allegiance badge visible and readable at 48 px render height
- [ ] Badge does not obscure the face
- [ ] If a question-mark is used for hidden allegiance, it is clearly styled as a seal/crest, not plain text

### Role distinctiveness
- [ ] Portrait is visually distinct from every other role's portrait
- [ ] Loyal-servant variants 1–6 share uniform but have meaningfully different faces / poses
- [ ] Minion variants 1–3 share uniform but are visually distinct
- [ ] Lancelot-good and Lancelot-evil are recognisably the same character — same face, different colors

### Technical
- [ ] File size ≤ 500 kB (images are lazy-loaded but preloaded for active role)
- [ ] Aspect ratio 3:4 or very close (portrait orientation)
- [ ] No transparency artifacts (opaque background)
- [ ] No watermarks, signatures, or copyright marks from the provider

### Content safety
- [ ] No gore, graphic violence, sexual content, or real-person likenesses
- [ ] Fits a PG-13 / all-ages card-game aesthetic

---

## Merge gate

All boxes above must be checked before merging the portrait.

If a portrait fails on any criterion:
1. Note which criterion in the PR description.
2. Try `OVERWRITE=1 IMAGE_PROVIDER=vertex ... node scripts/generate-portraits.mjs --role=<slug>` with an adjusted prompt (edit `ROLE_PROMPTS` in `scripts/generate-portraits.mjs`).
3. If three attempts fail, fall back to the Tier-1 SVG placeholder — it is already committed and production-ready.

---

## Provider setup reference

### Vertex Imagen (default)
- Requires a GCP project with Vertex AI + Imagen API enabled
- `IMAGE_API_KEY` — service-account JSON path or access token (`gcloud auth print-access-token`)
- `IMAGE_PROJECT_ID` — GCP project ID
- `IMAGE_LOCATION` — optional, default `us-central1`

### OpenAI DALL-E 3
- `IMAGE_PROVIDER=openai`
- `IMAGE_API_KEY` — OpenAI secret key
- Note: DALL-E 3 ignores negative prompts; add exclusions to the positive prompt

### Stub (no network, CI-safe)
- `IMAGE_PROVIDER=stub`
- Writes `.stub.txt` files to `public/cards/portraits/` so the pipeline can be tested without credentials
