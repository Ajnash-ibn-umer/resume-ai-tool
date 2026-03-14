$job = Start-Job -ScriptBlock { & 'C:\Program Files\nodejs\gws.ps1' auth login --scopes drive,docs }
Start-Sleep -Seconds 10
$output = Receive-Job -Job $job
$output | Out-File "url.txt"
Stop-Job -Job $job -ErrorAction SilentlyContinue
