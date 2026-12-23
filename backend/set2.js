// Set 2 distractors, indexed by unchanged Set 1 skill, band and row.
const set2Distractors = {
  "0": [
    "ambled|spat out|wandered|released|closed its eyes|announced|sank|emerged|hummed|rose",
    "built up|pinned|swam|remove|froze into|ignored|startled|dismantled|nourished|purchase",
    "opposed|discarded|exposed|conceals|expands|settled|stretched|separates|alleviated|abandoned",
    "obscures|deters|endorses|overlooks|dilutes|discloses|distinguishes|substantiates|bridges|anticipates",
    "corroborates|preserves|embraces|reconciles|suppresses|removes|dispels|qualifies|reiterates|obscures"
  ],
  "1": [
    "welcoming|brand-new|massive|dusty|bustling|coarse|dim|smooth|rested|balmy",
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
    "energetic|minute|chilly|peckish|dusty|audible|sprawling|content|damp|gentle",
    "balmy|faint|scuffed|recent|uneasy|amusing|gradual|irritated|fragrant|predictable",
    "optional|minor|modest|beneficial|economical|subtle|plentiful|effortless|robust|isolated",
    "reassuring|joyous|gentle|lengthy|unconvincing|familiar|concealed|detached|coherent|timid",
    "cursory|subtle|inconsequential|lengthy|straightforward|conciliatory|isolated|speculative|superficial|comforting"
  ],
  "4": [
    "nest|sprint|remained|scratchy|tentative|itinerary|spacious|fragrant|mediocre|hostile",
    "careless|ideas|casually|irrelevant|narrow|minor|distributed|ordinary|forecast information|sprinted",
    "manageable|impractical|negligible|obsolete|confidence|populated|incoherent|preliminary|withdrew|subsided",
    "tranquil|certainties|unsubstantiated|omits|prudent|trivial|slight|calmly|fewer|dismisses",
    "oversimplifies|fleeting|obscures|fallacious|considerate|diminished|ignores|peripheral|loses|rejection"
  ],
  "5": [
    "burst of colour|weight of the bread|brightness of the water|the rustle of distant leaves|shape of the lemonade glass|a patch of sunlight|number of socks|scratchy surface|the rumble of thunder|price of a ripe peach",
    "the number of nearby shelters|number of seedlings|number of samples|the photographer's personal opinion|outline of a ceramic bowl|the flicker of a torch|dark colour of decomposing leaves|colour of the handle|the whistle of distant birds|spiky skin",
    "the total number of stalls|rough texture of fresh timber|faint odour|the photographer's judgement of the experiment|triangular shape|the gleam of lightning|texture of dried herbs|estimated manufacturing date|the whine of machinery|deep amber colour",
    "an abstract sense of foreboding|pale colour of lavender|rusty appearance|the director's personal opinion|brittle texture of a paper wrapper|the number of rooms in the house|sterile white colour|dark colour of the stone|an explanation of the building's history|deep crimson colour",
    "an abstract sense of uncertainty|estimated age of the building|faded colour|the date of the original encounter|warm colour of the coffee|the station's opening date|rough texture of eucalyptus bark|faded handwriting on the paper|a statement of the filmmaker's intention|glossy surface"
  ],
  "6": [
    "jogged|clattered|nibbled|cantered|bellowed|nudged|loosened her grip|waded|stared|whispered",
    "drizzled|lingered|glanced|skipped|touched|purred|tapped|stretched|ambled|vanished",
    "trickled|pranced|skimmed|proclaimed|brushed|evaporated|endorsed it|remained stationary|strolled|dripped",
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
    "having been adapted to life in tropical waters|having interviewed the valley's residents|having interviewed the researchers|who were responsible for maintaining local facilities|having interviewed the historians|providing shade for the mature trees above them|which were convinced of its long-term benefits|who had been scarred by years of erosion|who had been hidden beneath a loose floorboard|which were displaced by the rising waters",
    "which surrounded by barren fields|who driven by conflicting ambitions|having scarred by industrial expansion|who haunted by childhood memories|which been gathered from independent investigations|which a recurring symbol of separation|having unsupported by reliable evidence|that governed by rigid social expectations|which had concealed the protagonist's vulnerability throughout the earlier chapters|who challenges established conventions",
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
    "the dimness of the moonlight and the outline of the mountains|the colour of the tent and the number of campers|the colour of the curtain and the height of the stage|the smell of damp soil and the scrape of a branch|the chill of the breeze and the silence of the street|the shape of the staircase and the creak of the floorboards|the darkness of the clouds and the brightness of the lightning|the weight of the envelope and the shape of its stamp|the roughness of the path and the smell of wet leaves|the time of the party and the number of guests",
    "trade restrictions and border disputes|habitat restoration and the removal of invasive species|confirmed funding and widespread community support|modern textbooks and recent historical documentaries|the date of the disaster and the location of the evacuation centre|her height and the colour of her hair|reduced school funding and fewer public transport routes|the title of the experiment and the names of the researchers|road signs and decorative streetlights|the colour of the river sign and the date of the council meeting",
    "secure self-esteem and confidence in his relationships|an uplifting soundtrack and a voice-over narration|the publication date of the article and its page numbers|the scent of fresh flowers and the arrival of spring|her hairstyle and her choice of clothing|the dialogue spoken by the central characters|the publication date and the speaker's name|the warmth of the sunlight and the sound of laughter|the venue and the date of the speech|the colour of his jacket and the size of his office",
    "equal access to education, fair wages and inclusive representation|her date of birth and her place of residence|the publisher's address and the book's price|the publication date and the number of paragraphs|the actors' vocal pitch and the volume of the music|the height of the courtroom and the colour of its walls|the font size and the dimensions of the page|the title of the chapter and the typeface of the headings|the number of chapters and the length of the novel|two identical accounts that affirm the narrator's version of events"
  ],
  "14": [
    "At the kitchen table|After lunch|On the school oval|Before dinner|In the garden shed|During the lesson|Beside her bed|On Saturday morning|At the kitchen bench|On sunny afternoons",
    "Inside the classroom|At lunchtime|After school|Beneath the waves|On Friday morning|At the next meeting|In the exhibition hall|Before the bell rang|Inside the community hall|Behind the school buildings",
    "At the next meeting|On the laboratory bench|During the second trial|Inside the main gallery|In the crowded hall|Along the riverbank|In the final section of the report|Behind the community centre|After the confrontation|During their final lesson",
    "In the final chapter|During the meeting|In the opening sequence|On the front page|In the final act|After the revelation|At the conclusion of the debate|In the closing stanza|After the screening|In the opening chapter",
    "Throughout the final chapter|At the height of the confrontation|After the initial discussion|In the closing sequence|In the final section of the essay|Within the institutional headquarters|In the final stanza|During the concluding act|At the community meeting|In the concluding paragraph"
  ],
  "15": [
    "Before sunrise|After school|On Saturday morning|After a long sleep|When the tide receded|During the holidays|As the tide went out|After midnight|Throughout the winter|Early in the morning",
    "After sunset|As spring arrived|During their expedition|When the storm arrived|As night fell|When danger approached|At dawn|Just before sunrise|After the heavy rain|Before their descent",
    "After midnight|During the hottest months|Long after the settlement was abandoned|As the lights flickered|When the current slowed|Before the vote|During the heat of the day|After weeks of excavation|Just before dawn|As the tide receded",
    "During the opening sequence|As the narrative begins|Throughout the final act|As the confrontation intensifies|After the speaker's revelation|Following his return|Throughout the film|When the guests arrive|In the closing moments|As the opening chapter unfolds",
    "As the central conflict develops|During the final confrontation|At the climax of the play|As the speaker reflects on the past|After the inheritance is disclosed|As the narrative approaches its resolution|During the narrator's childhood|When the celebrations commence|As the protagonist's choices diminish|After the protagonist returns"
  ],
  "16": [
    "Behind the old shed|Beside the kitchen sink|Outside the classroom|At the end of the hallway|Beneath the soil|At the front gate|Above the distant hills|Beneath the dining table|Beside the pool|Near the front door",
    "In front of the goal|Outside the cabin|In the garden bed|Beside the market stalls|At the edge of the forest|Beneath the narrow bridge|Inside the auditorium|Beside the mountain track|At the museum entrance|At the kitchen table",
    "Inside the laboratory|Beyond the closed door|Along the damaged coastline|Behind the lectern|Within the museum archives|Across the grassland|Inside the detective's office|At the council chambers|Within the abandoned house|Beside the collection containers",
    "Within the family home|At the edge of the frame|Beside the riverbank|Behind the lectern|Within the narrator's study|Inside the crowded auditorium|Beyond the closed door|At opposite ends of the stage|On the front page|Within the abandoned estate",
    "Within the protagonist's private quarters|On the public stage|At the edge of the frame|Beside the neglected memorial|Within the public archive|In the witness box|Outside the institutional headquarters|Within the deserted station|Inside the childhood home|At the centre of the public gathering"
  ],
  "17": [
    "Beside the garden gate|In the middle of the night|At the kitchen sink|After school|During the afternoon|Before the lesson|At the doorway|Beside the fireplace|Early in the morning|Along the garden fence",
    "Inside the dark cave|At the end of the hallway|Before nightfall|At the edge of the beach|During the afternoon|Beside the damaged bridge|Beneath the bedroom window|Along the riverbank|At the far end of the paddock|Late in the afternoon",
    "Along the riverbank|Inside the abandoned house|During the second trial|At the next council meeting|In the opening chapter|Inside the community hall|The following morning|At the museum archives|In the final paragraph of her speech|During the testing phase",
    "During the opening sequence|Inside the abandoned building|In the final stanza|In the opening paragraph|At the start of the novel|During the final act|At the community meeting|After the confrontation|Throughout the closing sequence|In the final chapter",
    "Throughout the final chapter|In the concluding act|Inside the institution's headquarters|In the final section of the essay|During the closing sequence|In the concluding paragraph|Throughout the opening stanza|During his adult life|In the second paragraph|At the end of the novel"
  ],
  "18": [
    "With her teddy bear|Beside the pond|With a watering can|In the hallway|With her present|Across the lawn|Inside the bedroom|With a folded blanket|With one hand on the railing|Under the old gum tree",
    "With his flickering torch|With the envelope in her hands|Against the fierce wind|Beneath the verandah|With their measuring instruments|Through the crowded market|With protective gloves|In a gentle voice|With torches in their hands|With his schoolbag beside him",
    "With the collected data|Along the trail of broken branches|With surviving documents at their disposal|With examples from personal experience|After reviewing the statements|With water-quality measurements|In the opening chapter|With several new materials|At the council chambers|Along the eroded coastline",
    "With expansive camera shots|Through ambiguous imagery|With the newly disclosed information|During the conversation|With independent evidence|Through the contrast between loyalties|With a restricted field of vision|On the basis of the available evidence|Through descriptions of the storm|With reference to recurring motifs",
    "Through traditional character archetypes|With official terminology|Through the sequence of revelations|With fragments of historical narratives|On the basis of its ideological commitments|Through memories of apparent acquiescence|With contrasting interiors and estates|Despite the ambiguities in the final encounter|Through patterns of moral compromise|With contrasting childhood and adult perspectives"
  ],
  "19": [
    "Under the bedroom window|Before the first bell|Beside the kitchen sink|With a tiny key|In the crowded room|After lunch|Beside the front door|With a towel over his shoulder|With a folded towel|Before dinner",
    "At the kitchen table|Behind the stage curtain|With the photograph in his hand|At the end of the path|Beside the damaged fence|In the schoolyard|Under the gallery lights|At the entrance to the cave|After the competition|From the riverbank",
    "At dawn|Inside the family home|Before the council meeting|Along the familiar street|During the second trial|Inside the interview room|At the lectern|Outside the courtroom|Along the walking track|In the final chapter",
    "After the confrontation|Inside the family home|During the final chapter|At the public meeting|Before the deadline|Behind the lectern|At dusk|In the closing scene|At the kitchen table|During the concluding address",
    "Within the institutional headquarters|During the family gathering|At the public ceremony|Inside the confined apartment|At the assembled forum|After the public inquiry|Before the awards ceremony|In the final encounter|Inside the ancestral home|During the closing exchange"
  ],
  "20": [
    "Probable|A floating leaf|Caution|A speeding rocket|Coldness and tiredness|Her heart pounded|Tiny feathers|Carefulness|Coldness and wetness|Her hands were clasped together",
    "Possibility|Her heart pounded|A silver ribbon|Caution|Coldness and hunger|A thin veil|Its wings were folded|Silence|Dust and exhaustion|Their captain was injured",
    "Possibility|A polished mirror|Carefulness|Coldness and hunger|His brow was furrowed|Bruises and exhaustion|Its sails were torn|Probable|Sufficient water is available|The initial response was favourable",
    "Irony|An argument|Significance|Bitterness and distrust|Her hands were clasped tightly|Its windows were shattered|The ending appears optimistic|The narrator's account is unreliable|Of particular significance are|Carefully chosen visual contrasts",
    "Clarity|Irony|Possibility|Disillusionment and distrust|Her composure was visibly deteriorating|Its grandeur had diminished|The central conflict appears resolved|The narrator's testimony is regarded as unreliable|Of particular significance are|More troubling were"
  ],
  "21": [
    "stopped|evaporated|perched|leaned against|darkened with|faded|discarded|lacks|remained|returned",
    "anchored|halted|remained|sank below|dulled|repaired|excludes|emptied|settled|withdrew",
    "reinforce|ignore|retreated|lacks|lies beneath|dried out|displaces|excludes|lightened|forfeited",
    "conceals|relieves the tension|accepts|lies beneath|lacks|introduces|avoids|resolves|remains|loses",
    "obscures|endorses|conceals|excludes|establishes|lies beneath|dispels|evades|remains|forfeits"
  ],
  "24": [
    "was visible above the rooftops|moved across the ground|made a quiet sound|made a loud noise|washed onto the sand|reflected the light|entered the room through the curtains|moved through the air|bent in the wind|made a creaking noise",
    "flowed through the valley|made a loud noise|increased rapidly|made the path darker|were very tall|developed cracks|increased steadily|struck the window|increased among the people|grew between the tracks",
    "carried a small amount of water|circulated among the residents|was noticeable throughout the building|were exchanged by the speakers|struck the headland repeatedly|lasted sixty seconds|entered the water|increased with each failure|became louder and softer|moved across the horizon",
    "affects the protagonist's decisions|is located beside the bed|separates the neighbours into opposing groups|makes her dependent on the institution|appears in several scenes|conceals evidence of its misconduct|changes over time|becomes widespread|is positioned at the table|damages his relationships",
    "is reconstructed through several accounts|preserves its original hierarchy|appears in multiple scenes|becomes more restricted|is evident in the institution's public statements|appears in the closing shot|present events from his perspective|serves a political purpose|mentions several kinds of trees|introduces additional restrictions on public speech"
  ]
};
const set2Directions=[
  "Choose the precise replacement that preserves the meaning and tense of the highlighted verb.",
  "Choose the precise adjective that preserves the meaning of the highlighted description.",
  "Choose the sophisticated shade that belongs to the highlighted colour family.",
  "Choose the single adjective that preserves the intensity of the highlighted expression.",
  "Choose the more sophisticated replacement that preserves the intended meaning in context.",
  "Choose the sensory detail that fits the sentence and its intended sense.",
  "Choose the precise verb that preserves the action and manner of the highlighted phrase.",
  "Choose the final action that maintains the tense and parallel structure of the coordinated verbs.",
  "Choose a third adjective–noun group that adds a distinct, relevant detail rather than repeating one already supplied.",
  "Choose the information-adding phrase that correctly describes the noun immediately before the gap.",
  "Choose an ending that adds meaningful information rather than repeating the existing main clause.",
  "Choose a second object or figurative burden that forms a meaningful pairing with the first.",
  "Choose a second adjective–noun group that describes the same person and adds a distinct characteristic.",
  "Choose the details that unpack the noun or idea preceding the paired em dashes.",
  "Choose an opening that establishes context, not simply a time or location.",
  "Choose an opening that establishes where the action occurs or the spatial perspective.",
  "Choose an opening that establishes when the action occurs.",
  "Choose an opening that explains why the action occurs: its purpose, cause or motivation.",
  "Choose an opening beginning with an ING action performed by the subject of the main clause.",
  "Choose an opening that reveals the emotional state of the person in the main clause.",
  "Choose the advanced opening that creates a grammatically complete, correctly connected sentence.",
  "Choose the precise replacement that preserves the meaning and tense of the highlighted weak-verb construction.",
  null,
  null,
  "Choose the figurative expression or interpretation rather than the literal description.",
  null,
  "Choose the phrase that most clearly shows the requested quality through observable details.",
  "Choose the phrase that builds tension using the specified technique."
];
const set2Explanations=[
  "The rejected verb changes the intended action or meaning. Preserve the original meaning and tense.",
  "The rejected adjective describes a different quality from the highlighted word.",
  "The rejected shade belongs to a different colour family.",
  "The rejected adjective does not preserve the meaning and strength of the VERY construction.",
  "The rejected alternative changes the intended meaning or does not fit the context.",
  "The rejected detail does not convey the intended sensory experience in this context.",
  "The rejected alternative changes the action or its manner rather than replacing the weak verb–adverb combination.",
  "The rejected verb breaks the tense pattern of the preceding coordinated actions.",
  "The rejected phrase repeats a detail already supplied rather than adding a distinct third group.",
  "The rejected phrase does not attach grammatically or logically to the noun it is meant to describe.",
  "The rejected ending restates information already supplied. Add purpose, consequence, motivation or another new detail.",
  "The rejected pairing does not have a meaningful connection with the first object and the main action.",
  "The rejected group repeats the first description rather than revealing another aspect of the person.",
  "The rejected details do not unpack the particular noun or concept before the em dashes.",
  "The rejected opening specifies a time or location rather than establishing the requested contextual relationship.",
  "The rejected opening tells us when, not where.",
  "The rejected opening tells us where, not when.",
  "The rejected opening provides time or location, not the purpose, cause or motivation.",
  "The rejected opening does not begin with an ING action performed by the main-clause subject.",
  "The rejected opening supplies setting, timing or an object rather than an emotional state.",
  "The rejected opening does not form a grammatically complete, correctly connected sentence with the supplied punctuation.",
  "The rejected alternative changes the intended meaning rather than replacing the weak construction.",
  null,
  null,
  "The rejected ending is literal or merely descriptive; it does not provide the intended figurative expression or interpretation.",
  null,
  "The rejected phrase does not clearly demonstrate the requested quality through observable details.",
  "The rejected phrase does not build uncertainty or anticipation through the specified technique."
];

// Completion of Set 2: fresh stop-word models and fresh examples for existing binary tasks.
const set2StopModels=[
  [
    [
      "The little mouse was able to squeeze through a crack that was in the wall.",
      "The tiny mouse squeezed through a crack in the wall."
    ],
    [
      "When the bell at the school rang, the children went running out to the oval.",
      "When the school bell rang, children raced onto the oval."
    ],
    [
      "There was a spider that was hanging from a thread in the corner of the room.",
      "A spider dangled from a thread in the room's corner."
    ],
    [
      "After the wind had died down, the boat was able to sail back to the shore.",
      "After the wind eased, the boat sailed ashore."
    ],
    [
      "With a piece of chalk that was blue, Ava drew a picture of a whale on the pavement.",
      "With blue chalk, Ava drew a whale on the pavement."
    ],
    [
      "The farmer was carrying a basket that was full of eggs from the shed.",
      "The farmer carried a basket of eggs from the shed."
    ],
    [
      "As the children were walking through the bush, they heard the sound of a kookaburra laughing.",
      "Walking through the bush, the children heard a kookaburra laugh."
    ],
    [
      "Beside the road there was a puddle that was getting bigger as the rain fell.",
      "Beside the road, a puddle swelled in the rain."
    ],
    [
      "The baby turtle was moving slowly in the direction of the sea.",
      "The baby turtle crawled towards the sea."
    ],
    [
      "Because the soil was very dry, Mia had to give the plants some water.",
      "Because the soil was parched, Mia watered the plants."
    ]
  ],
  [
    [
      "With a torch that was giving off only a little light, the explorers made their way into the cave.",
      "With a faint torch beam, the explorers entered the cave."
    ],
    [
      "The puppy that had been left out in the rain was shaking because it was cold.",
      "Left in the rain, the puppy shivered with cold."
    ],
    [
      "Although the current in the river was quite strong, the swimmers were able to reach the bank.",
      "Despite the strong current, the swimmers reached the riverbank."
    ],
    [
      "Across the surface of the ocean, the whales were coming up to get a breath of air.",
      "Across the ocean, whales surfaced for air."
    ],
    [
      "In order to stop the soil from being washed away, the volunteers planted grasses on the slope.",
      "To prevent erosion, volunteers planted grasses on the slope."
    ],
    [
      "After the competition was over, the team that had won was given a trophy made of silver.",
      "After the competition, the winning team received a silver trophy."
    ],
    [
      "A sound that was like a crack of thunder came from the tree that was falling.",
      "A thunderous crack erupted from the falling tree."
    ],
    [
      "Before the new bridge was built, the people who lived in the village had to travel across the river by boat.",
      "Before the bridge's construction, villagers crossed the river by boat."
    ],
    [
      "The temperature of the water in the container went down over the course of the afternoon.",
      "Throughout the afternoon, the container's water cooled."
    ],
    [
      "Having decided to help the shelter, the students began to collect blankets that were no longer needed.",
      "Determined to help the shelter, students began collecting unwanted blankets."
    ]
  ],
  [
    [
      "Along the banks of the creek, the plants that were growing there helped to provide shelter for insects.",
      "Along the creek banks, vegetation sheltered insects."
    ],
    [
      "As the amount of rainfall began to decrease, the level of water in the reservoir gradually went down.",
      "As rainfall began decreasing, reservoir levels gradually fell."
    ],
    [
      "With the help of records that had been kept by the settlers, the historians were able to find out when the settlement was established.",
      "Using settlers' records, historians determined the settlement's founding date."
    ],
    [
      "Although the design of the first model had a number of flaws, the engineers continued to make improvements to it.",
      "Despite flaws in the initial model, engineers continued refining its design."
    ],
    [
      "After the animals had been moved to a place that was safe, the volunteers began to repair the enclosures that had been damaged.",
      "After the animals' relocation to safety, volunteers began repairing damaged enclosures."
    ],
    [
      "The speaker made use of a personal story in order to show the audience the way the policy affected her family.",
      "Using a personal story, the speaker illustrated the policy's impact on her family."
    ],
    [
      "By making comparisons between the two sets of results, the students were able to identify a pattern that had not been noticed before.",
      "Comparing both sets of results, students identified a previously unnoticed pattern."
    ],
    [
      "Despite the fact that the protagonist was afraid of what might happen, she made the decision to tell the truth.",
      "Despite fearing the consequences, the protagonist chose to tell the truth."
    ],
    [
      "Throughout the course of the investigation, the detective found that there were differences between the accounts given by the witnesses.",
      "Throughout the investigation, the detective identified discrepancies between witness accounts."
    ],
    [
      "In response to the concerns that had been raised by residents, the council made changes to the design of the proposed park.",
      "Responding to residents' concerns, the council revised the proposed park's design."
    ]
  ],
  [
    [
      "Throughout the course of the film, the director makes use of recurring shots of empty rooms to reinforce the sense that the protagonist is isolated.",
      "Throughout the film, recurring shots of empty rooms reinforce the protagonist's isolation."
    ],
    [
      "Although the narrator gives the impression that he is being honest, the details that he leaves out of his account undermine his credibility.",
      "Despite the narrator's apparent honesty, his omissions undermine his credibility."
    ],
    [
      "Through the use of a contrast between the two families, the playwright draws attention to the differences in wealth that exist within society.",
      "By contrasting the families, the playwright highlights societal wealth disparities."
    ],
    [
      "As a result of the way in which the author changes the order of events, readers are encouraged to question the reliability of what they remember.",
      "Disrupting chronology, the author encourages readers to question memory's reliability."
    ],
    [
      "In the scene that comes at the end of the film, the silence of the character suggests that she has doubts about the decision she has made.",
      "In the final scene, the character's silence suggests doubts about her decision."
    ],
    [
      "Rather than giving the audience a solution that is clear, the director leaves the conflict in a state in which it has not been resolved.",
      "Rather than offering clear closure, the director leaves the conflict unresolved."
    ],
    [
      "By making repeated references to the image of a locked gate, the poet creates a feeling that the speaker has little freedom.",
      "Recurring locked-gate imagery suggests the speaker's restricted freedom."
    ],
    [
      "The writer uses a voice that is deliberately detached in order to encourage readers to examine the effects of the violence that occurs.",
      "Deliberate narrative detachment encourages readers to examine violence's effects."
    ],
    [
      "Despite the fact that the speech makes a promise of equality, the language that is used reinforces the divisions that already exist.",
      "Despite promising equality, the speech reinforces existing divisions through its language."
    ],
    [
      "When the character is faced with the possibility that she may lose the approval of her family, she begins to reconsider the choice she has made.",
      "Facing potential familial disapproval, the character begins reconsidering her choice."
    ]
  ],
  [
    [
      "Through the use of a structure in which events are not presented in chronological order, the novelist challenges the assumption that memories can be relied upon as accurate accounts of the past.",
      "Through non-linear structure, the novelist challenges assumptions about memory's historical reliability."
    ],
    [
      "Although the institution makes claims about the importance of treating people equally, the decisions that are made by its officials reveal the influence of privileges that have been inherited.",
      "Despite professed egalitarianism, institutional decisions reveal inherited privilege's influence."
    ],
    [
      "By making a comparison between the public statements of the protagonist and the actions that she takes in private, the narrative reveals the extent to which her ethical convictions are inconsistent.",
      "Contrasting public statements with private conduct, the narrative exposes inconsistencies in the protagonist's ethical convictions."
    ],
    [
      "In the sequence that brings the film to a close, the fact that the same image appears again complicates the idea that the conflict has been resolved.",
      "In the closing sequence, recurring imagery complicates the conflict's apparent resolution."
    ],
    [
      "Rather than presenting the character's journey as a process through which she achieves freedom, the text reveals the ways in which her pursuit of independence produces new forms of dependence.",
      "Rather than depicting liberation, the text reveals how the character's pursuit of independence generates new dependencies."
    ],
    [
      "With a narrative voice that is characterised by restraint, the author invites the reader to examine the way in which the character attempts to justify the choices that she has made.",
      "Through restrained narration, the author invites scrutiny of the character's attempts at self-justification."
    ],
    [
      "The poet makes repeated use of images that are associated with the natural environment in order to explore the way in which memories are passed from one generation to the next.",
      "Recurring natural imagery allows the poet to explore memory's intergenerational transmission."
    ],
    [
      "As the account that is given by the narrator begins to contradict the accounts of the other witnesses, his claim that he is an impartial observer becomes increasingly difficult to accept.",
      "As competing testimonies contradict the narrator's account, his claim to impartiality becomes increasingly untenable."
    ],
    [
      "Despite the fact that the protagonist appears to have challenged the established hierarchy, her acceptance of the rewards that it offers raises questions about the nature of her resistance.",
      "Despite apparently challenging established hierarchy, the protagonist's acceptance of its rewards complicates her resistance."
    ],
    [
      "By drawing attention to the distance that exists between the ideals that are expressed in the speech and the actions that are taken by the institution, the author exposes the hypocrisy that sustains its authority.",
      "By highlighting disparities between professed ideals and institutional conduct, the author exposes the hypocrisy sustaining its authority."
    ]
  ]
];
const set2GrammarFresh=[
  {
    "1": [
      "Choose the grammatically correct word. · Yesterday, both kittens __ asleep beneath the chair.",
      "were",
      "was",
      "Both kittens is a plural subject, so use were."
    ],
    "2": [
      "Choose the grammatically correct word. · Every evening, Ruby __ her pet rabbit.",
      "feeds",
      "feed",
      "Ruby is a singular subject; feeds agrees with it."
    ],
    "4": [
      "Choose the grammatically correct word. · Mum has __ the parcel already.",
      "sent",
      "sended",
      "The past participle of send is sent."
    ],
    "5": [
      "Choose the grammatically correct word. · Beneath the tree, three puppies __ sleeping.",
      "are",
      "is",
      "Three puppies is plural; are agrees with it."
    ],
    "7": [
      "Choose the complete sentence.",
      "Under the verandah, the sleepy cat stretched.",
      "Under the verandah beside the sleepy cat.",
      "The second option has no complete main clause."
    ],
    "8": [
      "Choose the correct pronoun.",
      "After school, Noah and I visited the library.",
      "After school, Noah and me visited the library.",
      "Use I as part of the subject performing the action."
    ],
    "9": [
      "Choose the sentence with consistent past tense.",
      "Ella unlocked the door and stepped inside.",
      "Ella unlocked the door and steps inside.",
      "Both actions occurred in the past."
    ]
  },
  {
    "0": [
      "Choose the grammatically correct word. · Beneath the stairs, a box of old photographs __ discovered yesterday.",
      "was",
      "were",
      "The singular subject is a box, not photographs."
    ],
    "1": [
      "Choose the grammatically correct word in formal written English. · Neither of the two answers __ correct in this example.",
      "is",
      "are",
      "Neither takes singular agreement in this formal construction."
    ],
    "2": [
      "Choose the grammatically correct word. · The choir has __ at three concerts this month.",
      "sung",
      "sang",
      "Has requires the past participle sung."
    ],
    "3": [
      "Choose the grammatically correct word. · Each of the garden plots __ a different variety of tomato.",
      "contains",
      "contain",
      "Each is singular, so contains is correct."
    ],
    "5": [
      "Choose the sentence with consistent past tense.",
      "Gripping the rope, Ava climbed aboard, steadied herself and waved.",
      "Gripping the rope, Ava climbed aboard, steadies herself and waved.",
      "Climbed, steadied and waved maintain past tense."
    ],
    "6": [
      "Choose the complete sentence.",
      "Although the wind strengthened, the sailors continued towards the harbour.",
      "Although the wind strengthened throughout the afternoon.",
      "An although clause needs a main clause."
    ],
    "7": [
      "Choose the sentence in which Ruby performs both actions.",
      "Lifting the lid, Ruby discovered a tiny silver pendant.",
      "Lifting the lid, a tiny silver pendant surprised Ruby.",
      "The introductory action must describe Ruby, not the pendant."
    ],
    "8": [
      "Choose the correct pronoun.",
      "Before lunch, the coach spoke to Liam and me.",
      "Before lunch, the coach spoke to Liam and I.",
      "Me is the object of the preposition to."
    ],
    "9": [
      "Choose the sentence meaning that exactly three photographs were selected.",
      "Amelia selected only three photographs.",
      "Only Amelia selected three photographs.",
      "Only must modify three photographs, rather than Amelia."
    ]
  },
  {
    "0": [
      "Choose the grammatically correct word. · Across the reserve, several populations of native birds __ steadily.",
      "fluctuate",
      "fluctuates",
      "The plural subject populations requires fluctuate."
    ],
    "1": [
      "Choose the grammatically correct word. · Each of the recorded temperatures __ a separate stage of the experiment.",
      "represents",
      "represent",
      "Each is singular, even though temperatures is plural."
    ],
    "3": [
      "Choose the complete sentence.",
      "Despite repeated objections from residents, the council approved the revised proposal.",
      "Despite repeated objections from residents regarding the revised proposal.",
      "The introductory phrase requires a main clause."
    ],
    "4": [
      "Choose the sentence in which the hikers enter the clearing.",
      "Entering the clearing, the hikers encountered a herd of deer.",
      "Entering the clearing, a herd of deer startled the hikers.",
      "The opening action must attach to the hikers, who enter the clearing."
    ],
    "5": [
      "Choose the sentence meaning the students used a magnifying glass.",
      "Using a magnifying glass, the students examined the insect's wings.",
      "Using a magnifying glass, the insect's wings were examined by the students.",
      "The opening participial phrase needs the students as its grammatical subject."
    ],
    "6": [
      "Choose the parallel structure.",
      "To restore the creek, volunteers removed rubbish, planted reeds and monitored water quality.",
      "To restore the creek, volunteers removed rubbish, planting reeds and monitored water quality.",
      "The three coordinated actions need matching past-tense verbs."
    ],
    "7": [
      "Choose the logical comparison.",
      "During the trial, the temperature of the shaded container was lower than that of the exposed container.",
      "During the trial, the temperature of the shaded container was lower than the exposed container.",
      "Compare temperature with temperature, not with a container."
    ],
    "8": [
      "Choose the sentence clearly identifying Priya as the person who apologised.",
      "When Priya met Sophie, Priya apologised for the mistake.",
      "When Priya met Sophie, she apologised for the mistake.",
      "Repeating Priya removes the ambiguity of she."
    ],
    "9": [
      "Choose the sentence maintaining past tense in a narrative.",
      "With a map tucked beneath his arm, Ethan crossed the platform and boarded the train.",
      "With a map tucked beneath his arm, Ethan crossed the platform and boards the train.",
      "Crossed and boarded maintain consistent narrative past tense."
    ]
  },
  {
    "0": [
      "Choose the grammatically correct word. · Throughout the play, the contrast between the two protagonists __ the central conflict.",
      "intensifies",
      "intensify",
      "The subject is contrast, which is singular."
    ],
    "1": [
      "Choose the grammatically correct word in formal written English. · Neither of the two proposed readings __ the narrator's final admission.",
      "explains",
      "explain",
      "Neither takes singular agreement in this formal construction."
    ],
    "2": [
      "Choose the sentence in which readers examine the final paragraph.",
      "By examining the final paragraph, readers can identify a shift in tone.",
      "By examining the final paragraph, a shift in tone becomes apparent.",
      "Readers, not a shift in tone, perform the examination."
    ],
    "3": [
      "Choose the parallel structure.",
      "Through his argument, the speaker seeks to inform, persuade and inspire the audience.",
      "Through his argument, the speaker seeks to inform, persuade and inspiring the audience.",
      "The verbs following to must share the same base form."
    ],
    "4": [
      "Choose the logical comparison.",
      "Unlike the antagonist's account, the narrator's recollections contain several inconsistencies.",
      "Unlike the antagonist, the narrator's recollections contain several inconsistencies.",
      "Compare accounts or recollections, not recollections with a person."
    ],
    "5": [
      "Choose the complete analytical sentence.",
      "While the director establishes an atmosphere of unease, the soundtrack introduces a contrasting sense of calm.",
      "While the director establishes an atmosphere of unease through the opening sequence.",
      "The while clause must be connected to a complete main clause."
    ],
    "6": [
      "Choose the sentence clearly identifying the poet as the person employing symbolism.",
      "Employing images of decay, the poet questions the permanence of authority.",
      "Employing images of decay, the permanence of authority is questioned.",
      "The opening action needs an explicit subject: the poet."
    ],
    "7": [
      "Choose the sentence meaning the critic questions exactly two claims.",
      "The critic questions only two claims.",
      "Only the critic questions two claims.",
      "Only modifies the number of claims, not the critic."
    ],
    "8": [
      "Choose the sentence maintaining the literary present tense.",
      "As the narrative unfolds, the protagonist questions her allegiance and confronts her former mentor.",
      "As the narrative unfolds, the protagonist questions her allegiance and confronted her former mentor.",
      "Questions and confronts maintain literary present tense."
    ],
    "9": [
      "Choose the sentence clearly identifying the brother as the person who feels betrayed.",
      "When the narrator confronts his brother, his brother feels betrayed.",
      "When the narrator confronts his brother, he feels betrayed.",
      "The explicit noun phrase identifies the brother rather than leaving he ambiguous."
    ]
  },
  {
    "0": [
      "Choose the grammatically correct word. · The interplay between irony and symbolism __ the text's apparent moral certainty.",
      "destabilises",
      "destabilise",
      "Interplay is the singular head of the subject."
    ],
    "1": [
      "Choose the grammatically correct word. · Each of the narrator's contradictory recollections __ a different version of the past.",
      "constructs",
      "construct",
      "Each requires singular agreement, not agreement with recollections."
    ],
    "2": [
      "Choose the logical comparison.",
      "The director's treatment of memory is more fragmented than the novelist's.",
      "The director's treatment of memory is more fragmented than the novelist.",
      "Compare the two treatments of memory, rather than a treatment with a person."
    ],
    "3": [
      "Choose the sentence in which the critic interprets the imagery.",
      "By interpreting the recurring imagery, the critic identifies tensions beneath the text's apparent resolution.",
      "By interpreting the recurring imagery, tensions beneath the text's apparent resolution become evident.",
      "The critic must be the grammatical subject performing the interpretation."
    ],
    "4": [
      "Choose the parallel structure.",
      "Through its fragmented narrative, the memoir challenges inherited myths, exposes selective recollection and interrogates personal responsibility.",
      "Through its fragmented narrative, the memoir challenges inherited myths, exposes selective recollection and interrogating personal responsibility.",
      "The three coordinated verbs require the same finite form."
    ],
    "5": [
      "Choose the complete analytical sentence.",
      "Although the narrator acknowledges his complicity, his subsequent omissions complicate that admission.",
      "Although the narrator acknowledges his complicity and subsequently omits crucial details.",
      "A subordinate although clause cannot stand alone as a complete sentence."
    ],
    "6": [
      "Choose the sentence in which the protagonist confronts her past.",
      "Confronting her past, the protagonist reconsiders the institution's authority.",
      "Confronting her past, the institution's authority becomes questionable.",
      "The opening action must attach to the protagonist, not authority."
    ],
    "7": [
      "Choose the sentence meaning the critic doubts the accuracy of the interpretation, not whether an interpretation exists.",
      "The critic questions how accurate the interpretation is.",
      "The critic questions whether an interpretation exists.",
      "How accurate questions quality; whether an interpretation exists questions existence."
    ],
    "8": [
      "Choose the sentence clearly identifying the official as the person concealing information.",
      "When the official interviewed the investigator, the official concealed relevant information.",
      "When the official interviewed the investigator, he concealed relevant information.",
      "Naming the official eliminates the ambiguity of he."
    ],
    "9": [
      "Choose the sentence maintaining consistent literary present tense.",
      "Through conflicting testimonies, the narrative interrogates institutional authority and exposes the limits of objective truth.",
      "Through conflicting testimonies, the narrative interrogates institutional authority and exposed the limits of objective truth.",
      "Interrogates and exposes maintain literary present."
    ]
  }
];
const set2PunctuationFresh={
  "3:6": [
    "Only the witnesses who saw the incident were questioned. · Which sentence communicates this meaning?",
    "Witnesses who saw the incident were questioned.",
    "Witnesses, who saw the incident, were questioned.",
    "The restrictive clause identifies which witnesses were questioned. Commas would imply that all witnesses saw the incident."
  ],
  "4:5": [
    "In the novel, only those officials who accept bribes face prosecution. · Which sentence accurately communicates this meaning?",
    "Officials who accept bribes face prosecution.",
    "Officials, who accept bribes, face prosecution.",
    "No commas are needed around an essential identifying clause. Commas would present accepting bribes as extra information about all officials."
  ]
};
Object.assign(set2Directions,{
  "22": "Identify every stop word, then reproduce the improved model. Compare the word counts; keep necessary grammatical words.",
  "23": "Choose the most concise rewrite that retains all significant information. Shorter is not always better.",
  "25": "Choose the sentence whose main function matches the requested author sentence type.",
  "28": "Choose the opening that demonstrates the specified persuasive hook.",
  "29": "Choose the connective or continuation that expresses the logical relationship between the ideas.",
  "30": "Choose the expression that best demonstrates the specified persuasive device.",
  "31": "Choose the modality that matches the intended obligation, permission, probability or certainty.",
  "32": "Choose the evidence, interpretation or explanation that directly supports the claim. Practice examples and data are fictional.",
  "33": "Choose the punctuation mark or sentence that communicates the requested meaning correctly.",
  "34": "Choose the grammatical word or construction that meets the instruction."
});
Object.assign(set2Explanations,{
  "23": "Preserve significant information while removing unnecessary wording.",
  "25": "The rejected sentence performs a different primary narrative function.",
  "28": "The rejected opening uses a different technique from the requested hook.",
  "29": "The rejected connective or continuation signals a different logical relationship.",
  "30": "The rejected expression does not demonstrate the requested persuasive device as clearly.",
  "31": "The rejected choice changes the intended strength, certainty or obligation of the claim.",
  "32": "The rejected choice is less directly relevant, overstates the evidence or repeats it without sufficient explanation.",
  "33": "The rejected punctuation does not satisfy the stated grammatical or meaning requirement.",
  "34": "The rejected construction does not satisfy the stated grammatical or meaning requirement."
});
const set2Skills=Object.freeze(Array.from({length:35},(_,i)=>i));
const set2Offset = 2000000;
const isSet2Id = id => Number.isInteger(id)&&id>=set2Offset&&id<set2Offset+1750&&set2Skills.includes(Math.floor((id-set2Offset)%350/10));
function practiceSet2(band,first=practiceBank(band)){
 const out={};
 for(const skill of set2Skills){
  const source=first[skill];
  if(skill===22){
   out[skill]={tip:set2Directions[skill]+(band===4?' Aim for approximately 28% stop words in analytical writing, as a guide rather than a rigid rule.':''),items:set2StopModels[band].map(([prompt,answer])=>({prompt,answer,also:[],clue:'Identify the stop words, then reproduce the model.',stopActivity:true,set2:true}))};
   continue;
  }
  const distractors=set2Distractors[skill]?.[band]?.split('|');
  if(distractors&&distractors.length!==10)throw Error('Set 2 distractor count '+band+'/'+skill);
  out[skill]={tip:set2Directions[skill],items:source.items.map((q,row)=>{
   const fresh=skill===34?set2GrammarFresh[band][row]:skill===33?set2PunctuationFresh[band+':'+row]:null;
   if(fresh){
    const [prompt,answer,wrong,wrongFeedback]=fresh;
    return {prompt,answer,wrong:[wrong],set2:true,wrongFeedback,correctFeedback:''};
   }
   const wrong=distractors?distractors[row]:q.wrong[skill===23?row%2:0];
   const accepted=[q.answer,...(q.allValid?q.wrong||[]:[]),...(q.also||[])];
   if(!wrong||accepted.some(a=>a.trim().toLowerCase()===wrong.trim().toLowerCase()))throw Error('Set 2 conflicting alternative '+band+'/'+skill+'/'+row);
   return {prompt:q.prompt,answer:q.answer,wrong:[wrong],set2:true,wrongFeedback:(!distractors&&(q.explanation?.[wrong]||q.feedback?.[wrong]))||set2Explanations[skill],correctFeedback:q.explanation?.[q.answer]||q.feedback?.[q.answer]||''};
  })};
 }
 return out;
}
