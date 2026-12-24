# ComfyUI-InfiniteStudio · Infinite Canvas

**English** · [简体中文](README.md) · [User guide](docs/USER-GUIDE.en.md) · [Copy an Agent prompt](docs/AGENT-PROMPTS.en.md) · [Download the latest release](https://github.com/minLaoGe/ComfyUI-InfiniteStudio/releases/latest)

Arrange scenes, characters, props and shots on a zoomable canvas inside ComfyUI. Connect a character once to each shot that uses it, edit a shared style prompt in one place, and send individual shots to your local queue. Your original node graph stays available.

![Two scene cards and two character cards connected to two shots by seven wires](docs/canvas.png)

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

## Requirements by feature

Install only what your workflow needs. The built-in generation graphs target **Z-Image Turbo and MiniMax H3**. Model weights and third-party nodes are distributed separately.

| Feature | Requirements |
| --- | --- |
| Boards, cards, connections, shared prompts and @ mentions | A recent ComfyUI with `comfy_api.latest`, video support and the user data API. A current Chrome or Edge browser is recommended. |
| Asset library | ComfyUI Assets API. Check whether your version needs `--enable-assets`. You can also drop local files onto the board. |
| Text-to-image and image-to-image | Z-Image Turbo, its matching Qwen encoder, AE and `lumina2` support. |
| Four-view character sheets | The image setup plus `ColorToMask` and `GrowMaskWithBlur` from [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes). |
| Text, keyframe or multi-reference video with H3 audio | MiniMax H3 support, compatible model and encoder, video and audio VAEs, plus KJNodes for frame selection and sharpening. |
| Fused INT8 video | `H3SLAAttention`, `MiniMaxChunkFeedForward` and a compatible compute backend. The Ref2VA BF16 presets skip SLA. |
| 30, 48 or 60 fps output | H3 generates at 24 fps. Higher rates use `FrameInterpolationModelLoader`, `FrameInterpolate` and `rife_v4.26.safetensors` as needed, followed by frame selection. |
| Longer shots and joining | Shots run for 1–30 seconds. Shots over 15 seconds use segments. The plugin registers `InfiniteStudioSegment`. You also need `ConcatenateVideo`, `SaveVideo` and a working encoder. |

The four-view layout combines a face close-up with front, side and back views at 3840 × 1600. The 8K option scales that layout by 2×. Side and back views are sampled independently, so clothing details may vary. A 16:9 sheet with separate prop studies needs a custom layout.

The voice library accepts your own recordings. The optional Qwen speech backend is distributed separately. Its controls appear when the corresponding node is available. H3 can generate its own audio without Qwen speech. Use only media, likenesses and voices you have permission to use.

## Check your setup without rendering

Run these optional commands from the plugin folder with Node.js 22 or newer. They require no npm packages. The plugin itself runs without Node.js.

```sh
node tools/check.mjs --help
node tools/check.mjs http://127.0.0.1:8188
node tools/check.mjs http://127.0.0.1:8188 image-bf16 sheet-bf16 ref60-pruned_bf16
```

The checker reads `/api/extensions` and `/api/object_info` on a loopback address. It builds sample graphs in memory and checks node availability, required inputs, selected menu options and model filenames. It never opens private boards or submits jobs. A pass confirms the static checks only. It cannot verify GPU memory, weight integrity, output quality or runtime compatibility.

| Check prefix | What it checks | Available suffixes |
| --- | --- | --- |
| `image-`, `redraw-`, `sheet-` | Text-to-image, image-to-image, four views | `int8`, `bf16` |
| `video-`, `frames-` | Text-to-video, start and end frames | `int8`, `pruned_bf16`, `bf16` |
| `ref60-`, `long-` | Multi-reference video at 60 fps, segment continuation | `int8`, `pruned_bf16`, `bf16` |
| `join` | Joining clips | No suffix |

`[通过]` means passed and `[缺项]` flags missing requirements. Exit code `0` means the plugin and all selected checks passed, `1` indicates missing requirements, and `2` indicates a configuration, address or connection error. With no check names, the tool tests every preset. You can select just the ones you use.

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
- **Permanent cleanup deletes media used only by the selected board and bypasses the recycle bin.** The check sees references in the current board store only. Avoid cleanup when other users, tools or instances share those files.
- To uninstall, stop ComfyUI and move the plugin folder out of `custom_nodes`. Keep the data folders above.

## Development

```sh
node --test tests/graphs.test.mjs
```

The extension starts in `web/infinite.js`. The main UI lives in `web/studio.mjs`, connections in `web/flow.mjs`, graph definitions in `web/recipes.mjs`, and filename resolution in `web/models.mjs`. See `web/sheet.mjs` for character sheets and `web/timing.mjs` for segmentation. Python handles node registration, segment checkpoints and local management routes.

Initial checks covered loading, template connections, saving, restoring and graph construction in an isolated Windows installation with ComfyUI 0.49.0 and KJNodes 1.5.6. GPU inference was outside that test. Loader options, video APIs and queue behavior may vary by ComfyUI version.

## License

[GPL-3.0-only](LICENSE) · Copyright © 2026 minLaoGe and contributors. ComfyUI, model weights and third-party nodes retain their own licenses.
