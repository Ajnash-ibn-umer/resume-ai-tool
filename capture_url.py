import subprocess
import time

try:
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

    start_time = time.time()
    url = None
    while time.time() - start_time < 15:
        line = proc.stdout.readline()
        if not line:
            break
        print(f"LINE: {line.strip()}")
        if "https://" in line:
            url = line.strip()
            with open("url.txt", "w") as f:
                f.write(url)
            break

    proc.terminate()
    if url:
        print(f"SUCCESS: Found URL")
    else:
        print("FAILED: URL not found in 15 seconds")

except Exception as e:
    print(f"ERROR: {e}")
