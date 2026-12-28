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
export function makeVCard(card){
    const contact=card.contact || {};
    const first=contact.firstName || "",last=contact.lastName || "";
    const name=card.title || [first,last].filter(Boolean).join(" ");
    const lines=["BEGIN:VCARD","VERSION:3.0",
        "N:"+[last,first,"","",""].map(escapeText).join(";"),
        "FN:"+escapeText(name)];
    if(contact.email) lines.push("EMAIL;TYPE="+type(contact.emailType,"INTERNET")+":"+escapeText(contact.email));
    if(contact.phone) lines.push("TEL;TYPE="+type(contact.phoneType,"CELL")+":"+escapeText(contact.phone));
    if(contact.url) lines.push("URL:"+escapeText(contact.url));
    lines.push("END:VCARD");
    return lines.map(foldLine).join("\r\n")+"\r\n";
}

export async function renderVCard(card,settings){
    const vcard=makeVCard(card);
    const href=URL.createObjectURL(new Blob([vcard],{type:"text/vcard;charset=utf-8"}));
    const download=document.querySelector("[data-contact-download]");
    download.href=href;
    download.download=(card.title || "Contact").replace(/[^a-z0-9]+/gi,"_")+".vcf";
    download.textContent=card.ui.downloadContact;
    window.addEventListener("pagehide",event=>{if(!event.persisted) URL.revokeObjectURL(href);},{once:true});
    await renderQR(document.querySelector("[data-contact-qr]"),vcard,card.ui.contactCaption,settings,card.ui.qrUnavailable);
}
