
export const configData: {
  [key: string]: {
    desc: string;
    config: Record<string, any>;
  };
} = {
  "common/server.properties": {
    desc: "此配置文件为 Bukkit 类或其他衍生类服务端常见的配置文件，包含了绝大部分的服务端设置，例如服务器端口，最大人数，玩家视距和正版验证等。",
    config: {
      "require-resource-pack": "是否需要资源包",
      "enable-jmx-monitoring": "是否启用 JMX 监视",
      "sync-chunk-writes": "是否启用同步区块写入",
      "generator-settings": "用于自定义超平坦世界的生成，不生成超平坦世界请留空",
      "allow-nether": "是否允许下界（包括地狱）",
      "level-name": "世界（地图）名称",
      "enable-query": "是否允许使用 GameSpy4 协议的服务器监听器",
      "allow-flight": "是否允许玩家飞行（在任何游戏模式下）",
      "server-port": "服务器端口（若服务器有更高级的设置，此选项可能会失效）",
      "level-type": "地图的生成类型（默认：default，超平坦：flat，放大的世界：amplified，巨型生物群系：largeBiomes）",
      "enable-rcon": "是否允许远程访问服务器控制台（RCON）",
      "force-gamemode": "强制玩家加入时为默认游戏模式",
      "level-seed": "地图种子 默认留空",
      "server-ip": "服务器ip，若不绑定请留空",
      "max-build-height": "玩家在服务器放置方块的最高高度",
      "spawn-npcs": "是否生成村民",
      "white-list": "是否开启白名单",
      "spawn-animals": "是否生成动物",
      "snooper-enabled": "启用数据采集",
      hardcore: "极限模式（死后自动封禁）",
      "texture-pack": "材质包",
      "online-mode": "在线（正版）验证",
      pvp: "是否允许玩家互相攻击",
      "enforce-secure-profile": "如果开启，则没有 Mojang 签名公钥的玩家将无法连接到服务器。",
      difficulty: "游戏难度（peaceful, easy, normal, hard）",
      "player-idle-timeout": "允许的挂机时间，单位为分钟 超过限制后自动踢出服务器",
      gamemode: "游戏模式（survival, creative, adventure, spectator）",
      "max-players": "服务器最大玩家数限制",
      "spawn-monsters": "生成攻击型生物（怪物）",
      "view-distance": "服务器发送给客户端的数据量，决定玩家能设置的视野",
      "generate-structures": "生成世界时生成结构（如村庄）禁止后地牢和地下要塞仍然生成",
      motd: "服务器信息展示 若使用 ColorMotd 等插件可留空该选项",
      "op-permission-level": "OP 权限等级 (1-4)",
      "announce-player-achievements": "玩家获得成就时，是否在服务器聊天栏显示（是否允许其装X）",
      "network-compression-threshold": "网络压缩阈值",
      "resource-pack-sha1": "资源包的 SHA-1 值，必须为小写十六进制，不是必填选项",
      "enable-command-block": "启用命令方块",
      "resource-pack": "统一资源标识符 (URI) 指向一个资源包。玩家可选择是否使用",
      "max-world-size": "最大世界大小",
      "function-permission-level": "设定函数的默认权限等级",
      "max-tick-time": "设置每个 Tick 花费的最大毫秒数",
      "prevent-proxy-connections": "是否阻止玩家使用网络代理进入服务器",
      "rcon.port": "设置 RCON 远程访问的端口号",
      "rcon.password": "设置 RCON 远程访问的密码（参见 enable-rcon）",
      "query.port": "设置监听服务器的端口号（参见 enable-rcon）",
      "use-native-transport": "是否使用针对 Linux 平台的数据包收发优化 [ 仅 Linux ]",
      debug: "调试模式",
      "broadcast-rcon-to-ops": "向 OP 广播 RCON 信息",
      "broadcast-console-to-ops": "向 OP 广播服务器控制台信息",
      "enforce-whitelist": "在服务器上强制使用白名单",
      "spawn-protection": "通过将该值进行 2x+1 的运算来决定出生点的保护半径，设置为0将只保护出生点下方那一个方块。在版本 1.5 后，设置为 0 或负值会禁用生成保护。",
      "max-chained-neighbor-updates": "在跳过其他更新之前限制连续临近更新的数量。负值移除限制。",
      "enable-status": "使服务器在服务器列表中显示为在线。如果设置为否，它将抑制来自客户端的回复。这意味着它将显示为脱机，但仍将接受连接。",
      "resource-pack-prompt": "可选，添加一个自定义消息，当使用require-resource-pack时，将显示在资源包提示窗口上。",
      "hide-online-players": "是否隐藏在线人数",
      "entity-broadcast-range-percentage": "控制客户端最远可见实体距离，可以适当优化缩小距离。",
      "simulation-distance": "设置生物实体与玩家之间的最大距离，以便服务器更新，以玩家每个方向的块为单位(半径)。如果实体在这个半径之外，那么它们将不会被服务器发送，也不会被玩家看到。",
      "rate-limit": "当玩家客户端发送多少数据包总量时会被踢出，0代表关闭",
      "previews-chat": "如果设置为是，将启用聊天预览。如果启用，服务器禁止用户使用vpn或代理；如果禁用，服务器不阻止用户使用vpn或代理。",
      "text-filtering-config": "文本过滤规则配置文件（可能工作不正常）"
    }
  },
  "common/eula.txt": {
    desc: "此配置文件为 Minecraft 服务端的 EULA（最终用户许可协议），您必须同意此协议才可以正常运行服务端软件，如果您发现此设置并不是“是”状态，那么请立即修改。",
    config: {
      eula: "是否同意 Minecraft EULA协议，如果您要启动 Minecraft 服务器，则此选项是必须开启"
    }
  },
  "bukkit/bukkit.yml": {
    desc: "此配置文件为 Bukkit 类或其他衍生类服务端常见的配置文件，一般情况下，此配置文件无需过多修改，您可以根据翻译进行适当调节，但如果使用 Bukkit 衍生类服务端软件，可能这个配置文件将是无效的。",
    config: {
      settings: {
        "allow-end": "是否开启末地",
        "warn-on-overload": "服务器过载警告",
        "permissions-file": "自定义权限文件的名字",
        "update-folder": "插件更新文件夹，放进新版本插件的文件夹名字，这个文件夹会在服务器重新启动时自动更新插件",
        "plugin-profiling": "允许使用命令 /timings。用于测量插件为事件所花费的时间",
        "connection-throttle": "客户端在最近一次连接尝试后，在允许再次连接之前的间隔",
        "query-plugins": "在 XRayMCSM 内置控制台查询时，服务器是否返回插件列表",
        "deprecated-verbose": "当插件注册已弃用事件时，服务器是否显示警告",
        "shutdown-message": "服务器关闭后游戏客户端提示的信息",
        "minimum-api": "防止加载具有不兼容 API 的插件",
        "use-map-color-cache": "使用缓存来存储地图颜色"
      },
      "spawn-limits": {
        monsters: "每个世界可以产生的怪物数量",
        animals: "每个世界可以产生的动物数量",
        "water-animals": "每个世界可以产生的水生动物的数量",
        "water-ambient": "",
        ambient: "可以按世界生成的周围生物（又名蝙蝠）的数量"
      },
      "chunk-gc": {
        "period-in-ticks": "每个大区块垃圾回收之间的 Tick"
      },
      "ticks-per": {
        "animal-spawns": "每 Tick 尝试生成一次动物，值为 400 表示服务器将尝试在每 400 Ticks 尝试生成一次动物，值小于 0 将重置为 Minecraft 的默认值",
        "monster-spawns": "每 Tick 尝试生成一次怪物，同上",
        autosave: "自动保存，值 6000 表示服务器将尝试每 5 分钟自动保存一次世界。注: 过小可能会导致服务器卡顿",
        "water-spawns": "",
        "water-ambient-spawns": "",
        "ambient-spawns": ""
      },
      aliases: "简化指令文件"
    }
  },
  "bds/server.properties": {
    desc: "此配置文件为基岩版专用服务器主要配置文件，基岩版服务器绝大部分配置都在此配置文件进行设置，例如服务器端口，人数，视距和限制参数等。",
    config: {
      "server-name": "服务器名称",
      "allow-cheats": "是否允许使用类似命令的作弊手段",
      "server-portv6": "服务器端口（IPv6）",
      "tick-distance": "停止加载区块的距离（允许值：4，12）",
      "max-threads": "服务端使用的最大线程数（0则不限制）",
      "default-player-permission-level": "默认玩家权限等级（游客: visitor | 会员: member | 管理员: operator",
      "texturepack-required": "强制客户端加载服务端资源包",
      "content-log-file-enabled": "是否将错误内容记录到日志文件中",
      "compression-threshold": "要压缩的原始网络有效负载的最小大小",
      "server-authoritative-movement": "是否启用服务端权威性移动",
      "player-movement-score-threshold": "报告异常行为之前所需的数据不一致的数量",
      "enable-lan-visibility": "开启局域网可见",
      "compression-algorithm": "压缩算法",
      "player-movement-action-direction-threshold": "玩家运动方向阈值",
      "chat-restriction": "聊天限制",
      "disable-player-interaction": "禁用玩家互动",
      "client-side-chunk-generation-enabled": "启用客户端块生成",
      "player-movement-distance-threshold": "在检测到异常行为之前，服务端与客户端数值之差",
      "player-movement-duration-threshold-in-ms": "服务端和客户端位置的时间长度可能不同步 (在 server-authoritative-movement 选项为 false 时失效)",
      "correct-player-movement": "是否在移动值超过阈值时，将客户端的玩家位置校正为服务端玩家的位置",
      "server-authoritative-block-breaking": "是否启用服务端权威性挖掘",
      "generator-settings": "用于自定义超平坦世界的生成，不生成超平坦世界请留空",
      "allow-nether": "是否允许下界（包括地狱）",
      "level-name": "世界（地图）名称",
      "enable-query": "是否允许使用 GameSpy4 协议的服务器监听器",
      "allow-flight": "是否允许玩家飞行（在任何游戏模式下）",
      "server-port": "服务器端口",
      "level-type": "地图的生成类型（默认：default，超平坦：flat）",
      "enable-rcon": "是否允许远程访问服务器控制台（RCON）",
      "force-gamemode": "强制玩家加入时为默认游戏模式",
      "level-seed": "地图种子 默认留空",
      "server-ip": "服务器 IP，若不绑定请留空",
      "max-build-height": "玩家在服务器放置方块的最高高度",
      "spawn-npcs": "是否生成村民",
      "white-list": "是否开启白名单（旧版）",
      "allow-list": "是否开启白名单（新版）",
      "spawn-animals": "是否生成动物",
      "snooper-enabled": "启用数据采集",
      hardcore: "极限模式（死后自动封禁）",
      "texture-pack": "材质包",
      "online-mode": "在线正版验证",
      pvp: "是否允许玩家互相攻击",
      difficulty: "游戏难度（peaceful, easy, normal, hard）",
      "player-idle-timeout": "允许的挂机时间，单位为分钟 超过限制后自动踢出服务器",
      gamemode: "游戏模式（survival, creative, adventure, spectator）",
      "max-players": "服务器最大玩家数限制",
      "spawn-monsters": "生成攻击型生物（怪物）",
      "view-distance": "服务器发送给客户端的数据量，决定玩家能设置的视野",
      "generate-structures": "生成世界时生成结构（如村庄）禁止后地牢和地下要塞仍然生成",
      motd: "服务器信息展示 若使用 ColorMotd 等插件可留空该选项",
      "op-permission-level": "OP权限等级 (1-4)",
      "announce-player-achievements": "玩家获得成就时，是否在服务器聊天栏显示（是否允许其装X）",
      "network-compression-threshold": "网络压缩阈值",
      "resource-pack-sha1": "资源包的 SHA-1 值，必须为小写十六进制，不是必填选项",
      "enable-command-block": "启用命令方块",
      "resource-pack": "统一资源标识符 (URI) 指向一个资源包。玩家可选择是否使用",
      "max-world-size": "最大世界大小",
      "function-permission-level": "设定函数的默认权限等级",
      "max-tick-time": "设置每个 Tick 花费的最大毫秒数",
      "prevent-proxy-connections": "是否阻止玩家使用网络代理进入服务器",
      "rcon.port": "设置 RCON 远程访问的端口号",
      "rcon.password": "设置 RCON 远程访问的密码（参见 enable-rcon）",
      "query.port": "设置监听服务器的端口号（参见 enable-rcon）",
      "use-native-transport": "是否使用针对 Linux 平台的数据包收发优化 [ 仅 Linux ]",
      debug: "调试模式",
      "broadcast-rcon-to-ops": "向 OP 广播 RCON 信息",
      "broadcast-console-to-ops": "向 OP 广播服务器控制台信息",
      "enforce-whitelist": "在服务器上强制使用白名单",
      "spawn-protection": "通过将该值进行 2x+1 的运算来决定出生点的保护半径，设置为0将只保护出生点下方那一个方块",
      "block-network-ids-are-hashes": "服务器将发送经过哈希处理的块网络 ID，而不是从 0 开始递增的 ID",
      "disable-custom-skins": "禁用玩家在 Minecraft 商店之外或游戏内资源之外定制的皮肤",
      "server-build-radius-ratio": "如果设置为 \"Disabled\"，服务器将动态计算生成玩家的视野，并将其余部分分配给客户端进行构建。仅在启用 client-side-chunk-generation-enabled 时有效。"
    }
  },
  "bukkit/spigot.yml": {
    desc: "此配置文件为 Spigot 类或其他衍生类服务端常见的配置文件",
    config: {
      settings: {
        debug: "是否启用调试模式",
        "user-cache-size": "用户缓存大小",
        "player-shuffle": "玩家洗牌",
        "netty-threads": "Netty线程数",
        "log-villager-deaths": "记录村民死亡事件到日志",
        "log-named-deaths": "记录具名实体死亡事件到日志",
        attribute: {
          maxHealth: {
            max: "最大生命值"
          },
          movementSpeed: {
            max: "最大移动速度"
          },
          attackDamage: {
            max: "最大攻击伤害"
          }
        },
        "save-user-cache-on-stop-only": "仅在服务器停止时保存用户缓存",
        "moved-too-quickly-multiplier": "过快移动的倍数",
        "moved-wrongly-threshold": "错误移动的阈值",
        "sample-count": "样本数量",
        bungeecord: "是否启用BungeeCord支持",
        "timeout-time": "超时时间",
        "restart-on-crash": "服务器崩溃时是否自动重启",
        "restart-script": "重启脚本路径"
      },
      messages: {
        whitelist: "您未被加入白名单！",
        "unknown-command": "未知命令。输入 \"/help\" 获取帮助。",
        "server-full": "服务器已满！",
        "outdated-client": "客户端过旧！请使用 {0}",
        "outdated-server": "服务器过旧！当前版本为 {0}",
        restart: "服务器正在重新启动"
      },
      advancements: {
        "disable-saving": "是否禁用进度保存"
      },
      commands: {
        log: "是否记录命令到日志",
        "tab-complete": "选项卡完成",
        "send-namespaced": "是否发送命名空间命令",
        "silent-commandblock-console": "是否静默命令方块控制台"
      },
      players: {
        "disable-saving": "是否禁用玩家数据保存"
      },
      "world-settings": {
        default: {
          "below-zero-generation-in-existing-chunks": "在现有区块中生成零以下的地形",
          "end-portal-sound-radius": "末地传送门音效半径",
          "wither-spawn-sound-radius": "凋零生成音效半径",
          "zombie-aggressive-towards-villager": "僵尸对村民敌对",
          "hanging-tick-frequency": "悬挂方块更新频率",
          "enable-zombie-pigmen-portal-spawns": "是否启用僵尸猪灵的传送门生成",
          "dragon-death-sound-radius": "末影龙死亡音效半径",
          "merge-radius": {
            item: "物品合并半径",
            exp: "经验球合并半径"
          },
          "nerf-spawner-mobs": "减弱刷怪笼生成的生物",
          "simulation-distance": "模拟距离",
          "mob-spawn-range": "生物生成范围",
          "view-distance": "视距",
          "item-despawn-rate": "物品消失速度",
          "arrow-despawn-rate": "箭消失速度",
          "trident-despawn-rate": "三叉戟消失速度",
          "thunder-chance": "雷击概率",
          growth: {
            "cactus-modifier": "仙人掌生长速度",
            "cane-modifier": "甘蔗生长速度",
            "melon-modifier": "西瓜生长速度",
            "mushroom-modifier": "蘑菇生长速度",
            "pumpkin-modifier": "南瓜生长速度",
            "sapling-modifier": "树苗生长速度",
            "beetroot-modifier": "甜菜根生长速度",
            "carrot-modifier": "胡萝卜生长速度",
            "potato-modifier": "土豆生长速度",
            "torchflower-modifier": "海泡菜生长速度",
            "wheat-modifier": "小麦生长速度",
            "netherwart-modifier": "地狱疣生长速度",
            "vine-modifier": "藤蔓生长速度",
            "cocoa-modifier": "可可豆生长速度",
            "bamboo-modifier": "竹子生长速度",
            "sweetberry-modifier": "甜浆果生长速度",
            "kelp-modifier": "海带生长速度",
            "twistingvines-modifier": "扭曲藤蔓生长速度",
            "weepingvines-modifier": "哭泣藤蔓生长速度",
            "cavevines-modifier": "洞穴藤蔓生长速度",
            "glowberry-modifier": "发光浆果生长速度",
            "pitcherplant-modifier": "捕虫草生长速度"
          },
          "ticks-per": {
            "hopper-transfer": "漏斗传输刻度",
            "hopper-check": "漏斗检查刻度"
          },
          "hopper-amount": "漏斗数量",
          "hopper-can-load-chunks": "漏斗是否可加载区块",
          "entity-tracking-range": {
            players: "玩家追踪范围",
            animals: "动物追踪范围",
            monsters: "怪物追踪范围",
            misc: "其他实体追踪范围",
            display: "显示实体追踪范围",
            other: "其他追踪范围"
          },
          "entity-activation-range": {
            animals: "动物激活范围",
            monsters: "怪物激活范围",
            raiders: "袭击者激活范围",
            misc: "其他实体激活范围",
            water: "水中实体激活范围",
            villagers: "村民激活范围",
            "flying-monsters": "飞行怪物激活范围",
            "wake-up-inactive": {
              "animals-max-per-tick": "每tick唤醒的动物数量上限",
              "animals-every": "每隔多少ticks唤醒一次动物",
              "animals-for": "唤醒动物的持续ticks",
              "monsters-max-per-tick": "每tick唤醒的怪物数量上限",
              "monsters-every": "每隔多少ticks唤醒一次怪物",
              "monsters-for": "唤醒怪物的持续ticks",
              "villagers-max-per-tick": "每tick唤醒的村民数量上限",
              "villagers-every": "每隔多少ticks唤醒一次村民",
              "villagers-for": "唤醒村民的持续ticks",
              "flying-monsters-max-per-tick": "每tick唤醒的飞行怪物数量上限",
              "flying-monsters-every": "每隔多少ticks唤醒一次飞行怪物",
              "flying-monsters-for": "唤醒飞行怪物的持续ticks"
            },
            "villagers-work-immunity-after": "村民在工作后免疫时间",
            "villagers-work-immunity-for": "村民免疫时间的持续ticks",
            "villagers-active-for-panic": "村民激活时间以触发惊恐",
            "tick-inactive-villagers": "是否tick非激活的村民",
            "ignore-spectators": "忽略观察者实体"
          },
          "seed-village": "村庄种子",
          "seed-desert": "沙漠种子",
          "seed-igloo": "冰屋种子",
          "seed-jungle": "丛林种子",
          "seed-swamp": "沼泽种子",
          "seed-monument": "海底神殿种子",
          "seed-shipwreck": "沉船种子",
          "seed-ocean": "海洋种子",
          "seed-outpost": "哨站种子",
          "seed-endcity": "末地城种子",
          "seed-slime": "史莱姆块种子",
          "seed-nether": "下界种子",
          "seed-mansion": "森林府邸种子",
          "seed-fossil": "化石种子",
          "seed-portal": "传送门种子",
          "seed-ancientcity": "古代城市种子",
          "seed-trailruins": "堡垒遗迹种子",
          "seed-buriedtreasure": "埋藏宝藏种子",
          "seed-mineshaft": "地牢种子",
          "seed-stronghold": "要塞种子",
          "max-tnt-per-tick": "每tick的TNT数量上限",
          hunger: {
            "jump-walk-exhaustion": "跳跃和行走的饥饿值耗尽",
            "jump-sprint-exhaustion": "跳跃和奔跑的饥饿值耗尽",
            "combat-exhaustion": "战斗的饥饿值耗尽",
            "regen-exhaustion": "恢复的饥饿值耗尽",
            "swim-multiplier": "游泳的饥饿值耗尽倍数",
            "sprint-multiplier": "冲刺的饥饿值耗尽倍数",
            "other-multiplier": "其他活动的饥饿值耗尽倍数"
          },
          "max-tick-time": {
            tile: "方块处理的最大ticks",
            entity: "实体处理的最大ticks"
          },
          verbose: "是否启用详细输出"
        }
      },
      "config-version": "配置版本",
      stats: {
        "disable-saving": "是否禁用统计数据保存",
        "forced-stats": "强制统计数据"
      }
    }
  },
  "bungeecord/config.yml": {
    desc: "此配置适用于 BungeeCord 群组服务端软件，但由于此配置文件略微有些复杂，大部分配置只能进行简单修改，建议您使用文件在线管理功能编辑此文件。",
    config: {
      prevent_proxy_connections: "是否向 Mojang 发送玩家 IP 数据以阻止使用了代理的玩家进入服务器",
      listeners: [
        {
          query_port: "UDP查询端口",
          motd: "当仅有一个默认服务器时，服务器将会显示给玩家的 Motd。当 ping_passthrough 被开启时，此项无效",
          tab_list: "连接到服务器的玩家的 TAB 列表所显示的内容格式",
          query_enabled: "是否开启 UDP 查询",
          proxy_protocol: "是否开启对 HAProxy 的支持",
          forced_hosts: "端口转发设置",
          ping_passthrough: "是否开启 ping 穿透",
          priorities: "优先级设置",
          bind_local_address: "是否显示 BungeeCord 正在监听的 IP 地址",
          host: "监听的 IP 地址和端口",
          max_players: "玩家客户端将会显示的最大玩家数，默认值为 1。此项只作为装饰，并未真实的最大玩家数设置",
          tab_size: "显示在 TAB 列表上的最大玩家数量",
          force_default_server: "每次玩家进入服务器时，是否强制将玩家传送到默认服务器中"
        }
      ],
      remote_ping_cache: "BungeeCord 应在多长时间内以毫秒为单位使用服务器Ping的缓存结果而不是手动Ping它们以获取玩家数量，输入 -1 禁用",
      network_compression_threshold: "",
      permissions: {
        default: "默认用户组权限",
        admin: "管理员用户组权限"
      },
      log_pings: "是否在控制台记录玩家客户端向 BungeeCord 发起 ping 请求的记录",
      connection_throttle: "断开时间",
      connection_throttle_limit: "断开次数",
      server_connect_timeout: "连接超时时间",
      timeout: "超时时间",
      player_limit: "整个 BungeeCord 实例能够接受的最大玩家数量，默认值为 -1，即不限数量",
      ip_forward: "是否启用 IP 追踪",
      groups: "权限组设置",
      remote_ping_timeout: "BungeeCord 将在多长时间内以毫秒为单位尝试对服务器进行Ping以获取玩家数量，然后取消连接",
      log_commands: "是否在控制台记录玩家输入的指令（仅记录 BungeeCord 指令）",
      stats: "用于统计目的，请不要更改或删除",
      online_mode: "正版验证",
      forge_support: "是否启用对 Forge 的支持",
      disabled_commands: "禁用的指令",
      servers: "下游服务端设置，只有在此处设置过的下游服务器才可被连接"
    }
  },
  "paper/paper.yml": {
    desc: "此配置文件为 paper 类或其他衍生类服务端常见的配置文件，他拓展了 Spigot 配置文件上的不足之处。",
    config: {
      _version: "配置文件版本，一般情况下不要修改，修改后可能影响服务器正常运行",
      "block-updates": {
        "disable-chorus-plant-updates": "禁用唱片植物更新",
        "disable-mushroom-block-updates": "禁用蘑菇方块更新",
        "disable-noteblock-updates": "禁用音符盒更新",
        "disable-tripwire-updates": "禁用绊线更新"
      },
      "chunk-loading-advanced": {
        "auto-config-send-distance": "自动配置发送距离",
        "player-max-concurrent-chunk-generates": "玩家最大同时生成区块数",
        "player-max-concurrent-chunk-loads": "玩家最大同时加载区块数"
      },
      "chunk-loading-basic": {
        "player-max-chunk-generate-rate": "玩家最大区块生成速率",
        "player-max-chunk-load-rate": "玩家最大区块加载速率",
        "player-max-chunk-send-rate": "玩家最大区块发送速率"
      },
      "chunk-system": {
        "gen-parallelism": "生成并行度",
        "io-threads": "IO线程数",
        "worker-threads": "工作线程数"
      },
      collisions: {
        "enable-player-collisions": "启用玩家碰撞",
        "send-full-pos-for-hard-colliding-entities": "对于硬碰撞实体发送完整位置信息"
      },
      commands: {
        "fix-target-selector-tag-completion": "修复目标选择器标签补全",
        "suggest-player-names-when-null-tab-completions": "在Tab键补全为空时建议玩家名",
        "time-command-affects-all-worlds": "时间命令是否影响所有世界"
      },
      console: {
        "enable-brigadier-completions": "启用Brigadier命令补全",
        "enable-brigadier-highlighting": "启用Brigadier语法高亮",
        "has-all-permissions": "是否拥有所有权限"
      },
      "item-validation": {
        book: {
          author: "书籍作者ID",
          page: "书籍页数ID",
          title: "书籍标题ID"
        },
        "book-size": {
          "page-max": "书籍最大页数",
          "total-multiplier": "书籍总体积乘数"
        },
        "display-name": "物品显示名称ID",
        "lore-line": "物品描述行数ID",
        "resolve-selectors-in-books": "解析书籍中的选择器"
      },
      logging: {
        "deobfuscate-stacktraces": "反混淆堆栈跟踪信息"
      },
      messages: {
        kick: {
          "authentication-servers-down": "认证服务器不可用提示",
          "connection-throttle": "连接限速提示",
          "flying-player": "飞行玩家踢出提示",
          "flying-vehicle": "飞行载具踢出提示"
        },
        "no-permission": "无权限执行命令提示",
        "use-display-name-in-quit-message": "退出消息中使用显示名称"
      },
      misc: {
        "chat-threads": {
          "chat-executor-core-size": "聊天执行核心线程数",
          "chat-executor-max-size": "聊天执行最大线程数"
        },
        "compression-level": "压缩等级",
        "fix-entity-position-desync": "修复实体位置不同步问题",
        "load-permissions-yml-before-plugins": "在插件之前加载permissions.yml",
        "max-joins-per-tick": "每tick最大连接数",
        "region-file-cache-size": "区块文件缓存大小",
        "strict-advancement-dimension-check": "严格检查维度的进度",
        "use-alternative-luck-formula": "使用替代的Luck计算公式",
        "use-dimension-type-for-custom-spawners": "自定义刷怪笼是否使用维度类型"
      },
      "packet-limiter": {
        "all-packets": {
          action: "所有数据包处理方式",
          interval: "数据包处理时间间隔",
          "max-packet-rate": "最大数据包处理速率"
        },
        "kick-message": "超出数据包处理速率的踢出消息",
        overrides: {
          ServerboundPlaceRecipePacket: {
            action: "PlaceRecipePacket数据包处理方式",
            interval: "PlaceRecipePacket数据包处理时间间隔",
            "max-packet-rate": "PlaceRecipePacket最大数据包处理速率"
          }
        }
      },
      "player-auto-save": {
        "max-per-tick": "每tick最大玩家自动保存数",
        rate: "玩家自动保存速率"
      },
      proxies: {
        "bungee-cord": {
          "online-mode": "BungeeCord是否启用在线模式"
        },
        "proxy-protocol": "是否启用代理协议",
        velocity: {
          enabled: "Velocity是否启用",
          "online-mode": "Velocity是否启用在线模式",
          secret: "Velocity代理密钥"
        }
      },
      scoreboards: {
        "save-empty-scoreboard-teams": "保存空记分板队伍",
        "track-plugin-scoreboards": "跟踪插件记分板"
      },
      "spam-limiter": {
        "incoming-packet-threshold": "入站数据包阈值",
        "recipe-spam-increment": "合成表滥用增量",
        "recipe-spam-limit": "合成表滥用上限",
        "tab-spam-increment": "Tab键滥用增量",
        "tab-spam-limit": "Tab键滥用上限"
      },
      timings: {
        enabled: "是否启用Timings",
        "hidden-config-entries": "隐藏的配置项",
        "history-interval": "历史记录间隔",
        "history-length": "历史记录长度",
        "server-name": "服务器名称",
        "server-name-privacy": "服务器名称隐私设置",
        url: "Timings报告URL",
        verbose: "Timings详细输出"
      },
      "unsupported-settings": {
        "allow-grindstone-overstacking": "允许磨砂机超出堆叠上限",
        "allow-headless-pistons": "允许无头活塞",
        "allow-permanent-block-break-exploits": "允许永久方块破坏漏洞",
        "allow-piston-duplication": "允许活塞复制",
        "compression-format": "压缩格式",
        "perform-username-validation": "执行用户名验证"
      },
      watchdog: {
        "early-warning-delay": "预警延迟",
        "early-warning-every": "每隔多少时间发出一次预警"
      }
    }
  },
  "purpur/purpur.yml": {
    desc: "此配置文件常用于 Purpur 服务器，它在 Paper 配置基础上进行了更全面的扩展。",
    config: {
      verbose: "设置服务器是否应在启动时转储所有配置值到服务器日志",
      "config-version": "切勿更改此设置!Purpur内部使用它来辅助自动更新配置。",
      settings: {
        "block-fall-multipliers": {
          "minecraft:brown_bed": {
            distance: "棕色床的掉落倍数。"
          },
          "minecraft:lime_bed": {
            distance: "青柠床的掉落倍率"
          },
          "minecraft:yellow_bed": {
            distance: "黄色床的方块掉落倍率"
          },
          "minecraft:black_bed": {
            distance: "黑色床的坠落伤害倍数。"
          },
          "minecraft:orange_bed": {
            distance: "橙色床的方块掉落倍率"
          },
          "minecraft:green_bed": {
            distance: "绿色床的掉落倍率"
          },
          "minecraft:blue_bed": {
            distance: "蓝色床的摔落伤害乘数"
          },
          "minecraft:cyan_bed": {
            distance: "青色床的方块掉落倍率"
          },
          "minecraft:gray_bed": {
            distance: "灰色床的方块掉落倍率"
          },
          "minecraft:white_bed": {
            distance: "白色床的方块掉落倍率"
          },
          "minecraft:hay_block": {
            distance: "干草块方块掉落倍率"
          },
          "minecraft:red_bed": {
            distance: "红色床的跌落倍数"
          },
          "minecraft:pink_bed": {
            distance: "粉色床的方块掉落倍率"
          },
          "minecraft:light_blue_bed": {
            distance: "浅蓝色床的坠落阻力倍率。"
          },
          "minecraft:purple_bed": {
            distance: "紫色床的方块掉落倍率"
          },
          "minecraft:magenta_bed": {
            distance: "品红色床的摔落伤害乘数"
          },
          "minecraft:light_gray_bed": {
            distance: "浅灰色床方块掉落倍率"
          }
        },
        command: {
          uptime: {
            format: "<uptime>占位符用于正常运行时间命令输出的格式",
            day: "command.uptime.format 选项中 <day> 占位符的输出",
            days: "command.uptime.format 选项中 <days> 占位符的输出",
            hour: "command.uptime.format 选项中 <hour> 占位符的输出",
            hours: "command.uptime.format 选项中 <hours> 占位符的输出",
            minute: "command.uptime.format 选项中 <minute> 占位符的输出",
            minutes: "command.uptime.format 选项中 <minutes> 占位符的输出",
            second: "command.uptime.format 选项中 <second> 占位符的输出",
            seconds: "command.uptime.format 选项中 <seconds> 占位符的输出"
          },
          gamemode: {
            "requires-specific-permission": "将游戏模式设置为true，以要求具备独立访问权限"
          },
          tpsbar: {
            title: "服务器运行/tpsbar命令时boss栏的显示格式。",
            overlay: "设置Bossbar的显示类型。选项有:PROGRESS, NOTCHED_6, NOTCHED_10, NOTCHED_12, NOTCHED_20",
            "fill-mode": "BossBar条应显示什么。可用选项:TPS，MSPT，PING。",
            "progress-color": {
              good: "填充模式为 'good' 时的显示颜色",
              medium: "当填充模式为 'medium' 时应该显示的颜色",
              low: "填充模式为「低」时的显示颜色"
            },
            "text-color": {
              good: "当填充模式为 'good' 时，<text> 的梯度",
              medium: "填充模式为'medium'时<text>的渐变",
              low: "填充模式「低」时的<text>梯度"
            },
            "tick-interval": "Boss血条应多久更新一次。"
          },
          rambar: {
            title: "服务器运行/rambar命令时boss栏的显示格式。",
            overlay: "设置Bossbar的显示类型。选项有:PROGRESS, NOTCHED_6, NOTCHED_10, NOTCHED_12, NOTCHED_20",
            "progress-color": {
              good: "在内存使用「良好」时显示的颜色",
              medium: "当内存使用为「中等」时应显示什么颜色。",
              low: "在内存使用「低」时显示的颜色"
            },
            "text-color": {
              good: "当内存使用为「良好」时，<text>的渐变。",
              medium: "当内存使用率为「中等」时，<text> 的颜色渐变",
              low: "当内存使用率为「低」时，<text> 的颜色渐变"
            },
            "tick-interval": "Boss血条应多久更新一次。"
          },
          compass: {
            title: "服务器运行 /compass 命令时显示的 bossbar 格式",
            overlay: "设置Bossbar的显示类型。选项有:PROGRESS, NOTCHED_6, NOTCHED_10, NOTCHED_12, NOTCHED_20",
            "progress-color": "Boss血条颜色",
            percent: "Boss条的填充程度从0.0到1.0不等",
            "tick-interval": "Boss血条应多久更新一次。"
          },
          "hide-hidden-players-from-entity-selector": "设置为true以隐藏实体选择器中的玩家如果他们是隐藏的",
          "allow-water-placement-in-the-end": "允许在末地放置水。",
          "use-alternate-keepalive": "使用不同的方法来处理ping超时。启用后，每秒向玩家发送一个keepalive数据包，30秒内如果没有任何数据包得到回应，将踢出玩家。对任意一个数据包的回应即可保持玩家在线，也就是说，它不会因为某个数据包丢失而踢出玩家。"
        },
        "tps-catchup": "控制TPS（每秒刻）追赶",
        "server-mod-name": "修改在客户端过时或调试屏幕[F3]中出现的服务器名",
        "fix-projectile-looting-transfer": "通过阻止拾取效果作用于因投射物造成的死亡来解决 MC-3304，除非插件修改了拾取属性。",
        "blast-resistance-overrides": "修改以改变方块的爆炸抗性。",
        "clamp-attributes": "控制属性的值是否应被限定。",
        "limit-armor": "控制盔甲是否应该限制它们可减少的伤害量。",
        "username-valid-characters": "用户名中允许使用的字符，可用正则表达式配置。",
        "lagging-threshold": "Purpur 会记录服务器卡顿的时间，以决定是否更改行为模式。此值为认定服务器卡顿的阈值。",
        "fix-network-serialized-items-in-creative": "设置为true以修复NetworkItemSerializeEvent修改的物品，即使是客户端物品，它们仍会持续存在",
        "disable-give-dropping": "设置为true以避免/give指令在玩家背包满时将物品掉落地面",
        "player-deaths-always-show-item": "设置为true以在玩家死亡消息中始终显示用于杀死玩家的物品。",
        "register-minecraft-debug-commands": "设置为true以启用隐藏的Minecraft命令。可用命令:debugconfig, serverpack, spawn_armor_trims, warden_spawn_tracker, debugmobspawning, debugpath, 和raid。(此列表可能更新)",
        "startup-commands": "允许设置服务器启动时运行的控制台命令列表，适合无法访问控制台的服务器所有者。",
        "bee-count-payload": "设置为true后允许客户端通过自定义数据包请求蜂箱内的蜜蜂数量。",
        messages: {
          "afk-broadcast-away": "当用户长时间未操作时广播的消息(必须将player-idle-timeout设置为大于0并将kick-if-idle设置为false)。",
          "afk-broadcast-back": "当用户不再 AFK 时广播的消息(必须将玩家闲置超时设置为大于0 & 闲置踢出设置为false)",
          "afk-broadcast-use-display-name": "在AFK广播中使用玩家显示名称的纯文本版本，而非其用户名。",
          "afk-tab-list-prefix": "玩家在AFK状态时在玩家列表姓名前显示的前缀。",
          "afk-tab-list-suffix": "玩家在AFK时显示于玩家列表名字后的后缀",
          "cannot-ride-mob": "有人试图骑乘不被允许的生物时显示的消息。",
          "dont-run-with-scissors": "当有人运行拿着剪刀的动作时，显示在操作栏的消息",
          "ping-command-output": "执行/ping <用户>指令时的输出。",
          "uptime-command-output": "运行/uptime指令时显示的讯息。",
          "demo-command-output": "通过/demo命令启用时，显示演示屏幕的提示消息。",
          "credits-command-output": "使用/credits命令为用户启用信用屏幕时显示的信息。",
          "tpsbar-command-output": "用户用/tpsbar命令启用tpsbar时显示的信息。",
          "ram-command-output": "显示在执行/ram命令时内存使用情况的聊天信息。",
          "rambar-command-output": "当用户使用/rambar命令时，显示启用Rambar的消息。",
          "unverified-username": "玩家因用户名未验证被踢出时显示的消息（用户处于离线模式）。设置为「default」显示默认「无法验证用户名!」信息",
          "sleep-skipping-night": "夜晚被跳过时出现的动作栏信息。设为'default'允许客户端用自定义翻译，设为空字符串则禁用。",
          "sleeping-players-percent": "玩家入睡时的动作栏信息。设为'default'使用客户端组件，留空以禁用。<count>当前睡眠人数，<total>需要睡眠人数。",
          "sleep-not-possible": "当玩家尝试入睡但玩家入睡百分比游戏规则设定为大于100时出现的动作栏信息。设置为'default'让客户端使用其自己可翻译的组件。设置为空字符串以禁用它。",
          "death-message": {
            stonecutter: "玩家因站在切石机上被杀死时显示的死亡信息。",
            "run-with-scissors": "当玩家因为跑着剪刀而死时显示的死亡信息"
          }
        },
        network: {
          "kick-for-out-of-order-chat": "设置为 false 防止因聊天顺序混乱而被踢出",
          "upnp-port-forwarding": "尝试在服务器启动时使用 UPnP 进行自动端口转发",
          "max-joins-per-second": "设置为 true 以使 paper.yml 中的 max-joins-per-tick 设置项使用每秒而不是每tick"
        },
        blocks: {
          barrel: {
            rows: "桶的行数。最少:1，最多:6"
          },
          beehive: {
            "max-bees-inside": "蜂巢/蜂箱内允许的最大蜜蜂数量"
          },
          grindstone: {
            "ignored-enchants": "未从磨石中移除的附魔。",
            "remove-attributes": "设置为true以允许磨石移除物品附加属性",
            "remove-name-and-lore": "设置为true以允许磨石删除物品上的名称和描述"
          },
          ender_chest: {
            "six-rows": "启用时，末影箱应有六行的物品栏空间。",
            "use-permissions-for-rows": "由权限节点设定行数。默认情况下，开启后所有玩家六行，权限可指定。"
          },
          crying_obsidian: {
            "valid-for-portal-frame": "设置为true后，玩家可以使用哭泣的黑曜石创建传送门。"
          },
          twisting_vines: {
            "max-growth-age": "植物可生长的最大生长阶段"
          },
          weeping_vines: {
            "max-growth-age": "植物可生长的最大生长阶段"
          },
          cave_vines: {
            "max-growth-age": "植物可生长的最大生长阶段"
          },
          kelp: {
            "max-growth-age": "植物可生长的最大生长阶段"
          },
          anvil: {
            "cumulative-cost": "使用铁砧时是否应用累计成本"
          },
          lightning_rod: {
            range: "调整闪电避雷针导引闪电的范围"
          },
          "magma-block": {
            "reverse-bubble-column-flow": "将设置为true，以便岩浆块在水源下放置/生成时形成向上气泡柱而不是向下的"
          },
          "soul-sand": {
            "reverse-bubble-column-flow": "设置为true以在灵魂沙放置/生成于水源块下时生成向下的气泡柱，而不是向上的。"
          }
        },
        broadcasts: {
          advancement: {
            "only-broadcast-to-affected-player": "仅将成就信息广播至受影响玩家的聊天。"
          },
          death: {
            "only-broadcast-to-affected-player": "仅向受影响玩家发布死亡消息于聊天中。"
          }
        },
        logger: {
          "suppress-init-legacy-material-errors": "抑制插件初始化遗留材质API时产生的警告。",
          "suppress-ignored-advancement-warnings": "在控制台和日志中压制关于未知属性的警告。",
          "supress-unrecognized-recipe-errors": "禁止关于尝试加载未识别配方的警告",
          "suppress-setblock-in-far-chunk-errors": "抑制在远处区块检测到setBlock时的错误。",
          "supress-library-loader": "抑制与库加载器相关的日志输出。"
        },
        "food-properties": {
          default: "修改食物属性。"
        },
        entity: {
          enderman: {
            "short-height": "若启用，末影人可适应2格高空间。不过，由于客户端的碰撞箱保持不变，你仍然可以打到它们的头部。"
          }
        },
        enchantment: {
          "allow-looting-on-shears": "允许将掠夺附魔施加在剪刀上",
          "allow-unsafe-enchant-command": "通过命令允许附魔等级超越最大限制。",
          "clamp-levels": "将此设为假允许等级可达「32767」，通过将其存储为短整型而非字节。",
          anvil: {
            "allow-inapplicable-enchants": "允许在通常不适用的工具或护甲上应用附魔。例如，在镐上附加锋利附魔。",
            "allow-incompatible-enchants": "允许结合通常不兼容的附魔，如保护与火焰保护或时运与精准采集。",
            "allow-higher-enchants-levels": "允许将附魔超过其最大等级。例如，效率V + 效率V = 效率VI。",
            "replace-incompatible-enchants": "在同时应用不兼容的附魔时，原始物品上的附魔将被次要物品上的附魔替换。"
          }
        }
      },
      "world-settings": {
        default: {
          hunger: {
            "starvation-damage": "饥饿造成的伤害量"
          },
          settings: {
            entity: {
              "shared-random": "设为false允许RNG操作。Paper通过共享锁定的随机源修补RNG操作。这提升性能，但有些玩家可能选择关闭此功能操纵RNG。"
            }
          },
          blocks: {
            anvil: {
              "use-mini-message": "允许在铁砧中使用MiniMessage标签。",
              "allow-colors": "允许玩家在铁砧中使用颜色代码",
              "iron-ingots-used-for-repair": "修复铁砧所需的铁锭数量",
              "obsidian-used-for-damage": "损坏铁砧所需的黑曜石数量"
            },
            azalea: {
              "growth-chance": "杜鹃花自然生长为树的概率"
            },
            beacon: {
              "allow-effects-with-tinted-glass": "允许信标效果在有色玻璃覆盖下激活与否。",
              "effect-range": {
                "level-1": "此级别效果的方块范围",
                "level-2": "此级别效果的方块范围",
                "level-3": "此级别效果的方块范围",
                "level-4": "此级别效果的方块范围"
              }
            },
            bed: {
              explode: "床是否爆炸。设置为false时床只是自动消失。",
              "explode-on-villager-sleep": "当村民在床上睡觉时，床是否会爆炸。",
              "explosion-power": "爆炸半径。参考：TNT为4.0，高压苦力怕为6.0",
              "explosion-fire": "确定爆炸是否可引发火灾",
              "explosion-effect": "处理爆炸影响下的方块状态"
            },
            big_dripleaf: {
              "tilt-delay": {
                FULL: "大型滴叶完全倒塌前的延迟",
                UNSTABLE: "大垂悬叶进入下一阶段动画前的延迟时间",
                PARTIAL: "大垂悬叶进入下一阶段动画前的延迟时间"
              }
            },
            blue_ice: {
              "allow-mob-spawns": "设置为false以禁止蓝冰上生成怪物",
              "allow-snow-formation": "设为false以阻止雪在蓝冰上形成。"
            },
            cactus: {
              "breaks-from-solid-neighbors": "仙人掌是否因相邻固体方块而断裂",
              "affected-by-bonemeal": "设为真以便让仙人掌能用骨粉催肥。"
            },
            campfire: {
              "lit-when-placed": "设置为false以阻止篝火放置时点燃"
            },
            cauldron: {
              "fill-chances": {
                rain: "锅接收雨水填满的速度(取决于随机刻)",
                "powder-snow": "大雪填满坩埚的速度(与随机刻相关)。",
                "dripstone-water": "朝下的尖晶滴水石下方的炼药锅会以何种速度注水，假如上方一格的位置有水(取决于随机tick)。",
                "dripstone-lava": "在下放滴水石尖下方注满熔岩的高炉中的填充速度(取决于随机tick)"
              }
            },
            chest: {
              "open-with-solid-block-on-top": "允许箱子在顶部被固态方块覆盖时打开"
            },
            composter: {
              "sneak-to-bulk-process": "设为true以允许通过按住潜行右键点击手中物品批量处理食物/植物。"
            },
            conduit: {
              "valid-ring-blocks": "用于建造导管的方块",
              "effect-distance": "每七个框架方块的传送器有效半径。",
              "mob-damage": {
                distance: "与敌对怪物间的伤害距离(单位：方块)",
                "damage-amount": "敌对生物接触水或雨时每2秒受到的伤害量。"
              }
            },
            coral: {
              "die-outside-water": "设置为false以保持珊瑚在陆地上存活"
            },
            dispenser: {
              "apply-cursed-to-armor-slots": "如果发射器附有绑定诅咒，是否应将护甲装备到护甲槽",
              "place-anvils": "允许发射器放置铁砧。"
            },
            door: {
              "requires-redstone": "允许设置需要红石操作的门(橡木、云杉等)。"
            },
            dragon_egg: {
              teleport: "控制龙蛋被攻击时是否传送"
            },
            "enchantment-table": {
              "lapis-persists": "将此项设置为true后，青金石可以留在附魔台的槽位中，因此玩家可以不取出青金石。"
            },
            "end-crystal": {
              "cramming-amount": "控制多少末地水晶可以占据同一个碰撞箱空间。设为某个数字时，任何额外的水晶将会引起爆炸。",
              baseless: {
                explode: "设置为 false 防止水晶爆炸",
                "explosion-power": "末影水晶爆炸的威力。",
                "explosion-fire": "设置为 true 以便末影水晶爆炸时产生火焰",
                "explosion-effect": "处理爆炸影响下的方块状态"
              },
              base: {
                explode: "设置为 false 防止水晶爆炸",
                "explosion-power": "末影水晶爆炸的威力。",
                "explosion-fire": "设置为 true 以便末影水晶爆炸时产生火焰",
                "explosion-effect": "处理爆炸影响下的方块状态"
              }
            },
            farmland: {
              "gets-moist-from-below": "允许耕地从正下方的水分中湿润",
              "use-alpha-farmland:": "若将围栏或圆石墙置于耕地下面，可防止其被踩踏。",
              "bypass-mob-griefing": "设置为true以让耕地绕过生物破坏规则。",
              "only-players-trample": "设为true则仅玩家可破坏耕地。",
              "disable-trampling": "设置为true以完全禁止踩踏。",
              "trample-height": "设定玩家/实体需要跌落的高度，以踏压农田",
              "feather-fall-distance-affects-trampling": "设置为true可防止实体在其「摔落缓冲」等级加上摔落阈值后践踏方块。例如，摔落缓冲1需要从大于3个方块的高度摔下才能践踏，摔落缓冲2需要大于4个，依此类推。"
            },
            flowering_azalea: {
              "growth-chance": "开花杜鹃自然生长成树的几率"
            },
            furnace: {
              "use-lava-from-underneath": "允许熔炉通过下面放置的熔岩获得无限供能"
            },
            lava: {
              "infinite-required-sources": "需要多少岩浆源才能得到无限岩浆。",
              speed: {
                nether: "物理/流动之间的刻延迟(值越小，速度越快)",
                "not-nether": "物理/流动之间的刻延迟(值越小，速度越快)"
              }
            },
            "magma-block": {
              "damage-when-sneaking": "设置为true以在潜行时启用伤害",
              "damage-with-frost-walker": "设为true以启用带冰霜行者附魔的靴子行走时的伤害。"
            },
            nether_wart: {
              "affected-by-bonemeal": "设为true以使用骨粉催生地狱疣。"
            },
            observer: {
              "disable-clock": "设为true以禁用观察者时钟。"
            },
            packed_ice: {
              "allow-mob-spawns": "设置为false以不允许生物在浮冰上生成"
            },
            piston: {
              "block-push-limit": "活塞能够推动的方块数量"
            },
            powder_snow: {
              "bypass-mob-griefing": "设为true以允许细雪忽略生物破坏游戏规则"
            },
            "powered-rail": {
              "activation-range": "由单一红石信号激活的动力铁轨的数量"
            },
            respawn_anchor: {
              explode: "是否允许重生锚爆炸。将此设置为false只会让重生锚消失。",
              "explosion-power": "爆炸半径。参考：TNT为4.0，高压苦力怕为6.0",
              "explosion-fire": "确定爆炸是否可引发火灾",
              "explosion-effect": "处理爆炸影响下的方块状态"
            },
            sculk_shrieker: {
              "can-summon-default": "设置为true以在放置时将can_summon设置为true"
            },
            shulker_box: {
              "allow-oversized-stacks": "控制是否允许堆叠物品进入潜影盒，默认以修复块禁令问题(PaperMC/Paper#4748)。"
            },
            sign: {
              "allow-colors": "允许玩家在标牌上使用颜色代码"
            },
            slab: {
              "break-individual-slabs-when-sneaking": "设置为true以允许潜行时破坏双层台阶中的单个台阶"
            },
            spawner: {
              "deactivate-by-redstone": "允许刷怪笼用红石信号停用",
              "fix-mc-238526": "修复刷怪笼无法生成水生动物的问题；MC-238526。"
            },
            sponge: {
              "absorbs-lava": "设置为true，使海绵吸收岩浆",
              "absorbs-water-from-mud": "设置为true以允许海绵从泥土块吸水并使它们变回泥土",
              absorption: {
                area: "海绵吸水的方块区域",
                radius: "海绵吸水的方块半径。"
              }
            },
            stonecutter: {
              damage: "如果设置了值，生物会避开切石机。"
            },
            sugar_cane: {
              "affected-by-bonemeal": "设置为true以使甘蔗可以被骨粉催熟"
            },
            turtle_egg: {
              "break-from-exp-orbs": "允许经验球损坏或打破海龟蛋",
              "break-from-items": "允许掉落的物品损坏或打破海龟蛋。",
              "break-from-minecarts": "允许矿车破坏或损伤海龟蛋",
              "bypass-mob-griefing": "设置为true，使海龟蛋绕过mob griefing游戏规则",
              "random-tick-crack-chance": "海龟蛋破裂的概率",
              "feather-fall-distance-affects-trampling": "设置为true可防止实体在其「摔落缓冲」等级加上摔落阈值后践踏方块。例如，摔落缓冲1需要从大于3个方块的高度摔下才能践踏，摔落缓冲2需要大于4个，依此类推。"
            },
            water: {
              "infinite-required-sources": "生成无限水所需的水源数量"
            }
          },
          mobs: {
            allay: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "使此怪物在水中可骑乘(不弹射玩家)",
              "respect-nbt": "确保悦灵遵循它们捡起物品的NBT。如果您将存储的附魔添加到遵循的列表中，那么如果您给悦灵一把附有附魔的剑，它只会捡起具有相同附魔的剑。",
              attributes: {
                max_health: "生物的最大生命值",
                scale: "生物的规模。"
              }
            },
            armadillo: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "生物的最大生命值",
                scale: "生物的规模。"
              }
            },
            axolotl: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "生物的最大生命值",
                scale: "生物的规模。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            bat: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              attributes: {
                follow_range: "怪物的跟随范围属性。",
                knockback_resistance: "抗击退属性",
                movement_speed: "移动速度属性",
                flying_speed: "飞行速度属性",
                armor: "护甲属性",
                armor_toughness: "护甲韧性属性。",
                attack_knockback: "攻击击退属性",
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            bee: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "can-work-at-night": "控制蜜蜂是否能在夜间采蜜或活动",
              "can-work-in-rain": "控制蜜蜂在雨天是否工作",
              "dies-after-sting": "设置蜜蜂蜇刺后是否应该死亡",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            blaze: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "takes-damage-from-water": "设为 false 使生物免于水中受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            bogged: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              }
            },
            camel: {
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              }
            },
            cat: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "default-collar-color": "猫被驯服时的默认项圈颜色",
              "spawn-delay": "尝试自然生成猫之间的刻数",
              "scan-range-for-other-cats": {
                "swamp-hut": "如果在此范围内发现另一只猫，则不生成猫。设为0以禁用。",
                village: "如果在此范围内发现另一只猫，则不生成猫。设为0以禁用。"
              },
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            cave_spider: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            chicken: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              retaliate: "若鸡被攻击，它会予以还击",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            cod: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            cow: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "feed-mushrooms-for-mooshroom": "需要多少个蘑菇才能将一头牛转变成哞菇。值为0禁用此功能",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "naturally-aggressive-to-players": {
                chance: "此怪物生成时对玩家攻击的几率(0.0 到 1.0)",
                damage: "对玩家造成的伤害数值"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            creaking: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              }
            },
            creeper: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "encircle-target": "设为true以使此生物在点燃时围绕玩家旋转。",
              "allow-griefing": "设为false以阻止苦力怕破坏。",
              "bypass-mob-griefing": "设置为true使苦力怕无视「生物破坏」游戏规则。",
              "naturally-charged-chance": "爬行者生成时充能的概率百分比 (0.0 - 1.0)",
              "explode-when-killed": "使苦力怕在被击杀时爆炸。",
              "health-impacts-explosion": "让苦力怕的爆炸与其生命值成正比(生命值越低，爆炸越弱)。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "head-visibility-percent": "调整玩家佩戴对应怪物头颅时怪物检测范围的比例",
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            dolphin: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "naturally-aggressive-to-players-chance": "此怪物生成时对玩家攻击的几率(0.0 到 1.0)",
              "disable-treasure-searching": "停止海豚寻宝",
              spit: {
                cooldown: "海豚喷溅的冷却时长",
                speed: "海豚吐水速度",
                damage: "海豚喷吐物造成的伤害"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            donkey: {
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            drowned: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "can-break-doors": "设置为true以允许溺尸打破门。",
              jockey: {
                "only-babies": "只有幼崽可以骑鸡。",
                chance: "生成时骑乘鸡的几率(0.0 - 1.0)",
                "try-existing-chickens": "扫描现有鸡以便生成。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                spawn_reinforcements: "该生物生成援军的百分比概率 (0.0 - 1.0)"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            elder_guardian: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            ender_dragon: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "always-drop-full-exp": "启用后，所有有效的末影龙死亡将像第一次死亡一样掉落完整的经验珠",
              "bypass-mob-griefing": "设置为true以允许末影龙 bypass 生物破坏游戏规则",
              "can-ride-vehicles": "设置为 true 以使末影龙能够搭乘车辆",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              }
            },
            enderman: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "allow-griefing": "设为false以阻止末影人破坏方块。",
              "can-despawn-with-held-block": "即使手持方块也会使末影人消失",
              "ignore-projectiles": "阻止末影人对投射物免疫。",
              "bypass-mob-griefing": "设为true使末影人不受生物破坏规则影响",
              "takes-damage-from-water": "设为 false 使生物免于水中受伤",
              "aggressive-towards-endermites": "设置为false以阻止末影人对所有生成的末影螨产生攻击性",
              "aggressive-towards-endermites-only-spawned-by-player-thrown-ender-pearls":
                "设为true时，末影人只会攻击由玩家投掷末影珍珠生成的末影蛾。如果「aggressive-towards-endermites」为false，此选项无效。",
              "ignore-players-wearing-dragon-head": "设为真以便让末影人无视佩戴龙首的玩家。",
              "disable-player-stare-aggression": "设为true以阻止末影人因玩家注视而被激怒",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            endermite: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            evoker: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "设置为true，使唤魔者绕过mob griefing游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            fox: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "tulip-change-type": "喂食白色/橙色郁金香将种类改为雪/普通",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "bypass-mob-griefing": "设置为true以让狐狸绕过生物破坏游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            frog: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "ridable-jump-height": "骑上这个生物时的跳跃高度(以方块数计)",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。"
            },
            ghast: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            giant: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "step-height": "巨人无需跳跃可行走的方块数量",
              "jump-height": "跳跃高度修正。默认值1.0让巨人的跳跃高度约达他们的腰部。",
              "movement-speed": "移动速度属性",
              "attack-damage": "攻击伤害(以半颗心计)",
              "have-ai": "控制巨型僵尸是持有AI还是静止待命",
              "have-hostile-ai": "控制巨型僵尸是否具有敌对AI",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            glow_squid: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "can-fly": "让鱿鱼可以飞，你认真的？",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            goat: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            guardian: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            hoglin: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            horse: {
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            husk: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              jokey: {
                "only-babies": "只有幼崽可以骑鸡。",
                chance: "生成时骑乘鸡的几率(0.0 - 1.0)",
                "try-existing-chickens": "扫描现有鸡以便生成。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                spawn_reinforcements: "该生物生成援军的百分比概率 (0.0 - 1.0)"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            illusioner: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许此生物在水中可骑乘(它不会把你弹出)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "naturally-spawn": "控制幻术师在游戏中是否自然产生",
              "movement-speed": "移动速度属性",
              "follow-range": "怪物的跟随范围属性。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            iron_golem: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "healing-calms-anger": "当铁傀儡愤怒时治疗它会使其平息",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "can-spawn-in-air": "设置铁傀儡是否可以在空中生成，如1.12及以下版本",
              "can-swim": "设置铁傀儡是否可以游泳",
              "poppy-calms-anger": "当铁傀儡生气时，给予一朵罂粟可使其平静。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            llama: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "join-caravans": "设置为false以禁用羊驼商队功能 (https://minecraft.wiki/w/Llama#Caravans)",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            magma_cube: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "定义使用的公式以计算角色的最大生命值",
                attack_damage: "设定岩浆怪的攻击伤害基础值。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            mooshroom: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            mule: {
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            ocelot: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "spawn-below-sea-level": "设置为true以便此生物在海平面以下生成。",
              "breeeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            panda: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            parrot: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "can-breed": "允许鹦鹉用种子繁殖(无幼鹦鹉，故产生的是成鸟)",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            phantom: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "attacked-by-crystal-range": "水晶扫描幻翼进行攻击的半径。设置为0禁用此功能",
              "attacked-by-crystal-damage": "水晶对幻翼每秒造成的伤害量，值为1.0等于半颗心",
              "orbit-crystal-radius": "幻翼扫描用于环绕运动的水晶半径。值为0时禁用功能",
              "burn-in-light": "幻翼在何种光照等级下燃烧",
              "burn-in-daylight": "幻翼在白天是否燃烧",
              "flames-on-swoop": "设置为 true 使幻翼在俯冲时喷射火焰",
              "ignore-players-with-torch": "幻翼是否会避开手持火把的玩家",
              "allow-griefing": "幻翼火焰是否可以燃烧物品",
              flames: {
                damage: "幻翼被火烧时的伤害",
                "fire-time": "幻翼火焰时间"
              },
              size: {
                min: "自然生成对象的可能最小尺寸",
                max: "自然生成时随机选择的最大大小"
              },
              spawn: {
                "min-sky-darkness": "天空的黑暗程度 (5 表示适合雷暴而不适合普通降雨)",
                "only-above-sea-level": "仅在海平面以上生成玩家",
                "only-with-visible-sky": "仅在玩家上方有可见天空时生成",
                "local-difficulty-chance": "本地难度必须大于0.0和此值之间的随机数值。",
                "per-attempt": {
                  min: "每次生成幻翼时的最小数量",
                  max: "每次尝试生成的最大幻翼数(使用-1则根据世界难度)"
                }
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                attack_damage: "设置幻翼的基础攻击伤害值"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            pig: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "give-saddle-back": "启动该选项时，潜行并右键点击背上有鞍的猪以移除鞍。",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            piglin: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "设为false以阻止猪灵破坏。",
              "portal-spawn-modifier": "允许根据当前世界难度来调整传送门生成猪灵的几率修饰符。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "head-visibility-percent": "调整玩家佩戴对应怪物头颅时怪物检测范围的比例",
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            piglin_brute: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            pillager: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "将此设置为true，以使劫掠无视过生物破坏游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            polar_bear: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breedable-item": "用于吸引/喂养北极熊并使其繁殖的物品",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "若生物始终掉落经验值则设为 true"
            },
            pufferfish: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            rabbit: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "spawn-killer-rabbit-chance": "杀手兔自然生成的概率百分比(0.0-1.0)。",
              "spawn-toast-chance": "名为Toast的兔子自然生成的几率(0.0-1.0)",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "bypass-mob-griefing": "设为true使兔子忽略生物破坏游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            ravager: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "设置为true，使破坏者绕过mob griefing游戏规则",
              "griefable-blocks": "可被劫掠者破坏的方块白名单",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true",
              "avoid-rabbits": "如果该生物应避免兔子，设为true，类似于苦力怕如何避免猫。"
            },
            salmon: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            sheep: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "bypass-mob-griefing": "设置为true以允许羊无视 mob griefing 游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            shulker: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "change-color-with-dye": "允许通过右键染料更改潜影盒颜色",
              "spawn-from-bullet": {
                "base-cahnce": "基础几率。",
                "require-open-lid": "需要潜影贝张开盖子才能从弹丸生成",
                "nearby-range": "检测潜影贝是否在邻近范围内",
                "nearby-equation": "计算从子弹生成潜影贝的方程(附近是周围潜影贝数量)设为空则在附近有潜影贝时总能生成",
                "random-color": "在被子弹生成时，将潜影盒设置为随机颜色"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            silverfish: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "设为true使蠢虫忽略生物破坏游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                movement_speed: "移动速度属性",
                attack_damage: "攻击伤害属性"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            skeleton: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "head-visibility-percent": "调整玩家佩戴对应怪物头颅时怪物检测范围的比例",
              "always-drop-exp": "如果生物应始终掉落经验，则设为true",
              "feed-wither-roses": "用凋零玫瑰右键点击骷髅可将其转换为凋零骷髅，需要多少凋零玫瑰，而0表示禁用功能。",
              "bow-accuracy": "更改骷髅射击的准确度。公式的结果是偏差(扩散)。值越高，射击越不精准。"
            },
            skeleton_horse: {
              ridable: "使该生物可骑乘",
              "can-swim": "骷髅马是否能在水中游泳。设为false则沉到底部(原版默认)",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            slime: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              attributes: {
                max_health: "定义使用的公式以计算角色的最大生命值",
                attack_damage: "设定史莱姆攻击伤害的基础值"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            sniffer: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "breeeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性"
              }
            },
            snow_golem: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "leave-trail-when-ridden": "当被玩家骑乘时，雪人会留下行走轨迹。",
              "pumpkin-can-be-added-back": "是否允许将南瓜重新置于雪人头部",
              "min-shoot-interval-ticks": "射击的最小间隔tick数量。",
              "max-shoot-interval-ticks": "射击的最大间隔刻数",
              "snow-ball-modifier": "雪球的投掷物修饰符值",
              "attack-distance": "雪傀儡的攻击距离",
              "bypass-mob-griefing": "设置为true以允许雪傀儡 bypass 生物破坏游戏规则",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            spider: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            squid: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "immune-to-EAR": "赋予此怪物对EAR(实体激活范围——参阅spigot.yml)免疫能力",
              "water-offset-check": "阻止鱿鱼漂浮于水面",
              "can-fly": "让鱿鱼可以飞，你认真的？",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            stray: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            strider: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "give-saddle-back": "启用此选项时，潜行并右击背着鞍的炽足兽以移除鞍。",
              "breeeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            tadpole: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)"
            },
            trader_llama: {
              ridable: "使该生物可骑乘",
              controllable: "使此生物可用WASD控制。商人驼必须被驯服才能被WASD控制。由于技术上总是有地毯，因而不要求必须有鞍。",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            tropical_fish: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            turtle: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            vex: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            villager: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "bypass-mob-griefing": "设为true以让村民绕过生物破坏游戏规则",
              "can-be-leashed": "允许玩家用拴绳牵引村民(商人除外)。",
              "follow-emerald-blocks": "村民会被绿宝石块诱惑并跟随手持绿宝石的玩家",
              "allow-trading": "设置为false以禁用与村民交易",
              "display-trade-item": "设置为false以阻止村民展示交易物品。",
              lobotomize: {
                enabled: "如果无法移动则使村民失去行动能力(不禁用交易)。",
                "check-interval": "检查村民行为是否失效的刻数间隔。",
                "wait-until-trade-locked": "在村民交易之后才会使其行为失效。"
              },
              "minimum-demand": "地址MC-163962，解决村民需求无限减少的Bug【游戏崩溃漏洞】。Paper通过阻止需求低于零来修复该问题，本选项允许自定义最低需求。",
              "can-breed": "村民是否可以生育",
              "breeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              "clerics-farm-warts": "设为true以允许牧民种植地狱疣",
              "cleric-wart-farmers-thow-warts-at-villagers": "设置为false，以禁止牧师向其他村民投掷地狱疣",
              "spawn-iron-golem": {
                radius: "村庄内的村民在生成更多铁傀儡之前会搜索现有铁傀儡。将值设为0以禁用该功能。",
                limit: "可在设定半径内生成的铁傀儡最大数量"
              },
              "search-radius": {
                "aquire-poi": "村民寻找POI的搜索半径。",
                "nearest-bed-sensor": "村民搜索最近床的范围半径。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "设为true该生物掉落经验"
            },
            vindicator: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              johnny: {
                "spawn-chance": "名为「Johnny」的卫道士生成概率，而非普通卫道士（0.0 - 1.0范围）。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            wandering_trader: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "can-be-leashed": "允许玩家对流浪商人使用拴绳。",
              "allow-trading": "设置为false以禁用与流浪商人的交易。",
              "follow-emerald-blocks": "流浪商人会被绿宝石块诱导并跟随持有者",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            warden: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)"
            },
            witch: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            wither: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "ridable-max-y": "骑乘中此生物可以飞到的最大高度",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "can-ride-vehicles": "设置为true以让凋灵获得乘坐交通工具的能力。",
              "play-spawn-sound": "凋灵生成时全局播放生成音效。",
              "explosion-radius": "凋零投射物攻击的爆炸半径",
              "health-regen-amount": "凋灵的恢复量。",
              "health-regen-delay": "延迟生命恢复的时间。",
              "bypass-mob-griefing": "设为true让凋灵忽略生物破坏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            wither_skeleton: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            wolf: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "milk-cures-rabid-wolves": "设置为false以防止愤怒的狼被牛奶治愈",
              "spawn-rabid-chancs": "狼生成为狂犬的几率(0.0 - 1.0)",
              "default-collar-color": "设定驯服狼的默认项圈颜色。",
              "breeeding-delay-ticks": "等待多少个刻后才能再次繁殖。",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            zoglin: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            zombie: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              jockey: {
                "only-babies": "只有幼崽可以骑鸡。",
                chance: "生成时骑乘鸡的几率(0.0 - 1.0)",
                "try-existing-chickens": "扫描现有鸡以便生成。"
              },
              "aggressive-towards-villager-when-lagging": "设为false以阻止僵尸在延迟情况下对村民的攻击性。",
              "bypass-mob-griefing": "设置为true，使僵尸绕过mob griefing游戏规则",
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                spawn_reinforcements: "该生物生成援军的百分比概率 (0.0 - 1.0)"
              },
              "head-visibility-percent": "调整玩家佩戴对应怪物头颅时怪物检测范围的比例",
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            zombie_horse: {
              ridable: "使该生物可骑乘",
              "can-swim": "僵尸马能否在水中游泳。False会让它们沉到水底(原版默认)",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "spawn-chance": "雷暴期间替代骷髅马生成僵尸马的概率（0.0 - 1.0）",
              attributes: {
                max_health: {
                  min: "最小生命值属性",
                  max: "最大生命值属性"
                },
                jump_strength: {
                  min: "最小跳跃力属性",
                  max: "最大跳跃强度属性。"
                },
                movement_speed: {
                  min: "最小移动速度属性。",
                  max: "最大移动速度属性。"
                }
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            zombie_villager: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              cure: "设为false以阻止僵尸村民被治愈。",
              curing_time: {
                min: "治疗时随机选择的最小刻数",
                max: "随机选择治愈时的最大刻数。"
              },
              jockey: {
                "only-babies": "只有幼崽可以骑鸡。",
                chance: "生成时骑乘鸡的几率(0.0 - 1.0)",
                "try-existing-chickens": "扫描现有鸡以便生成。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                spawn_reinforcements: "该生物生成援军的百分比概率 (0.0 - 1.0)"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            },
            zombified_piglin: {
              ridable: "使该生物可骑乘",
              controllable: "让此生物支持WASD控制",
              "ridable-in-water": "允许在水中骑乘生物(它不会将你弹射出去)",
              "takes-damage-from-water": "设为 true 使得生物因水开始受伤",
              "count-as-player-kill-when-angry": "设置为false以阻止僵尸化猪灵在被激怒但未被玩家杀死时掉落经验",
              jockey: {
                "only-babies": "只有幼崽可以骑鸡。",
                chance: "生成时骑乘鸡的几率(0.0 - 1.0)",
                "try-existing-chickens": "扫描现有鸡以便生成。"
              },
              attributes: {
                max_health: "最大生命值属性",
                scale: "比例属性。",
                spawn_reinforcements: "该生物生成援军的百分比概率 (0.0 - 1.0)"
              },
              "always-drop-exp": "如果生物应始终掉落经验，则设为true"
            }
          }
        },
        "gameplay-mechanics": {
          "always-tame-in-creative": "设置为true以100%驯服生物",
          "animal-breeding-cooldown-seconds": "为不同动物类型设定繁殖冷却时间。",
          armorstand: {
            "step-height": "设置盔甲架的默认步高，便于插件利用其作为车辆而无需跳跃通过方块等",
            "set-name-visible-when-placing-with-custom-name": "显示物体上自定义名称在放置时的可见性",
            "fix-nametags": "命名牌使盔甲架的名字可见",
            "place-with-arms-visible": "放置时使手臂可见",
            "can-movement-tick": "设置为 false 以禁止盔甲架移动",
            "can-move-in-water": "将其设置为false以阻止盔甲架在水中移动",
            "can-move-in-water-over-fence": "设置为false以不允许盔甲架在水中过栅栏"
          },
          arrow: {
            "movement-resets-despawn-counter": "如果设置为false，将阻止箭头无限存活（例如箭从被移除的方块（如活塞头）射出时）。"
          },
          boat: {
            "eject-players-on-land": "设置为true让船在陆地上弹出玩家",
            "do-fall-damage": "设置为false以防止船对玩家造成坠落伤害"
          },
          "clamp-explosion-radius": "设置为 false 以允许给爆炸设置负的爆炸半径",
          "daylight-cycle-ticks": {
            daytime: "设定昼夜循环的完成时间",
            nighttime: "设置夜晚时长的刻数。"
          },
          "disable-drops-on-cramming-death": "实体若因挤压规则死亡则不掉落物品",
          "disable-oxidation-proximity-penalty": "设为真以移除因附近未氧化铜块导致的氧化速率下降。",
          drowning: {
            "air-ticks": "在开始淹死之前可在水下呼吸的时间",
            "ticks-per-damage": "溺水伤害之间的刻数",
            "damage-from-drowning": "溺水时造成的伤害量"
          },
          elytra: {
            "damage-per-second": "飞行中鞘翅每秒受到的耐久损伤。",
            "damage-multiplied-by-speed": "若飞行速度超过设定，则伤害乘以速度。值为0时禁用倍增",
            "kinetic-damage": "玩家撞墙时是否受伤（飞行中）",
            "ignore-unbreaking": "鞘翅是否应忽略耐久附魔",
            "damage-per-boost": {
              firework: "激活烟火助推器时对鞘翅的伤害量",
              trident: "三叉戟激流推进时造成鞘翅多少伤害"
            }
          },
          "entities-can-use-portals": "设为false阻止实体使用传送门",
          "entities-pick-up-loot-bypass-mob-griefing": "可拾取战利品的生物，即使mobGriefing禁用，仍会拾取战利品",
          "entity-blindness-multiplier": "生物受失明药水影响时的失明程度",
          "entity-left-handed-chance": "实体生成为左撇子的概率 (0.0 - 1.0)",
          "entity-lifespan": "默认禁用(0)，实体在消失前存在的tick数。与玩家互动将重置计时器",
          "fireballs-bypass-mob-griefing": "设置为true以允许火球无视生物破坏游戏规则",
          halloween: {
            force: "设置为true以将世界设为万圣节模式。",
            "head-chance": "僵尸或骷髅生成时头戴南瓜灯/雕刻南瓜的概率(0.0 - 1.0)。"
          },
          "impose-teleport-restrictions-on-end-portals": "设置为 true 以限制末地传送门传送，触发 EntityTeleportHinderedEvent 事件，允许因乘客或载具导致传送失败时重试。",
          "impose-teleport-restrictions-on-gateways": "设置为true以对传送门施加传送限制。这会触发一个EntityTeleportHinderedEvent 事件，这样如果传送因为携带乘客或作为载具而失败的话，就有机会重新尝试传送",
          "impose-teleport-restrictions-on-nether-portals": "设置为true以对下界传送门添加传送限制。这将广播EntityTeleportHinderedEvent事件，使传送失败时可以重试，如因有乘客或载具。",
          "infinity-bow": {
            "works-without-arrows": "设为 true 可让无限弓无需箭矢也能使用"
          },
          item: {
            "end-crystal": {
              "place-anywhere": "允许在任何方块上放置末影水晶，而不限于黑曜石和基岩"
            },
            shears: {
              "damage-if-sprinting": "冲刺时持有剪刀会随机伤害玩家(不要拿着剪刀跑!)",
              "ignore-in-water": "如果启用冲刺时受伤功能，是否在水中忽略伤害",
              "ignore-in-lava": "如果启用奔跑时伤害，在熔岩中是否忽略伤害",
              "sprinting-damage": "若启用的话，跑步时给予的伤害量。",
              "defuse-tnt-chance": "右键点击已激活 TNT 的解除几率 (0.0 - 1.0)"
            },
            snowball: {
              extinguish: {
                fire: "投掷的雪球是否应该熄灭火焰",
                candles: "投掷的雪球是否应熄灭蜡烛",
                campfires: "投掷雪球时是否应该熄灭营火"
              }
            },
            shulker_box: {
              "drop-contents-when-destroyed": "破坏潜影盒时其内容是否掉落"
            },
            compass: {
              "holding-shows-bossbar": "是否在持有指南针时通过/指令显示Bossbar"
            },
            glow_berries: {
              "eat-glow-duration": "玩家食用荧光浆果后发光的时间刻数。设置为0以禁用"
            },
            "ender-pearl": {
              damage: "使用末影珍珠传送后受到的伤害量",
              cooldown: "使用末影珍珠后需等待的冷却时间(刻)。",
              "creative-cooldown": "在创造模式中使用末影珍珠后的冷却时间(单位：刻)",
              "endermite-spawn-chance": "末影珍珠传送后生成末地螨的百分比概率 (0.0 - 1.0)"
            },
            immune: {
              explosion: "不受爆炸影响的物品列表",
              fire: "不受火伤害的物品列表",
              lightning: "对闪电免疫的物品列表",
              cactus: "不受仙人掌伤害的物品列表"
            }
          },
          "mending-multiplier": "修补效果，值越高消耗经验越少。(1.0 = 100％)",
          "milk-clears-beneficial-effects": "设置为false，使牛奶仅清除负面状态效果",
          "milk-cures-bad-omen": "允许玩家喝牛奶以治愈厄运状态效果",
          minecart: {
            "max-speed": "控制矿车时的最大速度",
            "place-anywhere": "矿车是否可不依赖铁轨放置",
            "powered-rail": {
              "boost-modifier": "矿车从碰到动力轨道获得的速度提升(不影响熔炉矿车)"
            },
            controllable: {
              enabled: "矿车是否可在未在轨道上时被控制",
              "fall-damage": "设置为true以在矿车中给予玩家摔落伤害。",
              "step-height": "矿车可在不跳跃时攀登的最大步高",
              "hop-boost": "在可控矿车中按下空格键时的跳跃力度",
              "base-speed": "矿车在被控制时的基础速度",
              "block-speed": "各类方块的移动速度覆盖表。"
            }
          },
          "mob-effects": {
            "health-regen-amount": "此效果对实体的影响程度",
            "minimal-health-poison-amount": "此效果对实体的影响程度",
            "poison-degeneration-amount": "此效果对实体的影响程度",
            "wither-degeneration-amount": "此效果对实体的影响程度",
            "hunger-exhaustion-amount": "此效果对实体的影响程度",
            "saturation-regen-amount": "此效果对实体的影响程度"
          },
          "mob-last-hurt-by-player-time": "允许您更改生物在受到玩家攻击后计为玩家击杀所需的刻数",
          "mob-spawning": {
            "village-cats": "设置为 true 以在此选项关联的世界中生成",
            "raid-patrols:": "设置为 true 以在此选项关联的世界中生成",
            phantoms: "设置为 true 以在此选项关联的世界中生成",
            "wandering-traders": "设置为 true 以在此选项关联的世界中生成",
            "village-sieges": "设置为 true 以在此选项关联的世界中生成",
            "ignore-creative-players": "是否忽略创造模式玩家在生成生物时的存在。"
          },
          "mobs-ignore-rails": "设置为true以允许怪物在铁轨上行走",
          "note-block-ignore-above": "设置为 true 以确保音符盒在上方被遮挡时继续发声",
          "persistent-droppable-entity-display-names": "设置为true以保持实体的显示名称和描述在被破坏后仍存在(例如命名的盔甲架保留其名称)",
          "persistent-tileentity-display-name": "设为false以禁用实体显示名称在破坏后保留(例如，命名的自定义玩家头颅停止保留其名称)。",
          "persistent-tileentity-lore": "设置true以保持破坏后自定义物品的描述(例如，玩家头像)",
          player: {
            "exp-pickup-delay-ticks": "玩家拾取经验球的延迟时间",
            "shift-right-click-repairs-mending-points": "从玩家的经验值中消耗经验，以修复玩家物品栏中附有经验修补的物品。",
            "spawn-invulnerable-ticks": "允许控制玩家首次生成于世界时的无敌时长。",
            "invulnerable-while-accepting-resource-pack": "玩家下载资源包期间无敌设定。",
            "teleport-if-outside-border": "若玩家越过世界边界，将被传送回出生点。",
            "teleport-on-nether-ceiling-damage": "如果你在下界天花板顶部受伤，将传送回出生点",
            "allow-void-trading": "允许通过末地折跃门漏洞连续与村民交易。",
            "totem-of-undying-works-in-inventory": "允许不死图腾在物品栏的任何位置生效，而不仅限于副手。",
            "ridable-in-water": "允许生物或玩家在另一名玩家于水中时骑乘",
            "fix-stuck-in-portal": "若卡在传送门中，玩家再前往任意其他方块将重置传送门冷却，容许再次传送。",
            "one-punch-in-creative": "如果玩家在创造模式中空手击中实体，实体立即死亡。",
            "sleep-ignore-nearby-mobs": "设置为 true 以允许即使在附近有怪物也能入睡",
            "can-skip-night": "设置为 false 以禁止玩家通过睡觉跳过夜晚",
            "critical-damage-multiplier": "临界攻击对基础伤害的增益百分比",
            "burp-when-full": "在玩家通过吃东西完全填满饥饿值后播放打嗝声",
            "burp-delay": "延迟声音播放的tick数；需要启用满腹打嗝选项",
            "curse-of-binding": {
              "remove-with-weakness": "当有虚弱效果时允许移除绑定诅咒装备"
            },
            "idle-timeout": {
              "kick-if-idle": "如玩家闲置则断开玩家连接(参见server.properties文件中的player-idle-timeout时间)",
              "tick-nearby-entities": "当玩家AFK时，实体是否正常计时。若为false，需至少一位非AFK玩家。",
              "mobs-target": "怪物是否应该攻击附近的挂机玩家",
              "count-as-sleeping": "挂机玩家是否计入睡眠人数?(允许活跃玩家通过睡觉跳过夜晚，即使挂机玩家不在床上)",
              "update-tab-list": "AFK玩家的名字是否在标签列表中更新(名字前标注[AFK])"
            },
            "exp-dropped-on-death": {
              equation: "死亡时掉落多少经验。可用NMS变量是expLevel、expTotal和exp。",
              maximum: "死亡时掉落的最大经验值"
            },
            "netherite-fire-resistance": {
              duration: "设定火焰抗性的持续时长，0 为禁用",
              amplifier: "设置抗火效果的放大倍数",
              ambient: "设为true以使粒子效果在屏幕上不那么显眼。",
              "show-particles": "将抗火药水效果的粒子显示设置为true",
              "show-icon": "设置为false以不显示耐火效果的图标"
            },
            "projectile-damage": {
              snowball: "设置雪球造成的伤害值(-1对烈焰人造成3点伤害，对其它默认为0)"
            }
          },
          "projectile-offset": {
            bow: "弓的投射物偏移",
            crossbow: "弩的投掷物偏移值",
            egg: "鸡蛋的投射物偏移量",
            "ender-pearl": "末影珍珠投掷的偏移量",
            "throwable-potion": "投掷药水的偏移值",
            trident: "三叉戟的弹道偏移。",
            snowball: "雪球的弹道偏移"
          },
          "projectiles-bypass-mob-griefing": "设为true让投射物忽略生物破坏游戏规则",
          "raid-cooldown-seconds": "发起下一次袭击前的等待时间",
          "rain-stops-after-sleep": "设置为 false 以便雨在玩家睡觉后继续",
          "shovel-turns-block-to-grass-path": "用铁锹右击即可转变为草径的方块列表。",
          "silk-touch": {
            enabled: "使您可以使用带有精准采集附魔的工具来开采刷怪笼",
            "minimal-level": "拾取被开采刷怪笼所需的最低精准采集附魔等级",
            tools: "列出可以用精准采集工具挖掘刷怪笼的白名单工具。",
            "spawner-name": "刷怪笼的名称",
            "spawner-lore": "刷怪笼的说明"
          },
          "thunder-stops-after-sleep": "设置为 false 保持雷暴在玩家睡眠后持续",
          "tick-fluids": "设置为false以阻止流体更新。",
          "trident-loyalty-void-return-height": "具有忠诚属性的三叉戟在何种虚空高度返回投掷者。值为0.0或更高禁用此特性。",
          "use-better-mending": "设为true让经验修补附魔优先修复最受损装备"
        },
        "ridable-settings": {
          "babies-are-ridable": "设置为false以阻止幼崽可被骑乘。",
          "untamed-tamables-are-ridable": "设为 false 阻止未驯服生物被骑乘",
          "use-dismounts-underwater-tag": "设置为 false 以使用 <mob>.ridable-in-water 选项而非 DISMOUNTS_UNDERWATER 标签",
          "use-night-vision": "设为true以在骑乘时给予骑乘者夜视"
        }
      }
    }
  },
  "paper/paper-global.yml": {
    desc: "此配置文件为 paper 类或其他衍生类服务端常见的配置文件，他拓展了 spigot 配置文件上的不足之处。",
    config: {
      _version: "配置文件版本，一般情况下不要修改，修改后可能影响服务器正常运行",
      "block-updates": {
        "disable-chorus-plant-updates": "禁用唱片植物更新",
        "disable-mushroom-block-updates": "禁用蘑菇方块更新",
        "disable-noteblock-updates": "禁用音符盒更新",
        "disable-tripwire-updates": "禁用绊线更新"
      },
      "chunk-loading-advanced": {
        "auto-config-send-distance": "自动配置发送距离",
        "player-max-concurrent-chunk-generates": "玩家最大同时生成区块数",
        "player-max-concurrent-chunk-loads": "玩家最大同时加载区块数"
      },
      "chunk-loading-basic": {
        "player-max-chunk-generate-rate": "玩家最大区块生成速率",
        "player-max-chunk-load-rate": "玩家最大区块加载速率",
        "player-max-chunk-send-rate": "玩家最大区块发送速率"
      },
      "chunk-system": {
        "gen-parallelism": "生成并行度",
        "io-threads": "IO线程数",
        "worker-threads": "工作线程数"
      },
      collisions: {
        "enable-player-collisions": "启用玩家碰撞",
        "send-full-pos-for-hard-colliding-entities": "对于硬碰撞实体发送完整位置信息"
      },
      commands: {
        "fix-target-selector-tag-completion": "修复目标选择器标签补全",
        "suggest-player-names-when-null-tab-completions": "在Tab键补全为空时建议玩家名",
        "time-command-affects-all-worlds": "时间命令是否影响所有世界"
      },
      console: {
        "enable-brigadier-completions": "启用Brigadier命令补全",
        "enable-brigadier-highlighting": "启用Brigadier语法高亮",
        "has-all-permissions": "是否拥有所有权限"
      },
      "item-validation": {
        book: {
          author: "书籍作者ID",
          page: "书籍页数ID",
          title: "书籍标题ID"
        },
        "book-size": {
          "page-max": "书籍最大页数",
          "total-multiplier": "书籍总体积乘数"
        },
        "display-name": "物品显示名称ID",
        "lore-line": "物品描述行数ID",
        "resolve-selectors-in-books": "解析书籍中的选择器"
      },
      logging: {
        "deobfuscate-stacktraces": "反混淆堆栈跟踪信息"
      },
      messages: {
        kick: {
          "authentication-servers-down": "认证服务器不可用提示",
          "connection-throttle": "连接限速提示",
          "flying-player": "飞行玩家踢出提示",
          "flying-vehicle": "飞行载具踢出提示"
        },
        "no-permission": "无权限执行命令提示",
        "use-display-name-in-quit-message": "退出消息中使用显示名称"
      },
      misc: {
        "chat-threads": {
          "chat-executor-core-size": "聊天执行核心线程数",
          "chat-executor-max-size": "聊天执行最大线程数"
        },
        "compression-level": "压缩等级",
        "fix-entity-position-desync": "修复实体位置不同步问题",
        "load-permissions-yml-before-plugins": "在插件之前加载permissions.yml",
        "max-joins-per-tick": "每tick最大连接数",
        "region-file-cache-size": "区块文件缓存大小",
        "strict-advancement-dimension-check": "严格检查维度的进度",
        "use-alternative-luck-formula": "使用替代的Luck计算公式",
        "use-dimension-type-for-custom-spawners": "自定义刷怪笼是否使用维度类型"
      },
      "packet-limiter": {
        "all-packets": {
          action: "所有数据包处理方式",
          interval: "数据包处理时间间隔",
          "max-packet-rate": "最大数据包处理速率"
        },
        "kick-message": "超出数据包处理速率的踢出消息",
        overrides: {
          ServerboundPlaceRecipePacket: {
            action: "PlaceRecipePacket数据包处理方式",
            interval: "PlaceRecipePacket数据包处理时间间隔",
            "max-packet-rate": "PlaceRecipePacket最大数据包处理速率"
          }
        }
      },
      "player-auto-save": {
        "max-per-tick": "每tick最大玩家自动保存数",
        rate: "玩家自动保存速率"
      },
      proxies: {
        "bungee-cord": {
          "online-mode": "BungeeCord是否启用在线模式"
        },
        "proxy-protocol": "是否启用代理协议",
        velocity: {
          enabled: "Velocity是否启用",
          "online-mode": "Velocity是否启用在线模式",
          secret: "Velocity代理密钥"
        }
      },
      scoreboards: {
        "save-empty-scoreboard-teams": "保存空记分板队伍",
        "track-plugin-scoreboards": "跟踪插件记分板"
      },
      "spam-limiter": {
        "incoming-packet-threshold": "入站数据包阈值",
        "recipe-spam-increment": "合成表滥用增量",
        "recipe-spam-limit": "合成表滥用上限",
        "tab-spam-increment": "Tab键滥用增量",
        "tab-spam-limit": "Tab键滥用上限"
      },
      timings: {
        enabled: "是否启用Timings",
        "hidden-config-entries": "隐藏的配置项",
        "history-interval": "历史记录间隔",
        "history-length": "历史记录长度",
        "server-name": "服务器名称",
        "server-name-privacy": "服务器名称隐私设置",
        url: "Timings报告URL",
        verbose: "Timings详细输出"
      },
      "unsupported-settings": {
        "allow-grindstone-overstacking": "允许磨砂机超出堆叠上限",
        "allow-headless-pistons": "允许无头活塞",
        "allow-permanent-block-break-exploits": "允许永久方块破坏漏洞",
        "allow-piston-duplication": "允许活塞复制",
        "compression-format": "压缩格式",
        "perform-username-validation": "执行用户名验证"
      },
      watchdog: {
        "early-warning-delay": "预警延迟",
        "early-warning-every": "每隔多少时间发出一次预警"
      }
    }
  },
  "paper/paper-world-defaults.yml": {
    desc: "PaperSpigot 服务端软件全局配置文件，能够进一步的配置高级参数以及更具体化的游戏设置，对整体性能有极大的决定效果",
    config: {
      _version: "配置文件版本，一般情况下不要修改，修改后可能影响服务器正常运行",
      anticheat: {
        "anti-xray": {
          enabled: "启用反透视功能",
          "engine-mode": "反透视引擎模式",
          "hidden-blocks": "反透视隐藏方块列表",
          "lava-obscures": "岩浆遮挡视线",
          "max-block-height": "最大方块高度",
          "replacement-blocks": "替换方块列表",
          "update-radius": "更新半径",
          "use-permission": "使用权限控制"
        },
        obfuscation: {
          items: {
            "hide-durability": "隐藏耐久度",
            "hide-itemmeta": "隐藏物品元数据",
            "hide-itemmeta-with-visual-effects": "隐藏带视觉效果的物品元数据"
          }
        }
      },
      chunks: {
        "auto-save-interval": "自动保存间隔",
        "delay-chunk-unloads-by": "延迟区块卸载时间",
        "entity-per-chunk-save-limit": "每区块实体保存数量限制",
        "fixed-chunk-inhabited-time": "固定区块居住时间",
        "flush-regions-on-save": "保存时刷新区域",
        "max-auto-save-chunks-per-tick": "每tick最大自动保存区块数",
        "prevent-moving-into-unloaded-chunks": "阻止移动到未加载的区块"
      },
      collisions: {
        "allow-player-cramming-damage": "允许玩家拥挤伤害",
        "allow-vehicle-collisions": "允许载具碰撞",
        "fix-climbing-bypassing-cramming-rule": "修复攀爬规则绕过拥挤限制",
        "max-entity-collisions": "最大实体碰撞数",
        "only-players-collide": "仅玩家碰撞"
      },
      entities: {
        "armor-stands": {
          "do-collision-entity-lookups": "盔甲架碰撞实体查找",
          tick: "盔甲架刻"
        },
        behavior: {
          "allow-spider-world-border-climbing": "允许蜘蛛越过世界边界",
          "baby-zombie-movement-modifier": "小僵尸移动修正",
          "disable-chest-cat-detection": "禁用箱子上的猫检测",
          "disable-creeper-lingering-effect": "禁用爬行者残留效果",
          "disable-player-crits": "禁用玩家暴击",
          behavior: {
            "door-breaking-difficulty": {
              husk: "尸壳在什么难度下会破门",
              vindicator: "恶魂在什么难度下会破门",
              zombie: "僵尸在什么难度下会破门",
              zombie_villager: "僵尸村民在什么难度下会破门",
              zombified_piglin: "僵尸猪灵在什么难度下会破门"
            },
            "ender-dragons-death-always-places-dragon-egg": "末影龙死亡总是生成龙蛋",
            "experience-merge-max-value": "经验合并最大值",
            "mobs-can-always-pick-up-loot": {
              skeletons: "骷髅",
              zombies: "僵尸"
            },
            "nerf-pigmen-from-nether-portals": "通过下界传送门限制僵尸猪灵",
            "parrots-are-unaffected-by-player-movement": "鹦鹉不受玩家移动影响",
            "phantoms-do-not-spawn-on-creative-players": "创造模式玩家不受幻翼袭击",
            "phantoms-only-attack-insomniacs": "幻翼仅攻击失眠者",
            "phantoms-spawn-attempt-max-seconds": "幻翼产生最大秒数",
            "phantoms-spawn-attempt-min-seconds": "幻翼产生最小秒数",
            "piglins-guard-chests": "猪灵守卫箱子",
            "pillager-patrols": {
              disable: "是否禁用掠夺者",
              "spawn-chance": "生成几率",
              "spawn-delay": {
                "per-player": "生成延迟-每玩家",
                ticks: "生成延迟-刻"
              },
              start: {
                day: "开始时间-天",
                "per-player": "开始-每玩家"
              }
            },
            "player-insomnia-start-ticks": "玩家失眠开始刻数",
            "should-remove-dragon": "是否移除末影龙",
            "spawner-nerfed-mobs-should-jump": "受限制刷怪笼的生物是否跳跃",
            "zombie-villager-infection-chance": "僵尸村民感染几率",
            "zombies-target-turtle-eggs": "僵尸是否攻击海龟蛋",
            entities: {
              "armor-stands": {
                "do-collision-entity-lookups": "装甲架碰撞实体查询",
                tick: "刻"
              },
              behavior: {
                "allow-spider-world-border-climbing": "允许蜘蛛越过世界边界攀爬",
                "baby-zombie-movement-modifier": "婴儿僵尸移动调整",
                "disable-chest-cat-detection": "禁用箱子猫检测",
                "disable-creeper-lingering-effect": "禁用爬行者持续效果",
                "disable-player-crits": "禁用玩家暴击"
              },
              "entities-target-with-follow-range": "实体根据跟随范围选择目标",
              markers: {
                tick: "刻"
              },
              "mob-effects": {
                "immune-to-wither-effect": {
                  wither: "凋零",
                  "wither-skeleton": "凋零骷髅"
                },
                "spiders-immune-to-poison-effect": "蜘蛛免疫中毒效果",
                "undead-immune-to-certain-effects": "不死生物免疫特定效果"
              },
              sniffer: {
                "boosted-hatch-time": "提升孵化时间",
                "hatch-time": "孵化时间"
              },
              spawning: {
                "all-chunks-are-slime-chunks": "所有区块都是史莱姆区块",
                "alt-item-despawn-rate": {
                  enabled: "启用",
                  items: {
                    cobblestone: "圆石"
                  }
                },
                "count-all-mobs-for-spawning": "计算所有生物用于生成",
                "creative-arrow-despawn-rate": "创造模式箭矢消失速率",
                "despawn-ranges": {
                  ambient: {
                    hard: "困难",
                    soft: "简单"
                  },
                  axolotls: {
                    hard: "困难",
                    soft: "简单"
                  },
                  creature: {
                    hard: "困难",
                    soft: "简单"
                  }
                }
              },
              "tracking-range-y": {
                animal: "动物",
                display: "显示",
                enabled: "启用",
                misc: "通用型卡片",
                monster: "怪物",
                other: "通用型卡片",
                player: "玩家"
              }
            }
          }
        },
        "entities-target-with-follow-range": "跟随范围内的实体是否被目标选择器选中"
      },
      environment: {
        "disable-explosion-knockback": "禁用爆炸后退效果",
        "disable-ice-and-snow": "禁用冰雪效果",
        "disable-teleportation-suffocation-check": "禁用传送窒息检查"
      },
      scoreboards: {
        "allow-non-player-entities-on-scoreboards": "允许非玩家实体在记分板上",
        "use-vanilla-world-scoreboard-name-coloring": "使用原版世界记分板名称颜色"
      },
      spawn: {
        "allow-using-signs-inside-spawn-protection": "允许在重生保护区域内使用告示牌",
        "keep-spawn-loaded": "保持重生点加载",
        "keep-spawn-loaded-range": "重生点加载范围"
      },
      "tick-rates": {
        behavior: {
          villager: {
            validatenearbypoi: "村民附近POI验证时间"
          }
        }
      },
      "unsupported-settings": {
        "fix-invulnerable-end-crystal-exploit": "修复无敌末影水晶漏洞"
      }
    }
  },
  "pufferfish/pufferfish.yml": {
    desc: "Pufferfish 配置文件，允许对Paper服务器进行细化配置。",
    config: {
      info: {
        version: "配置版本"
      },
      "sentry-dsn": "用于改进错误日志的Sentry DSN，留空以禁用",
      projectile: {
        "max-loads-per-tick": "控制每个tick中允许投射物同步加载的最大区块数。",
        "max-loads-per-projectile": "控制抛射物在生命周期内可加载的最大区块数，超过后自动移除。"
      },
      misc: {
        "disable-method-profiler": "禁用方法分析器。"
      },
      flare: {
        url: "设置用于角色档案的服务器。"
      },
      "enable-async-mob-spawning": "是否启用异步生物生成。",
      "tps-catchup": "若设置为true，服务器将在延迟高峰后加速运行",
      "inactive-goal-selector-throttle": "在实体不活动tick中限制AI目标选择器。",
      "enable-books": "书本是否可以被玩家书写和编辑",
      "allow-end-crystal-respawn": "允许末影水晶复活末影龙。",
      dab: {
        enabled: "提升实体在远离玩家时的AI表现",
        "start-distance": "此值决定何时开始对一个与玩家定距远的实体产生DEAR影响。",
        "max-tick-freq": "该值定义了最远实体进行路径搜索和行为更新的刻数间隔。",
        "activation-dist-mod": "此参数定义距离对实体刻频率的影响程度。",
        "blacklisted-entities": "忽略激活的实体列表"
      },
      "web-services": {
        token: "Web服务令牌"
      },
      "enable-suffocation-optimization": "优化窒息检查，通过选择性跳过使其保持原版体验。大多数服务器应保持该设置启用，但不希望偏离原版行为的可以调整。"
    }
  },
  "mohist/mohist.yml": {
    desc: "mohist.yml 服务端配置文件",
    config: {
      mohist: {
        lang: "语言",
        check_update: "检查更新",
        libraries: {
          check: "检查 libraries",
          downloadsource: "libraries 下载源"
        },
        "installation-finished": "是否安装完成"
      }
    }
  },
  "velocity/velocity.toml": {
    desc: "Velocity 群组服务端的重要配置文件，可以进行分布式管理，节点控制等，但此配置文件较为复杂，此处仅供简单的配置和操作",
    config: {
      "config-version": "配置版本。请不要更改这个",
      bind: "代理应绑定到哪个端口？默认情况下，我们将绑定到端口25577上的所有地址。",
      motd: "应该是MOTD是什么？当玩家将您的服务器添加到服务器列表时，将显示此信息。仅接受MiniMessage格式。",
      "show-max-players": "最大玩家数应该显示什么？（Velocity不支持在线玩家数上限。）",
      "online-mode": "我们是否应该使用MojangAPI对玩家进行身份验证？默认情况下，此选项打开。",
      "force-key-authentication": "代理是否应强制实施新的公钥安全标准？默认情况下，此选项打开。",
      "prevent-client-proxy-connections": "如果此代理发送的客户端的ISP/AS与Mojang的身份验证服务器发送的不同，将踢出玩家。",
      "player-info-forwarding-mode": "我们是否应将IP地址和其他数据转发到后端服务器？",
      "forwarding-secret-file": "如果您使用modern或BungeeGuard IP转发，请在此处配置包含唯一密钥的文件。",
      "announce-forge": "是否宣布您的服务器是否支持Forge。",
      "kick-existing-players": "如果启用（默认为false）并且代理处于在线模式，则Velocity将踢出任何现有的在线玩家，如果尝试进行重复连接。",
      "ping-passthrough": "应该将服务器列表ping请求传递到后端服务器吗？",
      "enable-player-address-logging": "如果未启用（默认为true），则在日志中玩家的IP地址将被替换为<ip address withheld>。",
      servers: "在此处配置您的服务器。每个键表示服务器的名称，值表示要连接的服务器的IP地址。",
      try: "在玩家登录或被服务器踢出时，应尝试哪些服务器的顺序。",
      "forced-hosts": "在此处配置您的强制主机。",
      advanced: "高级选项",
      "compression-threshold": "在我们压缩它之前，Minecraft数据包的大小必须是多大。将其设置为零将压缩所有数据包，将其设置为-1将完全禁用压缩。",
      "compression-level": "应该执行多少压缩（从0-9）。默认值为-1，使用默认级别6。",
      "login-ratelimit": "在最后一次连接后，客户端允许多快连接？默认情况下，这是三秒。通过将其设置为0来禁用此功能。",
      "connection-timeout": "在此处为连接超时指定自定义超时。默认值为五秒。",
      "read-timeout": "在此处为连接指定读取超时。默认值为30秒。",
      "haproxy-protocol": "启用与HAProxy的PROXY协议的兼容性。如果您不知道这是用来做什么的，请不要启用它。",
      "tcp-fast-open": "在代理上启用TCP快速打开支持。要求代理在Linux上运行。",
      "bungee-plugin-message-channel": "在Velocity上启用BungeeCord插件消息通道支持。",
      "show-ping-requests": "显示来自客户端的ping请求。",
      "failover-on-unexpected-server-disconnect": "默认情况下，Velocity将尝试优雅地处理用户对服务器的连接意外丢失，而不是断开连接。",
      "announce-proxy-commands": "声明1.13+客户端的代理命令。",
      "log-command-executions": "启用命令的日志记录。",
      "log-player-connections": "启用玩家连接的日志记录。",
      query: "查询",
      enabled: "是否启用响应GameSpy 4查询响应。",
      port: "如果查询已启用，查询协议应监听的端口是多少？",
      map: "报告给查询服务的地图名称。",
      "show-plugins": "默认情况下，查询响应中是否应显示插件。"
    }
  },
  "geyser/config.yml": {
    desc: "Geyser 独立版服务端软件配置文件，拥有基本的服务器参数设定（如端口，最大玩家数等）并且也可以设定服务端细节参数（区块缓存，线程数等）",
    config: {
      bedrock: {
        port: "监听端口",
        "clone-remote-port": "使用与 Java 版相同的端口",
        motd1: "服务器的 MOTD。如果“passthrough-motd”设置为true，则无关紧要",
        motd2: "第二行 MOTD",
        "server-name": "将发送到JAVA客户端的服务器名称。这在暂停菜单和设置菜单中都可见。",
        "compression-level": "压缩到基岩版客户端的网络流量。数字越高，CPU使用量越大，但使用的带宽越小。-1或9以下没有任何影响。设置为-1以禁用。",
        "enable-proxy-protocol": "是否为客户端启用PROXY协议。除非在Geyser实例前面运行UDP反向代理，否则您不希望启用此功能。"
      },

      remote: {
        address: "Java服务器的IP地址",
        port: "Java服务器的端口",
        "auth-type": "服务器身份验证类型。可以是offline、online或floodgate。",
        "allow-password-authentication": "通过Geyser允许基于密码的身份验证方法。仅在在线模式下有用。",
        "use-proxy-protocol": "连接到服务器时是否启用PROXY协议。",
        "forward-hostname": "将基岩版客户端用于连接到Java服务器的主机名转发"
      },

      "floodgate-key-file": "Floodgate使用加密以确保从授权源使用。这应该指向Floodgate生成的公钥（BungeeCord、Spigot或Velocity）",
      "saved-user-logins": "仅对在线模式身份验证类型。保存应在登录后保存其Java帐户的基岩版玩家列表。",
      "pending-authentication-timeout": "在用户授权Geyser访问其Microsoft帐户时等待的秒数。",
      "command-suggestions": "在第一次打开命令提示符时，基岩版客户端可能会冻结。禁用此功能将阻止发送命令建议并解决基岩版客户端的冻结。",
      "passthrough-motd": "转发远程服务器的MOTD到基岩版玩家。",
      "passthrough-protocol-name": "转发服务器协议名称（例如BungeeCord [X.X]，Paper 1.X）。",
      "passthrough-player-counts": "转发远程服务器的玩家计数和最大玩家数到基岩版玩家。",
      "legacy-ping-passthrough": "启用LEGACY ping passthrough。除非您的MOTD或玩家计数未正确显示，否则无需启用此选项。",
      "ping-passthrough-interval": "以秒为单位的ping远程服务器的间隔。",
      "forward-player-ping": "是否将玩家ping转发到服务器。启用此选项将允许基岩版玩家具有更准确的ping，但也可能导致玩家更容易超时。",
      "max-players": "最大连接玩家数。",
      "debug-mode": "是否通过控制台发送调试消息。",
      "allow-third-party-capes": "允许第三方披风可见。",
      "allow-third-party-ears": "允许第三方deadmau5耳朵可见。",
      "show-cooldown": "是否发送虚假的冷却指示。",
      "show-coordinates": "控制是否向玩家显示坐标。",
      "disable-bedrock-scaffolding": "是否阻止基岩版玩家执行脚手架式搭桥。",
      "emote-offhand-workaround": "执行任何表情时，是否将副手和主手物品互换。",
      "default-locale": "如果我们没有客户端请求的语言，则使用的默认语言。",
      "cache-images": "指定将图像缓存到磁盘以节省从互联网下载它们的时间的秒数。0表示禁用。",
      "allow-custom-skulls": "允许显示自定义头颅。",
      "max-visible-custom-skulls": "每个玩家显示的最大自定义头颅数。",
      "custom-skull-render-distance": "在玩家周围以块为单位显示自定义头颅的半径。",
      "add-non-bedrock-items": "是否添加在基岩版中本来不存在的任何物品和方块。",
      "above-bedrock-nether-building": "通过将Nether维度ID更改为End ID来解决基岩版无法在Y坐标127以上方建筑的问题。",
      "force-resource-packs": "是否强制客户端加载所有资源包。",
      "xbox-achievements-enabled": "是否启用Xbox成就。",
      "log-player-ip-addresses": "服务器是否记录玩家的IP地址。",
      "notify-on-new-bedrock-update": "是否提醒控制台和操作员有新的 Geyser 版本支持 Bedrock 版本而此 Geyser 版本不支持的 Bedrock 版本",
      "unusable-space-block": "在基岩版玩家库存中标记不可用插槽的物品。",

      metrics: {
        enabled: "是否向 Geyser 上报匿名数据",
        uuid: "此服务器的 UUID ，请勿修改"
      },
      "scoreboard-packet-threshold": "更新积分板的阈值，每秒多少个Scoreboard数据包。",
      "enable-proxy-connections": "允许来自ProxyPass和Waterdog的连接。",
      mtu: "互联网支持的最大MTU为1492，但可能会导致数据包分段问题。",
      "use-direct-connection": "是否连接到Java服务器而无需创建TCP连接。",
      "disable-compression": "是否尝试为基岩版玩家禁用压缩。",
      "config-version": "配置文件版本，修改后可能导致不可预测的问题。建议不要修改此项。"
    }
  },
  "forge/fml.toml": {
    desc: "Forge 服务端的配置文件",
    config: {
      earlyWindowHeight: "初始窗口高度",
      versionCheck: "启用 NeoForge 全局版本检查",
      earlyWindowControl: "是否控制窗口。禁用此选项将停用新的 GL 特性，可能影响依赖这些特性的模组。",
      earlyWindowFBScale: "初始窗口帧缓冲缩放比例",
      earlyWindowProvider: "初始窗口提供程序",
      earlyWindowWidth: "初始窗口宽度",
      earlyWindowMaximized: "初始窗口最大化启动",
      defaultConfigPath: "服务端默认配置文件路径",
      disableOptimizedDFU: "禁用客户端优化的 DFU（已默认在服务端禁用）",
      earlyWindowSkipGLVersions: "跳过特定 GL 版本（可能修复显卡驱动问题）",
      maxThreads: "早期初始化并行最大线程数（-1 基于处理器核心数）",
      earlyWindowSquir: "Squir?",
      disableConfigWatcher: "禁用文件监视器（用于自动更新配置文件修改）"
    }
  },
  "neoforge/neoforge-server.toml": {
    desc: "NeoForge 服务端的服务器配置文件",
    config: {
      removeErroringBlockEntities: "设为 true 以移除在更新方法中抛出错误的方块实体（而不是关闭服务器并生成崩溃日志）。​警告：此操作可能破坏所有数据，请谨慎使用，开发者不对由此造成的损失承担责任。​",
      removeErroringEntities: "设为 true 以移除在更新方法中抛出错误的实体（注：不包含方块实体）。​警告：此操作可能破坏所有数据，请谨慎使用，开发者不对由此造成的损失承担责任。​",
      fullBoundingBoxLadders: "设为 true 以检查整个实体的碰撞边界是否包含梯子（而非仅检查所在方块）。默认 false 保持原版机制",
      permissionHandler: "服务端权限处理器（未注册时默认使用 neoforge:default_handler）",
      advertiseDedicatedServerToLan: "设为 true 以在局域网广播服务端（自动显示在多人游戏界面）"
    }
  },
  "neoforge/neoforge-common.toml": {
    desc: "NeoForge 服务端的通用配置文件",
    config: {
      logUntranslatedItemTagWarnings: "开发者选项：记录未翻译的模组物品标签（格式 tag.item.<namespace>.<path>）。默认值：SILENCED，允许值：SILENCED, DEV_SHORT, DEV_VERBOSE, PROD_SHORT, PROD_VERBOSE",
      logLegacyTagWarnings: "开发者选项：记录使用 'forge' 命名空间的模组标签。默认值：DEV_SHORT，允许值：SILENCED, DEV_SHORT, DEV_VERBOSE, PROD_SHORT, PROD_VERBOSE",
      attributeAdvancedTooltipDebugInfo: "设为 true 以在高级提示中显示物品属性调试信息"
    }
  },
  //   "mcdr/permission.yml": {},
  //   "mcdr/config.yml": {},
  "tshock/config.json": {
    desc: "此配置文件为 Tshock 服务端常见的配置文件。",
    config: {
      Settings: {
        ServerPassword: "加入服务器所需的密码",
        ServerPort: "服务器端口",
        MaxSlots: "最大同时连接数。如果你想让玩家被踢出“服务器已满”的设定，请将其设置为你设置的最大玩家数，然后将泰拉瑞亚的最大玩家设置为2个或以上",
        ReservedSlots: "预留位。超过最大服务器人数的玩家可以加入的预留位置数",
        ServerName: "服务器名称。如果 UseServerName 为 true，则在会话期间替换世界名称",
        UseServerName: "是否使用 ServerName 代替世界名称",
        LogPath: "日志路径",
        DebugLogs: "启用调试日志",
        DisableLoginBeforeJoin: "阻止用户在完成连接之前登录",
        IgnoreChestStacksOnLoad: "允许箱子中物品的堆叠在世界加载期间超出堆叠限制",
        WorldTileProvider: "",
        AutoSave: "自动保存",
        AnnounceSave: "保存时是否发出公告",
        ShowBackupAutosaveMessages: "显示备份自动保存消息",
        BackupInterval: "备份之间的间隔（以分钟为单位）。备份存储在 tshock/backups 文件夹中",
        BackupKeepFor: "备份的保留时间（以分钟为单位）",
        SaveWorldOnCrash: "如果服务器因未经处理的异常而崩溃，是否保存世界",
        SaveWorldOnLastPlayerExit: "在最后一个玩家断开连接时保存世界",
        InvasionMultiplier: "入侵事件的大小",
        DefaultMaximumSpawns: "每波生成的默认最大生物数。越高意味着那一波中的生物更多",
        DefaultSpawnRate: "波之间的延迟。值越低，生物越多",
        InfiniteInvasion: "启用永无止境的入侵事件",
        PvPMode: "设置 PvP 模式。有效类型为：“normal”、“always”和“disabled”",
        SpawnProtection: "防止默认方块生成在生成保护半径内",
        SpawnProtectionRadius: "生成保护半径",
        RangeChecks: "根据玩家与其放置方块之间的距离启用或禁用反作弊范围检查",
        HardcoreOnly: "仅允许 hardcore 玩家连接",
        MediumcoreOnly: "阻止 softcore 玩家连接",
        SoftcoreOnly: "阻止 non-softcore 玩家连接",
        DisableBuild: "禁用放置、移动方块",
        DisableHardmode: "禁用困难模式",
        DisableDungeonGuardian: "防止地牢守卫在将玩家送往其出生点时生成",
        DisableClownBombs: "禁用小丑炸弹生成",
        DisableSnowBalls: "禁用雪球生成",
        DisableTombstones: "禁用玩家死亡时掉落墓碑",
        DisablePrimeBombs: "禁用 PrimeBombs",
        ForceTime: "强制世界时间为正常、白天或黑夜",
        DisableInvisPvP: "禁用隐身药水的效果",
        MaxRangeForDisabled: "禁止玩家可以移动的最大距离（以方块为单位）",
        RegionProtectChests: "区域保护是否应适用于箱子",
        RegionProtectGemLocks: "区域保护是否适用于钻石宝石锁",
        IgnoreProjUpdate: "跳过检查玩家能否更新投射物",
        IgnoreProjKill: "忽略检查玩家是否“可以”杀死射弹",
        AllowCutTilesAndBreakables: "允许玩家打破无法建造的临时方块（草、花盆等）",
        AllowIce: "允许玩家在无法建造的地方放置冰",
        AllowCrimsonCreep: "当世界处于困难模式时，允许 CrimsonCreep",
        AllowCorruptionCreep: "当世界处于困难模式时，允许腐败蔓延",
        AllowHallowCreep: "",
        StatueSpawn200: "在停止生成之前，雕像可以在 200 像素内生成多少个 NPC。默认值 3",
        StatueSpawn600: "在停止生成之前，雕像可以在 600 像素内生成多少个 NPC。默认值 6",
        StatueSpawnWorld: "雕像在停止生成之前可以生成多少个 NPC。默认值 10。",
        PreventBannedItemSpawn: "阻止违禁物品生成或通过命令调出",
        PreventDeadModification: "阻止玩家在死亡时与世界互动",
        PreventInvalidPlaceStyle: "防止玩家放置样式无效的方块",
        ForceXmas: "强制全年举办仅限圣诞节的活动",
        ForceHalloween: "强制全年举办仅限万圣节的活动",
        AllowAllowedGroupsToSpawnBannedItems: "允许禁止项目允许列表中的组生成被禁止的项目，即使 PreventBannedItemSpawn 设置为 true",
        RespawnSeconds: "玩家在重生之前必须等待的秒数。有效范围：0（默认值）到 15 秒。使用风险自负",
        RespawnBossSeconds: "如果附近有 Boss，玩家在重生之前必须等待的秒数。有效范围：0（默认值）到 30 秒。使用风险自负",
        AnonymousBossInvasions: "是否广播 Boss 生成或入侵开始",
        MaxHP: "在装备增益之前，玩家可以拥有的最大生命值",
        MaxMP: "在装备增益之前，玩家可以拥有的最大 MP",
        BombExplosionRadius: "炸弹从爆炸点开始可以影响方块的射程（以格为单位）",
        GiveItemsDirectly: "如果设置为 true，则给予玩家的物品将直接插入到他们的物品栏中。否则，给予玩家的物品将作为掉落的物品生成。实验性功能，可能无法正常工作或导致物品丢失",
        DefaultRegistrationGroupName: "新注册玩家的默认组名称",
        DefaultGuestGroupName: "未注册玩家的默认组名称",
        RememberLeavePos: "根据玩家的 IP 记录玩家下线的地方。服务器重新启动后会清空",
        MaximumLoginAttempts: "玩家登录失败次数，超过则直接踢",
        KickOnMediumcoreDeath: "",
        MediumcoreKickReason: "",
        BanOnMediumcoreDeath: "",
        MediumcoreBanReason: "",
        DisableDefaultIPBan: "如果未向 ban 命令传递任何参数，则取消 IP 封禁",
        EnableWhitelist: "启用白名单",
        WhitelistKickReason: "玩家不在白名单上时被踢出的原因",
        ServerFullReason: "服务器人满时加入提示",
        ServerFullNoReservedReason: "在服务器已满且没有可用预留插槽的情况下踢出试图加入的玩家时给出的原因",
        KickOnHardcoreDeath: "是否踢出硬核玩家",
        HardcoreKickReason: "踢出硬核玩家的原因",
        BanOnHardcoreDeath: "禁止极限模式玩家死亡",
        HardcoreBanReason: "禁止硬核玩家死亡的原因",
        KickProxyUsers: "如果启用了 GeoIP，将踢出被标识为使用代理的玩家",
        RequireLogin: "所有玩家在游戏之前必须注册或登录",
        AllowLoginAnyUsername: "允许玩家登录任何帐户，即使用户名与其角色名称不匹配",
        AllowRegisterAnyUsername: "允许玩家注册与其角色名称不一定匹配",
        MinimumPasswordLength: "新玩家帐户的最小密码长度。不能低于 4",
        BCryptWorkFactor: "",
        DisableUUIDLogin: "阻止玩家使用其客户端 UUID 登录",
        KickEmptyUUID: "踢出不向服务器发送 UUID 的客户端",
        TilePaintThreshold: "如果在 1 秒内绘制了此数量的方块，则封禁玩家",
        KickOnTilePaintThresholdBroken: "当玩家超过 TilePaint 阈值时，是否踢出",
        MaxDamage: "玩家 / NPC 可以造成的最大伤害",
        MaxProjDamage: "射弹可以造成的最大伤害",
        KickOnDamageThresholdBroken: "当玩家超过 MaxDamage 阈值时是否踢出",
        TileKillThreshold: "如果 1 秒内破坏超过此数量的方块，则封禁玩家并恢复其操作",
        KickOnTileKillThresholdBroken: "当玩家超过 TileKill 阈值时是否踢出玩家",
        TilePlaceThreshold: "如果在 1 秒内放置了此数量的方块，则封禁玩家",
        KickOnTilePlaceThresholdBroken: "当玩家超过 TilePlace 阈值时是否踢出玩家",
        TileLiquidThreshold: "",
        KickOnTileLiquidThresholdBroken: "当玩家超过 TileLiquid 阈值时是否踢出玩家",
        ProjIgnoreShrapnel: "是否忽略水晶子弹的弹片以计算弹丸阈值",
        ProjectileThreshold: "如果在 1 秒内创建了此数量的射弹，则封禁玩家",
        KickOnProjectileThresholdBroken: "当玩家超过投射物阈值时是否踢出玩家",
        HealOtherThreshold: "如果在 1 秒内发送了此数量的 HealOtherPlayer 数据包，则禁用玩家",
        KickOnHealOtherThresholdBroken: "当玩家超过 HealOther 阈值时是否踢出玩家",
        SuppressPermissionFailureNotices: "禁止来自区域、重生点或服务器编辑失败的生成权限失败的警告",
        DisableModifiedZenith: "禁止将Zenith射弹与不同的物体一起使用，而不是武器",
        DisableCustomDeathMessages: "防止创建带有死亡信息的自定义消息的保护机制",
        CommandSpecifier: "指定哪个字符串作为命令的起始部分。如果长度大于1，则可能无法正常工作。",
        CommandSilentSpecifier: "服务器是否应输出与系统操作相关的调试级别消息",
        DisableSpewLogs: "禁止将日志作为消息发送给具有日志权限的玩家",
        DisableSecondUpdateLogs: "阻止 OnSecondUpdate 检查将内容写入日志文件",
        SuperAdminChatRGB: "超级管理员组的聊天颜色",
        SuperAdminChatPrefix: "超级管理员组聊天前缀",
        SuperAdminChatSuffix: "超级管理员组聊天后缀",
        EnableGeoIP: "在加入时根据玩家的 IP 广播玩家的地理位置",
        DisplayIPToAdmins: "向具有日志权限的玩家显示玩家加入时的 IP",
        ChatFormat: "更改游戏内聊天格式：{0} = 群组名称，{1} = 群组前缀，{2} = 玩家名称，{3} = 群组后缀，{4} = 聊天消息。",
        ChatAboveHeadsFormat: "更改在头顶聊天时使用的玩家名称。以方括号包裹的玩家名称开头，格式与 Terraria 的一致。与 ChatFormat 相同的格式，但不包括消息。",
        EnableChatAboveHeads: "是否在玩家头顶上方显示聊天消息",
        BroadcastRGB: "用于广播消息颜色的 RGB 值",
        StorageType: "存储数据时使用的数据库类型（sqlite或mysql）",
        SqliteDBPath: "sqlite db 的路径",
        MySqlHost: "MySQL 数据库地址",
        MySqlDbName: "MySQL 数据库名称",
        MySqlUsername: "MySQL 数据库用户名",
        MySqlPassword: "MySQL 数据库密码",
        UseSqlLogs: "将日志保存到 SQL 数据库而不是文本文件。默认 false",
        RevertToTextLogsOnSqlFailures: "SQL日志在插入记录失败多少次后，将回退到文本日志",
        RestApiEnabled: "启用或禁用 REST API",
        RestApiPort: "REST API 使用的端口",
        LogRest: "记录 REST API 连接信息",
        EnableTokenEndpointAuthentication: "要求使用公共REST API端点时进行令牌身份验证",
        RESTMaximumRequestsPerInterval: "在拒绝请求之前，存储桶中的最大 REST 请求数。最小值为 5",
        RESTRequestBucketDecreaseIntervalMinutes: "REST 请求存储桶减少 1 的频率（以分钟为单位）。最小值为 1 分钟",
        ApplicationRestTokens: "外部应用程序可用于对服务器进行查询的 REST 令牌字典"
      }
    }
  },
  "leaves/leaves.yml": {
    desc: "Leaves 服务端配置文件",
    config: {
      "config-version": "Leaves 配置文件版本。请勿修改！",
      settings: {
        misc: {
          "auto-update": {
            enable: "启用 Leaves 自动更新。",
            "download-source": "指定自动更新下载源。",
            "allow-experimental": "允许更新到实验版本。"
          },
          "extra-yggdrasil-service": {
            enable: "启用额外的 Yggdrasil 身份验证服务器。",
            "login-protect": "启用登录保护，防止具有相同用户名但不同 UUID 的玩家加入。"
          },
          "disable-method-profiler": "禁用方法分析器。可能会影响服务端调试，但能提高生产环境性能。",
          "no-chat-sign": "禁用聊天报告。",
          "dont-respond-ping-before-start-fully": "不响应服务器列表 Ping",
          "server-lang": "指定服务端语言。",
          "server-mod-name": "指定服务端名称。",
          "bstats-privacy-mode": "启用 bStats 隐私模式。Leaves 将停止收集用户信息。",
          "force-minecraft-command": "使插件命令不覆盖原版命令。",
          "leaves-packet-event": "启用 Leaves 数据包事件系统。可能会影响服务端性能。"
        },
        modify: {
          fakeplayer: {
            enable: "启用假人相关功能。",
            limit: "指定最大假人数量。",
            prefix: "指定假人名称前缀。必须符合 Minecraft 用户名规范。",
            suffix: "指定假人名称后缀。必须符合 Minecraft 用户名规范。",
            "regen-amount": "假人每游戏刻恢复的生命值。",
            "always-send-data": "始终向同一维度的玩家发送假人数据，跳过追踪距离限制。",
            "resident-fakeplayer": "服务端关闭时保存假人，并在下次启动时恢复。",
            "open-fakeplayer-inventory": "允许玩家使用交互键打开假人背包。",
            "skip-sleep-check": "假人不计入跳过夜晚所需的睡眠玩家数。",
            "spawn-phantom": "允许假人生成幻翼。",
            "use-action": "允许假人执行使用动作。",
            "modify-config": "允许修改假人配置。",
            "manual-save-and-load": "允许手动保存和加载假人。",
            "cache-skin": "缓存假人皮肤以加快二次创建。缓存仅在服务端重启后失效。",
            "tick-type": "假人的默认实体刻类型。"
          },
          "elytra-aeronautics": {
            "no-chunk-load": "当玩家以指定高度和速度使用鞘翅飞行时不加载区块。",
            "no-chunk-height": "玩家进入不加载区块状态所需的飞行高度。",
            "no-chunk-speed": "玩家进入不加载区块状态所需的飞行速度。",
            message: "当玩家进入不加载区块状态时显示通知。",
            "message-start": "玩家进入不加载区块状态时显示的通知。",
            "message-end": "玩家退出不加载区块状态时显示的通知。"
          },
          "redstone-shears-wrench": "允许玩家使用剪刀调整某些红石组件的方向而不引起更新。",
          "budding-amethyst-can-push-by-piston": "允许活塞推动紫水晶母岩。",
          "spectator-dont-get-advancement": "防止观察者获得进度。",
          "stick-change-armorstand-arm-status": "允许玩家在潜行时使用木棍切换盔甲架的手臂显示状态。",
          "snowball-and-egg-can-knockback-player": "允许鸡蛋和雪球击退玩家。",
          "flatten-triangular-distribution": "将随机生成器更改为均匀分布，使边缘事件更有可能发生。",
          "player-operation-limiter": "限制玩家操作速度。启用后，每游戏刻只能破坏 1 个方块或放置 2 个方块。",
          "renewable-elytra": "当潜影贝杀死幻翼时，受损鞘翅掉落的概率。设置为 -1.0 以禁用。",
          "stackable-shulker-boxes": "设置潜影盒的最大堆叠数量。",
          "force-void-trade": "允许玩家强制进行虚空交易。重新引入 1.21.4 之前的机制。",
          "mc-technical-survival-mode": "启用技术生存模式。某些上游修改将被禁用。",
          "return-nether-portal-fix": "修复从下界返回主世界时异常的传送门位置。类似于 NetherPortalFix。",
          "use-vanilla-random": "使用原版随机数生成器。略微降低性能，但允许利用随机生成器漏洞。",
          "fix-update-suppression-crash": "防止由更新抑制引起的崩溃。",
          "bedrock-break-list": "启用基岩破坏列表。行为类似于 FZBBL。",
          "disable-distance-check-for-use-item": "使用物品时禁用距离检查。",
          "no-feather-falling-trample": "允许穿着带有摔落保护靴子的玩家落在耕地上而不将其退化为泥土。",
          "shared-villager-discounts": "允许所有玩家共享相同的村民治愈折扣。",
          "disable-check-out-of-order-command": "禁用聊天消息顺序检查。在使用 Litematica 的快速放置时很常见。",
          "despawn-enderman-with-block": "允许手持方块的末影人自然消失。",
          "creative-no-clip": "允许创造模式飞行的玩家禁用碰撞。",
          "shave-snow-layers": "允许对雪使用铲子以减少层数并掉落雪球。",
          "ignore-lc": "忽略 LC (源码中未完全解释)。",
          "disable-packet-limit": "禁用数据包速率限制。",
          "lava-riptide": "允许玩家在岩浆中使用激流。",
          "no-block-update-command": "启用 /leaves blockupdate 命令，允许玩家控制全局方块更新。",
          "no-tnt-place-update": "放置 TNT 时不执行方块更新。",
          "raider-die-skip-self-raid-check": "袭击者在死亡时跳过自我袭击检查。",
          "container-passthrough": "允许玩家直接打开告示牌/物品展示框后面的容器。",
          "avoid-anvil-too-expensive": "允许铁砧修理费用超过 40 而不变得过于昂贵而无法使用。",
          "bow-infinity-fix": "允许生存模式玩家在背包中没有箭的情况下使用无限弓。",
          "hopper-counter": "漏斗计数器",
          "spider-jockeys-drop-gapples": "蜘蛛骑士掉落附魔金苹果的概率。设置为 -1.0 以禁用。",
          "renewable-deepslate": "使主世界 Y<0 处的岩浆流生成深层圆石/深层岩而不是普通圆石/石头。",
          "renewable-sponges": "允许被雷电击中的守卫者转化为远古守卫者。",
          "renewable-coral": "允许使用骨粉种植珊瑚植物。",
          "fast-resume": "启用快速恢复。",
          "force-peaceful-mode-switch": {
            tick: "强制和平模式切换刻。"
          },
          "disable-vault-blacklist": "禁用试炼宝库黑名单系统，允许无限次打开同一个宝库。",
          "minecraft-old": {
            "void-trade": "重新引入 1.21.4 之前的机制：当村民离开交互范围时，村民交易窗口不会关闭。",
            "block-updater": {
              "instant-block-updater-reintroduced": "重新引入 1.19 之前的瞬时方块更新机制。",
              "cce-update-suppression": "允许使用 ClassCastException 进行更新抑制。",
              "redstone-wire-dont-connect-if-on-trapdoor": "重新引入 1.20 之前的机制：红石不会连接到上方打开的活板门上的红石。",
              "old-block-entity-behaviour": "重新引入 1.21 之前的方块实体行为，允许方块实体在方块破坏后持久存在。"
            },
            "shears-in-dispenser-can-zero-amount": "重新引入 18w44a 之前的机制：发射器可以使用剪刀到负耐久度。",
            "armor-stand-cant-kill-by-mob-projectile": "盔甲架不能被生物弹射物杀死。",
            "villager-infinite-discounts": "重新引入 1.20.2 之前的机制：村民在反复感染和治愈时折扣翻倍。",
            "copper-bulb-1gt-delay": "重新引入 23w46a 之前的机制：铜灯在红石信号变化时延迟 1 游戏刻。",
            "crafter-1gt-delay": "重新引入 23w42a 之前的机制：合成器以 1 游戏刻的频率输出物品。",
            "zero-tick-plants": "重新引入 1.5 之前的零刻作物生长。",
            "rng-fishing": "重新引入 1.20 之前的机制：通过 RNG 操纵战利品表，允许利用钓鱼随机数漏洞。",
            "allow-grindstone-overstacking": "重新引入 1.20.5 之前的机制：砂轮可以堆叠带有诅咒附魔的书。",
            "allow-entity-portal-with-passenger": "允许带有乘客的实体通过传送门。禁用以恢复 1.21 之前的行为。",
            "disable-gateway-portal-entity-ticking": "禁用 1.21 机制：实体通过折跃门时加载区块。",
            "disable-LivingEntity-ai-step-alive-check": "禁用 LivingEntity AI 步进存活检查。",
            "fix-fortress-mob-spawn": "修复要塞生物生成。",
            "old-hopper-suck-in-behavior": "重新引入 1.20.5 之前的机制：即使上方有完整碰撞方块，漏斗也能检测到物品实体。",
            "revert-raid-changes": {
              "allow-bad-omen-trigger-raid": "允许不祥之兆触发袭击。",
              "give-bad-omen-when-kill-patrol-leader": "杀死巡逻队队长时给予不祥之兆。",
              "use-old-find-spawn-position": "使用旧的寻找出生点位置方法。",
              "skip-height-check": "跳过高度检查。"
            },
            "allow-anvil-destroy-item-entities": "重新引入 1.20 之前的机制：下落的铁砧可以破坏物品实体。",
            "string-tripwire-hook-duplicate": "重新引入 1.21.2 之前的拌线钩复制技术。"
          }
        },
        performance: {
          "optimized-dragon-respawn": "优化末影龙复活，等同于 Optimized Dragon Respawn。",
          "dont-send-useless-entity-packets": "减少发送无用的实体数据包。",
          "enable-suffocation-optimization": "将窒息检测频率增加到 20 游戏刻。",
          "check-spooky-season-once-an-hour": "将万圣节检测频率降低到每小时一次。",
          "inactive-goal-selector-disable": "限制非活动实体目标选择器每 20 刻运行一次，而不是每刻运行。",
          "reduce-entity-allocations": "缓存实体属性实例以减少内存分配。",
          "cache-climb-check": "缓存攀爬检查结果。",
          "reduce-chuck-load-and-lookup": "减少末影人传送处理中不必要的区块加载/查找。",
          "cache-ignite-odds": "在火蔓延检测中启用方块燃烧概率的简短缓存。",
          "faster-chunk-serialization": "使用 Lithium 的快速区块保存序列化。",
          "skip-secondary-POI-sensor-if-absent": "跳过寻找不存在的村民次要兴趣点。",
          "store-mob-counts-in-array": "在生物上限计算中使用数组而不是 Map。",
          "optimize-noise-generation": "使用 Concurrent Chunk Management Engine 的世界生成噪声优化。",
          "optimize-sun-burn-tick": "优化实体阳光暴露检测。",
          "optimized-CubePointRange": "优化 CubePointRange。",
          "check-frozen-ticks-before-landing-block": "在生成冰时检查游戏刻，然后再检查方块是否为空气。",
          "skip-entity-move-if-movement-is-zero": "跳过完全静止实体的移动计算。",
          "skip-cloning-advancement-criteria": "创建进度时跳过复制标准。",
          "skip-negligible-planar-movement-multiplication": "跳过玩家移动中不必要的乘法计算。",
          "fix-villagers-dont-release-memory": "修复村民不释放内存的问题。",
          remove: {
            "tick-guard-lambda": "处理实体列表时不使用 Lambda。",
            "damage-lambda": "计算伤害时不使用 Lambda。"
          }
        },
        protocol: {
          bladeren: {
            protocol: "启用 Bladeren 协议支持。",
            "mspt-sync-protocol": "启用 MSPT 同步协议。",
            "mspt-sync-tick-interval": "MSPT 同步频率 (以游戏刻为单位)。"
          },
          syncmatica: {
            enable: "启用 Syncmatica 协议支持。",
            quota: "限制投影文件大小。",
            "quota-limit": "最大投影文件大小 (以字节为单位)。"
          },
          pca: {
            "pca-sync-protocol": "启用 Plusls Carpet Addition 数据同步。",
            "pca-sync-player-entity": "指定哪些玩家可以同步 Plusls Carpet Addition 数据。"
          },
          appleskin: {
            protocol: "启用 AppleSkin 协议支持。",
            "sync-tick-interval": "指定 AppleSkin 同步频率 (以游戏刻为单位)。"
          },
          servux: {
            "structure-protocol": "启用 Servux 结构检测协议支持。",
            "entity-protocol": "启用 Servux 实体数据协议支持。",
            "hud-metadata-protocol": "启用 Servux 世界元数据协议支持。",
            "hud-metadata-protocol-share-seed": "发送世界元数据时包含世界种子。",
            "litematics-protocol": "启用 Servux 投影协议支持。"
          },
          "bbor-protocol": "启用 BBOR 协议支持。",
          "jade-protocol": "启用 Jade 协议支持。",
          "alternative-block-placement": "指定精确放置协议类型。",
          "xaero-map-protocol": "启用 Xaero's World Map 协议支持。",
          "xaero-map-server-id": "Xaero's World Map 使用此唯一标识符来确定服务器。",
          "leaves-carpet-support": "启用 Carpet 协议支持。",
          "lms-paster-protocol": "LMS Paster 协议",
          "rei-server-protocol": "启用 Roughly Enough Items 协议支持。",
          "chat-image-protocol": "启用 ChatImage 协议支持。"
        },
        region: {
          format: "指定区域文件格式。",
          linear: {
            version: "使用的 Linear 格式版本 (仅影响保存格式)。",
            "auto-convert-anvil-to-linear": "自动将 Anvil 转换为 Linear。",
            "flush-max-threads": "保存区域时使用的最大线程数。",
            "flush-delay-ms": "每次区域保存后的等待时间。",
            "use-virtual-thread": "保存区域时使用虚拟线程。",
            "compression-level": "区域文件压缩级别 (应为 1-22)。"
          }
        },
        fix: {
          "vanilla-hopper": "使用激进方法将漏斗行为恢复为原版。",
          "vanilla-display-name": "将聊天中的玩家名称解析为文本组件，影响名称颜色更改。"
        }
      }
    }
  },
  "terraria/serverconfig.txt": {
    desc: "Terraria 服务端配置",
    config: {
      port: "服务端端口 (默认: 7777)",
      password: "服务端密码",
      world: "世界文件路径 (例如: .\\Terraria\\MyWorld\\MyWorld.wld)",
      logpath: "日志文件目录 (默认: logs)",
      maxplayers: "最大玩家数",
      motd: "每日消息 (MOTD)"
    }
  },
  "hytale/config.json": {
    desc: "一般 Hytale 服务器配置",
    config: {
      ServerName: "Hytale 服务器的名称。",
      MOTD: "当前的消息内容",
      Password: "玩家加入您的服务器时需要使用的密码。\n留空表示没有密码。",
      MaxPlayers: "能够加入 Hytale 服务器的最大玩家数量",
      MaxViewRadius: "每个玩家的视野半径。\n此设置会影响服务器性能",
      Defaults: {
        World: "世界的名称",
        GameMode: "世界的游戏模式"
      },
      DisplayTmpTagsInStrings: "是否应显示字符串中的临时标签",
      PlayerStorage: {
        Type: "播放器存储的类型"
      }
    }
  }
};
