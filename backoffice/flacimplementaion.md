# FLAC Client Conversion - Progress & Known Issues

## Current Status
- Client-side FLAC conversion integrated via `libflacjs` behind an env flag.
- Default: disabled to avoid bundling runtime-incompatible code.
- When enabled, conversion triggers on WAV/AIFF sources during upload.

## How To Enable
- Set environment variable (dev or prod):
  - `NEXT_PUBLIC_ENABLE_CLIENT_FLAC=true`
- Restart the dev server so `next.config.ts` picks it up.

## Key Code Paths
- `src/lib/supabaseStorage.ts`
  - Determines if conversion is needed (WAV/AIFF) without importing heavy libs.
  - Dynamically imports `audioManipulation.ts` only when conversion is needed and flag is on.
  - Returns upload result including `manipulationInfo` (typed as `unknown` to avoid type-driven imports).
- `src/lib/audioManipulation.ts`
  - Uses Web Audio API to decode and `libflacjs` to encode.
  - Dynamically imports `libflacjs`, `lib/encoder`, `lib/utils` on demand.
- `next.config.ts`
  - Aliases `libflacjs*` to `false` on client unless `NEXT_PUBLIC_ENABLE_CLIENT_FLAC==='true'`.
- Dynamic boundaries to avoid pulling FLAC into initial routes:
  - `app/dashboard/DashboardContent.tsx` dynamically imports `StoryModal`.
  - `components/stories/StoryModal.tsx` dynamically imports `AudioUploadField`.
  - `components/audio/AudioUploadField.tsx` dynamically imports `uploadAudioWithManipulation`.

## Recent Fixes
- Build/type errors fixed in `RoutesContent.tsx`, `imageUpload.ts`, `audioManipulation.ts`.
- ESLint warnings reduced; remaining are informational.
- Eliminated runtime dashboard error by gating/aliasing `libflacjs` and using dynamic imports.

## Known Issues / Risks
1) libflacjs dynamic require patterns
   - The library resolves variant files via `require(libPath + baseName + ...)`, which Next/Webpack can’t statically analyze.
   - We avoid this by lazy loading only on the client and only when needed. Still, certain bundler heuristics can fail on some Next versions.

2) Browser/Web Audio API constraints
   - `AudioContext` requires user gesture in some browsers (autoplay policies). We handle decode only after file read, but keep in mind UX constraints.

3) Types vs dynamic imports
   - Directly importing `ManipulatedAudio` types in consumer files can force module inclusion. We typed `manipulationInfo` as `unknown` in `supabaseStorage` to prevent that.

4) Blob creation fallback
   - If `exportFlacFile` signature differs across libflacjs versions, we fall back to raw `Blob` creation from `Uint8Array`.

## Next Steps for Another Engineer
- QA on real devices/browsers with `NEXT_PUBLIC_ENABLE_CLIENT_FLAC=true`:
  - Upload WAV and confirm FLAC output and file size reduction.
  - Upload MP3/FLAC and verify no reconversion.
- If runtime still breaks with the flag on:
  - Inspect the exact route causing the import and confirm dynamic boundaries are respected.
  - Consider switching to a maintained wasm-only FLAC encoder with ESM-friendly exports, or pre-processing audio server-side (Edge Function/Server Action) to avoid client encoder complexity.
- Optional: Reintroduce strong typing for `manipulationInfo` by exporting a separate `types` module from `audioManipulation.ts` that contains only TS types (no runtime imports) and importing types with `import type`.

## Test Checklist
- [ ] `NEXT_PUBLIC_ENABLE_CLIENT_FLAC=false` → Dashboard loads; audio upload works sans conversion.
- [ ] `NEXT_PUBLIC_ENABLE_CLIENT_FLAC=true` → WAV upload converts to FLAC; no dashboard/runtime errors.
- [ ] Large WAV (>50MB) rejected per config; messages localized.
- [ ] FLAC playback via `<audio>` works with generated public URL.

