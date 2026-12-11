import { getOperationLog } from "@/services/apis/operationLog";
import type { OperationLoggerItem, OperationLoggerType } from "@/types/operationLog";
import { computed, ref } from "vue";

type TextRenderResult = {
  text: string;
  managementText?: string;
  // Placeholders are matched by name, so "text" and "managementText"
  // can use any subset of them in any order.
  data: Record<string, string>;
};

type TextRenderType = "text" | "managementText";

type OperationRenderer = Partial<{
  [K in OperationLoggerType]: {
    title: string;
    render: (
      // This variable is actually used internally. Fix the plugin's false positive error.
      // eslint-disable-next-line no-unused-vars
      item: Extract<OperationLoggerItem, { type: K }>
    ) => TextRenderResult;
  };
}>;

const getOperatorLabel = (item: OperationLoggerItem) => {
  const operatorName = item.operator_name || item.operation_id;
  return item.operator_source ? `${operatorName} (${item.operator_source})` : operatorName;
};

const getChangedKeys = (item: { config_after?: Record<string, any> }) => {
  const keys = Object.keys(item.config_after ?? {});
  if (keys.length === 0) return "";
  return `${"修改项目"}: ${keys.join(", ")}`;
};

export const useOperationLog = () => {
  const logs = ref<OperationLoggerItem[]>([]);

  const renderMap: OperationRenderer = {
    instance_start: {
      title: "启动实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 启动了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_stop: {
      title: "关闭实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 关闭了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_restart: {
      title: "重启实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 重启了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_update: {
      title: "更新实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 更新了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_kill: {
      title: "强制终止实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 强制终止了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_config_change: {
      title: "修改实例配置",
      render: (item) => ({
        text: "用户 <<operator_name>> 修改了 <<instance_name>> 实例配置",
        managementText: getChangedKeys(item),
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_create: {
      title: "创建实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 创建了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_delete: {
      title: "删除实例",
      render: (item) => ({
        text: "用户 <<operator_name>> 删除了 <<instance_name>> 实例",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_file_download_from_url: {
      title: "链接下载文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 向 <<instance_name>> 实例通过链接下载文件 <<file_name>>",
        managementText: "<<file_name>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file_name: item.file || item.url || ""
        }
      })
    },
    instance_file_download_from_url_stop: {
      title: "停止下载",
      render: (item) => ({
        text: "停止下载",
        managementText: item.file || item.taskId || "",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id
        }
      })
    },
    instance_file_touch: {
      title: "新建文件",
      render: (item) => ({
        text: "新建文件",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_mkdir: {
      title: "新建文件夹",
      render: (item) => ({
        text: "新建文件夹",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_chmod: {
      title: "修改文件权限",
      render: (item) => ({
        text: "修改文件权限",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_chmod_batch: {
      title: "批量修改文件权限",
      render: (item) => ({
        text: "批量修改文件权限",
        managementText: "<<files>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          files: item.files.join(", ")
        }
      })
    },
    instance_file_copy: {
      title: "复制文件",
      render: (item) => ({
        text: "复制文件",
        managementText: "<<file_before>> → <<file_after>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file_before: item.file_before,
          file_after: item.file_after
        }
      })
    },
    instance_file_unzip: {
      title: "解压文件",
      render: (item) => ({
        text: "解压文件",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_upload: {
      title: "上传文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 向 <<instance_name>> 实例上传了文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file || ""
        }
      })
    },
    instance_file_update: {
      title: "编辑文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 更新了 <<instance_name>> 实例的文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file || ""
        }
      })
    },
    instance_file_download: {
      title: "下载文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 下载了 <<instance_name>> 实例的文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_delete: {
      title: "删除文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 删除了 <<instance_name>> 实例的文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: Array.isArray(item.file) ? item.file.join(", ") : String(item.file ?? "")
        }
      })
    },
    instance_file_rename: {
      title: "重命名文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 将 <<instance_name>> 实例的文件 <<file_before>> 重命名为 <<file_after>>",
        managementText: "<<file_before>> → <<file_after>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file_before: item.file_before,
          file_after: item.file_after
        }
      })
    },
    instance_file_move: {
      title: "移动文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 将 <<instance_name>> 实例的文件 <<file_before>> 移动至 <<file_after>>",
        managementText: "<<file_before>> → <<file_after>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file_before: item.file_before,
          file_after: item.file_after
        }
      })
    },
    instance_file_compress: {
      title: "压缩文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 在 <<instance_name>> 实例中压缩生成文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_file_decompress: {
      title: "解压文件",
      render: (item) => ({
        text: "用户 <<operator_name>> 在 <<instance_name>> 实例中解压了文件 <<file>>",
        managementText: "<<file>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          file: item.file
        }
      })
    },
    instance_task_create: {
      title: "创建计划任务",
      render: (item) => ({
        text: "用户 <<operator_name>> 为 <<instance_name>> 实例创建了任务 <<task_name>>",
        managementText: "<<task_name>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          task_name: item.task_name
        }
      })
    },
    instance_task_delete: {
      title: "删除计划任务",
      render: (item) => ({
        text: "用户 <<operator_name>> 删除了 <<instance_name>> 实例的任务 <<task_name>>",
        managementText: "<<task_name>>",
        data: {
          operator_name: getOperatorLabel(item),
          instance_name: item.instance_name || item.instance_id,
          task_name: item.task_name
        }
      })
    },
    daemon_create: {
      title: "新增节点",
      render: (item) => ({
        text: "用户 <<operator_name>> 创建了守护进程 <<daemon_id>>",
        data: {
          operator_name: getOperatorLabel(item),
          daemon_id: item.daemon_name || item.daemon_id
        }
      })
    },
    daemon_remove: {
      title: "删除节点",
      render: (item) => ({
        text: "用户 <<operator_name>> 删除了守护进程 <<daemon_id>>",
        data: {
          operator_name: getOperatorLabel(item),
          daemon_id: item.daemon_name || item.daemon_id
        }
      })
    },
    daemon_config_change: {
      title: "修改节点配置",
      render: (item) => ({
        text: "用户 <<operator_name>> 修改了守护进程 <<daemon_id>> 配置",
        managementText: getChangedKeys(item),
        data: {
          operator_name: getOperatorLabel(item),
          daemon_id: item.daemon_name || item.daemon_id
        }
      })
    },
    user_create: {
      title: "新增用户",
      render: (item) => ({
        text: "用户 <<operator_name>> 创建了用户 <<target_user_name>>",
        managementText: `${"目标用户"}: <<target_user_name>>`,
        data: {
          operator_name: getOperatorLabel(item),
          target_user_name: item.target_user_name
        }
      })
    },
    user_delete: {
      title: "删除用户",
      render: (item) => ({
        text: "用户 <<operator_name>> 删除了用户 <<target_user_name>>",
        managementText: `${"目标用户"}: <<target_user_name>>`,
        data: {
          operator_name: getOperatorLabel(item),
          target_user_name: item.target_user_name
        }
      })
    },
    user_config_change: {
      title: "修改用户配置",
      render: (item) => {
        const managementText: string[] = [];
        if (item.target_user_name) {
          managementText.push(`${"目标用户"}: <<target_user_name>>`);
        }
        if (item.password_reset) managementText.push("重置了密码");
        const changed = getChangedKeys(item);
        if (changed) managementText.push(changed);
        return {
          text: item.target_user_name
            ? "用户 <<operator_name>> 修改了用户 <<target_user_name>> 的配置"
            : "用户 <<operator_name>> 修改了用户配置",
          managementText: managementText.join("  "),
          data: {
            operator_name: getOperatorLabel(item),
            target_user_name: item.target_user_name || ""
          }
        };
      }
    },
    user_apikey_change: {
      title: "开关 API 密钥",
      render: (item) => ({
        text: item.enabled
          ? "用户 <<operator_name>> 开启了用户 <<target_user_name>> 的 API 密钥"
          : "用户 <<operator_name>> 关闭了用户 <<target_user_name>> 的 API 密钥",
        managementText: item.enabled ? "将 API 设置为启用" : "将 API 设置为禁用",
        data: {
          operator_name: getOperatorLabel(item),
          target_user_name: item.target_user_name
        }
      })
    },
    user_login: {
      title: "用户登录",
      render: (item) => ({
        text: "用户 <<operator_name>> 尝试登录，结果：<<login_result>>" + ` (${item.operator_ip})`,
        managementText: "<<login_result>>",
        data: {
          operator_name: getOperatorLabel(item),
          login_result: item.login_result ? "成功" : "失败"
        }
      })
    },
    system_config_change: {
      title: "修改系统设置",
      render: (item) => ({
        text: "用户 <<operator_name>> 修改了系统配置",
        managementText: getChangedKeys(item),
        data: { operator_name: getOperatorLabel(item) }
      })
    }
  };

  const operationTypeNameMap = Object.fromEntries(
    Object.entries(renderMap).map(([type, { title }]) => [type, title])
  ) as Record<OperationLoggerType, string>;

  const levelColors = {
    info: "blue",
    warning: "orange",
    error: "red",
    unknown: "gray"
  };

  const fetchData = async (limit?: number) => {
    const { execute } = getOperationLog();
    const data = await execute({ params: limit ? { limit } : undefined, forceRequest: true });
    logs.value = [...(data.value || [])].reverse();
    for (const item of logs.value) {
      operationTypeNameMap[item.type] ??= "未知操作";
    }
  };

  const generateTextByItem = (item: OperationLoggerItem, textType: TextRenderType = "text") => {
    if (item.operation_detail) return item.operation_detail;
    const handler = renderMap[item.type];
    if (!handler) return "未知操作";

    const renderer = handler.render(item as any);
    const data = renderer.data;
    const text = renderer[textType] || "--";

    return text.replace(/\<\<\s*([\w_]+)\s*\>\>/g, (_, key: string) => data[key] ?? "--");
  };

  const getColorByLevel = (level: OperationLoggerItem["operation_level"]) => {
    return levelColors[level] ?? levelColors.unknown;
  };

  const formattedLogs = computed(() => {
    return logs.value.map((item) => {
      return {
        ...item,
        color: getColorByLevel(item.operation_level),
        text: generateTextByItem(item)
      };
    });
  });

  return {
    fetchData,
    logs,
    getColorByLevel,
    generateTextByItem,
    operationTypeNameMap,
    formattedLogs
  };
};
