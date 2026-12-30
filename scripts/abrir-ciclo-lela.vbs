' Arranque para personal: icono Panaderia Lela (sin abrir un .bat a mano).
' Hace el ciclo completo: subir datos, actualizar, encender.
Option Explicit
Dim sh, fso, root, bat
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
bat = root & "\Reiniciar.bat"
sh.CurrentDirectory = root
sh.Environment("PROCESS")("GIT_TERMINAL_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_INTERACTIVE") = "0"
sh.Environment("PROCESS")("GCM_GUI_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_CREDENTIAL_STORE") = "wincredman"
sh.Run """" & bat & """", 1, False
