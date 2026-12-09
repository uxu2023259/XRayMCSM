// @Entity
export default class SystemConfig {
  // HTTP service port, IP and path prefix
  httpPort: number = 23333;
  httpIp: string = "";
  prefix: string = "";

  // reverse proxy mode
  reverseProxyMode: boolean = false;
  // reverse proxy header
  reverseProxyHeader: string = "X-Real-IP";

  // data transfer port
  dataPort: number = 23334;

  // Distributed forwarding mode
  forwardType: number = 1;

  // Whether to allow cross-domain requests
  crossDomain: boolean = false;

  // Whether to use Gzip compression for HTTP return information
  gzip: boolean = false;

  // Maximum simultaneous compression tasks
  maxCompress: number = 1;

  // Maximum simultaneous download tasks
  maxDownload: number = 10;

  // Decompression implementation form
  zipType: number = 1;

  // TOTP drift tolerance, in steps (30 seconds)
  totpDriftToleranceSteps: number = 0;

  // Login times IP limit
  loginCheckIp: boolean = true;

  // login Copyright Information
  loginInfo: string = "";

  // Whether to open the file management function for ordinary users
  canFileManager = true;

  // Default instance group displayed on the instance list
  defaultInstanceGroup = "未分组";

  // Whether to allow template-based instance reset, which may pose a security risk.
  // If you use Docker and need commercial functionality, you can try turning this feature on and testing it.
  allowUsePreset = false;

  // Panel display language
  language = "zh_cn";

  // Quick installation address
  presetPackAddr = "https://script.mcsmanager.com/market.json";

  // Redis address (Experimental Features)
  redisUrl = "";

  // Whether to allow users to edit the start & update command of Docker instances
  allowChangeCmd = false;

  // This option determines whether the entire panel can use an API key.
  // If set to fail, even if the user has already generated an API key,
  // they will no longer be able to use it.
  // Undefined is reserved for old configuration files that predate this
  // setting; initSystemConfig migrates those files to the legacy allow-all
  // behavior. Fresh installations explicitly initialize it to false.
  enableApiKey: boolean | "ONLY_ADMIN" | undefined = undefined;
  // Internal migration marker. Older versions could persist the default false
  // before an administrator ever chose a policy, so the value alone cannot
  // distinguish an old default from an explicit choice.
  apiKeyAccessConfigured = false;

  // Operation audit log settings
  // Whether to record user operations (audit log)
  operationLogEnabled = true;
  // Rotate to a new JSONL file after this many records (a new file also starts each day)
  operationLogMaxLinesPerFile = 200;
  // Delete log files older than N days (0 = keep forever)
  operationLogKeepDays = 30;
  // Delete the oldest log files when the total record count exceeds N (0 = unlimited)
  operationLogMaxTotalLines = 20000;
  // Per-category recording switches
  operationLogRecordLogin = true;
  operationLogRecordInstance = true;
  operationLogRecordFile = true;
  operationLogRecordUser = true;
  operationLogRecordSystem = true;

  // -----
  // When enabled, the panel can connect to the upstream redeem platform
  // to sell instances based on redeem
  // (this feature may not be available in some countries)
  businessMode = false;
  businessId = "";
  panelId = "";
  registerCode = "";
  // -----

  // Whether to enable SSL/TLS (HTTPS)
  ssl = false;
  // SSL certificate file path (.pem)
  sslPemPath = "";
  // SSL private key file path (.key)
  sslKeyPath = "";

  // ---- Update source (manifest URL for manual self-update) ----
  // Full URL to a manifest.json describing available updates. Empty disables update information.
  updateSourceUrl = "https://mcsmanager.com/upgrade/manifest.json";
}
