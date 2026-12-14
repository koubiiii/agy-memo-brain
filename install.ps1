# agy-palace v2.0 One-Command Installer for Windows PowerShell (5.1 & 7+)
# Local usage:
#   .\install.ps1
#   .\install.ps1 doctor
#   .\install.ps1 uninstall
#   .\install.ps1 --project C:\path\to\workspace
# Remote usage:
#   irm https://raw.githubusercontent.com/koubiiii/agy-memo-brain/main/install.ps1 | iex

$__palaceScriptPath = ""
if ($null -ne $MyInvocation.MyCommand -and $null -ne $MyInvocation.MyCommand.PSObject.Properties["Path"]) {
  $__palaceScriptPath = [string]$MyInvocation.MyCommand.Path
}
$__palaceScriptRoot = if ($null -ne $PSScriptRoot) { [string]$PSScriptRoot } else { "" }
$__palaceIsFile = -not [string]::IsNullOrEmpty($__palaceScriptPath)
$__palaceArgList = New-Object 'System.Collections.Generic.List[string]'
if (($__palaceIsFile -or ($MyInvocation.InvocationName -eq "&")) -and $null -ne $args) {
  foreach ($item in $args) {
    if ($null -ne $item) { $__palaceArgList.Add([string]$item) }
  }
}
[string[]]$__palaceRawArgs = $__palaceArgList.ToArray()
$__palaceState = @{ ExitCode = 0 }

& {
  param(
    [string[]]$InputArgs = @(),
    [string]$ScriptRoot = "",
    [bool]$IsFile = $false,
    [hashtable]$State
  )

  $ErrorActionPreference = "Stop"
  $repoOwner = if ($env:AGY_PALACE_REPO) { $env:AGY_PALACE_REPO } else { "koubiiii/agy-memo-brain" }
  $branch = if ($env:AGY_PALACE_BRANCH) { $env:AGY_PALACE_BRANCH } else { "main" }

  function Find-NodeBinary {
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $candidates = @(
      "$env:ProgramFiles\nodejs\node.exe",
      "$env:LOCALAPPDATA\Programs\nodejs\node.exe",
      "$env:NVM_SYMLINK\node.exe",
      "$env:VOLTA_HOME\bin\node.exe",
      "$env:USERPROFILE\.volta\bin\node.exe",
      "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
    )
    foreach ($c in $candidates) {
      if (-not [string]::IsNullOrWhiteSpace($c) -and (Test-Path -LiteralPath $c -PathType Leaf)) {
        return $c
      }
    }
    return ""
  }

  $nodeBin = Find-NodeBinary
  if ([string]::IsNullOrEmpty($nodeBin)) {
    Write-Error "需要 Node.js >= 22.5.0（内置 node:sqlite）。请前往 https://nodejs.org/ 安装 Node.js 22 LTS 或 24+。" -ErrorAction Continue
    $State.ExitCode = 1
    return
  }

  $subcommands = @("install", "update", "uninstall", "doctor", "status", "mcp", "mcp-config", "-h", "--help")
  $hasSubcmd = ($InputArgs.Length -gt 0) -and ($subcommands -contains $InputArgs[0])
  $forwardList = New-Object 'System.Collections.Generic.List[string]'
  if (-not $hasSubcmd) { $forwardList.Add("install") }
  foreach ($a in $InputArgs) {
    if ($a -ne "--no-pause" -and $a -ne "--quiet") {
      $forwardList.Add([string]$a)
    }
  }

  function Invoke-InstallerScript {
    param([string]$InstallerMjs)
    $nodeArgs = New-Object 'System.Collections.Generic.List[string]'
    $nodeArgs.Add($InstallerMjs)
    foreach ($fa in $forwardList) { $nodeArgs.Add([string]$fa) }
    [string[]]$arr = $nodeArgs.ToArray()
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
      & $nodeBin @arr
      $State.ExitCode = $LASTEXITCODE
    } finally {
      $ErrorActionPreference = $prev
    }
  }

  # Case 1: Running directly from a local clone / extracted Windows release folder
  if ($IsFile -and -not [string]::IsNullOrWhiteSpace($ScriptRoot)) {
    $localManifest = Join-Path $ScriptRoot "plugin.json"
    $localInstaller = Join-Path (Join-Path $ScriptRoot "scripts") "install.mjs"
    if ((Test-Path -LiteralPath $localManifest) -and (Test-Path -LiteralPath $localInstaller)) {
      Invoke-InstallerScript -InstallerMjs $localInstaller
      return
    }
  }

  # Case 2: Remote one-line execution (`irm .../install.ps1 | iex`) — download GitHub ZIP via Node fetch
  $tmpRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("agy-palace-install-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
  New-Item -ItemType Directory -Path $tmpRoot -Force | Out-Null
  try {
    $zipPath = Join-Path $tmpRoot "repo.zip"
    $zipUrl = "https://github.com/$repoOwner/archive/refs/heads/$branch.zip"
    Write-Host "⬇️ 正在下载 agy-palace ($zipUrl) ..."
    & $nodeBin -e "fetch(process.argv[1]).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>require('fs').writeFileSync(process.argv[2],Buffer.from(b))).catch(e=>{console.error(e.message);process.exit(1)})" $zipUrl $zipPath
    if ($LASTEXITCODE -ne 0) {
      $State.ExitCode = 1
      return
    }
    Expand-Archive -LiteralPath $zipPath -DestinationPath $tmpRoot -Force
    $extracted = Get-ChildItem -LiteralPath $tmpRoot -Directory | Select-Object -First 1
    if ($null -eq $extracted) {
      throw "解压安装包失败"
    }
    Invoke-InstallerScript -InstallerMjs (Join-Path (Join-Path $extracted.FullName "scripts") "install.mjs")
  } finally {
    Remove-Item -LiteralPath $tmpRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
} -InputArgs $__palaceRawArgs -ScriptRoot $__palaceScriptRoot -IsFile $__palaceIsFile -State $__palaceState

if ($__palaceIsFile -and $__palaceState.ExitCode -ne 0) {
  exit $__palaceState.ExitCode
}
