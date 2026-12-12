import fs from "fs-extra";
import http from "http";
import https from "https";
import { removeTrail } from "mcsmanager-common";
import path from "path";
import { Server, Socket } from "socket.io";
import { GOLANG_ZIP_PATH, PTY_PATH } from "./const";
import { globalConfiguration } from "./entity/config";
import "./service/async_task_service";
import "./service/async_task_service/quick_install";
import { checkDependencies } from "./service/dependencies";
import * as koa from "./service/http";
import logger from "./service/log";
import * as protocol from "./service/protocol";
import * as router from "./service/router";
import InstanceSubsystem from "./service/system_instance";
import "./service/system_visual_data";
import uploadManager from "./service/upload_manager";
import { getVersion, initVersionManager } from "./service/version";
import versionAdapter from "./service/version_adapter";

initVersionManager();
const VERSION = getVersion();

console.log(`
+---------------------------+
|       X R A Y M C         |
|           DAEMON            |
+---------------------------+
Version ${VERSION}
`);

// Initialize the global configuration service
globalConfiguration.load();
const config = globalConfiguration.config;

// Detect whether the configuration file is from an older version and update it if so.
versionAdapter.detectConfig();

checkDependencies();

// The daemon UI locale is fixed to Simplified Chinese.
config.language = "zh_cn";

logger.info("LANGUAGE: zh_cn");
logger.info("欢迎使用 XRayMCSM 守护进程");

// Initialize HTTP service
const koaApp = koa.initKoa();

// Listen for Koa errors
koaApp.on("error", (error) => {
  // Block all Koa framework error
  // When Koa is attacked by a short connection flood, it is easy for error messages to swipe the screen, which may indirectly affect the operation of some applications
});

let httpServer: http.Server | https.Server;
if (config.ssl) {
  const options = {
    cert: fs.readFileSync(path.join(config.sslPemPath)),
    key: fs.readFileSync(path.join(config.sslKeyPath))
  };
  httpServer = https.createServer(options, koaApp.callback());
} else {
  httpServer = http.createServer(koaApp.callback());
}

httpServer.on("error", (err) => {
  logger.error("HTTP/Socket 服务启动错误，可能是端口被占用，权限不足或网卡设备不可用。");
  logger.error(err);
  process.exit(1);
});
httpServer.listen(config.port, config.ip);

// Initialize Websocket service to HTTP service
const io = new Server(httpServer, {
  serveClient: false,
  pingInterval: 1000 * 20,
  pingTimeout: 1000 * 10,
  cookie: false,
  path: removeTrail(config.prefix, "/") + "/socket.io",
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  },
  maxHttpBufferSize: 1e7
});

// Initialize application instance system
try {
  InstanceSubsystem.loadInstances();
  logger.info(`所有应用实例已加载，总计 ${InstanceSubsystem.getInstances().length} 个`);
} catch (err) {
  logger.error("读取本地实例文件失败:", err);
  process.exit(-1);
}

(function initCompressModule() {
  try {
    fs.chmodSync(GOLANG_ZIP_PATH, 0o755);
    fs.chmodSync(PTY_PATH, 0o755);
  } catch (error: any) {
    logger.error(error?.message);
    logger.error("初始化部分模块失败，请检查 daemon/lib 下的文件是否存在或权限是否正常！");
  }
})();

// Initialize Websocket server
io.on("connection", (socket: Socket) => {
  protocol.addGlobalSocket(socket);
  router.navigation(socket);

  socket.on("error", (err) => {
    logger.error("Connection(): Socket.io Error:", err);
  });

  socket.on("disconnect", () => {
    protocol.delGlobalSocket(socket);
    for (const name of socket.eventNames()) socket.removeAllListeners(name);
  });
});

process.on("uncaughtException", function (err) {
  logger.error(`Error: UncaughtException:`, err);
});

process.on("unhandledRejection", (reason, p) => {
  logger.error(`Error: UnhandledRejection:`, reason, p);
});

logger.info("----------------------------");
logger.info("守护进程现已成功启动");
logger.info("参考文档：XRayMCSM");
let appHost = `访问地址: http://localhost:${config.port}`;
if (config.ssl) appHost = appHost.replace("http", "https");
logger.info(appHost);
logger.info("配置文件：data/Config/global.json");
logger.info(`访问密钥：${config.key}`);
logger.info("密钥作为唯一认证方式，请使用 XRayMCSM 面板的节点功能连接程序");
logger.info("你可以使用 Ctrl+C 快捷键即可关闭程序");
logger.info("----------------------------");
console.log("");

let isExiting = false;
async function listenExitSig(signal: string, isForce = true) {
  if (isExiting && !isForce) {
    logger.warn("程序正在退出中，请稍等...");
    return;
  }

  try {
    if (isExiting) {
      // User interrupted the process, now force exit
      logger.warn(`收到来自系统的 ${signal} 信号，正在尝试关闭所有实例...`);
      logger.info("正在强制关闭守护进程");
      await InstanceSubsystem.exit(true); // Force close all instances
      await uploadManager.exit();
      logger.info("程序已退出！");
      process.exit(0);
    } else {
      logger.warn(`收到来自系统的 ${signal} 信号，正在尝试关闭所有实例...`);
      isExiting = true;

      if (isForce || !config.enableSoftShutdown) {
        // Force mode
        await InstanceSubsystem.exit(true);
      } else {
        // Soft shutdown with configurable strategy
        await InstanceSubsystem.softExit(
          Boolean(config.softShutdownSkipDocker),
          Number(config.softShutdownWaitSeconds) || 10
        );
      }

      await uploadManager.exit();
      logger.info("程序已退出！");
      process.exit(0);
    }
  } catch (err) {
    logger.error(err);
    process.exit(-1);
  }
}

// Listen for close process signals
["SIGTERM", "SIGINT", "SIGQUIT"].forEach(function (sig) {
  process.on(sig, async () => {
    await listenExitSig(sig, false); // Use soft exit by default
  });
});

process.stdin.on("data", (v) => {
  const command = v.toString().replace("\n", "").replace("\r", "").trim().toLowerCase();
  if (command === "exit") listenExitSig("exit", false); // Use soft exit
});
