"""Local priority controls for pending Infinite Studio prompts."""
import heapq
import math
import re
from ipaddress import ip_address

from aiohttp import web


def _local_request(request):
    try:
        peer = ip_address(request.remote)
    except (TypeError, ValueError):
        return False
    peer = getattr(peer, "ipv4_mapped", None) or peer
    host = request.headers.get("Host", "").lower()
    if not peer.is_loopback or not re.fullmatch(r"(localhost|127\.0\.0\.1|\[::1\])(:[0-9]{1,5})?", host):
        return False
    origin = request.headers.get("Origin")
    return (origin is None or origin.lower() == request.scheme + "://" + host) and (
        request.headers.get("Sec-Fetch-Site") != "cross-site"
    )


def _move(server, prompt_id, action):
    queue = server.prompt_queue
    # PromptQueue.get() takes this same mutex before popping the next task.
    # Build a new heap under the lock, without a dequeue/submit window.
    with queue.mutex:
        if any(row[1] == prompt_id for row in queue.currently_running.values()):
            raise ValueError("任务已经开始，不能调整顺序")
        ordered = sorted(queue.queue, key=lambda row: (row[0], row[1]))
        matches = [i for i, row in enumerate(ordered) if row[1] == prompt_id]
        if len(matches) != 1:
            raise ValueError("等待队列已变化，请刷新后重试")
        old = matches[0]
        extra = ordered[old][3]
        metadata = extra.get("infinite_studio") if isinstance(extra, dict) else None
        task = metadata.get("task_id") if isinstance(metadata, dict) else None
        if not isinstance(task, str) or not task.strip():
            raise ValueError("只能移动无限画布提交的任务")

        last = len(ordered) - 1
        dest = {"top": 0, "up": max(0, old - 1), "down": min(last, old + 1), "bottom": last}[action]
        if old == dest:
            return old + 1

        # Reuse the original priority slots, preserving the normal/front
        # numbering scheme and the relative order of every other job.
        weights = [row[0] for row in ordered]
        ordered.insert(dest, ordered.pop(old))
        heap = []
        for weight, row in zip(weights, ordered):
            # ComfyUI compares the prompt UUID for ties. Only split a tie
            # when it would reverse the desired order. A following priority
            # may itself be the next representable float, so check each row.
            if heap and (weight, row[1]) <= (heap[-1][0], heap[-1][1]):
                weight = math.nextafter(heap[-1][0], math.inf)
            if not math.isfinite(weight):
                raise ValueError("队列优先级异常，未调整顺序")
            # Preserve every field, including the private sixth element,
            # without mutating tuples held by existing queue readers.
            heap.append(row if weight == row[0] else (weight, *row[1:]))
        heapq.heapify(heap)
        queue.queue[:] = heap
        server.queue_updated()
        return dest + 1


def install(server):
    @server.routes.post("/infinite-studio/priority")
    async def priority(request):
        if not _local_request(request):
            return web.json_response({"ok": False, "error": "仅允许本机同源请求"}, status=403)

        def conflict(message):
            return web.json_response({"ok": False, "error": message}, status=409)

        if request.content_type != "application/json":
            return conflict("请使用 JSON 请求")
        try:
            data = await request.json()
        except (ValueError, LookupError):
            return conflict("请求格式有误")
        if not isinstance(data, dict):
            return conflict("请求格式有误")
        prompt_id, action = data.get("prompt_id"), data.get("action")
        if not isinstance(prompt_id, str) or not prompt_id or action not in ("top", "up", "down", "bottom"):
            return conflict("任务编号或操作有误")
        try:
            position = _move(server, prompt_id, action)
        except ValueError as error:
            return conflict(str(error))
        return web.json_response({"ok": True, "position": position})
