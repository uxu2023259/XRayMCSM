import Router from "@koa/router";
import { ROLE } from "../entity/user";
import permission from "../middleware/permission";
import validator from "../middleware/validator";
import { operationLogger } from "../service/operation_logger";
import { getUserUuid } from "../service/passport_service";
import { isTopPermissionByUuid } from "../service/permission_service";
import RemoteRequest from "../service/remote_command";
import RemoteServiceSubsystem from "../service/remote_service";
import { mapWithConcurrency } from "../service/map_with_concurrency";
import userSystem from "../service/user_service";
import { logger } from "../service/log";

const router = new Router({ prefix: "/service" });
const DEFAULT_INSTANCE_GROUP = "未分组";
const MAX_PARALLEL_REMOTE_INSTANCE_QUERIES = 16;
const globalInstanceRequests = new Map<string, Promise<Record<string, any>>>();

function getGlobalInstanceRequest(
  key: string,
  load: () => Promise<Record<string, any>>
) {
  const existing = globalInstanceRequests.get(key);
  if (existing) return existing;

  const request = load();
  const sharedRequest = request.finally(() => {
    if (globalInstanceRequests.get(key) === sharedRequest) globalInstanceRequests.delete(key);
  });
  globalInstanceRequests.set(key, sharedRequest);
  return sharedRequest;
}

function toRemoteServiceInfo(remoteService: any) {
  return {
    uuid: remoteService.uuid,
    ip: remoteService.config.ip,
    port: remoteService.config.port,
    prefix: remoteService.config.prefix,
    available: remoteService.available,
    remarks: remoteService.config.remarks
  };
}

function getUserInstanceDaemonId(instance: any) {
  return String(instance?.daemonId || instance?.serviceUuid || "");
}

function getUserAuthorizedDaemonIds(userUuid: string) {
  const user = userSystem.getInstance(userUuid);
  const daemonIds = new Set<string>();
  for (const instance of user?.instances || []) {
    const daemonId = getUserInstanceDaemonId(instance);
    if (daemonId) daemonIds.add(daemonId);
  }
  return daemonIds;
}

function filterUserAuthorizedInstances(instances: any[], userUuid: string, daemonId: string) {
  if (isTopPermissionByUuid(userUuid)) return instances;
  const user = userSystem.getInstance(userUuid);
  const authorized = new Set(
    (user?.instances || [])
      .filter((instance) => getUserInstanceDaemonId(instance) === daemonId)
      .map((instance) => String(instance.instanceUuid))
  );
  return instances.filter((instance) => authorized.has(String(instance.instanceUuid)));
}

function filterInstanceList(instances: any[], condition: any, tagList: string[], group: string) {
  const instanceName = String(condition?.instanceName || "").trim().toLowerCase();
  const status = String(condition?.status ?? "").trim();
  const targetGroup = String(group || "").trim();
  const tags = tagList.map((tag) => String(tag).trim()).filter(Boolean);

  return instances.filter((instance) => {
    const config = instance?.config || {};
    if (instanceName && !String(config.nickname || "").toLowerCase().includes(instanceName))
      return false;
    if (status && Number(instance.status) !== Number(status)) return false;
    if (targetGroup) {
      const groupName = String(config.group || "").trim() || DEFAULT_INSTANCE_GROUP;
      if (groupName !== targetGroup) return false;
    }
    if (tags.length > 0) {
      const myTags = Array.isArray(config.tag) ? config.tag.map((tag: any) => String(tag)) : [];
      const matched = tags.filter((tag) => myTags.includes(tag));
      if (matched.length !== tags.length) return false;
    }
    return true;
  });
}

function makePagedInstanceResult(
  instances: any[],
  page: number,
  pageSize: number,
  metadataSource: any[] = instances
) {
  const allTags: string[] = [];
  const allGroups: string[] = [];
  for (const instance of metadataSource) {
    const config = instance?.config || {};
    if (Array.isArray(config.tag)) allTags.push(...config.tag.map((tag: any) => String(tag)));
    allGroups.push(String(config.group || "").trim() || DEFAULT_INSTANCE_GROUP);
  }
  const maxPage = Math.max(1, Math.ceil(instances.length / pageSize));
  const safePage = Math.min(Math.max(1, page), maxPage);
  const start = (safePage - 1) * pageSize;
  return {
    page: safePage,
    pageSize,
    maxPage,
    allTags: Array.from(new Set(allTags)).slice(0, 60),
    allGroups: Array.from(new Set(allGroups)).slice(0, 60),
    data: instances.slice(start, start + pageSize)
  };
}

// Get the list of remote services
// Contains only service information, not a list of instance information
router.get("/remote_services_list", permission({ level: ROLE.USER }), async (ctx) => {
  const userUuid = getUserUuid(ctx);
  const isAdmin = isTopPermissionByUuid(userUuid);
  const authorizedDaemonIds = isAdmin ? null : getUserAuthorizedDaemonIds(userUuid);
  const result = new Array();
  for (const iterator of RemoteServiceSubsystem.services.entries()) {
    const remoteService = iterator[1];
    if (!isAdmin && !authorizedDaemonIds?.has(remoteService.uuid)) continue;
    result.push(toRemoteServiceInfo(remoteService));
  }
  ctx.body = result;
});

// Query the daemon for the specified instance
router.get(
  "/remote_service_instances",
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, page: Number, page_size: Number } }),
  async (ctx) => {
    const userUuid = getUserUuid(ctx);
    const isAdmin = isTopPermissionByUuid(userUuid);
    const daemonId = String(ctx.query.daemonId);
    const page = Math.max(1, Number(ctx.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(ctx.query.page_size) || 10));
    const instanceName = ctx.query.instance_name;
    const status = ctx.query.status;
    const tag = String(ctx.query.tag);
    const group = String(ctx.query.group || "").trim();
    const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
    let tagList: string[] = [];
    try {
      tagList = JSON.parse(tag);
    } catch (error) {
      // ignore
    }
    if (!isAdmin) {
      const user = userSystem.getInstance(userUuid);
      const targetInstanceUuids = (user?.instances || [])
        .filter((instance) => getUserInstanceDaemonId(instance) === daemonId)
        .map((instance) => String(instance.instanceUuid));
      if (!remoteService || !remoteService.available || targetInstanceUuids.length === 0) {
        ctx.body = makePagedInstanceResult([], page, pageSize);
        return;
      }
      let sectionResult: any[] = [];
      try {
        sectionResult = await new RemoteRequest(remoteService).request("instance/section", {
          instanceUuids: targetInstanceUuids
        });
      } catch (error: any) {
        logger.warn(
          `[USER_INSTANCE_LIST] 用户 ${userUuid} 查询节点 ${daemonId} 的授权实例失败，已返回空列表：${
            error?.message || error
          }`
        );
        ctx.body = makePagedInstanceResult([], page, pageSize);
        return;
      }
      const authorizedInstances = filterUserAuthorizedInstances(sectionResult || [], userUuid, daemonId);
      const filteredInstances = filterInstanceList(
        authorizedInstances,
        { instanceName, status },
        tagList,
        group
      );
      ctx.body = makePagedInstanceResult(filteredInstances, page, pageSize, authorizedInstances);
      return;
    }
    const result = await new RemoteRequest(remoteService).request("instance/select", {
      page,
      pageSize,
      condition: {
        instanceName,
        status,
        group: group || null,
        tag: tagList.length > 0 ? tagList : null
      }
    });
    ctx.body = result;
  }
);

// [Top-level Permission]
// Query global instances from multiple daemons
router.get(
  "/remote_services_instances_global",
  permission({ level: ROLE.ADMIN }),
  validator({ query: { page: Number, page_size: Number } }),
  async (ctx) => {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(ctx.query.page_size) || 10));
    const instanceName = ctx.query.instance_name;
    const status = ctx.query.status;
    const requestKey = JSON.stringify([page, pageSize, instanceName ?? null, status ?? null]);

    ctx.body = await getGlobalInstanceRequest(requestKey, async () => {
      const result: Record<string, any> = {};
      await mapWithConcurrency(
        Array.from(RemoteServiceSubsystem.services.values()),
        MAX_PARALLEL_REMOTE_INSTANCE_QUERIES,
        async (remoteService) => {
          try {
            const instanceResult = await new RemoteRequest(remoteService).request("instance/select", {
              page: page,
              pageSize: pageSize,
              condition: {
                instanceName,
                status
              }
            });
            result[remoteService.uuid] = {
              instances: instanceResult.data || [],
              maxPage: instanceResult.maxPage || 1,
              page: instanceResult.page || 1
            };
          } catch (err: any) {
            result[remoteService.uuid] = {
              instances: [],
              maxPage: 1,
              page: 1
            };
          }
        }
      );
      return result;
    });
  }
);

// [Top-level Permission]
// Get remote server system information
router.get("/remote_services_system", permission({ level: ROLE.ADMIN }), async (ctx) => {
  const result = new Array();
  for (const iterator of RemoteServiceSubsystem.services.entries()) {
    const remoteService = iterator[1];
    let instancesInfo = null;
    try {
      instancesInfo = await new RemoteRequest(remoteService).request("info/overview");
    } catch (err) {
      continue;
    }
    result.push(instancesInfo);
  }
  ctx.body = result;
});

// [Top-level Permission]
// Get remote server instance information (browse too large)
router.get("/remote_services", permission({ level: ROLE.ADMIN }), async (ctx) => {
  const result = new Array();
  for (const iterator of RemoteServiceSubsystem.services.entries()) {
    const remoteService = iterator[1];
    let instancesInfo = [];
    try {
      instancesInfo = await new RemoteRequest(remoteService).request("instance/overview");
    } catch (err) {
      // ignore request errors
    }
    // send remote command if connection is available
    result.push({
      uuid: remoteService.uuid,
      ip: remoteService.config.ip,
      port: remoteService.config.port,
      prefix: remoteService.config.prefix,
      available: remoteService.available,
      remarks: remoteService.config.remarks,
      instances: instancesInfo
    });
  }
  ctx.body = result;
});

// [Top-level Permission]
// add remote service
router.post(
  "/remote_service",
  permission({ level: ROLE.ADMIN }),
  validator({ body: { apiKey: String, port: Number, ip: String, remarks: String } }),
  async (ctx) => {
    const parameter = ctx.request.body;
    // do asynchronous registration
    const instance = await RemoteServiceSubsystem.registerRemoteService({
      apiKey: parameter.apiKey,
      port: parameter.port,
      ip: parameter.ip,
      prefix: parameter.prefix ?? "",
      remarks: parameter.remarks ?? ""
    });

    operationLogger.log("daemon_create", {
      operator_ip: ctx.ip,
      operator_name: ctx.session?.["userName"],
      daemon_id: instance.uuid
    });

    ctx.body = instance.uuid;
  }
);

// [Top-level Permission]
// Modify remote service parameters
router.put(
  "/remote_service",
  permission({ level: ROLE.ADMIN }),
  validator({ query: { uuid: String } }),
  async (ctx) => {
    const uuid = String(ctx.request.query.uuid);
    const parameter = ctx.request.body || {};
    const daemonSetting = parameter?.setting || {};
    const daemon = RemoteServiceSubsystem.getInstance(uuid);

    if (daemonSetting && daemon?.available) {
      await new RemoteRequest(daemon).request("info/setting", {
        ...daemonSetting,
        port: parameter.daemonPort
      });
    }

    if (!RemoteServiceSubsystem.services.has(uuid)) throw new Error("Instance does not exist");

    await RemoteServiceSubsystem.edit(uuid, {
      port: parameter.port,
      ip: parameter.ip,
      prefix: parameter.prefix ?? "",
      apiKey: parameter.apiKey,
      remarks: parameter.remarks,
      remoteMappings: parameter.remoteMappings ?? []
    });

    operationLogger.log("daemon_config_change", {
      operator_ip: ctx.ip,
      operator_name: ctx.session?.["userName"],
      daemon_id: uuid
    });

    ctx.body = true;
  }
);

// [Top-level Permission]
// delete remote service
router.delete(
  "/remote_service",
  permission({ level: ROLE.ADMIN }),
  validator({ query: { uuid: String } }),
  async (ctx) => {
    const uuid = String(ctx.request.query.uuid);
    if (!RemoteServiceSubsystem.services.has(uuid)) throw new Error("Instance does not exist");
    await RemoteServiceSubsystem.deleteRemoteService(uuid);
    operationLogger.log("daemon_remove", {
      operator_ip: ctx.ip,
      operator_name: ctx.session?.["userName"],
      daemon_id: uuid
    });
    ctx.body = true;
  }
);

// [Top-level Permission]
// connect to remote instance
router.get(
  "/link_remote_service",
  permission({ level: ROLE.ADMIN }),
  validator({ query: { uuid: String } }),
  async (ctx) => {
    const uuid = String(ctx.request.query.uuid);
    if (!RemoteServiceSubsystem.services.has(uuid)) throw new Error("Instance does not exist");
    try {
      RemoteServiceSubsystem.getInstance(uuid)?.connect();
      ctx.body = true;
    } catch (error: any) {
      ctx.body = error;
    }
  }
);

export default router;
