import subprocess
import time
import os

try:
    if os.path.exists("url.txt"):
        os.remove("url.txt")

    proc = subprocess.Popen(
        [
            "powershell",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            r"C:\Program Files\nodejs\gws.ps1",
            "auth",
            "login",
            "--scopes",
            "drive,docs",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )

    url_found = False
    # Wait for URL to appear and write to file
    while True:
        line = proc.stdout.readline()
        if not line:
            break
        print(line.strip())
        if "https://" in line and not url_found:
            url = line.strip()
            with open("url.txt", "w") as f:
                f.write(url)
            url_found = True
            print("---URL_CAPTURED---")
        
        # Keep it running to listen on the callback port
        # The process will be terminated when the browser flow completes or we kill it

except Exception as e:
    print(f"ERROR: {e}")
