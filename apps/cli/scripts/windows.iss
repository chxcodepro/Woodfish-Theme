#ifndef BuildVersion
  #define BuildVersion "8.7.8"
#endif
[Setup]
AppId={{03862015-B83A-470A-AC1C-11E9348A57BC}
AppName=Woodfish Nature
AppPublisher=chxcodepro
AppVersion={#BuildVersion}
VersionInfoVersion={#BuildVersion}.0
DefaultDirName={code:DefaultLocation}
DisableDirPage=no
DisableProgramGroupPage=yes
UsePreviousAppDir=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\..\dist
OutputBaseFilename=Woodfish-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=no
RestartApplications=no
UninstallDisplayIcon={app}\woodfish.exe

[Languages]
Name: "zhcn"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
Source: "..\out\release\woodfish.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\out\release\THIRD_PARTY_NOTICES-woodfish.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Woodfish Nature"; Filename: "{app}\woodfish.exe"; WorkingDir: "{app}"

[Code]
function GetDriveTypeW(lpRootPathName: string): Integer;
  external 'GetDriveTypeW@kernel32.dll stdcall';

function DefaultLocation(Param: string): string;
var
  Drive: string;
  I: Integer;
  FreeMB, TotalMB: Cardinal;
begin
  Result := ExpandConstant('{localappdata}\Programs\Woodfish Nature');
  for I := Ord('A') to Ord('Z') do begin
    Drive := Chr(I) + ':\';
    if (CompareText(Drive, AddBackslash(ExpandConstant('{sd}'))) <> 0) and
       (GetDriveTypeW(Drive) = 3) and GetSpaceOnDisk(Drive, True, FreeMB, TotalMB) and (FreeMB > 512) then begin
      Result := Drive + 'Programs\Woodfish Nature';
      Exit;
    end;
  end;
end;
