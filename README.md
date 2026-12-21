# 充装刷题（网页版）

把 `充装.pdf` 里的 117 道题做成手机优先的离线刷题页面。纯静态网页，无依赖、无后端、无账号。

## 现在就用

- 固定地址（GitHub Pages）：https://crisuki.github.io/chongzhuang-quiz/
- 源码仓库：https://github.com/crisuki/chongzhuang-quiz
- 手机扫码：打开根目录的 `充装刷题-手机扫码.png`，用微信或手机浏览器扫。
- 本机 / 同一 Wi-Fi 预览（需要本机服务器在运行）：
  - http://127.0.0.1:8765/index.html
  - http://100.81.38.90:8765/index.html

> GitHub Pages 的地址不依赖这台电脑，只要仓库和 Pages 设置还在就能一直访问。本机 / 局域网地址只用于开发预览。

## 手机安装到桌面

- **iPhone**：用 Safari 打开链接 → 点底部的“分享” → “添加到主屏幕”。
- **安卓**：用 Chrome 打开 → 右上角菜单 → “安装应用”或“添加到主屏幕”。
- 微信里也能直接刷；要装到桌面，得点右上角“…”选“在浏览器中打开”。
- 第一次打开需要联网；之后题目和页面会缓存到本地，断网也能用。

## 功能

- **练习方式**：顺序练习、随机练习、智能练习（优先没掌握的题）、判断题 / 单选题 / 多选题专练、错题重练、收藏重练、背题模式。
- **答题反馈**：判断题两个大按钮；单选题点选项立刻判；多选题选完提交。答对变绿，答错标红并给出正确答案，多选题会指出你的答案和正确答案。
- **选项乱序**：单选、多选题的选项默认随机排列，避免靠位置记答案；设置里可以关。
- **答题卡**：随时看已答 / 答对 / 答错 / 未答，点题号跳题。
- **看答案**：不会的题可以点“看答案”，会记入错题本。
- **自动保存**：每答一题都会保存；刷新、切出页面、关掉浏览器后回来能接着做。
- **错题本**：答错自动加入；同一题连续答对 2 次自动移出；也可以手动移出；可按题型筛选。
- **收藏夹**：练题时点右上角的星星收藏。
- **掌握度**：每道题有“未练 / 练过 / 已掌握”三种状态，“连续答对 2 次”算已掌握。首页显示总进度。
- **学习统计**：累计答题、总正确率、已练题目、已掌握、各题型掌握度和正确率、近 7 天练习量、模拟测验记录。
- **背题模式**：直接显示题目和正确答案，不计入练习记录。
- **模拟测验**：每次随机抽 50 题；可标记题目、跳题、修改答案；交卷后给出分数、分题型得分和逐题回顾。
- **其他**：大字模式、清除练习记录（二次确认）、PWA 离线缓存。

## 模拟测验计分

原 PDF 没有说明每种题型的分值，这里按下面的方案凑满 100 分：

| 题型 | 题量 | 每题分值 | 小计 |
| --- | --- | --- | --- |
| 判断题 | 20 题 | 1 分 | 20 分 |
| 单选题 | 20 题 | 2 分 | 40 分 |
| 多选题 | 10 题 | 4 分 | 40 分 |
| 合计 | 50 题 | | 100 分 |

- 多选题全部选对才得分，少选、多选、错选都不得分。
- 答错或不答不得分；80 分及以上合格。
- 每次按题型分别随机抽题，同一场考试里不会出现重复题。
- 不限时，交卷后统一判分。
- 错题和不答的题会进入错题本。

如果实际考试的分值不同，改 `tools/extract_questions.py` 里的 `exam` 配置后重新生成题库，或者直接改 `site/questions.js` 里 `meta.exam.sections` 的 `count` / `each`（`pass` 是合格线）。

## 题库

- 来源：`充装.pdf`，7 页。
- 共 117 题：判断题 44、单选题 51、多选题 22。
- 判断题原卷编号从 20 直接跳到 23，缺 21、22；界面重新连续编号，并保留“原卷 xx”提示。
- 两道题带“备注”，提示原文表述问题：
  - J09：原文设备编号写作 `CO2A/B/C`，题库其他题目写作 `C02A/B/C`，建议按现场设备位号确认。
  - J12：原文“汇流排是否有泄露的压力需小于 4.0MPa”语句不太通顺，答案按原文录入。
- 答案全部按原 PDF 录入，没有编造题目解析。

## 以后加新题库（多个考试）

当前充装题库仍在仓库根目录，地址不变。以后每增加一个完全不同的考试，就放在 `site/exams/<id>/` 下，每个文件夹是一套独立的刷题页面：

- 自己的 `questions.js`、标题、副标题、图标
- 自己的 `localStorage` 记录本（默认 `quiz-v1:<id>`）
- 自己的离线缓存（缓存名按目录自动生成，互不覆盖）
- 自己的 manifest / 桌面图标 / 独立网址：
  `https://crisuki.github.io/chongzhuang-quiz/exams/<id>/`
- 自己的考试配置（题型、题量、每题分值、合格线）写在 `meta.exam` 里

不要直接复制根目录的充装题库，也不要把新题追加到 `site/questions.js`；那样会共用 `chongzhuang-quiz-v1` 记录本和缓存。

新增方法（用脚本生成）：

1. 准备新题库的 JSON（`{"meta": {...}, "questions": [...]}`，或直接是题目数组）。题型是 `judge` / `single` / `multi`。
2. 运行（`--exam` 可以传文件，也可以直接传 JSON 字符串）：

   ```powershell
   python tools/add_bank.py --id new-exam --title "新考试刷题" --subtitle "新考试 · 刷题" `
     --source "新题库.pdf" --data tools/new_exam.json --exam tools/new_exam_exam.json
   ```

   考试规则 JSON 示例（`tools/demo_exam.json`）：

   ```json
   {"pass": 80, "sections": [
     {"type": "judge", "count": 20, "each": 1},
     {"type": "single", "count": 20, "each": 2},
     {"type": "multi", "count": 10, "each": 4}
   ]}
   ```

   也可以把 `exam` 直接放进题库 JSON 的 `meta.exam`，然后省略 `--exam`。
3. 脚本会生成 `site/exams/<id>/`，自动完成：题目 id 加 `<id>-` 前缀、生成独立 `storageKey`（默认 `quiz-v1:<id>`）、生成 manifest / 图标、复制页面和 SW。
4. 本地检查：打开 `http://127.0.0.1:8765/exams/<id>/index.html`，确认旧题库地址和记录不变。
5. 提交并推送：

   ```powershell
   git add site/exams/<id>
   git commit -m "Add <id> question bank"
   git push
   ```

   等 GitHub Pages 自动发布，新地址就是 `https://crisuki.github.io/chongzhuang-quiz/exams/<id>/`。

当前页面支持判断题、单选题、多选题和不限时的模拟测验。如果新考试需要限时交卷、填空题、简答题或其他题型，需要在页面代码里单独加，题库脚本不会自动变出这些功能。

## 数据与更新

- 充装题库的记录保存在浏览器 `localStorage` 的 `chongzhuang-quiz-v1` 里，不会上传；以后新增的题库各有自己的 key。
- 换手机、换浏览器或清除浏览器数据后记录会丢失；设置里的“清除练习记录”可以手动清空。
- 改题：`tools/extract_questions.py` 负责从 PDF 生成 `site/questions.js`；也可以直接改 `site/questions.js`。
- 更新线上版本：修改该题库 `questions.js` 里的 `meta.version`（例如从 `1.1.0` 改成 `1.1.1`），service worker 的缓存名会自动跟着变。重新部署后，用户再次打开页面会自动换成新版本。
- 发布：把 `site/` 目录整个上传到 GitHub Pages、Cloudflare Pages、Netlify 等静态托管即可。页面里全部是相对路径，放在子目录也能用。需要 HTTPS，PWA 和离线缓存才能工作。
- 本地服务器重启方法：

  ```powershell
  cd site
  python -m http.server 8765 --bind 0.0.0.0
  ```

## 目录

- `site/`：可直接部署的网页
  - `index.html`、`styles.css`、`app.js`、`questions.js`
  - `manifest.webmanifest`、`sw.js`、`icons/`
  - `exams/<id>/`：以后新增的独立题库
- `tools/`：题库提取、图标 / 二维码生成、自动化测试脚本
  - `add_bank.py`：生成新的独立题库
- `充装刷题-网页版.zip`：打包好的网页（`index.html` 在压缩包根目录）
- `充装刷题-手机扫码.png`：手机扫码图
- `充装.pdf`：原始题库

## 自动化测试

已通过 576 条浏览器端断言、28 条多题库隔离断言和 390px / 360px 布局检查（含大字模式）。

```powershell
# 先在 site 目录起本地服务器（端口 8765）
node tools/test_app.js       # 练习、错题本、收藏、掌握度、117 题全量、模拟测验计分、PWA 离线
node tools/visual_check.js   # 手机宽度布局溢出检查、大字模式、截图

# 多题库隔离测试（先生成一个演示题库，测完删掉）
python tools/add_bank.py --id demo-bank --title "演示题库" --subtitle "多题库隔离测试" --source demo.json --data tools/demo_bank.json --exam tools/demo_exam.json
node tools/test_multibank.js
Remove-Item -Recurse -Force site\exams\demo-bank
```

测试脚本用 headless Chrome + CDP，Chrome 路径写在 `tools/cdp.js` 顶部；换机器时需要改成那台机器的 Chrome 路径。
