/**
 * gestureMapping.ts — 手势识别映射工具
 *
 * 根据 MediaPipe Hands 返回的 21 个手部关键点，判断当前手势类型，
 * 并将手部位置映射为 3D 物体的变换参数。
 *
 * MediaPipe 手部关键点索引（参考）:
 *   0: 手腕    1-4: 拇指    5-8: 食指
 *   9-12: 中指  13-16: 无名指  17-20: 小指
 */

// ---- 类型定义 ----

/** 支持的手势类型 */
export type GestureType =
  | 'NONE'         // 未检测到手
  | 'OPEN_PALM'    // ✋ 手掌张开
  | 'FIST'         // ✊ 握拳
  | 'POINTING_UP'  // 👆 食指向上
  | 'PINCH';       // 🤏 两指捏合（拇指+食指）

/** 手部在画面中的归一化位置 (0~1) */
export interface HandPosition {
  x: number;  // 水平位置
  y: number;  // 垂直位置
  z: number;  // 深度（相对于手腕）
}

/** 手势映射输出，供 ThreeScene 消费 */
export interface GestureOutput {
  gesture: GestureType;
  position: HandPosition;
  /** 物体绕 Y 轴旋转角度（弧度） */
  rotationY: number;
  /** 物体绕 X 轴旋转角度（弧度） */
  rotationX: number;
  /** 物体缩放比例 (1.0 = 原始大小) */
  scale: number;
  /** 是否触发"确认"动作（握拳瞬间） */
  confirmed: boolean;
  /** 捏合距离 (0~1，越小捏越紧) */
  pinchDistance: number;
}

// ---- 关键点索引常量 ----

const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const INDEX_MCP = 5;
const INDEX_PIP = 6;
const INDEX_DIP = 7;
const MIDDLE_TIP = 12;
const MIDDLE_PIP = 10;
const RING_TIP = 16;
const RING_PIP = 14;
const PINKY_TIP = 20;
const PINKY_PIP = 18;

// ---- 工具函数 ----

/** 计算两点之间的欧几里得距离 */
export function distance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * 判断单根手指是否伸直
 * 规则：指尖 y < PIP 关节 y（图像坐标系中 y 轴向下，所以值越小越靠上）
 */
function isFingerExtended(
  landmarks: { x: number; y: number; z: number }[],
  pipIndex: number,
  tipIndex: number,
): boolean {
  return landmarks[tipIndex].y < landmarks[pipIndex].y;
}

/**
 * 检测当前手势
 * 优先级：握拳 > 捏合 > 食指向上 > 手掌张开
 */
export function detectGesture(
  landmarks: { x: number; y: number; z: number }[] | null,
): GestureType {
  if (!landmarks || landmarks.length < 21) return 'NONE';

  // 判断每根手指是否伸直
  const indexExtended = isFingerExtended(landmarks, INDEX_PIP, INDEX_TIP);
  const middleExtended = isFingerExtended(landmarks, MIDDLE_PIP, MIDDLE_TIP);
  const ringExtended = isFingerExtended(landmarks, RING_PIP, RING_TIP);
  const pinkyExtended = isFingerExtended(landmarks, PINKY_PIP, PINKY_TIP);

  const extendedCount = [indexExtended, middleExtended, ringExtended, pinkyExtended]
    .filter(Boolean).length;

  // 计算拇指与食指指尖的距离（用于捏合检测）
  const pinchDist = distance(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);

  // ---- 捏合检测：拇指与食指距离很近 ----
  if (pinchDist < 0.06) {
    return 'PINCH';
  }

  // ---- 握拳检测：四指全部弯曲 ----
  if (extendedCount === 0) {
    return 'FIST';
  }

  // ---- 食指向上：仅食指伸直 ----
  if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    return 'POINTING_UP';
  }

  // ---- 手掌张开：四指全部伸直 ----
  if (extendedCount >= 3) {
    return 'OPEN_PALM';
  }

  return 'OPEN_PALM'; // 默认当作手掌张开
}

/**
 * 计算手部在画面中的归一化位置（基于手腕关键点）
 */
export function getHandPosition(
  landmarks: { x: number; y: number; z: number }[] | null,
): HandPosition {
  if (!landmarks) return { x: 0.5, y: 0.5, z: 0 };

  const wrist = landmarks[WRIST];
  return {
    x: wrist.x,   // MediaPipe 已归一化到 0~1
    y: wrist.y,
    z: wrist.z,   // 深度值
  };
}

/**
 * 将手部位置映射为 3D 物体旋转角度
 * @param position 归一化手部位置 (0~1)
 * @param maxRotation 最大旋转角度（弧度），默认 ±π（180°）
 */
export function mapPositionToRotation(
  position: HandPosition,
  maxRotation: number = Math.PI,
): { rotationY: number; rotationX: number } {
  // x: 0(左) → 1(右)  映射到 Y 轴旋转: -maxRotation → +maxRotation
  const rotationY = (position.x - 0.5) * 2 * maxRotation;
  // y: 0(上) → 1(下)  映射到 X 轴旋转: +maxRotation → -maxRotation（翻转 Y 轴）
  const rotationX = (0.5 - position.y) * 2 * maxRotation;

  return { rotationY, rotationX };
}

/**
 * 计算缩放比例（基于捏合距离）
 * @param pinchDist 拇指与食指的距离
 * @returns 缩放比例 (0.5 ~ 2.0)
 */
export function mapPinchToScale(pinchDist: number): number {
  // pinchDist 约 0.02（捏紧）~ 0.3（张开）
  // 映射到 scale 0.5 ~ 2.0
  const normalized = Math.max(0.02, Math.min(0.3, pinchDist));
  return 0.5 + ((normalized - 0.02) / (0.3 - 0.02)) * 1.5;
}
