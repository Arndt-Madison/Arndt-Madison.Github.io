import {loadHeaderFooter,HF_main,setPageMeta,setText,showLoadError} from "/Shared/HeaderFooter.js";
import {loadJson} from "/Shared/OpenJsons.js";

async function main(){
    const data=await loadJson("/Errors/Assets/404.json");
    let path=location.pathname;
    try{path=decodeURIComponent(path);}catch{}
    if(Object.hasOwn(data.legacyPaths,path)){
        location.replace(new URL(data.legacyPaths[path],location.origin).href);
        return;
    }
    await loadHeaderFooter();
    const {settings}=await HF_main();
    setPageMeta(data,settings);
    setText(document.querySelector("[data-error-code]"),data.code);
    setText(document.querySelector("[data-error-title]"),data.title);
    setText(document.querySelector("[data-error-message]"),data.message);
    const actions=document.querySelector("[data-error-actions]");
    actions.replaceChildren();
    for(const item of data.actions){
        const a=document.createElement("a");a.href=item.href;a.textContent=item.label;actions.append(a);
    }
}
main().catch(showLoadError);
