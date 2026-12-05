# Kirito · 个人简历站 (vibe coding)

纯静态中文个人简历页，可直接部署到 GitHub Pages。无构建工具、无打包、无框架。主要用 vibe coding 完成。

## 文件

- `index.html` — 页面结构
- `styles.css` — 样式
- `main.js` — 导览、手机动画、彩蛋游戏
- `content/resume.json` — **文案与图标配置（主要改这里）**
- `assets/icons/` — App 图标（jpg / svg）
- `.nojekyll` — 让 GitHub Pages 跳过 Jekyll 处理

## 改文案 / 图标

编辑 `content/resume.json`：

- `name` / `title` / `phone` / `email` / `github`
- `notifications[]`：锁屏通知
- `chapters[]`：经历（含 `detail` 详情页字段）
- `skills`：技能栈
- `icons[]`：桌面图标顺序、`label`、`src` 路径、是否 `utility`

换图标：把图片放进 `assets/icons/`，再改对应 `icons[].src`。

`email` 或 `github` 为空字符串时，页面上不显示对应字段。

## 交互

开场打字 → 上滑解锁 → 导览经历 → 自由浏览（可点 App 详情、设置、贪吃蛇）。

## 部署到 GitHub Pages

1. 把本仓库推到 GitHub
2. 仓库 Settings → Pages
3. Source 选 **Deploy from a branch**
4. Branch 选 **main**，文件夹选 **/ (root)**
5. 保存后稍等片刻即可访问

根目录已放置空的 `.nojekyll`，避免 Jekyll 忽略下划线等文件。

## 本地预览

需要本地静态服务器（`fetch` 读 JSON，不要直接用 `file://`）：

```bash
python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080`。
