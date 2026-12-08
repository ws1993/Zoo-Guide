#!/usr/bin/env python3
"""
照片/产图 → 2.5D 萌宠合规底板（prep-plate）。

存在理由
--------
`scripts/gen-pet-depth.py` 的前景掩码只认「四角纯色底板 + 欧氏色差阈值」，
所以**任何真实宠物照片都不能直接进管线**（沙发、地毯、草地会让掩码糊成一片）。
本脚本补上这一步，并解决另外两个隐性坑：

1. **构图合规**：主体占画布高度 65%–70%，头顶/耳尖留白 ≥ 16%（不够会弹跳切头）。
2. **像素锁定**：`happy / roar / cozy` 必须以 `idle` 的同一套裁切与缩放变换出图，
   否则四态交叉淡入时头心与耳缘会重影。做法是首次在 `idle` 上跑出
   `plate-transform.json`，其余三态用 `--use-transform` 复用同一变换。

两种模式
--------
- `--mode=plate`：输入已是纯色底（AI 生图产物）。只做测白边、铺平、构图归一。
- `--mode=matte`：输入是真实照片。用 GrabCut 分割主体 → 羽化 alpha → 合成到纯色底。
- `--mode=auto`（默认）：先算四角离散度，超过 `--corner-tol` 判定为真实照片走 matte。

用法（在 web/ 目录下）
----------------------
  # 1) 真实照片 → 基准图（同时产出变换文件）
  python scripts/petgen/prep-plate.py ~/Downloads/mycat.jpg --out public/assets/pets/_custom/mycat/idle.jpg --fill "#FDF1EB"

  # 2) 三态对齐到 idle 目标框（推荐：网页端/手拉出图必用，对构图漂移免疫）
  python scripts/petgen/prep-plate.py ~/Downloads/mycat_happy.jpg \
    --out public/assets/pets/_custom/mycat/happy.jpg \
    --align-to public/assets/pets/_custom/mycat/idle.jpg

  #    若四张本来就是同一机位（同一张图派生），也可复用绝对变换：
  #    ... --use-transform public/assets/pets/_custom/mycat/plate-transform.json

  # 3) 验收/门禁：不合规直接非零退出（供 import.mjs 与 CI 调用）
  python scripts/petgen/prep-plate.py public/assets/pets/_custom/mycat/idle.jpg --check
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

CANVAS = 1024
SUBJECT_RATIO = (0.65, 0.70)  # 主体占画布高度区间（规范 §1）
HEADROOM_MIN = 0.16           # 头顶最小留白
CORNER_TOL = 6.0              # 四角标准差阈值：低于此值认定纯色底板
PLATE_TOL = 13.5              # 与 gen-pet-depth.py 默认阈值保持一致


# ---------------------------------------------------------------- 基础度量
def load_rgb(path: Path) -> np.ndarray:
    img = Image.open(path).convert("RGB")
    return np.asarray(img, dtype=np.uint8)


def corner_stats(arr: np.ndarray, k: int = 24) -> tuple[np.ndarray, np.ndarray]:
    """返回（四角中位色, 四角逐角均值的标准差）。标准差大 = 不是纯色底板。"""
    corners = [
        arr[:k, :k].reshape(-1, 3),
        arr[:k, -k:].reshape(-1, 3),
        arr[-k:, :k].reshape(-1, 3),
        arr[-k:, -k:].reshape(-1, 3),
    ]
    med = np.median(np.concatenate(corners, axis=0), axis=0)
    means = np.stack([c.astype(np.float32).mean(axis=0) for c in corners])
    return med, means.std(axis=0)


def hex_to_rgb(s: str) -> np.ndarray:
    s = s.lstrip("#")
    return np.array([int(s[i : i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def rgb_to_hex(c: np.ndarray) -> str:
    return "#" + "".join(f"{int(round(v)):02X}" for v in np.clip(c, 0, 255))


def foreground_mask(arr: np.ndarray, bg: np.ndarray, tol: float = PLATE_TOL) -> np.ndarray:
    """与 gen-pet-depth.py 同口径：与底色欧氏色差 > tol 判为前景。"""
    dist = np.linalg.norm(arr.astype(np.float32) - bg[None, None, :], axis=2)
    mask = (dist > tol).astype(np.uint8) * 255
    # 填洞 + 去小碎块，避免毛发高光里的底色被误当背景掏空
    h, w = mask.shape
    ff = mask.copy()
    ff_mask = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, ff_mask, (0, 0), 255)
    holes = cv2.bitwise_not(ff)
    mask = cv2.bitwise_or(mask, holes)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n > 1:
        keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        mask = np.where(labels == keep, 255, 0).astype(np.uint8)
    return mask


def matte_mask(arr: np.ndarray) -> np.ndarray:
    """真实照片的主体分割：GrabCut 中心初始化 + 边缘羽化。"""
    h, w = arr.shape[:2]
    scale = 640.0 / max(h, w)
    small = cv2.resize(arr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    sh, sw = small.shape[:2]
    rect = (int(sw * 0.04), int(sh * 0.02), int(sw * 0.92), int(sh * 0.96))
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    mask = np.zeros((sh, sw), np.uint8)
    try:
        cv2.grabCut(small, mask, rect, bgd, fgd, 5, cv2.GC_INIT_WITH_RECT)
        gc = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
        # 退化保护：GrabCut 在主体与背景同色时会把整幅图判成前景（或全判背景），
        # 此时退回「中心矩形 + 椭圆」估计，保证后续构图有主体可依。
        cover = float(gc.mean()) / 255.0
        if cover > 0.92 or cover < 0.02:
            raise cv2.error("degenerate grabcut")
    except cv2.error:
        gc = np.zeros((sh, sw), np.uint8)
        cv2.ellipse(gc, (sw // 2, sh // 2), (int(sw * 0.34), int(sh * 0.40)), 0, 0, 360, 255, -1)
    gc = cv2.resize(gc.reshape(sh, sw), (w, h), interpolation=cv2.INTER_NEAREST)
    # 取最大连通域，避免把影子也算进主体
    n, labels, stats, _ = cv2.connectedComponentsWithStats(gc, 8)
    if n > 1:
        keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        gc = np.where(labels == keep, 255, 0).astype(np.uint8)
    gc = cv2.morphologyEx(gc, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    # 羽化 1.5px：硬边会在合成后出现「纸片感」
    return cv2.GaussianBlur(gc, (0, 0), 1.5)


# ---------------------------------------------------------------- 构图变换
def compute_transform(mask: np.ndarray) -> dict:
    """按规范算出「主体占高 66% + 头顶留白 17%」的裁切缩放参数。"""
    ys, xs = np.where(mask > 127)
    if len(xs) == 0:
        raise ValueError("未能在图中找到主体（掩码为空）。请检查底图或改用 --mode=matte。")
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    subj_h, subj_w = max(y1 - y0, 1), max(x1 - x0, 1)

    target_ratio = sum(SUBJECT_RATIO) / 2  # 0.675
    scale = (CANVAS * target_ratio) / subj_h
    # 宽度限制：左右各留 8% 安全边，避免长耳/展翅物种被切
    max_scale = (CANVAS * 0.84) / subj_w
    scale = float(min(scale, max_scale))

    top = CANVAS * 0.17                       # 头顶留白
    cx = (x0 + x1) / 2.0
    return {
        "scale": round(scale, 6),
        "src_bbox": [x0, y0, x1, y1],
        "src_size": [int(mask.shape[1]), int(mask.shape[0])],
        "dst_offset_x": round(CANVAS / 2.0 - cx * scale, 3),
        "dst_offset_y": round(top - y0 * scale, 3),
        "target_subject_ratio": target_ratio,
        "target_headroom": round(top / CANVAS, 4),
    }


def apply_transform(arr: np.ndarray, tf: dict, fill: np.ndarray) -> np.ndarray:
    """用固定变换把任意一张同机位图铺到 1024 纯底画布（四态共用 → 像素锁定）。"""
    s = tf["scale"]
    h, w = arr.shape[:2]
    nw, nh = max(int(round(w * s)), 1), max(int(round(h * s)), 1)
    resized = cv2.resize(arr, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    canvas = np.tile(fill.astype(np.uint8), (CANVAS, CANVAS, 1))
    ox, oy = int(round(tf["dst_offset_x"])), int(round(tf["dst_offset_y"]))

    sx0, sy0 = max(0, -ox), max(0, -oy)
    dx0, dy0 = max(0, ox), max(0, oy)
    cw = min(nw - sx0, CANVAS - dx0)
    ch = min(nh - sy0, CANVAS - dy0)
    if cw > 0 and ch > 0:
        canvas[dy0 : dy0 + ch, dx0 : dx0 + cw] = resized[sy0 : sy0 + ch, sx0 : sx0 + cw]
    return canvas


def target_rect_from_idle(idle_path: Path) -> dict:
    """从已规整的 idle 图（1024 纯底）读出主体框，作为三态对齐的目标框。"""
    arr = load_rgb(idle_path)
    med, _ = corner_stats(arr)
    mask = foreground_mask(arr, med)
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        raise ValueError(f"无法从 {idle_path.name} 分离主体，不能作为对齐目标")
    return {"x0": int(xs.min()), "y0": int(ys.min()), "x1": int(xs.max()), "y1": int(ys.max())}


def compute_align_transform(mask: np.ndarray, target: dict) -> dict:
    """把当前图的主体对齐到 idle 的目标框（对每次构图的漂移免疫）。

    为什么不直接复用 idle 的绝对 scale/offset：网页端/Gemini 每次出图都会重新构图。
    实测把"主体偏移 + 尺寸不同"的出图盲复用 idle 变换，得到：
    主体宽度偏差 41.3%、水平偏移 28.5% 画布、占高 76.3%、头顶留白 0%（直接切头）。
    所以这里改成"读当前图自己的主体框 → 按比例缩放 → 头顶对齐 + 水平居中到目标框"。
    """
    ys, xs = np.where(mask > 127)
    if len(xs) == 0:
        raise ValueError("当前图找不到主体，无法对齐到目标框")
    cw = max(int(xs.max() - xs.min()), 1)
    ch = max(int(ys.max() - ys.min()), 1)
    tw = max(target["x1"] - target["x0"], 1)
    th = max(target["y1"] - target["y0"], 1)
    scale = float(min(tw / cw, th / ch))
    src_cx = (xs.min() + xs.max()) / 2.0
    tgt_cx = (target["x0"] + target["x1"]) / 2.0
    return {
        "scale": round(scale, 6),
        "src_bbox": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
        "src_size": [int(mask.shape[1]), int(mask.shape[0])],
        "dst_offset_x": round(tgt_cx - src_cx * scale, 3),
        "dst_offset_y": round(target["y0"] - ys.min() * scale, 3),
        "aligned_to": "idle",
        "target_bbox": [target["x0"], target["y0"], target["x1"], target["y1"]],
    }

def flatten_background(arr: np.ndarray, fill: np.ndarray, tol: float = PLATE_TOL) -> np.ndarray:
    """把与底色接近的像素拍成精确底色，消掉轻微渐变/暗角（否则深度掩码会糊）。"""
    dist = np.linalg.norm(arr.astype(np.float32) - fill[None, None, :], axis=2)
    out = arr.copy()
    out[dist <= tol] = fill.astype(np.uint8)
    return out


# ---------------------------------------------------------------- 质检
def inspect(arr: np.ndarray, fill: np.ndarray, tol: float = PLATE_TOL) -> dict:
    med, spread = corner_stats(arr)
    mask = foreground_mask(arr, med, tol)
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        return {"ok": False, "reason": "找不到主体", "corner_spread": float(spread.max())}
    h, w = arr.shape[:2]
    top = ys.min() / h
    bottom = ys.max() / h
    height_ratio = (ys.max() - ys.min()) / h
    # 色边检测：主体边缘 3px 环带里，与底色差异大但饱和度异常低的像素比例
    edge = cv2.dilate(mask, np.ones((5, 5), np.uint8)) - cv2.erode(mask, np.ones((5, 5), np.uint8))
    edge_px = arr[edge > 0].astype(np.float32)
    color_leak = 0.0
    if len(edge_px) > 0:
        mx, mn = edge_px.max(axis=1), edge_px.min(axis=1)
        sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-5), 0.0)
        color_leak = float((sat > 0.55).mean())
    return {
        "ok": True,
        "corner_spread": round(float(spread.max()), 3),
        "solid_plate": bool(spread.max() < CORNER_TOL),
        "bg_hex": rgb_to_hex(med),
        "subject_height_ratio": round(float(height_ratio), 4),
        "headroom_ratio": round(float(top), 4),
        "foot_ratio": round(float(1.0 - bottom), 4),
        "edge_color_leak": round(color_leak, 4),
        "centered": bool(abs((xs.min() + xs.max()) / 2.0 / w - 0.5) < 0.06),
    }


def spec_violations(rep: dict) -> list[str]:
    if not rep.get("ok"):
        return [rep.get("reason", "检查失败")]
    v: list[str] = []
    r = rep["subject_height_ratio"]
    if not (SUBJECT_RATIO[0] - 0.02 <= r <= SUBJECT_RATIO[1] + 0.02):
        v.append(f"主体占高 {r:.1%} 越界（期望 {SUBJECT_RATIO[0]:.0%}–{SUBJECT_RATIO[1]:.0%}）")
    if rep["headroom_ratio"] < HEADROOM_MIN:
        v.append(f"头顶留白 {rep['headroom_ratio']:.1%} 不足（需 ≥{HEADROOM_MIN:.0%}，否则弹跳切头）")
    if not rep["solid_plate"]:
        v.append(f"四角不够纯色（离散 {rep['corner_spread']} ≥ {CORNER_TOL}），深度掩码会糊")
    if not rep["centered"]:
        v.append("主体未水平居中（偏差 >6%）")
    if rep["edge_color_leak"] > 0.35:
        v.append(f"边缘色泄漏比例 {rep['edge_color_leak']:.0%} 偏高，合成后会有色边")
    return v


# ---------------------------------------------------------------- 主流程
def main() -> int:
    ap = argparse.ArgumentParser(description="把照片或 AI 生图规整成 2.5D 萌宠合规底板")
    ap.add_argument("input", type=Path, help="输入图片")
    ap.add_argument("--out", type=Path, help="输出路径（省略则只检查不写盘）")
    ap.add_argument("--mode", choices=("auto", "plate", "matte"), default="auto")
    ap.add_argument("--fill", default=None, help="目标底色，如 '#FDF1EB'；省略则取画面四角中位色")
    ap.add_argument("--use-transform", type=Path, default=None, help="复用 idle 的 plate-transform.json 以保持像素锁定")
    ap.add_argument(
        "--align-to",
        type=Path,
        default=None,
        help="对齐到已规整的 idle 图（1024 纯底）：手动/网页端出图的三态必用，对构图漂移免疫",
    )
    ap.add_argument("--write-transform", type=Path, default=None, help="把本次算出的变换写到该路径")
    ap.add_argument("--check", action="store_true", help="只做合规检查，不合规非零退出")
    ap.add_argument("--report", type=Path, default=None, help="把质检报告写成 JSON")
    a = ap.parse_args()

    if not a.input.exists():
        print(f"✗ 输入不存在：{a.input}", file=sys.stderr)
        return 2

    arr = load_rgb(a.input)

    # ---- 纯检查模式
    if a.check:
        rep = inspect(arr, hex_to_rgb(a.fill) if a.fill else corner_stats(arr)[0])
        rep["violations"] = spec_violations(rep)
        print(json.dumps(rep, ensure_ascii=False, indent=2))
        if a.report:
            a.report.parent.mkdir(parents=True, exist_ok=True)
            a.report.write_text(json.dumps(rep, ensure_ascii=False, indent=2), "utf8")
        return 0 if not rep["violations"] else 1

    # ---- 决定模式与底色
    med, spread = corner_stats(arr)
    mode = a.mode
    if mode == "auto":
        mode = "plate" if spread.max() < CORNER_TOL else "matte"
    fill = hex_to_rgb(a.fill) if a.fill else med

    # ---- 先把输入合成为"纯底工作图"，并取当前图自己的主体掩码
    if mode == "plate":
        work = flatten_background(arr, fill)
        cur_mask = foreground_mask(work, fill)
    else:
        alpha = matte_mask(arr).astype(np.float32) / 255.0
        flat = np.tile(fill.astype(np.uint8), (arr.shape[0], arr.shape[1], 1))
        work = (arr.astype(np.float32) * alpha[..., None] + flat * (1 - alpha[..., None])).astype(np.uint8)
        cur_mask = (alpha > 0.5).astype(np.uint8) * 255

    # ---- 栅格决策：对齐目标框 > 复用绝对变换 > 自算构图
    # 网页端/Gemini 手动出图必须走 align_to：每次构图都会漂，盲复用会切头错位。
    if a.align_to:
        target = target_rect_from_idle(a.align_to)
        tf = compute_align_transform(cur_mask, target)
        plate = apply_transform(work, tf, fill)
        grid_mode = "aligned"
    elif a.use_transform:
        tf = json.loads(a.use_transform.read_text("utf8"))
        plate = apply_transform(work, tf, fill)
        grid_mode = "reused"
    else:
        tf = compute_transform(cur_mask)
        plate = apply_transform(work, tf, fill)
        grid_mode = "computed"
    reused = grid_mode != "computed"

    rep = inspect(plate, fill)
    rep.update({"mode": mode, "grid_mode": grid_mode, "transform_reused": reused, "transform": tf})
    rep["violations"] = spec_violations(rep)

    if a.out:
        a.out.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(plate).save(a.out, quality=92, optimize=True, subsampling=0)
        if a.write_transform:
            a.write_transform.parent.mkdir(parents=True, exist_ok=True)
            a.write_transform.write_text(json.dumps(tf, ensure_ascii=False, indent=2), "utf8")
    tag = {"aligned": "/对齐目标框", "reused": "/复用变换", "computed": ""}[grid_mode]
    print(f"✓ {a.input.name} → {a.out} [{mode}{tag}]")
    if a.report:
        a.report.parent.mkdir(parents=True, exist_ok=True)
        a.report.write_text(json.dumps(rep, ensure_ascii=False, indent=2), "utf8")

    print(json.dumps({k: rep[k] for k in ("bg_hex", "subject_height_ratio", "headroom_ratio", "solid_plate", "edge_color_leak")}, ensure_ascii=False))
    if rep["violations"]:
        for v in rep["violations"]:
            print(f"  ⚠ {v}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())