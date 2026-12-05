#!/usr/bin/env python3
"""
通用 2.5D 互动萌宠无断崖深度图生成器（唯一深度图生成入口）。

规范依据：web/docs/interactive-pet-guide.md §3
核心不变量：
  1. 输出 512x512 8-bit 灰度 PNG（public/assets/pets/<animalId>/depth.png）
  2. 前景轮廓向外膨胀 ~32px（1024px 基准下 ~3%）再高斯平滑，确保耳缘/鹿角/尾巴处无深度断崖
  3. 配合着色器单调 [0..1] 同向视差，彻底杜绝耳朵双影脱节与弹跳切头

用法（在 web/ 目录下执行）：
  python scripts/gen-pet-depth.py giraffe --profile=tall
  python scripts/gen-pet-depth.py tiger --idle=public/assets/mascot/badge-beast.jpg --profile=round --union-happy
  python scripts/gen-pet-depth.py panda --idle=public/assets/mascot/badge-panda.jpg --profile=round
"""
from __future__ import annotations

import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import (
    binary_dilation,
    binary_fill_holes,
    distance_transform_edt,
    gaussian_filter,
    maximum_filter,
)

WEB_ROOT = Path(__file__).resolve().parent.parent


def dome(xn: np.ndarray, yn: np.ndarray, cx: float, cy: float, rx: float, ry: float, power: float = 0.52) -> np.ndarray:
    r2 = ((xn - cx) / rx) ** 2 + ((yn - cy) / ry) ** 2
    val = np.clip(1.0 - r2, 0.0, 1.0)
    return np.power(val, power)


def sample_backdrop(arr: np.ndarray) -> np.ndarray:
    corners = np.concatenate(
        [
            arr[:24, :24].reshape(-1, 3),
            arr[:24, -24:].reshape(-1, 3),
            arr[-24:, :24].reshape(-1, 3),
            arr[-24:, -24:].reshape(-1, 3),
        ],
        axis=0,
    )
    return np.median(corners, axis=0)


def build_anatomical_relief(
    xn: np.ndarray,
    yn: np.ndarray,
    binary: np.ndarray,
    profile: str,
) -> np.ndarray:
    """结合自动轮廓边界框与体型预设，生成平滑的头/鼻/躯干/四肢立体高度场。"""
    ys, xs = np.where(binary)
    if len(xs) == 0:
        raise ValueError("未能从纯色底板分离前景动物，请检查背景是否与四角一致。")

    h, w = binary.shape
    x0, x1 = xs.min() / w, xs.max() / w
    y0, y1 = ys.min() / h, ys.max() / h
    cx = (x0 + x1) * 0.5
    bw = max(x1 - x0, 0.15)
    bh = max(y1 - y0, 0.15)

    # 基于真实轮廓的距离变换提供自然球面鼓起基底
    edt = distance_transform_edt(binary).astype(np.float32)
    edt_norm = np.clip(edt / max(float(edt.max()), 1.0), 0.0, 1.0)
    pillow_base = 0.42 + 0.34 * np.power(edt_norm, 0.65)

    if profile == "tall":
        # 长颈/长耳类（长颈鹿、袋鼠、兔子等）：头区略靠中上，鼻吻突出，颈部柔和过渡
        head_cy = y0 + bh * 0.33
        muzzle_cy = y0 + bh * 0.44
        torso_cy = y0 + bh * 0.78
        head = 0.88 * dome(xn, yn, cx, head_cy, bw * 0.36, bh * 0.24, 0.45)
        muzzle = 1.00 * dome(xn, yn, cx, muzzle_cy, bw * 0.20, bh * 0.12, 0.5)
        neck = 0.72 * dome(xn, yn, cx, y0 + bh * 0.58, bw * 0.18, bh * 0.20, 0.5)
        torso = 0.68 * dome(xn, yn, cx, torso_cy, bw * 0.34, bh * 0.22, 0.5)
        paws = 0.82 * dome(xn, yn, cx, y0 + bh * 0.86, bw * 0.32, bh * 0.14, 0.55)
        sculpt = np.maximum.reduce([pillow_base, head, muzzle, neck, torso, paws])
    elif profile == "bird":
        # 鸟类团子：圆润整体 + 居中前凸鸟喙
        head_cy = y0 + bh * 0.38
        beak_cy = y0 + bh * 0.44
        torso_cy = y0 + bh * 0.68
        head = 0.88 * dome(xn, yn, cx, head_cy, bw * 0.38, bh * 0.28, 0.45)
        beak = 1.00 * dome(xn, yn, cx, beak_cy, bw * 0.14, bh * 0.10, 0.5)
        torso = 0.76 * dome(xn, yn, cx, torso_cy, bw * 0.42, bh * 0.30, 0.5)
        sculpt = np.maximum.reduce([pillow_base, head, beak, torso])
    else:
        # round：经典二头身坐姿团子（老虎、大熊猫、狮子、考拉、赤狐等）
        head_cy = y0 + bh * 0.34
        muzzle_cy = y0 + bh * 0.44
        torso_cy = y0 + bh * 0.74
        head = 0.88 * dome(xn, yn, cx, head_cy, bw * 0.44, bh * 0.32, 0.45)
        muzzle = 1.00 * dome(xn, yn, cx, muzzle_cy, bw * 0.22, bh * 0.15, 0.5)
        torso = 0.68 * dome(xn, yn, cx, torso_cy, bw * 0.38, bh * 0.26, 0.5)
        paws = 0.82 * dome(xn, yn, cx, y0 + bh * 0.84, bw * 0.34, bh * 0.16, 0.55)
        sculpt = np.maximum.reduce([pillow_base, head, muzzle, torso, paws])

    return sculpt


def generate_depth(
    animal_id: str,
    idle_path: Path,
    out_path: Path,
    profile: str,
    union_happy: bool,
    bg_threshold: float,
) -> None:
    if not idle_path.exists():
        raise FileNotFoundError(f"未找到基准图：{idle_path}")

    img = Image.open(idle_path).convert("RGB")
    w, h = img.size
    arr = np.asarray(img, dtype=np.float32)
    bg = sample_backdrop(arr)
    dist_bg = np.linalg.norm(arr - bg[None, None, :], axis=2)

    happy_path = out_path.parent / "happy.jpg"
    if union_happy and happy_path.exists():
        happy_arr = np.asarray(
            Image.open(happy_path).convert("RGB").resize((w, h), Image.Resampling.LANCZOS),
            dtype=np.float32,
        )
        dist_bg = np.maximum(dist_bg, np.linalg.norm(happy_arr - bg[None, None, :], axis=2))

    y_grid, x_grid = np.mgrid[0:h, 0:w].astype(np.float32)
    xn = x_grid / w
    yn = y_grid / h

    binary = binary_fill_holes(dist_bg > bg_threshold)
    sculpt = build_anatomical_relief(xn, yn, binary, profile)

    # 关键防脱节步骤：轮廓向外膨胀 ~3% 画幅（1024px 约 32px）+ 平滑外延，消除描边处深度断崖
    dilate_px = max(16, int(round(w * 0.031)))
    filter_size = max(23, int(round(w * 0.044)) | 1)
    sigma_outer = max(10.0, w * 0.0195)
    sigma_inner = max(5.0, w * 0.0098)

    dilated = binary_dilation(binary, iterations=dilate_px)
    outer_mask = gaussian_filter(dilated.astype(np.float32), sigma=sigma_outer)

    inner_depth = np.where(binary, np.maximum(sculpt, 0.40), 0.0)
    propagated = maximum_filter(inner_depth, size=filter_size)
    depth = outer_mask * gaussian_filter(np.maximum(sculpt, propagated * 0.88), sigma=sigma_inner)

    max_val = float(np.max(depth))
    if max_val > 1e-5:
        depth = np.clip(depth / max_val, 0.0, 1.0)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    depth_img = Image.fromarray((depth * 255.0).astype(np.uint8), mode="L")
    depth_img = depth_img.resize((512, 512), Image.Resampling.LANCZOS)
    depth_img = depth_img.filter(ImageFilter.GaussianBlur(radius=4.0))
    depth_img.save(out_path, optimize=True)

    print(
        f"✓ 生成深度图 [{animal_id}] ({profile}) → {out_path} "
        f"({depth_img.size[0]}x{depth_img.size[1]}, range={int(np.min(depth_img))}..{int(np.max(depth_img))})"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="生成 2.5D 互动萌宠无断崖深度图（512x512 灰度 PNG）")
    parser.add_argument("animal_id", help="物种 ID（对应 public/assets/pets/<animalId>/）")
    parser.add_argument(
        "--idle",
        type=Path,
        default=None,
        help="基准静图路径，默认取 public/assets/pets/<animalId>/idle.jpg",
    )
    parser.add_argument(
        "--profile",
        choices=("round", "tall", "bird"),
        default="round",
        help="体型立体高度预设：round(团子/四足) | tall(长颈/长耳) | bird(鸟类)",
    )
    parser.add_argument(
        "--union-happy",
        action="store_true",
        help="若 happy.jpg 有明显抬爪超出原轮廓，并入 happy 前景掩码一起外扩深度",
    )
    parser.add_argument(
        "--threshold",
        type=float,
        default=13.5,
        help="与四角纯色底板分离的欧氏色差阈值（默认 13.5）",
    )
    args = parser.parse_args()

    pet_dir = WEB_ROOT / "public" / "assets" / "pets" / args.animal_id
    idle_path = args.idle if args.idle is not None else pet_dir / "idle.jpg"
    if not idle_path.is_absolute():
        idle_path = (WEB_ROOT / idle_path).resolve()
    out_path = pet_dir / "depth.png"

    generate_depth(
        animal_id=args.animal_id,
        idle_path=idle_path,
        out_path=out_path,
        profile=args.profile,
        union_happy=args.union_happy,
        bg_threshold=args.threshold,
    )


if __name__ == "__main__":
    main()
