
const avatar = document.getElementById("aivy-avatar");
const status = document.getElementById("status");
const message = document.getElementById("message");
const volumeLevel = document.getElementById("volume-level");

const startButton = document.getElementById("start-mic");
const stopButton = document.getElementById("stop-mic");

let audioContext;
let analyser;
let microphone;
let animationId;
let stream;

const THRESHOLD = 18;

async function startMicrophone() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();

    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;

    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);

    startButton.disabled = true;
    stopButton.disabled = false;

    message.textContent = "Aivy is listening...";
    detectVoice();

  } catch (error) {
    message.textContent =
      "Microphone error: " + error.message;
  }
}

function detectVoice() {
  const data = new Uint8Array(analyser.frequencyBinCount);

  function update() {
    analyser.getByteFrequencyData(data);

    let sum = 0;

    for (let value of data) {
      sum += value;
    }

    const volume = sum / data.length;

    volumeLevel.style.width =
      Math.min(volume * 3, 100) + "%";

    if (volume > THRESHOLD) {
      avatar.src = "assets/avatar/talking.png";
      status.textContent = "TALKING";
    } else {
      avatar.src = "assets/avatar/idle.png";
      status.textContent = "IDLE";
    }

    animationId = requestAnimationFrame(update);
  }

  update();
}

function stopMicrophone() {
  cancelAnimationFrame(animationId);

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }

  if (audioContext) {
    audioContext.close();
  }

  avatar.src = "assets/avatar/idle.png";
  status.textContent = "IDLE";
  message.textContent = "Aivy is waiting...";
  volumeLevel.style.width = "0%";

  startButton.disabled = false;
  stopButton.disabled = true;
}

startButton.addEventListener("click", startMicrophone);
stopButton.addEventListener("click", stopMicrophone);
