import { v4 } from "uuid";
import { $t as t } from "../i18n";

function getRandomId() {
  return v4();
}

export function getFrontendLayoutConfig(): string {
  // Layouts are fixed by the product. Legacy layout.json files are left intact
  // for recovery, but are no longer read or applied.
  return JSON.stringify(getDefaultFrontendLayoutConfig());
}

export enum LayoutCardHeight {
  MINI = "100px",
  SMALL = "200px",
  MEDIUM = "400px",
  BIG = "600px",
  LARGE = "800px",
  AUTO = "unset"
}

function getDefaultFrontendLayoutConfig(): IPageLayoutConfig[] {
  return [
    {
      page: "__settings__",
      items: [],
      theme: {
        pageTitle: t("TXT_CODE_47ae8ee6"),
        logoImage: "",
        backgroundImage: "",
        sidebarPosition: "right"
      }
    },
    {
      page: "/overview",
      items: [
        {
          id: getRandomId(),
          type: "StatusBlock",
          title: t("TXT_CODE_e627e546"),
          meta: {
            type: "node"
          },
          width: 3,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          type: "StatusBlock",
          title: t("TXT_CODE_88e9361a"),
          meta: {
            type: "instance"
          },
          width: 3,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          type: "StatusBlock",
          title: t("TXT_CODE_db64faf6"),
          meta: {
            type: "users"
          },
          width: 3,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          type: "StatusBlock",
          title: t("TXT_CODE_66056676"),
          meta: {
            type: "system"
          },
          width: 3,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          meta: {},
          type: "DataOverview",
          title: t("TXT_CODE_721157a3"),
          width: 12,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.MEDIUM
        },
        {
          id: getRandomId(),
          meta: {},
          type: "NodeOverview",
          title: t("TXT_CODE_bfb50126"),
          width: 12,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          meta: {},
          type: "RequestChart",
          title: t("TXT_CODE_a4037a98"),
          width: 6,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          meta: {},
          type: "InstanceChart",
          title: t("TXT_CODE_d6d9c42c"),
          width: 6,
          description: t("TXT_CODE_55ade942"),
          height: LayoutCardHeight.SMALL
        }
      ]
    },
    {
      page: "/instances",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "InstanceList",
          title: t("TXT_CODE_e21473bc"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/instances/terminal",
      items: [
        {
          id: getRandomId(),
          meta: {
            viewType: "inner"
          },
          type: "Terminal",
          title: t("TXT_CODE_4ccdd3a0"),
          width: 12,
          height: LayoutCardHeight.BIG,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "InstanceBaseInfo",
          title: t("TXT_CODE_eadb4f60"),
          width: 4,
          height: LayoutCardHeight.SMALL
        },
        {
          id: getRandomId(),
          meta: {},
          type: "InstanceManagerBtns",
          title: t("TXT_CODE_efd37c48"),
          width: 8,
          height: LayoutCardHeight.SMALL,
          disableDelete: true
        }
      ]
    },
    {
      page: "/instances/terminal/files",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "InstanceFileManager",
          title: t("TXT_CODE_ae533703"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/instances/schedule",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "Schedule",
          title: t("TXT_CODE_b7d026f8"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/users",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "UserList",
          title: t("TXT_CODE_97d17cce"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/users/resources",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "UserAccessSettings",
          title: t("TXT_CODE_eb579d63"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/settings",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "Settings",
          title: t("TXT_CODE_3fe97dcc"),
          width: 9,
          height: LayoutCardHeight.LARGE,
          disableDelete: true
        }
      ]
    },
    {
      page: "/audit",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "AuditLog",
          title: t("TXT_CODE_ea1600d2"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/node",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "NodeList",
          title: t("TXT_CODE_20509fa0"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/node/image",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "ImageManager",
          title: t("TXT_CODE_e6c30866"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/node/image/new",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "NewImage",
          title: t("TXT_CODE_3d09f0ac"),
          width: 12,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        },
        {
          id: getRandomId(),
          meta: {},
          type: "EmptyCard",
          title: "",
          width: 12,
          height: LayoutCardHeight.MINI
        }
      ]
    },
    {
      page: "/login",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "LoginCard",
          title: t("TXT_CODE_ccb60658"),
          width: 4,
          height: LayoutCardHeight.AUTO,
          disableDelete: true
        }
      ]
    },
    {
      page: "/404",
      items: [
        {
          id: getRandomId(),
          meta: {},
          type: "Page404",
          title: t("TXT_CODE_6aa286df"),
          width: 6,
          height: LayoutCardHeight.MINI,
          disableDelete: true
        }
      ]
    },
  ];
}

