/**
 * HandTracking.tsx — 手势识别状态展示组件
 *
 * 显示 MediaPipe 的实时识别结果：
 * - 当前识别的手势图标和名称
 * - 检测到的手部关键点数量
 * - 手部归一化位置坐标
 *
 * 注意：核心识别逻辑在 useHandTracking hook 中，
 * 此组件仅负责展示状态信息。
 */

import React from 'react';
import { GestureOutput } from '../utils/gestureMapping';

// ---- 手势对应的图标和中文名 ----
const GESTURE_INFO: Record<string, { icon: string; label: string }> = {
  NONE:        { icon: '❓', label: '未检测到手' },
  OPEN_PALM:   { icon: '✋', label: '手掌张开' },
  FIST:        { icon: '✊', label: '握拳' },
  POINTING_UP: { icon: '👆', label: '食指向上' },
  PINCH:       { icon: '🤏', label: '两指捏合' },
};

interface HandTrackingProps {
  gestureData: GestureOutput;
  landmarksCount: number;
}

const HandTracking: React.FC<HandTrackingProps> = ({ gestureData, landmarksCount }) => {
  const info = GESTURE_INFO[gestureData.gesture] || GESTURE_INFO.NONE;

  return (
    <div className="bg-gray-900/80 backdrop-blur rounded-xl p-4 border border-gray-700">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
        🖐 手势识别
      </h3>

      {/* 当前手势 */}
      <div className="flex items-center gap-3 mb-3">
        <span className="text-4xl">{info.icon}</span>
        <div>
          <div className="text-lg font-bold text-white">{info.label}</div>
          <div className="text-xs text-gray-500 font-mono">{gestureData.gesture}</div>
        </div>
      </div>

      {/* 关键点数量 */}
      <div className="flex items-center justify-between text-sm mb-2">
        <span className="text-gray-400">手部关键点</span>
        <span className="text-green-400 font-mono font-bold">
          {landmarksCount > 0 ? `${landmarksCount}/21` : '—'}
        </span>
      </div>

      {/* 手部位置 */}
      <div className="flex items-center justify-between text-sm mb-2">
        <span className="text-gray-400">手腕位置</span>
        <span className="text-blue-400 font-mono text-xs">
          ({gestureData.position.x.toFixed(2)}, {gestureData.position.y.toFixed(2)})
        </span>
      </div>

      {/* 缩放值 */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400">缩放比例</span>
        <span className="text-yellow-400 font-mono text-xs">
          {gestureData.scale.toFixed(2)}x
        </span>
      </div>

      {/* 无检测时的提示 */}
      {gestureData.gesture === 'NONE' && (
        <p className="mt-3 text-xs text-gray-500 text-center">
          请将手放入摄像头画面中
        </p>
      )}
    </div>
  );
};

export default HandTracking;
