## 搭建开发环境

此段落**面向开发人员**，如果你想对 MCSManager 进行开发，或者提交代码贡献，请务必仔细的阅读这些内容：

### 所需环境

- Node.js v16+

我们使用 `Visual Studio Code` 开发 MCSManager，我们**极力推荐**这些插件：

- 代码格式化（Prettier）
- Vue - Offcial
- ESLint

<br />

### 开始搭建

#### 1. 下载源代码

```bash
git clone https://github.com/MCSManager/MCSManager.git
cd MCSManager
```

#### 2. 下载二进制依赖文件

你需要前往 [PTY](https://github.com/MCSManager/PTY/releases) 和 [Zip-Tools](https://github.com/MCSManager/Zip-Tools/releases) 两个项目下载适用于你的系统的二进制文件，将他们存放到 `daemon/lib` 目录下（不存在就手动创建），以确保 `仿真终端` 和 `文件解压缩` 的正常工作。

下载三个依赖文件，需要根据自己的系统架构来选择，查看 Releases 可以找到适合自己系统和架构的二进制文件。

例如:

```bash
# 手动新建二进制依赖库文件夹
mkdir lib && cd lib

# 仿真终端依赖库
wget https://github.com/MCSManager/PTY/releases/download/latest/pty_linux_x64
# wget https://github.com/MCSManager/PTY/releases/download/latest/pty_darwin_arm64 # MacOS Arm 架构

# 解压 & 压缩文件依赖库
wget https://github.com/MCSManager/Zip-Tools/releases/download/latest/file_zip_linux_x64

# 7z 压缩包支持（可选）
wget https://github.com/MCSManager/Zip-Tools/releases/download/latest/7z_linux_x64


# 其他 OS & CPU 架构请前往这里下载：
# PTY: https://github.com/MCSManager/PTY/releases
# Zip-Tools: https://github.com/MCSManager/Zip-Tools/releases
# 7z: https://github.com/MCSManager/Zip-Tools/releases

```

#### 3. 安装 Node.js 依赖库

```bash

# MacOS / Linux
./install-dependents.sh

# Windows
./install-dependents.bat
```

#### 4. 运行 MCSManager

```bash
npm run dev
```

<br />

### 界面文案与文件编码

界面文案直接写简体中文。市场和实例语言独立设置。未指定的文件编码默认 UTF-8，不自动转码原文件，也不覆盖显式编码。

### 构建生产环境版本

```bash
./build.bat # Windows
./build.sh  # MacOS
```

构建完成后，你会在 `production-code` 目录下找到生产环境代码。

<br />

### 最后

更多内容，请移步到官方文档进行翻阅。

https://docs.mcsmanager.com/ops/mcsm_network.html
