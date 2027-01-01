import { pitchMarkup } from "./noteNames";
// Shared lesson header. Keep the score and input visible while playing.
export function lessonControls({
  show,
  lessons,
  step,
  passed,
  load,
  tip,
  actions,
  mode = "",
}) {
  const root = document.getElementById("journey");
  root.innerHTML = `
 <div class="lesson">
   <select id="steps" aria-label="Lesson">${lessons.map(([name], i) => `<option value="${i}" ${i === step ? "selected" : ""}>${i + 1}. ${name}${passed(i) ? " ✓" : ""}</option>`).join("")}</select>
   <button id="help" aria-label="Lesson help" title="Lesson help" aria-haspopup="dialog"><span>?</span></button>
 </div>
 ${mode}
 <div class="actions">${actions}
 <button id="again" title="Restart lesson" aria-label="Restart lesson"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/></svg></button></div>`;
  root.querySelector("select").onchange = (e) => load(+e.target.value);
  root.querySelector("#again").onclick = () => load(step);
  root.querySelector("#help").onclick = () => {
    show(lessons[step][0], "<p>" + pitchMarkup(tip) + "</p>");
  };
}
