Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = dir
cliPath = fso.BuildPath(dir, "cli.js")
nodeExe = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Programs\nodejs-24\node.exe"
If fso.FileExists(nodeExe) Then
  shell.Run """" & nodeExe & """ """ & cliPath & """ start-daemon --relaunch --focus", 0, False
Else
  shell.Run "cmd /c node """ & cliPath & """ start-daemon --relaunch --focus", 0, False
End If
