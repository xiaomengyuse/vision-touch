/**
 * Controls.tsx — UI 控制面板组件
 *
 * 包含：
 * - 开始 / 停止摄像头按钮
 * - 实时 FPS 显示
 * - 当前识别动作标签
 * - 错误信息提示
 * - 简要使用说明
 */

import React from 'react';
import { GestureType } from '../utils/gestureMapping';

interface ControlsProps {
  isRunning: boolean;
  fps: number;
  gesture: GestureType;
  error: string | null;
  onStart: () => void;
  onStop: () => void;
}

/** 手势 → 动作说明映射 */
const GESTURE_ACTION_MAP: Record<string, string> = {
  NONE:        '等待手势输入...',
  OPEN_PALM:   '🔄 移动手掌 → 旋转物体',
  FIST:        '💥 握拳 → 切换颜色',
  POINTING_UP: '👆 移动食指 → 控制方向',
  PINCH:       '🔍 捏合 → 缩放物体',
};

const Controls: React.FC<ControlsProps> = ({
  isRunning,
  fps,
  gesture,
  error,
  onStart,
  onStop,
}) => {
  const actionText = GESTURE_ACTION_MAP[gesture] || GESTURE_ACTION_MAP.NONE;

  return (
    <div className="bg-gray-900/80 backdrop-blur rounded-xl p-5 border border-gray-700 flex flex-col gap-4">
      {/* ---- 标题 ---- */}
      <h1 className="text-2xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
        VisionTouch
      </h1>
      <p className="text-xs text-gray-500 -mt-3">AI 视觉交互体验</p>

      {/* ---- FPS ---- */}
      <div className="flex items-center gap-3">
        <div className="bg-gray-800 rounded-lg px-3 py-2 flex items-center gap-2">
          <span className="text-xs text-gray-500">FPS</span>
          <span className={`text-xl font-mono font-bold ${fps >= 25 ? 'text-green-400' : fps >= 15 ? 'text-yellow-400' : 'text-red-400'}`}>
            {fps}
          </span>
        </div>
        {isRunning && (
          <span className="text-xs text-gray-500">
            {fps >= 25 ? '流畅 ✅' : fps >= 15 ? '一般 ⚠️' : '卡顿 ❌'}
          </span>
        )}
      </div>

      {/* ---- 当前动作提示 ---- */}
      <div className="bg-gray-800/60 rounded-lg p-3 border border-gray-700">
        <div className="text-xs text-gray-500 mb-1">当前动作</div>
        <div className="text-sm text-white font-medium">{actionText}</div>
      </div>

      {/* ---- 错误提示 ---- */}
      {error && (
        <div className="bg-red-900/40 border border-red-700 rounded-lg p-3 text-sm text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* ---- 开始/停止按钮 ---- */}
      <button
        onClick={isRunning ? onStop : onStart}
        className={`
          w-full py-3 rounded-xl font-bold text-sm transition-all duration-300
          ${isRunning
            ? 'bg-red-600 hover:bg-red-500 text-white'
            : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white shadow-lg shadow-green-500/25'
          }
        `}
      >
        {isRunning ? '⏹ 停止摄像头' : '▶ 开始摄像头'}
      </button>

      {/* ---- 使用说明 ---- */}
      <details className="text-xs text-gray-500">
        <summary className="cursor-pointer hover:text-gray-300 transition-colors">
          📖 使用说明
        </summary>
        <div className="mt-2 space-y-1.5 pl-2 border-l-2 border-gray-700">
          <p>✋ <strong>手掌张开</strong> — 移动手控制物体旋转</p>
          <p>✊ <strong>握拳</strong> — 物体变色 + 脉冲效果</p>
          <p>👆 <strong>食指向上</strong> — 精确控制方向</p>
          <p>🤏 <strong>两指捏合</strong> — 缩放物体大小</p>
          <p className="mt-2 text-gray-600">
            💡 提示：确保光线充足，手部在摄像头中清晰可见。
          </p>
        </div>
      </details>
    </div>
  );
};

export default Controls;
