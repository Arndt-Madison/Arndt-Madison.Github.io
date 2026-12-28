import { loadHeaderFooter, HF_main, setPageMeta, showLoadError, setText } from "/Shared/HeaderFooter.js";
import { loadBranch } from "/Shared/OpenJsons.js";
import { renderHome } from "/Shared/RenderHome.js";


async function main(){
	await loadHeaderFooter();
	const { settings } = await HF_main();
	const indexData = await loadBranch("Index");
    setPageMeta(indexData, settings);

	renderHome(indexData, settings);

	if (window.location.hash) {
		const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
		if (target) {
			target.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}
}

main().catch(showLoadError);
