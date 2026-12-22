// Set 2 distractors, indexed by unchanged Set 1 skill, band and row.
const set2Distractors = {
  "0": [
    "ambled|spat out|wandered|released|glared|announced|anchored|emerged|hummed|rose",
    "polished|gathered|swam|remove|froze into|ignored|startled|dismantled|nourished|purchase",
    "opposed|collected|exposed|conceals|expands|settled|stretched|separates|alleviated|abandoned",
    "obscures|deters|endorses|overlooks|dilutes|discloses|distinguishes|substantiates|bridges|anticipates",
    "corroborates|preserves|embraces|reconciles|suppresses|removes|dispels|qualifies|reiterates|obscures"
  ],
  "1": [
    "welcoming|polished|massive|dusty|bustling|coarse|dim|smooth|rested|balmy",
    "thick|recent|ordinary|opaque|sluggish|loose|sunlit|impulsive|familiar|damp",
    "comfortable|sturdy|legible|barren|haphazard|impartial|lush|consistent|decorative|timid",
    "realistic|unambiguous|jubilant|conciliatory|ornate|cheerful|solemn|resolute|tentative|cursory",
    "laudatory|harmonious|explicit|conclusive|detached|equitable|straightforward|lenient|protracted|superficial"
  ],
  "2": [
    "ochre|jade|cobalt|turquoise|coral|charcoal|slate-blue|mustard|burgundy|lavender",
    "cerise|viridian|cobalt|ochre|sapphire|coral|pewter|navy-blue|slate-grey|lilac",
    "emerald|cobalt|cerulean|cobalt|terracotta|pewter|aubergine|maroon|slate|mauve",
    "cerulean|viridian|cobalt|cobalt|terracotta|pewter|navy-blue|ochre-yellow|slate|lavender",
    "cerulean|viridian|cerulean|ultramarine|terracotta|pewter|deep indigo|mustard-yellow|slate|vermilion"
  ],
  "3": [
    "restless|minute|chilly|peckish|dusty|audible|sprawling|content|damp|gentle",
    "balmy|faint|scuffed|recent|uneasy|amusing|gradual|irritated|fragrant|predictable",
    "optional|minor|modest|beneficial|economical|subtle|plentiful|effortless|robust|isolated",
    "reassuring|joyous|gentle|lengthy|unconvincing|familiar|concealed|detached|coherent|timid",
    "cursory|subtle|inconsequential|lengthy|straightforward|conciliatory|isolated|speculative|superficial|comforting"
  ],
  "4": [
    "nest|sprint|remained|threadbare|tentative|itinerary|spacious|fragrant|mediocre|hostile",
    "careless|ideas|casually|irrelevant|narrow|minor|distributed|ordinary|rainfall|sprinted",
    "manageable|impractical|negligible|obsolete|confidence|populated|incoherent|preliminary|withdrew|subsided",
    "tranquil|certainties|unsubstantiated|omits|prudent|trivial|slight|calmly|fewer|dismisses",
    "oversimplifies|fleeting|obscures|fallacious|considerate|diminished|ignores|peripheral|loses|rejection"
  ],
  "5": [
    "burst of colour|weight of the bread|brightness of the water|the rustle of distant leaves|shape of the lemonade glass|a patch of sunlight|pattern of old socks|scratchy surface|the rumble of thunder|smooth skin of a peach",
    "the colour of the sea|number of seedlings|speckled appearance|the roar of rushing water|outline of a ceramic bowl|the flicker of a torch|dark colour of decomposing leaves|colour of the handle|the whistle of distant birds|spiky skin",
    "the total number of stalls|rough texture of fresh timber|faint odour|the sound of rushing water|triangular shape|the gleam of lightning|texture of dried herbs|pattern engraved on its handle|the whine of machinery|deep amber colour",
    "an abstract sense of foreboding|pale colour of lavender|rusty appearance|the distant hum of machinery|brittle texture of a paper wrapper|the faint glow of the hallway clock|sterile white colour|dark colour of the stone|the muffled sound of voices|deep crimson colour",
    "an abstract sense of uncertainty|estimated age of the building|faded colour|the date of the original encounter|warm colour of the coffee|the pale reflection of her footsteps|rough texture of eucalyptus bark|faded handwriting on the paper|a low hum of machinery|glossy surface"
  ],
  "6": [
    "jogged|clattered|nibbled|cantered|bellowed|nudged|loosened her grip|waded|stared|murmured",
    "drizzled|lingered|glanced|skipped|touched|purred|tapped|stretched|ambled|vanished",
    "trickled|pranced|skimmed|proclaimed|brushed|evaporated|endorsed it|hovered|strolled|dripped",
    "enunciated|clomped|praised the policy|strode|displayed the letter|dispersed|declared|hummed|sampled|chuckled",
    "specified|commends the proposal|declaims|strides|reassures him|subsides|acquiesces|erupts|concedes it|intensifies"
  ],
  "7": [
    "dash towards the bus|peer into the water|cover its roots with soil|pass it to his teammate|slip it into his pocket|begin her speech|mix the ingredients|drag it off the path|spot a narrow tunnel|watch it settle on a flower",
    "blast the ball into the net|contact a local rescue team|request a vote|mark a suitable campsite|seek shelter with his friends|arrange them by theme|time the changes|photograph the verandah|offer it a treat|check the sheet music",
    "record its location|infer the approximate period|disappear into the forest|recommend a practical solution|document the sediment layers|refine the ending|document the formation of bubbles|discuss their historical significance|defend her original proposal|search for further clues",
    "intensified her vulnerability|appealed to the audience's empathy|foreshadowed the protagonist's escape|explored its symbolic significance|sustained the narrative tension|presented a reasoned alternative|revealed their incompatible ambitions|created a sense of impending danger|reconsidered her earlier beliefs|issued a direct call to action",
    "undermined their confidence in the narrative|invited reflection on the limits of language|invited scrutiny of institutional authority|mobilised support for reform|foregrounded the instability of recollection|interrogated its ideological foundations|interrogated dominant ideals of masculinity|visualised the imbalance of power|defended a more nuanced position|invited a retrospective reading of the poem"
  ],
  "8": [
    "dirty feet|a notebook with empty pages|a warm coat|powerful legs|flaking paint|a soft-spoken manner|rounded smooth stones|a ripped shirt|vivid plumage|soft padded cushions",
    "sharp spines|thick low-growing vegetation|explanations that are easy to follow|keen talons|strong tents|seats that are comfortable|precise measurements|nutrient-rich soil|streets of little width|characters that readers remember",
    "sharply inclined slopes|a body shaped for swimming|indigenous vegetation|a busy timetable|floodplains with productive soil|precisely calibrated instruments|a compact size|answers that avoid the questions|strengthened supports|themes of considerable complexity",
    "warped reflections|disrupted chronology|evidence that is persuasive|divided loyalties|recurrent motifs|dialogue steeped in irony|understated performances|claims without supporting evidence|streets empty of people|questions designed for rhetorical effect",
    "dialogue full of wit|a non-linear chronology|repeated imagery|an apparently hopeful ending|assumptions that oversimplify|impulses at odds with one another|a detached ironic stance|a complex plot|architectural spaces that feel oppressive|carefully measured concessions"
  ],
  "9": [
    "which had never learnt to swim|who housed the old lawnmower|who had a torn seam|who butterflies danced above the grass|which had encouraged her throughout the season|who carried passengers across the bay|who sparkled in the sunlight|who koalas rested in the branches|which loved performing|where sniffed around the garden",
    "who fertile soil supported farming|which had promised to restore the park|who restricted access to nesting sites|who had been carefully prepared|who a restored steam engine awaited them|which were drifting towards the rocks|who absorbed different amounts of water|who had deteriorated over time|who farms stretched towards the mountains|where had organised the fundraiser",
    "warmed by the central heating in their homes|home to the riverbank samples being examined|having interviewed the researchers|responsible for swimming through Arctic waters|having interviewed the historians|providing shade for the mature trees above them|having persuaded themselves that its benefits were imaginary|scarred by the detective's questioning|having hidden the detective beneath a loose floorboard|having flooded the river with their homes",
    "which surrounded by barren fields|who driven by conflicting ambitions|having scarred by industrial expansion|who haunted by childhood memories|which been gathered from independent investigations|which a recurring symbol of separation|having unsupported by reliable evidence|that governed by rigid social expectations|which had concealed throughout the earlier chapters|who challenges established conventions",
    "both a witness to and participated in the tragedy|which sustained by institutional privilege|that resistant to simplistic moral judgements|which undermined by subtle visual contradictions|having embedded within public discourse|which an emblem of unresolved grief|which shaped by personal grievances|that continually renegotiated through memory|which governed by surveillance and conformity|who challenges prevailing definitions of justice"
  ],
  "10": [
    "creeping past the dog|hurrying towards the classroom|fluttering among the flowers|climbing the steep steps|placing the bird inside the box|crossing the narrow bridge|opening the cupboard|watching the falling rain|calling his sister on the phone|launching their boat before sunrise",
    "gathering underneath the rocky overhang|planting native trees along the riverbank|continuing uphill|testing her newly invented prototype|placing the artefact behind glass|pressing onwards along the path|examining the rock pools|entering the station|addressing the council before the vote|packing another jacket",
    "sweeping across the region|protecting the wetland|continuing to investigate the evidence|repeating the experiment again|proposing a new pedestrian crossing|stopping at the doorway|inspecting the bridge after the river receded|approving the development without consultation|comparing the accounts of eyewitnesses|offering support for the festival",
    "thereby keeping the antagonist's identity concealed|drawing a contrast between the wealthy and the poor|thereby challenging the argument's assumptions|refusing to respond to the accusation|distorting the sounds that would otherwise be familiar|abandoning her previously held convictions|continuing to play after the final image fades|recounting an experience from her own life|exploring the passage of time|accepting the offered invitation",
    "thereby presenting incompatible versions of the incident|disrupting the chronological continuity experienced by the reader|questioning whether existing institutions are legitimate|thereby withholding a conventional ending from the protagonist|appropriating the terminology used by officials|revisiting recollections from earlier in his life|thereby occupying the frame with peripheral characters|advancing a solution that reduces the issue's complexity|thereby juxtaposing public celebration with private grief|exposing moral obligations that compete with one another"
  ],
  "11": [
    "a soup ladle|a television remote|a cricket glove|a recipe book|a bicycle pump|a paint roller|a tennis racket|a hairbrush|a dinner plate|a shoehorn",
    "a kitchen sieve|a violin bow|a garden trowel|a cake tin|a cricket scorecard|a paintbrush|a rolling pin|a bicycle lock|a fishing lure|a soup ladle",
    "the exact weight of the scholarship envelope|the catalogue number of the medal's display case|a recipe for the family's favourite cake|the printing costs of an unrelated leaflet|a list of ingredients for a picnic|the warranty for a new refrigerator|the dimensions of a classroom cupboard|the cost of replacing a light bulb|a list of scores from an unrelated sporting event|the dimensions of a new school desk",
    "the daily price of petrol|the dimensions of a filing cabinet|the warranty on a refrigerator|the specifications of a new television|the recipe for a pasta sauce|the timetable of a distant railway|the price of a new washing machine|the rules of a board game|the dimensions of a garden shed|the operating instructions for a printer",
    "the dimensions of a replacement window|the retail price of a kettle|the ingredients of a breakfast cereal|the specifications of a ceiling fan|the dimensions of a football stadium|the warranty on a lawnmower|the operating instructions for a coffee machine|the timetable of a commuter ferry|the price of a new carpet|the dimensions of a storage container"
  ],
  "12": [
    "gifted vocalist|enthusiastic gardener|courageous swimmer|enthusiastic reader|caring animal lover|accomplished bike rider|inquisitive scientist|gifted painter|fast runner|creative cook",
    "devoted animal doctor|accomplished woodworker|seasoned sailor|inventive engineer|esteemed elder|gifted sportsperson|accomplished musical performer|meticulous researcher|prosperous farmer|imaginative architect",
    "esteemed historian|high-achieving athlete|methodical scientist|prosperous business owner|talented photographer|seasoned journalist|gifted dramatist|esteemed engineer|aspiring student|accomplished negotiator",
    "talented musical performer|acclaimed fiction writer|unscrupulous businessman|successful legal practitioner|magnetic leader|esteemed educator|courageous adventurer|prominent journalist|well-disciplined military officer|acclaimed performer",
    "forthright intellectual|distinguished academic|renowned charitable benefactor|prominent editorial figure|highly decorated military officer|esteemed historian|successful diplomat|celebrated poet|prosperous industrial entrepreneur|prominent legal authority"
  ],
  "13": [
    "the warmth of the oven and the brightness of the kitchen|the colour of the swings and the shape of the slide|the fragrance of the roses and the softness of the petals|the warmth of the blanket and the glow of the sunrise|the price of the ice cream and the cost of the bus fare|the clang of the pans and the rattle of the spoons|the roughness of the carpet and the warmth of the bed|the price of the coat and the cost of the boots|the colours of the stalls and the shapes of the baskets|the roughness of the bark and the warmth of the sun",
    "the dimness of the moonlight and the outline of the mountains|the date of the journey and the name of the campsite|the colour of the curtain and the height of the stage|the smell of damp soil and the scrape of a branch|the chill of the breeze and the silence of the street|the shape of the staircase and the creak of the floorboards|the darkness of the clouds and the brightness of the lightning|the weight of the envelope and the shape of its stamp|the roughness of the path and the smell of wet leaves|the time of the party and the number of guests",
    "trade restrictions and border disputes|habitat restoration and the removal of invasive species|confirmed funding and widespread community support|modern textbooks and recent historical documentaries|the date of the disaster and the location of the evacuation centre|her height and the colour of her hair|reduced school funding and fewer public transport routes|the title of the experiment and the names of the researchers|road signs and decorative streetlights|the colour of the river sign and the date of the council meeting",
    "secure self-esteem and confidence in his relationships|an uplifting soundtrack and a voice-over narration|the publication date of the article and its page numbers|the scent of fresh flowers and the arrival of spring|her hairstyle and her choice of clothing|the dialogue spoken by the central characters|the publication date and the speaker's name|the warmth of the sunlight and the sound of laughter|the venue and the date of the speech|the colour of his jacket and the size of his office",
    "equal access to education, fair wages and inclusive representation|her date of birth and her place of residence|the publisher's address and the book's price|the publication date and the number of paragraphs|the actors' vocal pitch and the volume of the music|the date of the decision and the length of the meeting|the font size and the dimensions of the page|the title of the chapter and the typeface of the headings|the number of chapters and the length of the novel|two identical accounts that affirm the narrator's version of events"
  ]
};
