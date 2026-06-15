/**
 * useHandTracking.ts — 手势识别核心 Hook
 *
 * 职责：
 * 1. 初始化 MediaPipe Hands 模型
 * 2. 启动/停止摄像头采集
 * 3. 逐帧检测手部关键点
 * 4. 调用 gestureMapping 识别手势并输出变换数据
 *
 * 使用方式：
 *   const { gestureData, landmarks, isRunning, fps, error, start, stop } = useHandTracking();
 */

import { useRef, useState, useCallback, useEffect } from 'react';
import { Hands, Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import {
  detectGesture,
  getHandPosition,
  mapPositionToRotation,
  mapPinchToScale,
  distance,
  GestureOutput,
  GestureType,
} from '../utils/gestureMapping';

// ---- 常量 ----

/** MediaPipe WASM 文件 CDN 地址 */
const MEDIAPIPE_HANDS_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/';

/** 手势识别的平滑系数（指数移动平均，值越小越平滑） */
const SMOOTHING_FACTOR = 0.3;

/** 手势防抖帧数（连续 N 帧同一手势才确认切换） */
const GESTURE_DEBOUNCE_FRAMES = 5;

// ---- Hook 返回类型 ----

export interface UseHandTrackingReturn {
  /** 当前完整手势输出（供 ThreeScene 使用） */
  gestureData: GestureOutput;
  /** 原始 21 个手部关键点（供 CameraFeed 绘制） */
  landmarks: { x: number; y: number; z: number }[] | null;
  /** 摄像头是否正在运行 */
  isRunning: boolean;
  /** 实时帧率 */
  fps: number;
  /** 权重错误信息 */
  error: string | null;
  /** 视频元素 ref（需绑定到 video 标签） */
  videoRef: React.RefObject<HTMLVideoElement>;
  /** 画布元素 ref（需绑定到 canvas 标签） */
  canvasRef: React.RefObject<HTMLCanvasElement>;
  /** 启动摄像头与手势识别 */
  start: () => Promise<void>;
  /** 停止摄像头与手势识别 */
  stop: () => void;
}

// ---- Hook 实现 ----

export function useHandTracking(): UseHandTrackingReturn {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [landmarks, setLandmarks] = useState<{ x: number; y: number; z: number }[] | null>(null);
  const [gestureData, setGestureData] = useState<GestureOutput>({
    gesture: 'NONE',
    position: { x: 0.5, y: 0.5, z: 0 },
    rotationY: 0,
    rotationX: 0,
    scale: 1.0,
    confirmed: false,
    pinchDistance: 1,
  });

  // 用 ref 保存可变值，避免闭包陷阱
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const smoothPosition = useRef({ x: 0.5, y: 0.5, z: 0 });
  const gestureCounter = useRef<{ type: GestureType; count: number }>({ type: 'NONE', count: 0 });
  const prevConfirmed = useRef(false);
  const fpsCounter = useRef({ frames: 0, lastTime: performance.now() });

  /**
   * MediaPipe 每帧回调：处理检测结果
   */
  const onResults = useCallback((results: Results) => {
    // ---- FPS 计算 ----
    fpsCounter.current.frames++;
    const now = performance.now();
    if (now - fpsCounter.current.lastTime >= 1000) {
      setFps(fpsCounter.current.frames);
      fpsCounter.current = { frames: 0, lastTime: now };
    }

    // ---- 绘制摄像头画面 + 关键点 ----
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (canvas && video) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // 绘制水平翻转后的视频帧（镜像效果更自然）
        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }

    // ---- 提取关键点 ----
    let rawLandmarks: { x: number; y: number; z: number }[] | null = null;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      // 取第一只检测到的手
      rawLandmarks = results.multiHandLandmarks[0];
      setLandmarks(rawLandmarks);

      // 在 canvas 上绘制关键点
      if (canvas) {
        drawLandmarksOnCanvas(canvas, rawLandmarks);
      }
    } else {
      setLandmarks(null);
    }

    // ---- 手势识别 ----
    const detected = detectGesture(rawLandmarks);
    const pos = getHandPosition(rawLandmarks);

    // 手势防抖：连续 N 帧同一手势才确认
    if (gestureCounter.current.type === detected) {
      gestureCounter.current.count++;
    } else {
      gestureCounter.current = { type: detected, count: 1 };
    }
    const stableGesture =
      gestureCounter.current.count >= GESTURE_DEBOUNCE_FRAMES
        ? detected
        : gestureData.gesture; // 保持上一帧的手势

    // ---- 平滑位置 ----
    smoothPosition.current = {
      x: smoothPosition.current.x + SMOOTHING_FACTOR * (pos.x - smoothPosition.current.x),
      y: smoothPosition.current.y + SMOOTHING_FACTOR * (pos.y - smoothPosition.current.y),
      z: smoothPosition.current.z + SMOOTHING_FACTOR * (pos.z - smoothPosition.current.z),
    };

    // ---- 映射旋转 ----
    const { rotationY, rotationX } = mapPositionToRotation(smoothPosition.current);

    // ---- 捏合距离 ----
    let pinchDist = 1;
    if (rawLandmarks) {
      pinchDist = distance(rawLandmarks[4], rawLandmarks[8]); // thumb tip ↔ index tip
    }

    // ---- 确认动作（握拳瞬间） ----
    const isFist = stableGesture === 'FIST';
    const confirmed = isFist && !prevConfirmed.current;
    prevConfirmed.current = isFist;

    setGestureData({
      gesture: stableGesture,
      position: smoothPosition.current,
      rotationY,
      rotationX,
      scale: stableGesture === 'PINCH' ? mapPinchToScale(pinchDist) : 1.0,
      confirmed,
      pinchDistance: pinchDist,
    });
  }, [gestureData.gesture]);

  /**
   * 在 Canvas 上绘制手部关键点和连线
   */
  function drawLandmarksOnCanvas(
    canvas: HTMLCanvasElement,
    lm: { x: number; y: number; z: number }[],
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.save();
    // 水平翻转以匹配镜像画面
    ctx.translate(w, 0);
    ctx.scale(-1, 1);

    // 关键点连线定义（MediaPipe 标准连线）
    const connections: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 4],       // 拇指
      [0, 5], [5, 6], [6, 7], [7, 8],        // 食指
      [0, 9], [9, 10], [10, 11], [11, 12],    // 中指
      [0, 13], [13, 14], [14, 15], [15, 16],  // 无名指
      [0, 17], [17, 18], [18, 19], [19, 20],  // 小指
      [5, 9], [9, 13], [13, 17],              // 指根连线
    ];

    // 绘制连线
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    for (const [a, b] of connections) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }

    // 绘制关键点
    for (let i = 0; i < lm.length; i++) {
      const x = lm[i].x * w;
      const y = lm[i].y * h;
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? 6 : 4, 0, 2 * Math.PI);
      ctx.fillStyle = i === 0 ? '#ff4444' : '#00ff88';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * 初始化 MediaPipe Hands 模型
   */
  const initHands = useCallback((): Hands => {
    const hands = new Hands({
      locateFile: (file: string) => `${MEDIAPIPE_HANDS_URL}${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,              // 只检测 1 只手，提升性能
      modelComplexity: 1,          // 模型复杂度 1（平衡精度与性能）
      minDetectionConfidence: 0.7, // 检测最小置信度
      minTrackingConfidence: 0.5,  // 追踪最小置信度
    });

    hands.onResults(onResults);
    return hands;
  }, [onResults]);

  /**
   * 启动摄像头 + MediaPipe
   */
  const start = useCallback(async () => {
    setError(null);

    try {
      // 检查浏览器是否支持摄像头
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('您的浏览器不支持摄像头访问，请使用 Chrome 或 Edge 浏览器。');
      }

      const video = videoRef.current;
      if (!video) {
        throw new Error('视频元素未就绪，请刷新页面后重试。');
      }

      // 初始化 Hands
      const hands = initHands();
      handsRef.current = hands;

      // 启动摄像头（MediaPipe Camera 工具自动处理）
      const camera = new Camera(video, {
        onFrame: async () => {
          await hands.send({ image: video });
        },
        width: 640,
        height: 480,
        facingMode: 'user',        // 前置摄像头
      });

      cameraRef.current = camera;
      await camera.start();
      setIsRunning(true);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '摄像头启动失败';
      // 友好提示
      if (message.includes('NotAllowedError') || message.includes('Permission')) {
        setError('摄像头权限被拒绝，请在浏览器设置中允许摄像头访问后重试。');
      } else if (message.includes('NotFoundError')) {
        setError('未检测到摄像头设备，请确认摄像头已连接。');
      } else {
        setError(message);
      }
    }
  }, [initHands]);

  /**
   * 停止摄像头 + MediaPipe
   */
  const stop = useCallback(() => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
    if (handsRef.current) {
      handsRef.current.close();
      handsRef.current = null;
    }
    setIsRunning(false);
    setLandmarks(null);
    setGestureData(prev => ({ ...prev, gesture: 'NONE' }));
  }, []);

  // 组件卸载时清理资源
  useEffect(() => {
    return () => {
      if (cameraRef.current) cameraRef.current.stop();
      if (handsRef.current) handsRef.current.close();
    };
  }, []);

  return {
    gestureData,
    landmarks,
    isRunning,
    fps,
    error,
    videoRef,
    canvasRef,
    start,
    stop,
  };
}
