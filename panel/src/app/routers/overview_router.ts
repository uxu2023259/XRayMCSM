import Router from "@koa/router";
import { GlobalVariable, systemInfo } from "mcsmanager-common";
import os from "os";
import { ROLE } from "../entity/user";
import permission from "../middleware/permission";
import { operationLogger } from "../service/operation_logger";
import {
  BAN_IP_COUNT,
  ILLEGAL_ACCESS_KEY,
  LOGIN_COUNT,
  LOGIN_FAILED_COUNT_KEY
} from "../service/passport_service";
import RemoteRequest from "../service/remote_command";
import RemoteServiceSubsystem from "../service/remote_service";
import VisualDataSubsystem from "../service/visual_data";
import { mapWithConcurrency } from "../service/map_with_concurrency";
import { getVersion, specifiedDaemonVersion } from "../version";

const router = new Router({ prefix: "/overview" });
const MAX_PARALLEL_REMOTE_OVERVIEWS = 16;
let overviewRequest: Promise<IPanelOverviewResponse> | undefined;

function getOverviewResponse() {
  if (overviewRequest) return overviewRequest;

  const request = (async (): Promise<IPanelOverviewResponse> => {
    // Get the information of the remote service concurrently
    const remoteInfoList = await mapWithConcurrency(
      Array.from(RemoteServiceSubsystem.services.values()),
      MAX_PARALLEL_REMOTE_OVERVIEWS,
      async (remoteService) => {
        let remoteInfo: any = {};
        try {
          remoteInfo = await new RemoteRequest(remoteService).request("info/overview");
        } catch (err) {
          // Ignore an individual node failure and keep the rest of the overview usable.
        }
        // assign some identifier value
        remoteInfo.uuid = remoteService.uuid;
        remoteInfo.ip = remoteService.config.ip;
        remoteInfo.port = remoteService.config.port;
        remoteInfo.prefix = remoteService.config.prefix;
        remoteInfo.available = remoteService.available;
        remoteInfo.remarks = remoteService.config.remarks;
        remoteInfo.remoteMappings = remoteService.config.remoteMappings;
        return remoteInfo;
      }
    );
    const selfInfo = systemInfo();
    // Get the information of the system where the panel is located
    return {
      version: getVersion(),
      specifiedDaemonVersion: specifiedDaemonVersion(),
      process: {
        cpu: selfInfo.processCpu,
        memory: process.memoryUsage().rss,
        cwd: selfInfo.cwd
      },
      record: {
        logined: GlobalVariable.get(LOGIN_COUNT, 0),
        illegalAccess: GlobalVariable.get(ILLEGAL_ACCESS_KEY, 0),
        banips: GlobalVariable.get(BAN_IP_COUNT, 0),
        loginFailed: GlobalVariable.get(LOGIN_FAILED_COUNT_KEY, 0)
      },
      system: {
        user: os.userInfo(),
        time: new Date().getTime(),
        totalmem: selfInfo.totalmem,
        freemem: selfInfo.freemem,
        type: selfInfo.type,
        version: os.version(),
        node: process.version,
        hostname: selfInfo.hostname,
        loadavg: selfInfo.loadavg,
        platform: selfInfo.platform,
        release: selfInfo.release,
        uptime: os.uptime(),
        cpu: selfInfo.cpuUsage
      },
      chart: {
        system: VisualDataSubsystem.getSystemChartArray(),
        request: VisualDataSubsystem.getStatusChartArray()
      },
      remoteCount: RemoteServiceSubsystem.count(),
      remote: remoteInfoList
    };
  })();

  const sharedRequest = request.finally(() => {
    if (overviewRequest === sharedRequest) overviewRequest = undefined;
  });
  overviewRequest = sharedRequest;
  return sharedRequest;
}

// [Top-level Permission]
// Control panel home page information overview routing
router.get("/", permission({ level: ROLE.ADMIN, token: false }), async (ctx) => {
  ctx.body = await getOverviewResponse();
});

// [Top-level Permission]
// Get user operation logs
router.get("/operation_logs", permission({ level: ROLE.ADMIN }), async (ctx) => {
  const limit = +(ctx?.query?.limit || 20);

  if (isNaN(limit)) return ctx.throw(400, "Invalid limit value. It must be a number.");

  if (limit <= 0 || limit > 200)
    return ctx.throw(400, "Invalid limit value. It must be between 1 and 200.");

  ctx.body = await operationLogger.get(limit);
});

router.get("/operation_logs/search", permission({ level: ROLE.ADMIN }), async (ctx) => {
  const readOptionalString = (key: string) => {
    const value = ctx.query[key];
    if (value === undefined) return undefined;
    if (typeof value !== "string") {
      ctx.throw(400, `Invalid ${key} value.`);
      return undefined;
    }
    const normalized = value.trim();
    if (normalized.length > 256) ctx.throw(400, `${key} is too long.`);
    return normalized || undefined;
  };

  const readOptionalNumber = (key: string, fallback?: number) => {
    const raw = readOptionalString(key);
    if (raw === undefined) return fallback;
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) {
      ctx.throw(400, `Invalid ${key} value.`);
    }
    return value;
  };

  const page = readOptionalNumber("page", 1)!;
  const pageSize = readOptionalNumber("page_size", 20)!;
  const startTime = readOptionalNumber("start_time");
  const endTime = readOptionalNumber("end_time");

  if (page < 1) ctx.throw(400, "Page must be at least 1.");
  if (pageSize < 1 || pageSize > 100) {
    ctx.throw(400, "Page size must be between 1 and 100.");
  }
  if (startTime && endTime && startTime > endTime) {
    ctx.throw(400, "Start time must not be after end time.");
  }

  ctx.body = await operationLogger.search({
    page,
    pageSize,
    type: readOptionalString("type"),
    level: readOptionalString("level"),
    operatorName: readOptionalString("operator_name"),
    keyword: readOptionalString("keyword"),
    startTime,
    endTime
  });
});

export default router;
