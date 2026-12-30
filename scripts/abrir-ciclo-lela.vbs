' Icono Panaderia Lela. El personal solo da clic.
' Inicio = ciclo. Cierre de la ventana = fin.
Option Explicit
Dim sh, fso, root, ps1
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
ps1 = root & "\scripts\icono-lela.ps1"
If Not fso.FileExists(ps1) Then
  MsgBox "No se encontro el arranque de Panaderia Lela. Extraiga de nuevo el ZIP y toque Inicio.bat.", 16, "Panaderia Lela"
  WScript.Quit 1
End If
sh.CurrentDirectory = root
sh.Environment("PROCESS")("GIT_TERMINAL_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_INTERACTIVE") = "0"
sh.Environment("PROCESS")("GCM_GUI_PROMPT") = "0"
sh.Environment("PROCESS")("GCM_CREDENTIAL_STORE") = "wincredman"
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & ps1 & """", 0, False
