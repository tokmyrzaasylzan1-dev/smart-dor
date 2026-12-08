
#include <Servo.h>

Servo door;

const int SERVO_PIN = 9;
const int CLOSED_ANGLE = 0;
const int OPEN_ANGLE = 90;

String PASSWORD = "1234";
String inputText = "";

bool doorIsOpen = false;

unsigned long lastInputTime = 0;
const unsigned long INPUT_TIMEOUT = 700;

void setup() {
  Serial.begin(9600);

  door.attach(SERVO_PIN);
  door.write(CLOSED_ANGLE);

  Serial.println();
  Serial.println("============================");
  Serial.println("     SMART DOOR SYSTEM");
  Serial.println("============================");

  showPrompt();
}

void loop() {

  // Получение текста из Serial Monitor
  while (Serial.available() > 0) {

    char symbol = Serial.read();

    if (symbol == '\n' || symbol == '\r') {

      if (inputText.length() > 0) {
        processCommand();
      }

    } else {
      inputText += symbol;
      lastInputTime = millis();
    }
  }

  // Если Enter не отправился,
  // обрабатываем текст после паузы
  if (inputText.length() > 0 &&
      millis() - lastInputTime >= INPUT_TIMEOUT) {

    processCommand();
  }
}

void processCommand() {

  inputText.trim();
  inputText.toUpperCase();

  Serial.println();
  Serial.print("Received: ");
  Serial.println(inputText);

  // Правильный пароль
  if (inputText == PASSWORD) {

    Serial.println("ACCESS GRANTED!");
    Serial.println("Opening door...");

    door.write(OPEN_ANGLE);
    doorIsOpen = true;

    Serial.println("DOOR: OPEN");
  }

  // Команда закрытия
  else if (inputText == "CLOSE") {

    door.write(CLOSED_ANGLE);
    doorIsOpen = false;

    Serial.println("DOOR: CLOSED");
    Serial.println("Door locked.");
  }

  // Неправильный пароль
  else {

    Serial.println("ACCESS DENIED!");
    Serial.println("Wrong password!");

    if (!doorIsOpen) {
      Serial.println("Door remains CLOSED.");
    }
  }

  inputText = "";

  Serial.println("----------------------------");

  showPrompt();
}

void showPrompt() {
  Serial.println();
  Serial.println("WAITING FOR INPUT...");
  Serial.println("Enter password: 1234");
  Serial.println("Enter CLOSE to close door.");
  Serial.println("----------------------------");
}
