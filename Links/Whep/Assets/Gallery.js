import {loadHeaderFooter,HF_main,setPageMeta,setText,showLoadError} from "/Shared/HeaderFooter.js";
import {loadJson} from "/Shared/OpenJsons.js";
async function main(){
  await loadHeaderFooter();
  const {settings}=await HF_main();
  const data=await loadJson("/Links/Whep/Assets/Gallery.json");
  setPageMeta(data,settings);
  setText(document.querySelector("[data-gallery-title]"),data.pageTitle);
  setText(document.querySelector("[data-gallery-description]"),data.description);
  setText(document.querySelector("[data-gallery-instructions]"),data.instructions);
  for(const item of data.images){
    const figure=document.createElement("figure"),a=document.createElement("a"),img=document.createElement("img"),caption=document.createElement("figcaption");
    a.href=item.src;img.src=item.src;img.alt=item.alt;img.loading="lazy";caption.textContent=item.caption;
    a.append(img);figure.append(a,caption);document.querySelector("[data-gallery]").append(figure);
  }
}
main().catch(showLoadError);
