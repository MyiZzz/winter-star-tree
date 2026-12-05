# 冬夜星树

青绿、冰蓝和浅紫极光掠过雪峰，倒映在冰湖上。霜白星尘托起立体松树，香槟金光带绕过枝层，在树顶点亮五角星。

![冬夜星树的实际网页](docs/preview.jpg)

[查看星尘散开和礼物出现的实拍截图](docs/interaction.jpg)

## 玩法

- 鼠标经过枝叶时，附近星尘会沿笔迹旋流，扫过的地方留一小段逐渐消散的亮尾。拖动或按方向键可以旋转。
- 树上挂着 7 件饰物。点击、轻触或按回车，礼物从枝间随星尘散开，沿同一套轨道环绕。桌面有 42 件，普通手机宽度有 28 件，窄屏有 24 件，共 21 款。礼物、星尘和金色光带共用深度，转动时能看到它们相互遮挡。再点一次，挂饰随星尘回到原来的枝位。
- 右上角的两个图标分别重放点亮过程和开启原创铃声。
- 系统开启「减少动态效果」时，树形直接切换，礼物静止展示。

## 本地运行

需要 Node.js 22.12+。

```bash
npm ci
npm run dev
```

`npm test` 检查礼物动画、光标轨迹和水面反射几何。`npm run build` 生成静态站点和可以直接双击的 `dist/冬夜星树.html`。正式版使用 Three.js 的 WebGL 渲染器。主树水平居中，桌面采用近景，湖岸保持水平。树枝、光带、五角星和飞行礼物使用三维顶点生成倒影。桌面在透视投影前按离水面的高度给镜像顶点施加横向偏移，保留各点的前后深度与水面接触位置。窄屏采用竖向构图。水面按视线与水平面的交点取样，用流动水纹的法线折射视线，并按视线角度调节反光强度。远山以岸线上的平面图层参与反射。缺少 WebGL2 时，由 Canvas 2D 绘制树与星海，并保留礼物的出场动画。字体、渲染库与图形均包含在离线版里。

## 设计参考

湖面更新参考了由内置 ImageGen 生成的[树影参考图](docs/reflection-reference.jpg)。正式页面以实时渲染纹理绘制倒影。

<details>
<summary>树影参考图生成提示词</summary>

Use case: stylized-concept. Create ONE original cinematic visual reference image for the reflection pass of an existing Three.js Christmas artwork. Landscape 3:2, fine-grained night photograph blended with precise luminous particles, with a dark turquoise lake below a distant blue-white mountain shore and restrained green-blue aurora. One upright Christmas fir built of icy white and jade particles, five distinct tiered boughs, a thin champagne ribbon and one small crisp five-point gold star. The tree stands on the surface, its trunk base near x=47%, y=60%. The lower 40% of the image is lake, with room to see the whole reflected tree. Focus: the actual tree reflection begins exactly under the trunk, is vertically inverted, grows narrower toward the lower right, with its reflected five-point gold star at the far, narrow, downstream tip. The tree-foot to reflected-star displacement is close to equal in screen pixels right and down, a visible 45-degree down-right axis (on 1536x1024, approx x=720→924 and y=615→819), with the reflected bases of branches staying nearly horizontal because of perspective shear. Make the reflected silhouette explicitly recognizable as one tapering set of tiers, wide shoulders closest to the trunk, around five progressively smaller connected stepped boughs below, a readable but dimmer gold star isolated against dark water at the last tip. The reflection retains the ice-green silhouette under the surface with broad calm enough regions between ripples. Clearly moving lake current shown in the image by long broken translucent turquoise wave highlights and curled fine horizontal wave crests that sweep left to right across the lower foreground. At each crest, split and gently offset the reflection by only a few pixels, with light smearing horizontally and staggered converging lines; keep the broad branch contour readable underneath. Subdued specular light, directional and irregular water flow, localized waves overlap and fade. The reflection is dimmer and softer than the source tree with warm gold at the star and a cool submerged outline. Spare, intentional composition. No second upright tree, no freestanding tree on water, no solid neon outline, no enormous star, no saturated uniformly regular lines, no arrows, words, annotations, borders, logos or watermark.

</details>

据自制概念图重排居中构图。用更亮的冰银粒子勾出松枝边缘，缩小树顶星，保留金色光带和湖面倒影。标题用 Pinyon Script，笔画带有香槟金细纹和浅青色的冰面倒光。画面仅保留 “Merry Christmas”。[生成参考图](docs/design-reference.jpg) · [字体与许可证](src/assets/pinyon-OFL.txt)

<details>
<summary>ImageGen 生成提示词</summary>

Create ONE polished wide 16:9 cinematic concept image for an original interactive Christmas WebGL artwork. This is a target design reference, not the app itself. Front-facing composition with a full freestanding tall conifer centered precisely at x=50%, art direction like a quiet winter long-exposure photograph combined with high-end real-time particles. The tree is built entirely out of highly detailed silver-white and ice-mint points of light, transparent gaps and very clear descending fir tiers. A single exceptionally thin continuous champagne-gold helix winds upward around it about six times, leading to a small crisp faceted golden five-point star. Northern lights are smoky emerald teal sweeping in a single organic arc across top with a hint of amethyst at far right, dark navy/evergreen sky. Low alpine snow silhouettes near horizon about two thirds down, a dark mirror-smooth frozen lake, a restrained reflection of the tree, two fine concentric elliptical ripples beneath it. Sparse snow in depth and soft photographic bloom while keeping background richly dark. Show an interaction moment: a small tasteful local cloud of icy gold sparks bending at the right-middle edge of the tree, and exactly a handful of recognizable miniature three-dimensional Christmas gifts gently orbiting nearby (a cranberry-red parcel with satin ivory ribbon, a gold bell, a mint ornament, a red-white candy cane, a tiny pale gold wrapped gift). Leave generous negative space around the outer scene. Along the very bottom just above frame edge, write exactly 'Merry Christmas' once in sophisticated warm ivory thin-stroke handwritten copperplate script, atmospheric and highly legible. That is the ONLY text. No UI chrome, menus, controls, captions, watermark, frame, collage, humans, characters or extra words. Artistic, festive and refined. The tree, small flying gifts and typography must remain separately readable. The current build will be styled and tuned using this visual reference.

</details>

点亮动效参考萧安的星光圣诞树，开散与悬浮礼物参考大卫·戴的节日作品。[萧安的原片](https://www.douyin.com/video/7712406250767633690) · [大卫·戴的原片](https://www.douyin.com/video/7712012515467955675)


早期构图比较过平视直影、同机位侧倾、斜侧镜面和平岸斜影。正式版保持主树直立、湖岸水平，在水面渲染向右下延伸的树影。[机位实验](https://github.com/MyiZzz/winter-star-tree/tree/codex/mirror-angle-studies)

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

### 四套渲染方案对照

同一场景的 2,400 个粒子与 42 件礼物分别用原生 WebGL2、Three.js、Canvas 2D 和 WebGPU 实现。Apple M5 上的两轮 Chrome 实验中，三个 GPU 版本均约 60 FPS。原生 WebGL2 的桌面主线程渲染调用 P95 为 0.1 毫秒，是本轮测得的最低值。当时的正式版选用原生 WebGL2。这是精简样例在该设备上的结果。切换方式、测试条件与完整数据见[四套渲染方案对照](https://github.com/MyiZzz/winter-star-tree/tree/codex/renderer-experiments/prototype/renderers)。

### Three.js 正式版

在 Apple M5 上用 Chrome 158 和 ANGLE Metal 对比 `77a0448`。桌面 1440 × 900 和手机模拟 390 × 844（DPR 2）各测两轮，第二轮交换版本顺序。Three.js 版在成树、礼物散开、持续环绕和收回时均约 60 FPS，帧间隔 P95 为 16.7–16.8 毫秒。桌面连续扫动光标时，帧间隔 P95 为 16.8 毫秒。当时的极光与倒影最高每秒更新 30 次。现在反射目标随主场景同帧更新，极光仍按 30 次每秒采样。迁移后 JavaScript gzip 体积由约 27 kB 增至 160 kB。
