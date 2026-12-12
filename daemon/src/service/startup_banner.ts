import logger from "./log";

// Print the daemon startup banner.
//
// The access key is a secret: it is printed with console.log (stdout only)
// so it reaches the operator's terminal but is NEVER persisted into the
// application log file (logs/current.log and its rotations), unlike every
// other banner line which goes through the logger.
export function printStartupBanner(config: { port: number; ssl: boolean; key: string }) {
  logger.info("----------------------------");
  logger.info("守护进程现已成功启动");
  logger.info("参考文档：XRayMCSM");
  let appHost = `访问地址: http://localhost:${config.port}`;
  if (config.ssl) appHost = appHost.replace("http", "https");
  logger.info(appHost);
  logger.info("配置文件：data/Config/global.json");
  console.log(`访问密钥：${config.key}`);
  logger.info("密钥作为唯一认证方式，请使用 XRayMCSM 面板的节点功能连接程序");
  logger.info("你可以使用 Ctrl+C 快捷键即可关闭程序");
  logger.info("----------------------------");
  console.log("");
}
