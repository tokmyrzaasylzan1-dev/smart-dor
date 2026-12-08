
#include <Servo.h>

Servo doorServo;

// Servo settings
const int SERVO_PIN = 9;
const int CLOSED_ANGLE = 0;
const int OPEN_ANGLE = 90;

bool doorIsOpen = false;

String inputCommand = "";

void sendStatus() {
  if (doorIsOpen) {
    Serial.println("STATUS:OPEN");
  } else {
    Serial.println("STATUS:CLOSED");
  }
}

void setup() {
  Serial.begin(9600);

  doorServo.attach(SERVO_PIN);
  doorServo.write(CLOSED_ANGLE);

  delay(500);

  Serial.println("SYSTEM:READY");
  sendStatus();
}

void loop() {

  while (Serial.available() > 0) {

    char symbol = Serial.read();

    if (symbol == '\n' || symbol == '\r') {

      inputCommand.trim();
      inputCommand.toUpperCase();

      if (inputCommand == "OPEN") {

        doorServo.write(OPEN_ANGLE);
        doorIsOpen = true;

        Serial.println("ACCESS:GRANTED");
        sendStatus();

      }

      else if (inputCommand == "CLOSE") {

        doorServo.write(CLOSED_ANGLE);
        doorIsOpen = false;

        Serial.println("DOOR:LOCKED");
        sendStatus();

      }

      else if (inputCommand.length() > 0) {

        Serial.println("ERROR:UNKNOWN_COMMAND");
      }

      inputCommand = "";
    }

    else {
      inputCommand += symbol;
    }
  }
}
