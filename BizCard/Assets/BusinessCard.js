import { loadHeaderFooter, HF_main, setPageMeta, showLoadError } from "/Shared/HeaderFooter.js";
import { loadJson } from "/Shared/OpenJsons.js";
import { renderVCard } from "./BusinessCardVCard.js";
import { renderCardQR } from "./BusinessCardQR.js";

function renderHeadshot(settings){
    const headshot = document.querySelector("[data-card-headshot]");
    const src = settings.brand?.logo || "";
    if(!headshot || !src){
        return;
    }
    headshot.src = src;
    headshot.alt = `${settings.brand?.title || "Profile"} headshot`;
}

function renderCardBanner(settings){
    const banner = document.querySelector(".business-card-banner");
    const bannerSrc = settings.brand?.background || "";
    if(!banner || !bannerSrc){
        return;
    }
    banner.style.backgroundImage = `url("${bannerSrc}")`;
}

function setText(selector, value){
    const el = document.querySelector(selector);
    if(el){
        el.textContent = value ?? "";
    }
}

function renderTagline(lines){
    const wrap = document.querySelector("[data-card-tagline]");
    if(!wrap){
        return;
    }
    wrap.innerHTML = "";
    for(const line of (lines || [])){
        if(!line?.trim()){
            continue;
        }
        const p = document.createElement("p");
        p.textContent = line;
        wrap.appendChild(p);
    }
}

function renderActions(actions){
    const wrap = document.querySelector("[data-card-actions]");
    if(!wrap){
        return;
    }
    wrap.innerHTML = "";
    for(const action of (actions || [])){
        const a = document.createElement("a");
        a.className = "action-button";
        a.href = action.href || "#";
        a.textContent = action.label || "Open";
        if(action.newTab){
            a.target = "_blank";
            a.rel = "noopener noreferrer";
        }
        wrap.appendChild(a);
    }
}

function renderMeta(meta){
    const wrap = document.querySelector("[data-card-meta]");
    if(!wrap){
        return;
    }
    wrap.innerHTML = "";
    for(const item of (meta || [])){
        if(item.href){
            const a = document.createElement("a");
            a.href = item.href;
            a.textContent = item.label || "";
            if(item.newTab){
                a.target = "_blank";
                a.rel = "noopener noreferrer";
            }
            wrap.appendChild(a);
            continue;
        }
        const span = document.createElement("span");
        span.textContent = item.label || "";
        wrap.appendChild(span);
    }
}

function renderBusinessCard(cardData, settings){
    const page = cardData || {};
    renderHeadshot(settings);
    renderCardBanner(settings);
    setText("[data-card-eyebrow]", page.eyebrow || "");
    setText("[data-card-title]", page.title || settings.brand?.title || "");
    setText("[data-card-subtitle]", page.subtitle || "");
    renderTagline(page.tagline || []);
    renderActions(page.actions || []);
    renderMeta(page.meta || []);
}

async function main(){
    const personal = document.body.dataset.cardVariant === "personal";
    if(personal){
        // GitHub Pages needs a physical entry at /BizCard/P/. Reuse the public card's main markup.
        const response = await fetch("/BizCard/index.html");
        if(!response.ok) throw new Error("Could not load card template");
        const template = new DOMParser().parseFromString(await response.text(),"text/html").querySelector("main");
        if(!template) throw new Error("Card template is missing");
        document.querySelector("main").replaceWith(template);
    }
    await loadHeaderFooter();
    const {settings} = await HF_main();
    const cardData = await loadJson(personal ? "/BizCard/Assets/PersonalCard.json" : "/BizCard/Assets/BusinessCard.json");
    setPageMeta(cardData,settings);
    renderBusinessCard(cardData,settings);
    setText("[data-card-share-caption]",cardData.ui.shareCaption);
    setText("[data-contact-caption]",cardData.ui.contactCaption);
    await Promise.all([renderCardQR(cardData,settings),renderVCard(cardData,settings)]);
}
main().catch(showLoadError);
