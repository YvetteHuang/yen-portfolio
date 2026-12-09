---
slug: work-name                 # 網址 /design/work-name；要跟 src/lib/designProjects.js 的 slug 一樣，檔名也用 slug.md
title: Work Name                # Hero 大標
subtitle: Virtual Production    # 標題下的副標（舊頁的那一行）
layout: process                 # 輕量版型；UX 案例用 case-study
theme: dark                     # 輕量頁預設深色；要白底改 light
year:                           # 可省略
category: [Virtual Production & XR]   # 對應 Design 頁分類，可多個
type: [Academic Work, Individual Work]
tools: [Tool 1, Tool 2]
heroImage: /images/design/work-name/hero.jpg
credits:                        # 可省略，例如 "Background Music: 名字"
---

<!--
使用說明
- 固定開頭（Hero、標題、副標、Type、Tools）由 frontmatter 產生；上一篇 / 下一篇依 Design 頁順序自動產生，不寫在 md 裡。
- 必填：## Overview（1–4 句）＋ 至少一個媒體。其他全部可選，依作品重點自由組合。
- ## 標題可選，用來分段（例如 Environment、Rule of Thirds）。
- 標記 [待補] 的地方代表素材不足，不要用推測內容填。
- 之後要升級成完整案例：slug 不變，layout 改成 case-study 並補寫敘事。

四種積木
1. Video：YouTube / Vimeo 網址自動嵌入；.mp4 預設自動靜音循環，加 "controls" 變成有控制列。
   ![Demo](https://www.youtube.com/watch?v=XXXX)

2. Gallery：同一行 = 並排（2–3 張），分行 = 下一排。可加小標。
   ::: gallery Sunny Lighting
   ![](a.jpg) ![](b.jpg) ![](c.jpg)
   :::

3. Compare：同一行兩張，caption 寫 Before / After，自動顯示標籤。多組就多寫幾行。
   ![Before](a.jpg) ![After](b.jpg)

4. Note：圖加旁邊一小段文字（2–4 句）。連續的 Note 自動左右交錯。
   ::: note
   ![](a.jpg) ![](b.jpg)
   兩到四句說明。
   :::
-->

## Overview
一到四句：這是什麼、你做了什麼。

![Demo](https://www.youtube.com/watch?v=XXXX)

## Section Title
::: gallery
![](/images/design/work-name/01.jpg) ![](/images/design/work-name/02.jpg) ![](/images/design/work-name/03.jpg)
:::

::: note
![](/images/design/work-name/04.jpg)
兩到四句說明。
:::
