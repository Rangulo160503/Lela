' Icono Panaderia Lela. El personal solo da clic.
' Si la caja ya esta abierta, no la apaga: solo sube datos.
Option Explicit
Dim sh, fso, root, ps1
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
ps1 = root & "\scripts\icono-lela.ps1"
sh.CurrentDirectory = root
sh.Environment("PROCESS")("GIT_TERMINAL_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_INTERACTIVE") = "0"
sh.Environment("PROCESS")("GCM_GUI_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_CREDENTIAL_STORE") = "wincredman"
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & ps1 & """", 0, False
