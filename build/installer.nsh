; Uninstalling also removes the "Start with Windows" entry. An update keeps it.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Tokka"
  ${endIf}
!macroend
