export { navigation, routerApp } from "./router_app";

// Authentication must be registered first; event order is part of the protocol.
import "../routers/auth_router";
import "../routers/environment_router";
import "../routers/file_router";
import "../routers/info_router";
import "../routers/instance_event_router";
import "../routers/Instance_router";
import "../routers/java_manager_router";
import "../routers/passport_router";
import "../routers/schedule_router";
import "../routers/stream_router";
import "../routers/upgrade_router";

import logger from "./log";

logger.info("所有功能模块与权限防火墙已初始化完毕");
