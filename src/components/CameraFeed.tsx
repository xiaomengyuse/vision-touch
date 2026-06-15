/**
 * CameraFeed.tsx — 摄像头画面组件
 *
 * 渲染两个元素：
 * 1. <video> — 隐藏，供 MediaPipe 逐帧读取
 * 2. <canvas> — 可见，绘制镜像画面 + 手部关键点
 *
 * Props 中的 ref 由父组件通过 useHandTracking hook 创建并传入。
 */

import React from 'react';

interface CameraFeedProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isRunning: boolean;
  width?: number;
  height?: number;
}

const CameraFeed: React.FC<CameraFeedProps> = ({
  videoRef,
  canvasRef,
  isRunning,
  width = 320,
  height = 240,
}) => {
  return (
    <div
      className="relative rounded-xl overflow-hidden border-2 border-gray-700 shadow-lg
                 transition-all duration-300"
      style={{ width, height }}
    >
      {/* 隐藏的 video 元素 — 仅用于 MediaPipe 读取帧 */}
      <video
        ref={videoRef}
        className="absolute opacity-0 pointer-events-none"
        width={width}
        height={height}
        playsInline
        muted
      />

      {/* 可见的 canvas — 绘制镜像画面 + 手部关键点 */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-full object-cover bg-black"
      />

      {/* 摄像头关闭时的占位提示 */}
      {!isRunning && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-gray-400 text-sm">
          <div className="text-center">
            <span className="block text-4xl mb-2">📷</span>
            摄像头未启动
          </div>
        </div>
      )}

      {/* 运行状态指示器 */}
      {isRunning && (
        <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 rounded-full px-2.5 py-1">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-green-400 font-medium">LIVE</span>
        </div>
      )}
    </div>
  );
};

export default CameraFeed;
