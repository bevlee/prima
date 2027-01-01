# Prima

Run `npm ci` and `npm run dev -- --port 5178`. Use the on-screen piano or letters A–G. Progress stays in this browser on this origin.

Run `npm test` for note and chord checks. With Playwright Chromium installed, run `npm run smoke` against the running site. BASE_URL overrides the local URL and CHROME selects a Chromium executable.

## Notes

In Practice settings → Note names, choose Letters (A–G), Do–Re–Mi or Both. Fixed Do maps C D E F G A B to Do Re Mi Fa Sol La Ti. The setting is saved in this browser and leaves keyboard shortcuts unchanged. Use Show key names to hide the piano labels independently. Run `node check-names.mjs` against the running site to verify these modes.

Open the Free practice menu to choose a level. Chapter 1 covers landmarks, spaces, lines and mixed clefs. Chapter 2 introduces notes beyond each staff, middle C in both clefs and up to four ledger lines. Levels take 10 or 20 answers. Aim for 80% to earn a check mark. The fluency rounds report speed without a time limit.

In Settings → Free practice ranges, choose below, on or above the staff independently for each clef. Keep one or more ranges enabled per clef. The ledger limit applies to both. Guided levels keep their own ranges.

Run `node check-notes.mjs` against the running site to play through both chapters and verify saved progress.

## Deployment

Bev Deploy uses Skaffold, the bevdev1/notes Docker Hub image and the notes Kubernetes namespace. Confirm the Kubernetes context and Docker daemon, then run `skaffold build --push=true --tag VERSION --file-output=/tmp/notes.json && skaffold deploy --build-artifacts=/tmp/notes.json` with a fresh release version. Check `kubectl -n notes rollout status deployment/notes` and run `BASE_URL=https://notes.bevsoft.com npm run smoke`.

## Rhythm

Open `/#rhythm` for 14 one-bar patterns. Each hand has a one-line percussion staff in 4/4. Each note lines up with a tap dot below it. Rests have no dot. A 3 over a beam marks a triplet. Listen previews the pattern at the selected tempo. Tap a drum for four count-in clicks, then play with the moving line. Use Space for one hand, or F and J for left and right. Two-hand patterns accept simultaneous touches. Each extra tap costs one hit on that hand. Reach 80% on each hand to pass. The lower percentage is saved as the round score.

Run `node check-rhythm.mjs` against the running site for playback, simultaneous touch, all patterns and saved progress.

### Ode to Joy

Open `/#ode` or choose Ode to Joy in the navigation bar. The beginner arrangement uses the opening eight bars of the Joy theme from Beethoven’s Symphony No. 9, Op. 125, IV ([Schott, London, 1867, full score](https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van))), transposed to C major with simple piano accompaniment.

Play with A–G or the on-screen piano. Use Space or tap for rhythm. Practise bar 1, the dotted rhythm in bar 4, bars 3–4 and finally bars 1–4 before the eight-bar performance. Listen previews the part at the selected tempo. Tap the rhythm pad, press Space, or play a piano key in Perform to start a four-beat count-in. The starting press is unscored. Listen changes to Stop while playing. Each step passes at 80% on first attempts, with an extra tap costing one point in timed steps. The step menu allows free navigation. Best passing scores, current step and tempo are saved in this browser. Only the isolated recognition drill updates individual note statistics.

Run `node check-ode.mjs` with the dev server on port 5178 (or set BASE_URL) for the eight-step Playwright check.

### Timing and piano

Run `node check-audio.mjs` against the dev server to check sampled piano playback and the Web Audio metronome. Timed stages compare input event timestamps with estimated audible note starts. The matching window is at most 0.38 beats on each side, shortened at close notes. Passing scores measure accepted starts. The round summary suggests one thing to practise. Open the review for early or late timing on each note. A timing trend requires at least three inputs and two thirds of matched inputs more than 80 ms off in that direction. This coaching threshold does not change scoring. No note lengths are graded.

Device and Bluetooth delays may vary. Settings lets you subtract a known residual delay in milliseconds and optionally place screen and computer keys in C4–B4 across clefs. Both clefs use [Salamander Grand Piano V3](public/piano/credits.txt) by Alexander Holm, CC BY 3.0. The velocity 12 samples ring for up to 3.8 seconds with a slightly earlier fade in the low bass. A synthesized fallback covers samples still loading.

### Play together

Open `/#chords` or choose Chords in the navigation bar. Eight lessons introduce stacked thirds and fifths, triads, chord changes, a two-bar harmonisation of Ode to Joy, timed playing and alternating bass attacks. The last exercise adds C3 and G2 pads (Z and X).

One by one lets you toggle pitches in any order and check the selection. Together groups attacks within 180 ms of the first press and requires all notes to overlap. Untimed correct gestures advance automatically. In the timed lesson, tap any piano key for an unscored four-beat count-in. The first press of each chord is graded against the beat, independently of the spread between presses. The device timing correction applies to the beat measurement. Results use first attempts. Build, simultaneous and mixed-mode best scores are stored separately in the browser.

Run `node check-chords.mjs` with the same server settings as the other browser checks. This exercises touch, computer keys, the timed phrase and progress persistence.

The lesson selector shows completed lessons. Open ? for instructions. In Together mode, choose 5 keys to widen C–G when the whole lesson fits that range. The choice persists on this device. Rotate the phone for a side-by-side score and controls.

Run `node check-mobile-piano.mjs` and `node check-mobile-audio.mjs` with Playwright Chromium and WebKit installed for the mobile checks.
