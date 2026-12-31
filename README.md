# Prima

Run `npm ci` and `npm run dev -- --port 5178`. Use the onscreen piano, A–G or a MIDI input. Progress stays in this browser on this origin.

Run `npm test` for note and MIDI checks. With Playwright Chromium installed, run `npm run smoke` against the running site. BASE_URL overrides the local URL and CHROME selects a Chromium executable.

## Deployment

Bev Deploy uses Skaffold, the bevdev1/notes Docker Hub image and the notes Kubernetes namespace. Confirm the Kubernetes context and Docker daemon, then run `skaffold build --push=true --tag VERSION --file-output=/tmp/notes.json && skaffold deploy --build-artifacts=/tmp/notes.json` with a fresh release version. Check `kubectl -n notes rollout status deployment/notes` and run `BASE_URL=https://notes.bevsoft.com npm run smoke`.

### Ode to Joy

Open `/#ode` or choose Song journey from free practice. The beginner arrangement uses the opening eight bars of the Joy theme from Beethoven’s Symphony No. 9, Op. 125, IV ([Schott, London, 1867, full score](https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van))), transposed to C major with simple piano accompaniment.

Play with A–G, MIDI in any octave or the on-screen piano. Use Space or tap for rhythm. Practise bar 1, the dotted rhythm in bar 4, bars 3–4 and finally bars 1–4 before the eight-bar performance. Listen previews the part at the selected tempo. Start gives four beats before scoring. Each step passes at 80% on first attempts, with an extra tap costing one point in timed steps. The step menu allows free navigation. Best passing scores, current step and tempo are saved in this browser. Only the isolated recognition drill updates individual note statistics.

Run `node check-ode.mjs` with the dev server on port 5178 (or set BASE_URL) for the eight-step Playwright check.

### Timing and piano

Run `node check-audio.mjs` against the dev server to check sampled MIDI playback and the Web Audio metronome. Timed stages compare input event timestamps with estimated audible note starts. The matching window is at most 0.38 beats on each side, shortened at close notes. Passing scores measure accepted starts. The review shows signed timing and mean absolute error separately, excluding missed notes. No note lengths are graded.

Device and Bluetooth delays may vary. Settings lets you subtract a known residual delay in milliseconds and optionally place screen and computer keys in C4–B4 across clefs. MIDI plays the physical pitch. Both clefs use [Salamander Grand Piano V3](public/piano/credits.txt) by Alexander Holm, CC BY 3.0. A synthesized fallback covers samples still loading.
