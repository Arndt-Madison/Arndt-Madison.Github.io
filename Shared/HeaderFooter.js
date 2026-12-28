import { loadBranch } from "./OpenJsons.js";

export function setText(el, txt){ if(el) el.textContent = txt ?? ""; }

let settingsPromise;
function getSettings(){
    if (!settingsPromise) settingsPromise = loadBranch("Settings").then(settings => {
        for (const [name, value] of Object.entries(settings.brand?.colors || {})){
            const cssName = name.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
            document.documentElement.style.setProperty("--" + cssName, value);
        }
        return settings;
    });
    return settingsPromise;
}

export function setPageMeta(page, settings){
    document.title = page.pageTitle || settings.brand?.title || document.title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = page.metaDescription || settings.site?.metaDescription || "";
}

function fillNav(host, items, external=false){
    if (!host) return;
    const normalize = path => path.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
    for (const item of items || []){
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.label;
        if (external){ a.target="_blank"; a.rel="noopener noreferrer"; }
        if (!external && normalize(new URL(a.href).pathname) === normalize(location.pathname)){
            a.setAttribute("aria-current", "page");
        }
        host.append(a);
    }
}

function renderNav(settings){
    const brand = settings.brand || {};
    const logo = document.querySelector("[data-brand-logo]");
    if (logo && brand.logo) logo.src = brand.logo;
    const brandHome = document.querySelector("[data-brand-home]");
    if (brandHome) brandHome.href = settings.nav?.homePath || "/";
    setText(document.querySelector("[data-brand-primary]"),brand.headerTitle || "");
    setText(document.querySelector("[data-brand-secondary]"),brand.headerSubtitle || brand.title);
    fillNav(document.querySelector("[data-nav]"), settings.nav?.items);
    const button = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector("[data-nav]");
    if (!button || !nav) return;
    function setOpen(open, restoreFocus=false){
        nav.hidden = !open;
        button.setAttribute("aria-expanded", String(open));
        button.setAttribute("aria-label", open ? settings.ui.closeMenuLabel : settings.ui.menuLabel);
        if (restoreFocus) button.focus();
    }
    setOpen(false);
    button.addEventListener("click",()=>setOpen(nav.hidden));
    document.addEventListener("click",event=>{
        if(!nav.hidden && !event.target.closest(".nav-wrap")) setOpen(false);
    });
    document.addEventListener("keydown",event=>{
        if(event.key === "Escape" && !nav.hidden) setOpen(false,true);
    });
}

function renderFooter(settings){
    const brand = settings.brand || {};
    const logo = document.querySelector("[data-footer-logo]");
    if(logo && brand.logo) logo.src = brand.logo;
    setText(document.querySelector("[data-footer-title]"),brand.title);
    setText(document.querySelector("[data-footer-line2]"),brand.brandContext);
    setText(document.querySelector("[data-footer-copy]"),brand.copyright);
    const email = document.querySelector("[data-footer-email]");
    if (email && brand.email){ email.href = "mailto:" + brand.email; email.textContent = brand.email; }
    fillNav(document.querySelector("[data-footer-nav]"),settings.nav?.items);
    fillNav(document.querySelector("[data-footer-feedback]"),settings.footer?.links,true);
}

async function loadPart(selector, path){
    const target = document.querySelector(selector);
    if (!target) return;
    const response = await fetch(path);
    if (!response.ok) throw new Error("Failed to load " + path);
    target.innerHTML = await response.text();
}

export async function loadHeaderFooter(){
    await Promise.all([getSettings(),loadPart("#shared-header","/Shared/header.html"),loadPart("#shared-footer","/Shared/footer.html")]);
    const header = document.querySelector(".topbar");
    if(header){
        const resize = ()=>document.documentElement.style.setProperty("--header-height",header.offsetHeight+"px");
        resize();
        new ResizeObserver(resize).observe(header);
    }
}

export async function HF_main(){
    const settings = await getSettings();
    renderNav(settings);
    renderFooter(settings);
    const favicon = document.querySelector("[data-site-favicon]");
    if(favicon && settings.brand?.logo) favicon.href = settings.brand.logo;
    return {settings};
}

export function showLoadError(error){
    console.error(error);
    const main = document.querySelector("main");
    if(main){
        const p = document.createElement("p");
        p.className = "container";
        p.textContent = "Site failed to load.";
        main.replaceChildren(p);
    }
}
