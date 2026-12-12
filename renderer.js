const pickVideoBtn = document.getElementById('pickVideoBtn');
const pickOutputBtn = document.getElementById('pickOutputBtn');
const processBtn = document.getElementById('processBtn');
const fileNameEl = document.getElementById('fileName');
const fileMetaEl = document.getElementById('fileMeta');
const statusText = document.getElementById('statusText');
const progressFill = document.getElementById('progressFill');
const logEl = document.getElementById('log');

const sharpnessEl = document.getElementById('sharpness');
const fpsEl = document.getElementById('fps');
const bitrateEl = document.getElementById('bitrate');
const cleanupEl = document.getElementById('cleanup');
const motionBlurEl = document.getElementById('motionBlur');

const state = {
  inputPath: null,
  outputPath: null
};

function setStatus(text) {
  statusText.textContent = text;
}

function appendLog(text) {
  logEl.textContent += text + '\n';
  logEl.scrollTop = logEl.scrollHeight;
}

window.rq.onProcessLog((data) => {
  appendLog(data);
});

function setFile(path) {
  state.inputPath = path;
  const file = path.split(/[\\/]/).pop();
  fileNameEl.textContent = file;
  fileMetaEl.textContent = path;
}

pickVideoBtn.addEventListener('click', async () => {
  const path = await window.rq.pickVideo();
  if (!path) return;
  setFile(path);
  if (!state.outputPath) {
    state.outputPath = `${path.replace(/\.[^.]+$/, '')}-rq.mp4`;
  }
  setStatus('Datei geladen.');
});

pickOutputBtn.addEventListener('click', async () => {
  const defaultName = state.inputPath
    ? `${state.inputPath.replace(/\.[^.]+$/, '')}-rq.mp4`
    : 'reverse-quality-output.mp4';
  const path = await window.rq.pickOutput(defaultName);
  if (!path) return;
  state.outputPath = path;
  setStatus('Output gespeichert.');
});

processBtn.addEventListener('click', async () => {
  if (!state.inputPath) {
    setStatus('Bitte zuerst ein Video auswählen.');
    return;
  }

  if (!state.outputPath) {
    const defaultName = `${state.inputPath.replace(/\.[^.]+$/, '')}-rq.mp4`;
    const path = await window.rq.pickOutput(defaultName);
    if (!path) return;
    state.outputPath = path;
  }

  processBtn.disabled = true;
  setStatus('Processing...');
  progressFill.style.width = '15%';
  logEl.textContent = '';

  try {
    await window.rq.processVideo({
      inputPath: state.inputPath,
      outputPath: state.outputPath,
      sharpness: sharpnessEl.value,
      targetFps: Number(fpsEl.value),
      bitrate: bitrateEl.value,
      cleanup: cleanupEl.value,
      motionBlur: motionBlurEl.checked
    });

    progressFill.style.width = '100%';
    setStatus('Fertig. Export abgeschlossen.');
    appendLog(`Output: ${state.outputPath}`);
  } catch (err) {
    progressFill.style.width = '0%';
    setStatus(`Fehler: ${err.message}`);
    appendLog(String(err.stack || err));
  } finally {
    processBtn.disabled = false;
  }
});
