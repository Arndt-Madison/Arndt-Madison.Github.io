import { generateSVG } from "./vendor/qrcode.min.js";

export async function renderQR(target, text, label, settings, fallback){
    if(!target) return;
    try{
        const colors=settings.brand.colors;
        const svg=generateSVG(text,{margin:4,color:colors.qrForeground,background:colors.qrBackground});
        svg.setAttribute("role","img");
        svg.setAttribute("aria-label",label);
        svg.setAttribute("width","220");
        svg.setAttribute("height","220");
        target.replaceChildren(svg);
    }catch(error){
        console.error("QR generation failed",error);
        target.textContent=fallback;
    }
}

export function renderCardQR(cardData,settings){
    const url=new URL(cardData.sharePath,location.origin).href;
    const link=document.querySelector("[data-card-qr-link]");
    link.href=url;link.textContent=url;
    return renderQR(document.querySelector("[data-card-qr]"),url,cardData.ui.shareCaption,settings,cardData.ui.qrUnavailable);
}
