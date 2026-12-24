"""Store one Infinite Studio clip without retaining a sequence of RGB tensors."""

from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID

from PIL import Image

import folder_paths
from comfy_api.latest import InputImpl, Types


def _segment_directory(task_id):
    if not isinstance(task_id, str) or str(UUID(task_id)) != task_id:
        raise ValueError("Expected a canonical lowercase task UUID")
    output = Path(folder_paths.get_output_directory()).resolve()
    folder = output / "InfiniteStudio" / "Segments" / task_id
    # Resolve all existing parent directories, including Windows junctions.
    if folder.resolve() != folder:
        raise ValueError("Unexpected redirect in the segment directory")
    folder.mkdir(parents=True, exist_ok=True)
    return folder


class InfiniteStudioSegment:
    CATEGORY = "InfiniteStudio/video"
    FUNCTION = "save"
    RETURN_TYPES = ("VIDEO", "IMAGE")
    RETURN_NAMES = ("video", "tail")

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            "video": ("VIDEO",),
            "tail": ("IMAGE",),
            "task_id": ("STRING", {"default": ""}),
            "index": ("INT", {"default": 1, "min": 1, "max": 10}),
            "quality": (["max", "fast"],),
        }}

    @classmethod
    def IS_CHANGED(cls, **kwargs):
        # An explicit retry must regenerate the files, even if they already exist.
        return float("nan")

    def save(self, video, tail, task_id, index, quality):
        if type(index) is not int or not 1 <= index <= 10:
            raise ValueError("Expected a segment index from 1 through 10")
        if quality not in ("max", "fast"):
            raise ValueError("Expected max or fast quality")
        if tail.ndim != 4 or tail.shape[0] != 1 or tail.shape[-1] < 3:
            raise ValueError("Expected exactly one RGB tail frame")
        folder = _segment_directory(task_id)
        clip = folder / f"{index:02d}.mp4"
        still = folder / f"{index:02d}.png"
        # A slice could otherwise keep the source batch alive across segments.
        frame = tail[..., :3].detach().cpu().clone()
        pixels = frame[0].float().clamp(0, 1).mul(255).round().byte().numpy()
        with TemporaryDirectory(dir=folder, prefix=".encoding-") as stage:
            temp_clip = Path(stage) / clip.name
            temp_still = Path(stage) / still.name
            video.save_to(
                str(temp_clip),
                format=Types.VideoContainer("mp4"),
                codec=Types.VideoCodec("h264"),
                bit_depth=8,
                crf=10 if quality == "max" else None,
            )
            Image.fromarray(pixels).save(temp_still)
            temp_still.replace(still)
            temp_clip.replace(clip)
        return InputImpl.VideoFromFile(str(clip)), frame


NODE_CLASS_MAPPINGS = {"InfiniteStudioSegment": InfiniteStudioSegment}
