import { GLOBAL_INSTANCE_NAME } from "@/config/const";
import { getConfigFile, getInstanceInfo, updateConfigFile } from "@/services/apis/instance";
import type { InstanceDetail, MapData } from "@/types";
import { INSTANCE_STATUS, INSTANCE_STATUS_CODE } from "@/types/const";
import { message, Modal } from "ant-design-vue";
import { computed, h, onMounted, onUnmounted, ref, type Ref } from "vue";

export const TYPE_UNIVERSAL = "universal";
export const TYPE_WEB_SHELL = "universal/web_shell";
export const TYPE_MINECRAFT_MCDR = "universal/mcdr";
export const TYPE_MINECRAFT_JAVA = "minecraft/java";
export const TYPE_MINECRAFT_BUKKIT = "minecraft/java/bukkit";
export const TYPE_MINECRAFT_SPIGOT = "minecraft/java/spigot";
export const TYPE_MINECRAFT_PAPER = "minecraft/java/paper";
export const TYPE_MINECRAFT_FOLIA = "minecraft/java/folia";
export const TYPE_MINECRAFT_LEAVES = "minecraft/java/leaves";
export const TYPE_MINECRAFT_PUFFERFISH = "minecraft/java/pufferfish";
export const TYPE_MINECRAFT_FORGE = "minecraft/java/forge";
export const TYPE_MINECRAFT_NEOFORGE = "minecraft/java/neoforge";
export const TYPE_MINECRAFT_FABRIC = "minecraft/java/fabric";
export const TYPE_MINECRAFT_BUNGEECORD = "minecraft/java/bungeecord";
export const TYPE_MINECRAFT_VELOCITY = "minecraft/java/velocity";
export const TYPE_MINECRAFT_GEYSER = "minecraft/java/geyser";
export const TYPE_MINECRAFT_SPONGE = "minecraft/java/sponge";
export const TYPE_MINECRAFT_MOHIST = "minecraft/java/mohist";
export const TYPE_MINECRAFT_PURPUR = "minecraft/java/purpur";
export const TYPE_MINECRAFT_BEDROCK = "minecraft/bedrock";
export const TYPE_MINECRAFT_BDS = "minecraft/bedrock/bds";
export const TYPE_MINECRAFT_NUKKIT = "minecraft/bedrock/nukkit";
export const TYPE_HYTALE = "hytale";
export const TYPE_STEAM_SERVER_UNIVERSAL = "steam/universal";
export const TYPE_TERRARIA = "steam/terraria";

export const INSTANCE_TYPE_TRANSLATION: MapData<string> = {
  [TYPE_UNIVERSAL]: "通用控制台程序",
  [TYPE_STEAM_SERVER_UNIVERSAL]: "Steam 游戏服务器",
  [TYPE_MINECRAFT_JAVA]: "MC Java 版服务端",
  [TYPE_MINECRAFT_BEDROCK]: "MC Bedrock 版服务端",
  [TYPE_MINECRAFT_NUKKIT]: "Nukkit Server",
  [TYPE_MINECRAFT_SPIGOT]: "SpigotMC Server",
  [TYPE_MINECRAFT_PAPER]: "PaperMC Server",
  [TYPE_MINECRAFT_FOLIA]: "Folia Server",
  [TYPE_MINECRAFT_LEAVES]: "LeavesMC Server",
  [TYPE_MINECRAFT_PUFFERFISH]: "Pufferfish Server",
  [TYPE_MINECRAFT_BUNGEECORD]: "BungeeCord Proxy",
  [TYPE_MINECRAFT_VELOCITY]: "Velocity Proxy",
  [TYPE_MINECRAFT_PURPUR]: "PurpurMC Server",
  [TYPE_MINECRAFT_BDS]: "Bedrock Edition Server",
  [TYPE_MINECRAFT_SPONGE]: "Sponge Server",
  [TYPE_MINECRAFT_FORGE]: "Forge Server",
  [TYPE_MINECRAFT_NEOFORGE]: "NeoForge Server",
  [TYPE_MINECRAFT_MOHIST]: "MohistMC Server",
  [TYPE_MINECRAFT_FABRIC]: "FabricMC Server",
  [TYPE_MINECRAFT_BUKKIT]: "Bukkit Server",
  [TYPE_MINECRAFT_GEYSER]: "GeyserMC Server",
  [TYPE_MINECRAFT_MCDR]: "MCDReforged Server",
  [TYPE_HYTALE]: "Hytale Server",
  [TYPE_WEB_SHELL]: "Web Shell",
  [TYPE_TERRARIA]: "泰拉瑞亚"
};

interface Params {
  instanceId?: string;
  daemonId?: string;
  autoRefresh?: boolean;
  instanceInfo?: Ref<InstanceDetail | undefined>;
}

export interface InstanceMoreDetail extends InstanceDetail {
  moreInfo?: {
    isRunning: boolean;
    isStopped: boolean;
    instanceTypeText: string;
    statusText: string;
  };
}

export function useInstanceMoreDetail(info: InstanceMoreDetail): InstanceMoreDetail {
  const { statusText, isRunning, isStopped, instanceTypeText } = useInstanceInfo({
    instanceInfo: ref(info)
  });

  info.moreInfo = {
    statusText: statusText.value,
    isRunning: isRunning.value,
    isStopped: isStopped.value,
    instanceTypeText: instanceTypeText.value
  };

  return info;
}

export function useInstanceInfo(params: Params) {
  let task: ReturnType<typeof setTimeout> | undefined;
  let mounted = false;
  const { daemonId, instanceId, instanceInfo, autoRefresh } = params;

  const { execute, state, isLoading, isReady } = getInstanceInfo();

  let finalState = state;
  if (instanceInfo) finalState = instanceInfo;

  const isUnknown = computed(() => finalState?.value?.status === INSTANCE_STATUS_CODE.BUSY);
  const isStopped = computed(() => finalState?.value?.status === INSTANCE_STATUS_CODE.STOPPED);
  const isStopping = computed(() => finalState?.value?.status === INSTANCE_STATUS_CODE.STOPPING);
  const isStarting = computed(() => finalState?.value?.status === INSTANCE_STATUS_CODE.STARTING);
  const isRunning = computed(() => finalState?.value?.status === INSTANCE_STATUS_CODE.RUNNING);
  const isGlobalTerminal = computed(() => {
    return state.value?.config.nickname === GLOBAL_INSTANCE_NAME;
  });

  const instanceTypeText = computed(() => {
    return (
      INSTANCE_TYPE_TRANSLATION[String(finalState?.value?.config.type)] || "未知类型"
    );
  });
  const statusText = computed(
    () => String(INSTANCE_STATUS[finalState.value?.status ?? -1]) || "未知状态"
  );

  const refreshInstanceInfo = async () => {
    if (!instanceId || !daemonId) return;

    try {
      await execute({
        params: {
          uuid: instanceId,
          daemonId: daemonId
        }
      });
    } catch {
      // Preserve the last successful state; the next poll can recover.
    } finally {
      if (autoRefresh && mounted) {
        task = setTimeout(() => void refreshInstanceInfo(), 3000);
      }
    }
  };

  onMounted(() => {
    mounted = true;
    void refreshInstanceInfo();
  });

  onUnmounted(() => {
    mounted = false;
    if (task) clearTimeout(task);
    task = undefined;
  });

  return {
    isLoading,
    isReady,
    instanceInfo: finalState,
    execute,
    statusText,
    isUnknown,
    isStopped,
    isStopping,
    isStarting,
    isRunning,
    instanceTypeText,
    isGlobalTerminal
  };
}

export interface InstanceConfigs {
  fileName: string;
  path: string;
  redirect: string;
  type: string;
  info: string;
  category: string[];
  conflict?: boolean;
  check?: boolean;
}

export function getInstanceConfigByType(type: string) {
  let result: InstanceConfigs[] = [];
  INSTANCE_CONFIGS.forEach((v) => {
    if (v.category.includes(type)) result.push(v);
  });
  // Return a copy to avoid interfering with the original data
  return JSON.parse(JSON.stringify(result));
}

export const INSTANCE_CONFIGS: InstanceConfigs[] = [
  {
    fileName: "[通用] server.properties",
    path: "server.properties",
    redirect: "common/server.properties",
    type: "properties",
    info: "Minecraft 服务端极其重要的配置文件，几乎绝大部分常用配置（端口，人数，视距等）均在此文件中进行编辑",
    category: [
      TYPE_MINECRAFT_SPIGOT,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_BUKKIT,
      TYPE_MINECRAFT_FORGE,
      TYPE_MINECRAFT_NEOFORGE,
      TYPE_MINECRAFT_FABRIC,
      TYPE_MINECRAFT_SPONGE,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[通用] eula.txt",
    type: "properties",
    info: "软件最终用户协议，此协议必须设置同意，否则无法启用服务端软件",
    path: "eula.txt",
    redirect: "common/eula.txt",
    category: [
      TYPE_MINECRAFT_SPIGOT,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_BUKKIT,
      TYPE_MINECRAFT_FABRIC,
      TYPE_MINECRAFT_FORGE,
      TYPE_MINECRAFT_NEOFORGE,
      TYPE_MINECRAFT_SPONGE,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Spigot] spigot.yml",
    path: "spigot.yml",
    redirect: "bukkit/spigot.yml",
    type: "yml",
    info: "Spigot 配置文件，能够进一步的控制服务器的行为和具体参数，一些更为高级的限制都在此配置文件中",
    category: [
      TYPE_MINECRAFT_SPIGOT,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_BUKKIT,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Bukkit] bukkit.yml",
    path: "bukkit.yml",
    redirect: "bukkit/bukkit.yml",
    type: "yml",
    info: "Bukkit 原始配置文件",
    category: [
      TYPE_MINECRAFT_SPIGOT,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_BUKKIT,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Bungeecord] config.yml",
    type: "yml",
    info: "Bungeecord 群组服务端的重要配置文件，可以进行分布式管理，节点控制等，但此配置文件较为复杂，此处仅供简单的配置和操作",
    path: "config.yml",
    redirect: "bungeecord/config.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_BUNGEECORD]
  },
  {
    fileName: "[Velocity] velocity.toml",
    type: "toml",
    info: "Velocity 群组服务端的重要配置文件，可以进行分布式管理，节点控制等，但此配置文件较为复杂，此处仅供简单的配置和操作",
    path: "velocity.toml",
    redirect: "velocity/velocity.toml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_VELOCITY]
  },
  {
    fileName: "[Bedrock] server.properties",
    path: "server.properties",
    redirect: "bds/server.properties",
    type: "properties",
    info: "Minecraft Bedrock 服务端极其重要的配置文件，几乎绝大部分常用配置（端口，人数，视距等）均在此文件中进行编辑",
    category: [TYPE_MINECRAFT_BDS, TYPE_MINECRAFT_BEDROCK]
  },
  {
    fileName: "[Mohist] mohist.yml",
    path: "mohist.yml",
    redirect: "mohist-config/mohist.yml",
    type: "yml",
    info: "mohist.yml 服务端配置文件",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_MOHIST]
  },
  {
    fileName: "[Paper] paper.yml",
    type: "yml",
    info: "PaperSpigot 服务端软件配置文件，能够进一步的配置高级参数以及更具体化的游戏设置，对整体性能有极大的决定效果，他拓展了 Spigot 配置文件上的不足之处。",
    path: "paper.yml",
    redirect: "paper/paper.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_PAPER]
  },
  {
    fileName: "[Paper] paper-global.yml",
    type: "yml",
    info: "PaperSpigot 服务端软件全局配置文件，能够进一步的配置高级参数以及更具体化的游戏设置，对整体性能有极大的决定效果",
    path: "config/paper-global.yml",
    redirect: "paper/paper-global.yml",
    category: [
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Paper] paper-world-defaults.yml",
    type: "yml",
    info: "PaperSpigot 服务端软件世界配置文件，能够进一步在每个世界的基础上进行配置",
    path: "config/paper-world-defaults.yml",
    redirect: "paper/paper-world-defaults.yml",
    category: [
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_PAPER,
      TYPE_MINECRAFT_FOLIA,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Purpur] pupur.yml",
    type: "yml",
    info: "Purpur配置文件，允许对高级参数及更具体的游戏设置进行进一步调整，极大地影响整体性能，并在Paper配置文件的功能基础上进行扩展。",
    path: "purpur.yml",
    redirect: "purpur/purpur.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_PAPER, TYPE_MINECRAFT_PURPUR]
  },
  {
    fileName: "[Pufferfish] pufferfish.yml",
    type: "yml",
    info: "Pufferfish 配置文件，允许对Paper服务器进行细化配置。",
    path: "pufferfish.yml",
    redirect: "pufferfish/pufferfish.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_PUFFERFISH]
  },
  {
    fileName: "[Geyser] config.yml",
    type: "yml",
    info: "Geyser 独立版服务端软件配置文件，拥有基本的服务器参数设定（如端口，最大玩家数等）并且也可以设定服务端细节参数（区块缓存，线程数等）",
    path: "config.yml",
    redirect: "geyser/config.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_GEYSER]
  },
  {
    fileName: "[MCDR] config.yml",
    type: "yml",
    info: "MCDReforged 服务端控制工具配置文件",
    path: "config.yml",
    redirect: "mcdr/config.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_MCDR]
  },
  {
    fileName: "[MCDR] permission.yml",
    type: "yml",
    info: "MCDReforged 服务端控制工具权限配置文件",
    path: "permission.yml",
    redirect: "mcdr/permission.yml",
    category: [TYPE_MINECRAFT_JAVA, TYPE_MINECRAFT_MCDR]
  },
  {
    fileName: "[Tshock] config.json",
    type: "json",
    info: "Tshock 服务端配置文件",
    path: "tshock/config.json",
    redirect: "tshock/config.json",
    category: [TYPE_TERRARIA]
  },
  {
    fileName: "[Forge] fml.toml",
    type: "toml",
    info: "Forge 服务端的配置文件",
    path: "config/fml.toml",
    redirect: "forge/fml.toml",
    category: [TYPE_MINECRAFT_FORGE]
  },
  {
    fileName: "[NeoForge] neoforge-server.toml",
    type: "toml",
    info: "NeoForge 服务端的服务器配置文件",
    path: "config/neoforge-server.toml",
    redirect: "neoforge/neoforge-server.toml",
    category: [TYPE_MINECRAFT_NEOFORGE]
  },
  {
    fileName: "[NeoForge] neoforge-common.toml",
    type: "toml",
    info: "NeoForge 服务端的通用配置文件",
    path: "config/neoforge-common.toml",
    redirect: "neoforge/neoforge-common.toml",
    category: [TYPE_MINECRAFT_NEOFORGE]
  },
  {
    fileName: "[Leaves] leaves.yml",
    type: "yml",
    info: "Leaves 服务端核心配置文件，旨在恢复被 Paper 移除的技术性 Minecraft 特性，同时保持与 Paper/Spigot 生态系统设置的完全兼容。",
    path: "leaves.yml",
    redirect: "leaves/leaves.yml",
    category: [
      TYPE_MINECRAFT_JAVA,
      TYPE_MINECRAFT_PUFFERFISH,
      TYPE_MINECRAFT_PURPUR,
      TYPE_MINECRAFT_LEAVES
    ]
  },
  {
    fileName: "[Terraria] serverconfig.txt",
    path: "serverconfig.txt",
    redirect: "terraria/serverconfig.txt",
    type: "properties_not_unicode",
    info: "Terraria 配置文件，仅在使用 -config serverconfig.txt 参数时生效",
    category: [TYPE_TERRARIA]
  },
  {
    fileName: "[Hytale] config.json",
    path: "config.json",
    redirect: "hytale/config.json",
    type: "json",
    info: "Hytale 服务器配置",
    category: [TYPE_HYTALE]
  }
];

export async function verifyEULA(instanceId: string, daemonId: string) {
  const data: any = await getConfigFile()
    .execute({
      params: {
        uuid: instanceId,
        daemonId: daemonId,
        fileName: "eula.txt",
        type: "properties"
      }
    })
    .catch(() => {
      return null;
    });
  if (data?.value?.eula === false) {
    return new Promise((resolve) =>
      Modal.confirm({
        title: "警告",
        content: h("div", {
          innerHTML: `检测到您未同意 ${'<a href="https://www.minecraft.net/eula" target="_blank">Minecraft EULA</a>'} 协议，需要同意此协议才能启动该实例。是否同意？`
        }),
        onOk: async () => {
          await updateConfigFile().execute({
            params: {
              uuid: instanceId,
              daemonId: daemonId,
              fileName: "eula.txt",
              type: "properties"
            },
            data: { eula: true }
          });
          message.success("EULA 协议已成功接受。正在启动实例...");
          resolve(true);
        },
        onCancel: () => resolve(false),
        okText: "同意",
        maskClosable: false
      })
    );
  }
  return true;
}
