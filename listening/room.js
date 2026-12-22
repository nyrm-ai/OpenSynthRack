'use strict';
const $ = selector => document.querySelector(selector);
const audio = $('audio'), seek = $('#seek'), listen = $('#listen');
const tracks = [...document.querySelectorAll('.tracks button')];
let current;
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2,'0');

function progress(position) {
  seek.value = position;
  seek.setAttribute('aria-valuetext', clock(position));
  $('#played rect').setAttribute('width', 480 * position / seek.max);
  $('#elapsed').textContent = clock(position);
}
function select(track) {
  audio.pause();
  current = track;
  for (const row of tracks) row.setAttribute('aria-pressed', row === track);
  const {file, seconds, note, patch} = track.dataset;
  audio.src = 'auditions/Studio/' + encodeURIComponent(file) + '.wav';
  seek.max = seconds;
  progress(0);
  $('#length').textContent = clock(seconds);
  $('#note').textContent = note;
  $('#patch').href = 'PLAY.html#' + patch;
  $('#bars').setAttribute('d', peaks[file].map((h,i) => 'M' + (4*i+2) + ' ' + (45-h) + 'v' + (2*h)).join(''));
  updateButton();
}
function updateButton() {
  const paused = audio.paused;
  listen.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + current.dataset.file);
  listen.querySelector('path').setAttribute('d', paused ? 'M6 3L21 12L6 21Z' : 'M5 3H10V21H5Z M14 3H19V21H14Z');
}
async function play() {
  try { await audio.play(); }
  catch (error) {
    if (error.name !== 'AbortError') $('#note').textContent = 'Could not play the WAV. Open this patch in the studio and press Play.';
  }
}
for (const track of tracks) track.onclick = () => {
  const playing = !audio.paused;
  if (current === track) return;
  select(track);
  if (playing) play();
};
listen.onclick = () => audio.paused ? play() : audio.pause();
audio.onplay = audio.onpause = updateButton;
audio.ontimeupdate = () => progress(audio.currentTime);
seek.oninput = () => {
  audio.currentTime = Number(seek.value);
  progress(Number(seek.value));
};
window.addEventListener('pagehide', () => audio.pause());
select(tracks[0]);
