# InfiniteStudio user guide

**English** · [简体中文](../使用说明.md) · [Installation and requirements](../README.en.md) · [Examples](EXAMPLES.en.md) · [中文示例](EXAMPLES.md) · [Agent prompts](AGENT-PROMPTS.en.md)

Open **无限画布** from the ComfyUI toolbar or right-click menu. Alternatively, append `?infinite=1` to the homepage URL. Select **返回工作流** at the top right to return to the original graph. The Chinese labels below match the controls in the plugin.

[High performance](#high-performance-mode) · [Image tags](#tag-images-on-the-canvas) · [Node notes](#node-notes) · [Shared prompts](#use-a-shared-prefix) · [Image settings](#adjust-image-settings) · [Character views](#get-four-views-of-a-character) · [Scene views](#get-four-views-of-a-scene) · [Voices and music](#assign-voices-and-optional-background-audio) · [Queue](#monitor-resume-and-join) · [Joining clips](#join-separate-clips) · [Backup and cleanup](#back-up-and-clear-a-board)

## Start with the built-in example

Click the board title at the top left and select **Example · Rainy Teahouse** or **示例 · 雨巷茶馆**. Each creates a separate board with one shared prompt prefix, two text-to-image nodes and two blue wires. Change the lighting description on the blue card and watch both previews update. Wait for **已保存** (Saved), then refresh to check that the change and both wires persist. Opening the example needs no media files and queues no jobs. See [worked examples](EXAMPLES.en.md) for more exercises.

## High performance mode

Use the lightning bolt beside the zoom controls to toggle **高性能** (High performance). This mode is on by default. The canvas loads nearby image thumbnails and static video posters on demand. At low zoom levels, small cards may show placeholders. Zoom in for a preview or double-click an asset to open the original image or play the video. Generation and compositing still use the original files.

## Node notes

1. Click the note icon at the top right of a node or select the node and press `N`. Edit the note beside the node. You can keep several panels open at once. Drag a panel's header to move it or double-click the header to restore automatic placement.
2. Click **+** to add another note. Click **×** or the note icon again to collapse the panel. A gold dot marks nodes with notes. Notes save automatically with the board and start collapsed when you switch or reopen boards.
3. Click **复制** in the header to copy the note. For multiple notes, click **复制** beside one note or **复制全部** in the header to copy all nonempty notes. This preserves line breaks and puts a blank line between notes.
4. **Notes stay out of generation prompts.** For example, put `A small boat passes under a stone bridge.` in the node prompt and “一叶小舟穿过石桥” in the note. Write and update translations manually.

[Back up the layout and media](#back-up-and-clear-a-board) before upgrading. On first load of an older board, the plugin moves text from notes wired to a generation node to the start of its prompt in connection order. Blue prefix cards stay separate. Use the copy icon above the prompt to verify the combined text. You can still edit the original notes. Changes to a shared note appear on all its nodes. The note icon on the left toolbar shows older notes without an assigned node.

Note panels, text and connectors pan and zoom with the canvas. Use the wheel over a long note to scroll through it, or hold Ctrl while scrolling to zoom the canvas.

## Make a two-shot board

![Four input slots on the left feed two shot cards on the right](canvas.png)

1. Click **四图双镜头** (Four images, two shots). This creates a separate board. If you select one to four images first, they populate the slots.
2. The left column contains **场景 A** and **场景 B** (scenes), then **角色 A** and **角色 B** (characters). Click **选择图片** to add a file or drag one in from **素材库** (Asset library).
3. Follow the seven wires. Shot A uses all four images. Shot B uses scene B and both characters. If lines are hidden, click the chain icon on the left and press `F` to fit the board. Select each shot and write its prompt in the bottom editor. Set its dimensions, duration, rate and seed independently.
4. Wait for **已保存** (Saved). Refresh to verify the board, even if the slots are still empty. To add another shot with the same inputs, select a shot and click **复制分支** (Duplicate branch).
5. When you are ready to render, check the model files and click **生成** (Generate) on the intended shot. A short 1152 × 640, 3-second, 24 fps clip is a useful first test. A completed video also creates a final-frame card you can reuse for the next shot.

## Navigate and edit

Click the board name at the top left to switch boards or choose **新建画布** (New board). The first board opens empty. Use the pencil to rename it. Drag local files onto the board, paste a screenshot, or browse **素材库** for prior outputs and inputs. Double-click a file to preview it. You can capture a frame during video playback.

| Action | Control |
| --- | --- |
| Zoom and pan | Mouse wheel to zoom. Hold Space and drag or use the middle mouse button to pan. `H` selects the hand tool. |
| Fit everything in view | `F`. Click the minimap near the zoom controls to jump to a region. |
| Arrange by connections | **整理画布** or `Shift+F`. Undo with `Ctrl+Z`. |
| Select, extend, resize | `V`, drag across empty space, hold Shift to extend. Drag a card's lower-right handle to resize. |
| Duplicate or remove a card | `Ctrl+D` or Delete. Removing a card leaves files and active jobs intact. |
| Undo and redo | `Ctrl+Z` and `Ctrl+Y` |
| Draw, crop or edit notes | `B` for brush, `C` to capture a region as a PNG, `N` to toggle the selected node's notes. |
| Rename media | `F2`, **重命名**, or double-click the title. Enter saves and Esc cancels. **恢复原名** restores the original display name. |
| Send an asset to the node editor | **发到工作流** adds a LoadImage or LoadVideo node to the current graph. |
| Submit a job | **生成** or `Ctrl+Enter` in the main editor. This uses your local queue. |

Renaming updates bound @ mentions while preserving connections and voice assignments. It leaves the original file and submitted jobs unchanged. To copy a full prompt with line breaks and mentions, click the double-page icon. Dialogs also offer **复制文字**. If the browser blocks clipboard access, press `Ctrl+C` in the selected text field.

## Find resources on the current board

Use **资源导航** on the right or press **Ctrl+F** to search names, filenames and memo text. Filter by type and click a result to select and frame it on the canvas. Arrow keys move between results and Enter jumps to the selection. Duplicate placements remain separate. Press Escape to clear the search text, then any tag filter, then collapse the panel. Click **资源** to reopen it. On narrow screens the panel closes after a jump.

## Tag images on the canvas

Try this with the warm and cool wide shots from Rainy Teahouse. Drag them onto a board and name them **茶馆全景** and **茶馆全景 · 冷色**. You can also use your own images. No generation is required.

**1. Select an image.** Click the warm shot, then **标签** at the left end of the selection toolbar. You can also right-click the image and choose **编辑标签**. Both controls work when the sidebar is closed.

![Selected wide shot with the tag button on the toolbar and Edit tags on the context menu](image-tags-entry.jpg)

**2. Choose a category and add custom tags.** Check the preview, select **场景** (scene), enter `暖光，第一章` (warm light, chapter one), then press Enter or click **添加**. Click **完成** to save or Esc to cancel.

![Scene selected with two custom tags in the input](image-tags-editor.jpg)

Select any combination of **角色** (character), **道具** (prop) and **场景** (scene). Separate custom tags with spaces or commas. Reuse them by clicking an existing tag on another image on this board. **全部** (all) and **未标记** (untagged) are reserved filters.

**3. Find the card.** Press Ctrl+F, choose **图片** then **场景**, and search for `#暖光 茶馆`. Only the warm shot matches this example. Click the result to frame the card.

![One result in the sidebar after filtering by scene, warm light and the teahouse name](image-tags-filter.jpg)

- You can also enter `#场景 #暖光 茶馆` under **全部** or **图片**. All hashtags must match complete tags. Plain words can match part of a name. Click the tag icon on an image row to edit its tags.
- Suggestions use the image name, generation settings and source nodes. Choose **清空** to keep an image untagged or **恢复自动** to restore suggestions, then confirm with **完成**.
- The board saves tags per placement, even for copies of the same file. Undo and redo work without changing the image, prompts or connections.

## Wire inputs and share prompts

Choose **+** on the left to add a node. Drag from **+** on a source card to a target or to empty space to create a new target. The same image can feed multiple shots. Select several images and choose **多图生视频** to create a branch. Use the arrows on input tags to reorder inputs. Double-click a wire or click **×** on its tag to disconnect it.

| On-screen mode | Input |
| --- | --- |
| 文生图 · Text to image | A prompt with an optional prefix |
| 图生图 · Image to image | One image, or up to ten with Qwen outside the scene grid |
| 文生视频 · Text to video | A prompt without reference images |
| 图生视频 · Image to video | One opening frame, optionally followed by one ending frame |
| 参考图生视频 · Reference video | One to nine images, in reference order |
| 视频合一 · Join videos | Two to 100 compatible clips, in playback order |

The chain icon toggles wire visibility. Input wires determine which assets a shot uses. Lines to existing results and tail frames record their origin. Hiding lines leaves the data flow intact. Use **返回工作流** for native ComfyUI port editing.

### Use a shared prefix

1. Open **+ → 前缀提示词** or click the blue T-arrow tool. Write shared style or lighting instructions. Drag the title to move it and use **放大编辑** for long text.
2. Connect the blue card to the shots that should share it. For instance, put “Ink wash, pale morning mist” on the card and “A small boat passes under a stone bridge” on a shot.
3. The editor combines nonempty prefixes in connection order, followed by the shot text. Use **‹** and **›** on blue tags to change one shot's order. Copy the combined prompt to verify it.
4. Edits update connected previews. Previously submitted jobs keep their original text. Double-click a blue wire or click **×** to remove that connection.

All five generation modes accept shared prefixes. A Chinese four-view instruction in the prefix can trigger automatic layout. Connect images and recordings separately.

## Make images and character sheets

Select a text-to-image or image-to-image node, then choose a model from the dropdown above the prompt. The canvas selects the [matching model, encoder and VAE](../README.en.md#image-model-files). Switching model families loads that family's sampling defaults.

| Dropdown option | Steps | CFG | Sampler | Scheduler |
| --- | --- | --- | --- | --- |
| Z-Image Turbo · INT8 | 8 | 1 | `res_multistep` | `simple` |
| Z-Image Turbo · BF16 | 8 | 1 | `res_multistep` | `simple` |
| Qwen-Image 2.1 · INT8 | 25 | 1 | `euler` | `simple` |
| Qwen-Image 2.1 · BF16 | 25 | 1 | `euler` | `simple` |
| Anima Aesthetic 1.1 | 30 | 4 | `er_sde` | `simple` |

Each node keeps its selection when copied, reused or submitted in a batch. Older nodes without a selection use Z-Image Turbo · INT8. Queued jobs keep the model chosen at submission.

Type `@` and pick a thumbnail to add an image. This switches text-to-image to image-to-image. With **Qwen-Image 2.1**, repeat `@` to add up to ten references, for example `Place @Potter beside the window in @Teahouse. Keep the blue apron.` Scene grids take one source. With **Z-Image Turbo or Anima**, picking another thumbnail replaces the single source and updates its mentions.

A red node border and red `@` mark an unknown, ambiguous, disconnected or empty image reference. The message below the prompt shows the line number and cause. Click **定位** (Locate) to select the reference, then pick the intended image from the `@` menu. The warning clears automatically.

### Adjust image settings

Click **详细参数** (Details) on the image node or the sliders icon above the prompt. Choose **输出布局** (Output layout). To compare settings, fix the seed and change one parameter at a time.

- Samplers and schedulers come from your local KSampler. Standard sampling skips negative guidance at CFG 1.
- Only Z-Image shows Shift, which defaults to 3. **重绘强度** (Redraw strength) defaults to 65% for Z-Image and Anima. Lower values generally preserve more of the source.
- Qwen uses the images and prompt directly and hides redraw strength. Describe what should stay the same and what should change.

**恢复默认** (Reset) restores sampling and redraw settings. It preserves the model, dimensions, seed and prompt text, including negative and directional prompts. Clear the text fields separately when needed.

### Get four views of a character

1. Start with text alone or select a centered front-facing reference on white. For Z-Image and Anima, choose **底图为正面头像** for a headshot or **底图为正面全身** for a full body with the entire head and both feet visible.
2. **For English prompts, select 角色四视角 (Character views) manually.** The automatic layout detector recognizes Chinese descriptions. Check that **四视角 · 特写 / 正面 / 侧面 / 背面** appears below the prompt before generating. Choose **普通单图** for a single image.
3. Describe age, face, hair, clothing and footwear. Avoid directions that force every view to face the camera. To select the photographic template explicitly, include `采用真人摄影`. The built-in sheet prompt defaults to a stylized 3D look.
4. The white sheet places a face close-up on the left and front, profile and back views on the right. Qwen uses the generated front view as the reference for the other three views. Compare hair, clothing and footwear across the sheet.
5. Native layout is 3840 × 1600. **8K 放大** doubles it to 7680 × 3200. **自动尺寸** also selects this upscale if the text mentions 8K. Keep the same seed and inputs for repeatability.

Example subject for manual four-view mode

```text
A 28-year-old ceramic artist with a square chin and a slightly raised left eyebrow. Black hair tied with a blue cloth. Short linen jacket, ochre apron, wide trousers and black cloth shoes. White studio background.
```

### Get four views of a scene

1. Add one scene image, ideally 16:9 landscape. Drag from **+** on the right edge of the image to empty space and select **图生图** (Image to image) to create a node. Choose **场景四视图** (Scene views) in the layout menu. This mode needs one source image.
2. In the main prompt, describe what stays the same, such as “An empty pottery studio, pale wood furniture, gray brick floor, soft morning light.” Click **四视图参数** (View settings) and expand **右、后、左提示词** (Right, back, left prompts). Try “a row of jars against the wall” on the right, “a blue curtain across the entrance” behind the camera and “a workbench under a wide window” on the left. Blank fields use the main prompt plus a built-in direction.
3. For Qwen, use the directional prompts and proceed to the seed settings. For Z-Image or Anima, start with 65% redraw strength for the right, 75% for the back and 65% for the left. If a view repeats the front composition, raise its strength. Lower it if objects change too much. **方向权重** (Direction weight) starts at 65% directional guidance and 35% main prompt. Set it to 0% to use only the main prompt.
4. Direction seeds increment by default. Choose **三个方向相同** to reuse one seed for all three. For Z-Image and Anima, **参考图裁切** (Reference crop) defaults to the full reference. **左右等比取景** takes a matching crop from each side for the side views. **旧版侧裁拉伸** reproduces older stretched crops. Blur radius 0 disables blur.
5. Check for **场景四视图 · 1536×864** before clicking **生成**. The queue tracks three redraws, assembly and saving. You get one image with four 768 × 432 tiles.

| Left column | Right column |
| --- | --- |
| Front 0°, resized source with no sampling | Right 90° |
| Left 270° | Back 180° |

The model infers the other three views. Compare doors, objects and light across tiles for continuity. If nodes are missing, check `ImageStitch`. Z-Image and Anima also need `ConditioningAverage`, plus `ImageCrop` for side cropping and `ImageBlur` for blur.

## Set up a video shot

Choose the preset above the prompt. Each shot and its segments keep the settings captured at submission.

| Preset | How it works |
| --- | --- |
| 老版 · 融合 INT8 | Default fused model and NVFP4 encoder. Maximum quality uses eight steps, dense PyTorch attention and H.264 CRF 10. Fast mode uses four steps and sparse attention. |
| 剪枝版 · BF16 | Pruned Ref2VA model with the BF16 text encoder. Select it only if you have the pruned weights. |
| 原版 · 双 BF16 | Original Ref2VA with Qwen3-VL 32B BF16. Choose 10, 14 or 20 steps for preview, balanced or full sampling. The default is 14. |

Click **画质** on a video node or use the sliders icon. Fused INT8 lets you adjust steps and attention. Both BF16 presets offer 10, 14 or 20 steps. **套用高清** (Apply high quality) selects eight dense steps for INT8 or 20 steps for BF16 and keeps the duration, frame rate and audio track settings.

Under **视频细节**, **清晰** applies adaptive sharpening before interpolation. Choose **轻柔** for gentler edges or **关闭** to disable it. Set landscape or portrait dimensions in the menu. Writing a resolution in the prompt does not change the actual size.

### Bind references and set timing

- Type **@** or **＠**, or click **@ 参考图**. Filter by name, then click a thumbnail or use the arrow keys and Enter. Selecting a disconnected reference can add the wire and switch to reference-video mode.
- Click a mention thumbnail to replace it. Bindings follow the selected image even when two cards share a display name. Reordering inputs recalculates H3 reference numbers. Click an old `{{Ref 3}}` tag to reassign it. If you disconnect an image, reconnect it or remove its mention.
- Choose **展开** to enlarge the editor. Drag the top handle to adjust height. Press Esc or click **收起** to collapse.
- Enter 1–30 seconds, including fractional seconds. Set 24, 30, 48 or 60 fps. The canvas calculates frame count. New shots default to 1152 × 640 at 24 fps. Existing shots retain their dimensions and rate.
- H3 works at 24 fps. Higher rates use interpolation as needed. Ordinary shots sample by time. Shots with first and last frames preserve both endpoints.
- Shots longer than 15 seconds split automatically. A 20-second shot becomes 15 seconds plus 5 seconds. The first segment's tail guides the next segment. Reference mode keeps all reference images. A requested ending frame applies to the last segment only. Segmented videos support automatic encoding or CRF 10. Check for visible transitions.

## Assign voices and optional background audio

**A recording assigned to a shot takes priority over the board's voice library. H3 supplies the voice when neither is assigned.** To request dialogue, bind a character and include a line such as `@Actor says <d>We're here.</d>`. Only use voices and music you have permission to use.

### Share a voice across shots

1. Name the character image. Open **角色音色库** (Character voice library) and choose that name. Under **样音来源**, choose an existing recording or video, or click **导入音频或视频** to import a file. Select 1–12 seconds from the track. A clean 3–6 second passage is a useful starting point.
2. Preview and click **绑定到当前画布** (Bind to this board). Reference-video shots using that image name on the same board inherit the sample. Look for **全局 ✓** next to the character. Recheck matches after a rename.
3. Choose **本镜关闭** to use the H3 default in one shot or **恢复跟随** to resume the shared voice. **解除绑定** removes the board-wide binding and keeps manual shot assignments.

### Assign one shot's audio

1. Open the microphone or **+ → 录音素材**. Record or import a single speaker, preview the audio, name it and choose **保存录音卡**. A clean 3–6 second sample usually works well. The tool uses up to the first 12 seconds.
2. Drag **+** from the recording to the shot. Text-to-video and keyframe video each accept one speaker sample. Keyframe inputs remain available.
3. A single character reference can be assigned automatically. For multiple characters, drop onto a thumbnail or select a target next to the recording. Each reference shot accepts up to three voices across shared and manual assignments.
4. Double-click a solid purple wire to remove a manual assignment. A matching library voice can take effect again. Dashed purple can indicate an inherited sample or a recording still awaiting a target. Check **全局 ✓** on the character and the selector next to the recording. An unassigned clip stays unused.
5. Open **音色 / BGM** and select **背景音乐**. Choose the file, preview it, adjust volume and click **保存音乐**. The mix retains source audio. Longer tracks use the first 30 seconds and shorter ones loop across segments. Selecting **静音** under **成片音轨** skips both original audio and mixing.

The optional **声音生成** (Speech generation) control appears only with a compatible speech backend installed separately. H3 can generate audio independently.

## Queue a batch

The three toolbar counts reflect the current board. **一键图片生成** queues every image node and **一键视频生成** queues every video node, including earlier versions and shots with results. **仅生成未出片** queues only video nodes with no video result card, including interrupted shots. Removing the last video result makes a shot eligible again.

Jobs run in numbered order, with ties sorted from top to bottom and then left to right. The buttons skip running and queued nodes. Open the queue to review submission errors. Joining clips remains a separate action.

## Monitor, resume and join

Open **队列** to see running and pending jobs. You can move a waiting canvas job to the top, up, down or to the bottom. Running jobs keep their position.

- **进行中** shows sampling steps, segment and stage. Character sheets track four sampling passes. Scene views track the three new views, then assembly and saving. Percentages estimate progress. Individual stages can take very different amounts of time.
- Use **删除** on one waiting task to remove it. **清空等待** selects pending jobs from every board and ordinary workflow on this ComfyUI server. **取消** (Cancel) has initial focus. Press Esc to exit or check the count and click **确定删除**. Only selected jobs still pending are removed. Running jobs, completed results and later arrivals remain.
- **强制中断** followed by **确认中断** asks ComfyUI to stop the selected running task. Pending jobs stay in the queue. The current operation may take time to stop.
- **已完成** lets you search by board, asset name or prompt, locate an item, preview it, download it or copy its prompt. Older records may lack a completion time.
- A segmented job queues its segments and final join together. After **已保存**, you can close the browser while leaving ComfyUI running. If the job fails, select the task and choose **继续生成** to resume after the last complete consecutive checkpoint. Joined filenames include `_joined`.

### Join separate clips

1. Choose **+ → 视频合一** (Join videos) and connect video files or video-generation nodes. A file pins a specific version. A shot node uses its latest result at submission.
2. **接入全部镜头** adds the board's video shots or, if there are none, independent clips. **自动排序** uses shot numbers when all inputs are numbered. Otherwise it sorts top to bottom, then left to right. Use **↑** and **↓** to reorder or **×** to remove an input.
3. Connect 2–100 compatible clips with matching dimensions. Click each title to preview it. Wait until **待生成** (Awaiting generation) or **生成中** (Generating) clears, then click **合成视频** to create an MP4. The join keeps source audio and the original files.

## Back up and clear a board

Default locations are relative to the ComfyUI data directory. Custom directories and multi-user layouts may differ.

| Data | Default path |
| --- | --- |
| Layout, prompts, notes and file references | `user/default/InfiniteStudio/boards.json` |
| Imported files, captured frames and composites | `input/InfiniteStudio` |
| Images, video and tail frames | `output/InfiniteStudio/Images`, `Video` and `Frames` |
| Segment checkpoints | `output/InfiniteStudio/Segments` |

Boards save automatically. Avoid editing the same board in two tabs. Open the board menu and choose **备份布局 JSON** to export layout and references. Back up the media folders separately. If you move files, add them again from the library.

**Clearing or deleting a board permanently deletes its exclusive media and bypasses the recycle bin.** To remove a card while keeping its file, select the card and press Delete. Before permanent cleanup, back up both the layout and media. Wait for the board's jobs to finish or remove its pending tasks individually.

| Goal | Board menu action |
| --- | --- |
| Keep the board name and clear its contents | Select **清空当前画布…** and leave **同时删除这张画布** unchecked. |
| Delete an entire board | Click **删除** next to its name, even if another board is open. Alternatively, check **同时删除这张画布** when clearing the active board. |

**取消** (Cancel) has initial focus. Check the board name, card count, history and file counts before choosing **确定永久清空** or **确定永久删除画布**. Press Esc to cancel. Deleting the last board creates a blank one.

Both operations remove the target board's cards, wires, prompts, generation records and undo history. Files under `input/InfiniteStudio` and `output/InfiniteStudio` used exclusively by the target board and its records are deleted. Media shared with other boards in the same store, external originals, separate backups and ComfyUI's global history remain. The check cannot see references from other applications or user stores. Avoid cleanup if they share the same media folders.
