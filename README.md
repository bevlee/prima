# Prima

Run `npm ci` and `npm run dev -- --port 5178`. Use the onscreen piano, A–G or a MIDI input. Progress stays in this browser on this origin.

Run `npm test` for note and MIDI checks. With Playwright Chromium installed, run `npm run smoke` against the running site. BASE_URL overrides the local URL and CHROME selects a Chromium executable.

## Deployment

Bev Deploy uses Skaffold, the bevdev1/notes Docker Hub image and the notes Kubernetes namespace. Confirm the Kubernetes context and Docker daemon, then run `skaffold build --push=true --tag VERSION --file-output=/tmp/notes.json && skaffold deploy --build-artifacts=/tmp/notes.json` with a fresh release version. Check `kubectl -n notes rollout status deployment/notes` and run `BASE_URL=https://notes.bevsoft.com npm run smoke`.
