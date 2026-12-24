"""Preview and permanently clear one saved InfiniteStudio board."""
import hashlib
import json
from pathlib import Path
from uuid import uuid4

from aiohttp import web
import folder_paths

from .queue_api import _local_request


MEDIA = set(".png .jpg .jpeg .gif .bmp .webp .avif .svg .mp4 .webm .mov .mkv .avi .m4v .wav .flac .mp3 .m4a .ogg .aac .opus".split())


def _references(value, roots):
    if isinstance(value, list):
        for child in value:
            yield from _references(child, roots)
    elif isinstance(value, dict):
        for key, child in value.items():
            if key in ("images", "paths") and isinstance(child, list):
                for ref in child:
                    if isinstance(ref, str):
                        kind = "output" if ref.endswith(" [output]") else "input"
                        yield from _references({"type": kind, "path": ref.removesuffix(" [output]").removesuffix(" [input]")}, roots)
            if isinstance(child, (dict, list)):
                yield from _references(child, roots)
        path = value.get("path")
        if not isinstance(path, str):
            return
        parts = path.replace("\\", "/").split("/")
        if len(parts) < 2 or parts[0].casefold() != "infinitestudio":
            return
        if any(not p or ":" in p or p.endswith((" ", ".")) or "\x00" in p for p in parts):
            return
        root = roots.get(value.get("type", "input"))
        if not root:
            return
        file = root.joinpath(*parts[1:])
        if file.suffix.lower() in MEDIA and file.is_file() and file.resolve() == file and file.is_relative_to(root):
            yield file


def _plan(state, board_id):
    boards = state["boards"]
    target = next((b for b in boards if b["id"] == board_id), None)
    if not target or sum(b["id"] == board_id for b in boards) != 1:
        raise ValueError("画布已变化，请刷新后重试")
    if any(i.get("kind") == "job" and not i.get("error") for i in target["items"]):
        raise ValueError("这张画布有排队或生成中的任务，请等任务结束后再清空")
    roots = {"input": Path(folder_paths.get_input_directory()).resolve() / "InfiniteStudio",
             "output": Path(folder_paths.get_output_directory()).resolve() / "InfiniteStudio"}
    history = state.get("finished", [])
    records = [r for r in history if r.get("boardId") == board_id]
    retained = [r for r in history if r.get("boardId") != board_id]
    others = [b for b in boards if b is not target]
    owned = set(_references([target, records], roots))
    shared = owned.intersection(_references([others, retained], roots))
    files = sorted(owned - shared)
    manifest = []
    for file in files:
        info = file.stat()
        manifest.append((str(file), info.st_ino, info.st_size, info.st_mtime_ns))
    stamp = hashlib.sha256(json.dumps([state["revision"], board_id, target, records, manifest], ensure_ascii=False).encode()).hexdigest()
    preview = dict(stamp=stamp, cards=len(target["items"]), history=len(records),
                   files=len(files), shared=len(shared), bytes=sum(row[2] for row in manifest))
    return target, retained, files, preview


def _commit(path, original, state, target, retained, files, remove):
    boards = state["boards"]
    index = boards.index(target)
    if remove and len(boards) > 1:
        boards.pop(index)
        state["active"] = boards[min(index, len(boards) - 1)]["id"]
    else:
        new_id = str(uuid4())
        boards[index] = dict(id=new_id, title="空白画布" if remove else target["title"],
                             items=[], draft={}, view=dict(x=0, y=0, z=1))
        state["active"] = new_id
    state.update(finished=retained, revision=str(uuid4()))
    # Stage on each file's own volume. A busy file must not leave a half-cleared board.
    temp = path.with_name(state["revision"] + ".tmp")
    moved = []
    try:
        temp.write_text(json.dumps(state, ensure_ascii=False), encoding="utf-8")
        for file in files:
            if file.resolve(strict=True) != file or not file.is_file():
                raise ValueError("素材路径有变化，请重新确认")
            staged = file.with_name(uuid4().hex + ".deleting")
            file.rename(staged)
            moved.append((file, staged))
        if path.read_bytes() != original:
            raise ValueError("画布已在其他页面更新，请刷新后重试")
        temp.replace(path)
    except (OSError, ValueError):
        for file, staged in reversed(moved):
            staged.rename(file)
        temp.unlink(missing_ok=True)
        raise
    failed = 0
    for file, staged in moved:
        try:
            staged.unlink()
        except OSError:
            failed += 1
            staged.rename(file)
    return failed


def install_cleanup(server):
    @server.routes.post("/infinite-studio/clear-board")
    async def clear_board(request):
        if not _local_request(request) or request.content_type != "application/json":
            return web.json_response({"error": "仅允许本机同源 JSON 请求"}, status=403)
        try:
            data = await request.json()
            if not isinstance(data, dict) or data.get("action") not in ("preview", "confirm"):
                raise ValueError("请先预览清空范围")
            location = server.user_manager.get_request_user_filepath(request, "InfiniteStudio/boards.json", create_dir=False)
            path = Path(location)
            original = path.read_bytes()
            state = json.loads(original)
            if not data.get("revision") or state["revision"] != data["revision"]:
                raise ValueError("画布已在其他页面更新，请刷新后重试")
            target, retained, files, preview = _plan(state, data.get("boardId"))
            if data["action"] == "preview":
                return web.json_response(preview)
            if data.get("stamp") != preview["stamp"] or not isinstance(data.get("remove"), bool):
                raise ValueError("清空范围有变化，请重新确认")
            failed = _commit(path, original, state, target, retained, files, data["remove"])
            return web.json_response(dict(state=state, failed=failed))
        except (KeyError, TypeError, json.JSONDecodeError):
            message = "无法读取画布数据，请刷新后重试"
        except ValueError as error:
            message = str(error)
        except OSError:
            message = "无法更新画布或素材文件，请关闭占用文件的程序后再试"
        return web.json_response({"error": message}, status=409)
