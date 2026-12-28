import {buildPrompt,imageModelFor} from "./recipes.mjs?v=tela1";
import {addTelaImage} from "./tela-image.mjs?v=tela1";
import {detectSheet,sheetPrompts} from "./sheet-prompt.mjs?v=studio14";

export function sheetLayout(d){
  if(!["txt2img","img2img"].includes(d.mode)||["off","scene"].includes(d.sheetMode))return null;
  if(d.sheetMode!=="on"&&!detectSheet(d.prompt))return null;
  const upscale=d.sheetSize==="8k"||(!["native","8k"].includes(d.sheetSize)&&/8\s*[kＫｋ]/i.test(d.prompt));
  return {width:upscale?7680:3840,height:upscale?3200:1600,upscale};
}

const direction={
  front:"Front view, 全身正视立绘，人物平视正前方，双脚自然分开。",
  side:"STRICT LEFT PROFILE VIEW. Orthographic side elevation. 角色的标准纯左侧身全身像，摄影机位于人物的正侧方，人物完全侧身，面朝画面左边看向远方，一只眼睛，左右双臂重叠，双腿前后重叠，两脚朝左。",
  back:"BACK VIEW. 正后方全身背影视图，背对观众，后脑朝向观众，看到后背，后脚跟。"
};
function viewPrompt(key,description){
  const pose=direction[key];
  const cg=description.includes("3D国漫");
  const proportions=/([2-5][0-9]岁女|成年女)/.test(description)&&/纤瘦|纤细|修长|单薄/.test(description)
    ?"写实与二次元融合的东方CG美人，纤细修长的成年女性比例，八头身，":"";
  const look=cg?"中国3D国漫电影建模，"+proportions+"Blender精细发丝，细腻PBR织物和哑光皮肤微纹理。":"";
  const details=description.replace(/软底包头拖鞋/g,"布质居家鞋，封闭式圆鞋头覆盖全部脚趾");
  return pose+"单人全身站姿，从头顶到脚底全都完整入镜，白色摄影棚纯白色背景。"+look+details+pose+"视角标准，画面只有一人，白底无字。";
}

// One graph, one SaveImage. A frontal latent reused for a profile tends
// to preserve a frontal pose, so the three bodies use separate conditioning
// with the same noise seed and identical full-length framing.
export function sheetGraph(options,layout){
  const {prompt,mode,denoise,sheetSource}=options;
  const p=sheetPrompts(prompt,options.promptPrefix);
  const family=imageModelFor(options.imageModel).family;
  const qwen=family==="qwen",tela=family==="tela",referenceModel=qwen||tela;
  const ref=mode==="img2img",fullBody=ref&&sheetSource==="body";
  const g=buildPrompt({...options,mode:referenceModel?mode:"txt2img",prompt:viewPrompt("front",p.front),
    width:768,height:1536,images:referenceModel?options.images:[],voices:[]});
  const node=(id,class_type,inputs)=>{
    g[id]={class_type,inputs};return [String(id),0];
  };
  const scale=(id,image,width,height,crop="disabled")=>node(id,"ImageScale",{image,width,height,upscale_method:"lanczos",crop});
  const composite=(id,destination,source,x,y,mask)=>node(id,"ImageCompositeMasked",{
    destination,source,x,y,resize_source:false,...(mask?{mask}:{})
  });
  const feather=(id,width,height,lr,top,bottom)=>{
    const mask=node(id,"SolidMask",{width,height,value:1});
    return node(id+1,"FeatherMask",{mask,left:lr,right:lr,top,bottom});
  };
  const body=g[19].inputs.images;
  const sample=(base,text,latent_image,amount)=>{
    if(tela){
      const {model,seed}=g[17].inputs;
      const portrait=base===300;
      return addTelaImage(g,base+17,{model,seed,ref_image:body,
        width:portrait?960:768,height:portrait?1152:1536,
        prompt:"保持 <Picture 1> 中人物的身份、服饰和画风一致。"+text.replace(/<Picture\s+\d+>/gi,"<Picture 1>")});
    }
    let positive,negative;
    if(qwen){
      // The front combines all supplied references. Use the resulting character
      // as the single visual reference for each remaining view.
      const {clip,negative_prompt,resolution}=g[14].inputs;
      positive=node(base+14,"TextEncodeQwenImage21",{clip,negative_prompt,resolution,
        prompt:"保持参考图中人物的身份、服饰和画风一致。"+text.replace(/<image\d+>/g,"<image1>"),
        vae:["12",0],"images.image_1":body});
      negative=[positive[0],1];
    }else{
      positive=node(base+14,"CLIPTextEncode",{clip:["11",0],text});
      negative=g[15].class_type==="CLIPTextEncode"?["15",0]:node(base+15,"ConditioningZeroOut",{conditioning:positive});
    }
    const samples=node(base+17,"KSampler",{...g[17].inputs,positive,negative,latent_image,denoise:amount});
    return node(base+18,"VAEDecode",{vae:["12",0],samples});
  };
  const panel=(id,destination,image,x)=>{
    // The Qwen VAE decodes RGBA but ColorToMask compares three RGB channels.
    if(qwen)image=node(id-1,"SplitImageWithAlpha",{image});
    // Keep the white paper continuous between otherwise independent renders.
    const shape=node(id,"ColorToMask",{images:image,red:255,green:255,blue:255,threshold:60,invert:true,per_batch:1});
    const mask=node(id+1,"GrowMaskWithBlur",{mask:shape,expand:0,incremental_expandrate:0,tapered_corners:true,
      flip_input:false,blur_radius:1.8,lerp_alpha:1,decay_factor:1,fill_holes:true});
    return composite(id+2,destination,image,x,32,mask);
  };
  const blank=["16",0];
  const side=sample(100,viewPrompt("side",p.side),blank,1);
  const back=sample(200,viewPrompt("back",p.back),blank,1);
  if(ref&&!referenceModel){
    // Reuse the normal input-path and strength checks, including [output].
    const base=buildPrompt({...options,width:768,height:1536,voices:[]});
    g[4]=base[4];
    if(fullBody){
      g[5]=base[5];
      const encoded=node(6,"VAEEncode",{pixels:["5",0],vae:["12",0]});
      Object.assign(g[17].inputs,{latent_image:encoded,denoise});
    }
  }
  let front=body,detail;
  if(referenceModel){
    // A fresh close-up can change the framing and cannot be pasted over the face.
    const latent=qwen?node(316,"EmptyLatentImage",{width:960,height:1152,batch_size:1}):null;
    detail=sample(300,p.portrait,latent,1);
  }else{
    const head=node(300,"ImageCrop",{image:body,x:184,y:0,width:400,height:480});
    let guide=scale(301,head,960,1152);
    if(ref&&!fullBody){
      // The reference is a portrait. Limit its influence to the face instead
      // of enlarging its framing across the entire full-length shot.
      const face=scale(302,["4",0],512,576,"center");
      guide=composite(306,guide,face,224,130,feather(303,512,576,115,100,115));
    }
    const latent=node(316,"VAEEncode",{pixels:guide,vae:["12",0]});
    detail=sample(300,p.portrait,latent,ref&&!fullBody?denoise:0.34);
    // Both visible front faces are sampled from the exact same decoded pixels.
    front=composite(323,body,scale(320,detail,400,480),184,0,feather(321,400,480,40,0,80));
  }
  const portrait=scale(324,detail,1280,1536);
  let page=node(400,"EmptyImage",{width:3840,height:1600,batch_size:1,color:16777215});
  for(const [i,view] of [portrait,front,side,back].entries())
    page=panel(410+i*10,page,view,[32,1376,2208,3040][i]);
  if(layout.upscale)page=scale(460,page,layout.width,layout.height);
  node(19,"SaveImage",{images:page,filename_prefix:"InfiniteStudio/Images/character_sheet"});
  return g;
}
