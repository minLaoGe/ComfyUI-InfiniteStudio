# Rainy Teahouse · From two blue wires to a short film

**English** · [简体中文](EXAMPLES.md) · [Install and check models](../README.en.md) · [Full user guide](USER-GUIDE.en.md)

The first exercise needs no weights or media. The other two work independently with your own pictures. **生成** (Generate) and **合成视频** (Join videos) submit real jobs to your local ComfyUI instance. Chinese labels below match the controls on screen.

**[Watch or download the eight-second MP4](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)** · [Full demo with images, source clips and nine API graphs](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.zip)

Extract the demo ZIP and open `demo/index.html`. Select a shot under the player to jump to it. Choose **Shared prefix** or **Scene views** to compare versions and copy the exact prompts. The viewer runs offline without a GPU.

These are actual ComfyUI outputs made with this repository’s graph builders. The images below are compressed previews. The ZIP includes full-size PNGs and MP4s. The renders used the Chinese prompts in **示例 · 雨巷茶馆**. The English board and instructions below translate them, so the results may differ.

## 1. Change the light in two shots at once

Open Infinite Canvas. Click the **current board name at the top left → Example · Rainy Teahouse**. Each click creates a separate board with three cards and two blue wires.

![The blue prefix card feeds both the wide shot and the close-up. The two cards keep their own text.](teahouse.en.png)

| Card | Prompt |
| --- | --- |
| Blue prefix | Watercolor, mist after the morning rain, warm lantern light. |
| A · Wide shot | An empty teahouse seen from the door. Windows on the left, tea shelves on the right, a round window ahead. |
| B · Close-up | A celadon cup on a wooden table by the window. A curl of steam rises from the rim. |

1. Replace “warm lantern light” with “cool blue daylight” on the blue card. Both previews should update. Select B. The bottom editor still contains only the cup description.
2. Double-click the blue wire to B. A keeps the lighting instructions and B loses them. Drag from **+** on the blue card back to B to reconnect it.
3. Select A and click the copy icon above the bottom editor. Paste into a text editor. The combined prompt should read as follows.

```text
Watercolor, mist after the morning rain, cool blue daylight.
An empty teahouse seen from the door. Windows on the left, tea shelves on the right, a round window ahead.
```

4. Wait for **已保存** (Saved) and refresh. Check that both wires and the edited text return. If necessary, toggle the chain icon on the left and press F to fit all cards.
5. With Z-Image Turbo installed, click **生成** on A or B **on the card itself**. Both shots start at 1280 × 720 in single-image mode with seed 428. To compare models, select A, click **复制分支** (Duplicate branch) and change only the model on the copy.

To build the example from scratch, select **+ → 前缀提示词** (Prompt prefix) and enter the first row of the table. Drag from the card’s right-hand **+** to empty space and choose **文生图** (Text to image). Repeat to create the second shot. Put the A and B descriptions in their respective editors.

### Results from changing one lighting phrase

We used Z-Image Turbo INT8 + FP8, eight steps, CFG 1, Shift 3, `res_multistep` and `simple`. Both shot descriptions and the seed stayed fixed.

| A · Wide shot | B · Close-up |
| --- | --- |
| ![Warm lantern light over the doorway and round window](demo/wide.webp) | ![Steam above a cup in warm light](demo/cup.webp) |
| ![Cool daylight through the round window](demo/wide-cool.webp) | ![Cool daylight with hills beyond the window](demo/cup-cool.webp) |

The top row uses warm lantern light. The bottom row uses cool daylight. Notice the hills and the extra saucer in the cooler close-up. A fixed seed makes comparisons easier, but prompt edits can still change props. Use **the warm pair in the top row** for the next exercises.

## 2. Explore three more angles from one still

Start with **the rendered image** from A or your own 16:9 interior photo. Drag from **+** on the image to empty space and select **图生图** (Image to image). Set the layout to **场景四视图** (Scene views) and open **四视图参数** (View settings).

**Main prompt**

```text
An empty teahouse with dark elm furniture and a gray brick floor. Diffuse morning light after rain. Eye-level watercolor interior, no people.
```

Expand **右、后、左提示词** (Right, back, left prompts). Describe a single view in each field. The plugin assembles the grid.

| View | Redraw strength | Direction prompt |
| --- | --- | --- |
| 右侧 · Right 90° | 65% | Turn right 90 degrees to face a wall of wooden shelves lined with white tea jars. Only a sliver of the round window shows at the left edge. |
| 背面 · Back 180° | 75% | Look back toward the entrance. A dark blue curtain parts to reveal a wet stone alley. |
| 左侧 · Left 270° | 65% | Turn left 90 degrees to face a row of wooden windows. A single celadon cup sits on a long table below them. |

Keep **方向权重** (Direction weight) at 65%, **完整参考图** (Full reference) selected and blur at 0. Click **生成**. The queue tracks three redraws and assembly into one **1536 × 864** image. The front tile reuses the source resized to 768 × 432. The default resize center-crops mismatched aspect ratios.

| Left column | Right column |
| --- | --- |
| Front · Source | Right · Shelves |
| Left · Windows | Back · Curtain |

**Check the result.** Look for the curtain at bottom right and the windows at bottom left. If the back view repeats the round window, try increasing only the back strength. If the materials change too much, lower the direction weight. The model infers unseen angles. One photo cannot establish what was actually behind the camera.

### Results from increasing redraw strength

Both runs use the warm wide shot, the full reference, the same three direction prompts and incrementing seeds starting at 428.

| Default settings | Tuned settings |
| --- | --- |
| ![Default grid with repeated doorway compositions](demo/default.webp) | ![Tuned grid showing shelves, alley and windows](demo/tuned.webp) |
| Right / back / left 65% / 75% / 65% | Right / back / left 88% / 84% / 88% |
| Direction weight 65%, blur radius 0 | Direction weight 80%, blur radius 3 |

In the default top-right tile, the round window still dominates. With stronger redraws, white jars fill a wall of shelves and the cup appears at the bottom left. The window frames and painting style also change. Use this grid to explore compositions, leaving room for differences in perspective and materials.

## 3. Join a wide shot and a close-up into eight seconds

Use MiniMax H3 and the two individual stills from A and B, or bring two of your own. A whole grid used as a starting frame can carry its four panels into the video.

1. Drag **+** on image A to empty space and choose **图生视频** (Image to video). Repeat for B. Set both shots to **1152 × 640 at 24 fps**. Connect just one starting frame to each.
2. Use these durations and camera directions, then click **生成** on each shot.

| Shot | Duration | Prompt |
| --- | --- | --- |
| A | 3 seconds | Slowly move in from the doorway, past the shelves on the right, and stop at the window table. Keep the room layout stable. |
| B | 5 seconds | Locked camera. The celadon cup stays still as steam drifts to the left and raindrops slide down the window. |

3. Preview both clips under **队列 → 已完成** (Queue → Completed). Shift-select the two **finished video cards** and click **视频合一** (Join videos). Use ↑ and ↓ to place A before B.
4. Check for two clips totaling 0:08 and click **合成视频** (Join videos). The result is a new MP4. The original clips remain available. You can also connect video generation nodes to use their latest results at submission time.

**Troubleshooting.** **待生成** means a clip still needs a finished result. **尺寸不一致** means you need matching output dimensions. To remove one pending job, use **删除** on its row. **清空等待** includes pending jobs from other boards and native workflows on the same ComfyUI server.

### Final cut and render settings

[![Rainy Teahouse, download the eight-second film](demo/preview.webp)](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)

The demo uses MiniMax H3 fused INT8, eight quality steps, clear sharpening, CRF 10 and silent output. Seeds are 428 for A and 429 for B. The cut falls at three seconds. The animation is a compressed preview. The full MP4 has 192 frames at 1152 × 640 and 24 fps.

## Optional · Run the supplied API graphs

Extract [Rainy-Teahouse.zip](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.zip). Play `results/Rainy-Teahouse.mp4` to see the finished clip. To reproduce any stage, copy the listed files from `inputs/` to `ComfyUI/input/` with the names below. If a filename already exists, choose a different name and update the corresponding loader in the JSON.

| Graphs | Output | Required inputs |
| --- | --- | --- |
| 01–04 | Warm A and B, cool A and B | None |
| 05–06 | Default and tuned scene grids | `teahouse-a.png` |
| 07–08 | Three-second wide shot, five-second close-up | `teahouse-a.png` and `teahouse-b.png`, respectively |
| 09 | Join A then B | `teahouse-a3.mp4` and `teahouse-b5.mp4` |

Each JSON file in `api/` supplies the `prompt` field of a ComfyUI API request. Use an API-compatible client. Keep your canvas store at `boards.json` untouched. The graphs use default model names. For direct API use, adjust these to match the relative paths in your local loader menus. Submitting a graph starts a real job.

To export the same nine files from the repository, use Node.js 22 or newer and a new destination folder. Exporting runs offline and queues no jobs.

```sh
node tools/demo.mjs teahouse-api
```
