import { useClipboard } from "@vueuse/core";
import { message, Modal } from "ant-design-vue";
import { h } from "vue";

const { copy, copied, isSupported } = useClipboard();

export const toCopy = async (sth: string | number) => {
  try {
    if (!isSupported.value) {
      const input = document.createElement("input");
      input.setAttribute("value", String(sth));
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      return message.success("复制成功");
    } else {
      await copy(String(sth));
      if (copied.value) return message.success("复制成功");
    }
  } catch (err: any) {
    console.error(err);
    Modal.warning({
      title: "您当前的浏览器不支持自动复制",
      content: [h("span", "请手动复制以下内容"), h("br"), h("span", sth)]
    });
  }
};
