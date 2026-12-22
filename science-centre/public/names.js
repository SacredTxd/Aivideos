// Nicknames come only from these lists, so no real names are stored and nothing needs moderating.
export const ADJ=['Brave','Bright','Calm','Clever','Cosmic','Curious','Daring','Eager','Fearless','Gentle','Golden','Happy','Jolly','Keen','Lively','Lucky','Lunar','Mighty','Nimble','Patient','Quick','Quiet','Solar','Sunny','Swift','Wise'];
export const ANIMAL=['Colugo','Crab','Dolphin','Dragonfly','Dugong','Egret','Falcon','Firefly','Gecko','Heron','Hornbill','Kingfisher','Lizard','Manta','Mudskipper','Octopus','Otter','Owl','Pangolin','Seahorse','Squirrel','Sunbird','Tarsier','Terrapin','Turtle','Whale'];
export const nickname=(r=Math.random)=>`${ADJ[Math.floor(r()*ADJ.length)]} ${ANIMAL[Math.floor(r()*ANIMAL.length)]} ${10+Math.floor(r()*90)}`;
export function validNick(s){const m=/^(\w+) (\w+) ([1-9]\d)$/.exec(s||'');return !!m&&ADJ.includes(m[1])&&ANIMAL.includes(m[2]);}
