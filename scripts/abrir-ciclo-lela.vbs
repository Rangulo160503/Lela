' Arranque para personal: icono Panaderia Lela (sin abrir un .bat a mano).
' Hace el ciclo completo: subir datos, actualizar, encender.
Option Explicit
Dim sh, fso, root, bat
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
bat = root & "\Reiniciar.bat"
sh.CurrentDirectory = root
sh.Run """" & bat & """", 1, False
