# City Drive 3D – Gesture Controlled Driving Simulator 🚗

A browser-based 3D-style city driving simulator with real-time hand gesture controls using webcam-based hand tracking.

Developed as a project during the OpenCV session conducted by **TinkerHub CET**.

## ✨ Features

- **3D City Driving:** Canvas-based driving environment with dynamic roadside scenery.
- **Vehicle Physics:** Acceleration, braking, steering and speed simulation.
- **Manual Gear Shifting:** Five-speed manual transmission.
- **Traffic Simulation:** Cars, buses and trucks with basic traffic behaviour.
- **Multiple Camera Views:** Switch between first-person and third-person perspectives.
- **Hand Gesture Control:** Control the vehicle using real-time webcam hand tracking.
- **Gesture Recognition:** Supports pinching, thumbs up, thumbs down and other hand gestures.
- **Customizable Steering:** Adjustable steering sensitivity.
- **Driving Dashboard:** Displays speed, gear, RPM indicator and distance.

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- HTML Canvas API
- MediaPipe Tasks Vision
- WebRTC / MediaDevices API

## 🎮 Controls

| Action | Keyboard |
|---|---|
| Accelerate | Arrow Up / W |
| Brake | Arrow Down / S |
| Steer Left | Arrow Left / A |
| Steer Right | Arrow Right / D |
| Gear Up | U / E |
| Gear Down | X / Q |
| Switch Camera | T |
| Pause | P |

### Hand Gesture Controls

| Gesture | Action |
|---|---|
| Move hand left | Steer left |
| Move hand right | Steer right |
| Move hand up | Accelerate |
| Move hand down | Brake |
| Pinch | Space |
| Thumbs up | Gear up |
| Thumbs down | Gear down |
| Peace sign | Switch camera |

## 🚀 How to Run

1. Clone this repository:

   ```bash
   git clone https://github.com/YOUR_USERNAME/city-drive-3d-gesture-control.git
   ```

2. Navigate to the project directory:

   ```bash
   cd city-drive-3d-gesture-control
   ```

3. Start a local development server:

   ```bash
   python -m http.server 8000
   ```

4. Open your browser and visit:

   `http://localhost:8000`

5. Allow webcam access when prompted.

6. Hold your hand still during the initial calibration countdown to establish the neutral position.

7. Start driving using keyboard or hand gestures!

## 📷 Gesture Control Setup

The project uses MediaPipe Hand Landmarker to detect hand landmarks through the webcam.

The detected hand position is used as a virtual joystick:

- Horizontal movement controls steering.
- Vertical movement controls acceleration and braking.
- Specific hand gestures trigger additional keyboard controls.

## 📌 Requirements

- Modern browser with JavaScript module support.
- Webcam.
- Internet connection to load MediaPipe libraries and the hand landmark model.
- Camera access through HTTPS or localhost.

## 👨‍💻 Credits

Developed during an OpenCV/computer vision session organized by **TinkerHub CET**.

## 📄 License

This project is available under the MIT License.