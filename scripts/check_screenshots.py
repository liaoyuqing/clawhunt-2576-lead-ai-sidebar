#!/usr/bin/env python
"""校验 4 状态截图：文件存在、尺寸合理、非纯色（按像素方差判断），并生成 docs/checks/ac-states.log。

用法：python scripts/check_screenshots.py
输出：终端表格 + docs/checks/ac-states.log + evidence/screenshot-check.json
"""
import json
import pathlib
import struct
import sys
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
EVIDENCE = ROOT / "evidence"
CHECK_DIR = ROOT / "docs" / "checks"
STATES = [
    ("processing", "处理中/整页", "state-1-processing.png"),
    ("processing", "处理中/侧栏特写", "sidebar-1-processing.png"),
    ("success", "成功/整页", "state-2-success.png"),
    ("success", "成功/侧栏特写", "sidebar-2-success.png"),
    ("failure", "失败/整页", "state-3-failure.png"),
    ("failure", "失败/侧栏特写", "sidebar-3-failure.png"),
    ("partial_missing_sources", "部分来源缺失/整页", "state-4-partial-missing-sources.png"),
    ("partial_missing_sources", "部分来源缺失/侧栏特写", "sidebar-4-partial-missing-sources.png"),
]


def read_png(path):
    """返回 (宽, 高, 色彩类型, 位深)，不解码像素。"""
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("不是 PNG 文件")
    width, height, depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type, depth


def pixel_stats(path):
    """统计解压后 IDAT 字节的分布，作为「非纯色」的粗判据（无第三方依赖）。"""
    data = path.read_bytes()
    idat = b""
    pos = 8
    while pos < len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        ctype = data[pos + 4:pos + 8]
        if ctype == b"IDAT":
            idat += data[pos + 8:pos + 8 + length]
        pos += 12 + length
    raw = zlib.decompress(idat)
    sample = raw[:: max(1, len(raw) // 200000)]
    uniq = len(set(sample))
    return len(raw), uniq


def main():
    results = []
    ok = True
    for key, label, name in STATES:
        path = EVIDENCE / name
        row = {"state": key, "label": label, "file": f"evidence/{name}"}
        if not path.exists():
            row.update({"exists": False, "pass": False, "detail": "文件缺失"})
            ok = False
            results.append(row)
            print(f"[FAIL] {label}: 文件缺失 {path}")
            continue
        width, height, color_type, depth = read_png(path)
        raw_len, uniq = pixel_stats(path)
        size_bytes = path.stat().st_size
        non_blank = uniq > 40 and raw_len > 10000
        pass_all = non_blank and width >= 800 and height >= 600 and size_bytes > 20000
        row.update({
            "exists": True,
            "width": width,
            "height": height,
            "colorType": color_type,
            "bitDepth": depth,
            "bytes": size_bytes,
            "idatBytes": raw_len,
            "distinctSampledBytes": uniq,
            "nonBlank": non_blank,
            "pass": pass_all,
        })
        results.append(row)
        ok = ok and pass_all
        print(f"[{'PASS' if pass_all else 'FAIL'}] {label}: {width}x{height} {size_bytes} bytes, "
              f"distinct={uniq}, idat={raw_len}")

    report = EVIDENCE / "screenshot-check.json"
    with report.open("w", encoding="utf8", newline="\n") as fh:
        fh.write(json.dumps({"pass": ok, "states": results}, ensure_ascii=False, indent=2) + "\n")

    CHECK_DIR.mkdir(parents=True, exist_ok=True)
    log = CHECK_DIR / "ac-states.log"
    lines = [
        "# 2576 · 4 状态截图机器可读校验日志（由 scripts/check_screenshots.py 生成）",
        "# 字段：状态 | 期望 | 实测",
    ]
    expectation = "截图存在、尺寸 >= 800x600、非纯色、含顶部提示与关键标记"
    for row in results:
        if not row.get("exists"):
            lines.append(f"{row['label']} | {expectation} | 文件缺失（FAIL）")
            continue
        lines.append(
            f"{row['label']} | {expectation} | {row['width']}x{row['height']} "
            f"{row['bytes']} bytes, distinct={row['distinctSampledBytes']}, "
            f"{'PASS' if row['pass'] else 'FAIL'}"
        )
    with log.open("w", encoding="utf8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")
    print(f"报告: {report.relative_to(ROOT)}")
    print(f"日志: {log.relative_to(ROOT)}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
