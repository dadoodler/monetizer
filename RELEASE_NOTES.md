# Release Notes - Monetizer v1.0.0

We are excited to announce the initial release of **Monetizer**, a premium, client-side web application designed to configure, preview, and apply custom Material You (Monet) theme configurations system-wide on Android devices.

This release introduces all the core styling, live-simulation, and dual-mode Android integration capabilities.

---

## 🚀 Key Features

### 1. Interactive Theme Engine & Real-Time Palette Generator
* **Seed Color Picker**: Choose colors dynamically using an interactive color wheel or manual Hex input.
* **Palette Generator**: Real-time generation of Primary, Secondary, Tertiary, and Neutral tonal strips mimicking Android's Monet engine.
* **Android Theme Style Support**: Native support for various Android style algorithms:
  * **Tonal Spot**: Balanced, elegant default look.
  * **Vibrant**: Higher saturation accents.
  * **Expressive**: Shifted tertiary hues and playful contrasts.
  * **Spritz**: Desaturated, clean, slate-grey aesthetic.
  * **Rainbow**: High-contrast, clean-background accent system.
  * **Fruit Salad**: Warm-and-cool combinations.

### 2. Live Device Simulator (UI Mockup)
* Instant live previews of theme configurations directly in the browser.
* Switchable mock-screens simulating real device contexts:
  * **Lockscreen**: Clock, date, notifications, and lock indicator.
  * **Homescreen**: App shortcuts, dynamic-colored widgets, and search bar.
  * **Settings**: Real-time view of Android system settings list, switches, sliders, and navigation bar.

### 3. Dual connection modes for seamless customization
* **WebADB (WebUSB)**: Connect a computer to the phone via USB. Click "Connect" to pair and apply themes directly through the browser without needing a local ADB installation.
* **Local Server API**: A lightweight python server (`server.py`) serving the app and proxying settings commands locally. Highly recommended for Termux users on the phone using Wireless Debugging (`adb connect localhost:<port>`).
* **Direct (APK)**: Running the application natively on the device via a WebView wrapper, modifying secure system settings directly without any local servers or background PCs.

### 4. Direct Settings System Integrations
* Modifies Android's secure settings database via the `theme_customization_overlay_packages` key.
* Clean fallback logic: Automatically falls back to native `settings put` commands if execution is run locally with direct terminal write privileges.
* Safe escaping of JSON strings to prevent ADB target parsing errors.

---

## 🛠️ Fixes & Refinements in this Release

* **ADB Argument Escaping**: Fixed a critical issue where the JSON payload configuration could cause a `Bad arguments` setting error on the device. Now, the backend correctly wraps the JSON configuration payload when executing remote ADB commands.
* **Clean Fallback Execution**: Added fallback pathways in `server.py` in case `adb` is missing or unauthorized, allowing root/privileged local settings writes directly.
* **Native WebView Wrapper**: Added full WebView support and native JavaScript Interface bindings in `MainActivity.kt` for direct secure settings writes and permission state checking.

---

## 📦 Getting Started

### Direct Standalone APK (Recommended)
1. Install [monetizer.apk](monetizer.apk) on your Android device.
2. Run the following command **once** via ADB (from PC or local Termux shell) to grant the app secure settings write permission:
   ```bash
   adb shell pm grant com.example.monetizer android.permission.WRITE_SECURE_SETTINGS
   ```
3. Open the Monetizer app on your phone, choose your colors, and apply the theme system-wide in **Direct (APK)** mode.

### Local Server Method
1. Start the server on your Android phone using Termux:
   ```bash
   python3 server.py
   ```
2. Open `http://localhost:8000` in your web browser.

### WebADB Method
1. Open the interface on a secure connection (such as localhost).
2. Connect your device, enable **USB Debugging**, click **Connect WebADB (WebUSB)**, and choose your device.
