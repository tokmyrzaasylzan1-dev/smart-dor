
const portSelect = document.getElementById("portSelect");
const connectionStatus = document.getElementById("connectionStatus");
const doorStatus = document.getElementById("doorStatus");
const systemMessage = document.getElementById("systemMessage");
const passwordInput = document.getElementById("passwordInput");
const recognizedText = document.getElementById("recognizedText");
const eventLog = document.getElementById("eventLog");

function showMessage(message) {
  systemMessage.textContent = message;

  const item = document.createElement("div");
  item.textContent = new Date().toLocaleTimeString() + " — " + message;

  eventLog.prepend(item);
}

async function loadPorts() {
  try {
    const response = await fetch("/api/ports");
    const data = await response.json();

    portSelect.innerHTML =
      '<option value="">COM портты таңдаңыз</option>';

    data.ports.forEach(port => {
      const option = document.createElement("option");
      option.value = port.path;
      option.textContent = port.path + " — " + port.manufacturer;
      portSelect.appendChild(option);
    });

    showMessage("COM порттар жаңартылды.");

  } catch (error) {
    showMessage("Порттарды табу мүмкін болмады.");
  }
}

document.getElementById("refreshPorts")
  .addEventListener("click", loadPorts);

document.getElementById("connectButton")
  .addEventListener("click", async () => {

    const portName = portSelect.value;

    if (!portName) {
      showMessage("Алдымен COM портты таңдаңыз.");
      return;
    }

    try {
      const response = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portName })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Қосылу қатесі");
      }

      showMessage("Arduino-ға қосылу сұранысы жіберілді.");

    } catch (error) {
      showMessage(error.message);
    }
  });

async function sendCommand(command, password) {
  try {
    const response = await fetch("/api/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Команда орындалмады");
    }

    showMessage(data.message);
    passwordInput.value = "";

  } catch (error) {
    showMessage(error.message);
  }
}

document.getElementById("openButton")
  .addEventListener("click", () => {

    const password = passwordInput.value.trim();

    if (!password) {
      showMessage("Құпия сөзді енгізіңіз.");
      return;
    }

    sendCommand("OPEN", password);
  });

document.getElementById("closeButton")
  .addEventListener("click", () => {

    const password = passwordInput.value.trim();

    if (!password) {
      showMessage("Құпия сөзді енгізіңіз.");
      return;
    }

    sendCommand("CLOSE", password);
  });

// Read the actual status reported by Arduino
async function updateStatus() {
  try {
    const response = await fetch("/api/status");
    const data = await response.json();

    connectionStatus.textContent =
      data.connection === "CONNECTED"
        ? "Қосылған"
        : data.connection === "ERROR"
          ? "Қате"
          : "Қосылмаған";

    doorStatus.textContent =
      data.door === "OPEN"
        ? "АШЫҚ"
        : data.door === "CLOSED"
          ? "ЖАБЫҚ"
          : "Белгісіз";

  } catch (error) {
    connectionStatus.textContent = "Сервермен байланыс жоқ";
  }
}

setInterval(updateStatus, 1000);
loadPorts();
updateStatus();

// Kazakh voice recognition
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

function normalizeKazakh(text) {
  let result = text.toLowerCase()
    .replace(/[.,!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const numbers = {
    "нөл": "0",
    "бір": "1",
    "екі": "2",
    "үш": "3",
    "төрт": "4",
    "бес": "5",
    "алты": "6",
    "жеті": "7",
    "сегіз": "8",
    "тоғыз": "9"
  };

  result = result.split(" ").map(word => {
    return numbers[word] || word;
  }).join(" ");

  return result;
}

document.getElementById("micButton")
  .addEventListener("click", () => {

    if (!SpeechRecognition) {
      showMessage(
        "Бұл браузерде дауыс тану қолжетімсіз. Chrome қолданып көріңіз."
      );
      return;
    }

    recognition = new SpeechRecognition();

    recognition.lang = "kk-KZ";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const micButton = document.getElementById("micButton");

    recognition.onstart = () => {
      micButton.textContent = "🎤 Тыңдап тұрмын...";
      micButton.classList.add("listening");
      showMessage("Қазақша дауысты тыңдау басталды.");
    };

    recognition.onresult = event => {
      const transcript =
        event.results[0][0].transcript;

      recognizedText.textContent = transcript;

      const normalized = normalizeKazakh(transcript);

      showMessage("Танылған сөз: " + transcript);

      const passwordMatch = normalized.match(/\b\d{4}\b/);

      if (
        passwordMatch &&
        normalized.includes("есікті") &&
        normalized.includes("аш")
      ) {
        sendCommand("OPEN", passwordMatch[0]);
      }

      else if (
        normalized.includes("есікті") &&
        normalized.includes("жап")
      ) {
        const password = passwordInput.value.trim();

        if (!password) {
          showMessage(
            "Есікті жабу үшін құпия сөзді сайтқа енгізіңіз."
          );
          return;
        }

        sendCommand("CLOSE", password);
      }

      else {
        showMessage(
          "Команда танылмады. Құпия сөз және команда дұрыс айтылсын."
        );
      }
    };

    recognition.onerror = event => {
      showMessage("Микрофон қатесі: " + event.error);
    };

    recognition.onend = () => {
      micButton.textContent = "🎤 Микрофонды қосу";
      micButton.classList.remove("listening");
    };

    recognition.start();
  });
