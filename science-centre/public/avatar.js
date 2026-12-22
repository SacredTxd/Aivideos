// Everything a student can change about their character. The server imports the same lists to check saved choices.
export const SKIN=[['Porcelain','#f3cfae'],['Light','#e9b78c'],['Honey','#d69c6b'],['Tan','#bf8150'],['Bronze','#a1663b'],['Brown','#80492b'],['Deep','#5f3620'],['Ebony','#432617']];
export const HAIRCOL=[['Black','#1c1715'],['Dark brown','#38241a'],['Brown','#644026'],['Light brown','#9a6534'],['Blonde','#cda35a'],['Auburn','#8c3a22'],['Grey','#8a8c90'],['Blue','#2f5c9e']];
export const CLOTH=[['Red','#ad382c'],['Orange','#c36a26'],['Mustard','#bd8f2f'],['Green','#4b7639'],['Teal','#2a7770'],['Blue','#2f609f'],['Navy','#2a3856'],['Purple','#69498d'],['Pink','#c26585'],['Charcoal','#3d4146'],['White','#e6e3d9'],['Sand','#b5a27f']];
export const HAIR=['Short','Swept','Bob','Long','Ponytail','Bun','Curls','Buzz cut'];
export const OUTFIT=['Explorer','Hoodie','Lab coat','Polo shirt'];
export const BOTTOM=['Trousers','Shorts','Skirt'];
export const HEAD=['Nothing','Cap','Sun hat','Headscarf','Turban'];
export const PARTS=[ // key, label, choices, kind
 ['skin','Skin',SKIN,'swatch'],['hair','Hair',HAIR,'text'],['hairCol','Hair colour',HAIRCOL,'swatch'],
 ['head','On your head',HEAD,'text'],['headCol','Headwear colour',CLOTH,'swatch'],['glasses','Glasses',['No','Yes'],'text'],
 ['outfit','Outfit',OUTFIT,'text'],['topCol','Top colour',CLOTH,'swatch'],['bottom','Bottoms',BOTTOM,'text'],['botCol','Bottoms colour',CLOTH,'swatch'],['pack','Backpack colour',CLOTH,'swatch']];
export const DEFAULT={skin:2,hair:0,hairCol:1,head:0,headCol:0,glasses:0,outfit:0,topCol:2,bottom:0,botCol:6,pack:4};
export const randomAvatar=(r=Math.random)=>Object.fromEntries(PARTS.map(([k,,c])=>[k,k==='head'?(r()<.55?0:Math.floor(r()*c.length)):k==='glasses'?(r()<.3?1:0):Math.floor(r()*c.length)]));
// Returns a clean avatar, or null when the value is not one.
export function cleanAvatar(a){if(!a||typeof a!=='object')return null;const o={};for(const [k,,c] of PARTS){const v=a[k];if(!Number.isInteger(v)||v<0||v>=c.length)return null;o[k]=v;}return o;}
