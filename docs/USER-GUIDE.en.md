# InfiniteStudio user guide

**English** · [简体中文](../使用说明.md) · [Installation and requirements](../README.en.md) · [Agent prompts](AGENT-PROMPTS.en.md)

Open **无限画布** from the ComfyUI toolbar or right-click menu. Alternatively, append `?infinite=1` to the homepage URL. Select **返回工作流** at the top right to return to the original graph. The Chinese labels below match the controls in the plugin.

## Make a two-shot board

![Four input slots on the left feed two shot cards on the right](canvas.png)

1. Click **四图双镜头** (Four images, two shots). This creates a separate board. If you select one to four images first, they populate the slots.
2. The left column contains **场景 A** and **场景 B** (scenes), then **角色 A** and **角色 B** (characters). Click **选择图片** to add a file or drag one in from **素材库** (Asset library).
3. Follow the seven wires. Shot A uses all four images. Shot B uses scene B and both characters. Select each shot and write its prompt in the bottom editor. Set its dimensions, duration, rate and seed independently.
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
| Draw, crop or add a note | `B` for brush, `C` to capture a region as a PNG, double-click empty space for a prompt note. Press **N** on a selected node to edit its memo. |
| Rename media | `F2`, **重命名**, or double-click the title. Enter saves and Esc cancels. **恢复原名** restores the original display name. |
| Send an asset to the node editor | **发到工作流** adds a LoadImage or LoadVideo node to the current graph. |
| Submit a job | **生成** or `Ctrl+Enter` in the main editor. This uses your local queue. |

Renaming updates bound @ mentions while preserving connections and voice assignments. It leaves the original file and submitted jobs unchanged. To copy a full prompt with line breaks and mentions, click the double-page icon. Dialogs also offer **复制文字**. If the browser blocks clipboard access, press `Ctrl+C` in the selected text field.

## Find resources on the current board

Use **资源导航** on the right or press **Ctrl+F** to search names, filenames and memo text. Filter by type and click a result to select and frame it on the canvas. Arrow keys move between results and Enter jumps to the selection. Duplicate placements remain separate. Press Escape to clear a search, then again to collapse the panel. Click **资源** to reopen it. On narrow screens the panel closes after a jump.

Under **图片**, filter by character (角色), prop (道具), scene (场景), untagged (未标记), or a custom tag. Combine filters with a name, or enter `#角色 陆川` or `#角色 #夜景` in the search box. Each hashtag must match a complete tag.

Select a canvas image and click **标签** on its toolbar, or right-click the image and choose **编辑标签**. This works with the sidebar closed. The tag icon on a sidebar image row opens the same controls. You can select multiple tags. Enter custom tags separated by spaces or commas. Press Enter to add them, then **完成** to save or Esc to cancel. **全部** and **未标记** are reserved. Tags are saved per placement and support undo and redo. Suggestions use the image name, generation settings and source nodes. Choose **清空** to keep a card untagged or **恢复自动** to use suggestions again, then confirm with **完成**.

## Review node memos

Click the note icon on a node or select it and press **N**. The panel, its text and the connector pan and scale with the canvas. Drag its heading to move it, double-click the heading to reposition it automatically, or press **Esc** to close it. The left toolbar's note icon lists detached memos. Memos are saved on the board and excluded from generation. A prompt note created by double-clicking empty space can still be wired into a prompt.

## Wire inputs and share prompts

Choose **+** on the left to add a node. Drag from **+** on a source card to a target or to empty space to create a new target. The same image can feed multiple shots. Select several images and choose **多图生视频** to create a branch. Use the arrows on input tags to reorder inputs. Double-click a wire or click **×** on its tag to disconnect it.

| On-screen mode | Input |
| --- | --- |
| 文生图 · Text to image | A prompt, with optional prefix and notes |
| 图生图 · Image to image | One source image |
| 文生视频 · Text to video | A prompt without reference images |
| 图生视频 · Image to video | One opening frame, optionally followed by one ending frame |
| 参考图生视频 · Reference video | One to nine images, in reference order |
| 视频合一 · Join videos | Two to 100 compatible clips, in playback order |

The chain icon toggles wire visibility. Input wires determine which assets a shot uses. Lines to existing results and tail frames record their origin. Hiding lines leaves the data flow intact. Use **返回工作流** for native ComfyUI port editing.

### Use a shared prefix

1. Open **+ → 前缀提示词** or click the blue T-arrow tool. Write shared style or lighting instructions. Drag the title to move it and use **放大编辑** for long text.
2. Connect the blue card to the shots that should share it. For instance, put “Ink wash, pale morning mist” on the card and “A small boat passes under a stone bridge” on a shot.
3. The editor combines nonempty prefixes in connection order, followed by notes and then the shot text. Use **‹** and **›** on blue tags to change one shot's order. Copy the combined prompt to verify it.
4. Edits update connected previews. Previously submitted jobs keep their original text. Double-click a blue wire or click **×** to remove that connection.

All five generation modes accept shared prefixes. A Chinese four-view instruction in the prefix can trigger automatic layout. Connect images and recordings separately.

## Make images and character sheets

Choose a Z-Image Turbo preset above the prompt. **老版 · INT8 + FP8** is the default. **新版 · 双 BF16** loads a BF16 model and encoder and generally needs more memory. Each card keeps its preset, including copied branches. The queue shows the model selected at submission.

For image-to-image, type **@** or select **@ 底图** and pick a thumbnail. Picking an image in text-to-image switches the mode. Select the thumbnail again to replace the source while retaining the seed, size, notes and redraw strength. A higher **重绘** value usually permits larger changes.

### Get four views in one image

1. Start with text alone or select one centered front-facing reference on white. For a headshot, choose **底图为正面头像**. For a full body with the entire head and both feet visible, choose **底图为正面全身**.
2. **For English prompts, select 四视角设定图 manually.** The automatic layout detector recognizes Chinese descriptions. Check that **四视角 · 特写 / 正面 / 侧面 / 背面** appears below the prompt before generating. Choose **普通单图** for a single image.
3. Describe age, face, hair, clothing and footwear. Avoid directions that force every view to face the camera. To select the photographic template explicitly, include `采用真人摄影`. The built-in sheet prompt defaults to a stylized 3D look.
4. The final white sheet places a face close-up on the left and front, profile and back views on the right. The close-up and front view share the refined face. Profile and back use separate samples with the same description and seed. Inspect garment details and hair for differences.
5. Native layout is 3840 × 1600. **8K 放大** doubles it to 7680 × 3200. **自动尺寸** also selects this upscale if the text mentions 8K. Keep the same seed and inputs for repeatability.

Example subject for manual four-view mode

```text
A 28-year-old ceramic artist with a square chin and a slightly raised left eyebrow. Black hair tied with a blue cloth. Short linen jacket, ochre apron, wide trousers and black cloth shoes. White studio background.
```

## Set up a video shot

Choose the preset above the prompt. Each shot and its segments keep the settings captured at submission.

| Preset | How it works |
| --- | --- |
| 老版 · 融合 INT8 | Default fused model and NVFP4 encoder. Maximum quality uses eight steps, dense PyTorch attention and H.264 CRF 10. Fast mode uses four steps and sparse attention. |
| 剪枝版 · BF16 | Pruned Ref2VA model with the BF16 text encoder. Select it only if you have the pruned weights. |
| 原版 · 双 BF16 | Original Ref2VA with Qwen3-VL 32B BF16. Choose 10, 14 or 20 steps for preview, balanced or full sampling. The default is 14. |

Use the sliders icon to adjust quality. Fewer steps reduce sampling time. Loading and decoding still take time. Under **视频细节**, **清晰** applies adaptive sharpening before interpolation. Choose **轻柔** for gentler edges or **关闭** to disable it. Set landscape or portrait dimensions in the menu. Writing a resolution in the prompt does not change the actual size.

### Bind references and set timing

- Type **@** or **＠**, or click **@ 参考图**. Filter by name, then click a thumbnail or use the arrow keys and Enter. Selecting a disconnected reference can add the wire and switch to reference-video mode.
- Click a mention thumbnail to replace it. Bindings follow the selected image even when two cards share a display name. Reordering inputs recalculates H3 reference numbers. Click an old `{{Ref 3}}` tag to reassign it. If you disconnect an image, reconnect it or remove its mention.
- Choose **展开** to enlarge the editor. Drag the top handle to adjust height. Press Esc or click **收起** to collapse.
- Enter 1–30 seconds, including fractional seconds. Set 24, 30, 48 or 60 fps. The canvas calculates frame count. New shots default to 1152 × 640 at 24 fps. Existing shots retain their dimensions and rate.
- H3 works at 24 fps. Higher rates use interpolation as needed. Ordinary shots sample by time. Shots with first and last frames preserve both endpoints.
- Shots longer than 15 seconds split automatically. A 20-second shot becomes 15 seconds plus 5 seconds. The first segment's tail guides the next segment. Reference mode keeps all reference images. A requested ending frame applies to the last segment only. Check for visible transitions.

## Assign voices and optional background audio

Unassigned speakers use H3's own voices. To request dialogue, bind a character and include a line such as `@Actor says <d>We're here.</d>`. An @ mention alone does not assign a voice sample. Check **角色音色库** for samples already assigned to the same character name.

1. Open the microphone or **+ → 录音素材**. Record or import a single speaker, preview the audio, name it and choose **保存录音卡**. A clean 3–6 second sample usually works well. The tool uses up to the first 12 seconds.
2. Drag **+** from the recording to the shot. Text-to-video and keyframe video each accept one speaker sample. Keyframe inputs remain available.
3. A single character reference can be assigned automatically. For multiple characters, drop onto a thumbnail or select a target next to the recording. Up to three samples can be attached per reference shot. Solid purple means assigned. Dashed purple means a target is still needed. Reuse a recording across shots if appropriate.
4. Double-click a purple wire to disconnect it. In **音色 / BGM**, choose **MiniMax H3 默认音色** and save to restore the default. Review any shared voice assignment for this character.
5. To mix a track you have rights to use, open **背景音乐**, choose the file, preview, adjust volume and click **保存音乐**. The source audio remains. Longer tracks use the first 30 seconds and shorter ones loop across segments. For H3-only audio, leave samples and background audio unassigned.

## Queue a batch

The three toolbar counts reflect the current board. **一键图片生成** queues every image node and **一键视频生成** queues every video node, including earlier versions and shots with results. **仅生成未出片** queues only video nodes with no video result card, including interrupted shots. Removing the last video result makes a shot eligible again.

Jobs run in numbered order, with ties sorted from top to bottom and then left to right. The buttons skip running and queued nodes. Open the queue to review submission errors. Joining clips remains a separate action.

## Monitor, resume and join

Open **队列** to see running and pending jobs. You can move a waiting canvas job to the top, up, down or to the bottom. Running jobs keep their position.

- **进行中** shows sampling steps, segment and stage. Progress is an estimate because interpolation, saving and encoding take different amounts of time.
- **强制中断** followed by **确认中断** asks ComfyUI to stop the selected running task. Pending jobs stay in the queue. The current operation may take time to stop.
- **已完成** lets you search by board, asset name or prompt, locate an item, preview it, download it or copy its prompt. Older records may lack a completion time.
- A segmented job queues its segments and final join together. After **已保存**, you can close the browser while leaving ComfyUI running. If the job fails, select the task and choose **继续生成** to resume after the last complete consecutive checkpoint. Joined filenames include `_joined`.
- To edit separate clips, create **视频合一**, connect ready videos or shot cards, and verify order and compatibility before starting the join. **接入全部镜头** adds the board's video shots or, if there are none, independent video clips. A shot connection follows the latest result. Connecting a video file pins that version. Use **自动排序** to sort by shot number or the arrows to reorder clips. **合成视频** starts the MP4 join and keeps the originals.

## Back up and clear a board

Default locations are relative to the ComfyUI data directory. Custom directories and multi-user layouts may differ.

| Data | Default path |
| --- | --- |
| Layout, prompts and file references | `user/default/InfiniteStudio/boards.json` |
| Imported files, captured frames and composites | `input/InfiniteStudio` |
| Images, video and tail frames | `output/InfiniteStudio/Images`, `Video` and `Frames` |
| Segment checkpoints | `output/InfiniteStudio/Segments` |

Boards save automatically. Avoid editing the same board in two tabs. Open the board menu and choose **备份布局 JSON** to export layout and references. Back up the media folders separately. If you move files, add them again from the library.

**Permanent cleanup bypasses the recycle bin.** Wait for active tasks to finish. Open the board menu, select **清空当前画布…** and check the board name, cards, history and file counts. Choose **取消** or press Esc to cancel.

**确定永久清空** clears cards, wires, prompts, generation records and undo history. It also deletes media exclusive to that board under the InfiniteStudio input and output directories. **同时删除这张画布** removes the board itself. Deleting the last board creates a blank one. Files referenced by other boards in the same store, external originals, unreferenced assets, separate backups and ComfyUI's global history remain. The cleanup check cannot see references from other applications or user stores.
