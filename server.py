import os
import json
import subprocess
import sys
from http.server import SimpleHTTPRequestHandler, HTTPServer

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class MonetizerHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_POST(self):
        if self.path == '/api/apply':
            self.handle_apply()
        elif self.path == '/api/reset':
            self.handle_reset()
        else:
            self.send_error(404, "Endpoint not found")

    def do_OPTIONS(self):
        # Support CORS preflight requests
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def handle_apply(self):
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            params = json.loads(post_data.decode('utf-8'))

            palette = params.get('system_palette')
            style = params.get('theme_style', 'TONAL_SPOT')
            source = params.get('color_source', 'preset')

            if not palette:
                self.send_json_response({"status": "error", "message": "Missing 'system_palette' parameter"}, 400)
                return

            theme_config = {
                "android.theme.customization.system_palette": palette,
                "android.theme.customization.theme_style": style,
                "android.theme.customization.color_source": source
            }
            config_str = json.dumps(theme_config)

            # Try ADB command first
            # Note: For remote adb shell, we wrap the JSON in single quotes because the ADB client
            # passes the arguments to a remote shell (sh -c) on the device which strips them.
            adb_cmd = ["adb", "shell", "settings", "put", "secure", "theme_customization_overlay_packages", f"'{config_str}'"]
            print(f"Executing: {' '.join(adb_cmd)}")
            
            try:
                res = subprocess.run(adb_cmd, capture_output=True, text=True, timeout=5)
                if res.returncode == 0:
                    self.send_json_response({"status": "success", "message": "Theme applied successfully via local ADB!"})
                    return
                else:
                    print(f"ADB failed: {res.stderr}")
                    # If ADB fails (e.g. no device connected), try falling back to direct local settings command
                    # (in case Termux runs with root or has settings write permissions)
                    print("Attempting local direct settings fallback...")
                    # Note: For local settings execution (no adb shell parsing), we pass config_str directly
                    # without single quotes, because subprocess passes it directly as a single argument.
                    fallback_cmd = ["settings", "put", "secure", "theme_customization_overlay_packages", config_str]
                    fallback_res = subprocess.run(fallback_cmd, capture_output=True, text=True, timeout=5)
                    if fallback_res.returncode == 0:
                        self.send_json_response({"status": "success", "message": "Theme applied successfully via direct local settings command!"})
                        return
                    else:
                        error_msg = f"ADB failed: {res.stderr.strip()}. Direct settings failed: {fallback_res.stderr.strip()}"
                        self.send_json_response({"status": "error", "message": error_msg}, 500)
                        return
            except subprocess.TimeoutExpired:
                self.send_json_response({"status": "error", "message": "Command execution timed out"}, 504)
            except FileNotFoundError:
                # adb binary not found, try direct settings fallback directly
                fallback_cmd = ["settings", "put", "secure", "theme_customization_overlay_packages", config_str]
                fallback_res = subprocess.run(fallback_cmd, capture_output=True, text=True, timeout=5)
                if fallback_res.returncode == 0:
                    self.send_json_response({"status": "success", "message": "Theme applied successfully via direct local settings command!"})
                else:
                    self.send_json_response({"status": "error", "message": "ADB is not installed and direct settings write failed."}, 500)

        except Exception as e:
            self.send_json_response({"status": "error", "message": str(e)}, 500)

    def handle_reset(self):
        try:
            print("Resetting theme settings...")
            adb_cmd = ["adb", "shell", "settings", "delete", "secure", "theme_customization_overlay_packages"]
            res = subprocess.run(adb_cmd, capture_output=True, text=True, timeout=5)
            if res.returncode == 0:
                self.send_json_response({"status": "success", "message": "Theme reset via ADB successfully!"})
                return
            else:
                # Try fallback
                fallback_cmd = ["settings", "delete", "secure", "theme_customization_overlay_packages"]
                fallback_res = subprocess.run(fallback_cmd, capture_output=True, text=True, timeout=5)
                if fallback_res.returncode == 0:
                    self.send_json_response({"status": "success", "message": "Theme reset via direct local settings successfully!"})
                else:
                    self.send_json_response({"status": "error", "message": "Failed to reset theme. ADB failed and direct settings deletion failed."}, 500)
        except Exception as e:
            self.send_json_response({"status": "error", "message": str(e)}, 500)

    def send_json_response(self, data, status_code=200):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

def run():
    print(f"Starting server on port {PORT}...")
    print(f"Serving files from: {DIRECTORY}")
    server_address = ('', PORT)
    httpd = HTTPServer(server_address, MonetizerHandler)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        httpd.server_close()
        sys.exit(0)

if __name__ == '__main__':
    run()
