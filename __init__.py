"""InfiniteStudio local canvas, per-task checkpoints, and pending queue order."""
from uuid import UUID
from pathlib import Path

from aiohttp import web
import folder_paths
from server import PromptServer
from .segment import NODE_CLASS_MAPPINGS as SEGMENT_NODES
from .tela_prepare import InfiniteStudioPrepareTela
from .queue_api import install, _local_request
from .board_cleanup import install_cleanup
from .tela_health import install_tela_health

WEB_DIRECTORY = "./web"
NODE_CLASS_MAPPINGS = {**SEGMENT_NODES, "InfiniteStudioPrepareTela": InfiniteStudioPrepareTela}
__all__ = ["WEB_DIRECTORY", "NODE_CLASS_MAPPINGS"]
_install_server = PromptServer.instance
install(_install_server)
install_cleanup(_install_server)
install_tela_health(_install_server)


@_install_server.routes.get("/infinite-studio/checkpoints/{task_id}")
async def checkpoints(request):
    if not _local_request(request):
        return web.json_response({"error": "仅支持本机查看"}, status=403)
    task_id = request.match_info["task_id"]
    try:
        if str(UUID(task_id)) != task_id:
            raise ValueError()
    except ValueError:
        return web.json_response({"error": "无效任务编号"}, status=400)
    root = Path(folder_paths.get_output_directory()).resolve() / "InfiniteStudio" / "Segments" / task_id
    count = 0
    if root.resolve() == root:
        for index in range(1, 11):
            if not all((root / f"{index:02d}.{ext}").is_file() for ext in ("mp4", "png")):
                break
            count = index
    return web.json_response({"completed": count})
