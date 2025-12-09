# Gesture Control Application

This project is a gesture control application that allows users to control their mouse cursor using hand gestures detected by a webcam. The application utilizes machine learning models for hand pose detection and gesture recognition.

## Project Structure

```
gesture-control-app
├── src
│   ├── index.ts               # Entry point of the application
│   ├── camera
│   │   └── camera.ts          # Handles webcam initialization and management
│   ├── models
│   │   └── handpose.ts        # Defines the model for hand pose detection
│   ├── recognizer
│   │   └── gestureRecognizer.ts # Processes hand pose data and recognizes gestures
│   ├── controller
│   │   └── mouseController.ts  # Simulates mouse movements and clicks based on gestures
│   ├── ui
│   │   └── overlay.ts          # Manages the user interface overlay for visual feedback
│   └── types
│       └── index.ts           # Exports interfaces and types used throughout the application
├── package.json                # npm configuration file
├── tsconfig.json               # TypeScript configuration file
├── .eslintrc.json              # ESLint configuration file
├── .gitignore                  # Specifies files and directories to ignore by Git
└── README.md                   # Documentation for the project
```

## Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd gesture-control-app
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the application:**
   ```bash
   npm start
   ```

## Usage Guidelines

- Ensure your webcam is connected and accessible.
- Follow the on-screen instructions to calibrate the gesture recognition.
- Use specific hand gestures to control the mouse cursor:
  - Swipe left/right to move the cursor.
  - Pinch to click.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License

This project is licensed under the MIT License. See the LICENSE file for details.