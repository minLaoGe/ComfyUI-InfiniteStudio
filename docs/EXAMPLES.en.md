# Rainy Teahouse · From two blue wires to a short film

**English** · [简体中文](EXAMPLES.md) · [Install and check models](../README.en.md) · [Full user guide](USER-GUIDE.en.md)

The first exercise needs no weights or media. The other two work independently with your own pictures. **生成** (Generate) and **合成视频** (Join videos) submit real jobs to your local ComfyUI instance. Chinese labels below match the controls on screen.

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
