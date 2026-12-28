import {renderQR} from "./BusinessCardQR.js";

const encoder = new TextEncoder();
export function escapeText(value){
    return String(value ?? "").replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
}

// vCard 3.0 requires CRLF, with folded physical lines capped at 75 UTF-8 octets.
export function foldLine(line){
    const parts=[];
    let part="";
    for(const ch of line){
        if(encoder.encode(part+ch).length>75){parts.push(part);part=" "+ch;}
        else part+=ch;
    }
    parts.push(part);
    return parts.join("\r\n");
}
function type(value,fallback){
    return /^[A-Z,]+$/i.test(value || "") ? value.toUpperCase() : fallback;
}
export function makeVCard(card, photo = null){
    const contact=card.contact || {};
    const first=contact.firstName || "",last=contact.lastName || "";
    const name=card.title || [first,last].filter(Boolean).join(" ");
    const lines=["BEGIN:VCARD","VERSION:3.0",
        "N:"+[last,first,"","",""].map(escapeText).join(";"),
        "FN:"+escapeText(name)];
    if(contact.email) lines.push("EMAIL;TYPE="+type(contact.emailType,"INTERNET")+":"+escapeText(contact.email));
    if(contact.phone) lines.push("TEL;TYPE="+type(contact.phoneType,"CELL")+":"+escapeText(contact.phone));
    if(contact.url) lines.push("URL:"+escapeText(contact.url));
    if(photo) lines.push("PHOTO;ENCODING=b;TYPE="+photo.type+":"+photo.base64);
    lines.push("END:VCARD");
    return lines.map(foldLine).join("\r\n")+"\r\n";
}

// Use the same shared image as the card, even if its filename has
// a misleading extension. Contact apps reliably support JPEG/PNG.
const MAX_PHOTO_BYTES = 1024 * 1024;
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

function detectImageType(bytes){
    if(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
    if([137,80,78,71,13,10,26,10].every((value,i)=>bytes[i]===value)) return "image/png";
    if(String.fromCharCode(...bytes.slice(0,4))==="RIFF" &&
       String.fromCharCode(...bytes.slice(8,12))==="WEBP") return "image/webp";
    return "";
}

function toBase64(bytes){
    let binary = "";
    for(let i=0;i<bytes.length;i+=16384){
        binary += String.fromCharCode(...bytes.subarray(i,i+16384));
    }
    return btoa(binary);
}

async function convertToJPEG(blob){
    const url = URL.createObjectURL(blob);
    try{
        const image = new Image();
        await new Promise((resolve,reject)=>{
            image.onload = resolve;
            image.onerror = ()=>reject(new Error("Unable to decode contact image"));
            image.src = url;
        });
        const scale = Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
        const context = canvas.getContext("2d");
        if(!context) throw new Error("Canvas unavailable");
        // Flatten transparent images to an opaque, contact-compatible JPEG.
        context.fillStyle = "#ffffff";
        context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(image,0,0,canvas.width,canvas.height);
        return await new Promise((resolve,reject)=>{
            canvas.toBlob(photo=>photo ? resolve(photo) : reject(new Error("JPEG conversion failed")),"image/jpeg",0.88);
        });
    }finally{
        URL.revokeObjectURL(url);
    }
}

export async function getPhoto(path){
    if(!path) return null;
    try{
        const url = new URL(path,window.location.href);
        if(url.origin !== window.location.origin || !["http:","https:"].includes(url.protocol)) return null;
        const response = await fetch(url.href,{cache:"force-cache",redirect:"error"});
        if(!response.ok) return null;
        const blob = await response.blob();
        if(!blob.size || blob.size>MAX_SOURCE_BYTES) return null;
        let bytes = new Uint8Array(await blob.arrayBuffer());
        let imageType = detectImageType(bytes);
        if(!imageType) return null;
        if(imageType === "image/webp" || bytes.length>MAX_PHOTO_BYTES){
            const converted = await convertToJPEG(new Blob([bytes],{type:imageType}));
            bytes = new Uint8Array(await converted.arrayBuffer());
            imageType = detectImageType(bytes);
        }
        if(bytes.length>MAX_PHOTO_BYTES || !["image/jpeg","image/png"].includes(imageType)) return null;
        return {type:imageType==="image/png" ? "PNG" : "JPEG",base64:toBase64(bytes)};
    }catch(error){
        console.warn("Could not include contact image",error);
        return null;
    }
}

export async function renderVCard(card,settings){
    // The QR remains photo-free so it stays small enough to scan.
    const qrData = makeVCard(card);
    const download = document.querySelector("[data-contact-download]");
    download.textContent = card.ui.downloadContact;
    download.download = (card.title || "Contact").replace(/[^a-z0-9]+/gi,"_")+".vcf";

    // Load the headshot from Settings, not from a duplicated card JSON field.
    // Prepare the contact file before enabling the link.
    download.removeAttribute("href");
    download.setAttribute("aria-disabled","true");
    const [,photo] = await Promise.all([
        renderQR(document.querySelector("[data-contact-qr]"),qrData,card.ui.contactCaption,settings,card.ui.qrUnavailable),
        getPhoto(settings?.brand?.logo)
    ]);
    const vcard = makeVCard(card,photo);
    const href = URL.createObjectURL(new Blob([vcard],{type:"text/vcard;charset=utf-8"}));
    download.href = href;
    download.removeAttribute("aria-disabled");
    window.addEventListener("pagehide",event=>{if(!event.persisted) URL.revokeObjectURL(href);},{once:true});
}
