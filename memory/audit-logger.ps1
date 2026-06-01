<#
.SYNOPSIS
  Structured Execution Audit Logger — appends one JSONL record per tool call.
.DESCRIPTION
  Routes: JSONL -> audit-YYYY-MM-DD.jsonl; optionally tool-usage.md + settlement-log.md
  OUTPUTS: The JSON record as a string.
#>

param(
  [Parameter(Mandatory=$true)][string]$Tool,
  [Parameter(Mandatory=$true)][string]$Args,
  [Parameter(Mandatory=$false)][string]$ToolGroup = "other",
  [Parameter(Mandatory=$false)][int]$DurationMs = 0,
  [Parameter(Mandatory=$false)][string]$Error = "",
  [Parameter(Mandatory=$false)][string]$Decision = "allowed",
  [Parameter(Mandatory=$false)][string]$MatchedGuardrails = "",
  [Parameter(Mandatory=$false)][string]$VarianceClass = "auto",
  [Parameter(Mandatory=$false)][bool]$ApprovalRequired = $false,
  [Parameter(Mandatory=$false)][string]$FrictionOutput = "",
  [Parameter(Mandatory=$false)][int]$FallbackChain = 0,
  [Parameter(Mandatory=$false)][string]$Sink = "audit-only",
  [Parameter(Mandatory=$false)][bool]$CheckpointUpdate = $false,
  [Parameter(Mandatory=$false)][string]$TurnSeq = "0"
)

$memoryDir = "C:\Users\Administrator\.openclaw\workspace\main\memory"
$dateStamp = Get-Date -Format "yyyy-MM-dd"
$datetimeIso = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss+08:00")

$sessionEnv = [Environment]::GetEnvironmentVariable("SESSION_KEY")
if (-not $sessionEnv) { $sessionEnv = "unknown" }

$truncArgs = $Args
if ($truncArgs.Length -gt 120) { $truncArgs = $truncArgs.Substring(0, 120) }

$matchStatus = "unmatched"
if ($MatchedGuardrails -ne "" -and $MatchedGuardrails.Trim() -ne "") {
  $matchStatus = "matched"
}

$guardArr = @()
if ($MatchedGuardrails -ne "" -and $MatchedGuardrails.Trim() -ne "") {
  $guardArr = $MatchedGuardrails -split ";"
}

$frictionVal = if ($FrictionOutput -ne "") { $FrictionOutput } else { $null }
$errVal = if ($Error -ne "") { $Error } else { $null }
$appReqStr = if ($ApprovalRequired) { "true" } else { "false" }
$ckpStr = if ($CheckpointUpdate) { "true" } else { "false" }

# Build JSON using explicit string construction to avoid PS pipeline bugs
$jsonLine = '{"ts":"' + $datetimeIso + '","session_id":"' + $sessionEnv + '","turn_seq":' + $TurnSeq + ',"tool":"' + $Tool.Replace('"','\"') + '","tool_group":"' + $ToolGroup + '","args_summary":"' + $truncArgs.Replace('"','\"') + '","match_status":"' + $matchStatus + '","matched_guardrails":' + ($guardArr | ConvertTo-Json -Compress) + ',"variance_class":"' + $VarianceClass + '","decision":"' + $Decision + '","approval_required":' + $appReqStr

if ($frictionVal) {
  $jsonLine = $jsonLine + ',"friction_output":"' + $frictionVal.Replace('"','\"') + '"'
} else {
  $jsonLine = $jsonLine + ',"friction_output":null'
}

$jsonLine = $jsonLine + ',"fallback_chain":' + $FallbackChain + ',"duration_ms":' + $DurationMs

if ($errVal) {
  $jsonLine = $jsonLine + ',"error":"' + $errVal.Replace('"','\"') + '"'
} else {
  $jsonLine = $jsonLine + ',"error":null'
}

$jsonLine = $jsonLine + ',"sink":"' + $Sink + '","checkpoint_update":' + $ckpStr + '}'

# Write JSONL file
$jsonlPath = Join-Path $memoryDir "audit-$dateStamp.jsonl"
Add-Content -Path $jsonlPath -Value $jsonLine -Encoding UTF8

# === Sink: tool-usage-log.md ===
$sinkLower = $Sink.ToLower()
if ($sinkLower.Contains("tool-usage")) {
  $usagePath = Join-Path $memoryDir "tool-usage-log.md"
  $shortTime = Get-Date -Format "HH:mm"
  $statusSymbol = ":heavy_check_mark:"
  if ($Error -ne "") { $statusSymbol = ":red_circle:" }
  $tArgs = $truncArgs
  if ($tArgs.Length -gt 80) { $tArgs = $tArgs.Substring(0, 80) }
  $tArgs = $tArgs.Replace("|", "vbar")
  $line = "| $shortTime | $Tool | $tArgs | $statusSymbol | ${DurationMs}ms | $matchStatus |"
  Add-Content -Path $usagePath -Value $line -Encoding UTF8
}

# === Sink: settlement-log.md ===
if ($sinkLower.Contains("settlement")) {
  $settlePath = Join-Path $memoryDir "settlement-log.md"
  $shortDt = Get-Date -Format "yyyy-MM-dd HH:mm"
  $resultSymbol = ":heavy_check_mark:"
  if ($Error -ne "") { $resultSymbol = ":cross_mark:" }
  $failClass = "N"
  if ($Error -ne "") { $failClass = "S" }
  $errMsg = "ok"
  if ($Error -ne "") { $errMsg = $Error }
  $settleArgs = $truncArgs
  if ($settleArgs.Length -gt 50) { $settleArgs = $settleArgs.Substring(0, 50) }
  $line = "$shortDt | $Tool $settleArgs | $resultSymbol $failClass | ${DurationMs}ms | $errMsg"
  Add-Content -Path $settlePath -Value $line -Encoding UTF8
}

Write-Output $jsonLine
