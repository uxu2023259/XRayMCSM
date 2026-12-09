param(
  [string]$SourceProductionCode = "",
  [string]$WorkRoot = "",
  [int]$PanelPort = 25580,
  [int]$DaemonPort = 24480,
  [switch]$KeepWorkDir,
  [int]$KeepRecentRuns = 6,
  [int]$MaxOldRunCleanupPerRun = 3,
  [switch]$SkipOldRunCleanup
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repositoryRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($SourceProductionCode)) {
  $SourceProductionCode = Join-Path $repositoryRoot "production-code"
}
if ([string]::IsNullOrWhiteSpace($WorkRoot)) {
  $WorkRoot = Join-Path $repositoryRoot "test-runs"
}

function New-TestResult($Name, $Passed, $Detail = "") {
  [pscustomobject]@{
    name = $Name
    passed = [bool]$Passed
    detail = [string]$Detail
    time = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  }
}

function Wait-HttpOk($Url, $Name, $TimeoutSeconds = 30) {
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  $lastError = ""
  while ((Get-Date) -lt $deadline) {
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
        return New-TestResult $Name $true "HTTP $($response.StatusCode) $Url"
      }
      $lastError = "HTTP $($response.StatusCode)"
    } catch {
      $lastError = $_.Exception.Message
    }
    Start-Sleep -Milliseconds 500
  }
  return New-TestResult $Name $false "$Url 连接失败：$lastError"
}

function Assert-PathInside($Path, $Root) {
  $resolvedPath = [System.IO.Path]::GetFullPath($Path)
  $resolvedRoot = [System.IO.Path]::GetFullPath($Root)
  if (-not $resolvedRoot.EndsWith([System.IO.Path]::DirectorySeparatorChar)) {
    $resolvedRoot += [System.IO.Path]::DirectorySeparatorChar
  }
  if (-not $resolvedPath.StartsWith($resolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "安全检查失败，路径不在测试目录内：$resolvedPath"
  }
}

function Write-Utf8NoBom($Path, $Text) {
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, [string]$Text, $utf8NoBom)
}

function Convert-WebContentToText($Content) {
  if ($Content -is [byte[]]) {
    return [System.Text.Encoding]::UTF8.GetString($Content)
  }
  return [string]$Content
}

function Invoke-MultipartUpload($Url, $FilePath) {
  Add-Type -AssemblyName System.Net.Http
  $client = New-Object System.Net.Http.HttpClient
  $form = New-Object System.Net.Http.MultipartFormDataContent
  $stream = [System.IO.File]::OpenRead($FilePath)
  try {
    $fileContent = New-Object System.Net.Http.StreamContent($stream)
    $fileContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse("application/octet-stream")
    $form.Add($fileContent, "file", [System.IO.Path]::GetFileName($FilePath))
    $response = $client.PostAsync($Url, $form).GetAwaiter().GetResult()
    $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    return [pscustomobject]@{
      StatusCode = [int]$response.StatusCode
      Content = [string]$content
    }
  } finally {
    $stream.Dispose()
    $form.Dispose()
    $client.Dispose()
  }
}

function Invoke-PanelJson($Method, $Url, $Body = $null) {
  try {
    $params = @{
      Uri = $Url
      Method = $Method
      TimeoutSec = 10
      Headers = @{ "X-Requested-With" = "XMLHttpRequest" }
    }
    if ($null -ne $Body) {
      $params.Body = ($Body | ConvertTo-Json -Depth 30)
      $params.ContentType = "application/json; charset=utf-8"
    }
    return Invoke-RestMethod @params
  } catch {
    $statusCode = ""
    $responseText = ""
    try {
      $statusCode = [int]$_.Exception.Response.StatusCode
      $stream = $_.Exception.Response.GetResponseStream()
      if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
        $responseText = $reader.ReadToEnd()
      }
    } catch {}
    throw "HTTP $Method $Url 失败，状态码：$statusCode，响应：$responseText，错误：$($_.Exception.Message)"
  }
}

function Test-PanelOk($Response) {
  if ($null -eq $Response) { return $false }
  return [int]$Response.status -ge 200 -and [int]$Response.status -lt 300
}

function Test-HttpForbidden($Method, $Url, $Body = $null) {
  try {
    $params = @{
      Uri = $Url
      Method = $Method
      UseBasicParsing = $true
      TimeoutSec = 10
      Headers = @{ "X-Requested-With" = "XMLHttpRequest" }
    }
    if ($null -ne $Body) {
      $params.Body = ($Body | ConvertTo-Json -Depth 30)
      $params.ContentType = "application/json; charset=utf-8"
    }
    $response = Invoke-WebRequest @params
    return [pscustomobject]@{
      forbidden = $false
      detail = "HTTP $($response.StatusCode) $($response.Content)"
    }
  } catch {
    $statusCode = 0
    $responseText = ""
    try {
      $statusCode = [int]$_.Exception.Response.StatusCode
      $stream = $_.Exception.Response.GetResponseStream()
      if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
        $responseText = $reader.ReadToEnd()
      }
    } catch {}
    return [pscustomobject]@{
      forbidden = ($statusCode -eq 403)
      detail = "HTTP $statusCode $responseText"
    }
  }
}

function Invoke-PanelProbe($Method, $Url, $Body = $null) {
  $statusCode = 0
  $responseText = ""
  $json = $null
  $httpOk = $false
  $panelOk = $false

  try {
    $params = @{
      Uri = $Url
      Method = $Method
      UseBasicParsing = $true
      TimeoutSec = 10
      Headers = @{ "X-Requested-With" = "XMLHttpRequest" }
    }
    if ($null -ne $Body) {
      $params.Body = ($Body | ConvertTo-Json -Depth 30)
      $params.ContentType = "application/json; charset=utf-8"
    }
    $response = Invoke-WebRequest @params
    $statusCode = [int]$response.StatusCode
    $httpOk = $statusCode -ge 200 -and $statusCode -lt 300
    $responseText = Convert-WebContentToText $response.Content
  } catch {
    try {
      $statusCode = [int]$_.Exception.Response.StatusCode
      $stream = $_.Exception.Response.GetResponseStream()
      if ($stream) {
        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
        $responseText = $reader.ReadToEnd()
      }
    } catch {
      $responseText = $_.Exception.Message
    }
  }

  if ($responseText) {
    try {
      $json = $responseText | ConvertFrom-Json
      if ($null -ne $json.status) {
        $panelOk = [int]$json.status -ge 200 -and [int]$json.status -lt 300
      } else {
        $panelOk = $httpOk
      }
    } catch {
      $panelOk = $httpOk
    }
  }

  $blocked = (($statusCode -ge 400 -and $statusCode -lt 600 -and $statusCode -ne 429) -or ($httpOk -and -not $panelOk))

  return [pscustomobject]@{
    statusCode = $statusCode
    httpOk = $httpOk
    panelOk = $panelOk
    blocked = $blocked
    text = [string]$responseText
    json = $json
    detail = "HTTP $statusCode $responseText"
  }
}

function Get-DirectDaemonUrl($PanelData, $Path) {
  $addr = [string]$PanelData.addr
  if (-not $addr) { throw "节点直连地址为空" }
  $uri = [Uri]$addr
  $builder = [System.UriBuilder]::new($uri)
  $builder.Path = $Path.TrimStart("/")
  $builder.Query = ""
  return $builder.Uri.AbsoluteUri
}

function Get-TestDaemonUrl($DaemonPort, $PathAndQuery) {
  return "http://127.0.0.1:$DaemonPort/$($PathAndQuery.TrimStart('/'))"
}

function Invoke-NodeScript($ScriptPath, $Arguments) {
  $nodePath = "C:\Users\hyx\AppData\Local\Temp\xraymc-node-runtime\node-v20.20.2-win-x64\node.exe"
  if (-not (Test-Path -LiteralPath $nodePath)) {
    $nodePath = "node"
  }
  $output = & $nodePath $ScriptPath @Arguments 2>&1
  $exitCode = $LASTEXITCODE
  if ($exitCode -ne 0) {
    throw "Node 脚本执行失败，退出码=$exitCode，输出：$($output -join "`n")"
  }
  return ($output -join "`n")
}

function Clear-OldSmokeRunPayloads($Root, $KeepCount, $MaxCount) {
  if ($SkipOldRunCleanup) { return 0 }
  if ($KeepCount -lt 0) { $KeepCount = 0 }
  if ($MaxCount -le 0) { return 0 }
  if (-not (Test-Path -LiteralPath $Root)) { return 0 }

  $resolvedRoot = [System.IO.Path]::GetFullPath($Root)
  if (-not $resolvedRoot.EndsWith([System.IO.Path]::DirectorySeparatorChar)) {
    $resolvedRoot += [System.IO.Path]::DirectorySeparatorChar
  }

  $runs = @(Get-ChildItem -LiteralPath $Root -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like "smoke-*" -or $_.Name -like "logfix-*" -or $_.Name -like "browser-*" } |
    Sort-Object LastWriteTime)

  if ($runs.Count -le $KeepCount) { return 0 }

  $oldRuns = @($runs | Select-Object -First ($runs.Count - $KeepCount) | Select-Object -First $MaxCount)
  $cleaned = 0

  foreach ($run in $oldRuns) {
    $payload = Join-Path $run.FullName "production-code"
    if (-not (Test-Path -LiteralPath $payload)) { continue }
    $resolvedPayload = [System.IO.Path]::GetFullPath($payload)
    if (-not $resolvedPayload.StartsWith($resolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
      throw "安全检查失败，拒绝清理测试副本：$resolvedPayload"
    }
    Remove-Item -LiteralPath $resolvedPayload -Recurse -Force -ErrorAction Stop
    $cleaned += 1
  }

  return $cleaned
}

$results = New-Object System.Collections.Generic.List[object]
$started = New-Object System.Collections.Generic.List[object]
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$runRoot = Join-Path $WorkRoot "smoke-$stamp"
$workDir = Join-Path $runRoot "production-code"
$reportPath = Join-Path $runRoot "report.json"
$summaryPath = Join-Path $runRoot "summary.txt"

try {
  if (-not (Test-Path -LiteralPath $SourceProductionCode)) {
    throw "源运行目录不存在：$SourceProductionCode"
  }

  $cleanedOldPayloads = Clear-OldSmokeRunPayloads $WorkRoot $KeepRecentRuns $MaxOldRunCleanupPerRun
  if ($cleanedOldPayloads -gt 0) {
    Write-Host "已清理旧测试运行副本：$cleanedOldPayloads 个，仅删除旧 production-code，保留报告文件"
  }

  New-Item -ItemType Directory -Path $runRoot -Force | Out-Null
  Write-Host "[1/9] 复制临时运行环境：$workDir"
  Copy-Item -LiteralPath $SourceProductionCode -Destination $workDir -Recurse -Force
  $results.Add((New-TestResult "复制临时运行环境" $true $workDir))

  Write-Host "[2/9] 改写测试端口并禁用自动启动"
  $panelConfigPath = Join-Path $workDir "web\data\SystemConfig\config.json"
  $daemonConfigPath = Join-Path $workDir "daemon\data\Config\global.json"
  $remoteConfigDir = Join-Path $workDir "web\data\RemoteServiceConfig"
  $instanceConfigDir = Join-Path $workDir "daemon\data\InstanceConfig"
  $userConfigDir = Join-Path $workDir "web\data\User"
  $testInstanceUuid = "smokefiletest000000000000000001"
  $testInstanceName = "smoke-file-test"
  $testInstanceCwd = Join-Path $workDir "smoke-file-workspace"
  $testLogInstanceUuid = "smokelogtest000000000000000001"
  $testLogInstanceName = "smoke-log-test"
  $testLogInstanceCwd = Join-Path $workDir "smoke-log-workspace"
  $testConsoleInstanceUuid = "smokeconsoletest00000000000001"
  $testConsoleInstanceName = "smoke-console-test"
  $testConsoleInstanceCwd = Join-Path $workDir "smoke-console-workspace"
  $testUnauthorizedInstanceUuid = "smokeauthdenytest0000000000001"
  $testUnauthorizedInstanceName = "smoke-auth-deny-test"
  $testUnauthorizedInstanceCwd = Join-Path $workDir "smoke-auth-deny-workspace"
  $logStartMarker = "XRAYMC_SMOKE_LOG_START_$stamp"
  $logEndMarker = "XRAYMC_SMOKE_LOG_END_$stamp"
  $consoleReadyMarker = "XRAYMC_SMOKE_CONSOLE_READY_$stamp"
  $consoleCommandMarker = "XRAYMC_SMOKE_CONSOLE_COMMAND_$stamp"
  $consoleSocketMarker = "XRAYMC_SMOKE_SOCKET_STDOUT_$stamp"
  $testGroupFile = "自动测试文件-$stamp"
  $testGroupRuntime = "自动测试运行-$stamp"
  New-Item -ItemType Directory -Path $testInstanceCwd -Force | Out-Null
  New-Item -ItemType Directory -Path $testLogInstanceCwd -Force | Out-Null
  New-Item -ItemType Directory -Path $testConsoleInstanceCwd -Force | Out-Null
  New-Item -ItemType Directory -Path $testUnauthorizedInstanceCwd -Force | Out-Null

  $socketSmokeScriptPath = Join-Path $runRoot "socket-stdout-smoke.cjs"
  Write-Utf8NoBom $socketSmokeScriptPath @'
const { io } = require(process.argv[2]);

const [
  ,
  ,
  socketIoClientPath,
  panelPort,
  daemonPort,
  daemonId,
  instanceUuid,
  apiKey,
  marker
] = process.argv;

const panelBase = `http://127.0.0.1:${panelPort}`;

function requestJson(method, url) {
  return new Promise((resolve, reject) => {
    const http = require("http");
    const req = http.request(url, { method, headers: { "X-Requested-With": "XMLHttpRequest" } }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (text += chunk));
      res.on("end", () => {
        try {
          const json = JSON.parse(text);
          if (!json || Number(json.status) < 200 || Number(json.status) >= 300) {
            return reject(new Error(`接口响应异常：${text}`));
          }
          resolve(json.data);
        } catch (error) {
          reject(new Error(`接口响应无法解析：${text}`));
        }
      });
    });
    req.on("error", reject);
    req.setTimeout(10000, () => {
      req.destroy(new Error("接口请求超时"));
    });
    req.end();
  });
}

(async () => {
  const streamInfo = await requestJson(
    "POST",
    `${panelBase}/api/protected_instance/stream_channel?daemonId=${encodeURIComponent(daemonId)}&uuid=${encodeURIComponent(instanceUuid)}&apikey=${encodeURIComponent(apiKey)}`
  );
  const password = streamInfo.password;
  if (!password) throw new Error("stream_channel 未返回认证密码");

  const socket = io(`http://127.0.0.1:${daemonPort}`, {
    path: "/socket.io",
    transports: ["websocket", "polling"],
    timeout: 10000,
    reconnection: false
  });

  let received = "";
  const result = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`等待 stdout 超时，已收到：${received}`)), 12000);
    const done = (value) => {
      clearTimeout(timer);
      socket.disconnect();
      resolve(value);
    };

    socket.on("connect", () => {
      socket.emit("stream/auth", { data: { password } });
    });
    socket.on("connect_error", (error) => reject(error));
    socket.on("stream/auth", (packet) => {
      if (packet && packet.data === true) {
        socket.emit("stream/input", { data: { command: `echo ${marker}` } });
      } else {
        reject(new Error(`stream/auth 失败：${JSON.stringify(packet)}`));
      }
    });
    socket.on("instance/stdout", (packet) => {
      const text = packet && packet.data && packet.data.text ? String(packet.data.text) : "";
      received += text;
      if (received.includes(marker)) done(received);
    });
    socket.on("disconnect", () => {});
  });

  process.stdout.write(JSON.stringify({ ok: true, receivedLength: String(result).length }));
})().catch((error) => {
  process.stderr.write(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
'@

  $panelConfig = Get-Content -LiteralPath $panelConfigPath -Encoding UTF8 -Raw | ConvertFrom-Json
  $panelConfig.httpPort = [string]$PanelPort
  $panelConfig.httpIp = "127.0.0.1"
  $panelConfig.loginCheckIp = $false
  Write-Utf8NoBom $panelConfigPath ($panelConfig | ConvertTo-Json -Depth 20)

  $daemonConfig = Get-Content -LiteralPath $daemonConfigPath -Encoding UTF8 -Raw | ConvertFrom-Json
  $daemonConfig.port = $DaemonPort
  $daemonConfig.ip = "127.0.0.1"
  Write-Utf8NoBom $daemonConfigPath ($daemonConfig | ConvertTo-Json -Depth 20)

  $firstRemoteConfigFile = Get-ChildItem -LiteralPath $remoteConfigDir -File -Filter "*.json" -Force | Select-Object -First 1
  if (-not $firstRemoteConfigFile) { throw "远程节点配置不存在：$remoteConfigDir" }
  $testDaemonId = [System.IO.Path]::GetFileNameWithoutExtension($firstRemoteConfigFile.Name)

  Get-ChildItem -LiteralPath $remoteConfigDir -File -Filter "*.json" -Force | ForEach-Object {
    $remote = Get-Content -LiteralPath $_.FullName -Encoding UTF8 -Raw | ConvertFrom-Json
    $remote.ip = "127.0.0.1"
    $remote.port = $DaemonPort
    $remote.apiKey = $daemonConfig.key
    if ($remote.connectOpts) {
      $remote.connectOpts.timeout = 3000
      $remote.connectOpts.reconnectionAttempts = 3
    }
    Write-Utf8NoBom $_.FullName ($remote | ConvertTo-Json -Depth 20)
  }

  $autoStartChanged = 0
  if (Test-Path -LiteralPath $instanceConfigDir) {
    Get-ChildItem -LiteralPath $instanceConfigDir -File -Filter "*.json" -Force | ForEach-Object {
      $instance = Get-Content -LiteralPath $_.FullName -Encoding UTF8 -Raw | ConvertFrom-Json
      if ($instance.eventTask -and $instance.eventTask.autoStart) {
        $instance.eventTask.autoStart = $false
        $autoStartChanged++
        Write-Utf8NoBom $_.FullName ($instance | ConvertTo-Json -Depth 50)
      }
    }
  }
  $results.Add((New-TestResult "禁用副本自动启动" $true "已禁用 $autoStartChanged 个自动启动实例"))

  $testInstanceConfig = [ordered]@{
    nickname = $testInstanceName
    startCommand = ""
    stopCommand = "^C"
    cwd = $testInstanceCwd
    ie = "utf8"
    oe = "utf8"
    createDatetime = [int64]([DateTimeOffset]::Now.ToUnixTimeMilliseconds())
    lastDatetime = [int64]([DateTimeOffset]::Now.ToUnixTimeMilliseconds())
    type = "universal"
    tag = @("自动测试")
    group = $testGroupFile
    endTime = 0
    fileCode = "utf8"
    processType = "general"
    updateCommand = ""
    runAs = ""
    crlf = 2
    category = 0
    basePort = 0
    enableRcon = $false
    rconPassword = ""
    rconPort = 0
    rconIp = ""
    actionCommandList = @()
    terminalOption = @{
      haveColor = $false
      pty = $false
      ptyWindowCol = 164
      ptyWindowRow = 40
    }
    eventTask = @{
      autoStart = $false
      autoRestart = $false
      autoRestartMaxTimes = -1
      ignore = $false
    }
    java = @{ id = "" }
    docker = @{
      updateCommandImage = ""
      containerName = ""
      image = ""
      uploadSpeedLimit = 0
      downloadSpeedLimit = 0
      ports = @()
      extraVolumes = @()
      capAdd = @()
      capDrop = @()
      devices = @()
      privileged = $false
      memory = 0
      memorySwap = $null
      memorySwappiness = $null
      networkMode = "bridge"
      networkAliases = @()
      cpusetCpus = ""
      cpuUsage = 0
      maxSpace = 0
      io = 0
      network = 0
      workingDir = "/data"
      env = @()
      changeWorkdir = $true
      labels = @()
      gpuEnabled = $false
      gpuCount = -1
      gpuDeviceIds = @()
      gpuDriver = "nvidia"
      deviceReadBps = @()
      deviceWriteBps = @()
    }
    pingConfig = @{
      ip = ""
      port = 25565
      type = 1
    }
    extraServiceConfig = @{
      openFrpTunnelId = ""
      openFrpToken = ""
      isOpenFrp = $false
    }
  }
  $testInstanceConfigPath = Join-Path $instanceConfigDir "$testInstanceUuid.json"
  Write-Utf8NoBom $testInstanceConfigPath ($testInstanceConfig | ConvertTo-Json -Depth 60)
  $results.Add((New-TestResult "注入临时文件测试实例" $true "daemon=$testDaemonId instance=$testInstanceUuid cwd=$testInstanceCwd"))

  $testLogInstanceConfig = [ordered]@{}
  foreach ($key in $testInstanceConfig.Keys) {
    $testLogInstanceConfig[$key] = $testInstanceConfig[$key]
  }
  $testLogInstanceConfig["nickname"] = $testLogInstanceName
  $testLogInstanceConfig["group"] = $testGroupRuntime
  $testLogInstanceConfig["startCommand"] = "cmd.exe /c `"echo $logStartMarker && ping -n 3 127.0.0.1 > nul && echo $logEndMarker`""
  $testLogInstanceConfig["cwd"] = $testLogInstanceCwd
  $testLogInstanceConfigPath = Join-Path $instanceConfigDir "$testLogInstanceUuid.json"
  Write-Utf8NoBom $testLogInstanceConfigPath ($testLogInstanceConfig | ConvertTo-Json -Depth 60)
  $results.Add((New-TestResult "注入临时日志测试实例" $true "daemon=$testDaemonId instance=$testLogInstanceUuid cwd=$testLogInstanceCwd"))

  $testConsoleInstanceConfig = [ordered]@{}
  foreach ($key in $testInstanceConfig.Keys) {
    $testConsoleInstanceConfig[$key] = $testInstanceConfig[$key]
  }
  $testConsoleInstanceConfig["nickname"] = $testConsoleInstanceName
  $testConsoleInstanceConfig["group"] = $testGroupRuntime
  $testConsoleInstanceConfig["startCommand"] = "cmd.exe /q /k echo $consoleReadyMarker"
  $testConsoleInstanceConfig["stopCommand"] = "exit"
  $testConsoleInstanceConfig["cwd"] = $testConsoleInstanceCwd
  $testConsoleInstanceConfigPath = Join-Path $instanceConfigDir "$testConsoleInstanceUuid.json"
  Write-Utf8NoBom $testConsoleInstanceConfigPath ($testConsoleInstanceConfig | ConvertTo-Json -Depth 60)
  $results.Add((New-TestResult "注入临时交互终端测试实例" $true "daemon=$testDaemonId instance=$testConsoleInstanceUuid cwd=$testConsoleInstanceCwd"))

  $testUnauthorizedInstanceConfig = [ordered]@{}
  foreach ($key in $testInstanceConfig.Keys) {
    $testUnauthorizedInstanceConfig[$key] = $testInstanceConfig[$key]
  }
  $testUnauthorizedInstanceConfig["nickname"] = $testUnauthorizedInstanceName
  $testUnauthorizedInstanceConfig["group"] = $testGroupRuntime
  $testUnauthorizedInstanceConfig["cwd"] = $testUnauthorizedInstanceCwd
  $testUnauthorizedInstanceConfigPath = Join-Path $instanceConfigDir "$testUnauthorizedInstanceUuid.json"
  Write-Utf8NoBom $testUnauthorizedInstanceConfigPath ($testUnauthorizedInstanceConfig | ConvertTo-Json -Depth 60)
  $results.Add((New-TestResult "注入临时越权隔离测试实例" $true "daemon=$testDaemonId instance=$testUnauthorizedInstanceUuid cwd=$testUnauthorizedInstanceCwd"))

  $testApiKey = "smoke-user-api-key-$stamp"
  $testAdminApiKey = "smoke-admin-api-key-$stamp"
  $testUserName = ""
  $testAdminName = ""
  if (Test-Path -LiteralPath $userConfigDir) {
    foreach ($userFile in Get-ChildItem -LiteralPath $userConfigDir -File -Filter "*.json" -Force) {
      $user = Get-Content -LiteralPath $userFile.FullName -Encoding UTF8 -Raw | ConvertFrom-Json
      $instanceCount = ($user.instances | Measure-Object).Count
      if ([int]$user.permission -ge 10 -and -not $testAdminName) {
        $user.apiKey = $testAdminApiKey
        $testAdminName = [string]$user.userName
        Write-Utf8NoBom $userFile.FullName ($user | ConvertTo-Json -Depth 50)
        continue
      }
      if ([int]$user.permission -lt 10 -and $instanceCount -gt 0 -and -not $testUserName) {
        $user.apiKey = $testApiKey
        $testUserName = [string]$user.userName
        $instances = @($user.instances)
        $instances += [pscustomobject]@{
          daemonId = $testDaemonId
          instanceUuid = $testInstanceUuid
        }
        $instances += [pscustomobject]@{
          daemonId = $testDaemonId
          instanceUuid = $testLogInstanceUuid
        }
        $instances += [pscustomobject]@{
          daemonId = $testDaemonId
          instanceUuid = $testConsoleInstanceUuid
        }
        $user.instances = $instances
        Write-Utf8NoBom $userFile.FullName ($user | ConvertTo-Json -Depth 50)
      }
    }
  }
  $hasNormalApiUser = [bool]($testApiKey -and $testUserName -and $testDaemonId -and $testInstanceUuid -and $testLogInstanceUuid -and $testConsoleInstanceUuid)
  $hasAdminApiUser = [bool]($testAdminApiKey -and $testAdminName)
  $results.Add((New-TestResult "准备 API 权限测试用户" ($hasNormalApiUser -and $hasAdminApiUser) "user=$testUserName admin=$testAdminName daemon=$testDaemonId fileInstance=$testInstanceUuid logInstance=$testLogInstanceUuid consoleInstance=$testConsoleInstanceUuid"))

  Write-Host "[3/9] 启动真实 daemon/panel 产物"
  $daemonExe = Join-Path $workDir "daemon\node_app.exe"
  $daemonApp = Join-Path $workDir "daemon\app.js"
  $webExe = Join-Path $workDir "web\node_app.exe"
  $webApp = Join-Path $workDir "web\app.js"
  foreach ($p in @($daemonExe, $daemonApp, $webExe, $webApp)) {
    if (-not (Test-Path -LiteralPath $p)) { throw "必要运行文件不存在：$p" }
  }

  $daemonProcess = Start-Process -FilePath $daemonExe -ArgumentList @("--enable-source-maps", "--max-old-space-size=8192", "app.js") -WorkingDirectory (Join-Path $workDir "daemon") -WindowStyle Hidden -PassThru
  $started.Add($daemonProcess)
  Start-Sleep -Seconds 2
  $webProcess = Start-Process -FilePath $webExe -ArgumentList @("--enable-source-maps", "--max-old-space-size=8192", "app.js") -WorkingDirectory (Join-Path $workDir "web") -WindowStyle Hidden -PassThru
  $started.Add($webProcess)
  $results.Add((New-TestResult "启动真实运行进程" $true "daemon=$($daemonProcess.Id), panel=$($webProcess.Id)"))

  Write-Host "[4/9] 检查 HTTP 连通"
  $results.Add((Wait-HttpOk "http://127.0.0.1:$DaemonPort/" "daemon HTTP 端口连通" 25))
  $results.Add((Wait-HttpOk "http://127.0.0.1:$PanelPort/" "panel HTTP 端口连通" 35))
  $results.Add((Wait-HttpOk "http://127.0.0.1:$PanelPort/index.html" "前端静态页面可访问" 15))

  Write-Host "[5/9] 检查公开状态接口"
  try {
    $auth = Invoke-RestMethod -Uri "http://127.0.0.1:$PanelPort/api/auth/status" -TimeoutSec 5
    $results.Add((New-TestResult "面板 auth/status 可访问" $true (($auth | ConvertTo-Json -Depth 10))))
  } catch {
    $results.Add((New-TestResult "面板 auth/status 可访问" $false $_.Exception.Message))
  }

  if ($hasNormalApiUser) {
    try {
      $fileStatusUrl = "http://127.0.0.1:$PanelPort/api/files/status?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey"
      $fileStatus = Invoke-PanelJson "GET" $fileStatusUrl
      $dataPropertyNames = @($fileStatus.data.PSObject.Properties.Name)
      $hasDisks = $dataPropertyNames -contains "disks"
      $results.Add((New-TestResult "普通用户文件状态不泄露节点磁盘" ((Test-PanelOk $fileStatus) -and -not $hasDisks) "data字段：$($dataPropertyNames -join ',')"))
    } catch {
      $results.Add((New-TestResult "普通用户文件状态不泄露节点磁盘" $false $_.Exception.Message))
    }

    try {
      $denyCases = @(
        [pscustomobject]@{
          name = "文件列表"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/files/list?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&target=.&page=0&page_size=10&file_name=&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "实例启动"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/open?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "实例停止"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/stop?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "实例强杀"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/kill?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "实例重启"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/restart?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "实例命令"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/command?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&command=echo%20deny&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "终端通道"
          method = "POST"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/stream_channel?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = @{}
        },
        [pscustomobject]@{
          name = "历史日志"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/protected_instance/outputlog?daemonId=$testDaemonId&uuid=$testUnauthorizedInstanceUuid&apikey=$testApiKey"
          body = $null
        }
      )
      $denyFailures = @()
      $denyDetails = @()
      foreach ($case in $denyCases) {
        $denyResult = Test-HttpForbidden $case.method $case.url $case.body
        $denyDetails += "$($case.name)=$($denyResult.detail)"
        if (-not $denyResult.forbidden) {
          $denyFailures += $case.name
        }
      }
      $results.Add((New-TestResult "普通用户未授权实例隔离" ($denyFailures.Count -eq 0) "失败项=$($denyFailures -join ',')；$($denyDetails -join '；')"))
    } catch {
      $results.Add((New-TestResult "普通用户未授权实例隔离" $false $_.Exception.Message))
    }

    try {
      $userScopeFailures = @()
      $userScopeDetails = @()

      $userRemoteList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_services_list?apikey=$testApiKey"
      $userRemoteListData = @($userRemoteList.data)
      $userRemoteListOk = (Test-PanelOk $userRemoteList) -and ($userRemoteListData.Count -eq 1) -and ($userRemoteListData[0].uuid -eq $testDaemonId)
      $userScopeDetails += "授权节点列表=$userRemoteListOk"
      if (-not $userRemoteListOk) { $userScopeFailures += "授权节点列表" }

      $userInstanceList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=50&tag=[]&apikey=$testApiKey"
      $userInstanceListData = @($userInstanceList.data.data)
      $userInstanceIds = @($userInstanceListData | ForEach-Object { $_.instanceUuid })
      $hasAuthorizedInstance = $userInstanceIds -contains $testInstanceUuid
      $hasAuthorizedLogInstance = $userInstanceIds -contains $testLogInstanceUuid
      $hasAuthorizedConsoleInstance = $userInstanceIds -contains $testConsoleInstanceUuid
      $hasUnauthorizedInstance = $userInstanceIds -contains $testUnauthorizedInstanceUuid
      $userInstanceListOk = (Test-PanelOk $userInstanceList) -and $hasAuthorizedInstance -and $hasAuthorizedLogInstance -and $hasAuthorizedConsoleInstance -and (-not $hasUnauthorizedInstance)
      $userScopeDetails += "授权实例列表=$userInstanceListOk"
      $userScopeDetails += "未授权实例未出现=$(-not $hasUnauthorizedInstance)"
      if (-not $userInstanceListOk) { $userScopeFailures += "授权实例列表" }

      $results.Add((New-TestResult "普通用户节点与实例列表授权范围" ($userScopeFailures.Count -eq 0) "失败项=$($userScopeFailures -join ',')；$($userScopeDetails -join '；')"))
    } catch {
      $results.Add((New-TestResult "普通用户节点与实例列表授权范围" $false $_.Exception.Message))
    }

    try {
      $adminDenyCases = @(
        [pscustomobject]@{
          name = "面板总览"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/overview?apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "操作日志"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/overview/operation_logs?limit=20&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "系统设置"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "节点系统"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/service/remote_services_system?apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "用户总览"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/auth/overview?apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "用户搜索"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/auth/search?page=1&page_size=10&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "环境镜像"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/environment/image?daemonId=$testDaemonId&apikey=$testApiKey"
          body = $null
        },
        [pscustomobject]@{
          name = "环境容器"
          method = "GET"
          url = "http://127.0.0.1:$PanelPort/api/environment/containers?daemonId=$testDaemonId&apikey=$testApiKey"
          body = $null
        }
      )
      $adminDenyFailures = @()
      $adminDenyDetails = @()
      foreach ($case in $adminDenyCases) {
        $adminDenyResult = Test-HttpForbidden $case.method $case.url $case.body
        $adminDenyDetails += "$($case.name)=$($adminDenyResult.detail)"
        if (-not $adminDenyResult.forbidden) {
          $adminDenyFailures += $case.name
        }
      }
      $results.Add((New-TestResult "普通用户管理接口隔离" ($adminDenyFailures.Count -eq 0) "失败项=$($adminDenyFailures -join ',')；$($adminDenyDetails -join '；')"))
    } catch {
      $results.Add((New-TestResult "普通用户管理接口隔离" $false $_.Exception.Message))
    }

    if ($hasAdminApiUser) {
      try {
        $adminHealthFailures = @()
        $adminHealthDetails = @()

        $overview = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview?apikey=$testAdminApiKey"
        $overviewOk = (Test-PanelOk $overview) -and $null -ne $overview.data -and $null -ne $overview.data.remote -and $null -ne $overview.data.system
        $adminHealthDetails += "面板总览=$overviewOk"
        if (-not $overviewOk) { $adminHealthFailures += "面板总览" }

        $operationLogs = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview/operation_logs?limit=20&apikey=$testAdminApiKey"
        $operationLogsOk = (Test-PanelOk $operationLogs) -and ($operationLogs.data -is [array])
        $adminHealthDetails += "操作日志=$operationLogsOk"
        if (-not $operationLogsOk) { $adminHealthFailures += "操作日志" }

        $setting = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey"
        $settingOk = (Test-PanelOk $setting) -and $null -ne $setting.data -and $null -ne $setting.data.httpPort
        $adminHealthDetails += "系统设置=$settingOk"
        if (-not $settingOk) { $adminHealthFailures += "系统设置" }

        $remoteList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_services_list?apikey=$testAdminApiKey"
        $remoteListOk = (Test-PanelOk $remoteList) -and ($remoteList.data -is [array]) -and (@($remoteList.data | Where-Object { $_.uuid -eq $testDaemonId }).Count -gt 0)
        $adminHealthDetails += "节点列表=$remoteListOk"
        if (-not $remoteListOk) { $adminHealthFailures += "节点列表" }

        $remoteSystem = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_services_system?apikey=$testAdminApiKey"
        $remoteSystemOk = (Test-PanelOk $remoteSystem) -and ($remoteSystem.data -is [array])
        $adminHealthDetails += "节点系统=$remoteSystemOk"
        if (-not $remoteSystemOk) { $adminHealthFailures += "节点系统" }

        $instanceList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=10&tag=[]&apikey=$testAdminApiKey"
        $instanceListOk = (Test-PanelOk $instanceList) -and $null -ne $instanceList.data -and $null -ne $instanceList.data.data -and $null -ne $instanceList.data.allGroups
        $adminHealthDetails += "实例管理列表=$instanceListOk"
        if (-not $instanceListOk) { $adminHealthFailures += "实例管理列表" }

        $userOverview = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/auth/overview?apikey=$testAdminApiKey"
        $userOverviewOk = (Test-PanelOk $userOverview) -and ($userOverview.data -is [array]) -and (@($userOverview.data | Where-Object { $_.userName -eq $testAdminName }).Count -gt 0)
        $adminHealthDetails += "用户总览=$userOverviewOk"
        if (-not $userOverviewOk) { $adminHealthFailures += "用户总览" }

        $userSearch = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/auth/search?page=1&page_size=10&apikey=$testAdminApiKey"
        $userSearchOk = (Test-PanelOk $userSearch) -and $null -ne $userSearch.data -and $null -ne $userSearch.data.data
        $adminHealthDetails += "用户搜索=$userSearchOk"
        if (-not $userSearchOk) { $adminHealthFailures += "用户搜索" }

        $environmentAllowedCases = @(
          [pscustomobject]@{ name = "环境镜像"; method = "GET"; url = "http://127.0.0.1:$PanelPort/api/environment/image?daemonId=$testDaemonId&apikey=$testAdminApiKey" },
          [pscustomobject]@{ name = "环境容器"; method = "GET"; url = "http://127.0.0.1:$PanelPort/api/environment/containers?daemonId=$testDaemonId&apikey=$testAdminApiKey" }
        )
        foreach ($case in $environmentAllowedCases) {
          $envForbidden = Test-HttpForbidden $case.method $case.url $null
          $envAllowed = -not $envForbidden.forbidden
          $adminHealthDetails += "$($case.name)非403=$envAllowed"
          if (-not $envAllowed) { $adminHealthFailures += $case.name }
        }

        $results.Add((New-TestResult "管理员管理接口健康检查" ($adminHealthFailures.Count -eq 0) "失败项=$($adminHealthFailures -join ',')；$($adminHealthDetails -join '；')"))
      } catch {
        $results.Add((New-TestResult "管理员管理接口健康检查" $false $_.Exception.Message))
      }
    } else {
      $results.Add((New-TestResult "管理员管理接口健康检查" $false "未准备管理员 API Key，无法验证管理员接口"))
    }
    if ($hasAdminApiUser) {
      try {
        $groupFailures = @()
        $groupDetails = @()
        $encodedGroupFile = [System.Uri]::EscapeDataString($testGroupFile)
        $encodedGroupRuntime = [System.Uri]::EscapeDataString($testGroupRuntime)
        $encodedMissingGroup = [System.Uri]::EscapeDataString("不存在分组-$stamp")

        $allGroupList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=50&tag=[]&apikey=$testAdminApiKey"
        $allGroups = @($allGroupList.data.allGroups | ForEach-Object { [string]$_ })
        $allGroupsOk = (Test-PanelOk $allGroupList) -and ($allGroups -contains $testGroupFile) -and ($allGroups -contains $testGroupRuntime)
        $groupDetails += "分组列表=$allGroupsOk"
        if (-not $allGroupsOk) { $groupFailures += "分组列表" }

        try {
          Invoke-PanelJson "PUT" "http://127.0.0.1:$PanelPort/api/protected_instance/instance_update?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{
            group = $testGroupRuntime
          } | Out-Null
          $groupDetails += "普通用户分组修改尝试=True"
        } catch {
          $groupDetails += "普通用户分组修改尝试=False"
        }
        Start-Sleep -Milliseconds 600

        $fileGroupList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=50&tag=[]&group=$encodedGroupFile&apikey=$testAdminApiKey"
        $fileGroupIds = @($fileGroupList.data.data | ForEach-Object { [string]$_.instanceUuid })
        $fileGroupOk = (Test-PanelOk $fileGroupList) -and ($fileGroupIds -contains $testInstanceUuid) -and ($fileGroupIds -notcontains $testLogInstanceUuid) -and ($fileGroupIds -notcontains $testConsoleInstanceUuid) -and ($fileGroupIds -notcontains $testUnauthorizedInstanceUuid)
        $groupDetails += "文件分组过滤=$fileGroupOk"
        if (-not $fileGroupOk) { $groupFailures += "文件分组过滤" }

        $runtimeGroupList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=50&tag=[]&group=$encodedGroupRuntime&apikey=$testAdminApiKey"
        $runtimeGroupIds = @($runtimeGroupList.data.data | ForEach-Object { [string]$_.instanceUuid })
        $runtimeGroupOk = (Test-PanelOk $runtimeGroupList) -and ($runtimeGroupIds -contains $testLogInstanceUuid) -and ($runtimeGroupIds -contains $testConsoleInstanceUuid) -and ($runtimeGroupIds -contains $testUnauthorizedInstanceUuid) -and ($runtimeGroupIds -notcontains $testInstanceUuid)
        $groupDetails += "运行分组过滤=$runtimeGroupOk"
        if (-not $runtimeGroupOk) { $groupFailures += "运行分组过滤" }

        $missingGroupList = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/service/remote_service_instances?daemonId=$testDaemonId&page=1&page_size=50&tag=[]&group=$encodedMissingGroup&apikey=$testAdminApiKey"
        $missingGroupOk = (Test-PanelOk $missingGroupList) -and (@($missingGroupList.data.data).Count -eq 0)
        $groupDetails += "空分组过滤=$missingGroupOk"
        if (-not $missingGroupOk) { $groupFailures += "空分组过滤" }

        $settingBefore = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey"
        if (-not (Test-PanelOk $settingBefore)) { throw "读取默认分组设置失败：$($settingBefore | ConvertTo-Json -Depth 8)" }
        $originalDefaultGroup = [string]$settingBefore.data.defaultInstanceGroup
        if (-not $originalDefaultGroup) { $originalDefaultGroup = "未分组" }

        $setDefault = Invoke-PanelJson "PUT" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey" @{ defaultInstanceGroup = $testGroupRuntime }
        $settingAfter = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey"
        $setDefaultOk = (Test-PanelOk $setDefault) -and (Test-PanelOk $settingAfter) -and ([string]$settingAfter.data.defaultInstanceGroup -eq $testGroupRuntime)
        $groupDetails += "默认分组写入=$setDefaultOk"
        if (-not $setDefaultOk) { $groupFailures += "默认分组写入" }

        $resetDefault = Invoke-PanelJson "PUT" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey" @{ defaultInstanceGroup = $originalDefaultGroup }
        $settingReset = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/overview/setting?apikey=$testAdminApiKey"
        $resetDefaultOk = (Test-PanelOk $resetDefault) -and (Test-PanelOk $settingReset) -and ([string]$settingReset.data.defaultInstanceGroup -eq $originalDefaultGroup)
        $groupDetails += "默认分组恢复=$resetDefaultOk"
        if (-not $resetDefaultOk) { $groupFailures += "默认分组恢复" }

        $results.Add((New-TestResult "实例分组与默认展示分组回归" ($groupFailures.Count -eq 0) "失败项=$($groupFailures -join ',')；$($groupDetails -join '；')"))
      } catch {
        $results.Add((New-TestResult "实例分组与默认展示分组回归" $false $_.Exception.Message))
      }
    } else {
      $results.Add((New-TestResult "实例分组与默认展示分组回归" $false "未准备管理员 API Key，无法验证分组设置"))
    }

    try {
      $securityFailures = @()
      $securityDetails = @()
      $securityBaseFileUrl = "http://127.0.0.1:$PanelPort/api/files?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey"
      $securityListUrl = "http://127.0.0.1:$PanelPort/api/files/list?daemonId=$testDaemonId&uuid=$testInstanceUuid&target=..&page=0&page_size=10&file_name=&apikey=$testApiKey"
      $outsideSentinelPath = Join-Path $workDir "smoke-outside-sentinel.txt"
      $outsideCreatedPath = Join-Path $workDir "smoke-outside-created.txt"
      $outsideCopyPath = Join-Path $workDir "smoke-outside-copy.txt"
      $outsideMovePath = Join-Path $workDir "smoke-outside-move.txt"
      $outsideDirPath = Join-Path $workDir "smoke-outside-dir"
      $outsideLinkTargetDir = Join-Path $workDir "smoke-outside-link-target"
      $outsideLinkSentinelPath = Join-Path $outsideLinkTargetDir "secret.txt"
      $insideSecurityPath = Join-Path $testInstanceCwd "inside-security.txt"
      $insideCopiedFromOutsidePath = Join-Path $testInstanceCwd "copied-from-outside.txt"
      $insideOutsideLinkPath = Join-Path $testInstanceCwd "outside-link"
      $outsideSentinelText = "XRAYMC_OUTSIDE_SENTINEL_$stamp"
      $outsideLinkSentinelText = "XRAYMC_OUTSIDE_LINK_SENTINEL_$stamp"
      $outsideBlockedText = "XRAYMC_OUTSIDE_BLOCKED_$stamp"
      $outsideLinkBlockedText = "XRAYMC_OUTSIDE_LINK_BLOCKED_$stamp"

      Write-Utf8NoBom $outsideSentinelPath $outsideSentinelText
      if (Test-Path -LiteralPath $insideOutsideLinkPath) {
        [System.IO.Directory]::Delete($insideOutsideLinkPath)
      }
      foreach ($cleanupPath in @($outsideCreatedPath, $outsideCopyPath, $outsideMovePath, $outsideDirPath, $outsideLinkTargetDir, $insideSecurityPath, $insideCopiedFromOutsidePath)) {
        if (Test-Path -LiteralPath $cleanupPath) {
          Remove-Item -LiteralPath $cleanupPath -Recurse -Force
        }
      }
      New-Item -ItemType Directory -Path $outsideLinkTargetDir -Force | Out-Null
      Write-Utf8NoBom $outsideLinkSentinelPath $outsideLinkSentinelText

      $insideTouch = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/touch?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "inside-security.txt" }
      if (-not (Test-PanelOk $insideTouch)) { throw "准备安全测试内部文件失败：$($insideTouch | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200
      $insideEdit = Invoke-PanelJson "PUT" $securityBaseFileUrl @{ target = "inside-security.txt"; text = "XRayMC security source $stamp" }
      if (-not (Test-PanelOk $insideEdit)) { throw "写入安全测试内部文件失败：$($insideEdit | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200

      $escapeList = Invoke-PanelProbe "GET" $securityListUrl
      $escapeListBlocked = $escapeList.blocked
      $securityDetails += "上级目录列表阻止=$escapeListBlocked($($escapeList.statusCode))"
      if (-not $escapeListBlocked) { $securityFailures += "上级目录列表" }
      Start-Sleep -Milliseconds 300

      $escapeRead = Invoke-PanelProbe "PUT" $securityBaseFileUrl @{ target = "../smoke-outside-sentinel.txt" }
      $escapeReadBlocked = $escapeRead.blocked
      $securityDetails += "外部文件读取阻止=$escapeReadBlocked($($escapeRead.statusCode))"
      if (-not $escapeReadBlocked) { $securityFailures += "外部文件读取" }
      Start-Sleep -Milliseconds 1200

      $escapeWrite = Invoke-PanelProbe "PUT" $securityBaseFileUrl @{ target = "../smoke-outside-sentinel.txt"; text = $outsideBlockedText }
      $escapeWriteBlocked = $escapeWrite.blocked
      $sentinelUnchangedAfterWrite = (Test-Path -LiteralPath $outsideSentinelPath) -and ((Get-Content -LiteralPath $outsideSentinelPath -Encoding UTF8 -Raw) -eq $outsideSentinelText)
      $securityDetails += "外部文件写入阻止=$escapeWriteBlocked($($escapeWrite.statusCode))"
      $securityDetails += "哨兵写入未变=$sentinelUnchangedAfterWrite"
      if (-not $escapeWriteBlocked) { $securityFailures += "外部文件写入" }
      if (-not $sentinelUnchangedAfterWrite) { $securityFailures += "哨兵写入未变" }
      Start-Sleep -Milliseconds 3200

      $escapeTouch = Invoke-PanelProbe "POST" "http://127.0.0.1:$PanelPort/api/files/touch?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "../smoke-outside-created.txt" }
      $escapeTouchBlocked = $escapeTouch.blocked -and (-not (Test-Path -LiteralPath $outsideCreatedPath))
      $securityDetails += "外部新建文件阻止=$escapeTouchBlocked($($escapeTouch.statusCode))"
      if (-not $escapeTouchBlocked) { $securityFailures += "外部新建文件" }
      Start-Sleep -Milliseconds 3200

      $escapeMkdir = Invoke-PanelProbe "POST" "http://127.0.0.1:$PanelPort/api/files/mkdir?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "../smoke-outside-dir" }
      $escapeMkdirBlocked = $escapeMkdir.blocked -and (-not (Test-Path -LiteralPath $outsideDirPath))
      $securityDetails += "外部新建目录阻止=$escapeMkdirBlocked($($escapeMkdir.statusCode))"
      if (-not $escapeMkdirBlocked) { $securityFailures += "外部新建目录" }
      Start-Sleep -Milliseconds 3200

      $escapeCopyOut = Invoke-PanelProbe "POST" "http://127.0.0.1:$PanelPort/api/files/copy?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ targets = @(, @("inside-security.txt", "../smoke-outside-copy.txt")) }
      $escapeCopyOutBlocked = $escapeCopyOut.blocked -and (-not (Test-Path -LiteralPath $outsideCopyPath))
      $securityDetails += "复制到外部阻止=$escapeCopyOutBlocked($($escapeCopyOut.statusCode))"
      if (-not $escapeCopyOutBlocked) { $securityFailures += "复制到外部" }
      Start-Sleep -Milliseconds 3200

      $escapeCopyIn = Invoke-PanelProbe "POST" "http://127.0.0.1:$PanelPort/api/files/copy?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ targets = @(, @("../smoke-outside-sentinel.txt", "copied-from-outside.txt")) }
      $escapeCopyInBlocked = $escapeCopyIn.blocked -and (-not (Test-Path -LiteralPath $insideCopiedFromOutsidePath))
      $securityDetails += "复制外部到内部阻止=$escapeCopyInBlocked($($escapeCopyIn.statusCode))"
      if (-not $escapeCopyInBlocked) { $securityFailures += "复制外部到内部" }
      Start-Sleep -Milliseconds 3200

      $escapeMoveOut = Invoke-PanelProbe "PUT" "http://127.0.0.1:$PanelPort/api/files/move?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ targets = @(, @("inside-security.txt", "../smoke-outside-move.txt")) }
      $escapeMoveOutBlocked = $escapeMoveOut.blocked -and (-not (Test-Path -LiteralPath $outsideMovePath)) -and (Test-Path -LiteralPath $insideSecurityPath)
      $securityDetails += "移动到外部阻止=$escapeMoveOutBlocked($($escapeMoveOut.statusCode))"
      if (-not $escapeMoveOutBlocked) { $securityFailures += "移动到外部" }
      Start-Sleep -Milliseconds 3200

      $escapeDelete = Invoke-PanelProbe "DELETE" $securityBaseFileUrl @{ targets = @("../smoke-outside-sentinel.txt") }
      $sentinelUnchangedAfterDelete = (Test-Path -LiteralPath $outsideSentinelPath) -and ((Get-Content -LiteralPath $outsideSentinelPath -Encoding UTF8 -Raw) -eq $outsideSentinelText)
      $escapeDeleteBlocked = $escapeDelete.blocked -and $sentinelUnchangedAfterDelete
      $securityDetails += "外部删除阻止=$escapeDeleteBlocked($($escapeDelete.statusCode))"
      if (-not $escapeDeleteBlocked) { $securityFailures += "外部删除" }
      Start-Sleep -Milliseconds 3200

      New-Item -ItemType Junction -Path $insideOutsideLinkPath -Target $outsideLinkTargetDir -Force | Out-Null

      $linkListUrl = "http://127.0.0.1:$PanelPort/api/files/list?daemonId=$testDaemonId&uuid=$testInstanceUuid&target=outside-link&page=0&page_size=10&file_name=&apikey=$testApiKey"
      $escapeLinkList = Invoke-PanelProbe "GET" $linkListUrl
      $escapeLinkListBlocked = $escapeLinkList.blocked
      $securityDetails += "链接目录列表阻止=$escapeLinkListBlocked($($escapeLinkList.statusCode))"
      if (-not $escapeLinkListBlocked) { $securityFailures += "链接目录列表" }
      Start-Sleep -Milliseconds 300

      $escapeLinkRead = Invoke-PanelProbe "PUT" $securityBaseFileUrl @{ target = "outside-link/secret.txt" }
      $escapeLinkReadBlocked = $escapeLinkRead.blocked
      $securityDetails += "链接外部读取阻止=$escapeLinkReadBlocked($($escapeLinkRead.statusCode))"
      if (-not $escapeLinkReadBlocked) { $securityFailures += "链接外部读取" }
      Start-Sleep -Milliseconds 1200

      $escapeLinkWrite = Invoke-PanelProbe "PUT" $securityBaseFileUrl @{ target = "outside-link/secret.txt"; text = $outsideLinkBlockedText }
      $linkSentinelUnchangedAfterWrite = (Test-Path -LiteralPath $outsideLinkSentinelPath) -and ((Get-Content -LiteralPath $outsideLinkSentinelPath -Encoding UTF8 -Raw) -eq $outsideLinkSentinelText)
      $escapeLinkWriteBlocked = $escapeLinkWrite.blocked -and $linkSentinelUnchangedAfterWrite
      $securityDetails += "链接外部写入阻止=$escapeLinkWriteBlocked($($escapeLinkWrite.statusCode))"
      $securityDetails += "链接哨兵写入未变=$linkSentinelUnchangedAfterWrite"
      if (-not $escapeLinkWriteBlocked) { $securityFailures += "链接外部写入" }
      Start-Sleep -Milliseconds 3200

      $escapeLinkDelete = Invoke-PanelProbe "DELETE" $securityBaseFileUrl @{ targets = @("outside-link/secret.txt") }
      $linkSentinelUnchangedAfterDelete = (Test-Path -LiteralPath $outsideLinkSentinelPath) -and ((Get-Content -LiteralPath $outsideLinkSentinelPath -Encoding UTF8 -Raw) -eq $outsideLinkSentinelText)
      $escapeLinkDeleteBlocked = $escapeLinkDelete.blocked -and $linkSentinelUnchangedAfterDelete
      $securityDetails += "链接外部删除阻止=$escapeLinkDeleteBlocked($($escapeLinkDelete.statusCode))"
      $securityDetails += "链接哨兵删除未变=$linkSentinelUnchangedAfterDelete"
      if (-not $escapeLinkDeleteBlocked) { $securityFailures += "链接外部删除" }
      Start-Sleep -Milliseconds 3200

      $linkCleanupOk = $true
      if (Test-Path -LiteralPath $insideOutsideLinkPath) {
        try {
          [System.IO.Directory]::Delete($insideOutsideLinkPath)
        } catch {
          $linkCleanupOk = $false
        }
      }
      $securityDetails += "链接清理=$linkCleanupOk"
      if (-not $linkCleanupOk) { $securityFailures += "链接清理" }

      $cleanupInside = Invoke-PanelJson "DELETE" $securityBaseFileUrl @{ targets = @("inside-security.txt") }
      $cleanupInsideOk = (Test-PanelOk $cleanupInside) -and (-not (Test-Path -LiteralPath $insideSecurityPath))
      $securityDetails += "内部清理=$cleanupInsideOk"
      if (-not $cleanupInsideOk) { $securityFailures += "内部清理" }
      Start-Sleep -Milliseconds 3200

      $sentinelFinalOk = (Test-Path -LiteralPath $outsideSentinelPath) -and ((Get-Content -LiteralPath $outsideSentinelPath -Encoding UTF8 -Raw) -eq $outsideSentinelText)
      $securityDetails += "哨兵最终未变=$sentinelFinalOk"
      if (-not $sentinelFinalOk) { $securityFailures += "哨兵最终未变" }
      $linkSentinelFinalOk = (Test-Path -LiteralPath $outsideLinkSentinelPath) -and ((Get-Content -LiteralPath $outsideLinkSentinelPath -Encoding UTF8 -Raw) -eq $outsideLinkSentinelText)
      $securityDetails += "链接哨兵最终未变=$linkSentinelFinalOk"
      if (-not $linkSentinelFinalOk) { $securityFailures += "链接哨兵最终未变" }

      $results.Add((New-TestResult "文件管理目录逃逸安全回归" ($securityFailures.Count -eq 0) "失败项=$($securityFailures -join ',')；$($securityDetails -join '；')"))
    } catch {
      $results.Add((New-TestResult "文件管理目录逃逸安全回归" $false $_.Exception.Message))
    }

    try {
      $baseFileUrl = "http://127.0.0.1:$PanelPort/api/files?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey"
      $baseListUrl = "http://127.0.0.1:$PanelPort/api/files/list?daemonId=$testDaemonId&uuid=$testInstanceUuid&target=.&page=0&page_size=100&file_name=&apikey=$testApiKey"

      $stepName = "列表"
      $list1 = Invoke-PanelJson "GET" $baseListUrl
      if (-not (Test-PanelOk $list1)) { throw "列表接口失败：$($list1 | ConvertTo-Json -Depth 8)" }

      $stepName = "新建文件"
      $touch = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/touch?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "alpha.txt" }
      if (-not (Test-PanelOk $touch)) { throw "新建文件失败：$($touch | ConvertTo-Json -Depth 8)" }

      $stepName = "编辑文件"
      $edit = Invoke-PanelJson "PUT" $baseFileUrl @{ target = "alpha.txt"; text = "XRayMC smoke test $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" }
      if (-not (Test-PanelOk $edit)) { throw "编辑文件失败：$($edit | ConvertTo-Json -Depth 8)" }

      Start-Sleep -Milliseconds 1200

      $stepName = "读取文件"
      $read = Invoke-PanelJson "PUT" $baseFileUrl @{ target = "alpha.txt" }
      if (-not (Test-PanelOk $read) -or -not ([string]$read.data).Contains("XRayMC smoke test")) {
        throw "读取文件内容不符合预期：$($read | ConvertTo-Json -Depth 8)"
      }

      $stepName = "复制文件"
      $copy = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/copy?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ targets = @(, @("alpha.txt", "beta.txt")) }
      if (-not (Test-PanelOk $copy)) { throw "复制文件失败：$($copy | ConvertTo-Json -Depth 8)" }

      $stepName = "移动文件"
      $move = Invoke-PanelJson "PUT" "http://127.0.0.1:$PanelPort/api/files/move?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ targets = @(, @("beta.txt", "gamma.txt")) }
      if (-not (Test-PanelOk $move)) { throw "移动文件失败：$($move | ConvertTo-Json -Depth 8)" }

      Start-Sleep -Milliseconds 3200

      $stepName = "新建目录"
      $mkdir = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/mkdir?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "pack" }
      if (-not (Test-PanelOk $mkdir)) { throw "新建目录失败：$($mkdir | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200

      $stepName = "创建压缩源文件"
      $packTouch = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/touch?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ target = "pack/inside.txt" }
      if (-not (Test-PanelOk $packTouch)) { throw "创建压缩源文件失败：$($packTouch | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200

      $stepName = "准备压缩文件"
      $packEdit = Invoke-PanelJson "PUT" $baseFileUrl @{ target = "pack/inside.txt"; text = "XRayMC zip smoke $stamp" }
      if (-not (Test-PanelOk $packEdit)) { throw "准备压缩文件失败：$($packEdit | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200

      $stepName = "压缩文件"
      $compress = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/compress?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ source = "smoke-pack.zip"; targets = @("pack/inside.txt"); type = 1; code = "utf-8" }
      if (-not (Test-PanelOk $compress)) { throw "压缩文件失败：$($compress | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 3200

      $stepName = "解压文件"
      $unzip = Invoke-PanelJson "POST" "http://127.0.0.1:$PanelPort/api/files/compress?daemonId=$testDaemonId&uuid=$testInstanceUuid&apikey=$testApiKey" @{ source = "smoke-pack.zip"; targets = "unzipped"; type = 2; code = "utf-8" }
      if (-not (Test-PanelOk $unzip)) { throw "解压文件失败：$($unzip | ConvertTo-Json -Depth 8)" }
      Start-Sleep -Milliseconds 1200

      $stepName = "读取解压文件"
      $unzipRead = Invoke-PanelJson "PUT" $baseFileUrl @{ target = "unzipped/inside.txt" }
      if (-not (Test-PanelOk $unzipRead) -or -not ([string]$unzipRead.data).Contains("XRayMC zip smoke")) {
        throw "解压文件内容不符合预期：$($unzipRead | ConvertTo-Json -Depth 8)"
      }

      $stepName = "下载文件"
      $downloadInfo = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/files/download?daemonId=$testDaemonId&uuid=$testInstanceUuid&file_name=unzipped%2Finside.txt&apikey=$testApiKey"
      if (-not (Test-PanelOk $downloadInfo)) { throw "申请下载失败：$($downloadInfo | ConvertTo-Json -Depth 8)" }
      $downloadUrl = Get-TestDaemonUrl $DaemonPort "/download/$($downloadInfo.data.password)/inside.txt"
      $downloadResp = Invoke-WebRequest -Uri $downloadUrl -UseBasicParsing -TimeoutSec 15
      $downloadText = Convert-WebContentToText $downloadResp.Content
      if ($downloadResp.StatusCode -ne 200 -or -not $downloadText.Contains("XRayMC zip smoke")) {
        throw "下载内容不符合预期：HTTP $($downloadResp.StatusCode) $downloadText"
      }
      Start-Sleep -Milliseconds 1200

      $stepName = "上传文件"
      $uploadInfo = Invoke-PanelJson "GET" "http://127.0.0.1:$PanelPort/api/files/upload?daemonId=$testDaemonId&uuid=$testInstanceUuid&upload_dir=.&apikey=$testApiKey"
      if (-not (Test-PanelOk $uploadInfo)) { throw "申请上传失败：$($uploadInfo | ConvertTo-Json -Depth 8)" }
      $uploadSource = Join-Path $runRoot "smoke-upload.txt"
      Write-Utf8NoBom $uploadSource "XRayMC upload smoke $stamp"
      $uploadUrl = Get-TestDaemonUrl $DaemonPort "/upload/$($uploadInfo.data.password)?overwrite=true"
      $uploadResp = Invoke-MultipartUpload $uploadUrl $uploadSource
      if ($uploadResp.StatusCode -ne 200 -or -not ([string]$uploadResp.Content).Contains("OK")) {
        throw "上传响应不符合预期：HTTP $($uploadResp.StatusCode) $($uploadResp.Content)"
      }
      $uploadRead = Invoke-PanelJson "PUT" $baseFileUrl @{ target = "smoke-upload.txt" }
      if (-not (Test-PanelOk $uploadRead) -or -not ([string]$uploadRead.data).Contains("XRayMC upload smoke")) {
        throw "上传文件内容不符合预期：$($uploadRead | ConvertTo-Json -Depth 8)"
      }
      Start-Sleep -Milliseconds 1200

      $stepName = "删除文件"
      $delete = Invoke-PanelJson "DELETE" $baseFileUrl @{ targets = @("alpha.txt", "gamma.txt", "pack", "unzipped", "smoke-pack.zip", "smoke-upload.txt") }
      if (-not (Test-PanelOk $delete)) { throw "删除文件失败：$($delete | ConvertTo-Json -Depth 8)" }

      $stepName = "复查列表"
      $list2 = Invoke-PanelJson "GET" $baseListUrl
      $remaining = @($list2.data.items | Where-Object { $_.name -in @("alpha.txt", "gamma.txt", "pack", "unzipped", "smoke-pack.zip", "smoke-upload.txt") })
      $results.Add((New-TestResult "普通用户文件管理闭环" ((Test-PanelOk $list2) -and $remaining.Count -eq 0) "列表/新建/编辑/读取/复制/移动/压缩/解压/下载/上传/删除完成，残留=$($remaining.Count)"))
    } catch {
      $results.Add((New-TestResult "普通用户文件管理闭环" $false "步骤：$stepName；$($_.Exception.Message)"))
    }

    if ($hasAdminApiUser) {
      try {
        $operationLogUrl = "http://127.0.0.1:$PanelPort/api/overview/operation_logs?limit=80&apikey=$testAdminApiKey"
        $operationLogs = Invoke-PanelJson "GET" $operationLogUrl
        if (-not (Test-PanelOk $operationLogs)) { throw "操作日志接口失败：$($operationLogs | ConvertTo-Json -Depth 8)" }

        $fileLogs = @($operationLogs.data | Where-Object {
          $_.operator_name -eq $testUserName -and
          $_.instance_id -eq $testInstanceUuid -and
          [string]$_.type -like "instance_file_*"
        })
        $fileLogTypes = @($fileLogs | ForEach-Object { [string]$_.type } | Sort-Object -Unique)
        $fileLogText = ($fileLogs | ConvertTo-Json -Depth 12 -Compress)
        $requiredFileLogTypes = @(
          "instance_file_touch",
          "instance_file_update",
          "instance_file_copy",
          "instance_file_move",
          "instance_file_mkdir",
          "instance_file_compress",
          "instance_file_unzip",
          "instance_file_download",
          "instance_file_upload",
          "instance_file_delete"
        )
        $missingFileLogTypes = @($requiredFileLogTypes | Where-Object { $fileLogTypes -notcontains $_ })
        $hasFilePath = (
          $fileLogText.Contains("alpha.txt") -and
          $fileLogText.Contains("beta.txt") -and
          $fileLogText.Contains("gamma.txt") -and
          $fileLogText.Contains("smoke-pack.zip") -and
          $fileLogText.Contains("smoke-upload.txt")
        )
        $passedOperationLog = $missingFileLogTypes.Count -eq 0 -and $hasFilePath
        $results.Add((New-TestResult "文件操作日志可追溯" $passedOperationLog "user=$testUserName instance=$testInstanceUuid types=$($fileLogTypes -join ',') missing=$($missingFileLogTypes -join ',') hasFilePath=$hasFilePath"))
      } catch {
        $results.Add((New-TestResult "文件操作日志可追溯" $false $_.Exception.Message))
      }
    } else {
      $results.Add((New-TestResult "文件操作日志可追溯" $false "未准备管理员 API Key，无法读取操作日志"))
    }
  }

  Write-Host "[6/9] 检查实例启动日志回归"
  if ($hasNormalApiUser) {
    try {
      $logOpenUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/open?daemonId=$testDaemonId&uuid=$testLogInstanceUuid&apikey=$testApiKey"
      $logOpen = Invoke-PanelJson "GET" $logOpenUrl
      if (-not (Test-PanelOk $logOpen)) { throw "启动日志测试实例失败：$($logOpen | ConvertTo-Json -Depth 8)" }

      $logUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/outputlog?daemonId=$testDaemonId&uuid=$testLogInstanceUuid&apikey=$testApiKey"
      $deadline = (Get-Date).AddSeconds(12)
      $watch = [System.Diagnostics.Stopwatch]::StartNew()
      $firstStartMs = $null
      $lastLogText = ""
      $lastLogError = ""

      while ((Get-Date) -lt $deadline) {
        try {
          $logResponse = Invoke-PanelJson "GET" $logUrl
          if (Test-PanelOk $logResponse) {
            $lastLogText = [string]$logResponse.data
            if ($null -eq $firstStartMs -and $lastLogText.Contains($logStartMarker)) {
              $firstStartMs = $watch.ElapsedMilliseconds
            }
            if ($lastLogText.Contains($logStartMarker) -and $lastLogText.Contains($logEndMarker)) {
              break
            }
          } else {
            $lastLogError = $logResponse | ConvertTo-Json -Depth 8
          }
        } catch {
          $lastLogError = $_.Exception.Message
        }
        Start-Sleep -Milliseconds 300
      }

      $hasStartLog = $lastLogText.Contains($logStartMarker)
      $hasEndLog = $lastLogText.Contains($logEndMarker)
      $results.Add((New-TestResult "实例启动日志回归" ($hasStartLog -and $hasEndLog) "start=$hasStartLog end=$hasEndLog firstStartMs=$firstStartMs length=$($lastLogText.Length) lastError=$lastLogError"))
    } catch {
      $results.Add((New-TestResult "实例启动日志回归" $false $_.Exception.Message))
    }
  }

  Write-Host "[7/9] 检查交互终端输入输出"
  if ($hasNormalApiUser) {
    try {
      $consoleOpenUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/open?daemonId=$testDaemonId&uuid=$testConsoleInstanceUuid&apikey=$testApiKey"
      $consoleOpen = Invoke-PanelJson "GET" $consoleOpenUrl
      if (-not (Test-PanelOk $consoleOpen)) { throw "启动交互终端测试实例失败：$($consoleOpen | ConvertTo-Json -Depth 8)" }

      $consoleLogUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/outputlog?daemonId=$testDaemonId&uuid=$testConsoleInstanceUuid&apikey=$testApiKey"
      $readyDeadline = (Get-Date).AddSeconds(10)
      $consoleText = ""
      while ((Get-Date) -lt $readyDeadline) {
        $consoleReadyLog = Invoke-PanelJson "GET" $consoleLogUrl
        if (Test-PanelOk $consoleReadyLog) {
          $consoleText = [string]$consoleReadyLog.data
          if ($consoleText.Contains($consoleReadyMarker)) { break }
        }
        Start-Sleep -Milliseconds 300
      }
      if (-not $consoleText.Contains($consoleReadyMarker)) { throw "交互终端启动日志缺少标记：$consoleReadyMarker" }

      $socketIoClientPath = Join-Path $workDir "daemon\node_modules\socket.io-client"
      if (-not (Test-Path -LiteralPath $socketIoClientPath)) {
        throw "Socket 客户端依赖不存在：$socketIoClientPath"
      }
      $socketSmokeOutput = Invoke-NodeScript $socketSmokeScriptPath @(
        $socketIoClientPath,
        [string]$PanelPort,
        [string]$DaemonPort,
        $testDaemonId,
        $testConsoleInstanceUuid,
        $testApiKey,
        $consoleSocketMarker
      )
      $results.Add((New-TestResult "终端 Socket 实时输出" ($socketSmokeOutput.Contains('"ok":true') -or $socketSmokeOutput.Contains('"ok": true')) $socketSmokeOutput))

      $encodedCommand = [System.Uri]::EscapeDataString("echo $consoleCommandMarker")
      $consoleCommandUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/command?daemonId=$testDaemonId&uuid=$testConsoleInstanceUuid&command=$encodedCommand&apikey=$testApiKey"
      $consoleCommand = Invoke-PanelJson "GET" $consoleCommandUrl
      if (-not (Test-PanelOk $consoleCommand)) { throw "发送交互终端命令失败：$($consoleCommand | ConvertTo-Json -Depth 8)" }

      $cmdDeadline = (Get-Date).AddSeconds(10)
      while ((Get-Date) -lt $cmdDeadline) {
        $consoleCommandLog = Invoke-PanelJson "GET" $consoleLogUrl
        if (Test-PanelOk $consoleCommandLog) {
          $consoleText = [string]$consoleCommandLog.data
          if ($consoleText.Contains($consoleCommandMarker)) { break }
        }
        Start-Sleep -Milliseconds 300
      }
      if (-not $consoleText.Contains($consoleCommandMarker)) { throw "交互终端命令输出缺少标记：$consoleCommandMarker" }

      $consoleStopUrl = "http://127.0.0.1:$PanelPort/api/protected_instance/stop?daemonId=$testDaemonId&uuid=$testConsoleInstanceUuid&apikey=$testApiKey"
      $consoleStop = Invoke-PanelJson "GET" $consoleStopUrl
      if (-not (Test-PanelOk $consoleStop)) { throw "停止交互终端测试实例失败：$($consoleStop | ConvertTo-Json -Depth 8)" }

      $stopDeadline = (Get-Date).AddSeconds(10)
      $hasStopLog = $false
      while ((Get-Date) -lt $stopDeadline) {
        $consoleStopLog = Invoke-PanelJson "GET" $consoleLogUrl
        if (Test-PanelOk $consoleStopLog) {
          $consoleText = [string]$consoleStopLog.data
          if ($consoleText.Contains("exit") -or $consoleText.Contains("实例已停止") -or $consoleText.Contains("已关闭")) {
            $hasStopLog = $true
            break
          }
        }
        Start-Sleep -Milliseconds 300
      }
      $results.Add((New-TestResult "交互终端命令输入输出" ($consoleText.Contains($consoleReadyMarker) -and $consoleText.Contains($consoleCommandMarker) -and $hasStopLog) "ready=True command=True stopLog=$hasStopLog length=$($consoleText.Length)"))
    } catch {
      $results.Add((New-TestResult "交互终端命令输入输出" $false $_.Exception.Message))
    }
  }

  Write-Host "[8/9] 检查日志文件"
  Start-Sleep -Seconds 2
  $daemonLog = Join-Path $workDir "daemon\logs\current.log"
  $webLog = Join-Path $workDir "web\logs\current.log"
  $results.Add((New-TestResult "daemon 日志生成" (Test-Path -LiteralPath $daemonLog) $daemonLog))
  $results.Add((New-TestResult "panel 日志生成" (Test-Path -LiteralPath $webLog) $webLog))

  if (Test-Path -LiteralPath $daemonLog) {
    $daemonTail = (Get-Content -LiteralPath $daemonLog -Encoding UTF8 -Tail 80) -join "`n"
    $results.Add((New-TestResult "daemon 无自动启动实例错误" (-not ($daemonTail -match "自动启动时错误")) "检查 recent current.log"))
  }

  Write-Host "[9/9] 汇总结果"
} catch {
  $results.Add((New-TestResult "测试脚本异常" $false $_.Exception.Message))
} finally {
  foreach ($proc in $started) {
    try {
      if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
      }
    } catch {}
  }

  $passed = @($results | Where-Object { $_.passed }).Count
  $failed = @($results | Where-Object { -not $_.passed }).Count
  $summary = [pscustomobject]@{
    startedAt = $stamp
    sourceProductionCode = $SourceProductionCode
    workDir = $workDir
    panelPort = $PanelPort
    daemonPort = $DaemonPort
    passed = $passed
    failed = $failed
    results = $results
  }
  Write-Utf8NoBom $reportPath ($summary | ConvertTo-Json -Depth 30)

  $lines = @()
  $lines += "XRayMC 实际环境冒烟测试报告"
  $lines += "时间：$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
  $lines += "临时运行目录：$workDir"
  $lines += "通过：$passed"
  $lines += "失败：$failed"
  foreach ($r in $results) {
    $mark = if ($r.passed) { "[通过]" } else { "[失败]" }
    $lines += "$mark $($r.name) - $($r.detail)"
  }
  Write-Utf8NoBom $summaryPath ($lines -join [Environment]::NewLine)

  if (-not $KeepWorkDir) {
    try {
      Assert-PathInside $workDir $WorkRoot
      if (Test-Path -LiteralPath $workDir) {
        Remove-Item -LiteralPath $workDir -Recurse -Force
      }
    } catch {
      Write-Warning "清理临时运行目录失败：$($_.Exception.Message)"
    }
  }

  Write-Host "报告：$reportPath"
  Write-Host "摘要：$summaryPath"
  if ($failed -gt 0) {
    Write-Host "测试失败：$failed 项"
    exit 1
  }
  Write-Host "测试通过：$passed 项"
}
