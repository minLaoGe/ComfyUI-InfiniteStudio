import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

let studio;
async function openBoard() {
  try {
    studio ??= import("./studio.mjs?v=studio20-image1").then(m => m.createStudio(app, api));
    (await studio).open();
  } catch (e) {
    studio = null;
    console.error(e);
    alert("无限画布未能打开，请刷新 ComfyUI。\n" + e.message);
  }
}

if (!window.__localInfiniteStudio) {
  window.__localInfiniteStudio = true;
  app.registerExtension({
    name: "Local.InfiniteStudio",
    commands: [{ id: "Local.InfiniteStudio.Open", label: "无限画布", function: openBoard }],
    menuCommands: [{ path: ["View"], commands: ["Local.InfiniteStudio.Open"] }],
    actionBarButtons: [{ icon: "pi pi-images", label: "无限画布", tooltip: "打开无限画布", onClick: openBoard }],
    getCanvasMenuItems() {
      const hidden = app.canvas.links_render_mode === window.LiteGraph.HIDDEN_LINK;
      return [
        { content: "无限画布", callback: openBoard },
        {
          content: hidden ? "显示节点连线" : "隐藏节点连线",
          callback: () => app.extensionManager.command.execute("Comfy.Canvas.ToggleLinkVisibility"),
        },
      ];
    },
    setup() {
      if (new URLSearchParams(location.search).get("infinite") === "1") {
        setTimeout(openBoard, 150);
      }
    },
  });
}
