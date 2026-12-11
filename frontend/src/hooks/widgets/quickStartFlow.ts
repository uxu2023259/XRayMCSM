import { router } from "@/config/router";
import { remoteNodeList } from "@/services/apis";
import { arrayFilter } from "@/tools/array";
import {
  AppstoreAddOutlined,
  AppstoreTwoTone,
  CodeOutlined,
  DatabaseTwoTone,
  FolderOpenOutlined,
  HomeOutlined,
  IdcardTwoTone,
  ShoppingCartOutlined,
  SmileTwoTone,
  TransactionOutlined
} from "@ant-design/icons-vue";
import { computed, reactive, ref, type FunctionalComponent } from "vue";

export enum QUICKSTART_ACTION_TYPE {
  Minecraft = "minecraft",
  Bedrock = "bedrock",
  Hytale = "hytale",
  Terraria = "terraria",
  SteamGameServer = "steam",
  Docker = "docker",
  AnyApp = "universal"
}

export enum QUICKSTART_METHOD {
  FAST = "FAST",
  FILE = "FILE",
  IMPORT = "IMPORT",
  SELECT = "SELECT",
  EXIST = "EXIST",
  DOCKER = "DOCKER"
}

export function useQuickStartFlow() {
  const { state: remoteNodes, execute, isReady, isLoading } = remoteNodeList();

  const currentIcon = ref<FunctionalComponent>(AppstoreTwoTone);

  interface ActionButtons {
    title: string;
    key: string;
    icon: any;
    click?: () => void;
  }

  const step1: ActionButtons[] = [
    {
      title: "Minecraft Java版游戏服务器",
      key: QUICKSTART_ACTION_TYPE.Minecraft,
      icon: AppstoreAddOutlined
    },
    {
      title: "Minecraft 基岩版游戏服务器",
      key: QUICKSTART_ACTION_TYPE.Bedrock,
      icon: AppstoreAddOutlined
    },
    {
      title: "Hytale Server",
      key: QUICKSTART_ACTION_TYPE.Hytale,
      icon: AppstoreAddOutlined
    },
    {
      title: "泰拉瑞亚游戏服务器",
      key: QUICKSTART_ACTION_TYPE.Terraria,
      icon: AppstoreAddOutlined
    },

    {
      title: "Steam 游戏服务器",
      key: QUICKSTART_ACTION_TYPE.SteamGameServer,
      icon: ShoppingCartOutlined
    },
    {
      title: "部署任何控制台可执行程序",
      key: QUICKSTART_ACTION_TYPE.AnyApp,
      icon: TransactionOutlined
    }
  ];

  const formData = reactive<{
    title: string;
    step: number;
    actions?: ActionButtons[];
    appType?: QUICKSTART_ACTION_TYPE;
    createMethod?: QUICKSTART_METHOD;
    daemonId?: string;
    emptyActionsText?: string;
    emptyActionsLink?: string;
  }>({
    title: "您想部署一个什么应用实例？",
    step: 1,
    actions: step1
  });

  const toStep2 = async (appType: QUICKSTART_ACTION_TYPE) => {
    formData.appType = appType;
    formData.step = 2;
    formData.emptyActionsText = "看起来此处没有任何远程节点，也许在安装流程出现了问题，重启你的面板和守护进程即可解决！";
    currentIcon.value = DatabaseTwoTone;
    await execute();
    const firstAvailableNode = remoteNodes.value?.find((v) => v.available);
    if (firstAvailableNode) {
      formData.daemonId = firstAvailableNode.uuid;
      return toStep4(QUICKSTART_METHOD.SELECT);
    }

    formData.actions = [];
    formData.title = "新的程序部署在哪台机器？";
  };

  const toStep3 = (daemonId: string) => {
    formData.daemonId = daemonId;
    toStep4(QUICKSTART_METHOD.SELECT);
  };

  const toStep4 = (key: QUICKSTART_METHOD) => {
    formData.step = 4;
    formData.title = "新建应用";
    formData.createMethod = key;
    currentIcon.value = IdcardTwoTone;
  };

  const toStep5 = (instanceId?: string) => {
    formData.step = 5;
    formData.title = "恭喜，实例创建成功";
    currentIcon.value = SmileTwoTone;

    formData.actions = arrayFilter<ActionButtons>([
      {
        title: "前往实例控制台",
        key: "console",
        icon: CodeOutlined,
        click: () => {
          const daemonId = formData.daemonId;
          router.push({
            path: "/instances/terminal",
            query: {
              daemonId,
              instanceId
            }
          });
        }
      },
      {
        title: "前往实例文件管理",
        key: "files",
        icon: FolderOpenOutlined,
        click: () => {
          const daemonId = formData.daemonId;
          router.push({
            path: "/instances/terminal/files",
            query: {
              daemonId,
              instanceId
            }
          });
        }
      },
      {
        title: "返回面板首页",
        key: "main",
        icon: HomeOutlined,
        click: () => {
          router.push({
            path: "/"
          });
        }
      }
    ]);
  };

  const isFormStep = computed(() => {
    return formData.step === 4;
  });

  const isNormalStep = computed(() => {
    return formData.step !== 4;
  });

  return {
    formData,
    toStep2,
    toStep3,
    toStep4,
    toStep5,
    isReady,
    isLoading,
    isFormStep,
    isNormalStep,
    currentIcon
  };
}
