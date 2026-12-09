import EmptyCard from "@/widgets/EmptyCard.vue";
import ImageManager from "@/widgets/imageManager/index.vue";
import NewImage from "@/widgets/imageManager/NewImage.vue";
import InstanceBaseInfo from "@/widgets/instance/BaseInfo.vue";
import InstanceFileManager from "@/widgets/instance/FileManager.vue";
import InstanceManagerBtns from "@/widgets/instance/ManagerBtns.vue";
import Schedule from "@/widgets/instance/Schedule.vue";
import InstanceShortcut from "@/widgets/instance/Shortcut.vue";
import Terminal from "@/widgets/instance/Terminal.vue";
import InstanceChart from "@/widgets/InstanceChart.vue";
import InstanceList from "@/widgets/InstanceList.vue";
import LoginCard from "@/widgets/LoginCard.vue";
import NodeItem from "@/widgets/node/NodeItem.vue";
import NodeList from "@/widgets/NodeList.vue";
import NodeOverview from "@/widgets/NodeOverview.vue";
import OperationLogCard from "@/widgets/OperationLogCard.vue";
import Carousel from "@/widgets/others/Carousel.vue";
import ClockCard from "@/widgets/others/ClockCard.vue";
import IframeCard from "@/widgets/others/IframeCard.vue";
import ImageBox from "@/widgets/others/ImageBox.vue";
import LinkCard from "@/widgets/others/LinkCard.vue";
import PluginCard from "@/widgets/others/PluginCard.vue";
import TextCard from "@/widgets/others/TextCard.vue";
import Page404 from "@/widgets/Page404.vue";
import DataOverview from "@/widgets/PanelOverview.vue";
import RequestChart from "@/widgets/RequestChart.vue";
import Settings from "@/widgets/Settings.vue";
import StatusBlock from "@/widgets/StatusBlock.vue";
import TitleCard from "@/widgets/TitleCard.vue";
import UserAccessSettings from "@/widgets/user/AccessSettings.vue";
import UserInstanceList from "@/widgets/UserInstanceList.vue";
import UserList from "@/widgets/UserList.vue";
import UserStatusBlock from "@/widgets/UserStatusBlock.vue";
import AuditLog from "@/widgets/AuditLog.vue";

// Card types used by the server-provided fixed pages.
export const LAYOUT_CARD_TYPES: { [key: string]: any } = {
  LoginCard,
  Page404,
  TitleCard,
  EmptyCard,
  DataOverview,
  StatusBlock,
  NodeOverview,
  OperationLogCard,
  RequestChart,
  InstanceChart,
  InstanceList,
  NodeList,
  NodeItem,
  Settings,
  UserList,
  Terminal,
  InstanceManagerBtns,
  InstanceBaseInfo,
  InstanceFileManager,
  UserAccessSettings,
  ImageBox,
  IframeCard,
  TextCard,
  LinkCard,
  ClockCard,
  UserStatusBlock,
  UserInstanceList,
  AuditLog,
  ImageManager,
  NewImage,
  Schedule,
  InstanceShortcut,
  Carousel,
  PluginCard
};
