# -*- coding: utf-8 -*-
"""Create a new, fully independent question bank under site/exams/<id>/.

The new bank gets its own questions.js, index.html, manifest, service worker
and icons. Its browser storage key is unique (default quiz-v1:<id>), so its
progress, wrong book, favorites, statistics and exam history never mix with
other banks.

Example:
  python tools/add_bank.py --id new-exam --title "新考试刷题" \
      --subtitle "新考试 · 刷题" --source "新题库.pdf" \
      --data tools/new_exam.json \
      --exam '{"pass":80,"sections":[{"type":"judge","count":20,"each":1},{"type":"single","count":20,"each":2},{"type":"multi","count":10,"each":4}]}'

--data accepts either {"meta": {...}, "questions": [...]} or a bare question list.
Question ids are prefixed with "<id>-" by default (use --keep-ids to disable).
"""
import argparse
import copy
import datetime
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
EXAMS = SITE / "exams"
TYPES = ("judge", "single", "multi")
TYPE_NAMES = {"judge": "判断题", "single": "单选题", "multi": "多选题"}


def fail(msg):
    print("错误：" + msg, file=sys.stderr)
    sys.exit(1)


def resolve_input(path):
    p = Path(path)
    if p.is_absolute():
        return p
    for base in (Path.cwd(), ROOT):
        cand = base / p
        if cand.exists():
            return cand
    return Path.cwd() / p


def load_json(path):
    p = resolve_input(path)
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        fail("读取 JSON 失败 %s：%s" % (path, e))


def existing_storage_keys():
    keys = set()
    paths = [SITE / "questions.js"] + sorted(EXAMS.glob("*/questions.js"))
    for p in paths:
        try:
            m = re.search(r'"storageKey"\s*:\s*"([^"]+)"', p.read_text(encoding="utf-8"))
            if m:
                keys.add(m.group(1))
        except Exception:
            pass
    return keys


def normalize_questions(questions, prefix, keep_ids):
    counts = {t: 0 for t in TYPES}
    ids = set()
    next_no = {t: 0 for t in TYPES}

    for i, q in enumerate(questions):
        label = "第 %d 题" % (i + 1)
        if not isinstance(q, dict):
            fail(label + " 不是对象")
        t = q.get("type")
        if t not in TYPES:
            fail(label + " 的 type 必须是 judge / single / multi")
        if not isinstance(q.get("stem"), str) or not q["stem"].strip():
            fail(label + " 缺少 stem")

        qid = q.get("id")
        if not isinstance(qid, str) or not qid.strip():
            fail(label + " 缺少 id")
        if not keep_ids and not qid.startswith(prefix):
            qid = prefix + qid
        if qid in ids:
            fail("题目 id 重复：" + qid)
        q["id"] = qid
        ids.add(qid)

        if t == "judge":
            if not isinstance(q.get("answer"), bool):
                fail(qid + " 的 answer 必须是 true/false")
        else:
            opts = q.get("options")
            if not isinstance(opts, list) or len(opts) != 4 or not all(isinstance(x, str) for x in opts):
                fail(qid + " 必须正好有 4 个文字选项")
            ans = q.get("answer")
            if t == "single":
                if not isinstance(ans, int) or isinstance(ans, bool) or not (0 <= ans < 4):
                    fail(qid + " 的 answer 必须是 0-3 的整数")
            else:
                if (not isinstance(ans, list) or len(ans) < 2 or len(set(ans)) != len(ans)
                        or any(not isinstance(x, int) or isinstance(x, bool) or not (0 <= x < 4) for x in ans)):
                    fail(qid + " 的 answer 必须是 2-4 个不重复的 0-3 整数")
                q["answer"] = sorted(ans)

        counts[t] += 1
        if not isinstance(q.get("no"), int) or isinstance(q.get("no"), bool):
            next_no[t] += 1
            q["no"] = next_no[t]
        else:
            next_no[t] = max(next_no[t], q["no"])
        if q.get("origNo") is None:
            q["origNo"] = q["no"]

    return counts


def normalize_exam(exam, counts):
    if not isinstance(exam, dict):
        fail("缺少考试配置：请用 --exam 传 JSON，或在 data 的 meta.exam 里提供")
    sections = exam.get("sections")
    if not isinstance(sections, list) or not sections:
        fail("exam.sections 必须是非空数组")

    total = 0
    full = 0
    for sec in sections:
        if not isinstance(sec, dict):
            fail("exam.sections 里的每一项必须是对象")
        t = sec.get("type")
        count = sec.get("count")
        each = sec.get("each")
        if t not in TYPES:
            fail("exam.sections 的 type 必须是 judge / single / multi")
        if not isinstance(count, int) or isinstance(count, bool) or count <= 0:
            fail("exam.sections 的 count 必须是正整数")
        if not isinstance(each, (int, float)) or isinstance(each, bool) or each <= 0:
            fail("exam.sections 的 each 必须是正数")
        if count > counts[t]:
            fail("考试要求%s %d 题，但题库里只有 %d 题" % (TYPE_NAMES[t], count, counts[t]))
        total += count
        full += count * each

    if "total" in exam and exam["total"] != total:
        fail("exam.total=%s 与 sections 合计 %s 不一致" % (exam["total"], total))
    if "full" in exam and abs(exam["full"] - full) > 1e-9:
        fail("exam.full=%s 与 sections 合计 %s 不一致" % (exam["full"], full))
    exam["total"] = total
    exam["full"] = int(full) if float(full).is_integer() else full

    if exam.get("pass") is None:
        exam["pass"] = int(round(full * 0.8))
        print("提示：没有提供合格线，按 80%% 设为 %s 分" % exam["pass"])
    if (not isinstance(exam["pass"], (int, float)) or isinstance(exam["pass"], bool)
            or exam["pass"] <= 0 or exam["pass"] > full):
        fail("exam.pass 必须是 0 到 full 之间的数字")

    if "timeLimit" in exam:
        print("提示：当前页面还不支持限时交卷，exam.timeLimit 已保留但不会生效。")
    return exam


def make_index(title, subtitle):
    text = (SITE / "index.html").read_text(encoding="utf-8")
    desc = (title + ("：" + subtitle if subtitle else "") + "，手机离线可用。")
    text, n1 = re.subn(r"<title>[^<]*</title>", "<title>" + html.escape(title) + "</title>", text, count=1)
    text, n2 = re.subn(r'(<meta name="description" content=")[^"]*(")',
                       lambda m: m.group(1) + html.escape(desc) + m.group(2), text, count=1)
    text, n3 = re.subn(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*(")',
                       lambda m: m.group(1) + html.escape(title) + m.group(2), text, count=1)
    if not (n1 and n2 and n3):
        fail("site/index.html 的标题 / 描述 / 桌面名称结构和脚本预期不一样，请检查 add_bank.py")
    return text


def make_manifest(title, subtitle):
    desc = (title + ("：" + subtitle if subtitle else "") + "，手机离线可用。")
    icons = [
        {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icons/icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
        {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
    ]
    shortcuts = [
        {"name": "错题本", "url": "./index.html#/wrong", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
        {"name": "模拟测验", "url": "./index.html#/exam-intro", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
        {"name": "学习统计", "url": "./index.html#/stats", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]}
    ]
    return {
        "name": title,
        "short_name": title if len(title) <= 12 else title[:12],
        "description": desc,
        "lang": "zh-CN",
        "id": "./",
        "start_url": "./index.html#/home",
        "scope": "./",
        "display": "standalone",
        "orientation": "portrait-primary",
        "background_color": "#eef3f1",
        "theme_color": "#0d5a52",
        "categories": ["education"],
        "icons": icons,
        "shortcuts": shortcuts
    }


def main():
    ap = argparse.ArgumentParser(description="Create an independent question bank under site/exams/<id>/")
    ap.add_argument("--id", required=True, help="unique bank id, lowercase letters/digits/hyphen")
    ap.add_argument("--title", required=True)
    ap.add_argument("--subtitle", default=None)
    ap.add_argument("--brand", default=None, help="one character shown in the app icon / header")
    ap.add_argument("--source", default=None)
    ap.add_argument("--data", required=True, help="JSON file: {meta, questions} or a question list")
    ap.add_argument("--exam", default=None, help="exam config JSON string or JSON file")
    ap.add_argument("--version", default=None)
    ap.add_argument("--updated", default=None)
    ap.add_argument("--storage-key", default=None)
    ap.add_argument("--keep-ids", action="store_true", help="do not prefix question ids with <id>-")
    ap.add_argument("--force", action="store_true", help="overwrite an existing site/exams/<id>/ folder")
    args = ap.parse_args()

    bank_id = args.id.strip()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,30}", bank_id):
        fail("id 只能用小写字母、数字和短横线，长度 2-31，例如 new-exam")
    if bank_id == "chongzhuang":
        fail("chongzhuang 是根目录里的现有题库，请换一个 id")

    out = EXAMS / bank_id
    if out.exists() and not args.force:
        fail("目录已存在：%s（确实要覆盖请加 --force）" % out)

    raw = load_json(args.data)
    if isinstance(raw, list):
        meta_in = {}
        questions = raw
    elif isinstance(raw, dict):
        meta_in = raw.get("meta") or {}
        questions = raw.get("questions")
    else:
        fail("data JSON 必须是题库对象或题目数组")
    if not isinstance(questions, list) or not questions:
        fail("data 里没有题目")
    questions = copy.deepcopy(questions)

    title = args.title.strip()
    if not title:
        fail("title 不能为空")
    subtitle = args.subtitle if args.subtitle is not None else (meta_in.get("subtitle") or "")
    brand = (args.brand or meta_in.get("brand") or title[0])[0]
    source = args.source if args.source is not None else (meta_in.get("source") or "")
    version = args.version or meta_in.get("version") or "1.0.0"
    updated = args.updated or meta_in.get("updated") or datetime.date.today().isoformat()
    storage_key = args.storage_key or meta_in.get("storageKey") or ("quiz-v1:" + bank_id)

    if storage_key in existing_storage_keys():
        fail("storageKey 已被其他题库使用：%s（请换一个，避免记录混在一起）" % storage_key)

    prefix = bank_id + "-"
    counts = normalize_questions(questions, prefix, args.keep_ids)

    exam_raw = None
    if args.exam:
        s = args.exam.strip()
        if s.startswith("{"):
            try:
                exam_raw = json.loads(s)
            except Exception as e:
                fail("--exam JSON 解析失败：%s" % e)
        else:
            exam_raw = load_json(s)
    else:
        exam_raw = meta_in.get("exam")
    exam = normalize_exam(copy.deepcopy(exam_raw), counts)

    bank = {
        "meta": {
            "id": bank_id,
            "storageKey": storage_key,
            "brand": brand,
            "title": title,
            "subtitle": subtitle,
            "version": version,
            "updated": updated,
            "source": source,
            "counts": {
                "judge": counts["judge"],
                "single": counts["single"],
                "multi": counts["multi"],
                "total": len(questions),
            },
            "exam": exam,
        },
        "questions": questions,
    }

    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    # Shared static code; the per-bank behaviour comes from questions.js.
    for name in ("app.js", "styles.css", "sw.js"):
        shutil.copy2(SITE / name, out / name)

    (out / "index.html").write_text(make_index(title, subtitle), encoding="utf-8", newline="\n")
    (out / "manifest.webmanifest").write_text(
        json.dumps(make_manifest(title, subtitle), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8", newline="\n")
    js = "// 题库数据：由 tools/add_bank.py 生成。\n"
    js += "(typeof window !== \"undefined\" ? window : self).QUESTION_BANK = " + json.dumps(bank, ensure_ascii=False, indent=2) + ";\n"
    (out / "questions.js").write_text(js, encoding="utf-8", newline="\n")

    # Distinct icon: use the brand character and the same style as the 充装 bank.
    icon_cmd = [sys.executable, str(ROOT / "tools" / "make_icons.py"),
                "--out", str(out / "icons"), "--glyph", brand]
    try:
        subprocess.run(icon_cmd, check=True, cwd=str(ROOT))
    except Exception as e:
        print("提示：图标生成失败，暂时复制现有图标：%s" % e)
        shutil.copytree(SITE / "icons", out / "icons", dirs_exist_ok=True)

    print("\n已创建独立题库：%s (%s)" % (title, bank_id))
    print("目录：%s" % out)
    print("题目：判断 %d / 单选 %d / 多选 %d，共 %d 题" % (
        counts["judge"], counts["single"], counts["multi"], len(questions)))
    print("考试：%s 题，满分 %s，%s 分合格；分值 %s" % (
        exam["total"], exam["full"], exam["pass"],
        " / ".join("%s %s×%s" % (TYPE_NAMES[s["type"]], s["count"], s["each"]) for s in exam["sections"])))
    print("浏览器记录本 key：%s（和其他题库完全分开）" % storage_key)
    print("本地预览：http://127.0.0.1:8765/exams/%s/index.html" % bank_id)
    print("部署后地址：https://crisuki.github.io/chongzhuang-quiz/exams/%s/" % bank_id)


if __name__ == "__main__":
    main()
