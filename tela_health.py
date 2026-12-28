"""Check the installed Tela renderer from ComfyUI, without a browser cross-origin request."""
import asyncio
import re

from aiohttp import ClientError, ClientSession, ClientTimeout, web

from .queue_api import _local_request


def _health_url(node_type):
    # ComfyUI populates this registry during startup, after our routes are defined.
    from nodes import NODE_CLASS_MAPPINGS

    spec = NODE_CLASS_MAPPINGS[node_type].INPUT_TYPES()["required"]["server_url"]
    base = spec[1]["default"]
    match = re.fullmatch(r"https?://(?:localhost|127\.0\.0\.1|\[::1\])(?::([0-9]{1,5}))?/?",
                         base, re.ASCII | re.IGNORECASE)
    if not match or not 1 <= int(match[1] or 80) <= 65535:
        raise ValueError("Invalid local Tela address")
    return base.rstrip("/") + "/health"


def install_tela_health(server):
    @server.routes.get("/infinite-studio/tela-health/{node_type}")
    async def tela_health(request):
        def failure(message, status=200):
            return web.json_response({"ok": False, "error": message}, status=status,
                                     headers={"Cache-Control": "no-store"})

        if not _local_request(request):
            return failure("仅允许本机同源请求", 403)
        node_type = request.match_info["node_type"]
        if node_type not in ("TelaImageRender", "TelaVideoRender"):
            return failure("不支持此 Tela 节点", 400)
        try:
            url = _health_url(node_type)
        except Exception:
            return failure("请检查 ComfyUI 的 Tela 渲染节点及其本机服务地址")

        try:
            async with ClientSession(timeout=ClientTimeout(total=3), trust_env=False) as session:
                async with session.get(url, allow_redirects=False) as response:
                    if response.status != 200:
                        return failure("Tela 健康检查未通过，请检查本机服务状态")
                    data = await response.json()
        except (asyncio.TimeoutError, ClientError, OSError, ValueError, LookupError):
            return failure("ComfyUI 无法确认本机 Tela 状态，请检查服务和端口设置")
        if not isinstance(data, dict) or data.get("ok") is not True:
            return failure("Tela 尚未就绪，请检查本机服务状态")
        return web.json_response({"ok": True}, headers={"Cache-Control": "no-store"})
