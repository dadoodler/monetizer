# Monetizer: Material You Customizer for Android

Monetizer is a premium web application that allows you to customize the Material You (Monet) theme colors of your Android device. It generates and applies custom color configurations dynamically, featuring an interactive live preview of a mock Android UI.

## Features

- **Interactive Seed Color Picker**: Select any color using the color wheel or hex values.
- **Dynamic Palette Generator**: A custom JavaScript implementation of Android's Monet engine generates Primary, Secondary, Tertiary, and Neutral tonal strips in real-time.
- **Theme Style Support**: Toggle between Android theme style algorithms:
  - `Tonal Spot` (Default Android balanced style)
  - `Vibrant` (High-saturation, energetic colors)
  - `Expressive` (Bold combinations with shifted tertiary hues)
  - `Spritz` (Clean, desaturated, slate-grey style)
  - `Rainbow` (Saturated accents with clean backgrounds)
  - `Fruit Salad` (Playful warm-and-cool combinations)
- **Live Device UI Simulator**: Preview your scheme instantly on lockscreen, homescreen (with widgets), and system settings previews.
- **Dual Connection Modes**:
  1. **WebADB (WebUSB)**: Apply themes directly from a desktop browser by plugging in your phone. No installation required.
  2. **Local Python API**: Connect Termux on the phone to wireless debugging, and let the background Python server apply themes locally.

---

## How to Run & Use the Application

### Step 1: Start the Local Server in Termux

Run the following command to start the Python web server:
```bash
python3 ~/monetizer-web/server.py
```
This will host the web interface at `http://localhost:8000`.

### Step 2: Open the Interface

1. **On your Phone (Local Mode)**: Open Chrome or any web browser and go to `http://localhost:8000`.
2. **On your Computer (WebADB Mode)**: Connect your phone to your computer via USB. Find the local IP address of your phone on your Wi-Fi network (or use `adb reverse tcp:8000 tcp:8000`) and open `http://<phone-ip>:8000` or open it locally if you copy the folder to your PC.
   > **Note**: WebUSB requires a secure context (`localhost` or `https://`). Opening the page via `http://localhost:8000` on the phone or a computer port-forwarded via USB will enable WebADB.

---

## Method A: Connecting via WebADB (Recommended for PC users)

1. Open **Developer Options** on your Android device and enable **USB Debugging**.
2. Connect your phone to your PC via a USB cable.
3. If running, stop the native ADB server on your PC (`adb kill-server`) so it doesn't block the browser.
4. On the Monetizer web page, click **Connect WebADB (WebUSB)**.
5. Select your device from the browser prompt and authorize it.
6. A prompt will appear on your phone asking to "Allow USB Debugging". Check "Always allow" and tap **OK**.
7. Customize your colors on the screen, and click **Apply Theme System-Wide**!

---

## Method B: Local execution (Recommended for Termux users on phone)

If you are running the app directly on your phone in Termux, you can use local Wireless Debugging:
1. Enable **Wireless Debugging** in Developer Options.
2. In Termux, install the tools:
   ```bash
   pkg install android-tools
   ```
3. Pair Termux with your device (using the port and pairing code shown in Wireless Debugging settings):
   ```bash
   adb pair localhost:<pairing-port>
   ```
4. Connect Termux to your device (using the main debugging port):
   ```bash
   adb connect localhost:<debugging-port>
   ```
6. Ensure the Python server (`server.py`) is running.
7. Toggle the Connection Mode to **Local Server API** in the web interface.
8. Customize your colors, click **Apply Theme System-Wide**, and the Python backend will run the command directly on your local device!

---

## Method C: Direct Standalone APK (Recommended for Phone-only customization)

You can download and install the pre-compiled native app on your phone directly, allowing you to apply themes without any background PC connections or Python/Termux servers!

1. Download and install [monetizer.apk](monetizer.apk) on your Android device.
2. Enable **USB Debugging** or **Wireless Debugging** in Developer Options on your phone.
3. Plug your phone into your PC (or use a local shell like Termux on your phone) and run the following command **once** via ADB to grant the app secure settings write permission:
   ```bash
   adb shell pm grant com.example.monetizer android.permission.WRITE_SECURE_SETTINGS
   ```
4. Open the **Monetizer** app on your phone, choose your desired colors/styles, select **Direct (APK)** mode, and tap **Apply Theme System-Wide**!

---

## Under the Hood: Android Configuration Details

The application modifies the `Settings.Secure` table using the `theme_customization_overlay_packages` key. It generates a configuration JSON string formatted as follows:

```json
{
  "android.theme.customization.system_palette": "HEX_COLOR",
  "android.theme.customization.theme_style": "STYLE_NAME",
  "android.theme.customization.color_source": "preset"
}
```

To clear all customization overlays and return to default wallpaper extraction:
```bash
adb shell settings delete secure theme_customization_overlay_packages
```
