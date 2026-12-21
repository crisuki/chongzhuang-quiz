# -*- coding: utf-8 -*-
"""Build the final site/questions.js from 充装.pdf.

Run:  python tools/extract_questions.py
"""
import io
import json
import re
import sys

from pypdf import PdfReader

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

PDF = "充装.pdf"
VERSION = "1.1.0"
UPDATED = "2026-12-21"

# Wording problems in the source PDF that should be shown to the learner.
NOTES = {
    "judge:9": "原文设备编号写作“CO2A/B/C”，题库其他题目写作“C02A/B/C”，写法不一致，建议按现场设备位号确认。",
    "judge:12": "原文表述为“汇流排是否有泄露的压力需小于4.0MPa”，语句不太通顺，答案按原文录入。",
}


def clean(text):
    text = text.replace(",", "，").replace(";", "；").replace(":", "：")
    text = text.replace("Mpa", "MPa")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def ensure_period(text):
    text = text.rstrip()
    if not text:
        return text
    if text[-1] in "。！？.!?":
        return text
    if text[-1] == "）":
        return text[:-1] + "）。"
    return text + "。"


r = PdfReader(PDF)
pages = []
for p in r.pages:
    t = p.extract_text() or ""
    pages.append("".join(line.strip() for line in t.splitlines()))
full = "".join(pages)

i_judge = full.index("判断题")
i_single = full.index("选择题")
i_multi = full.index("多选题")
segments = {
    "judge": full[i_judge + len("判断题"):i_single].rstrip("二：: "),
    "single": full[i_single + len("选择题"):i_multi].rstrip("三：: "),
    "multi": full[i_multi + len("多选题"):],
}

EXPECTED = {
    "judge": list(range(1, 21)) + list(range(23, 47)),
    "single": list(range(1, 52)),
    "multi": list(range(1, 23)),
}

MARKER = re.compile(r"(\d{1,2})\s*[：:.．、]\s*[：:.．]?\s*")


def split_by_numbers(seg, expected):
    """Return list of (number, chunk) by consuming markers in expected order."""
    out = []
    pos = 0
    for n in expected:
        found = None
        for m in MARKER.finditer(seg, pos):
            if int(m.group(1)) != n:
                continue
            after = seg[m.end():m.end() + 1]
            if after.isdigit():
                continue
            found = m
            break
        if found is None:
            raise SystemExit("marker not found: %r after pos %d near %r" % (n, pos, seg[pos:pos + 80]))
        out.append((n, found))
        pos = found.end()
    chunks = []
    for k, (n, m) in enumerate(out):
        end = out[k + 1][1].start() if k + 1 < len(out) else len(seg)
        chunks.append((n, seg[m.end():end].strip()))
    return chunks


def parse_judge(chunks):
    qs = []
    for n, c in chunks:
        m = re.search(r"[（(]\s*([√Xx×])\s*[)）]\s*$", c)
        if not m:
            raise SystemExit("judge answer not found: %r" % c)
        stem = ensure_period(clean(c[:m.start()]))
        ans = m.group(1) in "√"
        qs.append({"type": "judge", "origNo": n, "stem": stem, "answer": ans})
    return qs


def parse_choice(chunks):
    qs = []
    for n, c in chunks:
        if n == 51:
            # Source PDF omits the dots after B/C/D in this question.
            c = (c.replace("A.无毒、不可燃B有毒", "A.无毒、不可燃B.有毒")
                  .replace("C有毒", "C.有毒").replace("D腐蚀性", "D.腐蚀性"))
        ans_matches = list(re.finditer(r"[（(]\s*([A-D])\s*[)）]", c))
        if not ans_matches:
            raise SystemExit("choice answer not found: %r" % c)
        m = ans_matches[0]
        for cand in ans_matches:
            rest = c[cand.end():]
            if re.match(r"^\s*[。.，,]?\s*[A-D]\s*[.．、]", rest):
                m = cand
                break
        # Keep the exam-style blank in the stem instead of dropping the answer.
        c_blank = c[:m.start()] + "（ ）" + c[m.end():]
        om = re.search(r"[A-D]\s*[.．、]", c_blank)
        if not om:
            raise SystemExit("choice options not found: %r" % c)
        stem = ensure_period(clean(c_blank[:om.start()]))
        opt_text = c_blank[om.start():]
        parts = [p for p in re.split(r"(?=[A-D]\s*[.．、])", opt_text) if p.strip()]
        labels, opts = [], []
        for p in parts:
            mm = re.match(r"([A-D])\s*[.．、]\s*(.*)$", p, re.S)
            labels.append(mm.group(1))
            opts.append(clean(mm.group(2)))
        if labels != ["A", "B", "C", "D"]:
            raise SystemExit("choice option labels odd for %d: %r" % (n, labels))
        qs.append({"type": "single", "origNo": n, "stem": stem, "options": opts,
                   "answer": "ABCD".index(m.group(1))})
    return qs


def parse_multi(chunks):
    qs = []
    for n, c in chunks:
        if n == 21:
            # Source PDF omits the dots after every option letter here.
            c = (c.replace("A纯度", "A.纯度").replace("B氩", "B.氩")
                  .replace("CCO2", "C.CO2").replace("D水分", "D.水分"))
        ans_matches = list(re.finditer(r"[（(]\s*([A-D]{1,4})\s*[)）]", c))
        if not ans_matches:
            raise SystemExit("multi answer not found: %r" % c)
        m = ans_matches[0]
        c_blank = c[:m.start()] + "（ ）" + c[m.end():]
        om = re.search(r"[A-D]\s*[.．、]", c_blank)
        if not om:
            raise SystemExit("multi options not found: %r" % c)
        stem = ensure_period(clean(c_blank[:om.start()]))
        opt_text = c_blank[om.start():]
        parts = [p for p in re.split(r"(?=[A-D]\s*[.．、])", opt_text) if p.strip()]
        labels, opts = [], []
        for p in parts:
            mm = re.match(r"([A-D])\s*[.．、]\s*(.*)$", p, re.S)
            labels.append(mm.group(1))
            opts.append(clean(mm.group(2)))
        if labels != ["A", "B", "C", "D"]:
            raise SystemExit("multi option labels odd for %d: %r -- %r" % (n, labels, opt_text[:200]))
        qs.append({"type": "multi", "origNo": n, "stem": stem, "options": opts,
                   "answer": [ord(ch) - 65 for ch in m.group(1)]})
    return qs


judge = parse_judge(split_by_numbers(segments["judge"], EXPECTED["judge"]))
single = parse_choice(split_by_numbers(segments["single"], EXPECTED["single"]))
multi = parse_multi(split_by_numbers(segments["multi"], EXPECTED["multi"]))

questions = []
prefix = {"judge": "J", "single": "S", "multi": "M"}
counters = {"judge": 0, "single": 0, "multi": 0}
for group in (judge, single, multi):
    for q in group:
        t = q["type"]
        counters[t] += 1
        item = {
            "id": "%s%02d" % (prefix[t], counters[t]),
            "type": t,
            "no": counters[t],
            "origNo": q["origNo"],
            "stem": q["stem"],
        }
        if t != "judge":
            item["options"] = q["options"]
        item["answer"] = q["answer"]
        note = NOTES.get("%s:%d" % (t, q["origNo"]))
        if note:
            item["note"] = note
        questions.append(item)

assert len(questions) == 117
assert len({q["id"] for q in questions}) == 117
for q in questions:
    if q["type"] == "single":
        assert 0 <= q["answer"] < len(q["options"]) == 4, q
    elif q["type"] == "multi":
        assert q["answer"] == sorted(set(q["answer"])) and len(q["answer"]) >= 2, q
        assert max(q["answer"]) < len(q["options"]) == 4, q

bank = {
    "meta": {
        "id": "chongzhuang",
        "storageKey": "chongzhuang-quiz-v1",
        "brand": "充",
        "title": "充装刷题",
        "subtitle": "氢气 · 一氧化碳充装安全",
        "version": VERSION,
        "updated": UPDATED,
        "source": "充装.pdf",
        "counts": {"judge": len(judge), "single": len(single), "multi": len(multi), "total": len(questions)},
        "exam": {
            "total": 50,
            "pass": 80,
            "full": 100,
            "sections": [
                {"type": "judge", "count": 20, "each": 1},
                {"type": "single", "count": 20, "each": 2},
                {"type": "multi", "count": 10, "each": 4},
            ],
        },
    },
    "questions": questions,
}

with open("tools/questions_final.json", "w", encoding="utf-8") as f:
    json.dump(bank, f, ensure_ascii=False, indent=2)

js = "// 题库数据：由 tools/extract_questions.py 从 充装.pdf 生成，请勿手改。\n"
js += "(typeof window !== \"undefined\" ? window : self).QUESTION_BANK = " + json.dumps(bank, ensure_ascii=False, indent=2) + ";\n"
with open("site/questions.js", "w", encoding="utf-8", newline="\n") as f:
    f.write(js)

print("judge", len(judge), "single", len(single), "multi", len(multi), "total", len(questions))
print("notes", [q["id"] for q in questions if "note" in q])
