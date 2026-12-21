# 新题库目录

以后每增加一个**完全独立**的考试，就在这里新建一个文件夹，例如 `exams/new-exam/`。每个文件夹有自己的题目、标题、图标、离线缓存和做题记录。

不要手动复制根目录的充装题库。用根目录 README 里的 `tools/add_bank.py` 来生成，它会自动设置独立的 `storageKey`、manifest 和 service worker 缓存名。
