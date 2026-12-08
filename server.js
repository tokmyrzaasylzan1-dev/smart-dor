
const express = require("express");
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const path = require("path");

const app = express();
const PORT = 3000;
const BAUD_RATE = 9600;

// Change this password before using the project.
const PASSWORD = process.env.DOOR_PASSWORD || "1234";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let arduino = null;
let parser = null;

let doorStatus = "UNKNOWN";
let connectionStatus = "DISCONNECTED";
let lastMessage = "Жүйе іске қосылды";

function sendMessage(message) {
  lastMessage = message;
  console.log(message);
}

// List available serial ports
app.get("/api/ports", async (req, res) => {
  try {
    const ports = await SerialPort.list();

    res.json({
      ports: ports.map(port => ({
        path: port.path,
        manufacturer: port.manufacturer || "Unknown"
      }))
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Connect to Arduino
app.post("/api/connect", async (req, res) => {
  const { portName } = req.body;

  if (!portName) {
    return res.status(400).json({
      error: "COM порт таңдалмаған"
    });
  }

  if (arduino && arduino.isOpen) {
    arduino.close();
  }

  arduino = new SerialPort({
    path: portName,
    baudRate: BAUD_RATE,
    autoOpen: false
  });

  parser = arduino.pipe(
    new ReadlineParser({ delimiter: "\n" })
  );

  parser.on("data", line => {
    const message = line.trim();

    console.log("Arduino:", message);

    if (message === "STATUS:OPEN") {
      doorStatus = "OPEN";
    }

    if (message === "STATUS:CLOSED") {
      doorStatus = "CLOSED";
    }

    if (message === "SYSTEM:READY") {
      connectionStatus = "CONNECTED";
    }

    lastMessage = message;
  });

  arduino.on("error", error => {
    connectionStatus = "ERROR";
    lastMessage = error.message;
    console.error("Serial error:", error.message);
  });

  arduino.on("close", () => {
    connectionStatus = "DISCONNECTED";
    doorStatus = "UNKNOWN";
  });

  arduino.open(error => {
    if (error) {
      connectionStatus = "DISCONNECTED";

      return res.status(500).json({
        error: error.message
      });
    }

    connectionStatus = "CONNECTED";
    doorStatus = "UNKNOWN";

    sendMessage("Arduino қосылды: " + portName);

    res.json({
      success: true,
      message: "Arduino қосылды"
    });
  });
});

// Send command to Arduino
function writeToArduino(command) {
  return new Promise((resolve, reject) => {

    if (!arduino || !arduino.isOpen) {
      return reject(new Error("Arduino қосылмаған"));
    }

    arduino.write(command + "\n", error => {
      if (error) return reject(error);

      arduino.drain(error => {
        if (error) return reject(error);
        resolve();
      });
    });
  });
}

// Password verification and door control
app.post("/api/command", async (req, res) => {
  const { password, command } = req.body;

  if (password !== PASSWORD) {
    return res.status(401).json({
      success: false,
      message: "Құпия сөз қате!"
    });
  }

  if (command !== "OPEN" && command !== "CLOSE") {
    return res.status(400).json({
      success: false,
      message: "Команда дұрыс емес"
    });
  }

  try {
    await writeToArduino(command);

    res.json({
      success: true,
      message: command === "OPEN"
        ? "Рұқсат берілді. Есік ашылуда."
        : "Есік жабылуда."
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      message: error.message
    });
  }
});

// Current system status
app.get("/api/status", (req, res) => {
  res.json({
    connection: connectionStatus,
    door: doorStatus,
    message: lastMessage
  });
});

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("SMART DOOR SERVER");
  console.log("Website: http://localhost:" + PORT);
  console.log("--------------------------------");
});
