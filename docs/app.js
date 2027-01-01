
const avatar = document.getElementById("aivy-avatar");
const status = document.getElementById("status");
const message = document.getElementById("message");
const volumeLevel = document.getElementById("volume-level");

const startButton = document.getElementById("start-mic");
const stopButton = document.getElementById("stop-mic");

const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const chatHistory = document.getElementById("chat-history");
const sendButton = document.getElementById("send-button");

const API_URL =
  "https://aivy-ai-brain.bayudlaks.workers.dev/chat";

let audioContext = null;
let analyser = null;
let microphone = null;
let animationId = null;
let stream = null;

const THRESHOLD = 18;

// ==================================
// MICROPHONE SYSTEM
// ==================================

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

    microphone =
      audioContext.createMediaStreamSource(stream);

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
  if (!analyser) return;

  const data = new Uint8Array(
    analyser.frequencyBinCount
  );

  function update() {
    if (!analyser) return;

    analyser.getByteFrequencyData(data);

    let sum = 0;

    for (const value of data) {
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
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }

  analyser = null;
  microphone = null;

  avatar.src = "assets/avatar/idle.png";
  status.textContent = "IDLE";

  message.textContent = "Aivy is waiting...";
  volumeLevel.style.width = "0%";

  startButton.disabled = false;
  stopButton.disabled = true;
}

// ==================================
// CHAT DISPLAY
// ==================================

function addChatMessage(sender, text) {
  const paragraph = document.createElement("p");
  const label = document.createElement("strong");

  label.textContent = sender + ": ";

  paragraph.appendChild(label);
  paragraph.appendChild(
    document.createTextNode(text)
  );

  chatHistory.appendChild(paragraph);

  chatHistory.scrollTop = chatHistory.scrollHeight;
}

// ==================================
// GEMINI AI CONNECTION
// ==================================

async function sendMessage(userMessage) {
  sendButton.disabled = true;
  chatInput.disabled = true;

  message.textContent = "Aivy is thinking...";

  try {
    const response = await fetch(API_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message: userMessage
      })
    });

    const result = await response.json();

    if (!response.ok) {
      const details =
        result.details ||
        result.error ||
        "Unknown server error";

      throw new Error(
        "HTTP " + response.status + ": " + details
      );
    }

    if (!result.reply) {
      throw new Error(
        "Gemini returned an empty response."
      );
    }

    addChatMessage("Aivy", result.reply);

    message.textContent = "Aivy is ready.";

  } catch (error) {
    console.error("Aivy AI Error:", error);

    addChatMessage(
      "System",
      "Error: " + error.message
    );

    message.textContent = "Connection error.";

  } finally {
    sendButton.disabled = false;
    chatInput.disabled = false;
    chatInput.focus();
  }
}

// ==================================
// CHAT INPUT
// ==================================

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const userMessage = chatInput.value.trim();

  if (!userMessage) return;

  addChatMessage("You", userMessage);

  chatInput.value = "";

  await sendMessage(userMessage);
});

// ==================================
// BUTTON EVENTS
// ==================================

startButton.addEventListener(
  "click",
  startMicrophone
);

stopButton.addEventListener(
  "click",
  stopMicrophone
);

