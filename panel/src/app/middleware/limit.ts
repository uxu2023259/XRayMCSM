import { Context } from "koa";
import { ROLE } from "../entity/user";
import { singletonMemoryRedis } from "../service/mini_redis";
import { getUserFromCtx, getUserUuid } from "../service/passport_service";
import { execWithMutexId } from "../utils/sync";

const SPEED_LIMIT_KEY = "SpeedLimit";

export function speedLimit(seconds: number, errMsg?: string) {
  return async (ctx: Context, next: Function) => {
    const requestPath = ctx.URL.pathname;
    const requestMethod = ctx.method || "UNKNOWN";
    const user = getUserFromCtx(ctx);

    if (!user) throw new Error("权限不足");

    if (user.permission === ROLE.ADMIN) {
      return await next();
    }

    const speedCheckKey = `${SPEED_LIMIT_KEY}:${user.uuid}:${requestMethod}:${requestPath}`;
    const isExist = singletonMemoryRedis.get<boolean>(speedCheckKey);

    if (isExist) {
      ctx.status = 429;
      ctx.body =
        errMsg ||
        `此操作冷却中，约 ${singletonMemoryRedis.ttl(speedCheckKey)} 秒后可继续操作！`;
      return;
    }

    singletonMemoryRedis.set(speedCheckKey, true, seconds);
    return await next();
  };
}

export function requestConcurrencyLimiter(url: string) {
  return async (ctx: Context, next: Function) => {
    const userId = getUserUuid(ctx) || "_anonymous_";
    const key = `UserConcurrencyLimiter:${userId}:${url}`;
    return await execWithMutexId(key, async () => {
      return await next();
    });
  };
}
