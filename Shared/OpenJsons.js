export async function loadJson(path){
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`Failed to load ${path} (${response.status})`);
    return response.json();
}

const paths = {
    Settings: "/Shared/Settings.json",
    Index: "/Assets/Index.json",
    Bio: "/Bio/Assets/Bio.json",
    Links: "/Links/Assets/Links.json",
    BusinessCard: "/BizCard/Assets/BusinessCard.json"
};
export async function loadBranch(name){
    if (!paths[name]) throw new Error("Unknown JSON data: " + name);
    return loadJson(paths[name]);
}
