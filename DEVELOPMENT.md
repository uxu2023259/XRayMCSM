## Setting Up Development Environment

This section is **for developers**. If you want to develop MCSManager or contribute code, please read this content carefully:

### Required Environment

- Node.js v16+

We use `Visual Studio Code` to develop MCSManager, we **highly recommend** these plugins:

- Code Formatting (Prettier)
- Vue - Official
- ESLint

<br />

### Getting Started

#### 1. Download the Source Code

```bash
git clone https://github.com/MCSManager/MCSManager.git
cd MCSManager
```

#### 2. Download Binary Dependency Files

You need to visit the [PTY](https://github.com/MCSManager/PTY/releases) and [Zip-Tools](https://github.com/MCSManager/Zip-Tools/releases) projects to download binary files compatible with your system, and place them in the `daemon/lib` directory (create it manually if it doesn't exist) to ensure the proper functioning of the `simulated terminal` and `file decompression`.

Download three dependency files, selecting them based on your system architecture. Check the Releases to find binary files suitable for your system and architecture.

For example:

```bash
# Manually create binary dependency library folder
mkdir lib && cd lib

# Simulated terminal dependency library
wget https://github.com/MCSManager/PTY/releases/download/latest/pty_linux_x64
# wget https://github.com/MCSManager/PTY/releases/download/latest/pty_darwin_arm64 # MacOS Arm architecture

# Decompression & compression file dependency library
wget https://github.com/MCSManager/Zip-Tools/releases/download/latest/file_zip_linux_x64

# 7z archive support (optional)
wget https://github.com/MCSManager/Zip-Tools/releases/download/latest/7z_linux_x64


# For other OS & CPU architectures, please download from here:
# PTY: https://github.com/MCSManager/PTY/releases
# Zip-Tools: https://github.com/MCSManager/Zip-Tools/releases
# 7z: https://github.com/MCSManager/Zip-Tools/releases

```

#### 3. Install Node.js Dependencies

```bash

# MacOS / Linux
./install-dependents.sh

# Windows
./install-dependents.bat
```

#### 4. Run MCSManager

```bash
npm run dev
```

<br />

### Interface text and encoding

Write application strings directly in Simplified Chinese. Keep market and instance languages separate from the interface. Default unspecified file encodings to UTF-8 without rewriting existing files or overriding explicit encodings.

### Building Production Version

```bash
./build.bat # Windows
./build.sh  # MacOS
```

After the build is complete, you will find the production code in the `production-code` directory.

<br />

### Finally

For more content, please refer to the official documentation.

https://docs.mcsmanager.com/ops/mcsm_network.html
