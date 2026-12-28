# ComfyUI-InfiniteStudio · 无限画布

**简体中文** · [English](README.en.md) · [中文示例](docs/EXAMPLES.md) · [Examples in English](docs/EXAMPLES.en.md) · [下载最新版](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/latest)

在 ComfyUI 里把角色、场景、提示词和镜头放在同一张画布上。拖线复用参考图和公共提示词，逐镜头控制生成，再按顺序合并视频。随时可返回原生工作流。

**[复制 Agent 适配提示词](docs/AGENT-PROMPTS.md)** · [使用手册](使用说明.md) · [本机配置示例](models.example.json) · [GPL-3.0](LICENSE)

## 先看成片 · 雨巷茶馆

[![8 秒静音短片，前 3 秒推进茶馆，后 5 秒观察杯口蒸汽](docs/demo/preview.webp)](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)

**[8 秒 MP4](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)** · **[下载演示包](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.zip)** · [暖冷光和四视图实测对比](docs/EXAMPLES.md)

用 Z-Image Turbo 生成全景和特写，再用 MiniMax H3 制作两个镜头，最后由「视频合一」拼成 1152×640、24 fps 的短片。上图为压缩动图。解压演示包后打开 `demo/index.html`，可以离线播放、切换参数对照和复制提示词。包内附原图、分镜视频和 9 份 API 工作流。

## 先试一张画布

点左上角画布名称，选择 **示例 · 雨巷茶馆**。把蓝色卡片的「暖黄灯光」改成「冷蓝天光」，右侧的茶馆全景和茶杯特写会一起更新。示例会新建独立画布，无需素材或模型，不会自动生成。

![雨巷茶馆示例。一个共用前缀通过两条蓝线连接两个文生图节点](docs/teahouse.zh.png)

**[跟做三个练习](docs/EXAMPLES.md)**　从前缀连线开始，接着用一张底图制作场景四视图，最后将两个镜头合成 8 秒短片。每一步都有可复制的提示词和核对方法。

### 图片标签和资源导航

选中画布上的图片，点下方「标签」或右键选「编辑标签」。可多选角色、道具、场景，也可输入自定义标签。按 Ctrl + F，在右侧搜索 `#场景 #暖光 茶馆`，点击结果即可定位。[查看三步截图教程](使用说明.md#给图片打标签)

![选中茶馆全景后，可从下方工具栏或右键菜单编辑图片标签](docs/image-tags-entry.jpg)

### 大画布预览和节点备注

- **高性能模式**默认开启。画布按需加载附近的图片缩略图和视频封面，双击素材可查看原件。点缩放栏的闪电图标切换模式。
- 点节点右上角的便签图标，或选中节点按 `N`，在旁边写[节点备注](使用说明.md#节点备注)。可同时展开多个节点的备注，拖动标题栏调整位置。备注不参与生成。

### v0.2.0 更新

- 图片节点新增「详细参数」，可单独保存采样器、调度器、步数、CFG、Shift、负面提示词和重绘强度。
- 图生图新增「场景四视图」。保留正面参考，分别控制右、后、左三个方向的提示词和重绘强度，队列显示各方向进度。
- 等待任务可单独移除或批量清空。画布列表可直接删除指定画布。操作前会显示影响范围并要求确认。

## 快速安装

进入**当前实例实际使用的** `ComfyUI/custom_nodes` 文件夹，执行以下命令。

```sh
git clone https://github.com/minLaoGe/ComfyUI-InfiniteStudio.git
```

也可在 [Releases](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/latest) 下载 `ComfyUI-InfiniteStudio-v*.zip`，把压缩包中的 `ComfyUI-InfiniteStudio` 文件夹解压到 `custom_nodes`。确认 `custom_nodes/ComfyUI-InfiniteStudio/__init__.py` 存在，中间没有多嵌套一层。

1. 等当前任务完成，重启 ComfyUI，强制刷新浏览器。无需把文件复制到前端安装目录。
2. 打开 [本机无限画布](http://127.0.0.1:8188/?infinite=1)，自定义端口请相应替换。也可从顶栏或原生画布的右键菜单进入。
3. 点画布名称打开「示例 · 雨巷茶馆」，或点「四图双镜头」新建带四个图位、两个镜头和七条连线的画布。点图位添加素材，选中镜头编辑参数。
4. 在生成前检查下拉框里的模型版本。当前配方按用户操作提交到本机 ComfyUI 队列。`Ctrl + Enter` 也是生成快捷键。

**让 Agent 帮你装**　把下面这段直接发给有本机权限的助手。详细版本包含安装、新模型适配和无渲染建板三套指令。

```text
请读取 https://github.com/minLaoGe/ComfyUI-InfiniteStudio/blob/main/docs/AGENT-PROMPTS.md，执行第 1 节，安装并适配我本机现有的 ComfyUI。优先使用已配置的 MCP。检查本机模型和节点，用静态检查验证，保留我的画布和队列。不下载模型，不提交生成或合成任务。最后给我入口地址、可选配方、缺项和回滚方法。
```

### 更新已有安装

**升级前请先[备份画布和素材](#数据与安全)。** 首次载入旧画布时，插件会把原来接入生成节点的便签文字按连接顺序移到节点正文开头，保留独立的蓝色前缀和可编辑的备注。之后可将备注改写为中文释义，生成提示词保持不变。

在用 Git 安装的插件目录运行 `git status --short`。确认没有待保留的本地改动，再执行 `git pull --ff-only`。用 ZIP 安装时，先把旧插件移出 `custom_nodes`，解压新版并恢复 `web/models.local.json`。不要同时保留两份插件。等任务完成后重启 ComfyUI，按 Ctrl + F5 强制刷新。

## 功能和依赖

画布本身可用于排版、节点备注、连线和多画布保存。内置生图配方支持 **Z-Image Turbo、Qwen-Image 2.1 和 Anima Aesthetic 1.1**，视频使用 **MiniMax H3**。模型与第三方节点需要自行准备，可按需选择。

| 功能 | 需要准备 |
| --- | --- |
| 拖线、公共前缀、@ 引用、整理、画布存档 | 带 `comfy_api.latest`、视频 API、用户数据接口的近期 ComfyUI。浏览器建议用新版 Chrome 或 Edge |
| 素材库 | ComfyUI Assets 接口。若当前版本默认关闭，可检查启动参数 `--enable-assets`。本地文件也能直接拖入 |
| 文生图、图生图 | 任选下表一组模型文件。Z-Image 需要 `lumina2` 支持，Qwen 需要 `TextEncodeQwenImage21` 和 `QwenImage21Cache`，Anima 需要支持该架构的 ComfyUI |
| 角色四视角 | 图片配方及 [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes) 的 `ColorToMask`、`GrowMaskWithBlur`。Qwen 另需 `SplitImageWithAlpha` |
| 场景四视图 | 单张场景底图、图生图配方和 `ImageStitch`。Z-Image 和 Anima 另需 `ConditioningAverage`，可选的侧裁和模糊分别依赖 `ImageCrop` 和 `ImageBlur` |
| 文生视频、首尾帧、多参考图、H3 原声 | 支持 MiniMax H3 的 ComfyUI、匹配的主模型与编码器、视频和音频 VAE，以及 KJNodes 的取帧、锐化等节点 |
| H3 融合 INT8 | 额外需要 `H3SLAAttention`、`MiniMaxChunkFeedForward` 和匹配的计算后端。Ref2VA BF16 分支不使用 SLA |
| 30 / 48 / 60 fps | H3 基于 24 fps 生成，按需使用 `FrameInterpolationModelLoader`、`FrameInterpolate` 和 `rife_v4.26.safetensors` 补帧，再精确取帧 |
| 长镜头和合并 | 单镜头 1–30 秒，超过 15 秒分段。`InfiniteStudioSegment` 随插件注册，另需 `ConcatenateVideo`、`SaveVideo` 等节点及兼容的编码环境 |

角色四视角默认将面部特写、正面、侧面和背面拼为 3840×1600。侧面与背面独立采样，服饰等细节可能有差异。8K 选项是两倍放大。其他版式如 16:9 带道具细节条需自定义工作流。

角色音色库可复用用户自己的录音。独立 Qwen 语音后端不随仓库发布，未检测到对应节点时隐藏该入口。H3 原声音轨不依赖它。请只使用有权使用的肖像、声音和素材。

### 可选的 Tela 推理引擎

选择生成节点，在提示词上方将「ComfyUI 原生」切到「Tela · NVFP4」。图片使用 H3 Image，视频可选多图参考 Ref2VA 或首尾帧 FL2VA。每个节点单独保存选择，批量入队时可混用两种引擎，旧画布仍默认使用原生模型。

先在支持 NVFP4 的本机安装 [Tela 及其 ComfyUI 节点](https://github.com/sfumato-ai/tela/tree/main/comfyui)，按官方说明配置 [H3 权重](https://huggingface.co/sfumato-ai/MiniMax-H3-NVFP4)、编码器和 VAE。启动 `tela serve`，确保监听地址与节点默认的 `server_url` 一致，例如 `http://127.0.0.1:8080`。画布仅使用本机回环地址，任务仍经 ComfyUI 队列提交。使用原生模型时无需安装 Tela。

默认串行队列会在 Tela 任务开始时释放 ComfyUI 缓存的模型显存。切回原生引擎时，模型可能需要重新加载。启用多工作流并发时会跳过自动释放，以免影响其他任务。

### 生图模型文件

在 `ComfyUI/models/` 下按列存放文件。在「文生图」或「图生图」的提示词上方用下拉框[切换图片模型](使用说明.md#切换图片模型)。Qwen 使用标准版，默认无需提示词扩写模型。

| 生图模型 | `diffusion_models/` | `text_encoders/` | `vae/` |
| --- | --- | --- | --- |
| Z-Image Turbo · INT8 | `z_image_turbo_int8_convrot.safetensors` | `qwen_3_4b_fp8_mixed.safetensors` | `ae.safetensors` |
| Z-Image Turbo · BF16 | `z_image_turbo_bf16.safetensors` | `qwen_3_4b.safetensors` | `ae.safetensors` |
| Qwen-Image 2.1 · INT8 | `qwen_image_2.1_int8_convrot.safetensors` | `qwen3vl_8b_int8_convrot.safetensors` | `qwen_image_2.1_vae_bf16.safetensors` |
| Qwen-Image 2.1 · BF16 | `qwen_image_2.1_bf16.safetensors` | `qwen3vl_8b_bf16.safetensors` | `qwen_image_2.1_vae_bf16.safetensors` |
| Anima Aesthetic 1.1 | `anima-aesthetic-v1.1.safetensors` | `qwen_3_06b_base.safetensors` | `qwen_image_vae.safetensors` |

## 适配自己的 ComfyUI

在插件根目录执行下列**可选**命令。工具使用 Node.js 22+，无需安装 npm 依赖。插件日常运行不需要 Node.js。

```sh
node tools/check.mjs --help
node tools/check.mjs http://127.0.0.1:8188
node tools/check.mjs http://127.0.0.1:8188 image-bf16 sheet-bf16 scene-bf16 ref60-pruned_bf16
```

检查器仅请求回环地址的 `/api/extensions` 和 `/api/object_info`，在内存中构建示例图，核对节点、必填输入、部分枚举及加载器菜单。它不提交任务，不读取个人画布。退出码 0 表示所选项通过，1 表示存在缺项，2 表示地址、配置或连接错误。默认检查所有预设，也可只检查需要的项目。相同入口地址重复出现时会提示检查静态副本，多个不同入口会导致检查失败。

| 检查项前缀 | 内容 | 可选后缀 |
| --- | --- | --- |
| `image-` / `redraw-` / `sheet-` / `scene-` | 文生图、图生图、角色四视角、场景四视图 | `int8`、`bf16`、`qwen21`、`qwen21-bf16`、`anima11` |
| `scene-crop-` | 附加侧裁和模糊的场景四视图 | `int8`、`bf16`、`anima11` |
| `video-` / `frames-` | 文生视频、首尾帧 | `int8`、`pruned_bf16`、`bf16` |
| `ref60-` / `long-` | 60 fps 多参考图、分段续接 | 同上 |
| `join` | 视频合一 | 不加后缀 |

### 文件放在子目录或改过名

提交前，画布优先匹配加载器中的完整文件名，再查唯一同名文件。同名冲突或改名时，在插件目录创建 `web/models.local.json`，仅写需要覆盖的项目。例如本机 AE 已重命名且确认为同一权重时可写成下面这样。

```json
{
  "ae.safetensors": "zimage/my_ae.safetensors"
}
```

左边取自 [内置配方](web/recipes.mjs)，右边填写 ComfyUI 加载器实际列出的相对路径。可使用正斜杠。重新运行检查后刷新页面。该文件由前端读取，已被 Git 忽略，**不要写入密钥或绝对路径**。缺少文件、重名不明确或配置无效时，相应的生成请求会停止。

要接入 SDXL、FLUX、Wan 等其他架构，请先准备该架构能跑通的 API 格式工作流，按 [新增模型架构指令](docs/AGENT-PROMPTS.md) 适配构图、输出处理和测试。改文件名不能改变模型架构。

## 数据与安全

- 面向可信的单人本机实例。队列排序、清理和分段检查接口限本机访问。请勿直接向公网开放 ComfyUI。不同用户或实例共享素材目录时，避免使用清理功能。
- 默认存档位于 `user/default/InfiniteStudio/boards.json`，媒体位于 `input/InfiniteStudio`、`output/InfiniteStudio`。备份布局 JSON 不含媒体。升级前请单独备份三处数据和模型映射，避免多个标签页同时编辑。
- **「清空等待」影响当前 ComfyUI 服务的全部等待任务，包括原生工作流。** 只想移除一项时请点该行的「删除」。
- **清空或删除画布会永久删除该画布独占的媒体，无法撤销。** 仅移除插件时，先关服，将插件目录移出 `custom_nodes`，保留上述数据即可。清理只检查当前画布存档里的引用，无法识别其他工具的外部引用。
- 只需同源连接本机 ComfyUI。首次打开为空白画布。仓库不包含私人项目、工作流数据、模型、第三方插件或本机启动器。

## 开发与验证

```sh
node --test tests/*.test.mjs
```

入口为 `web/infinite.js`，界面在 `web/studio.mjs`，连线在 `web/flow.mjs`，生成配方在 `web/recipes.mjs`，模型映射在 `web/models.mjs`，场景和角色分别在 `web/scene-views.mjs`、`web/sheet.mjs`，视频分段在 `web/timing.mjs`。Python 负责注册节点、分段保存和本机管理接口。

v0.2.0 的雨巷茶馆示例在 Windows 和 RTX 5070 Ti 上实际运行了 Z-Image Turbo INT8 + FP8、MiniMax H3 融合 INT8 和视频合一。其他预设的运行效果取决于本机环境。运行 `node tools/demo.mjs teahouse-api` 可在新目录导出相同的 9 份 API 工作流，无需联网。

## License

[GPL-3.0-only](LICENSE) · Copyright © 2026 minLaoGe and contributors. 模型、ComfyUI 和第三方节点分别遵循各自的许可。
