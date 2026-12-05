# 冬夜星树

极光扫过冰湖，霜白星尘托起一棵立体松树。香槟金光带绕过枝层，在树顶点亮五角星。

![冬夜星树的实际网页](docs/preview.jpg)

[查看星尘散开和礼物出现的实拍截图](docs/interaction.jpg)

## 玩法

- 鼠标经过树梢时，附近星尘会让开并亮起。拖动或按方向键可以旋转。
- 点击、轻触或按回车，树会散成星海，礼盒、雪景球、八音盒、提灯和其他挂饰随星尘飞出。桌面有 42 件，普通手机宽度有 28 件，窄屏有 24 件。21 款礼物保留远近三层，同星尘沿一套轨道持续环绕。物件朝向、亮度和大小随深度变化，前景星尘也会从礼物前方掠过。再点一次，礼物收回，星尘聚成松树。
- 右上角的两个图标分别重放点亮过程和开启原创铃声。
- 系统开启「减少动态效果」时，树形直接切换，礼物静止展示。

## 本地运行

需要 Node.js 22.12+。

```bash
npm ci
npm run dev
```

`npm test` 检查礼物渲染的动画帧生命周期。`npm run build` 生成静态站点和可以直接双击的 `dist/冬夜星树.html`。交互使用原生 WebGL2，缺少 WebGL2 时用 Canvas 画出树与星海，并保留礼物的出场动画。网页的字体和图形均可离线加载。

## 设计参考

据自制概念图重排居中构图。用更亮的冰银粒子勾出松枝边缘，缩小树顶星，保留金色光带和湖面倒影。标题用 Pinyon Script，笔画带有香槟金细纹和浅青色的冰面倒光。画面仅保留 “Merry Christmas”。[生成参考图](docs/design-reference.jpg) · [字体与许可证](src/assets/pinyon-OFL.txt)

<details>
<summary>ImageGen 生成提示词</summary>

Create ONE polished wide 16:9 cinematic concept image for an original interactive Christmas WebGL artwork. This is a target design reference, not the app itself. Front-facing composition with a full freestanding tall conifer centered precisely at x=50%, art direction like a quiet winter long-exposure photograph combined with high-end real-time particles. The tree is built entirely out of highly detailed silver-white and ice-mint points of light, transparent gaps and very clear descending fir tiers. A single exceptionally thin continuous champagne-gold helix winds upward around it about six times, leading to a small crisp faceted golden five-point star. Northern lights are smoky emerald teal sweeping in a single organic arc across top with a hint of amethyst at far right, dark navy/evergreen sky. Low alpine snow silhouettes near horizon about two thirds down, a dark mirror-smooth frozen lake, a restrained reflection of the tree, two fine concentric elliptical ripples beneath it. Sparse snow in depth and soft photographic bloom while keeping background richly dark. Show an interaction moment: a small tasteful local cloud of icy gold sparks bending at the right-middle edge of the tree, and exactly a handful of recognizable miniature three-dimensional Christmas gifts gently orbiting nearby (a cranberry-red parcel with satin ivory ribbon, a gold bell, a mint ornament, a red-white candy cane, a tiny pale gold wrapped gift). Leave generous negative space around the outer scene. Along the very bottom just above frame edge, write exactly 'Merry Christmas' once in sophisticated warm ivory thin-stroke handwritten copperplate script, atmospheric and highly legible. That is the ONLY text. No UI chrome, menus, controls, captions, watermark, frame, collage, humans, characters or extra words. Artistic, festive and refined. The tree, small flying gifts and typography must remain separately readable. The current build will be styled and tuned using this visual reference.

</details>

点亮动效参考萧安的星光圣诞树，开散与悬浮礼物参考大卫·戴的节日作品。[萧安的原片](https://www.douyin.com/video/7712406250767633690) · [大卫·戴的原片](https://www.douyin.com/video/7712012515467955675)


## 性能验证

以下为首个原生 WebGL 版本 `9d59720` 对比提交 `a03ea85` 的记录。Apple M5 上用 Chrome 158 和 ANGLE Metal 对比。两轮交换运行顺序，每次启用新浏览器上下文，预热 0.9 秒后采样静置 2.4 秒。移动端为 Chrome 尺寸和 DPR 模拟。

| 静置指标 | 桌面 1440 × 900 | 移动 390 × 844 |
| --- | ---: | ---: |
| 主线程任务耗时（毫秒/秒） | 64.60 → 31.86 | 69.92 → 25.50 |
| Canvas2D 绘制命令（次/秒） | 2,047 → 0 | 2,033 → 0 |
| WebGL 绘制提交（次/秒） | 480 → 120 | 478 → 120 |
| 帧间隔 P95（毫秒） | 16.75 → 16.80 | 16.70 → 16.75 |

静置帧率均约 60 FPS。生产 JavaScript 从 553,645 字节降到 28,965 字节，gzip 后从 139,121 降到 12,612 字节。当时的预烘焙背景只在尺寸改变时绘制，礼物复用图块并只清除上一帧实际画过的区域。现在的极光纹理在低分辨率上更新，礼物与星尘在同一个 WebGL 上下文中绘制。

桌面点击阶段复测两轮。相对上一版的星海切换，新增礼物后的 Canvas2D 绘制命令由约 2,059 降到 571 次/秒。礼物画布每次清除的面积平均约占全屏 7.7%。这段动画的 Chrome GPU 进程 CPU 用时从 132.5 增至 216.0 毫秒/秒，帧率从 60.0 到 59.7 FPS。

新增环绕礼物和流动极光后，对照 `4a5cdce` 在同一台 Mac 上复测。持续星海仍约为 60 FPS。桌面和移动尺寸模拟的 P95 帧间隔分别为 16.8 和 16.7 毫秒。礼物飞出阶段的 Canvas2D 绘制降为零，持续环绕时增加了 WebGL 绘制。桌面首次出场测到一次 33.4 毫秒帧间隔。
