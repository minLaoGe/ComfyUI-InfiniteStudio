"""Release cached ComfyUI weights when the queued Tela graph starts executing."""


class InfiniteStudioPrepareTela:
    CATEGORY = "InfiniteStudio/Tela"
    FUNCTION = "prepare"
    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("server_url",)

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"server_url": ("STRING",)}}

    @classmethod
    def IS_CHANGED(cls, **kwargs):
        # Another workflow may have loaded weights since the last Tela render.
        return float("nan")

    def prepare(self, server_url):
        from comfy.cli_args import args

        # A concurrent workflow may still be using the resident weights.
        if getattr(args, "max_concurrent_workflows", 1) <= 1:
            import gc
            from comfy import model_management

            model_management.unload_all_models()
            gc.collect()
            model_management.soft_empty_cache()
        return (server_url,)
