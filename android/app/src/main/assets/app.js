// Material You theme engine and WebADB integration

// State management
let state = {
    baseColor: '#b1611c',
    themeStyle: 'TONAL_SPOT',
    colorSource: 'preset',
    connectionMode: 'webusb', // 'webusb' or 'local'
    adbDevice: null,
    localServerOk: false
};

// DOM Elements
const elColorPicker = document.getElementById('color-picker');
const elColorHexText = document.getElementById('color-hex-text');
const elSwatches = document.querySelectorAll('.swatch');
const elStyleCards = document.querySelectorAll('.style-card');
const elSourceRadios = document.querySelectorAll('input[name="color-source"]');
const elBtnModeWebusb = document.getElementById('btn-mode-webusb');
const elBtnModeLocal = document.getElementById('btn-mode-local');
const elPanelWebusb = document.getElementById('panel-webusb');
const elPanelLocal = document.getElementById('panel-local');
const elBtnConnectUsb = document.getElementById('btn-connect-usb');
const elBtnCheckServer = document.getElementById('btn-check-server');
const elBtnApplyTheme = document.getElementById('btn-apply-theme');
const elBtnResetTheme = document.getElementById('btn-reset-theme');
const elBtnCopyCommand = document.getElementById('btn-copy-command');
const elTerminalLogs = document.getElementById('terminal-logs');
const elGlobalStatus = document.getElementById('global-connection-status');
const elPhoneTabs = document.querySelectorAll('.phone-tab');
const elScreenViews = document.querySelectorAll('.screen-view');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    updateThemeColors();
    detectAndroidAPKMode();
    checkLocalServerStatus(true); // check status silently on load
});

// Logger helper
function log(msg, type = 'system') {
    const time = new Date().toLocaleTimeString();
    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    line.textContent = `[${time}] ${msg}`;
    elTerminalLogs.appendChild(line);
    elTerminalLogs.scrollTop = elTerminalLogs.scrollHeight;
}

// ----------------------------------------------------
// UI EVENT LISTENERS
// ----------------------------------------------------
function setupEventListeners() {
    // Color Picker & Hex Text Interaction
    elColorPicker.addEventListener('input', (e) => {
        const hex = e.target.value;
        elColorHexText.value = hex.substring(1).toUpperCase();
        state.baseColor = hex;
        removeActiveSwatches();
        updateThemeColors();
    });

    elColorHexText.addEventListener('input', (e) => {
        let hex = e.target.value.trim();
        if (hex.length === 6 && /^[0-9A-Fa-f]{6}$/.test(hex)) {
            state.baseColor = '#' + hex;
            elColorPicker.value = '#' + hex;
            removeActiveSwatches();
            updateThemeColors();
        }
    });

    // Swatches selection
    elSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            removeActiveSwatches();
            swatch.classList.add('active');
            const color = swatch.getAttribute('data-color');
            state.baseColor = '#' + color;
            elColorPicker.value = '#' + color;
            elColorHexText.value = color.toUpperCase();
            updateThemeColors();
            log(`Preset selected: #${color.toUpperCase()}`);
        });
    });

    // Theme style cards selector
    elStyleCards.forEach(card => {
        card.addEventListener('click', () => {
            elStyleCards.forEach(c => {
                c.classList.remove('active');
                c.setAttribute('aria-checked', 'false');
            });
            card.classList.add('active');
            card.setAttribute('aria-checked', 'true');
            state.themeStyle = card.getAttribute('data-style');
            updateThemeColors();
            log(`Style changed: ${state.themeStyle}`);
        });
    });

    // Extraction source radios
    elSourceRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.colorSource = e.target.value;
            log(`Extraction source set to: ${state.colorSource}`);
        });
    });

    // Mode tabs switcher
    elBtnModeWebusb.addEventListener('click', () => {
        state.connectionMode = 'webusb';
        deactivateAllConnectionTabs();
        elBtnModeWebusb.classList.add('active');
        elPanelWebusb.classList.add('active');
        updateGlobalConnectionStatus();
    });

    elBtnModeLocal.addEventListener('click', () => {
        state.connectionMode = 'local';
        deactivateAllConnectionTabs();
        elBtnModeLocal.classList.add('active');
        elPanelLocal.classList.add('active');
        updateGlobalConnectionStatus();
    });

    // Connection button events
    elBtnConnectUsb.addEventListener('click', connectWebADB);
    elBtnCheckServer.addEventListener('click', () => checkLocalServerStatus(false));

    // Screen preview tab switcher
    elPhoneTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            elPhoneTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const targetScreen = tab.getAttribute('data-screen');
            
            elScreenViews.forEach(view => {
                view.classList.remove('active');
                if (view.id === `screen-${targetScreen}`) {
                    view.classList.add('active');
                }
            });
        });
    });

    // Action button events
    elBtnApplyTheme.addEventListener('click', applyTheme);
    elBtnResetTheme.addEventListener('click', resetTheme);
    elBtnCopyCommand.addEventListener('click', copyADBCommand);
}

function removeActiveSwatches() {
    elSwatches.forEach(s => s.classList.remove('active'));
}

// Update UI status indicators
function updateGlobalConnectionStatus() {
    const pill = elGlobalStatus;
    const dot = pill.querySelector('.status-dot');
    const text = pill.querySelector('.status-text');

    pill.className = 'connection-status-pill';
    
    if (state.connectionMode === 'webusb') {
        if (state.adbDevice) {
            pill.classList.add('connected');
            text.textContent = 'WebADB Connected';
        } else {
            text.textContent = 'WebADB Ready';
        }
    } else if (state.connectionMode === 'local') {
        if (state.localServerOk) {
            pill.classList.add('connected');
            text.textContent = 'Local Server Active';
        } else {
            pill.classList.add('error');
            text.textContent = 'Server Offline';
        }
    } else if (state.connectionMode === 'apk') {
        if (window.AndroidApp && window.AndroidApp.checkPermission && window.AndroidApp.checkPermission()) {
            pill.classList.add('connected');
            text.textContent = 'APK Ready (Authorized)';
        } else {
            pill.classList.add('error');
            text.textContent = 'APK Unauthorized';
        }
    }
}

// ----------------------------------------------------
// MONET COLOR GENERATION & MAPPING
// ----------------------------------------------------
function updateThemeColors() {
    const palettes = generateMaterialPalette(state.baseColor, state.themeStyle);
    
    // Inject CSS variables to document root
    const root = document.documentElement;
    
    // Core accent mappings
    root.style.setProperty('--md-sys-color-primary', palettes.primary);
    root.style.setProperty('--md-sys-color-on-primary', palettes.onPrimary);
    root.style.setProperty('--md-sys-color-primary-container', palettes.primaryContainer);
    root.style.setProperty('--md-sys-color-on-primary-container', palettes.onPrimaryContainer);

    root.style.setProperty('--md-sys-color-secondary', palettes.secondary);
    root.style.setProperty('--md-sys-color-on-secondary', palettes.onSecondary);
    root.style.setProperty('--md-sys-color-secondary-container', palettes.secondaryContainer);
    root.style.setProperty('--md-sys-color-on-secondary-container', palettes.onSecondaryContainer);

    root.style.setProperty('--md-sys-color-tertiary', palettes.tertiary);
    root.style.setProperty('--md-sys-color-on-tertiary', palettes.onTertiary);
    root.style.setProperty('--md-sys-color-tertiary-container', palettes.tertiaryContainer);
    root.style.setProperty('--md-sys-color-on-tertiary-container', palettes.onTertiaryContainer);

    // Neutral mappings
    root.style.setProperty('--md-sys-color-surface', palettes.surface);
    root.style.setProperty('--md-sys-color-on-surface', palettes.onSurface);
    root.style.setProperty('--md-sys-color-background', palettes.background);
    root.style.setProperty('--md-sys-color-on-background', palettes.onBackground);
    root.style.setProperty('--md-sys-color-outline', palettes.outline);

    // Update Bottom detail panel text and colors
    document.querySelector('.chip-hex-val.text-primary').textContent = palettes.primary;
    document.querySelector('.chip-hex-val.text-secondary').textContent = palettes.secondary;
    document.querySelector('.chip-hex-val.text-tertiary').textContent = palettes.tertiary;
    document.querySelector('.chip-hex-val.text-surface').textContent = palettes.surface;
    document.querySelector('.chip-hex-val.text-background').textContent = palettes.background;
}

// Custom Material You style palette generator
function generateMaterialPalette(hex, style) {
    const hsl = hexToHsl(hex);
    let h = hsl.h;
    let s = hsl.s;

    // Default multipliers matching TONAL_SPOT style
    let satMulA1 = 1.0;
    let satMulA2 = 0.3;
    let satMulA3 = 0.5;
    let satMulN1 = 0.05;
    let satMulN2 = 0.08;
    let hueShiftA3 = 60;

    // Apply adjustments based on ThemeStyle
    switch(style) {
        case 'VIBRANT':
            satMulA1 = 1.25;
            satMulA2 = 0.7;
            satMulA3 = 0.9;
            satMulN1 = 0.06;
            satMulN2 = 0.12;
            hueShiftA3 = 120;
            break;
        case 'EXPRESSIVE':
            satMulA1 = 1.25;
            satMulA2 = 0.9;
            satMulA3 = 1.25;
            satMulN1 = 0.08;
            satMulN2 = 0.16;
            hueShiftA3 = 180; // Complementary
            break;
        case 'SPRITZ':
            satMulA1 = 0.1;
            satMulA2 = 0.05;
            satMulA3 = 0.05;
            satMulN1 = 0.01;
            satMulN2 = 0.02;
            hueShiftA3 = 30;
            break;
        case 'RAINBOW':
            satMulA1 = 1.2;
            satMulA2 = 0.4;
            satMulA3 = 0.8;
            satMulN1 = 0.02;
            satMulN2 = 0.04;
            hueShiftA3 = 60;
            break;
        case 'FRUIT_SALAD':
            satMulA1 = 0.9;
            satMulA2 = 0.9;
            satMulA3 = 0.7;
            satMulN1 = 0.05;
            satMulN2 = 0.08;
            hueShiftA3 = -50;
            break;
    }

    // Clamp saturation values to [0, 100]
    const sA1 = Math.min(100, Math.max(0, s * satMulA1));
    const sA2 = Math.min(100, Math.max(0, s * satMulA2));
    const sA3 = Math.min(100, Math.max(0, s * satMulA3));
    const sN1 = Math.min(100, Math.max(0, s * satMulN1));
    const sN2 = Math.min(100, Math.max(0, s * satMulN2));

    // Core mapping shades
    return {
        // Primary (A1 - Tone 40, On-primary - Tone 100, Container - Tone 90, On-container - Tone 10)
        primary: hslToHex(h, sA1, 40),
        onPrimary: hslToHex(h, sA1, 100),
        primaryContainer: hslToHex(h, sA1, 90),
        onPrimaryContainer: hslToHex(h, sA1, 10),
        
        // Secondary (A2)
        secondary: hslToHex(h, sA2, 40),
        onSecondary: hslToHex(h, sA2, 100),
        secondaryContainer: hslToHex(h, sA2, 90),
        onSecondaryContainer: hslToHex(h, sA2, 10),

        // Tertiary (A3)
        tertiary: hslToHex((h + hueShiftA3 + 360) % 360, sA3, 40),
        onTertiary: hslToHex((h + hueShiftA3 + 360) % 360, sA3, 100),
        tertiaryContainer: hslToHex((h + hueShiftA3 + 360) % 360, sA3, 90),
        onTertiaryContainer: hslToHex((h + hueShiftA3 + 360) % 360, sA3, 10),

        // Neutral 1 for surface/background
        background: hslToHex(h, sN1, 6), // Tone 6
        onBackground: hslToHex(h, sN1, 90), // Tone 90
        surface: hslToHex(h, sN1, 12), // Tone 12
        onSurface: hslToHex(h, sN1, 90),

        // Neutral 2 for outline
        outline: hslToHex(h, sN2, 50),
        error: '#ba1a1a',
        onError: '#ffffff'
    };
}

// HSL utilities
function hexToHsl(hex) {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;

    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; // achromatic
    } else {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h, s, l) {
    h /= 360;
    s /= 100;
    l /= 100;
    let r, g, b;

    if (s === 0) {
        r = g = b = l; // achromatic
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }

    const toHex = x => {
        const hex = Math.round(x * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// ----------------------------------------------------
// CONNECTION ACTIONS & ADB LOGIC
// ----------------------------------------------------
async function connectWebADB() {
    log("Requesting USB devices via WebUSB...", "system");
    elBtnConnectUsb.disabled = true;
    
    const pill = elGlobalStatus;
    pill.className = 'connection-status-pill connecting';
    pill.querySelector('.status-text').textContent = 'Connecting USB...';

    try {
        const transport = await Adb.open("WebUSB");
        log("WebUSB transport opened. Authorizing ADB handshake...", "system");
        
        state.adbDevice = await transport.connectAdb("host::", (pubkey) => {
            log("🔒 Tap 'Allow USB Debugging' on your phone's screen now!", "error");
        });

        log(`🎉 Device Connected! Banner: ${state.adbDevice.banner.trim()}`, "success");
        updateGlobalConnectionStatus();
    } catch(err) {
        log(`Connection failed: ${err.message}`, "error");
        state.adbDevice = null;
        updateGlobalConnectionStatus();
    } finally {
        elBtnConnectUsb.disabled = false;
    }
}

// Check local Python REST API status
async function checkLocalServerStatus(silent = false) {
    if (!silent) log("Checking local Python server status...", "system");
    
    try {
        const res = await fetch('/api/apply', {
            method: 'OPTIONS'
        });
        if (res.ok) {
            state.localServerOk = true;
            if (!silent) log("Local Python Server is ONLINE!", "success");
        } else {
            state.localServerOk = false;
            if (!silent) log("Local Server returned unexpected status code.", "error");
        }
    } catch(err) {
        state.localServerOk = false;
        if (!silent) log(`Local Server Offline: ${err.message}`, "error");
    }
    updateGlobalConnectionStatus();
}

// Execute ADB shell command
async function runShellCommand(cmd) {
    if (!state.adbDevice) {
        throw new Error("WebADB device not connected. Connect via USB first.");
    }
    
    log(`Running ADB command: ${cmd}`, "command");
    const shell = await state.adbDevice.shell(cmd);
    
    let output = "";
    while (true) {
        const response = await shell.receive();
        if (response.cmd === "CLSE") {
            break;
        }
        if (response.cmd === "WRTE") {
            const text = new TextDecoder().decode(response.data);
            output += text;
            await shell.send("OKAY");
        }
    }
    return output;
}

// ----------------------------------------------------
// THEME APPLICATION ACTION IMPLEMENTATIONS
// ----------------------------------------------------
function getThemeSettingsJSON() {
    const rawHex = state.baseColor.substring(1).toUpperCase(); // remove '#'
    return {
        system_palette: rawHex,
        theme_style: state.themeStyle,
        color_source: state.colorSource
    };
}

function getSettingsCommandString() {
    const payload = getThemeSettingsJSON();
    const overlayStr = JSON.stringify({
        "android.theme.customization.system_palette": payload.system_palette,
        "android.theme.customization.theme_style": payload.theme_style,
        "android.theme.customization.color_source": payload.color_source
    });
    return `settings put secure theme_customization_overlay_packages '${overlayStr}'`;
}

async function applyTheme() {
    elBtnApplyTheme.disabled = true;
    const settingsJSON = getThemeSettingsJSON();
    
    log("Applying theme customization...", "system");
    
    if (state.connectionMode === 'webusb') {
        if (!state.adbDevice) {
            log("Error: No WebADB connection active. Connect via WebUSB first.", "error");
            elBtnApplyTheme.disabled = false;
            return;
        }
        try {
            const cmd = getSettingsCommandString();
            const output = await runShellCommand(cmd);
            if (output.trim()) {
                log(`Command output: ${output}`, "system");
            }
            log("Theme applied successfully! Your phone UI colors should update immediately.", "success");
        } catch(err) {
            log(`WebADB Apply Failed: ${err.message}`, "error");
        }
    } else if (state.connectionMode === 'local') {
        // Local REST API Mode
        log("Sending request to local Python server...", "system");
        try {
            const res = await fetch('/api/apply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settingsJSON)
            });
            const data = await res.json();
            if (data.status === 'success') {
                log(`Success: ${data.message}`, "success");
            } else {
                log(`Server Error: ${data.message}`, "error");
            }
        } catch(err) {
            log(`Server communication failed: ${err.message}`, "error");
        }
    } else if (state.connectionMode === 'apk') {
        if (!window.AndroidApp) {
            log("Error: Native AndroidApp interface not found.", "error");
            elBtnApplyTheme.disabled = false;
            return;
        }
        try {
            const rawHex = settingsJSON.system_palette;
            const res = window.AndroidApp.applyTheme(rawHex, settingsJSON.theme_style, settingsJSON.color_source);
            if (res === "SUCCESS") {
                log("Theme applied successfully directly on your device!", "success");
                window.AndroidApp.showToast("Theme applied successfully!");
            } else if (res === "PERMISSION_DENIED") {
                log("Failed: WRITE_SECURE_SETTINGS permission is not granted.", "error");
                window.AndroidApp.showToast("Failed: Permission missing!");
            } else {
                log(`Failed: ${res}`, "error");
                window.AndroidApp.showToast(`Failed: ${res}`);
            }
        } catch (err) {
            log(`APK Apply Exception: ${err.message}`, "error");
        }
    }
    elBtnApplyTheme.disabled = false;
}

async function resetTheme() {
    elBtnResetTheme.disabled = true;
    log("Resetting theme customizations...", "system");

    if (state.connectionMode === 'webusb') {
        if (!state.adbDevice) {
            log("Error: No WebADB connection active.", "error");
            elBtnResetTheme.disabled = false;
            return;
        }
        try {
            const cmd = "settings delete secure theme_customization_overlay_packages";
            await runShellCommand(cmd);
            log("Theme configurations cleared. Reverted to system defaults.", "success");
        } catch(err) {
            log(`WebADB Reset Failed: ${err.message}`, "error");
        }
    } else if (state.connectionMode === 'local') {
        // Local REST API Mode
        try {
            const res = await fetch('/api/reset', { method: 'POST' });
            const data = await res.json();
            if (data.status === 'success') {
                log(`Success: ${data.message}`, "success");
            } else {
                log(`Server Error: ${data.message}`, "error");
            }
        } catch(err) {
            log(`Server communication failed: ${err.message}`, "error");
        }
    } else if (state.connectionMode === 'apk') {
        if (!window.AndroidApp) {
            log("Error: Native AndroidApp interface not found.", "error");
            elBtnResetTheme.disabled = false;
            return;
        }
        try {
            const res = window.AndroidApp.resetTheme();
            if (res === "SUCCESS") {
                log("Theme configuration reset successfully!", "success");
                window.AndroidApp.showToast("Theme reset successfully!");
            } else if (res === "PERMISSION_DENIED") {
                log("Failed: WRITE_SECURE_SETTINGS permission is not granted.", "error");
                window.AndroidApp.showToast("Failed: Permission missing!");
            } else {
                log(`Failed: ${res}`, "error");
                window.AndroidApp.showToast(`Failed: ${res}`);
            }
        } catch (err) {
            log(`APK Reset Exception: ${err.message}`, "error");
        }
    }
    elBtnResetTheme.disabled = false;
}

function copyADBCommand() {
    const cmd = "adb shell " + getSettingsCommandString();
    navigator.clipboard.writeText(cmd).then(() => {
        log("Copied command to clipboard!", "success");
    }).catch(err => {
        log("Failed to copy command: " + err, "error");
    });
}

function detectAndroidAPKMode() {
    if (window.AndroidApp) {
        log("Running inside native Android App. Enabling direct settings mode.", "success");
        const tabContainer = document.querySelector('.connection-modes');
        
        const apkTab = document.createElement('button');
        apkTab.type = 'button';
        apkTab.className = 'mode-tab active';
        apkTab.id = 'btn-mode-apk';
        apkTab.textContent = 'Direct (APK)';
        
        document.getElementById('btn-mode-webusb').classList.remove('active');
        document.getElementById('btn-mode-local').classList.remove('active');
        
        tabContainer.appendChild(apkTab);
        
        const actionsContainer = document.querySelector('.connector-actions');
        
        document.getElementById('panel-webusb').classList.remove('active');
        document.getElementById('panel-local').classList.remove('active');
        
        const apkPanel = document.createElement('div');
        apkPanel.id = 'panel-apk';
        apkPanel.className = 'connector-subpanel active';
        
        apkPanel.innerHTML = `
            <div class="server-status">
                <span class="status-label">APK Status:</span>
                <span class="server-url" id="apk-permission-status">Checking Permissions...</span>
            </div>
            <button type="button" class="secondary-btn" id="btn-check-apk-perm" style="margin-bottom: 10px;">
                Check WRITE_SECURE_SETTINGS
            </button>
            <div class="tip-text" style="text-align: left; margin-top: 5px;">
                To use Direct Mode, you must grant the WRITE_SECURE_SETTINGS permission to this app via ADB once:<br>
                <code style="display: block; background: rgba(0,0,0,0.2); padding: 5px; margin-top: 5px; word-break: break-all; border-radius: 4px;" id="apk-adb-command">adb shell pm grant com.example.monetizer android.permission.WRITE_SECURE_SETTINGS</code>
                <button type="button" class="secondary-btn" id="btn-copy-apk-cmd" style="padding: 2px 6px; font-size: 0.8rem; margin-top: 5px;">Copy Permission Command</button>
            </div>
        `;
        actionsContainer.appendChild(apkPanel);
        
        state.connectionMode = 'apk';
        updateGlobalConnectionStatus();
        
        apkTab.addEventListener('click', () => {
            state.connectionMode = 'apk';
            deactivateAllConnectionTabs();
            apkTab.classList.add('active');
            apkPanel.classList.add('active');
            updateGlobalConnectionStatus();
        });
        
        document.getElementById('btn-check-apk-perm').addEventListener('click', checkApkPermission);
        document.getElementById('btn-copy-apk-cmd').addEventListener('click', () => {
            const cmd = document.getElementById('apk-adb-command').textContent;
            navigator.clipboard.writeText(cmd).then(() => {
                log("Permission command copied to clipboard!", "success");
            });
        });
        
        checkApkPermission();
    }
}

function deactivateAllConnectionTabs() {
    document.getElementById('btn-mode-webusb').classList.remove('active');
    document.getElementById('btn-mode-local').classList.remove('active');
    const apkTab = document.getElementById('btn-mode-apk');
    if (apkTab) apkTab.classList.remove('active');
    
    document.getElementById('panel-webusb').classList.remove('active');
    document.getElementById('panel-local').classList.remove('active');
    const apkPanel = document.getElementById('panel-apk');
    if (apkPanel) apkPanel.classList.remove('active');
}

function checkApkPermission() {
    if (window.AndroidApp && window.AndroidApp.checkPermission) {
        const hasPerm = window.AndroidApp.checkPermission();
        const statusEl = document.getElementById('apk-permission-status');
        if (hasPerm) {
            statusEl.textContent = "Authorized (WRITE_SECURE_SETTINGS Granted)";
            statusEl.style.color = "#4caf50";
            log("WRITE_SECURE_SETTINGS permission is active.", "success");
        } else {
            statusEl.textContent = "Unauthorized (WRITE_SECURE_SETTINGS Missing)";
            statusEl.style.color = "#f44336";
            log("WRITE_SECURE_SETTINGS permission is missing. Please run the ADB command to grant it.", "error");
        }
        updateGlobalConnectionStatus();
    }
}
