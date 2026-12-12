import fs from "fs-extra";
import http from "http";
import https from "https";
import Koa from "koa";
import koaBody, { HttpMethodEnum } from "koa-body";
import compress from "koa-compress";
import session from "koa-session";
import koaStatic from "koa-static";
import { removeTrail } from "mcsmanager-common";
import open from "open";
import os from "os";
import path from "path";
import { v4 } from "uuid";
import RedisStorage from "./app/common/storage/redis_storage";
import Storage from "./app/common/storage/sys_storage";
import { mountRouters } from "./app/index";
import { preCheckMiddleware } from "./app/middleware/precheck";
import { middleware as protocolMiddleware } from "./app/middleware/protocol";
import { logger } from "./app/service/log";
import SystemRemoteService from "./app/service/remote_service";
import SystemUser from "./app/service/user_service";
import versionAdapter from "./app/service/version_adapter";
import { initSystemConfig, systemConfig } from "./app/setting";
import { checkBusinessMode, getVersion, initVersionManager } from "./app/version";

function hasParams(name: string) {
  return process.argv.includes(name);
}

function setupHttp(
  koaApp: Koa,
  ssl: boolean,
  sslPemPath: string,
  sslKeyPath: string,
  port: number,
  host?: string
) {
  let httpServer: http.Server | https.Server;

  if (ssl) {
    const options = {
      cert: fs.readFileSync(path.join(sslPemPath)),
      key: fs.readFileSync(path.join(sslKeyPath))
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

  httpServer.listen(port, host);
  logger.info("==================================");
  logger.info("控制面板端已启动");
  logger.info("项目参考: XRayMCSM");
  let appHost = `访问地址: http://localhost:${port}`;
  if (ssl) appHost = appHost.replace("http", "https");
  logger.info(appHost);
  logger.info(`软件公网访问需开放端口 ${port} 与守护进程端口`);
  logger.info("你可以使用 Ctrl+C 快捷键即可关闭程序");
  logger.info("==================================");

  if (os.platform() == "win32" && hasParams("--open")) {
    open(ssl ? `https://localhost:${port}/` : `http://localhost:${port}/`);
  }
}

async function processExit() {
  try {
    logger.warn("程序已收到退出信号，正在准备关闭中...");
    logger.warn("已关闭！");
  } catch (err) {
    logger.error(err);
  } finally {
    process.exit(0);
  }
}

["SIGTERM", "SIGINT", "SIGQUIT"].forEach(function (sig) {
  process.on(sig, () => {
    logger.warn(`${sig} close process signal detected.`);
    processExit();
  });
});

process.stdin.on("data", (v) => {
  const command = v.toString().replace("\n", "").replace("\r", "").trim().toLowerCase();
  if (command === "exit") processExit();
});

async function main() {
  // load global configuration file
  initSystemConfig();

  if (systemConfig && systemConfig?.redisUrl?.length != 0) {
    await RedisStorage.initialize(systemConfig.redisUrl);
    Storage.setStorageType(Storage.TYPE.REDIS);
  }

  initVersionManager();
  const VERSION = getVersion();

  console.log(`
+---------------------------+
|       X R A Y M C         |
|           PANEL            |
+---------------------------+
Version ${VERSION}
`);

  // Detect whether the configuration file is from an older version and update it if so.
  versionAdapter.detectConfig();

  checkBusinessMode();

  // Initialize services
  await SystemUser.initialize();
  await SystemRemoteService.initialize();

  const app = new Koa({
    proxy: systemConfig?.reverseProxyMode || false,
    proxyIpHeader: systemConfig?.reverseProxyHeader || "X-Real-IP"
  });

  // Listen for Koa errors
  app.on("error", (error) => {
    // Block all Koa framework level events
    // When Koa is attacked by a short connection flood, it is easy for error messages to swipe the screen, which may indirectly affect the operation of some applications
  });

  app.use(preCheckMiddleware);
  app.use(
    koaBody({
      multipart: true,
      parsedMethods: [
        HttpMethodEnum.GET,
        HttpMethodEnum.PUT,
        HttpMethodEnum.POST,
        HttpMethodEnum.DELETE
      ],
      formidable: {
        maxFileSize: 1024 * 1024 * 500,
        maxFiles: 1
      },
      jsonLimit: "10mb",
      onError(err, ctx) {
        logger.error("koaBody Lib Error:", err);
      }
    })
  );

  app.keys = [v4()];
  app.use(
    session(
      {
        key: v4(),
        maxAge: 86400000,
        overwrite: true,
        httpOnly: true,
        signed: true,
        rolling: false,
        renew: false,
        secure: false
      },
      app
    )
  );

  app.use(async (ctx, next) => {
    const ignoreUrls = ["/api/overview", "/api/files/status"];
    for (const iterator of ignoreUrls) {
      if (ctx.URL.pathname.includes(iterator)) return await next();
    }
    await next();
  });

  if (systemConfig && systemConfig.prefix != "") {
    const prefix = systemConfig.prefix;
    app.use(async (ctx, next) => {
      if (ctx.url.startsWith(prefix)) {
        const orig = ctx.url;
        ctx.url = ctx.url.slice(prefix.length);
        if (!ctx.url.startsWith("/")) {
          ctx.url = "/" + ctx.url;
        }
        await next();
        ctx.url = orig;
      } else {
        ctx.redirect(removeTrail(prefix, "/") + ctx.url);
      }
    });
  }

  // HTTP response compression
  systemConfig?.gzip && app.use(compress({ threshold: 1024 }));

  app.use(protocolMiddleware);
  app.use(
    koaStatic(path.join(process.cwd(), "public"), {
      maxAge: 24 * 60 * 60 * 1000, // 1 day
      setHeaders(res, filePath) {
        if (path.basename(filePath) === "index.html") res.setHeader("Cache-Control", "no-cache");
      }
    })
  );

  mountRouters(app);

  process.on("uncaughtException", function (err) {
    logger.error(`ERROR (uncaughtException):`, err);
  });

  process.on("unhandledRejection", (reason, p) => {
    logger.error(`ERROR (unhandledRejection):`, reason, p);
  });

  if (systemConfig)
    setupHttp(
      app,
      systemConfig.ssl,
      systemConfig.sslPemPath,
      systemConfig.sslKeyPath,
      systemConfig.httpPort,
      systemConfig.httpIp
    );
}

main().catch((err) => {
  logger.error("main() error:", err);
  process.exit(0);
});
