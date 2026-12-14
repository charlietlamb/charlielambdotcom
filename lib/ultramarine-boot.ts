export const STORAGE_KEY = "ultramarine";
export const ATTRIBUTE = "data-ultramarine";

export const ULTRAMARINE_BOOT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="on")document.documentElement.setAttribute("${ATTRIBUTE}","")}catch(e){}`;
