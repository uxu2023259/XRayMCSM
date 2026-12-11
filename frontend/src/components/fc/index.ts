import { useMountComponent } from "@/hooks/useMountComponent";
import type { UserInstance } from "@/types/user";

import CmdAssistantDialog from "@/components/fc/CmdAssistantDialog/index.vue";
import KvOptionsDialogVue from "@/components/fc/KvOptionsDialog.vue";
import SelectInstances from "@/components/fc/SelectInstances.vue";
import type { AntColumnsType } from "@/types/ant";
import type { DownloadFileConfigItem } from "@/types/fileManager";
import type { AddJavaConfigItem, DownloadJavaConfigItem } from "@/types/javaManager";
import DeleteInstanceDialog from "@/widgets/instance/dialogs/DeleteInstanceDialog.vue";
import ImageViewerDialog from "@/widgets/instance/dialogs/ImageViewer.vue";
import AddJavaDialog from "./AddJavaDialog.vue";
import DockerCapabilityDialogVue from "./DockerCapabilityDialog.vue";
import DockerDeviceDialogVue from "./DockerDeviceDialog.vue";
import DockerPortDialog from "./DockerPortDialog.vue";
import DockerVersionSelectDialog from "./DockerVersionSelectDialog.vue";
import DownloadFileDialogVue from "./DownloadFileDialog.vue";
import DownloadJavaDialog from "./DownloadJavaDialog.vue";
import NodeSelectDialog from "./NodeSelectDialog.vue";
import TagsDialog from "./TagsDialog.vue";
import TaskLoadingDialog from "./TaskLoadingDialog.vue";
import UploadFileDialogVue from "./UploadFileDialog.vue";

interface DockerConfigItem {
  host: string;
  container: string;
}
interface PortConfigItem extends DockerConfigItem {
  protocol: string;
}

interface DockerEnvItem {
  label: string;
  value: string;
}

interface DockerLabelItem {
  label: string;
  value: string;
}

interface DockerCapabilityItem {
  label: string;
  value: string;
}

interface DockerDeviceItem {
  PathOnHost: string;
  PathInContainer: string;
  CgroupPermissions: string;
}

export async function useDownloadFileDialog() {
  return (
    (await useMountComponent().mount<DownloadFileConfigItem>(DownloadFileDialogVue)) || undefined
  );
}

export async function useUploadFileDialog() {
  return (await useMountComponent().mount<string>(UploadFileDialogVue)) || "";
}

export async function useSelectInstances(data: UserInstance[] = []) {
  return await useMountComponent({
    data,
    title: "请选择实例",
    columns: [
      {
        align: "center",
        title: "实例名称",
        dataIndex: "nickname",
        key: "instanceUuid"
      },
      {
        align: "center",
        title: "安全性",
        key: "safe"
      },
      {
        align: "center",
        title: "操作",
        key: "operation"
      }
    ]
  }).mount<UserInstance[]>(SelectInstances);
}

export async function useCmdAssistantDialog() {
  return await useMountComponent().mount<string>(CmdAssistantDialog);
}

export async function usePortEditDialog(data: PortConfigItem[] = []) {
  return (
    (await useMountComponent({
      data,
      textarea: false
    }).mount<PortConfigItem[]>(DockerPortDialog)) || []
  );
}

export async function useVolumeEditDialog(data: DockerConfigItem[] = []) {
  return (
    (await useMountComponent({
      data,
      subTitle: "用于挂载主机上额外的文件夹到容器中，支持 &lbrace;mcsm_workspace&rbrace;（工作目录）和 &lbrace;mcsm_instance_id&rbrace;（实例ID）两个变量字符串。",
      title: "挂载目录到容器",
      columns: [
        {
          align: "center",
          dataIndex: "host",
          title: "主机目录"
        },
        {
          align: "center",
          dataIndex: "container",
          title: "容器目录"
        }
      ] as AntColumnsType[],
      textarea: true
    }).mount<DockerConfigItem[]>(KvOptionsDialogVue)) || []
  );
}

export async function useDockerEnvEditDialog(data: DockerEnvItem[] = []) {
  return (
    (await useMountComponent({
      data,
      title: "容器环境变量",
      columns: [
        {
          align: "center",
          dataIndex: "label",
          title: "变量名"
        },
        {
          align: "center",
          dataIndex: "value",
          title: "变量值"
        }
      ] as AntColumnsType[],
      textarea: true
    }).mount<DockerEnvItem[]>(KvOptionsDialogVue)) || []
  );
}

export async function useDockerLabelEditDialog(data: DockerLabelItem[] = []) {
  return (
    (await useMountComponent({
      data,
      title: "标签",
      subTitle: "传递标签到容器",
      columns: [
        {
          align: "center",
          dataIndex: "label",
          title: "变量名"
        },
        {
          align: "center",
          dataIndex: "value",
          title: "变量值"
        }
      ] as AntColumnsType[],
      textarea: true
    }).mount<DockerLabelItem[]>(KvOptionsDialogVue)) || []
  );
}

export async function useDockerCapabilityEditDialog(data: DockerCapabilityItem[] = []) {
  return (
    (await useMountComponent({
      data,
      title: "能力",
      subTitle: "管理容器能力",
      textarea: false
    }).mount<DockerCapabilityItem[]>(DockerCapabilityDialogVue)) || []
  );
}

export async function useDockerDeviceEditDialog(data: DockerDeviceItem[] = []) {
  return (
    (await useMountComponent({
      data,
      title: "设备",
      subTitle: "允许容器访问特定主机硬件设备",
      textarea: false
    }).mount<DockerDeviceItem[]>(DockerDeviceDialogVue)) || []
  );
}

export async function openLoadingDialog(title: string, text: string, subTitle?: string) {
  const component = useMountComponent({
    title,
    text,
    subTitle
  }).load<InstanceType<typeof TaskLoadingDialog>>(TaskLoadingDialog);
  return component;
}

export async function openInstanceTagsEditor(
  instanceId: string,
  daemonId: string,
  tags: string[],
  tagsTips?: string[]
) {
  return await useMountComponent({
    instanceId,
    daemonId,
    tagsTips,
    tags
  })
    .load<InstanceType<typeof TagsDialog>>(TagsDialog)
    .openDialog();
}

export async function useDeleteInstanceDialog(instanceId: string, daemonId: string) {
  return await useMountComponent({ instanceId, daemonId }).mount<boolean>(DeleteInstanceDialog);
}

export async function useImageViewerDialog(
  instanceId: string,
  daemonId: string,
  fileName: string,
  frontDir: string
) {
  return await useMountComponent({ instanceId, daemonId, fileName, frontDir }).mount(
    ImageViewerDialog
  );
}


export async function openNodeSelectDialog(targetPlatforms?: string[]) {
  const dialog = useMountComponent({ targetPlatforms }).load<InstanceType<typeof NodeSelectDialog>>(
    NodeSelectDialog
  );
  return dialog!.openDialog();
}

export async function openDockerVersionSelectDialog() {
  const dialog =
    useMountComponent().load<InstanceType<typeof DockerVersionSelectDialog>>(
      DockerVersionSelectDialog
    );
  return dialog!.openDialog();
}


export async function useAddJavaDialog() {
  return (await useMountComponent().mount<AddJavaConfigItem>(AddJavaDialog)) || undefined;
}

export async function useDownloadJavaDialog(installedJavaList?: string[]) {
  return (
    (await useMountComponent({ installedJavaList }).mount<DownloadJavaConfigItem>(
      DownloadJavaDialog
    )) || undefined
  );
}
