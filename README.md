# VisionTouch — AI 视觉交互体验

基于计算机视觉的手势识别交互网页，通过摄像头实时捕捉手部动作，控制屏幕上的 3D 物体旋转、缩放和变色。

## 🎯 功能特性

| 手势 | 动作 | 效果 |
|------|------|------|
| ✋ 手掌张开 | 移动手掌 | 控制 3D 物体旋转方向 |
| ✊ 握拳 | 瞬时触发 | 物体随机变色 + 脉冲动画 |
| 👆 食指向上 | 移动食指 | 精确控制物体朝向 |
| 🤏 两指捏合 | 调整捏合距离 | 缩放物体大小 |

## 🖼️ 演示

<video src="public/demo.mp4" controls width="100%" style="max-width:800px;border-radius:8px;">
  您的浏览器不支持视频播放，请 <a href="public/demo.mp4">下载演示视频</a>
</video>
bilibili演示视频链接: https://www.bilibili.com/video/BV1MBJG6eEWs/?vd_source=e1df64c6886905d778ef634fe2a3ad04

> 📹 演示内容：手掌张开控制3D物体旋转、握拳变色、捏合缩放

## 🛠 技术栈

| 技术 | 用途 | 版本 |
|------|------|------|
| [React](https://react.dev/) | 前端 UI 框架 | 18.x |
| [Three.js](https://threejs.org/) | 3D 渲染引擎 | 0.160.x |
| [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) | 手部关键点检测（21 点） | 0.4.x |
| [TailwindCSS](https://tailwindcss.com/) | 原子化 CSS 框架 | 3.4.x |
| [Vite](https://vitejs.dev/) | 构建工具 | 5.x |
| [TypeScript](https://www.typescriptlang.org/) | 类型安全 | 5.3.x |

## 🚀 快速开始

### 环境要求

- **Node.js** >= 16.x
- **浏览器**：Chrome 90+ 或 Edge 90+（需要 WebGL + WebRTC 支持）
- **摄像头**：内置或 USB 摄像头

### 安装运行

```bash
# 1. 进入项目目录
cd vision-touch

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
```

浏览器将自动打开 `http://localhost:5173`。

### 一键启动（Windows）

双击 `启动服务.bat`，脚本会自动安装依赖并启动开发服务器。

## 📁 项目结构

```
vision-touch/
├── public/                    # 静态资源
├── src/
│   ├── components/
│   │   ├── CameraFeed.tsx     # 摄像头画面组件
│   │   ├── HandTracking.tsx   # 手势识别状态展示
│   │   ├── ThreeScene.tsx     # Three.js 3D 场景
│   │   └── Controls.tsx       # UI 控制面板
│   ├── hooks/
│   │   └── useHandTracking.ts # 手势识别核心 Hook
│   ├── utils/
│   │   └── gestureMapping.ts  # 手势 → 动作映射算法
│   ├── App.tsx                # 根组件
│   ├── main.tsx               # 入口文件
│   └── index.css              # 全局样式
├── index.html                 # HTML 模板
├── package.json
├── vite.config.ts             # Vite 配置
├── tailwind.config.js         # Tailwind 配置
├── tsconfig.json              # TypeScript 配置
└── README.md
```

## 🔧 手势识别原理

MediaPipe Hands 模型在手部检测到 **21 个关键点**，系统通过分析指尖与 PIP 关节的相对位置判断手指是否伸直：

- **手掌张开**：4 根手指伸直（食指、中指、无名指、小指）
- **握拳**：4 根手指全部弯曲
- **食指向上**：仅食指伸直
- **捏合**：拇指与食指的欧几里得距离 < 0.06（归一化坐标）

检测结果经过 **5 帧防抖** 和 **指数移动平均平滑**，保证交互稳定不抖动。

## ⚠️ 常见问题

| 问题 | 解决方案 |
|------|----------|
| 摄像头无法打开 | 检查浏览器权限设置，确保允许摄像头访问 |
| 手势识别不准 | 确保光线充足、手部在画面中清晰、背景简单 |
| FPS 过低 | 关闭其他占用 GPU 的应用，降低浏览器窗口大小 |
| 页面空白 | 使用 Chrome/Edge，不支持 Firefox/Safari（MediaPipe 兼容性限制） |

## 📄 License

MIT — 仅供学习与演示用途。
