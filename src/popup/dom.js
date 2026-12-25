// Petits outils de page du popup.
export const $ = (id) => document.getElementById(id);
export const make = (tag, props) => Object.assign(document.createElement(tag), props);
export const radios = (name) => document.querySelectorAll(`[name=${name}]`);
