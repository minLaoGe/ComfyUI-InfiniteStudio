# ComfyUI-InfiniteStudio · Infinite Canvas

**English** · [简体中文](README.md) · [User guide](docs/USER-GUIDE.en.md) · [Examples](docs/EXAMPLES.en.md) · [Copy an Agent prompt](docs/AGENT-PROMPTS.en.md) · [Download the latest release](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/latest)

Arrange scenes, characters, props and shots on a zoomable canvas inside ComfyUI. Connect a character once to each shot that uses it, edit a shared style prompt in one place, and send individual shots to your local queue. Your original node graph stays available.

## Watch Rainy Teahouse

[![Eight-second silent film. A slow move into a teahouse cuts to steam rising from a cup.](docs/demo/preview.webp)](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)

**[Eight-second MP4](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.mp4)** · **[Download the demo kit](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/download/v0.2.0/Rainy-Teahouse.zip)** · [Compare lighting and scene results](docs/EXAMPLES.en.md)

Z-Image Turbo rendered the stills. MiniMax H3 animated a three-second wide shot and a five-second close-up. The canvas joined them into a 1152 × 640 film at 24 fps. The animation above is a compressed preview. Open `demo/index.html` in the extracted kit to play the film offline, compare settings and copy the original prompts. The kit includes full-size images, source clips and nine API graphs.

## Try the built-in board

Click the board name at the top left and choose **Example · Rainy Teahouse**. Replace “warm lantern light” with “cool blue daylight” on the blue card. Both the wide shot and the close-up update. The example opens on a separate board, needs no assets or models and submits no jobs.

![One shared prefix connected to a wide shot and a close-up on the Rainy Teahouse board](docs/teahouse.en.png)

**[Follow three worked examples](docs/EXAMPLES.en.md)** to share a style, explore three more angles from one still and join two clips into an eight-second film. Each exercise includes prompts you can paste and checkpoints to verify your work.

### Image tags and resource navigation

Select an image and click **标签**, or right-click it and choose **编辑标签**. Combine character, prop and scene labels with custom tags. Press Ctrl+F to search by name and tags, then click a result to locate it. [Follow the three illustrated steps](docs/USER-GUIDE.en.md#tag-images-on-the-canvas).

![Access image tags from the selection toolbar or the context menu](docs/image-tags-entry.jpg)

### Large boards and node notes

- **高性能模式** (High performance) is on by default. The canvas loads nearby image thumbnails and video posters on demand. Double-click a card to view the original. Use the lightning bolt beside the zoom controls to switch modes.
- Click the note icon at the top right of a node, or select the node and press `N`, to edit [notes](docs/USER-GUIDE.en.md#node-notes) beside it. Keep several notes open and drag their headers to reposition them. Notes stay out of generation prompts.

### New in v0.2.0

- Save sampler, scheduler, steps, CFG, Shift, negative prompt and redraw strength per image node.
- Use **场景四视图** (Scene views) to keep the front reference and set prompts and strengths independently for the right, back and left views. The queue tracks each redraw.
- Remove one pending job or clear all jobs still waiting from the confirmation list. Delete a board from the board list. Each action shows a confirmation with its scope.

The canvas controls and diagnostic messages are in Chinese. The [English user guide](docs/USER-GUIDE.en.md) pairs each action with its on-screen label. You can check the layout and save a board without running a model.

## Install

Run this command from the `custom_nodes` folder used by your active ComfyUI installation.

```sh
git clone https://github.com/minLaoGe/ComfyUI-InfiniteStudio.git
```

Alternatively, download the plugin ZIP from [Releases](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/latest) and extract it into `custom_nodes`. Check that the path ends in `custom_nodes/ComfyUI-InfiniteStudio/__init__.py` with no extra folder level.

1. Let active jobs finish, restart ComfyUI and hard-refresh the browser. The plugin serves its own web files.
2. Open [Infinite Canvas on port 8188](http://127.0.0.1:8188/?infinite=1). If you use another port, append `?infinite=1` to your ComfyUI home URL. You can also select **无限画布** from the toolbar or canvas context menu.
3. Click **四图双镜头** (Four images, two shots). A new board opens with four empty image slots and seven connections to two shots. Wait for **已保存** (Saved), refresh and check the connections.
4. Add your own files and select a shot to edit its settings. Check the model preset first. **生成** (Generate) and **Ctrl+Enter** can submit a real job. Select **返回工作流** to return to the node editor.

### Prefer an agent-assisted install?

Paste the following into Codex, Claude Code or another assistant with access to your local files and shell.

```text
Read section 1 of https://github.com/minLaoGe/ComfyUI-InfiniteStudio/blob/main/docs/AGENT-PROMPTS.en.md and adapt InfiniteStudio to my existing ComfyUI installation. Prefer my configured ComfyUI MCP tools. Check local models and node inputs, preserve my boards and queue, and verify the setup without submitting any jobs or downloading weights. Give me the local URL, working presets, missing dependencies and rollback instructions.
```

The [full prompt collection](docs/AGENT-PROMPTS.en.md) also covers adding a new model family and preparing a connected storyboard for manual rendering.

### Update an existing installation

**[Back up your boards and media](#data-backups-and-removal) before upgrading.** When the plugin first loads an older board, it moves text from notes wired to a generation node to the start of that node's prompt, in connection order. Blue prefix cards remain separate. You can then rewrite the retained notes, for example as Chinese summaries, without changing the prompt.

For a Git install, run `git status --short` inside the plugin folder. If the working tree is clean, run `git pull --ff-only`. For a ZIP install, move the old plugin outside `custom_nodes`, extract the new version and restore your `web/models.local.json` if present. Keep only one copy installed. Once jobs finish, restart ComfyUI and hard-refresh with Ctrl+F5.

## Requirements by feature

Install only what your workflow needs. The built-in image graphs support **Z-Image Turbo, Qwen-Image 2.1 and Anima Aesthetic 1.1**. Video graphs use **MiniMax H3**. Model weights and third-party nodes are distributed separately.

| Feature | Requirements |
| --- | --- |
| Boards, cards, connections, shared prompts and @ mentions | A recent ComfyUI with `comfy_api.latest`, video support and the user data API. A current Chrome or Edge browser is recommended. |
| Asset library | ComfyUI Assets API. Check whether your version needs `--enable-assets`. You can also drop local files onto the board. |
| Text-to-image and image-to-image | Choose one set of files below. ComfyUI needs `lumina2` support for Z-Image, `TextEncodeQwenImage21` and `QwenImage21Cache` for Qwen, or native Anima support for Anima. |
| Four-view character sheets | The image setup plus `ColorToMask` and `GrowMaskWithBlur` from [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes). Qwen also needs `SplitImageWithAlpha`. |
| Four-view scene grid | One source image, the image-to-image setup and `ImageStitch`. Z-Image and Anima also need `ConditioningAverage`. Optional side crops and blur use `ImageCrop` and `ImageBlur`. |
| Text, keyframe or multi-reference video with H3 audio | MiniMax H3 support, compatible model and encoder, video and audio VAEs, plus KJNodes for frame selection and sharpening. |
| Fused INT8 video | `H3SLAAttention`, `MiniMaxChunkFeedForward` and a compatible compute backend. The Ref2VA BF16 presets skip SLA. |
| 30, 48 or 60 fps output | H3 generates at 24 fps. Higher rates use `FrameInterpolationModelLoader`, `FrameInterpolate` and `rife_v4.26.safetensors` as needed, followed by frame selection. |
| Longer shots and joining | Shots run for 1–30 seconds. Shots over 15 seconds use segments. The plugin registers `InfiniteStudioSegment`. You also need `ConcatenateVideo`, `SaveVideo` and a working encoder. |

The character sheet layout combines a face close-up with front, side and back views at 3840 × 1600. The 8K option scales that layout by 2×. Side and back views are sampled independently, so clothing details may vary. A 16:9 sheet with separate prop studies needs a custom layout.

The voice library accepts your own recordings. The optional Qwen speech backend is distributed separately. Its controls appear when the corresponding node is available. H3 can generate its own audio without Qwen speech. Use only media, likenesses and voices you have permission to use.

### Optional Tela engine

Select a generation card and switch **ComfyUI 原生** to **Tela · NVFP4** above the prompt. Choose H3 Image for stills, Ref2VA for multiple reference images or FL2VA for first and last frames. Each card stores its own choice. Batches can mix engines and existing boards default to native ComfyUI.

Install [Tela and its ComfyUI nodes](https://github.com/sfumato-ai/tela/tree/main/comfyui) on a compatible NVFP4 machine. Configure the [H3 checkpoints](https://huggingface.co/sfumato-ai/MiniMax-H3-NVFP4), encoder and VAEs per Tela’s documentation. Start `tela serve` on the loopback address matching the nodes’ default `server_url`, for example `http://127.0.0.1:8080`. Jobs still go through the ComfyUI queue. Native presets work without Tela.

With the default serial queue, each Tela job releases cached ComfyUI model weights when it starts. Switching back to the native engine may reload those weights. Automatic unloading is disabled when concurrent workflows are enabled.

### Image model files

Place the files in the indicated folders under `ComfyUI/models/`. In text-to-image or image-to-image mode, [choose a preset](docs/USER-GUIDE.en.md#make-images-and-character-sheets) from the dropdown above the prompt. The standard Qwen preset works without a prompt enhancement model.

| Image preset | `diffusion_models/` | `text_encoders/` | `vae/` |
| --- | --- | --- | --- |
| Z-Image Turbo · INT8 | `z_image_turbo_int8_convrot.safetensors` | `qwen_3_4b_fp8_mixed.safetensors` | `ae.safetensors` |
| Z-Image Turbo · BF16 | `z_image_turbo_bf16.safetensors` | `qwen_3_4b.safetensors` | `ae.safetensors` |
| Qwen-Image 2.1 · INT8 | `qwen_image_2.1_int8_convrot.safetensors` | `qwen3vl_8b_int8_convrot.safetensors` | `qwen_image_2.1_vae_bf16.safetensors` |
| Qwen-Image 2.1 · BF16 | `qwen_image_2.1_bf16.safetensors` | `qwen3vl_8b_bf16.safetensors` | `qwen_image_2.1_vae_bf16.safetensors` |
| Anima Aesthetic 1.1 | `anima-aesthetic-v1.1.safetensors` | `qwen_3_06b_base.safetensors` | `qwen_image_vae.safetensors` |

## Check your setup without rendering

Run these optional commands from the plugin folder with Node.js 22 or newer. They require no npm packages. The plugin itself runs without Node.js.

```sh
node tools/check.mjs --help
node tools/check.mjs http://127.0.0.1:8188
node tools/check.mjs http://127.0.0.1:8188 image-bf16 sheet-bf16 scene-bf16 ref60-pruned_bf16
```

The checker reads `/api/extensions` and `/api/object_info` on a loopback address. It builds sample graphs in memory and checks node availability, required inputs, selected menu options and model filenames. It never opens private boards or submits jobs. A pass confirms the static checks only. It cannot verify GPU memory, weight integrity, output quality or runtime compatibility.

| Check prefix | What it checks | Available suffixes |
| --- | --- | --- |
| `image-`, `redraw-`, `sheet-`, `scene-` | Text-to-image, image-to-image, character sheets, scene grids | `int8`, `bf16`, `qwen21`, `qwen21-bf16`, `anima11` |
| `scene-crop-` | Scene grid with side crops and blur | `int8`, `bf16`, `anima11` |
| `video-`, `frames-` | Text-to-video, start and end frames | `int8`, `pruned_bf16`, `bf16` |
| `ref60-`, `long-` | Multi-reference video at 60 fps, segment continuation | `int8`, `pruned_bf16`, `bf16` |
| `join` | Joining clips | No suffix |

`[通过]` means passed and `[缺项]` flags missing requirements. Exit code `0` means the plugin and all selected checks passed, `1` indicates missing requirements, and `2` indicates a configuration, address or connection error. Multiple distinct plugin entry URLs fail the check. Repeated copies of the same URL produce a warning. With no check names, the tool tests every preset. You can select just the ones you use.

### Model files in subfolders or under different names

The resolver first looks for the exact loader entry, then for a unique matching filename. If the filename changed or there are several matches, create `web/models.local.json` in the plugin folder. Include only the entries you need. For example, if you verified that your AE file is the same weight under a new name, use a mapping like this.

```json
{
  "ae.safetensors": "zimage/my_ae.safetensors"
}
```

The key is the default filename from [the graph definitions](web/recipes.mjs). The value is the full relative entry in your ComfyUI loader menu. Forward slashes work on Windows too. See [the example file](models.example.json). Run the check again and refresh your browser.

The browser can read this Git-ignored file. **Keep credentials and absolute paths out of it.** Missing files, unresolved duplicates and invalid mappings stop the affected submission. To add SDXL, FLUX, Wan or another model family, start with a known working API-format workflow and follow [the model integration prompt](docs/AGENT-PROMPTS.en.md). Filename mappings cannot convert model architectures.

## Data, backups and removal

- Use a trusted single-user local instance. Queue reordering, cleanup and segment checks are restricted to local requests. Keep ComfyUI off the public internet.
- Back up `user/default/InfiniteStudio/boards.json`, `input/InfiniteStudio`, `output/InfiniteStudio` and any local model mappings. The layout export contains references only. Avoid editing the same board in multiple tabs.
- **清空等待 (Clear pending) covers the entire ComfyUI instance, including native workflows.** To remove a single pending job, click **删除** on its row.
- **Clearing or deleting a board permanently deletes its exclusive media and bypasses the recycle bin.** The check sees references in the current board store only. Avoid cleanup when other users, tools or instances share those files.
- To uninstall, stop ComfyUI and move the plugin folder out of `custom_nodes`. Keep the data folders above.

## Development

```sh
node --test tests/*.test.mjs
```

The extension starts in `web/infinite.js`. The main UI lives in `web/studio.mjs`, connections in `web/flow.mjs`, graph definitions in `web/recipes.mjs`, and filename resolution in `web/models.mjs`. See `web/scene-views.mjs` for scenes, `web/sheet.mjs` for character sheets and `web/timing.mjs` for segmentation. Python handles node registration, segment checkpoints and local management routes.

The v0.2.0 demo ran on Windows with an RTX 5070 Ti using Z-Image Turbo INT8 + FP8, MiniMax H3 fused INT8 and the video join graph. Other presets depend on your local setup. Use `node tools/demo.mjs teahouse-api` to export the same nine API graphs offline to a new directory.

## License

[GPL-3.0-only](LICENSE) · Copyright © 2026 minLaoGe and contributors. ComfyUI, model weights and third-party nodes retain their own licenses.
