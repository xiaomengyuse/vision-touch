/**
 * App.tsx — 应用根组件
 *
 * 职责：
 * 1. 调用 useHandTracking hook 获取手势数据 + refs
 * 2. 将数据分发给子组件
 * 3. 管理整体页面布局
 *
 * 布局结构（桌面端 3 列，移动端堆叠）：
 *   左侧：CameraFeed（摄像头画面）+ HandTracking（手势状态）
 *   中央：ThreeScene（3D 物体交互）
 *   右侧：Controls（UI 控制面板）
 */

import React from 'react';
import { useHandTracking } from './hooks/useHandTracking';
import CameraFeed from './components/CameraFeed';
import HandTracking from './components/HandTracking';
import ThreeScene from './components/ThreeScene';
import Controls from './components/Controls';

const App: React.FC = () => {
  const {
    gestureData,
    landmarks,
    isRunning,
    fps,
    error,
    videoRef,
    canvasRef,
    start,
    stop,
  } = useHandTracking();

  return (
    <div className="min-h-screen bg-gray-950 text-white p-4 md:p-6">
      {/* ---- 主布局：flex 三列 ---- */}
      <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 max-w-7xl mx-auto">

        {/* ========== 左侧面板：摄像头 + 手势状态 ========== */}
        <div className="flex flex-col items-center gap-4 w-full lg:w-auto">
          <CameraFeed
            videoRef={videoRef}
            canvasRef={canvasRef}
            isRunning={isRunning}
            width={320}
            height={240}
          />
          <HandTracking
            gestureData={gestureData}
            landmarksCount={landmarks ? landmarks.length : 0}
          />
        </div>

        {/* ========== 中央：3D 场景 ========== */}
        <div className="flex-1 flex justify-center w-full max-w-[520px]">
          <ThreeScene
            gestureData={gestureData}
            width={500}
            height={400}
          />
        </div>

        {/* ========== 右侧面板：UI 控件 ========== */}
        <div className="w-full lg:w-64">
          <Controls
            isRunning={isRunning}
            fps={fps}
            gesture={gestureData.gesture}
            error={error}
            onStart={start}
            onStop={stop}
          />
        </div>
      </div>

      {/* ---- 底部信息 ---- */}
      <footer className="text-center mt-8 text-xs text-gray-600">
        Powered by MediaPipe Hands + Three.js + React &nbsp;|&nbsp;
        请使用 <strong className="text-gray-500">Chrome</strong> 或 <strong className="text-gray-500">Edge</strong> 浏览器
      </footer>
    </div>
  );
};

export default App;
