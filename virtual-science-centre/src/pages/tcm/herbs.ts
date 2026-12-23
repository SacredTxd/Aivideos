// What the herb pages say: sixteen herbs from the wall of drawers and fourteen from the kitchen. "In Chinese
// medicine" is what the tradition says, and "What science has found" is what tests have shown, and the two are kept
// apart. The sources are listed at the foot of each card.

export interface Herb {
  id: string;
  name: string;
  /** a shorter name for the front of a drawer */
  short?: string;
  zh: string;
  pinyin: string;
  latin: string;
  part: string;
  tradition: string;
  science: string;
  care?: string;
  source: string;
}

export interface KitchenHerb {
  id: string;
  name: string;
  latin: string;
  part: string;
  kitchen: string;
  science: string;
  source: string;
}

export const ADVICE = 'Ask a registered TCM physician or a doctor before taking any herb.';

export const HERBS: Herb[] = [
  {
    id: 'ginseng', name: 'Ginseng', zh: '人参', pinyin: 'rén shēn', latin: 'Panax ginseng', part: 'dried root',
    tradition: 'Used to restore qi, the body\'s vital energy in this tradition, in people who are weak or worn out.',
    science: 'Trials have not shown that it improves performance in sport. Results on blood sugar disagree with each other.',
    care: 'Trouble sleeping is the most common side effect. Studies disagree on whether it changes how the blood thinner warfarin works. It may lower blood sugar too far in people who take medicine for diabetes. Some experts advise against it for children and for women who are pregnant or breastfeeding.',
    source: 'US National Center for Complementary and Integrative Health (NCCIH), Asian ginseng',
  },
  {
    id: 'goji', name: 'Goji berry or wolfberry', short: 'Goji berry', zh: '枸杞子', pinyin: 'gǒu qǐ zǐ', latin: 'Lycium barbarum', part: 'dried ripe fruit',
    tradition: 'Said to brighten the eyes. Also dropped into soups and teas.',
    science: 'The berries hold zeaxanthin, a yellow pigment that the retina also contains. In a trial of only 27 people, those who ate a handful five times a week for 90 days had more of these pigments in the eye. Whether that protects sight is not yet known.',
    care: 'There are reports of bleeding in people who took it together with the blood thinner warfarin.',
    source: 'Li and others, Nutrients 2021 · case reports of warfarin and goji',
  },
  {
    id: 'astragalus', name: 'Astragalus', zh: '黄芪', pinyin: 'huáng qí', latin: 'Astragalus mongholicus', part: 'dried root, sliced',
    tradition: 'Used to strengthen qi and to protect a tired person against illness.',
    science: 'There is not enough reliable evidence to say whether it helps with any illness.',
    care: 'It may work against medicines that hold back the immune system.',
    source: 'NCCIH, Astragalus',
  },
  {
    id: 'danggui', name: 'Dang gui', zh: '当归', pinyin: 'dāng guī', latin: 'Angelica sinensis', part: 'dried root, sliced',
    tradition: 'The best-known herb for "nourishing the blood", often used for period problems and cooked in soups.',
    science: 'In a trial with 71 women over 24 weeks, it did no better than a dummy capsule against the symptoms of menopause. Good trials of its other uses are few.',
    care: 'It raises the risk of bleeding with blood thinners such as warfarin. Women who are pregnant or breastfeeding should avoid it.',
    source: 'Hirata and others, Fertility and Sterility 1997 · Memorial Sloan Kettering Cancer Center (MSKCC), Dong quai',
  },
  {
    id: 'chrysanthemum', name: 'Chrysanthemum', short: 'Chrysan\u00ADthemum', zh: '菊花', pinyin: 'jú huā', latin: 'Chrysanthemum morifolium', part: 'dried flower heads',
    tradition: 'Drunk as a tea to "clear heat", and for sore, tired eyes.',
    science: 'Very little of the research has been done with people, so nobody can say yet whether the tea treats anything. Unlike tea from the tea plant, it has no caffeine.',
    care: 'People who are allergic to ragweed or daisies can react to it.',
    source: 'MSKCC, Chrysanthemum',
  },
  {
    id: 'liquorice', name: 'Liquorice root', short: 'Liquorice', zh: '甘草', pinyin: 'gān cǎo', latin: 'Glycyrrhiza uralensis', part: 'dried root, sliced',
    tradition: 'Goes into almost half of all recipes, to bring the other herbs into harmony and soften their taste. Also used for coughs and sore throats.',
    science: 'Its sweetness comes from glycyrrhizin, which is many times sweeter than sugar. There is not enough evidence that it treats any illness.',
    care: 'Eating a lot for weeks can raise blood pressure and lower the potassium in the blood, which can upset the heartbeat. People with high blood pressure, heart or kidney problems, and pregnant women, should avoid it.',
    source: 'NCCIH, Licorice root · Wang and others, Journal of Ethnopharmacology 2013',
  },
  {
    id: 'chenpi', name: 'Dried tangerine peel', short: 'Tangerine peel', zh: '陈皮', pinyin: 'chén pí', latin: 'Citrus reticulata', part: 'dried peel of the ripe fruit',
    tradition: 'Used for a bloated stomach and for coughs with phlegm. The older the peel, the more it is prized.',
    science: 'The peel holds fragrant oils and compounds called flavonoids. Most of the studies so far are on cells and animals, not on people.',
    source: 'Reviews of Citri Reticulatae Pericarpium, 2024',
  },
  {
    id: 'dates', name: 'Red date or jujube', short: 'Red date', zh: '红枣', pinyin: 'hóng zǎo', latin: 'Ziziphus jujuba', part: 'dried ripe fruit',
    tradition: 'Used to nourish the blood and to strengthen the stomach, and to sweeten soups and teas.',
    science: 'A fresh jujube is rich in vitamin C, but drying in the sun destroys most of it. Few studies have tested red dates as a medicine in people.',
    source: 'Reviews of Ziziphus jujuba, 2017 and 2020 · HortScience studies of vitamin C in jujube',
  },
  {
    id: 'reishi', name: 'Reishi', zh: '灵芝', pinyin: 'líng zhī', latin: 'Ganoderma lucidum', part: 'cap and stalk of a fungus',
    tradition: 'A sign of good fortune and long life in old Chinese stories. Used to calm the mind.',
    science: 'Not a plant but a fungus that grows on wood. One review of trials found no good evidence that it lowers blood sugar, blood pressure or cholesterol in people with type 2 diabetes. Another found too little evidence to use it as a main treatment for cancer.',
    care: 'It can raise the risk of bleeding with blood thinners, and there are reports of liver damage from the powder.',
    source: 'Cochrane reviews of 2015 and 2016, Ganoderma lucidum · MSKCC, Reishi mushroom',
  },
  {
    id: 'honeysuckle', name: 'Honeysuckle', zh: '金银花', pinyin: 'jīn yín huā', latin: 'Lonicera japonica', part: 'dried flower buds',
    tradition: 'Used to "clear heat" in fevers and sore throats.',
    science: 'Its Chinese name means gold and silver flower, because the flowers open white and turn yellow. The trials with people have been small, so its effects are still uncertain.',
    source: 'National Parks Board (NParks) Flora and Fauna Web · Frontiers in Pharmacology 2021',
  },
  {
    id: 'qinghao', name: 'Sweet wormwood', zh: '青蒿', pinyin: 'qīng hāo', latin: 'Artemisia annua', part: 'dried stems and leaves',
    tradition: 'In the 4th century Ge Hong wrote down a recipe for fevers: soak a handful in water, wring it out and drink the juice.',
    science: 'That line gave Tu Youyou the idea of extracting it without high heat. Her team found artemisinin, now a key part of the medicines against malaria. She shared the Nobel Prize in 2015.',
    care: 'The tea is not a cure for malaria. The World Health Organization advises against it, because its dose is often too low to kill all the parasites, and that can also help them to become resistant.',
    source: 'Nobel Prize 2015 · World Health Organization 2019, Non-pharmaceutical forms of Artemisia',
  },
  {
    id: 'cordyceps', name: 'Cordyceps', zh: '冬虫夏草', pinyin: 'dōng chóng xià cǎo', latin: 'Ophiocordyceps sinensis', part: 'the fungus and the caterpillar it grew in',
    tradition: 'The Chinese name means winter worm, summer grass. Used to strengthen the lungs and kidneys.',
    science: 'A fungus that grows out of a moth caterpillar in the soil of the high Himalaya and Tibet. There is not enough evidence that it treats any illness. So many are dug up that the species is listed as vulnerable.',
    care: 'It may add to the effect of blood thinners and of medicines for diabetes.',
    source: 'IUCN Red List 2020 · MSKCC, Cordyceps',
  },
  {
    id: 'poria', name: 'Poria', zh: '茯苓', pinyin: 'fú líng', latin: 'Wolfiporia cocos', part: 'the dried lump of the fungus, cut into cubes',
    tradition: 'Used to "drain dampness", for the digestion and to calm the mind.',
    science: 'A fungus that grows underground on the roots of pine trees. There are many studies in the laboratory, but not enough good trials with people.',
    source: 'Ríos, Planta Medica 2011 · review of Poria cocos, 2020',
  },
  {
    id: 'shanyao', name: 'Chinese yam', zh: '山药', pinyin: 'shān yào', latin: 'Dioscorea polystachya', part: 'dried tuber, sliced',
    tradition: 'Used as a gentle tonic for people who are weak, and cooked as a vegetable.',
    science: 'A starchy food, and one of the few yams that can be eaten raw. Tiny needle-shaped crystals under its skin can make your hands itch while you peel it.',
    source: 'Review of Chinese yam, 2020 · Journal of Home Economics of Japan, on its crystals',
  },
  {
    id: 'huanglian', name: 'Huang lian', zh: '黄连', pinyin: 'huáng lián', latin: 'Coptis chinensis', part: 'dried rhizome',
    tradition: 'Famous for its bitterness. Used to "clear heat", above all for upset stomachs and diarrhoea.',
    science: 'Its yellow colour and much of its bitter taste come from berberine, a compound that scientists are still testing.',
    care: 'Singapore banned it in 1978 because of jaundice in newborn babies, and has allowed it again since 2016 with warnings. It is not for babies, for women who are pregnant or breastfeeding, or for people with G6PD deficiency.',
    source: 'Health Sciences Authority (HSA), Singapore, 2016',
  },
  {
    id: 'mahuang', name: 'Ma huang', zh: '麻黄', pinyin: 'má huáng', latin: 'Ephedra sinica', part: 'dried green stems',
    tradition: 'Used for colds, coughs and wheezing.',
    science: 'It contains ephedrine, which opens the airways, and pseudoephedrine, which is used in some medicines for a blocked nose.',
    care: 'It also makes the heart work harder. In 2004 the USA banned it from food supplements after heart attacks and strokes.',
    source: 'NCCIH, Ephedra · review of Ephedrae Herba, Molecules 2023',
  },
];

export const KITCHEN: KitchenHerb[] = [
  {
    id: 'basil', name: 'Basil', latin: 'Ocimum basilicum', part: 'leaves',
    kitchen: 'Pesto, pizza and tomato salads.',
    science: 'The smell is kept in tiny oil glands on the leaf. Rub a leaf and the glands break open.',
    source: 'Gang and others, Plant Physiology 2001, on the oil glands of basil',
  },
  {
    id: 'thai-basil', name: 'Thai basil', latin: 'Ocimum basilicum var. thyrsiflora', part: 'leaves',
    kitchen: 'Green curry and three-cup chicken.',
    science: 'The same species as sweet basil. Its aniseed smell comes mostly from a compound called estragole.',
    source: 'Molecules 2018, on the oils of basil varieties',
  },
  {
    id: 'mint', name: 'Mint', latin: 'Mentha species', part: 'leaves',
    kitchen: 'Teas, salads and chutney.',
    science: 'Menthol, found in peppermint, switches on the same nerve sensor as cold does. Your mouth feels cool, but its temperature has not dropped.',
    source: 'Nobel Prize 2021, on the receptor TRPM8',
  },
  {
    id: 'coriander', name: 'Coriander', latin: 'Coriandrum sativum', part: 'leaves, stems, roots and seeds',
    kitchen: 'Scattered over porridge, soups and satay beef.',
    science: 'To some people it tastes of soap. A small part of the reason is in their genes, near a gene for a smell receptor.',
    source: 'Eriksson and others, Flavour 2012, with 14 604 people',
  },
  {
    id: 'lemongrass', name: 'Lemongrass', latin: 'Cymbopogon citratus', part: 'the pale lower stem',
    kitchen: 'Tom yam soup, rendang and laksa paste.',
    science: 'A true grass. It smells of lemon because both hold the same fragrant compound, citral.',
    source: 'Studies of the oil of Cymbopogon citratus',
  },
  {
    id: 'ginger', name: 'Ginger', latin: 'Zingiber officinale', part: 'rhizome, a stem that grows underground',
    kitchen: 'Steamed fish, chicken rice and ginger tea.',
    science: 'Drying or heating changes its hot-tasting gingerol into shogaol. That is one reason why dried ginger tastes different from fresh ginger.',
    source: 'Review of gingerols and shogaols, 2018',
  },
  {
    id: 'turmeric', name: 'Turmeric', latin: 'Curcuma longa', part: 'rhizome, a stem that grows underground',
    kitchen: 'Curry powder and yellow rice.',
    science: 'Its yellow dye, curcumin, turns red-brown in an alkali. A turmeric stain that meets soap can do the same.',
    source: 'Royal Society of Chemistry, Analyst 2025, on curcumin and pH',
  },
  {
    id: 'curry-leaf', name: 'Curry leaf', latin: 'Murraya koenigii', part: 'leaves',
    kitchen: 'Fried in hot oil at the start of dhal and fish head curry.',
    science: 'It belongs to the same family as oranges and limes. Curry powder is a mixture of other spices and is not made from this tree.',
    source: 'NParks Flora and Fauna Web',
  },
  {
    id: 'laksa-leaf', name: 'Laksa leaf', latin: 'Persicaria odorata', part: 'leaves',
    kitchen: 'Shredded over a bowl of laksa.',
    science: 'Some call it Vietnamese mint, but it is not a mint. It belongs to the family of buckwheat.',
    source: 'NParks Flora and Fauna Web',
  },
  {
    id: 'spring-onion', name: 'Spring onion', latin: 'Allium fistulosum', part: 'leaves and white stem',
    kitchen: 'Chopped over almost anything.',
    science: 'The onion smell is not there until you cut. Broken cells let an enzyme meet sulfur compounds, and the smell is made on the spot.',
    source: 'Review of Allium sulfur compounds, 2015',
  },
  {
    id: 'chilli', name: 'Chilli', latin: 'Capsicum annuum', part: 'fruit',
    kitchen: 'Sambal, curries and chilli crab.',
    science: 'Capsaicin switches on the nerve sensor for heat, so your mouth feels burnt when nothing is hot. Birds do not feel it, and they spread the seeds.',
    source: 'Nobel Prize 2021, on the receptor TRPV1 · Tewksbury and Nabhan, Nature 2001',
  },
  {
    id: 'rosemary', name: 'Rosemary', latin: 'Salvia rosmarinus', part: 'leaves',
    kitchen: 'Roast chicken, lamb and potatoes.',
    science: 'It comes from the dry coasts of the Mediterranean. Its narrow leaves, rolled under at the edges, lose little water.',
    source: 'Royal Horticultural Society',
  },
  {
    id: 'pandan', name: 'Pandan', latin: 'Pandanus amaryllifolius', part: 'leaves',
    kitchen: 'Kaya, chiffon cake and coconut rice.',
    science: 'Its main scent is the same compound that gives jasmine rice and basmati rice their smell.',
    source: 'Studies of 2-acetyl-1-pyrroline in pandan and rice',
  },
  {
    id: 'butterfly-pea', name: 'Butterfly pea', latin: 'Clitoria ternatea', part: 'flowers',
    kitchen: 'Blue rice for nasi kerabu, and blue kueh.',
    science: 'Its blue pigments, called anthocyanins, turn purple and then pink in an acid. Try it at the indicator bench in the herb garden.',
    source: 'University of Florida, Butterfly pea',
  },
];
