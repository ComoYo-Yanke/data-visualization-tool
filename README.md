# 数据可视化工具

基于 Electron + Chart.js 的本地桌面数据可视化工具（v2.0.0）。

## 功能

- 直接在表格中编辑数据，支持增删行列、粘贴与拖放导入（CSV / Excel）
- 图表类型：折线图、柱状图、条形图、饼状图、环形图、散点图
- 自动统计：合计 / 平均 / 最大 / 最小
- 记录最近打开的文件（最多 10 个）

## 运行

```bash
npm install
npm start          # 启动应用
npm run dist       # 打包 Windows 安装包（输出到 dist/）
```

`node_modules/`、`dist/` 等生成物未纳入版本库，首次使用先 `npm install`。

## 技术栈

Electron 33 · Chart.js · 原生 HTML / CSS / JavaScript
