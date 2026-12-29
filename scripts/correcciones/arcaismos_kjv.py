"""Add notes defining archaic KJV words to scripts/correcciones/correcciones.json
(kjv-strong -> notes), one book at a time. Then run aplicar.py.

    python scripts/correcciones/arcaismos_kjv.py Matthew
    python scripts/correcciones/aplicar.py

To drop a word, delete its line from GLOSSARY (or OVERRIDE) and run both again:
this script takes its earlier notes off that book first, so removed words lose
their notes.

GLOSSARY: words noted wherever they occur. CONTEXT: words noted only in the verses
listed in OVERRIDE (their meaning there is archaic, elsewhere it is modern), or
with a different definition in that verse. Common grammar forms (thee, thou, ye,
thy, hath, doth, -eth/-est verbs, unto) are not noted.
Each verse gets one note per token; several words in one token share it. Notes
written by hand (not in the "word: definition." form) are kept when re-running.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

GLOSSARY = {
    # time, place, manner
    'afar': 'far away ("afar off" = at a distance)',
    'alway': 'always',
    'anon': 'at once, immediately',
    'forthwith': 'immediately',
    'straightway': 'immediately',
    'presently': 'immediately, at once (not "soon")',
    'hence': 'from here', 'henceforth': 'from now on', 'henceforward': 'from now on',
    'thenceforth': 'from that time on',
    'hither': 'here, to this place', 'thither': 'there, to that place',
    'thence': 'from there', 'whence': 'from where',
    'nigh': 'near',
    'morrow': 'the next day, tomorrow',
    'twain': 'two', 'thrice': 'three times',
    'asunder': 'apart',
    'whiles': 'while',
    'whithersoever': 'wherever', 'wheresoever': 'wherever',
    'whoso': 'whoever',
    'wherein': 'in which',
    'whereunto': 'to what ("whereunto shall I liken" = to what shall I compare)',
    'whereupon': 'upon which, after which',
    'wherewith': 'with what', 'wherewithal': 'with what',
    'thereat': 'by it, through it', 'therein': 'in it', 'thereof': 'of it',
    'thereon': 'on it', 'hereof': 'of this',
    'forasmuch': 'since, because ("forasmuch as" = since)',
    'inasmuch': 'to the extent that ("inasmuch as" = in so far as)',
    'insomuch': 'so much so (that)',
    'howbeit': 'however, nevertheless',
    'lest': 'so that … not; for fear that',
    'selfsame': 'very same',
    'throughly': 'thoroughly, completely',
    'privily': 'secretly, privately',
    'straitly': 'strictly, sternly',
    'strait': 'narrow',
    'sore': 'greatly, severely',
    'despitefully': 'with malice, spitefully',
    'spitefully': 'shamefully, with insult',
    'grievous': 'heavy, burdensome; severe',
    'grievously': 'severely, terribly',
    'verily': 'truly (Greek amēn)',
    'lo': 'look! see!',
    # verbs (old forms)
    'spake': 'spoke', 'brake': 'broke', 'bade': 'told, commanded; invited',
    'bare': 'carried, bore',
    'forbad': 'forbade, hindered', 'slew': 'killed',
    'smote': 'struck', 'smite': 'strike', 'wrought': 'worked, did, performed',
    'durst': 'dared', 'crew': 'crowed',
    'shew': 'show', 'shewed': 'showed', 'sheweth': 'shows',
    'besought': 'begged, pleaded with', 'beseeching': 'begging, pleading with',
    'wax': 'grow, become', 'waxed': 'grew, became',
    'tarry': 'stay, remain; wait', 'tarried': 'delayed; stayed',
    'rend': 'tear', 'rent': 'tore, torn',
    'abode': 'stayed, remained',
    'dureth': 'lasts, endures',
    'listed': 'wanted ("as they listed" = as they pleased)',
    'wont': 'accustomed, in the habit',
    'minded': 'intended, planned',
    'liken': 'compare', 'likened': 'compared',
    'mete': 'measure out',
    'sever': 'separate',
    'salute': 'greet',
    'cleave': 'cling, hold fast',
    'upbraid': 'reproach, rebuke',
    'adjure': 'charge under oath, solemnly command',
    'forswear': 'swear falsely, break an oath',
    'covenanted': 'agreed, bargained',
    'bewrayeth': 'betrays, gives away',
    'buffeted': 'struck with the fists',
    'entreated': 'treated (here, mistreated)',
    'constrained': 'made, compelled',
    'arrayed': 'clothed, dressed',
    'befallen': 'happened (to)',
    'compass': 'travel around, go over',
    'sue': 'take to court',
    'tithe': 'give a tenth',
    'garnish': 'decorate, adorn', 'garnished': 'decorated, put in order',
    'hedged': 'fenced in, surrounded with a hedge',
    'hewn': 'cut (down, or out of rock)',
    'platted': 'braided, woven',
    'strawed': 'scattered, spread',
    'piped': 'played the flute',
    'trimmed': 'prepared (trimmed the wicks of)',
    'sanctifieth': 'makes holy, sets apart',
    'hungred': 'hungry ("an hungred" = hungry)',
    'hungered': 'was hungry',
    'athirst': 'thirsty',
    'offend': 'cause to stumble, cause to sin (Greek skandalizō)',
    'offended': 'caused to stumble; took offence (would not accept him)',
    'offence': 'cause of stumbling, snare', 'offences': 'causes of stumbling, snares',
    'heed': 'attention ("take heed" = be careful, watch out)',
    'cheer': 'courage ("be of good cheer" = take courage)',
    # people
    'brethren': 'brothers (also: fellow believers)',
    'damsel': 'girl, young woman; servant girl',
    'espoused': 'engaged, betrothed (legally pledged in marriage)',
    'goodman': 'master (of the house)',
    'husbandmen': 'farmers; here, tenant farmers working a vineyard',
    'publican': 'tax collector (for Rome)', 'publicans': 'tax collectors (for Rome)',
    'heathen': 'Gentiles, pagans (non-Jews)',
    'proselyte': 'a convert (to Judaism)',
    'tetrarch': 'ruler of part of a province (originally a fourth part)',
    'minstrels': 'musicians (here, flute players hired for mourning)',
    'exchangers': 'bankers, moneychangers',
    'winebibber': 'drunkard, heavy drinker of wine',
    'sucklings': 'nursing infants',
    'dumb': 'unable to speak, mute',
    'halt': 'lame, crippled',
    'lunatick': 'epileptic (Greek selēniazomai, "moon-struck")',
    'palsy': 'paralysis ("sick of the palsy" = paralyzed)',
    'devils': 'demons, evil spirits (Greek daimonia), not "the devil" (diabolos)',
    'ghost': 'spirit ("Holy Ghost" = Holy Spirit; "gave/yielded up the ghost" = died)',
    # things
    'raiment': 'clothing', 'vesture': 'clothing, garment',
    'cloke': 'cloak, outer robe', 'girdle': 'belt (of leather or cloth)',
    'hem': 'edge, fringe (the tassel of the garment)',
    'scrip': "traveller's bag", 'staves': 'staffs, clubs',
    'charger': 'large platter', 'bottles': 'wineskins (leather bags)',
    'candle': 'oil lamp', 'candlestick': 'lampstand',
    'bushel': 'a basket or bowl for measuring grain',
    'closet': 'inner, private room',
    'draught': 'latrine, sewer',
    'garner': 'granary, barn',
    'fan': 'winnowing fork, for tossing grain so the wind blows the chaff away',
    'mote': 'speck, tiny splinter', 'beam': 'plank, log',
    'cubit': 'about 18 inches (45 cm), the length of a forearm',
    'jot': 'yod, the smallest letter of the Hebrew alphabet',
    'tittle': 'a tiny stroke that tells one Hebrew letter from another',
    'raca': 'Aramaic insult: "empty-head", "good-for-nothing"',
    'mammon': 'wealth, riches (Aramaic)',
    'tares': 'darnel, a weed that looks like wheat while it grows',
    'anise': 'dill', 'cummin': 'a small aromatic seed used as spice',
    'phylacteries': 'small leather boxes holding Scripture verses, worn on the forehead and arm',
    'usury': 'interest (on money lent)',
    'fatlings': 'fattened animals', 'victuals': 'food, provisions',
    'meat': 'food of any kind ("sat at meat" = reclined at a meal)',
    'meal': 'flour, ground grain',
    'corn': 'grain (wheat or barley), not maize',
    'leaven': 'yeast',
    'fowls': 'birds',
    'ass': 'donkey', 'swine': 'pigs', 'cock': 'rooster',
    'eagles': 'probably vultures (Greek aetos), which gather over a carcass',
    'whale': 'a great sea creature, a huge fish (Greek kētos)',
    'ship': 'boat',
    'coasts': 'borders, region, territory (not necessarily by the sea)',
    'fame': 'report, news (about him)',
    'sepulchre': 'tomb', 'sepulchres': 'tombs', 'whited': 'whitewashed',
    'carcase': 'dead body',
    'penny': 'denarius, a Roman silver coin, a day’s wage for a labourer',
    'pence': 'denarii (plural of penny), Roman silver coins, each a day’s wage',
    'farthing': 'the smallest copper coin',
    'talent': 'a very large sum (about 6,000 denarii, some 20 years’ wages)',
    'talents': 'very large sums (each about 6,000 denarii, some 20 years’ wages)',
    'tribute': 'tax (paid to a ruler)',
    'custom': 'toll, tax',
    'receipt': 'place of receiving ("receipt of custom" = tax booth)',
    'alms': 'gifts to the poor, charity',
    'sackcloth': 'coarse cloth worn in mourning or repentance',
    'tabernacles': 'tents, shelters',
    'shewbread': 'showbread: the consecrated bread set before God in the tabernacle and temple',
    'hosanna': '"Save, we pray" (Hebrew), a cry of praise',
    'superscription': 'inscription',
    'divorcement': 'divorce',
    'remission': 'forgiveness, release',
    'regeneration': 'the renewal of all things (the new creation)',
    'pestilences': 'plagues, epidemics',
    'subtilty': 'cunning, trickery',
    'countenance': 'face, expression',
    'communication': 'speech, what you say',
    'variance': 'conflict ("set at variance" = turn against)',
    'hire': 'wages, pay', 'spoil': 'plunder',
    'deepness': 'depth', 'lowring': 'overcast, dark and threatening',
    'divers': 'various, of different kinds',
    'plenteous': 'plentiful',
    'laden': 'loaded, weighed down', 'leathern': 'made of leather',
    'unwashen': 'unwashed',
    'goodly': 'fine, beautiful, valuable',
    'gross': 'dull, insensitive (literally "thick, fat")',
    'hallowed': 'held holy, honoured as holy',
    'harmless': 'innocent, pure',
    'ravening': 'ravenous, greedy for prey',
    'savour': 'flavour, taste',
    'savourest': 'set your mind on ("thou savourest not" = you are not thinking of)',
    'uppermost': 'highest, most honoured',
    'uttermost': 'very last',
    'vexed': 'tormented, afflicted',
    'suck': 'nurse, breast-feed ("give suck")',
}

# Book-specific definitions: added to GLOSSARY for that book only, and replacing a
# GLOSSARY definition that fits another book (e.g. Matthew) but not this one.
SOJOURN = 'live as a foreigner, stay for a while'
BOOK_GLOSSARY = {
    'Genesis': {
        # GLOSSARY words with a different sense in Genesis
        'bare': 'bore (gave birth to); carried',
        'entreated': 'treated ("entreated Abram well" = treated him well)',
        'offended': 'wronged, sinned against',
        'savour': 'smell, aroma ("sweet savour" = pleasing aroma)',
        'verily': 'truly, surely',
        'uppermost': 'top, highest',
        'straitly': 'closely, in detail',
        'custom': 'way, manner ("the custom of women" = her monthly period)',
        'tribute': 'forced labour ("a servant unto tribute" = put to forced labour)',
        'brethren': 'brothers; also relatives, kinsmen ("we be brethren" = we are family)',
        'meat': 'food (of any kind)',
        # words not in GLOSSARY
        'whales': 'great sea creatures (Hebrew tannînim)',
        'firmament': 'expanse, the sky (Hebrew rāqîaʿ, "something spread out")',
        'replenish': 'fill (not "refill")',
        'bdellium': 'a fragrant resin (or possibly pearls)',
        'onyx': 'a precious stone (Hebrew šōham)',
        'compasseth': 'goes around, encircles', 'compassed': 'surrounded',
        'subtil': 'crafty, cunning', 'enmity': 'hostility, hatred',
        'tiller': 'farmer ("tiller of the ground")',
        'firstlings': 'firstborn animals (of the flock)',
        'vagabond': 'wanderer',
        'instructer': 'forger ("an instructer of every artificer" = a forger of every kind of tool)',
        'artificer': 'tool, instrument (of bronze and iron)',
        'begat': 'became the father of', 'beget': 'father, become the father of',
        'begettest': 'father, become the father of',
        'gopher': 'an unknown kind of wood (Hebrew gōper), perhaps cypress',
        'sevens': 'in sevens (seven of each kind, or seven pairs)',
        'asswaged': 'went down, subsided', 'abated': 'went down, decreased',
        'pluckt': 'plucked, picked', 'seedtime': 'sowing time',
        'isles': 'coastlands, distant shores',
        'slime': 'tar, bitumen (asphalt)', 'slimepits': 'tar pits (pits of bitumen)',
        'morter': 'mortar', 'confound': 'confuse, mix up',
        'betwixt': 'between', 'whither': 'where, to which place',
        'possessor': 'owner (Hebrew qōnēh, also "maker, creator")',
        'tithes': 'a tenth (of everything)',
        'shoelatchet': 'sandal strap',
        'herdmen': 'herdsmen', 'menservants': 'male servants',
        'womenservants': 'female servants', 'maidservants': 'female servants',
        'handmaid': 'female servant, slave girl', 'handmaids': 'female servants, slave girls',
        'handmaidens': 'female servants, slave girls',
        'bondwoman': 'slave woman', 'bondman': 'slave', 'bondmen': 'slaves',
        'peradventure': 'perhaps, maybe',
        'fourscore': 'eighty (four times twenty)', 'threescore': 'sixty (three times twenty)',
        'sojourn': SOJOURN, 'sojourned': 'lived as a foreigner, stayed for a while',
        'sojourner': 'foreign resident', 'stead': 'place ("in his stead" = in his place)',
        'fetcht': 'fetched, brought', 'bowshot': 'the distance an arrow flies',
        'aileth': 'troubles ("what aileth thee" = what is wrong with you)',
        'buryingplace': 'burial place, grave',
        'intreat': 'plead (on someone\'s behalf)',
        'intreated': 'prayed, pleaded ("was intreated of him" = answered his prayer)',
        'ungirded': 'unharnessed, took the loads off (the camels)',
        'provender': 'fodder, animal feed', 'betimes': 'early (in the morning)',
        'lentiles': 'lentils', 'pottage': 'stew, thick soup', 'sod': 'boiled, cooked',
        'venison': 'game (meat from hunting), not only deer',
        'savoury': 'tasty, well-seasoned ("savoury meat" = a tasty dish)',
        'kid': 'young goat', 'kids': 'young goats',
        'supplanted': 'tripped up, cheated (a play on Jacob\'s name, "heel-grabber")',
        'cunning': 'skilful', 'wot': 'know', 'wotteth': 'knows',
        'favoured': 'looking ("well favoured" = good-looking; "ill favoured" = ugly)',
        'mandrakes': 'a plant whose root was believed to help women conceive',
        'ringstraked': 'striped, with rings or streaks (on the legs)',
        'grisled': 'spotted, dappled', 'strakes': 'streaks, stripes', 'pilled': 'peeled',
        'chesnut': 'plane tree (Hebrew ʿarmôn), not a chestnut',
        'gutters': 'watering troughs, channels', 'milch': 'giving milk, nursing',
        'tabret': 'tambourine', 'chode': 'quarrelled, argued',
        'strove': 'quarrelled, contended',
        'unawares': 'without (him) knowing, secretly',
        'yesternight': 'last night', 'vail': 'veil', 'booths': 'shelters (made of branches)',
        'dukes': 'chiefs, clan leaders', 'overdrive': 'drive too hard',
        'requite': 'repay, pay back', 'surety': 'guarantee, pledge ("of a surety" = certainly; "be surety" = guarantee)',
        'communed': 'talked, spoke together', 'communing': 'talking',
        'hearken': 'listen (and obey)', 'hearkened': 'listened (and obeyed)',
        'builded': 'built', 'hasted': 'hurried', 'sware': 'swore (an oath)',
        'digged': 'dug', 'forgat': 'forgot', 'gat': 'got, went ("gat him up" = got up)',
        'stript': 'stripped', 'laded': 'loaded', 'lade': 'load',
        'wroth': 'angry', 'eventide': 'evening', 'kine': 'cows',
        'obeisance': 'a deep bow (to show respect)',
        'merchantmen': 'merchants, traders', 'traffick': 'trade, do business',
        'spicery': 'spices', 'beguiled': 'deceived', 'harlot': 'prostitute',
        'whoredom': 'prostitution, sexual immorality',
        'butler': 'cupbearer (the king\'s wine steward)', 'butlers': 'cupbearers',
        'butlership': 'office of cupbearer', 'bakemeats': 'baked goods, pastries',
        'rank': 'full, plump (healthy)',
        'fatfleshed': 'fat, plump', 'leanfleshed': 'thin, gaunt',
        'vestures': 'garments, clothing',
        'signet': 'seal, signet ring (used to sign)',
        'earing': 'ploughing', 'dearth': 'famine, scarcity',
        'tenor': 'content, substance (of what was said)',
        'messes': 'portions (of food)', 'dainties': 'delicacies, rich food',
        'divineth': 'practises divination, finds out by omens',
        'nought': 'nothing', 'espied': 'saw, spotted', 'endued': 'endowed, gifted',
        'innocency': 'innocence', 'selfwill': 'stubbornness, wilfulness',
        'waxen': 'grown, become ("waxen old" = grown old)',
        'overspread': 'populated (spread over)',
        'wittingly': 'deliberately, on purpose',
        'nativity': 'birth ("land of his nativity" = his birthplace)',
        'kindred': 'relatives, family; homeland',
        'loins': 'hips, waist; the body as the source of descendants',
        'bowels': 'insides: the womb or body ("out of thine own bowels" = your own child), or the heart as the seat of feelings',
        'yearn': 'grow warm ("his bowels did yearn" = he was deeply moved)',
        'lien': 'lain ("lien with" = slept with)',
        'lighted': 'got down (from a camel); came upon (a place)',
        'hindermost': 'last, at the rear', 'tidings': 'news', 'yonder': 'over there',
        'travail': 'labour (in childbirth)', 'travailed': 'was in labour, went into labour',
        'shekel': 'a weight of silver (about 11 grams), later a coin',
        'shekels': 'weights of silver (about 11 grams each), later coins',
        'cubits': 'about 18 inches (45 cm) each, the length of a forearm',
        'husbandman': 'farmer', 'fowl': 'birds (any flying creature)',
        'progenitors': 'ancestors', 'befall': 'happen (to)', 'befell': 'happened (to)',
        'whereof': 'of which', 'whereon': 'on which', 'whensoever': 'whenever',
        'whomsoever': 'whomever',
        'couching': 'lying down, crouching', 'couched': 'lay down, crouched',
        'whelp': 'cub', 'ravin': 'tear (its prey), devour',
        'lawgiver': 'ruler\'s staff, sceptre (Hebrew məḥōqēq); or a lawgiver',
        'habitations': 'dwellings, places where they lived',
        'grove': 'a tamarisk tree (Hebrew ʾēšel)',
    },
}

# Words noted only where OVERRIDE lists them. 'devil' is "the devil" (diabolos)
# except where the Greek is daimonion (a demon).
CONTEXT = {'meet', 'borders', 'suffer', 'suffered', 'thought', 'watch', 'room', 'rooms',
           'ear', 'ears', 'idle', 'debtor', 'ought', 'let', 'generation', 'palace', 'hall',
           'band', 'fellows', 'evil', 'repented', 'canaanite', 'issue', 'flax', 'strain',
           'council', 'corrupt', 'prevented', 'single', 'away', 'devil',
           'generations', 'bands', 'clave', 'repenteth', 'plain', 'tender', 'lightly'}

ALLOW = 'allow, permit'
NO_THOUGHT = '"take no thought" = do not be anxious, do not worry'
DEMON = 'demon, evil spirit (Greek daimonion)'
DIVORCE = '"put away" = divorce'
TOLEDOT = 'family history, account (Hebrew tôlədôt): "these are the generations of" = this is the story of'
HELP_MEET = 'suitable ("an help meet for him" = a helper suitable for him)'
EARS = 'heads (of grain)'
OVERRIDE = {
    'Matthew': {
        (1, 1): {'generation': 'family history, record of ancestry'},
        (1, 19): {'away': DIVORCE},
        (2, 22): {'room': '"in the room of" = in place of'},
        (3, 7): {'generation': 'brood, offspring'},
        (3, 8): {'meet': 'fitting, proper'},
        (3, 15): {'suffer': ALLOW, 'suffered': 'allowed'},
        (5, 22): {'council': 'the Sanhedrin, the Jewish high court'},
        (5, 23): {'ought': 'anything (= aught)'},
        (5, 31): {'away': DIVORCE},
        (5, 32): {'away': DIVORCE},
        (6, 19): {'corrupt': 'destroy, consume'},
        (6, 20): {'corrupt': 'destroy, consume'},
        (6, 22): {'single': 'healthy, clear (an eye that sees well); undivided'},
        (6, 25): {'thought': NO_THOUGHT},
        (6, 27): {'thought': 'anxious thought, worry'},
        (6, 28): {'thought': '"take thought" = be anxious, worry'},
        (6, 31): {'thought': NO_THOUGHT},
        (6, 34): {'thought': NO_THOUGHT},
        (7, 17): {'corrupt': 'rotten, bad'},
        (7, 18): {'corrupt': 'rotten, bad'},
        (8, 21): {'suffer': ALLOW},
        (8, 31): {'suffer': ALLOW},
        (9, 20): {'issue': 'flow; "issue of blood" = bleeding, hemorrhage'},
        (9, 32): {'devil': DEMON},
        (9, 33): {'devil': DEMON},
        (10, 4): {'canaanite': 'Zealot (from Aramaic qanʼan, "zealous"), not a native of Canaan'},
        (10, 19): {'thought': NO_THOUGHT},
        (11, 16): {'fellows': 'companions, playmates'},
        (11, 18): {'devil': DEMON},
        (12, 1): {'ears': 'heads (of grain)'},
        (12, 14): {'council': '"held a council" = plotted together'},
        (12, 20): {'flax': '"smoking flax" = a smouldering lamp wick'},
        (12, 22): {'devil': DEMON},
        (12, 33): {'corrupt': 'rotten, bad'},
        (12, 34): {'generation': 'brood, offspring'},
        (12, 36): {'idle': 'careless, useless'},
        (14, 25): {'watch': 'a division of the night; the fourth watch = about 3 to 6 a.m.'},
        (15, 22): {'devil': DEMON},
        (15, 26): {'meet': 'fitting, proper'},
        (17, 17): {'suffer': 'bear with, put up with'},
        (17, 18): {'devil': DEMON},
        (17, 25): {'prevented': 'spoke first to, anticipated'},
        (19, 3): {'away': DIVORCE},
        (19, 7): {'away': DIVORCE},
        (19, 8): {'suffered': 'allowed', 'away': DIVORCE},
        (19, 9): {'away': DIVORCE},
        (19, 14): {'suffer': ALLOW},
        (20, 15): {'evil': '"is thine eye evil" = are you envious, begrudging'},
        (21, 3): {'ought': 'anything (= aught)'},
        (21, 29): {'repented': 'changed his mind, regretted it'},
        (21, 32): {'repented': 'changed your minds'},
        (21, 33): {'let': '"let it out" = rented it out, leased it'},
        (21, 41): {'let': '"let out" = rent out, lease'},
        (22, 25): {'issue': 'offspring, children'},
        (23, 5): {'borders': 'tassels, fringes (on the corners of the garment)'},
        (23, 6): {'rooms': 'places, seats (of honour)'},
        (23, 13): {'suffer': ALLOW},
        (23, 16): {'debtor': 'bound (by his oath)'},
        (23, 24): {'strain': '"strain at a gnat" = strain out a gnat (filter it from a drink)'},
        (23, 33): {'generation': 'brood, offspring'},
        (24, 43): {'watch': 'a division of the night', 'suffered': 'allowed'},
        (26, 3): {'palace': 'courtyard, residence'},
        (26, 58): {'palace': 'courtyard, residence'},
        (26, 59): {'council': 'the Sanhedrin, the Jewish high court'},
        (26, 69): {'palace': 'courtyard'},
        (27, 3): {'repented': '"repented himself" = was seized with remorse, regretted it'},
        (27, 27): {'hall': '"common hall" = the praetorium, the governor’s headquarters',
                   'band': 'cohort, a unit of Roman soldiers (up to 600 men)'},
        (27, 49): {'let': '"let be" = leave him alone, wait'},
        (27, 65): {'watch': 'guard (of soldiers)'},
        (27, 66): {'watch': 'guard (of soldiers)'},
        (28, 11): {'watch': 'guard (of soldiers)'},
    },
    'Genesis': {
        (2, 4): {'generations': TOLEDOT},
        (2, 18): {'meet': HELP_MEET},
        (2, 20): {'meet': HELP_MEET},
        (5, 1): {'generations': TOLEDOT},
        (6, 6): {'repented': 'was sorry, grieved (Hebrew nāḥam), not "turned from sin"'},
        (6, 7): {'repenteth': 'grieves ("it repenteth me" = I am sorry, Hebrew nāḥam)'},
        (6, 9): {'generations': TOLEDOT + '; "perfect in his generations" = blameless among the people of his time'},
        (10, 1): {'generations': TOLEDOT},
        (10, 32): {'generations': 'family lines, genealogies'},
        (11, 10): {'generations': TOLEDOT},
        (11, 27): {'generations': TOLEDOT},
        (20, 6): {'suffered': 'allowed'},
        (22, 3): {'clave': 'split (the wood)'},
        (25, 12): {'generations': TOLEDOT},
        (25, 13): {'generations': 'family lines (in order of birth)'},
        (25, 19): {'generations': TOLEDOT},
        (25, 27): {'plain': 'quiet, mild (Hebrew tām, "complete, blameless")'},
        (26, 10): {'lightly': 'easily'},
        (29, 17): {'tender': 'weak, dull ("tender eyed" = with weak or dull eyes; the Hebrew may also mean "soft, gentle")'},
        (31, 7): {'suffered': 'allowed'},
        (31, 28): {'suffered': 'allowed'},
        (32, 7): {'bands': 'camps, companies (of people and flocks)'},
        (32, 10): {'bands': 'camps, companies (of people and flocks)'},
        (34, 3): {'clave': 'clung, was deeply attached'},
        (36, 1): {'generations': TOLEDOT},
        (36, 9): {'generations': TOLEDOT},
        (37, 2): {'generations': TOLEDOT},
        (39, 6): {'ought': 'anything (= aught)'},
        (41, 5): {'ears': EARS}, (41, 6): {'ears': EARS}, (41, 7): {'ears': EARS},
        (41, 22): {'ears': EARS}, (41, 23): {'ears': EARS}, (41, 24): {'ears': EARS},
        (41, 26): {'ears': EARS}, (41, 27): {'ears': EARS},
        (44, 15): {'divine': 'find things out by divination (omens)'},
        (47, 18): {'ought': 'anything (= aught)'},
        (48, 6): {'issue': 'offspring, children'},
        (49, 5): {'habitations': 'perhaps "swords" or "plans" (the Hebrew mekērâ is uncertain)'},
    },
}

PUNCT = '.,;:?!()“”"‘’\'—-'

def norm(w):
    w = re.sub(r"[’']s$", '', w.strip(PUNCT))
    return w.lower()

def wherefore_def(text, at):
    end = re.search(r'[.?!:;]', text[at:])
    return 'why' if end and end.group(0) == '?' else 'therefore, for this reason'

def notes_for_book(book):
    books = open(os.path.join(ROOT, 'src', 'js', 'books.js'), encoding='utf-8').read()
    lines = re.search(r'PACKED = `(.*?)`', books, re.S).group(1).strip().splitlines()
    no = next(i for i, l in enumerate(lines, 1)
              if book.lower() in (l.split('|')[1].lower(), l.split('|')[2].lower()))
    en = lines[no - 1].split('|')[1]
    d = json.load(open(os.path.join(ROOT, 'public', 'data', 'bibles', 'kjv-strong', f'{no}.json'),
                       encoding='utf-8'))
    over = OVERRIDE.get(en, {})
    gloss = {**GLOSSARY, **BOOK_GLOSSARY.get(en, {})}
    out = {}
    for ch, vv in d['w'].items():
        for i, toks in enumerate(vv):
            text = d['v'][ch][i]
            ov = over.get((int(ch), i + 1), {})
            seen, notes, pos = set(), {}, 0
            for t in toks:
                key, parts = None, []
                for raw in t['t'].split(' '):
                    w = norm(raw)
                    at = text.find(raw, pos)
                    if at >= 0:
                        pos = at + len(raw)
                    if not w or w in seen:
                        continue
                    if w in ov:
                        df = ov[w]
                    elif w == 'wherefore':
                        df = wherefore_def(text, max(at, 0))
                    elif w in CONTEXT:
                        continue
                    else:
                        df = gloss.get(w)
                    if not df:
                        continue
                    seen.add(w)
                    key = key or raw
                    parts.append(f'{w}: {df}.')
                if parts:
                    notes[key] = ' '.join(parts)
            if notes:
                out[f'{en} {ch}:{i + 1}'] = notes
    return en, out

def main():
    if len(sys.argv) < 2:
        sys.exit('usage: arcaismos_kjv.py <Book>')
    en, new = notes_for_book(' '.join(sys.argv[1:]))
    path = os.path.join(HERE, 'correcciones.json')
    cfg = json.load(open(path, encoding='utf-8'))
    notes = cfg.setdefault('kjv-strong', {}).setdefault('notes', {})
    # drop this script's earlier notes for the book (hand-written ones stay)
    for ref in [r for r in notes if r.startswith(en + ' ')]:
        notes[ref] = {k: v for k, v in notes[ref].items() if not re.match(r'^[a-z]+: ', v)}
        if not notes[ref]:
            del notes[ref]
    for ref, items in new.items():
        notes.setdefault(ref, {}).update(items)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
        f.write('\n')
    # aplicar.py only adds notes, so take this script's old notes off the Bible's
    # words first; aplicar.py then puts back the ones still in the list.
    sys.path.insert(0, HERE)
    sys.dont_write_bytecode = True
    from aplicar import dump_like, BOOK_NO
    bp = os.path.join(ROOT, 'public', 'data', 'bibles', 'kjv-strong', f'{BOOK_NO[en.lower()]}.json')
    raw = open(bp, encoding='utf-8', newline='').read()
    d = json.loads(raw)
    removed = 0
    for vv in d['w'].values():
        for toks in vv:
            for t in toks:
                if re.match(r'^[a-z]+: ', t.get('n', '')):
                    del t['n']
                    removed += 1
    if removed:
        open(bp, 'w', encoding='utf-8', newline='').write(dump_like(d, raw))
        print(f'{removed} old notes taken off kjv-strong; now run aplicar.py')
    print(f'{en}: {sum(len(v) for v in new.values())} notes in {len(new)} verses')

if __name__ == '__main__':
    main()
