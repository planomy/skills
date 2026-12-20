// First practice bank. Stable IDs use band, skill and row. Keep rows in order.
function practiceBank(level){
 const jumble=w=>w.split('').sort().join(' ')
 const senior=level>=3, middle=level===2, sets=[]
 const lines=s=>s.trim().split('\n').map(x=>x.split('|'))
 const cap=s=>s[0].toUpperCase()+s.slice(1)
 function unit(tip,data,build){
  const rows=lines(data)
  if(rows.length!==10)throw Error('Check rows for '+tip)
  sets.push({tip,items:rows.map((r,i)=>build(r,i,rows))})
 }
 const select=(prompt,answer,...wrong)=>({prompt,answer,wrong})
 function type(prompt,key,clue=''){
  const [answer,...also]=key.split('/')
  return {prompt,answer,also,clue}
 }
 function words(tip,instruction,data){
  unit(tip,data,(r,i,rows)=>{
   const [line,key]=r.slice(senior?4:middle?2:0)
   const answer=key.split('/')[0]
   const prompt=instruction+' · '+line
   if(!level)return select(prompt,answer,...[3,6].map(n=>rows[(i+n)%10][1].split('/')[0]))
   return type(prompt,key,level===1?'Starts with '+answer[0].toUpperCase():'')
  })
 }
 sets.push({tip:'Replace the highlighted verb or phrase with any of the three stronger alternatives. Compare their meanings and keep the tense.',items:[[{"prompt":"Terrified by the thunder, the puppy [went] beneath the bed.","answer":"scurried","wrong":["dashed","scrambled"],"allValid":true,"feedback":{"scurried":"moved in quick little steps","dashed":"moved suddenly and quickly","scrambled":"moved hurriedly and awkwardly"}},{"prompt":"The hungry pelican [ate] the fish in one gulp.","answer":"gulped down","wrong":["devoured","gobbled"],"allValid":true,"feedback":{"gulped down":"swallowed quickly","devoured":"ate eagerly","gobbled":"ate greedily and quickly"}},{"prompt":"Without warning, the horse [ran] across the paddock.","answer":"galloped","wrong":["bolted","charged"],"allValid":true,"feedback":{"galloped":"ran with long powerful strides","bolted":"ran away suddenly","charged":"rushed forward forcefully"}},{"prompt":"Mia [held] her teddy as the lights went out.","answer":"clutched","wrong":["gripped","hugged"],"allValid":true,"feedback":{"clutched":"held tightly","gripped":"held firmly","hugged":"held close"}},{"prompt":"A tiny mouse [looked] out from behind the cupboard.","answer":"peeked","wrong":["peered","peeped"],"allValid":true,"feedback":{"peeked":"looked briefly from hiding","peered":"looked carefully","peeped":"looked through a small opening"}},{"prompt":"When the baby fell asleep, Dad [said] goodnight.","answer":"whispered","wrong":["murmured","breathed"],"allValid":true,"feedback":{"whispered":"spoke very softly","murmured":"spoke quietly","breathed":"spoke almost silently"}},{"prompt":"The paper boat [moved] down the flooded gutter.","answer":"drifted","wrong":["floated","glided"],"allValid":true,"feedback":{"drifted":"moved with the current","floated":"moved on the water surface","glided":"moved smoothly"}},{"prompt":"With a mighty splash, the seal [went] into the water.","answer":"plunged","wrong":["dived","leapt"],"allValid":true,"feedback":{"plunged":"entered suddenly and forcefully","dived":"entered headfirst","leapt":"jumped into the water"}},{"prompt":"The old door [made a noise] as Sam pushed it open.","answer":"creaked","wrong":["groaned","squealed"],"allValid":true,"feedback":{"creaked":"made a long squeaking sound","groaned":"made a low strained sound","squealed":"made a high sharp sound"}},{"prompt":"At the finish line, the exhausted runner [fell] onto the grass.","answer":"collapsed","wrong":["slumped","crumpled"],"allValid":true,"feedback":{"collapsed":"fell from exhaustion","slumped":"fell heavily","crumpled":"folded and fell"}}],[{"prompt":"Over thousands of years, powerful waves [wore away] the sandstone cliffs.","answer":"eroded","wrong":["abraded","sculpted"],"allValid":true,"feedback":{"eroded":"gradually removed material","abraded":"gradually wore down by friction","sculpted":"shaped the rock through erosion"}},{"prompt":"A sudden gust [moved] the loose pages across the courtyard.","answer":"scattered","wrong":["swept","whisked"],"allValid":true,"feedback":{"scattered":"sent in different directions","swept":"carried along forcefully","whisked":"carried away quickly"}},{"prompt":"Determined to save the injured bird, Ava [walked] through the muddy creek.","answer":"waded","wrong":["trudged","plodded"],"allValid":true,"feedback":{"waded":"walked through water","trudged":"walked with heavy effort","plodded":"walked slowly and heavily"}},{"prompt":"The council should [make] more safe places for children to play.","answer":"create","wrong":["establish","provide"],"allValid":true,"feedback":{"create":"bring into existence","establish":"set up for lasting use","provide":"make available"}},{"prompt":"As the temperature rose, the ice [changed into] water.","answer":"melted into","wrong":["liquefied into","transformed into"],"allValid":true,"feedback":{"melted into":"became liquid through heating","liquefied into":"changed to a liquid state","transformed into":"changed form"}},{"prompt":"The explorer [looked at] the unfamiliar markings on the cave wall.","answer":"examined","wrong":["studied","inspected"],"allValid":true,"feedback":{"examined":"looked at carefully","studied":"observed closely to understand","inspected":"checked closely"}},{"prompt":"Without disturbing the nest, the ranger [watched] the young birds.","answer":"observed","wrong":["monitored","studied"],"allValid":true,"feedback":{"observed":"watched attentively","monitored":"watched over time","studied":"watched to learn"}},{"prompt":"Our class [made] a model of the ancient settlement.","answer":"constructed","wrong":["assembled","crafted"],"allValid":true,"feedback":{"constructed":"built from parts","assembled":"put pieces together","crafted":"made with care"}},{"prompt":"The sudden downpour [damaged] the newly planted garden.","answer":"battered","wrong":["ravaged","devastated"],"allValid":true,"feedback":{"battered":"struck repeatedly","ravaged":"caused severe damage","devastated":"caused extensive destruction"}},{"prompt":"Rather than wasting food, families can [give] surplus groceries to charities.","answer":"donate","wrong":["contribute","offer"],"allValid":true,"feedback":{"donate":"give to help others","contribute":"give towards a shared purpose","offer":"make available"}}],[{"prompt":"Determined to improve working conditions, the protesters [asked for] immediate reforms.","answer":"demanded","wrong":["advocated for","called for"],"allValid":true,"feedback":{"demanded":"insisted on","advocated for":"publicly supported","called for":"urged action on"}},{"prompt":"The researchers [looked at] the survey results before publishing their findings.","answer":"analysed","wrong":["scrutinised","evaluated"],"allValid":true,"feedback":{"analysed":"examined patterns and relationships","scrutinised":"examined very closely","evaluated":"assessed quality or significance"}},{"prompt":"When the river flooded, sediment [covered] the surrounding farmland.","answer":"blanketed","wrong":["coated","buried"],"allValid":true,"feedback":{"blanketed":"covered extensively","coated":"formed a surface layer over","buried":"covered beneath deposited material"}},{"prompt":"The historical account [shows] the hardships endured by displaced families.","answer":"reveals","wrong":["documents","illustrates"],"allValid":true,"feedback":{"reveals":"brings to light","documents":"records details","illustrates":"makes clear through examples"}},{"prompt":"To protect native habitats, the proposal [reduces] unnecessary land clearing.","answer":"limits","wrong":["restricts","curbs"],"allValid":true,"feedback":{"limits":"places bounds on","restricts":"imposes controls on","curbs":"checks or restrains"}},{"prompt":"The opposing teams [argued about] the fairness of the new rules.","answer":"debated","wrong":["disputed","contested"],"allValid":true,"feedback":{"debated":"exchanged opposing arguments","disputed":"challenged the issue","contested":"actively challenged"}},{"prompt":"As pressure increased, the fragile container [broke].","answer":"ruptured","wrong":["fractured","split"],"allValid":true,"feedback":{"ruptured":"burst under pressure","fractured":"developed a break","split":"separated along a break"}},{"prompt":"The writer [puts together] contrasting images of wealth and poverty.","answer":"juxtaposes","wrong":["pairs","combines"],"allValid":true,"feedback":{"juxtaposes":"places side by side for contrast","pairs":"brings together","combines":"joins into one composition"}},{"prompt":"Years of drought [made worse] the region’s water shortage.","answer":"exacerbated","wrong":["intensified","aggravated"],"allValid":true,"feedback":{"exacerbated":"made an existing problem worse","intensified":"increased severity","aggravated":"made more serious"}},{"prompt":"The committee [worked out] a strategy to reduce waste.","answer":"devised","wrong":["formulated","developed"],"allValid":true,"feedback":{"devised":"invented a plan","formulated":"developed systematically","developed":"worked out over time"}}],[{"prompt":"Through recurring images of darkness, the author [shows] the protagonist’s growing isolation.","answer":"conveys","wrong":["reveals","illustrates"],"allValid":true,"feedback":{"conveys":"communicates an impression","reveals":"brings to light","illustrates":"makes clear through examples"}},{"prompt":"The abrupt shift in perspective [encourages] the reader to question the narrator’s reliability.","answer":"prompts","wrong":["compels","invites"],"allValid":true,"feedback":{"prompts":"encourages a response","compels":"strongly impels","invites":"encourages consideration"}},{"prompt":"Rather than celebrating ambition, the play [questions] the pursuit of power.","answer":"challenges","wrong":["interrogates","critiques"],"allValid":true,"feedback":{"challenges":"disputes accepted ideas","interrogates":"examines critically","critiques":"assesses critically"}},{"prompt":"The closing shot [draws attention to] the empty chair.","answer":"foregrounds","wrong":["highlights","emphasises"],"allValid":true,"feedback":{"foregrounds":"brings to prominence","highlights":"makes noticeable","emphasises":"stresses importance"}},{"prompt":"Repeated references to winter [strengthen] the poem’s atmosphere of grief.","answer":"reinforce","wrong":["intensify","deepen"],"allValid":true,"feedback":{"reinforce":"give additional force to","intensify":"increase emotional strength","deepen":"make more profound"}},{"prompt":"The speaker [hides] her uncertainty behind a series of confident assertions.","answer":"conceals","wrong":["masks","disguises"],"allValid":true,"feedback":{"conceals":"keeps from view","masks":"covers with a misleading appearance","disguises":"changes the outward appearance of"}},{"prompt":"The advertisement [connects] personal success with material wealth.","answer":"associates","wrong":["links","couples"],"allValid":true,"feedback":{"associates":"establishes a mental connection","links":"joins conceptually","couples":"joins closely"}},{"prompt":"By presenting an alternative viewpoint, the editorial [weakens] the prevailing argument.","answer":"undermines","wrong":["erodes","diminishes"],"allValid":true,"feedback":{"undermines":"weakens its foundations","erodes":"gradually reduces its strength","diminishes":"reduces its force"}},{"prompt":"The contrasting settings [show] the gulf between the two characters’ experiences.","answer":"illuminate","wrong":["underscore","expose"],"allValid":true,"feedback":{"illuminate":"make clearer","underscore":"emphasise significance","expose":"bring into view"}},{"prompt":"Throughout the memoir, the narrator [looks back on] her childhood experiences.","answer":"revisits","wrong":["reflects on","reconsiders"],"allValid":true,"feedback":{"revisits":"returns to earlier events","reflects on":"considers thoughtfully","reconsiders":"examines again"}}],[{"prompt":"By exposing the contradictions in the speaker’s testimony, the playwright [weakens] his credibility.","answer":"undermines","wrong":["erodes","diminishes"],"allValid":true,"feedback":{"undermines":"weakens the foundations of","erodes":"gradually wears away","diminishes":"reduces strength or importance"}},{"prompt":"The fragmented narrative [breaks] the apparent continuity of the protagonist’s recollections.","answer":"disrupts","wrong":["fractures","interrupts"],"allValid":true,"feedback":{"disrupts":"interrupts an established pattern","fractures":"breaks into discontinuous parts","interrupts":"breaks the flow"}},{"prompt":"Rather than endorsing the dominant ideology, the novel [questions] its underlying assumptions.","answer":"interrogates","wrong":["challenges","problematises"],"allValid":true,"feedback":{"interrogates":"examines critically","challenges":"disputes accepted claims","problematises":"exposes complications in an assumption"}},{"prompt":"The editorial [makes worse] the division between competing social groups.","answer":"exacerbates","wrong":["intensifies","deepens"],"allValid":true,"feedback":{"exacerbates":"aggravates an existing problem","intensifies":"increases severity","deepens":"makes more pronounced"}},{"prompt":"Through its recurring imagery, the poem [brings back] memories of collective loss.","answer":"evokes","wrong":["recalls","resurrects"],"allValid":true,"feedback":{"evokes":"brings to mind","recalls":"draws attention back to","resurrects":"revives something seemingly forgotten"}},{"prompt":"The director [places] intimate domestic scenes alongside images of political unrest.","answer":"juxtaposes","wrong":["pairs","positions"],"allValid":true,"feedback":{"juxtaposes":"places together for contrast","pairs":"brings together","positions":"arranges deliberately"}},{"prompt":"By repeatedly privileging one perspective, the narrative [keeps alive] the myth of individual exceptionalism.","answer":"perpetuates","wrong":["sustains","reinforces"],"allValid":true,"feedback":{"perpetuates":"causes to continue","sustains":"maintains over time","reinforces":"strengthens an existing belief"}},{"prompt":"The speaker’s concession [strengthens] the argument that follows.","answer":"bolsters","wrong":["reinforces","fortifies"],"allValid":true,"feedback":{"bolsters":"gives additional support to","reinforces":"increases force","fortifies":"strengthens against challenge"}},{"prompt":"The final stanza [changes] the reader’s understanding of the opening image.","answer":"reframes","wrong":["reshapes","transforms"],"allValid":true,"feedback":{"reframes":"presents in a new interpretive context","reshapes":"alters the form of","transforms":"changes substantially"}},{"prompt":"The memoir [makes clear] the tension between private memory and public history.","answer":"illuminates","wrong":["elucidates","foregrounds"],"allValid":true,"feedback":{"illuminates":"makes easier to understand","elucidates":"explains or clarifies","foregrounds":"brings to prominence"}}]][level]})
 function lex(tip,task,data){
  unit(tip,data,(r,i,rows)=>{
   let k=level*2, key=r[k+1], word=key.split('/')[0]
   const prompt=task+' · '+r[k]
   if(level===0||level===3)return select(prompt,word,...[3,7].map(n=>rows[(i+n)%10][k+1].split('/')[0]))
   return type(prompt,key,'Target · '+word[0].toUpperCase()+' · '+word.length+' letters')
  })
 }
 sets.push({tip:'Replace the highlighted adjective with any of the three more precise alternatives. Compare the qualities each describes.',items:[[{"prompt":"Clutching her mother’s hand, Ella stared at the [scary] figure emerging from the shadows.","answer":"menacing","wrong":["frightening","sinister"],"allValid":true,"feedback":{"menacing":"suggesting danger","frightening":"causing fear","sinister":"suggesting evil or harm"}},{"prompt":"The [old] gate sagged on its rusty hinges.","answer":"weathered","wrong":["rickety","dilapidated"],"allValid":true,"feedback":{"weathered":"worn by exposure to weather","rickety":"weak and unsteady","dilapidated":"in poor condition"}},{"prompt":"A [small] beetle crawled beneath the fallen leaf.","answer":"tiny","wrong":["minute","miniature"],"allValid":true,"feedback":{"tiny":"extremely small","minute":"very small","miniature":"smaller than usual"}},{"prompt":"Although the path was [wet], Noah continued towards the creek.","answer":"soggy","wrong":["muddy","slippery"],"allValid":true,"feedback":{"soggy":"soft and soaked","muddy":"covered in wet soil","slippery":"difficult to grip"}},{"prompt":"The [quiet] library offered a welcome escape from the noisy playground.","answer":"peaceful","wrong":["tranquil","hushed"],"allValid":true,"feedback":{"peaceful":"free from disturbance","tranquil":"calm and restful","hushed":"filled with very little sound"}},{"prompt":"Mum wrapped the injured bird in a [soft] towel.","answer":"fluffy","wrong":["plush","fleecy"],"allValid":true,"feedback":{"fluffy":"covered in soft fibres","plush":"thick and soft","fleecy":"soft like wool"}},{"prompt":"A [bright] lantern guided the campers back to their tents.","answer":"glowing","wrong":["luminous","radiant"],"allValid":true,"feedback":{"glowing":"giving out steady light","luminous":"emitting light","radiant":"shining brightly"}},{"prompt":"The [rough] bark scratched Mia’s fingers as she climbed.","answer":"rugged","wrong":["coarse","gnarled"],"allValid":true,"feedback":{"rugged":"uneven and coarse","coarse":"rough in texture","gnarled":"knotted and twisted"}},{"prompt":"After the race, the [tired] children rested beneath the trees.","answer":"weary","wrong":["exhausted","drained"],"allValid":true,"feedback":{"weary":"tired from effort","exhausted":"extremely tired","drained":"low on energy"}},{"prompt":"The [cold] wind swept through the open doorway.","answer":"icy","wrong":["biting","chilly"],"allValid":true,"feedback":{"icy":"extremely cold","biting":"sharply cold","chilly":"uncomfortably cool"}}],[{"prompt":"Despite its [thin] wings, the dragonfly can travel remarkable distances.","answer":"delicate","wrong":["filmy","gossamer"],"allValid":true,"feedback":{"delicate":"fine and easily damaged","filmy":"thin like a film","gossamer":"extremely fine and light"}},{"prompt":"The [old] photograph revealed a street lined with horse-drawn carts.","answer":"faded","wrong":["weathered","vintage"],"allValid":true,"feedback":{"faded":"having lost colour","weathered":"worn by age or exposure","vintage":"from an earlier period"}},{"prompt":"We should preserve the [special] habitats that support native wildlife.","answer":"unique","wrong":["valuable","distinctive"],"allValid":true,"feedback":{"unique":"unlike any other","valuable":"of great worth","distinctive":"having recognisable features"}},{"prompt":"The [clear] glass allowed sunlight to reach the seedlings.","answer":"transparent","wrong":["colourless","unclouded"],"allValid":true,"feedback":{"transparent":"allowing clear vision through it","colourless":"without colour","unclouded":"free of haze"}},{"prompt":"Beneath the bridge, the [fast] current carried branches downstream.","answer":"swift","wrong":["rapid","rushing"],"allValid":true,"feedback":{"swift":"moving quickly","rapid":"moving at high speed","rushing":"moving with force and speed"}},{"prompt":"The [hard] soil resisted the gardener’s shovel.","answer":"compacted","wrong":["dense","unyielding"],"allValid":true,"feedback":{"compacted":"pressed tightly together","dense":"closely packed","unyielding":"resistant to pressure"}},{"prompt":"When the power failed, the [dark] corridor seemed unfamiliar.","answer":"shadowy","wrong":["dim","gloomy"],"allValid":true,"feedback":{"shadowy":"filled with shadows","dim":"poorly lit","gloomy":"dark and dismal"}},{"prompt":"The [careful] explorer recorded each landmark on her map.","answer":"methodical","wrong":["meticulous","thorough"],"allValid":true,"feedback":{"methodical":"working in an orderly way","meticulous":"attentive to small details","thorough":"careful and complete"}},{"prompt":"A [strange] sound echoed through the empty hall.","answer":"unfamiliar","wrong":["eerie","peculiar"],"allValid":true,"feedback":{"unfamiliar":"not recognised","eerie":"unsettling or mysterious","peculiar":"unusual or odd"}},{"prompt":"The [dry] grass crunched beneath our boots.","answer":"parched","wrong":["brittle","withered"],"allValid":true,"feedback":{"parched":"dried out by heat","brittle":"easily broken","withered":"shrunken from loss of moisture"}}],[{"prompt":"For generations, villagers endured [difficult] living conditions without access to clean water.","answer":"harsh","wrong":["gruelling","arduous"],"allValid":true,"feedback":{"harsh":"severe and unpleasant","gruelling":"exhausting and demanding","arduous":"requiring great effort"}},{"prompt":"The [weak] structure buckled when the load increased.","answer":"fragile","wrong":["unstable","flimsy"],"allValid":true,"feedback":{"fragile":"easily damaged","unstable":"liable to shift or collapse","flimsy":"poorly supported"}},{"prompt":"Researchers examined the [unclear] markings on the ancient fragment.","answer":"indistinct","wrong":["ambiguous","obscure"],"allValid":true,"feedback":{"indistinct":"difficult to distinguish","ambiguous":"open to different interpretations","obscure":"difficult to understand"}},{"prompt":"The [rich] soil supported a diverse range of native plants.","answer":"fertile","wrong":["nutrient-rich","productive"],"allValid":true,"feedback":{"fertile":"capable of supporting growth","nutrient-rich":"containing abundant nutrients","productive":"capable of sustaining growth"}},{"prompt":"A [careful] comparison of the sources revealed several inconsistencies.","answer":"systematic","wrong":["meticulous","rigorous"],"allValid":true,"feedback":{"systematic":"following an organised method","meticulous":"attentive to fine details","rigorous":"thorough and exacting"}},{"prompt":"The [unfair] policy restricted access to public services.","answer":"inequitable","wrong":["discriminatory","exclusionary"],"allValid":true,"feedback":{"inequitable":"unjust in its distribution","discriminatory":"treating groups unfairly","exclusionary":"preventing participation"}},{"prompt":"After months of drought, the [dry] landscape offered little shelter for wildlife.","answer":"arid","wrong":["parched","desiccated"],"allValid":true,"feedback":{"arid":"receiving very little moisture","parched":"dried out by heat","desiccated":"deprived of moisture"}},{"prompt":"The [changeable] weather complicated the fieldwork.","answer":"unpredictable","wrong":["variable","erratic"],"allValid":true,"feedback":{"unpredictable":"difficult to forecast","variable":"liable to change","erratic":"changing irregularly"}},{"prompt":"The [helpful] diagram clarified the relationship between the two variables.","answer":"informative","wrong":["illustrative","instructive"],"allValid":true,"feedback":{"informative":"providing useful information","illustrative":"making an idea clear visually","instructive":"helping someone understand"}},{"prompt":"The [brave] witness challenged the account presented by the authorities.","answer":"courageous","wrong":["resolute","defiant"],"allValid":true,"feedback":{"courageous":"acting despite fear","resolute":"firm in purpose","defiant":"openly resisting authority"}}],[{"prompt":"The director’s [strange] portrayal of suburban life leaves the audience questioning what is real.","answer":"surreal","wrong":["unsettling","unconventional"],"allValid":true,"feedback":{"surreal":"dreamlike or unreal","unsettling":"causing unease","unconventional":"departing from accepted practice"}},{"prompt":"The narrator’s [unclear] account invites competing interpretations of the final event.","answer":"ambiguous","wrong":["equivocal","cryptic"],"allValid":true,"feedback":{"ambiguous":"open to several meanings","equivocal":"not expressing a definite position","cryptic":"mysterious or difficult to interpret"}},{"prompt":"Through [sad] imagery, the poet reflects on the passing of childhood.","answer":"melancholic","wrong":["wistful","elegiac"],"allValid":true,"feedback":{"melancholic":"expressing thoughtful sadness","wistful":"expressing gentle longing","elegiac":"expressing sorrow for what is lost"}},{"prompt":"The speaker’s [angry] response exposes the tension beneath the polite exchange.","answer":"indignant","wrong":["resentful","hostile"],"allValid":true,"feedback":{"indignant":"angry at perceived injustice","resentful":"expressing lingering bitterness","hostile":"showing antagonism"}},{"prompt":"The [simple] dialogue allows the actors’ expressions to carry the emotional weight.","answer":"unadorned","wrong":["minimalist","understated"],"allValid":true,"feedback":{"unadorned":"free from embellishment","minimalist":"using only essential elements","understated":"deliberately restrained"}},{"prompt":"A [dark] atmosphere permeates the opening sequence.","answer":"ominous","wrong":["foreboding","oppressive"],"allValid":true,"feedback":{"ominous":"suggesting impending danger","foreboding":"creating apprehension","oppressive":"weighing heavily on the emotions"}},{"prompt":"The [funny] exchange exposes the absurdity of the character’s ambitions.","answer":"witty","wrong":["satirical","ironic"],"allValid":true,"feedback":{"witty":"cleverly humorous","satirical":"using humour to criticise","ironic":"revealing a contrast between expectation and reality"}},{"prompt":"The protagonist’s [uncertain] attitude towards her family complicates the ending.","answer":"ambivalent","wrong":["hesitant","conflicted"],"allValid":true,"feedback":{"ambivalent":"holding conflicting feelings","hesitant":"reluctant to commit","conflicted":"experiencing competing emotions"}},{"prompt":"The editorial’s [strong] language challenges the audience’s complacency.","answer":"forceful","wrong":["emphatic","assertive"],"allValid":true,"feedback":{"forceful":"expressing conviction powerfully","emphatic":"placing strong emphasis","assertive":"expressing a position confidently"}},{"prompt":"The [detailed] description of the room slows the pace of the narrative.","answer":"intricate","wrong":["elaborate","meticulous"],"allValid":true,"feedback":{"intricate":"containing many connected details","elaborate":"developed with extensive detail","meticulous":"attentive to small particulars"}}],[{"prompt":"Beneath the narrator’s [critical] observations lies a profound disillusionment with contemporary society.","answer":"scathing","wrong":["caustic","acerbic"],"allValid":true,"feedback":{"scathing":"severely critical","caustic":"bitingly critical","acerbic":"sharp and bitter in tone"}},{"prompt":"The protagonist’s [conflicting] impulses resist a straightforward moral interpretation.","answer":"contradictory","wrong":["competing","incongruous"],"allValid":true,"feedback":{"contradictory":"opposing one another","competing":"struggling for priority","incongruous":"seemingly incompatible"}},{"prompt":"The playwright’s [subtle] references to political authority reward a close reading of the dialogue.","answer":"oblique","wrong":["implicit","allusive"],"allValid":true,"feedback":{"oblique":"indirect rather than explicit","implicit":"suggested rather than stated","allusive":"hinting through references"}},{"prompt":"The [uncertain] conclusion resists the conventional expectation of narrative closure.","answer":"ambiguous","wrong":["indeterminate","unresolved"],"allValid":true,"feedback":{"ambiguous":"allowing multiple interpretations","indeterminate":"lacking a definite outcome","unresolved":"leaving questions unanswered"}},{"prompt":"The speaker’s [emotional] tribute transforms private grief into a collective experience.","answer":"poignant","wrong":["elegiac","heartfelt"],"allValid":true,"feedback":{"poignant":"deeply moving","elegiac":"expressing sorrow for loss","heartfelt":"expressing sincere feeling"}},{"prompt":"The novel’s [unfair] representation of marginalised voices invites a critical examination of its narrative perspective.","answer":"reductive","wrong":["distorted","partial"],"allValid":true,"feedback":{"reductive":"simplifying complex experiences excessively","distorted":"presenting a misleading impression","partial":"favouring one perspective"}},{"prompt":"The [complicated] relationship between memory and identity underpins the memoir.","answer":"intricate","wrong":["multifaceted","nuanced"],"allValid":true,"feedback":{"intricate":"involving many interrelated elements","multifaceted":"having several distinct aspects","nuanced":"involving subtle distinctions"}},{"prompt":"The critic’s [harsh] assessment of the film challenges its widespread acclaim.","answer":"trenchant","wrong":["unsparing","damning"],"allValid":true,"feedback":{"trenchant":"sharp and incisive","unsparing":"withholding no criticism","damning":"strongly condemning"}},{"prompt":"The [short] final exchange leaves much of the characters’ history unspoken.","answer":"terse","wrong":["laconic","succinct"],"allValid":true,"feedback":{"terse":"brief and direct","laconic":"using very few words","succinct":"expressed concisely"}},{"prompt":"The author’s [thoughtful] treatment of moral responsibility avoids simplistic conclusions.","answer":"nuanced","wrong":["considered","reflective"],"allValid":true,"feedback":{"nuanced":"attentive to subtle distinctions","considered":"carefully thought through","reflective":"showing careful contemplation"}}]][level]})
 sets.push({tip:'Choose any of the three shades to enrich the highlighted colour. Each is valid; compare their nuances.',items:[[{"prompt":"Beneath the old gum tree, a [red] ribbon fluttered in the breeze.","answer":"scarlet","wrong":["crimson","ruby"],"allValid":true,"feedback":{"scarlet":"bright red","crimson":"deep rich red","ruby":"jewel-like red"}},{"prompt":"Across the pond, a [blue] dragonfly darted between the reeds.","answer":"azure","wrong":["sapphire","cobalt"],"allValid":true,"feedback":{"azure":"clear sky blue","sapphire":"rich jewel blue","cobalt":"strong bright blue"}},{"prompt":"Under the dripping leaves, a [green] frog waited for a passing insect.","answer":"emerald","wrong":["jade","olive"],"allValid":true,"feedback":{"emerald":"rich bright green","jade":"soft stone green","olive":"muted yellow-green"}},{"prompt":"Beside the garden gate, [purple] flowers nodded in the wind.","answer":"violet","wrong":["lavender","plum"],"allValid":true,"feedback":{"violet":"blue-purple","lavender":"pale purple","plum":"deep reddish purple"}},{"prompt":"Through the kitchen window, [yellow] sunlight spilled across the floor.","answer":"golden","wrong":["lemon","honey"],"allValid":true,"feedback":{"golden":"warm rich yellow","lemon":"clear light yellow","honey":"soft golden yellow"}},{"prompt":"At the edge of the forest, a [white] feather lay among the leaves.","answer":"ivory","wrong":["snow-white","pearl-white"],"allValid":true,"feedback":{"ivory":"warm creamy white","snow-white":"bright pure white","pearl-white":"soft luminous white"}},{"prompt":"On the fence, a [black] crow watched the children below.","answer":"jet-black","wrong":["inky","coal-black"],"allValid":true,"feedback":{"jet-black":"deep glossy black","inky":"dark like ink","coal-black":"dark like coal"}},{"prompt":"Inside the basket, the [orange] scarf curled around the wool.","answer":"tangerine","wrong":["apricot","amber"],"allValid":true,"feedback":{"tangerine":"bright orange","apricot":"soft pale orange","amber":"golden orange"}},{"prompt":"Near the creek, a [brown] pony lowered its head to drink.","answer":"chestnut","wrong":["chocolate","tan"],"allValid":true,"feedback":{"chestnut":"warm reddish brown","chocolate":"rich dark brown","tan":"light sandy brown"}},{"prompt":"At the school fair, [pink] balloons bobbed above the stalls.","answer":"rose","wrong":["blush","bubblegum"],"allValid":true,"feedback":{"rose":"rich flower pink","blush":"soft pale pink","bubblegum":"bright playful pink"}}],[{"prompt":"As the fishing boats returned, the [orange] sky glowed above the harbour.","answer":"amber","wrong":["apricot","tangerine"],"allValid":true,"feedback":{"amber":"golden orange","apricot":"soft pale orange","tangerine":"vivid orange"}},{"prompt":"Beyond the dunes, [blue] water shimmered in the afternoon light.","answer":"azure","wrong":["turquoise","sapphire"],"allValid":true,"feedback":{"azure":"clear sky blue","turquoise":"greenish blue","sapphire":"rich jewel blue"}},{"prompt":"Along the rainforest track, [green] moss softened the edges of the stones.","answer":"emerald","wrong":["moss-green","jade"],"allValid":true,"feedback":{"emerald":"rich bright green","moss-green":"muted earthy green","jade":"soft stone green"}},{"prompt":"At the parade, a [red] banner rippled above the crowd.","answer":"scarlet","wrong":["crimson","vermilion"],"allValid":true,"feedback":{"scarlet":"bright red","crimson":"deep rich red","vermilion":"orange-red"}},{"prompt":"In the display case, a [purple] glass bowl caught the light.","answer":"amethyst","wrong":["violet","plum"],"allValid":true,"feedback":{"amethyst":"jewel-like purple","violet":"blue-purple","plum":"deep reddish purple"}},{"prompt":"Across the field, [yellow] wildflowers swayed beneath the morning sun.","answer":"golden","wrong":["canary","lemon"],"allValid":true,"feedback":{"golden":"warm rich yellow","canary":"bright clear yellow","lemon":"light fresh yellow"}},{"prompt":"Against the dark soil, the [white] shells stood out clearly.","answer":"ivory","wrong":["chalk-white","pearl-white"],"allValid":true,"feedback":{"ivory":"creamy white","chalk-white":"matte pale white","pearl-white":"soft luminous white"}},{"prompt":"At dusk, [black] silhouettes of trees framed the distant hills.","answer":"inky","wrong":["jet-black","coal-black"],"allValid":true,"feedback":{"inky":"deep dark black","jet-black":"intense black","coal-black":"solid dark black"}},{"prompt":"After the rain, [brown] water rushed along the roadside gutter.","answer":"mud-brown","wrong":["umber","ochre"],"allValid":true,"feedback":{"mud-brown":"earthy brown","umber":"dark earthy brown","ochre":"yellowish brown"}},{"prompt":"For the garden poster, Mia painted a border of [pink] petals.","answer":"rose","wrong":["coral","blush"],"allValid":true,"feedback":{"rose":"rich flower pink","coral":"warm orange-pink","blush":"soft pale pink"}}],[{"prompt":"Beyond the rocky headland, the [blue] ocean stretched towards the horizon.","answer":"azure","wrong":["sapphire","cobalt"],"allValid":true,"feedback":{"azure":"clear sky blue","sapphire":"rich jewel blue","cobalt":"strong saturated blue"}},{"prompt":"Against the grey pavement, the protesters raised a [red] banner.","answer":"scarlet","wrong":["crimson","vermilion"],"allValid":true,"feedback":{"scarlet":"bright red","crimson":"deep rich red","vermilion":"vivid orange-red"}},{"prompt":"In the wetland, [green] reeds concealed the narrow channel.","answer":"olive","wrong":["emerald","jade"],"allValid":true,"feedback":{"olive":"muted yellow-green","emerald":"rich bright green","jade":"soft stone green"}},{"prompt":"The museum display paired a [purple] textile with fragments of ancient pottery.","answer":"amethyst","wrong":["plum","violet"],"allValid":true,"feedback":{"amethyst":"jewel-like purple","plum":"deep reddish purple","violet":"blue-purple"}},{"prompt":"As the sun sank, [yellow] light illuminated the sandstone cliffs.","answer":"golden","wrong":["honey","amber"],"allValid":true,"feedback":{"golden":"warm rich yellow","honey":"soft golden yellow","amber":"orange-tinged yellow"}},{"prompt":"Under the microscope, the sample contained [white] mineral grains.","answer":"chalk-white","wrong":["ivory","milky"],"allValid":true,"feedback":{"chalk-white":"matte pale white","ivory":"warm creamy white","milky":"cloudy white"}},{"prompt":"The illustrator used [black] ink to outline the abandoned factory.","answer":"jet-black","wrong":["coal-black","ebony"],"allValid":true,"feedback":{"jet-black":"intense black","coal-black":"solid dark black","ebony":"deep rich black"}},{"prompt":"Above the dry grassland, [orange] clouds gathered along the horizon.","answer":"copper","wrong":["amber","apricot"],"allValid":true,"feedback":{"copper":"warm reddish orange","amber":"golden orange","apricot":"soft pale orange"}},{"prompt":"The erosion photograph reveals layers of [brown] sediment beneath the surface.","answer":"umber","wrong":["ochre","sienna"],"allValid":true,"feedback":{"umber":"dark earthy brown","ochre":"yellowish brown","sienna":"warm reddish brown"}},{"prompt":"The campaign poster uses [pink] lettering to soften its stark design.","answer":"rose","wrong":["coral","blush"],"allValid":true,"feedback":{"rose":"rich flower pink","coral":"warm orange-pink","blush":"soft pale pink"}}],[{"prompt":"The director contrasts the character’s [purple] costume with the colourless surroundings.","answer":"violet","wrong":["plum","amethyst"],"allValid":true,"feedback":{"violet":"blue-purple","plum":"deep reddish purple","amethyst":"jewel-like purple"}},{"prompt":"Through the fractured window, [blue] light lends the room an unfamiliar stillness.","answer":"cobalt","wrong":["cerulean","indigo"],"allValid":true,"feedback":{"cobalt":"strong saturated blue","cerulean":"clear sky blue","indigo":"deep violet-blue"}},{"prompt":"The recurring [red] motif links the opening celebration with the final confrontation.","answer":"scarlet","wrong":["crimson","vermilion"],"allValid":true,"feedback":{"scarlet":"bright red","crimson":"deep rich red","vermilion":"vivid orange-red"}},{"prompt":"In the poem, [green] foliage provides a vivid contrast to the abandoned house.","answer":"emerald","wrong":["olive","jade"],"allValid":true,"feedback":{"emerald":"rich bright green","olive":"muted yellow-green","jade":"soft stone green"}},{"prompt":"The filmmaker bathes the childhood flashback in [yellow] light.","answer":"golden","wrong":["honey","amber"],"allValid":true,"feedback":{"golden":"warm rich yellow","honey":"soft golden yellow","amber":"orange-tinged yellow"}},{"prompt":"Against the shadowed corridor, the [white] doorway becomes a focal point.","answer":"alabaster","wrong":["ivory","chalk-white"],"allValid":true,"feedback":{"alabaster":"smooth pale white","ivory":"warm creamy white","chalk-white":"matte pale white"}},{"prompt":"The poster’s [black] background intensifies the starkness of its central image.","answer":"jet-black","wrong":["ebony","coal-black"],"allValid":true,"feedback":{"jet-black":"intense black","ebony":"deep rich black","coal-black":"solid dark black"}},{"prompt":"The poet juxtaposes the [orange] sunset with the speaker’s growing unease.","answer":"copper","wrong":["amber","tangerine"],"allValid":true,"feedback":{"copper":"warm reddish orange","amber":"golden orange","tangerine":"vivid orange"}},{"prompt":"The narrator’s description of the [brown] walls reinforces the room’s neglected appearance.","answer":"umber","wrong":["sienna","ochre"],"allValid":true,"feedback":{"umber":"dark earthy brown","sienna":"warm reddish brown","ochre":"yellowish brown"}},{"prompt":"The advertisement’s [pink] palette creates a contrast with its confrontational slogan.","answer":"rose","wrong":["coral","blush"],"allValid":true,"feedback":{"rose":"rich flower pink","coral":"warm orange-pink","blush":"soft pale pink"}}],[{"prompt":"Against the muted backdrop, the protagonist’s [red] gown becomes a striking symbol of defiance.","answer":"vermilion","wrong":["crimson","scarlet"],"allValid":true,"feedback":{"vermilion":"vivid orange-red","crimson":"deep rich red","scarlet":"bright red"}},{"prompt":"The cinematographer’s use of [blue] light distances the audience from the intimacy of the exchange.","answer":"cerulean","wrong":["indigo","cobalt"],"allValid":true,"feedback":{"cerulean":"clear sky blue","indigo":"deep violet-blue","cobalt":"strong saturated blue"}},{"prompt":"The poet’s recurring image of [green] glass complicates the distinction between nature and artifice.","answer":"viridian","wrong":["emerald","jade"],"allValid":true,"feedback":{"viridian":"cool blue-green","emerald":"rich bright green","jade":"soft stone green"}},{"prompt":"The portrait’s [purple] drapery foregrounds the subject’s carefully constructed authority.","answer":"amethyst","wrong":["aubergine","violet"],"allValid":true,"feedback":{"amethyst":"jewel-like purple","aubergine":"dark reddish purple","violet":"blue-purple"}},{"prompt":"The memoir’s description of [yellow] light imbues the recollection with a sense of warmth.","answer":"golden","wrong":["honey","amber"],"allValid":true,"feedback":{"golden":"warm rich yellow","honey":"soft golden yellow","amber":"orange-tinged yellow"}},{"prompt":"The [white] surfaces of the set accentuate the protagonist’s isolation.","answer":"alabaster","wrong":["ivory","chalk-white"],"allValid":true,"feedback":{"alabaster":"smooth pale white","ivory":"warm creamy white","chalk-white":"matte pale white"}},{"prompt":"The visual composition uses a [black] backdrop to strip the figure of contextual detail.","answer":"jet-black","wrong":["ebony","coal-black"],"allValid":true,"feedback":{"jet-black":"intense black","ebony":"deep rich black","coal-black":"solid dark black"}},{"prompt":"The closing image of the [orange] horizon resists the bleakness of the preceding scene.","answer":"copper","wrong":["amber","burnt orange"],"allValid":true,"feedback":{"copper":"warm reddish orange","amber":"golden orange","burnt orange":"deep reddish orange"}},{"prompt":"The novelist’s description of [brown] earth anchors the abstract discussion of belonging in physical experience.","answer":"umber","wrong":["sienna","ochre"],"allValid":true,"feedback":{"umber":"dark earthy brown","sienna":"warm reddish brown","ochre":"yellowish brown"}},{"prompt":"The editorial illustration juxtaposes [pink] lettering with imagery of institutional power.","answer":"fuchsia","wrong":["rose","coral"],"allValid":true,"feedback":{"fuchsia":"vivid purplish pink","rose":"rich flower pink","coral":"warm orange-pink"}}]][level]})
 sets.push({tip:'Replace VERY and its adjective with one stronger adjective. Compare the intensity and nuances of all three valid choices.',items:[[{"prompt":"After searching the forest for hours, the [very tired] children collapsed beside the campfire.","answer":"exhausted","wrong":["worn-out","drained"],"allValid":true,"feedback":{"exhausted":"extremely tired","worn-out":"depleted by effort","drained":"without energy"}},{"prompt":"Without warning, a [very big] wave crashed against the rocks.","answer":"enormous","wrong":["huge","gigantic"],"allValid":true,"feedback":{"enormous":"extremely large","huge":"very large","gigantic":"exceptionally large"}},{"prompt":"When the freezer door opened, [very cold] air rushed out.","answer":"freezing","wrong":["icy","frigid"],"allValid":true,"feedback":{"freezing":"intensely cold","icy":"cold like ice","frigid":"extremely cold"}},{"prompt":"Sniffing around the kitchen, the [very hungry] puppy searched for scraps.","answer":"famished","wrong":["ravenous","voracious"],"allValid":true,"feedback":{"famished":"extremely hungry","ravenous":"desperately hungry","voracious":"having an extremely eager appetite"}},{"prompt":"Beside the door stood a pair of [very dirty] boots.","answer":"filthy","wrong":["grimy","mucky"],"allValid":true,"feedback":{"filthy":"extremely dirty","grimy":"covered in dirt","mucky":"covered in mess"}},{"prompt":"Suddenly, [very loud] thunder shook the windows.","answer":"deafening","wrong":["resounding","ear-splitting"],"allValid":true,"feedback":{"deafening":"overwhelmingly loud","resounding":"echoing loudly","ear-splitting":"painfully loud"}},{"prompt":"A [very small] spider disappeared into a crack.","answer":"tiny","wrong":["minute","minuscule"],"allValid":true,"feedback":{"tiny":"extremely small","minute":"exceptionally small","minuscule":"almost too small to notice"}},{"prompt":"Overcome with relief, the [very happy] children cheered as their missing kitten returned.","answer":"delighted","wrong":["overjoyed","thrilled"],"allValid":true,"feedback":{"delighted":"filled with pleasure","overjoyed":"extremely happy","thrilled":"filled with excitement"}},{"prompt":"To dry the [very wet] towels, Mum hung them on the clothesline.","answer":"soaked","wrong":["drenched","sodden"],"allValid":true,"feedback":{"soaked":"saturated with water","drenched":"thoroughly wet","sodden":"heavy with moisture"}},{"prompt":"Although the [very strong] wind battered their boat, the sailors reached the harbour.","answer":"powerful","wrong":["fierce","violent"],"allValid":true,"feedback":{"powerful":"having great force","fierce":"intensely forceful","violent":"extremely forceful"}}],[{"prompt":"Without adequate shelter, explorers struggled to survive the [very hot] conditions of the desert.","answer":"scorching","wrong":["sweltering","blistering"],"allValid":true,"feedback":{"scorching":"intensely hot","sweltering":"oppressively hot","blistering":"extremely hot"}},{"prompt":"Reflecting off the water, the [very bright] sunlight forced us to shield our eyes.","answer":"dazzling","wrong":["blinding","brilliant"],"allValid":true,"feedback":{"dazzling":"so bright it overwhelms vision","blinding":"bright enough to obstruct sight","brilliant":"exceptionally bright"}},{"prompt":"Following the storm, the [very damaged] roof needed replacing.","answer":"wrecked","wrong":["ruined","battered"],"allValid":true,"feedback":{"wrecked":"severely damaged","ruined":"damaged beyond usefulness","battered":"severely damaged by repeated blows"}},{"prompt":"Visitors from across the country came to explore the [very old] ruins.","answer":"ancient","wrong":["age-old","historic"],"allValid":true,"feedback":{"ancient":"from the distant past","age-old":"existing for a very long time","historic":"associated with an earlier period of historical significance"}},{"prompt":"When the alarm sounded, a [very scared] passenger grabbed the railing.","answer":"terrified","wrong":["petrified","panic-stricken"],"allValid":true,"feedback":{"terrified":"overcome by fear","petrified":"extremely frightened","panic-stricken":"overwhelmed by sudden fear"}},{"prompt":"Much to our delight, the [very funny] performance left the audience in stitches.","answer":"hilarious","wrong":["uproarious","side-splitting"],"allValid":true,"feedback":{"hilarious":"extremely amusing","uproarious":"provoking loud laughter","side-splitting":"causing intense laughter"}},{"prompt":"To avoid the [very steep] slope, the hikers chose a longer route.","answer":"precipitous","wrong":["sheer","near-vertical"],"allValid":true,"feedback":{"precipitous":"extremely steep","sheer":"almost vertical","near-vertical":"close to upright"}},{"prompt":"Fuming at the decision, the [very angry] coach approached the referee.","answer":"furious","wrong":["incensed","outraged"],"allValid":true,"feedback":{"furious":"extremely angry","incensed":"filled with anger","outraged":"angered by perceived injustice"}},{"prompt":"Although the compost had a [very bad] smell, it improved the garden soil.","answer":"foul","wrong":["putrid","nauseating"],"allValid":true,"feedback":{"foul":"extremely unpleasant","putrid":"smelling of decay","nauseating":"causing feelings of sickness"}},{"prompt":"Archaeologists made a [very surprising] discovery that changed their understanding of the site.","answer":"astonishing","wrong":["astounding","stunning"],"allValid":true,"feedback":{"astonishing":"causing great surprise","astounding":"exceptionally surprising","stunning":"overwhelmingly surprising"}}],[{"prompt":"Introducing stricter environmental protections is a [very important] step towards preserving our natural habitats.","answer":"crucial","wrong":["vital","essential"],"allValid":true,"feedback":{"crucial":"decisively important","vital":"necessary for success","essential":"indispensable"}},{"prompt":"During the drought, the region faced a [very serious] water shortage.","answer":"critical","wrong":["severe","acute"],"allValid":true,"feedback":{"critical":"requiring urgent attention","severe":"extremely serious","acute":"intense and urgent"}},{"prompt":"Stretching beyond the horizon, the [very large] grasslands seemed endless.","answer":"vast","wrong":["immense","expansive"],"allValid":true,"feedback":{"vast":"extremely extensive","immense":"exceptionally large","expansive":"covering a wide area"}},{"prompt":"Once the spill reached the river, residents began to notice its [very harmful] consequences.","answer":"devastating","wrong":["destructive","disastrous"],"allValid":true,"feedback":{"devastating":"causing severe harm","destructive":"causing extensive damage","disastrous":"producing extremely damaging results"}},{"prompt":"To avoid unnecessary expenditure, the council rejected the [very expensive] proposal.","answer":"exorbitant","wrong":["prohibitive","overpriced"],"allValid":true,"feedback":{"exorbitant":"unreasonably costly","prohibitive":"too costly to proceed","overpriced":"costing far more than justified"}},{"prompt":"Comparing the two sets of results, researchers noticed a [very clear] difference.","answer":"stark","wrong":["pronounced","unmistakable"],"allValid":true,"feedback":{"stark":"sharply apparent","pronounced":"strongly noticeable","unmistakable":"impossible to overlook"}},{"prompt":"Because the supply of clean water was [very limited], residents had to ration it.","answer":"scarce","wrong":["meagre","minimal"],"allValid":true,"feedback":{"scarce":"available in insufficient quantities","meagre":"inadequately small","minimal":"extremely limited"}},{"prompt":"The [very difficult] expedition tested the team’s endurance.","answer":"arduous","wrong":["gruelling","formidable"],"allValid":true,"feedback":{"arduous":"requiring sustained effort","gruelling":"extremely exhausting","formidable":"exceptionally challenging"}},{"prompt":"Despite repeated attempts to justify the conclusion, the evidence remained [very weak].","answer":"flimsy","wrong":["tenuous","insubstantial"],"allValid":true,"feedback":{"flimsy":"lacking substance","tenuous":"having little strength","insubstantial":"lacking meaningful support"}},{"prompt":"Across the region, communities adopted this [very widespread] practice.","answer":"pervasive","wrong":["ubiquitous","extensive"],"allValid":true,"feedback":{"pervasive":"spreading throughout an area","ubiquitous":"found almost everywhere","extensive":"covering a broad range"}}],[{"prompt":"Accompanied by an unsettling soundtrack, the [very frightening] opening sequence establishes the film’s atmosphere.","answer":"terrifying","wrong":["horrifying","petrifying"],"allValid":true,"feedback":{"terrifying":"causing intense fear","horrifying":"causing horror","petrifying":"causing extreme fright"}},{"prompt":"As the film reaches its emotional climax, the protagonist delivers a [very sad] farewell.","answer":"heartbreaking","wrong":["devastating","anguished"],"allValid":true,"feedback":{"heartbreaking":"causing profound sadness","devastating":"emotionally overwhelming","anguished":"expressing intense distress"}},{"prompt":"Challenging the film’s widespread acclaim, the reviewer offers [very harsh] criticism.","answer":"scathing","wrong":["caustic","withering"],"allValid":true,"feedback":{"scathing":"severely critical","caustic":"bitingly critical","withering":"expressing devastating criticism"}},{"prompt":"Rather than continuing the conversation, the character gives a [very short] reply.","answer":"terse","wrong":["curt","laconic"],"allValid":true,"feedback":{"terse":"brief and abrupt","curt":"rudely brief","laconic":"using very few words"}},{"prompt":"Carefully selected evidence supports the speaker’s [very strong] argument.","answer":"compelling","wrong":["persuasive","cogent"],"allValid":true,"feedback":{"compelling":"powerfully convincing","persuasive":"effective at convincing","cogent":"clear and logically convincing"}},{"prompt":"From the opening shot, [very strange] imagery disrupts the audience’s expectations.","answer":"bizarre","wrong":["surreal","outlandish"],"allValid":true,"feedback":{"bizarre":"extremely unusual","surreal":"strangely dreamlike","outlandish":"remarkably unconventional"}},{"prompt":"Although the narrator claims to be impartial, his hostility is [very clear].","answer":"unmistakable","wrong":["blatant","pronounced"],"allValid":true,"feedback":{"unmistakable":"impossible to misinterpret","blatant":"offensively obvious","pronounced":"strongly apparent"}},{"prompt":"To honour those who have died, the speaker delivers a [very moving] tribute.","answer":"poignant","wrong":["heart-rending","profound"],"allValid":true,"feedback":{"poignant":"deeply affecting","heart-rending":"causing profound sorrow","profound":"deeply meaningful"}},{"prompt":"Struggling to establish a timeline, viewers must interpret a [very confusing] sequence.","answer":"bewildering","wrong":["perplexing","disorienting"],"allValid":true,"feedback":{"bewildering":"causing extreme confusion","perplexing":"difficult to understand","disorienting":"disrupting a sense of order"}},{"prompt":"The [very brave] heroine confronts the danger despite her fear.","answer":"valiant","wrong":["heroic","intrepid"],"allValid":true,"feedback":{"valiant":"showing exceptional courage","heroic":"displaying remarkable bravery","intrepid":"undaunted by danger"}}],[{"prompt":"The author’s [very detailed] examination of institutional corruption exposes the complexities of systemic injustice.","answer":"meticulous","wrong":["exhaustive","comprehensive"],"allValid":true,"feedback":{"meticulous":"attentive to every detail","exhaustive":"covering every relevant aspect","comprehensive":"covering the subject extensively"}},{"prompt":"Despite its claim to objectivity, the editorial displays [very obvious] bias.","answer":"blatant","wrong":["flagrant","unmistakable"],"allValid":true,"feedback":{"blatant":"offensively obvious","flagrant":"conspicuously unacceptable","unmistakable":"impossible to misinterpret"}},{"prompt":"Publishing [very damaging] allegations, the newspaper undermines the institution’s public credibility.","answer":"devastating","wrong":["ruinous","destructive"],"allValid":true,"feedback":{"devastating":"causing severe harm","ruinous":"threatening destruction","destructive":"causing extensive damage"}},{"prompt":"To avoid revealing every detail of the confrontation, the narrator provides a [very brief] account.","answer":"terse","wrong":["laconic","abbreviated"],"allValid":true,"feedback":{"terse":"extremely concise","laconic":"using very few words","abbreviated":"shortened considerably"}},{"prompt":"Personal agency and social expectation share a [very complicated] relationship throughout the novel.","answer":"intricate","wrong":["convoluted","multifaceted"],"allValid":true,"feedback":{"intricate":"involving many interrelated elements","convoluted":"excessively complicated","multifaceted":"involving numerous aspects"}},{"prompt":"Consumed by resentment, the speaker delivers a [very bitter] condemnation.","answer":"vitriolic","wrong":["acrimonious","venomous"],"allValid":true,"feedback":{"vitriolic":"filled with bitter hostility","acrimonious":"marked by bitterness","venomous":"expressing intense malice"}},{"prompt":"Throughout the text, the [very widespread] influence of consumerism shapes the portrayal of identity.","answer":"pervasive","wrong":["ubiquitous","all-encompassing"],"allValid":true,"feedback":{"pervasive":"extending throughout","ubiquitous":"present almost everywhere","all-encompassing":"including virtually everything"}},{"prompt":"When considered alongside the opening stanza, the final image supports a [very convincing] interpretation.","answer":"compelling","wrong":["cogent","persuasive"],"allValid":true,"feedback":{"compelling":"powerfully persuasive","cogent":"logically convincing","persuasive":"effective at securing agreement"}},{"prompt":"Exploring grief through recurring motifs, the playwright offers a [very deep] examination of loss.","answer":"profound","wrong":["penetrating","searching"],"allValid":true,"feedback":{"profound":"showing great depth","penetrating":"reaching beneath the surface","searching":"examining with great thoroughness"}},{"prompt":"Readers must confront the consequences of collective indifference through the text’s [very disturbing] imagery.","answer":"harrowing","wrong":["distressing","horrifying"],"allValid":true,"feedback":{"harrowing":"causing intense distress","distressing":"causing intense emotional suffering","horrifying":"causing horror"}}]][level]})
 sets.push({tip:'Upgrade everyday vocabulary. Type any of the three contextually suitable alternatives and compare their meanings.',items:[[{"prompt":"Without a sound, the fox returned to its [home] beneath the tree.","answer":"den","wrong":["lair","shelter"],"allValid":true,"feedback":{"den":"an animal’s resting place","lair":"a hidden animal dwelling","shelter":"a protected place"}},{"prompt":"Carrying a basket of food, Lily began her [walk] through the forest.","answer":"stroll","wrong":["trek","journey"],"allValid":true,"feedback":{"stroll":"a leisurely walk","trek":"a long demanding walk","journey":"travel from one place to another"}},{"prompt":"When the bell rang, the children [went] towards the playground.","answer":"hurried","wrong":["rushed","darted"],"allValid":true,"feedback":{"hurried":"moved quickly","rushed":"moved with urgency","darted":"moved suddenly and quickly"}},{"prompt":"To keep the puppy warm, Mia found a [nice] blanket.","answer":"cosy","wrong":["soft","snug"],"allValid":true,"feedback":{"cosy":"comfortably warm","soft":"pleasant to touch","snug":"comfortably warm and close-fitting"}},{"prompt":"Delighted by the surprise, Noah gave his sister a [big] hug.","answer":"bearlike","wrong":["tight","warm"],"allValid":true,"feedback":{"bearlike":"resembling a bear hug","tight":"held firmly","warm":"showing affection"}},{"prompt":"Dad placed his [stuff] in the suitcase before leaving.","answer":"belongings","wrong":["possessions","clothes"],"allValid":true,"feedback":{"belongings":"personal possessions","possessions":"things someone owns","clothes":"garments worn on the body"}},{"prompt":"Outside the cottage stood a [little] shed.","answer":"tiny","wrong":["compact","miniature"],"allValid":true,"feedback":{"tiny":"very small","compact":"small and efficiently arranged","miniature":"smaller than usual"}},{"prompt":"Suddenly, a [bad] smell drifted from the bin.","answer":"foul","wrong":["putrid","nasty"],"allValid":true,"feedback":{"foul":"extremely unpleasant","putrid":"smelling of decay","nasty":"very unpleasant"}},{"prompt":"Although nervous, Ella gave a [good] performance.","answer":"wonderful","wrong":["impressive","excellent"],"allValid":true,"feedback":{"wonderful":"extremely pleasing","impressive":"deserving admiration","excellent":"of high quality"}},{"prompt":"Smiling at the visitors, Gran offered them a [nice] welcome.","answer":"warm","wrong":["cheerful","friendly"],"allValid":true,"feedback":{"warm":"friendly and affectionate","cheerful":"bright and happy","friendly":"kind and welcoming"}}],[{"prompt":"By introducing a school vegetable garden, students could develop some [good] habits.","answer":"healthy","wrong":["beneficial","productive"],"allValid":true,"feedback":{"healthy":"promoting wellbeing","beneficial":"producing advantages","productive":"leading to useful results"}},{"prompt":"When the tide receded, we discovered several [things] scattered along the beach.","answer":"objects","wrong":["items","treasures"],"allValid":true,"feedback":{"objects":"physical items","items":"individual articles","treasures":"objects considered valuable"}},{"prompt":"Examining the specimen [carefully], the scientist noticed unusual markings.","answer":"closely","wrong":["meticulously","thoroughly"],"allValid":true,"feedback":{"closely":"with close attention","meticulously":"with attention to detail","thoroughly":"completely and carefully"}},{"prompt":"To explain the results, the group prepared a [good] presentation.","answer":"informative","wrong":["engaging","effective"],"allValid":true,"feedback":{"informative":"providing useful information","engaging":"holding attention","effective":"achieving its purpose"}},{"prompt":"Beyond the dunes lay a [big] expanse of grassland.","answer":"vast","wrong":["immense","broad"],"allValid":true,"feedback":{"vast":"extremely extensive","immense":"exceptionally large","broad":"wide in extent"}},{"prompt":"Although the instructions were clear, Sam made a [bad] mistake.","answer":"serious","wrong":["costly","major"],"allValid":true,"feedback":{"serious":"having significant consequences","costly":"causing considerable loss","major":"important in scale"}},{"prompt":"Residents [got] supplies from the relief centre.","answer":"received","wrong":["obtained","collected"],"allValid":true,"feedback":{"received":"were given","obtained":"managed to get","collected":"picked up"}},{"prompt":"Surprised by the discovery, the class examined the [strange] fossil.","answer":"unusual","wrong":["peculiar","remarkable"],"allValid":true,"feedback":{"unusual":"not commonly seen","peculiar":"distinctively odd","remarkable":"worthy of attention"}},{"prompt":"After the storm, volunteers removed [stuff] from the flooded streets.","answer":"debris","wrong":["rubbish","wreckage"],"allValid":true,"feedback":{"debris":"scattered remains","rubbish":"discarded material","wreckage":"remains of damaged objects"}},{"prompt":"Quietly, the guide [walked] along the narrow track.","answer":"strolled","wrong":["proceeded","crept"],"allValid":true,"feedback":{"strolled":"walked leisurely","proceeded":"moved onwards","crept":"moved slowly and quietly"}}],[{"prompt":"When negotiations collapsed, the government faced a [bad] situation.","answer":"grave","wrong":["precarious","alarming"],"allValid":true,"feedback":{"grave":"extremely serious","precarious":"unstable or uncertain","alarming":"causing considerable concern"}},{"prompt":"Despite limited resources, the community developed a [good] solution.","answer":"practical","wrong":["effective","innovative"],"allValid":true,"feedback":{"practical":"suitable for real use","effective":"achieving its purpose","innovative":"using a new approach"}},{"prompt":"Examining the data, researchers noticed a [big] difference between the samples.","answer":"substantial","wrong":["marked","significant"],"allValid":true,"feedback":{"substantial":"considerable in size","marked":"clearly noticeable","significant":"important or considerable"}},{"prompt":"To protect native species, authorities introduced [new] measures.","answer":"additional","wrong":["revised","updated"],"allValid":true,"feedback":{"additional":"added to existing measures","revised":"changed from earlier versions","updated":"brought into line with current needs"}},{"prompt":"Residents expressed [doubt] about the proposed development.","answer":"scepticism","wrong":["uncertainty","reservations"],"allValid":true,"feedback":{"scepticism":"questioning whether claims are true","uncertainty":"lack of confidence","reservations":"concerns or qualifications"}},{"prompt":"Beyond the settlement lay [empty] land.","answer":"unoccupied","wrong":["undeveloped","vacant"],"allValid":true,"feedback":{"unoccupied":"not occupied","undeveloped":"not built upon","vacant":"not in use"}},{"prompt":"Although the evidence was limited, the witness gave a [good] account.","answer":"coherent","wrong":["credible","plausible"],"allValid":true,"feedback":{"coherent":"logically connected","credible":"worthy of belief","plausible":"appearing reasonable"}},{"prompt":"Concerned by the findings, scientists called for [more] research.","answer":"further","wrong":["additional","continued"],"allValid":true,"feedback":{"further":"additional in extent","additional":"extra","continued":"carried on over time"}},{"prompt":"Following the meeting, the committee [got] permission to proceed.","answer":"obtained","wrong":["received","secured"],"allValid":true,"feedback":{"obtained":"secured through effort","received":"was granted","secured":"successfully obtained"}},{"prompt":"Rapidly, the infection [spread] through the population.","answer":"circulated","wrong":["propagated","disseminated"],"allValid":true,"feedback":{"circulated":"moved among people","propagated":"increased and spread","disseminated":"spread widely"}}],[{"prompt":"Throughout the closing sequence, the director uses silence to create a [strange] atmosphere.","answer":"eerie","wrong":["unsettling","disquieting"],"allValid":true,"feedback":{"eerie":"uncomfortably mysterious","unsettling":"causing unease","disquieting":"causing apprehension"}},{"prompt":"Although the narrator appears trustworthy, his account contains [problems].","answer":"inconsistencies","wrong":["contradictions","discrepancies"],"allValid":true,"feedback":{"inconsistencies":"details that do not agree","contradictions":"mutually opposing claims","discrepancies":"differences between accounts"}},{"prompt":"Drawing on personal experience, the speaker presents a [good] argument.","answer":"compelling","wrong":["cogent","persuasive"],"allValid":true,"feedback":{"compelling":"powerfully convincing","cogent":"logically persuasive","persuasive":"effective at convincing"}},{"prompt":"To establish the setting, the director [shows] the abandoned town in a wide shot.","answer":"depicts","wrong":["presents","portrays"],"allValid":true,"feedback":{"depicts":"represents visually","presents":"brings before the audience","portrays":"represents in a particular way"}},{"prompt":"The protagonist’s [bad] decision changes the course of the narrative.","answer":"reckless","wrong":["ill-advised","misguided"],"allValid":true,"feedback":{"reckless":"disregarding danger","ill-advised":"showing poor judgement","misguided":"based on mistaken judgement"}},{"prompt":"Beneath the humour lies a [serious] criticism of social inequality.","answer":"substantial","wrong":["pointed","trenchant"],"allValid":true,"feedback":{"substantial":"considerable in importance","pointed":"direct and sharply focused","trenchant":"sharp and incisive"}},{"prompt":"When the final image appears, viewers notice a [big] contrast with the opening shot.","answer":"stark","wrong":["pronounced","striking"],"allValid":true,"feedback":{"stark":"sharply apparent","pronounced":"strongly noticeable","striking":"immediately attention-grabbing"}},{"prompt":"Frustrated by the accusation, the character responds [angrily].","answer":"furiously","wrong":["indignantly","bitterly"],"allValid":true,"feedback":{"furiously":"with intense anger","indignantly":"with anger at perceived injustice","bitterly":"with resentment"}},{"prompt":"Rather than resolving the conflict, the ending raises [more] questions.","answer":"further","wrong":["additional","new"],"allValid":true,"feedback":{"further":"additional","additional":"extra","new":"not previously raised"}},{"prompt":"Through recurring imagery, the poet [talks about] the passing of time.","answer":"explores","wrong":["considers","addresses"],"allValid":true,"feedback":{"explores":"examines in depth","considers":"reflects upon","addresses":"deals with"}}],[{"prompt":"Rather than offering a simplistic explanation, the author [looks at] the complexities of human motivation.","answer":"examines","wrong":["explores","investigates"],"allValid":true,"feedback":{"examines":"studies closely","explores":"investigates in depth","investigates":"examines systematically"}},{"prompt":"Beneath the speaker’s apparent confidence lies a [deep] uncertainty about his identity.","answer":"profound","wrong":["fundamental","deep-seated"],"allValid":true,"feedback":{"profound":"of great emotional depth","fundamental":"affecting the underlying basis","deep-seated":"firmly established"}},{"prompt":"By juxtaposing contrasting perspectives, the novel [shows] the limitations of individual judgement.","answer":"illuminates","wrong":["reveals","demonstrates"],"allValid":true,"feedback":{"illuminates":"makes clearer","reveals":"brings to light","demonstrates":"makes evident"}},{"prompt":"To challenge prevailing assumptions, the essay presents a [good] argument.","answer":"cogent","wrong":["compelling","incisive"],"allValid":true,"feedback":{"cogent":"logically convincing","compelling":"powerfully persuasive","incisive":"clear and sharply analytical"}},{"prompt":"The narrator’s [bad] treatment of dissenting voices exposes his prejudice.","answer":"dismissive","wrong":["derogatory","contemptuous"],"allValid":true,"feedback":{"dismissive":"showing disregard","derogatory":"expressing disrespect","contemptuous":"showing scorn"}},{"prompt":"When considered alongside the opening stanza, the final image acquires [new] significance.","answer":"additional","wrong":["renewed","fresh"],"allValid":true,"feedback":{"additional":"added to existing meaning","renewed":"restored or revived","fresh":"newly perceived"}},{"prompt":"Questioning the dominant ideology, the playwright [talks about] the relationship between power and identity.","answer":"interrogates","wrong":["explores","examines"],"allValid":true,"feedback":{"interrogates":"examines critically","explores":"investigates in depth","examines":"studies closely"}},{"prompt":"Although the text appears straightforward, its [main] concerns resist easy interpretation.","answer":"central","wrong":["principal","primary"],"allValid":true,"feedback":{"central":"at the heart of the work","principal":"most important","primary":"of foremost importance"}},{"prompt":"Throughout the memoir, the author [gets] a clearer understanding of her cultural identity.","answer":"gains","wrong":["develops","acquires"],"allValid":true,"feedback":{"gains":"comes to possess","develops":"builds gradually","acquires":"comes to obtain"}},{"prompt":"Gradually, the protagonist’s [view] of justice changes.","answer":"conception","wrong":["perception","understanding"],"allValid":true,"feedback":{"conception":"understanding of an idea","perception":"way of interpreting","understanding":"grasp of meaning"}}]][level]})
 function identify(tip,task,data){
  unit(tip,data,(r,i,rows)=>{
   const k=senior?2:0, [text,a]=r.slice(k), labels=[...new Set(rows.map(x=>x[k+1]))].filter(x=>x!==a)
   const prompt=task+' · '+text
   if(level===2||level===4)return type(prompt,({anaphora:'anaphora/repetition',hearing:'hearing/sound',sight:'sight/vision',manner:'manner/adverb of manner',imperative:'imperative/command',possibility:'possibility/probability'})[a]||a,'Terms · '+[...new Set(rows.map(x=>x[k+1]))].join(' / '))
   const j=(i+level)%labels.length
   return select(prompt,a,labels[j],labels[(j+1)%labels.length])
  })
 }
 identify('Look for the strongest sensory clue.','Which sense dominates?',`
The bell clanged.|hearing|A siren drowns the closing line.|hearing
Salt stung my tongue with its sharp flavour.|taste|The bitter aftertaste of burnt coffee lingers.|taste
The rope felt rough.|touch|A woollen collar scratches his neck.|touch
Smoke smelt of burnt toast.|smell|The narrator recalls the scent of eucalyptus.|smell
Sunlight flashed on the lake.|sight|Neon letters flicker across the screen.|sight
A sweet scent rose from the flowers.|smell|The stench of petrol fills the opening stanza.|smell
The ice felt slippery.|touch|The memoir describes the sting of icy rain.|touch
The peach tasted sweet.|taste|She tastes the metallic tang of blood.|taste
A branch snapped with a crack.|hearing|The soundtrack fades to a low hum.|hearing
A silver stripe crossed the rock.|sight|A thin line of gold divides the frame.|sight`)
 function pairSet(tip,task,data,choice=false){
  unit(tip,data,(r,i,rows)=>{
   const [text,a,b]=r.slice(senior?3:0)
   const prompt=task+' · '+text
   if(choice||level===0||level===3)return select(prompt,a,b)
   return type(prompt,a,level===1?[a,b].sort().join(' or '):'Target · '+a[0].toUpperCase()+' · '+a.length+' letters')
  })
 }
 pairSet('Check the meaning as well as the sound.','Choose or type the correct word',`
The boat raised its __.|sail|sale|The speaker cites a moral __.|principle|principal
Can you __ the drum?|hear|here|The final scene has a lasting __.|effect|affect
The bird spread __ wings.|its|it’s|The reviewer paid the cast a __.|compliment|complement
They packed __ bags.|their|there|The red scarf will __ the green coat.|complement|compliment
The team __ the match.|won|one|The actor remained __ during the scene.|stationary|stationery
A bee landed on the __.|flower|flour|The poet makes an __ to an ancient myth.|allusion|illusion
We ate a ripe __.|pear|pair|The audience must __ the motive from clues.|infer|imply
The horse has a long __.|tail|tale|The novelist uses the storm to __ danger.|imply|infer
The __ rose over the hills.|sun|son|The camera creates the __ of depth.|illusion|allusion
Please __ your name.|write|right|The critic offers practical __.|advice|advise`)
 const scenes=lines(`
Ava|vaulted the gate|sprinted down the path|dived into the river|the river|the current
Leo|lifted the lid|peered into the box|pulled out a letter|the box|the letter
Zoe|grabbed the hose|turned on the tap|sprayed the flames|the garden|the fire
Finn|slipped past the guard|crossed the yard|climbed the wall|the prison|the guard
Mia|tied her laces|stepped onto the track|waved to the crowd|the stadium|the race
Sam|raised the sail|gripped the tiller|steered towards shore|the bay|the storm
Ella|lit a match|held it to the wick|shielded the flame|the cabin|the wind
Ben|opened the case|lifted the violin|tightened the strings|the concert hall|the audition
Isla|unrolled the map|traced the route|marked the campsite|the forest|the journey
Noah|caught the ball|dodged a defender|scored the winning try|the field|the final`)
 unit('One subject performs four actions. Begin with an ING phrase and give each past-tense verb its own short phrase.',`
Taking a deep breath|Opening with a close-up|the director|isolated the child|blurred the crowd|emphasised her loneliness
Kneeling beside the chest|Drawing on a diary|the biographer|recreated the journey|traced the route|challenged the official account
Hearing a shout|Addressing the assembly|the speaker|quoted a student|described the problem|proposed a solution
Waiting for dusk|Revisiting the prison scene|the critic|examined the lighting|identified a motif|questioned the ending
Ignoring the noise|Reviewing the film|the columnist|praised the cast|criticised the script|recommended the soundtrack
Watching the clouds|Contrasting two poems|the student|compared the imagery|examined the rhythm|identified a shared theme
Cupping her hand|Building suspense|the editor|shortened the shots|removed the music|cut to black
Preparing for the recital|Introducing the villain|the novelist|described his limp|concealed his name|hinted at his past
Planning the hike|Speaking about online safety|the presenter|shared a story|challenged a myth|offered practical advice
Breaking through a gap|Concluding the debate|the captain|summarised the evidence|answered an objection|urged a vote`,([intro],i,rows)=>{
   const open=senior?rows[i][1]:intro
   const parts=senior?rows[i].slice(2):scenes[i]
   const [who,x,y,z]=parts
   const v=z.split(' ')[0],tail=z.slice(v.length)
   const q=open+', '+who+' '+x+', '+y+' and __'+tail+'.'
   const root=(senior?'emphasise challenge propose question recommend identify cut offer hint urge':'dive pull spray climb wave steer shield tighten mark score').split(' ')[i]
   if(level===0||level===3){
    return select(q,v,root===v?'cutting':root,root+'s')
   }
   if(level===4)return type('Complete the fourth action · '+q.replace('__'+tail,'__'),z,'Use '+root+' in the past tense with these words · '+tail.trim().split(' ').reverse().join(' / '))
   if(level===2)return type('Rebuild the last action · '+q.replace('__'+tail,'__'),z,'Reorder · '+z.split(' ').reverse().join(' / '))
   return type(q,v,'Use the past tense of '+root)
 })
 function buildPhrase(tip,task,data){
  unit(tip,data,(r,i)=>{
   const [text,a]=r.slice(senior?2:0)
   const parts=a.split(' '),n=level===0||level===3?1:level===1?2:parts.length
   const target=parts.slice(-n).join(' '),lead=parts.slice(0,-n).join(' ')
   const result=type(task+' · '+text.replace('__',(lead?lead+' ':'')+'__'),target,level===2&&parts.length===2?'Unscramble · '+parts.map(jumble).join(' / '):n===1?'Letters · '+jumble(target):'Reorder · '+parts.slice(-n).reverse().join(' / '))
   if(target.includes(' and ')){
    const parts=target.replace(/^An? /,'').split(' and ')
    result.also.push((/^[aeiou]/i.test(parts[1])?'An ':'A ')+parts[1]+' and '+parts[0])
   }
   return result
  })
 }
 buildPhrase('Use three parallel adjective and noun groups. Each adds a different detail.','Complete the third group',`
With its steep cliffs, narrow trails and __, the island tested us.|hidden caves|The film uses harsh lighting, abrupt cuts and __ to unsettle us.|distorted voices
The dog had muddy paws, floppy ears and __.|a crooked tail|The poet evokes loss through empty rooms, faded photographs and __.|unanswered letters
We found smooth stones, broken shells and __.|tiny crabs|Her talk combines personal stories, local evidence and __.|practical advice
The robot had flashing lights, metal arms and __.|rubber wheels|The villain speaks in clipped phrases, veiled threats and __.|cold commands
The forest hid tangled roots, deep pools and __.|thorny vines|The memoir contrasts crowded streets, silent homes and __.|deserted schools
The storm brought heavy rain, fierce winds and __.|huge waves|The campaign relies on bold slogans, vivid images and __.|direct appeals
Our tent had torn seams, bent poles and __.|missing pegs|The play features mistaken identities, secret meetings and __.|comic reversals
The lizard had sharp claws, scaly skin and __.|a pointed head|The shot reveals peeling paint, cracked tiles and __.|rusted pipes
The ship carried fresh fruit, clean water and __.|medical supplies|The review praises subtle acting, inventive staging and __.|precise timing
The park had tall trees, winding paths and __.|shady benches|The article attacks unfair rules, rising fees and __.|limited access`)
 pairSet('Who adds information about people. Which adds detail about things. Where introduces a location clause.','Complete the clause',`
My aunt, __ works at sea, waved.|who|where|The narrator, __ conceals her past, misleads us.|who|which
The dam, __ was full, overflowed.|which|who|The motif, __ recurs in every chapter, suggests grief.|which|where
The cave, __ bats sleep, was dark.|where|which|The theatre, __ the play premiered, has closed.|where|who
Kai, __ won the race, smiled.|who|which|The director, __ also wrote the script, chose silence.|who|where
The kite, __ was torn, fell.|which|where|The speech, __ opens with a joke, shifts in tone.|which|who
The library, __ we met, was quiet.|where|who|The village, __ the story begins, represents safety.|where|which
My coach, __ lives nearby, arrived.|who|where|The poet, __ addresses her younger self, expresses regret.|who|which
The telescope, __ cost little, worked well.|which|who|The letter, __ remains unopened, symbolises fear.|which|where
The beach, __ turtles nest, is protected.|where|which|The courtroom, __ truth is contested, dominates the film.|where|who
The twins, __ love music, sang.|who|which|The witnesses, __ disagree about the ending, complicate the plot.|who|where`)
 pairSet('Read both endings. Test which one makes sense in the situation.','Complete the thought',`
The child hid under the bed, __.|for fear of being seen|to get a better view of the stars|The speaker summarises the opposing case, __.|before explaining its flaws|without mentioning the other side
The creek burst its banks, __.|flooding the lower fields|leaving the riverbed bone dry|The novelist withholds the name, __.|leaving the stranger unidentified|revealing the stranger’s identity at once
We carried extra water, __.|in case the well was dry|to make our packs lighter|The editor removes all dialogue, __.|forcing us to interpret gestures|allowing the actors’ words to dominate
The owl flew silently, __.|hoping to surprise its prey|alerting every mouse with its loud calls|The poet repeats the final line, __.|giving it greater emphasis|ensuring it is heard only once
The runners finished, __.|despite the heat|without reaching the finish line|The speaker cites a local example, __.|bringing the issue closer to home|avoiding any reference to this community
Mum wrapped the glass in cloth, __.|to protect it from knocks|to let it rattle against the plates|The camera pulls back from the face, __.|revealing the surrounding crowd|excluding everything except the eyes
The band stopped playing, __.|allowing us to hear the rain|keeping the tune going without a break|The critic quotes both versions, __.|inviting direct comparison|concealing the wording of each
We took the long route, __.|avoiding the flooded bridge|because it was the shortest route|The memoir opens at the funeral, __.|before returning to the narrator’s childhood|saving the first mention of death for the last page
The team trained indoors, __.|sheltering from the hail|to feel the rain on their faces|The author writes in the first person, __.|giving us access to the narrator’s thoughts|removing the narrator’s voice entirely
The duck tucked its head under its wing, __.|settling down to sleep|stretching its neck towards the sky|The presenter ends with a question, __.|leaving the audience to reflect|ending on a firm statement instead`,true)
 unit('Balance the two hands. Pairing an object with an emotion can reveal an inner conflict.',`
a vintage compass|a flickering lantern|entered the cave|a wedding invitation|twenty years of regret|estrangement
a bucket|a plastic spade|dug beside the sea|a medal|the guilt of surviving|the cost of victory
a paintbrush|a wooden palette|faced the canvas|a scholarship letter|the fear of leaving home|ambivalence about success
a fishing rod|a small net|approached the jetty|a passport|a longing for home|displacement
a whisk|a mixing bowl|began making pancakes|a resignation letter|a sudden sense of freedom|release
a notebook|a sharp pencil|sketched the view|a school report|the weight of family expectations|pressure to succeed
a hammer|a brass nail|fixed the loose board|a house key|the ache of losing a parent|bereavement
a map|a return ticket|boarded the ferry|a train ticket|the thrill of independence|new autonomy
a watering can|a young seedling|knelt by the garden bed|a written apology|a lingering resentment|unfinished conflict
a microphone|a cue card|addressed the crowd|a petition|the hopes of a neighbourhood|collective responsibility`,([a,b,end,c,d,theme],i,rows)=>{
  const name=scenes[i][0]
  if(level<2)return select('With '+a+' in one hand and __ in the other, '+name+' '+end+'.',b,rows[(i+2)%10][1],rows[(i+5)%10][1])
  const sentence='With '+c+' in one hand and __ in the other, '+name+' paused.'
  return select((level===2?'Give the second hand an abstract idea':'Which pairing conveys '+theme+'?')+' · '+sentence,d,level===2?b:rows[(i+3)%10][4],level===4?rows[(i+7)%10][4]:rows[(i+1)%10][1])
 })
 buildPhrase('Introduce two roles belonging to one person. Put a comma before the name.','Rebuild the opening',`
__, Mia led the hike.|A guide and climber|__, Ava wrote the score.|A composer and pianist
__, Ben fixed the gate.|A builder and carpenter|__, Leo adapted the novel.|A director and screenwriter
__, Zoe rescued the bird.|A vet and volunteer|__, Zoe challenged the verdict.|A journalist and campaigner
__, Finn coached the team.|A teacher and athlete|__, Finn examined the manuscript.|A historian and critic
__, Isla baked the cake.|A chef and baker|__, Mia defended the library.|A novelist and librarian
__, Sam repaired the engine.|A pilot and mechanic|__, Sam translated the poem.|A linguist and poet
__, Ella painted the mural.|A designer and artist|__, Ella performed the monologue.|A playwright and actor
__, Kai planted the orchard.|A gardener and farmer|__, Ben shaped the documentary.|A producer and editor
__, Anna taught us chords.|A singer and guitarist|__, Isla discussed media bias.|A broadcaster and researcher
__, Noah steered the ship.|A sailor and navigator|__, Noah introduced the anthology.|A publisher and essayist`)
 pairSet('The words between the dashes unpack the noun group immediately before them. Remove the insertion to check the sentence.','Choose the details that belong between the dashes',`
Every sound — __ — ceased.|the chatter, the tapping, the scraping of chairs|the desks, the books, the empty bags|The soundscape — __ — creates unease.|a ticking clock and a distant siren|a tilted frame and a grey sky
The contents of my bag — __ — spilled out.|a book and two pencils|a zip and two straps|The props — __ — suggest poverty.|a chipped cup and a torn blanket|a long pause and a whispered line
The two colours — __ — faded.|red and blue|silk and cotton|The camera movements — __ — disorient us.|a sudden tilt and a rapid pan|a scream and a slammed door
The tools — __ — lay nearby.|a saw and a drill|a beam and a plank|The rhetorical devices — __ — rally the crowd.|direct address and repetition|lighting and costume
The two smells — __ — mixed.|fresh bread and burnt sugar|bells and whistles|The repeated images — __ — signal decay.|rotting fruit and rusted gates|two rising notes and a drumbeat
The birds — __ — scattered.|finches and parrots|cats and dogs|The two narrators — __ — disagree.|the daughter and her father|the opening and closing chapters
The ingredients — __ — were ready.|flour, eggs and milk|bowls, spoons and forks|The structural choices — __ — disrupt chronology.|flashbacks and a jump forward in time|red costumes and pale walls
The planets — __ — came into view.|Mars and Venus|the Sun and the Moon|The sources — __ — lend authority.|a diary and a signed statement|a joke and a rhetorical question
The passengers — __ — waved.|two children and their father|the wheels and the engine|The colour palette — __ — evokes winter.|slate grey and icy blue|woollen coats and bare trees
The shapes — __ — filled the page.|circles and squares|ink and chalk|The gestures — __ — reveal anxiety.|clenched fists and a twitching thumb|a sigh and a broken sentence`,true)
 pairSet('Read the entire opening phrase. Choose a main clause that respects its meaning.','Finish this PREP start',`
Despite the heavy rain, __.|the match went ahead|the rain forced a cancellation|Despite the speaker’s calm tone, __.|her shaking hands betray alarm|her steady breathing confirms her calm
Without a moment’s hesitation, __.|Kai jumped in|Kai debated his options for an hour|Without a single spoken word, __.|the actor conveys grief through posture|the actor delivers a long speech
Instead of walking home, __.|we caught the bus|we went home on foot|Instead of resolving the conflict, __.|the ending raises another question|the ending settles every dispute
Under the surface of the lake, __.|fish darted among reeds|birds soared above the clouds|Beneath the cheerful dialogue, __.|a bitter rivalry simmers|the subtitles appear above the screen
Before the whistle blew, __.|the runners waited for the signal|the runners celebrated hearing it|Before revealing the culprit, __.|the author plants a misleading clue|the author describes the aftermath of that revelation
With only a minute left, __.|I rushed to finish|I had hours to spare|With no evidence to support his claim, __.|the speaker relies on emotion|the speaker cites three supporting trials
Against all expectations, __.|the weakest team won|the result matched every prediction|Against a backdrop of public distrust, __.|the speech calls for restored confidence|the speaker addresses a society of complete trust
During the blackout, __.|we lit candles|the power never failed|Throughout the silent sequence, __.|facial expressions carry the story|dialogue dominates the soundtrack
Beyond the last house, __.|the fields stretched for miles|we were still inside that house|Beyond its literal meaning, __.|the locked door suggests exclusion|the door is discussed solely as a door
In spite of the steep climb, __.|we reached the summit easily|the slope made climbing difficult|In contrast to the hopeful opening, __.|the final stanza offers no comfort|the ending echoes the same optimism`,true)
 pairSet('A WHERE start locates the action. Match the spatial clue.','Complete the location',`
Below · __ the bridge, a platypus surfaced.|Beneath|Above|At the outer limit · __ the edge of the frame, a hand appears.|At|Throughout
Higher · __ the canopy, an eagle soared.|Above|Under|Behind the actors · In the __, soldiers march.|background|foreground
Within · __ the tent, we slept.|Inside|Outside|Closest to the lens · In the __, a glass shatters.|foreground|distance
On the far side · __ the fence, sheep grazed.|Beyond|Inside|Under the title · __ the headline, a photograph dominates the page.|Beneath|Above
Next to · __ the creek, a gum tree grew.|Beside|Across|Between two lines of verse · In the __ between stanzas, the reader pauses.|gap|margin
At the back · __ the shed, a dog barked.|Behind|Before|In the middle · At the __ of the composition, a child stands alone.|centre|edge
Surrounded by · __ the reeds, a frog hid.|Among|Above|At the side of the page · In the __, a note contradicts the text.|margin|centre
Under · __ the soil, roots spread.|Below|Above|Outside the visible shot · __ the frame, a voice calls.|Beyond|Within
Opposite bank · __ the river, a campfire glowed.|Across|Under|High on the set · __ the stage, a clock hangs.|Above|Beneath
In the space separating two · __ the flags, we swam.|Between|Beyond|Separating two portraits · __ the faces, a black line divides the image.|Between|Outside`)
 pairSet('A WHEN start establishes sequence, duration or simultaneity.','Match the time clue',`
Earlier · __ the race began, we stretched.|Before|After|Earlier · __ the title appears, a voice breaks the silence.|Before|After
Later · __ the storm passed, we emerged.|After|Before|Later · __ the credits roll, a final joke appears.|After|Before
At the same time · __ the band played, we danced.|While|Once|Simultaneous · __ the crowd cheers, the camera follows a lone protester.|While|After
Up to that point · __ the rain stopped, we stayed indoors.|Until|After|Up to that moment · __ the truth emerges, we trust the narrator.|Until|Once
Every time · __ the bell rang, the dog barked.|Whenever|Before|Repeated cue · __ the motif returns, the tempo changes.|Whenever|Until
During the event · __ the concert, I sang.|During|After|Within the scene · __ the debate, the host interrupts twice.|During|Before
At once · As __ as it opened, we rushed in.|soon|late|Immediate response · As __ as the music stops, the audience laughs.|soon|late
First light · At __, the birds woke.|dawn|dusk|At the start · In the __ scene, the hero arrives.|opening|final
End of day · At __, the bats emerged.|dusk|noon|Last · In the __ paragraph, the essay returns to its opening claim.|final|first
Whole period · __ the night, the wind howled.|Throughout|Before|Entire duration · __ the speech, the speaker maintains eye contact.|Throughout|After`)
 pairSet('Separate the cause of an action from its purpose.','Complete the WHY start',`
Cause · __ of the heat, our lesson moved indoors.|Because|Instead|Purpose · __ expose the contradiction, the critic quotes both lines.|To|Despite
Purpose · __ keep dry, we wore coats.|To|By|Cause · __ of the tight framing, we cannot see the threat.|Because|Instead
Cause · __ to a power cut, the lights went out.|Due|Prior|Cause · __ to the lack of dialogue, gesture becomes vital.|Due|Prior
Cause · __ to strong winds, the ferry stayed in port.|Owing|According|Purpose · In __ to build trust, she admits a mistake.|order|response
Purpose · In __ to escape, the mouse squeezed through a gap.|order|response|Cause · __ the narrator lies, readers doubt his account.|Because|Although
Fear · For __ of waking Dad, we crept upstairs.|fear|joy|Avoidance · For __ of alienating listeners, he avoids jargon.|fear|love
Cause · __ the path was blocked, we turned back.|Because|Although|Cause · __ by criticism, the writer revised the ending.|Prompted|Unmoved
Purpose · __ find food, the birds flew inland.|To|Despite|Motive · __ to win support, the speaker makes a concession.|Hoping|Refusing
Motive · __ to win, Ella practised daily.|Hoping|Refusing|Cause · __ to public pressure, the editor published a correction.|Responding|Indifferent
Cause · __ by hunger, the fox hunted.|Driven|Unaffected|Purpose · To __ attention to poverty, the poet describes an empty plate.|draw|divert`)
 unit('Make the opening action belong to the subject after the comma.','grip|the rope, Ava climbed higher.|frame|the child alone, the director emphasises isolation.\nrun|up the hill, Leo lost a shoe.|contrast|two accounts, the writer exposes bias.\nwrite|in her diary, Zoe recalled the trip.|use|direct address, the speaker involves us.\nswim|across the pool, Finn spotted a coin.|repeat|the refrain, the poet builds urgency.\ncarry|the basket, Mia walked home.|trace|the motif, the critic reveals a pattern.\ntie|a knot, Sam secured the boat.|cut|between scenes, the editor builds tension.\nhide|under the table, Ella held her breath.|challenge|the stereotype, the author gives the outsider a voice.\nskip|along the path, Ben hummed a tune.|begin|with a question, the host invites debate.\nmeasure|the sides, Isla calculated the perimeter.|weave|memories into the plot, the novelist disrupts time.\ndig|in the sand, Noah uncovered a shell.|draw|on experience, the presenter establishes authority.',(r,i)=>{
  const [v,tail]=r.slice(senior?2:0)
  const ing=({tie:'tying',grip:'gripping',run:'running',swim:'swimming',skip:'skipping',dig:'digging',cut:'cutting',begin:'beginning'})[v]||v.replace(/e$/,'')+'ing'
  return type('Change '+v+' to an ING start · __ '+tail,cap(ing))
 })
 pairSet('Use the evidence after the comma to infer the emotion.','Choose the feeling',`
__ by the result, Ava jumped for joy.|Delighted|Disappointed|__ by the verdict, the narrator describes a wave of relief.|Reassured|Appalled
__ by the roar, Leo hid beneath the seat.|Terrified|Amused|__ by the betrayal, the heroine vows revenge.|Incensed|Grateful
__ by the long wait, Zoe yawned.|Bored|Thrilled|__ by the crowd’s silence, the speaker nervously checks her notes.|Unsettled|Emboldened
__ by the gift, Finn thanked his aunt warmly.|Touched|Offended|__ by the apology, the speaker softens her criticism.|Mollified|Provoked
__ by her mistake, Mia blushed.|Embarrassed|Proud|__ by the praise, the performer bows with a grin.|Elated|Mortified
__ by the puzzle, Sam asked for help.|Confused|Amused|__ by the conflicting evidence, the detective admits uncertainty.|Perplexed|Convinced
__ by the joke, Ella giggled.|Amused|Annoyed|__ by the injustice, the columnist demands reform.|Outraged|Content
__ by the news, Ben sighed with relief.|Reassured|Horrified|__ by the promise of change, the poet imagines a brighter future.|Encouraged|Disillusioned
__ by the loss, Isla sobbed.|Devastated|Excited|__ by repeated failures, the narrator abandons hope.|Disheartened|Inspired
__ by the trophy, Noah beamed.|Thrilled|Ashamed|__ by the memory, the speaker struggles to hold back tears of grief.|Distressed|Exhilarated`,true)
 identify('Look at the opening words. Ask whether they compare, describe manner or express uncertainty.','Classify the opening',`
Like a rocket, he shot away.|simile|Like a mirror, the second stanza reflects the first.|simile
Silently, the owl landed.|manner|Deliberately, the author obscures the date.|manner
Perhaps the dog escaped.|possibility|Perhaps the final scene is a dream.|possibility
Bang! The lid flew off.|sound|Click! The microphone cuts out.|sound
Carefully, we lifted the glass.|manner|Gradually, the narrator reveals his motive.|manner
Like a ribbon, the river twisted.|simile|Like a verdict, the final word hangs in the air.|simile
Maybe we will win.|possibility|Possibly, the speaker doubts her own claim.|possibility
Crash! A vase fell.|sound|Tick. The film opens on a clock.|sound
Boldly, Ava stepped forward.|manner|Quietly, the actor signals her refusal.|manner
Like an arrow, the bird flew.|simile|Like a refrain, the question keeps returning.|simile`)
 function edit(tip,task,data){
  unit(tip,data,(r,i)=>{
   const [q,a]=r.slice(senior?2:0)
   return type(task+' · '+q,a,level===0||level===3?'Starts with '+a[0].toUpperCase():'')
  })
 }
 edit('Find the main action hidden in a string of small words. Keep the tense.','Replace the brackets with one verb',`
We [had a look at] the map.|examined/studied/checked/inspected|The reviewer [makes a distinction between] the two voices.|distinguishes/differentiates
Mia [gave a loud shout] for help.|shouted/yelled|The speaker [makes an appeal] to parents.|appeals
The class [had a discussion about] recycling.|discussed/debated|The critic [offers an explanation of] the ending.|explains/interprets
I [made a decision] to stay.|decided/chose|The author [makes use of] irony.|uses/employs
Sam [gave a smile] as his friend arrived.|smiled/grinned|The essay [gives a description of] the setting.|describes
Our team [got a win] at home.|won|The presenter [makes a recommendation for] shorter lessons.|recommends
The dog [gave a bark] at the cat.|barked|The film [provides a depiction of] rural life.|depicts/portrays
My brother [took a nap] after lunch.|napped/slept|The director [makes a choice] to omit dialogue.|chooses/decides
I [gave a nod] to the coach.|nodded|The poet [gives an indication of] her doubt.|indicates/signals/reveals
The coach [gave a warning to] us about the heat.|warned|The narrator [makes a confession] at the end.|confesses`)
 edit('Remove one redundant word. Keep the specific information.','Type the word to delete',`
We returned back to camp.|back|The final conclusion restates the thesis.|final
The two friends met together at the park.|together|The critic repeats the claim again.|again
We climbed up to the summit.|up|The film combines two timelines together.|together
The two boats were both identical.|both|The speaker predicts future problems ahead.|ahead/future
A tiny little ant crossed the path.|little/tiny|The narrator recalls a past memory.|previous
The pond was completely frozen solid.|completely|The two speakers collaborate together.|together
I saw it with my own eyes.|own|The novel opens with an initial description of home.|initial
The gift was a free bonus.|free|The author combines both accounts together.|together
Please repeat that again.|again|The writer merges both scenes together.|together
We gathered together at the gate.|together|The title hints at a possible potential threat.|possible/potential`)
 edit('Keep the full meaning in fewer words.','Replace the brackets with one word',`
[At this moment], the gate is closed.|Now/Currently/Presently|[In spite of] the silence, tension grows.|Despite
We left [prior to] lunch.|before|[In the event that] the narrator lies, the ending changes.|If
He stayed [for the reason that] it rained.|because/as/since|The speaker pauses [in order to] build suspense.|to
[In the end], the team won.|Finally/Ultimately/Eventually|The article focuses [for the most part] on prejudice.|mainly/primarily/largely
She ran [in the direction of] home.|towards/toward|[On the whole], the case is convincing.|Overall/Generally
The park is [in close proximity to] school.|near/beside|The characters [are in agreement] about the verdict.|agree
We waited [for a short time].|briefly|The motif occurs [on numerous occasions].|repeatedly/often/frequently
He visits [every single day].|daily|The film is [without a doubt] ambitious.|undoubtedly/unquestionably/certainly
[After a while], the tide turned.|Eventually/Later|The contrast is [of great importance].|important/significant/crucial
The birds sang [at the same time].|together/simultaneously|The closing scene [brings to an end] the feud.|ends/resolves/concludes`)
 identify('A simile makes an explicit comparison. A metaphor identifies one thing as another. Personification gives something human behaviour.','Name the main device',`
The moon was a silver coin.|metaphor|The speech calls silence a prison.|metaphor
The wind begged to come inside.|personification|The city refuses to forgive its children.|personification
The pond shone like a mirror.|simile|His testimony unravels like a thread.|simile
I waited a million years for lunch.|hyperbole|A billion objections sprang to mind in a second.|hyperbole
Six slippery seals slid south.|alliteration|Power protects privileged people.|alliteration
The stars winked at me.|personification|History knocks politely at the door.|personification
Her voice was as soft as silk.|simile|The cut lands like a slap.|simile
My room is a jungle.|metaphor|Her argument is a house of cards.|metaphor
I could eat a mountain of toast.|hyperbole|The audience could hear his heart from another continent.|hyperbole
Busy bees buzzed by.|alliteration|Five friends face failure.|alliteration`)
 identify('Identify the main job of this sentence in its passage.','Name the sentence type',`
Zoe slammed the gate.|action|The protagonist tears the letter in half.|action
What if he had missed the bus? Ben wondered.|thinking|Was the confession genuine? she wondered.|thinking
Leah felt lonely.|feeling|The witness felt ashamed of his silence.|feeling
The boat had a red sail.|description|The apartment has a single window facing a brick wall.|description
“Come inside,” called Dad.|dialogue|“We never agreed to this,” the mayor replies.|dialogue
The dog dug a hole.|action|She crosses the stage and locks the door.|action
Maybe the key was upstairs, I thought.|thinking|He considered whether the audience believed him.|thinking
I felt proud of my team.|feeling|The narrator feels relief at the news.|feeling
Her boots were shiny and black.|description|A faded photograph hangs above the empty fireplace.|description
“Is it safe?” asked Leo.|dialogue|“Tell them what you saw,” she whispers.|dialogue`)
 pairSet('Look for a gesture or action that lets the reader infer a feeling.','Choose the detail that shows the feeling',`
Fear · __|His hands shook as he turned the key.|He felt afraid of the dark.|Concealed grief · __|She folded his coat, then buried her face in it.|She told us how devastated she was.
Embarrassment · __|Her cheeks burned as the class turned towards her.|She was embarrassed by the mistake.|Resentment · __|He clapped twice, eyes fixed on the prize he had lost.|He resented the winner.
Impatience · __|He checked the clock for the fifth time.|He felt very impatient.|Anxiety · __|She had rubbed the ink from the edge of her cue card.|She was anxious about speaking.
Relief · __|Her shoulders dropped when she saw the missing dog.|She was relieved to find the dog.|Alienation · __|At lunch he laid his bag on the empty chair opposite.|He felt alienated from the class.
Anger · __|His fists tightened beneath the desk.|He was furious.|Guilt · __|He flinched each time the missing money was mentioned.|He was guilty and unhappy.
Joy · __|She skipped all the way home, singing.|She was extremely happy.|Defiance · __|Ordered to sit, she pulled up a second chair and stood on it.|She felt defiant.
Sadness · __|A tear rolled down his cheek.|He felt sad.|Hesitation · __|Her thumb hovered over Send until the screen went dark.|She was uncertain.
Excitement · __|He bounced on his toes as the gates opened.|He was excited.|Shame · __|He turned the newspaper face down when his daughter entered.|He was ashamed of the headline.
Nervousness · __|She twisted her sleeve before taking the stage.|She felt nervous.|Distrust · __|After shaking hands, she counted the notes again.|She did not trust him.
Surprise · __|His jaw dropped when the rabbit appeared.|He was surprised.|Loneliness · __|She rang her own number just to hear a voice.|She felt terribly lonely.`,true)
 pairSet('Delay an answer, disturb a familiar pattern or hint at danger. A short sentence can change the pace.','Which line builds tension?',`
The bubbles stopped. __|Something brushed his ankle.|He climbed out safely.|Which cut delays the revelation? __|Cut from the opening door to the child’s face.|Cut to a clear shot of the visitor.
I was home alone. __|A floorboard creaked upstairs.|Mum came home as planned.|Which sound creates uncertainty? __|Footsteps continue after the actor stops walking.|Footsteps match the actor’s movements.
The dog stopped barking. __|Its eyes fixed on the gap beneath my bed.|It curled up for a nap.|Which line makes the narrator suspect? __|That was the first version I gave the police.|The footage confirms every detail.
The lights went out. __|A hand closed around mine.|The teacher switched them back on.|Which edit delays the outcome? __|A flashback interrupts the verdict.|The judge announces the verdict immediately.
The lift stopped. __|The floor numbers began counting backwards.|The doors opened onto our floor.|Which image signals a threat? __|A shadow crosses the locked room.|The last guest leaves in daylight.
The boat drifted. __|Water seeped between the boards.|We reached the jetty.|Which detail creates dramatic irony? __|We see the trap the hero walks towards.|We learn of the trap when the hero does.
The phone rang. __|The caller knew my secret.|Dad asked me to buy milk.|Which sound suggests a deadline? __|The ticking grows louder beneath the dialogue.|A soft chord resolves as the speaker leaves.
The tracks ended. __|A low growl came from the bushes.|Our guide found the path.|Which choice withholds vital information? __|The camera shows the reader’s reaction but hides the letter.|The letter fills the screen in sharp focus.
The tent shook. __|A claw pierced the canvas.|The breeze died away.|Which line foreshadows danger? __|It was the last time anyone saw her alive.|They met again for breakfast as planned.
The clock struck twelve. __|Someone tried the handle.|I finished lunch.|Which shift interrupts a reassuring pattern? __|On the fourth night the lighthouse stays dark.|The beam returns on schedule.`,true)
 pairSet('A hook should create curiosity about the issue. Match the requested technique.','Choose the hook',`
Playtime · Open with a question.|When did play become a luxury?|Play matters to every child.|Screen time · Open with a paradox.|We have never been more connected or felt more alone.|Many teenagers use several messaging apps.
Libraries · Address the listener.|Your next adventure is waiting on a shelf.|Books can be exciting.|Online privacy · Address the listener directly.|Your phone knows where you slept last night.|Data collection affects millions of people.
Waste · Make rubbish speak.|“You used me for a minute,” said the plastic bag.|Plastic bags last for years.|Fast fashion · Personify the product.|Your bargain shirt has a story it would rather keep quiet.|Cheap clothes can carry hidden costs.
Reading · Use a metaphor.|A book is a passport.|A book is like a passport.|Media bias · Use a metaphor.|A headline is a lens.|A headline can influence our judgement.
Sleep · Begin with a sound.|Beep! Six o’clock already?|Why are we so tired?|School stress · Begin with a sound.|Tick. Tick. Tick. Thirty seconds remain.|Time pressure changes our performance.
Trees · Invite the audience to imagine.|Picture a playground without a single patch of shade.|Trees provide shade in summer.|Housing · Place the listener in a situation.|Imagine packing your life into two bags before breakfast.|Rent increases can force families to move.
Sport · Begin with a command.|Put down the remote and pick up a ball.|Sport helps us stay fit.|Misinformation · Begin with an imperative.|Pause before you share that headline.|Have you ever shared a false story?
Pets · Begin with a question.|Who rescued whom?|Our rescue dog changed our family.|Loneliness · Open with a rhetorical question.|How many followers does it take to feel known?|Loneliness can hide behind a public profile.
Water · Repeat the opening words.|Every drop counts. Every drop matters.|Water is precious.|Inequality · Use anaphora.|Some inherit wealth. Some inherit debt.|Wealth and debt can both pass between generations.
Homework · Contrast two ideas.|School ends at three. My schoolwork ends at eight.|Homework takes time.|Advertising · Use a sharp contrast.|They sell us confidence by teaching us insecurity.|Some advertisements exploit insecurity.`,true)
 pairSet('A connective signals the relationship between ideas.','Choose the transition',`
Add a reason · __, gardens give us fresh food.|Furthermore|However|Concede a point · __, the proposed change is costly.|Admittedly|Consequently
Contrast · __, the plan costs too much.|However|Therefore|Reverse a claim · __, the second account rejects this view.|Conversely|Similarly
Result · __, less rubbish reaches the sea.|Consequently|Nevertheless|Draw a consequence · __, the audience questions his motives.|Consequently|Conversely
Example · For __, we could plant herbs.|example|contrast|Illustrate · For __, consider the opening shot.|instance|contrast
First reason · __, walking is free.|Firstly|Finally|Add evidence · __, the diary confirms the date.|Furthermore|Nonetheless
Conclusion · In __, we need safer paths.|conclusion|contrast|Summarise · In __, both texts challenge prejudice.|summary|contrast
Similar idea · __, swimming builds strength.|Similarly|Instead|Draw a parallel · __, the memoir explores belonging.|Similarly|Instead
Alternative · __, we could cycle.|Instead|Likewise|Propose an alternative · __, we could fund local services.|Alternatively|Likewise
Unexpected result · __, we won against the odds.|Nevertheless|Therefore|Persist despite an objection · __, the proposal merits a trial.|Nevertheless|Accordingly
Add another point · __, trees cool the street.|Moreover|Conversely|Rephrase · In other __, silence implies consent.|words|respects`)
 identify('Identify what the speaker does with language to influence an audience.','Name the device',`
Who wants dirty drinking water?|rhetorical question|What price would you put on a child’s privacy?|rhetorical question
We need parks. We need trees.|repetition|We will listen. We will learn. We will act.|anaphora
Nine out of ten pupils voted yes.|statistic|Seventy per cent of respondents disagreed.|statistic
Join us today!|command|Question every headline.|imperative
Our playground is a desert.|metaphor|The algorithm is a gatekeeper.|metaphor
Save our sunny spaces.|alliteration|Profit protects the powerful.|alliteration
Our team is like a family.|simile|The rumour spread like wildfire.|simile
I waited a thousand years for the bus.|hyperbole|This queue stretches to the moon.|hyperbole
You can help today.|direct address|You decide whose voices matter.|direct address
We can solve this together.|inclusive language|Our shared future depends on us.|inclusive language`)
 unit('Modality signals certainty or obligation. Match the strength requested.',`
wear helmets|protect sources|obligation|must|might
open on Sundays|invite dissent|possibility|might|must
collect litter|declare conflicts of interest|advice|should|will
plant more trees|amplify unheard voices|obligation|must|could
help our team|change public opinion|certainty|will|may
save water|challenge bias|advice|should|might
reduce waste|distort the message|possibility|may|will
share equipment|acknowledge the evidence|obligation|must|should
improve safety|influence voters|certainty|will|could
support the library|question stereotypes|advice|should|must`,([a,b,p,x,y],i)=>{
  const subject=senior?['Journalists','The forum','Commentators','Editors','The campaign','Readers','Selective editing','Speakers','The debate','Viewers'][i]:['Cyclists','The pool','Volunteers','We','This grant','Families','Recycling','Players','The fence','We'][i]
  return select(cap(p)+' · '+subject+' __ '+(senior?b:a)+'.',x,y)
 })
 pairSet('Choose evidence that directly tests the claim. All examples use fictional data.','Which evidence supports the claim?',`
Shade cools seats.|The shaded seat was 8°C cooler than the sunny one.|The oval has six trees.|The film isolates its hero visually.|Every long shot places him alone in the frame.|The actor appears in every scene.
Reading improves fluency.|After practice pupils read more words correctly per minute.|The library added 40 books.|The narrator contradicts herself.|She denies entering the room she earlier described entering.|She describes the room in detail.
The garden reduces waste.|After composting, bin waste fell from 20 kg to 12 kg.|The school grows five herbs.|The speech includes its audience.|The speaker repeatedly uses “we” and “our”.|The speaker stands beside a lectern.
The crossing improved safety.|Near misses fell after the crossing opened.|The crossing has white stripes.|The advertisement creates urgency.|A countdown fills the screen beside “Act now”.|The advertisement lasts 30 seconds.
Lunch queues are shorter.|Average waits fell from ten minutes to four.|The canteen sells fruit.|The poem gives nature human qualities.|The river “refuses to forgive”.|The river appears in every stanza.
More children ride to school.|Bike arrivals rose from 12 to 30 per day.|A shop sells helmets.|The novel shifts perspective.|Successive chapters retell one incident through different witnesses.|The novel has 28 chapters.
The hall echoes.|One clap produced a second audible sound.|The hall seats 80.|The soundtrack signals danger.|The same low note precedes each attack.|The orchestra includes cellos.
The new taps save water.|Water use per wash fell by half.|The taps are silver.|The editorial dismisses opposition.|It labels critics “a handful of cranks”.|It names the editor.
The club attracts beginners.|Most new members had never played before.|The coach has won medals.|The playwright exposes hypocrisy.|The judge secretly accepts the bribes he condemns.|The judge wears formal robes.
Children prefer outdoor reading.|In a class vote, 22 of 25 chose the garden.|The garden has three benches.|The ending echoes the opening.|The final shot repeats the first image with one chair empty.|The final scene lasts a minute.`,true)
 unit('Type the punctuation mark itself. Read the words on both sides.',`
Where is my bag__|?|The speaker asks, “Who benefits__”|?
I packed bread__ milk and pears.|,|After the verdict__ the tone shifts.|,
Mia__s hat is blue.|’|The director__s choice creates distance.|’
We need three things__ rope, tape and glue.|:|One image dominates__ a locked gate.|:
The bus arrived__|.|The argument ends here__|.
Can we go now__|?|Is silence a form of consent__|?
Yes__ I can swim.|,|Although the crowd cheers__ she looks away.|,
I can__t reach it.|’|Both actors__ costumes are torn.|’
At dawn__ we set off.|,|The verdict, however__ remains uncertain.|,
The box held two things__ a pen and a key.|:|The film offers two choices__ resistance or retreat.|:`,(r,i)=>{
  const [q,a]=r.slice(senior?2:0)
  return level===0?select(q,a,...['.',',','?','’',':'].filter(x=>x!==a).slice(0,2)):type('Type the missing mark · '+q,a)
 })
 edit('Check agreement, tense and usage. Replace only the word in brackets.','Repair the bracketed word',`
Yesterday we [go] swimming.|went|The collection of poems [explore] grief.|explores
The children [was] ready.|were|Neither of the actors [were] available.|was
She [have] two dogs.|has|Each of the speakers [have] a microphone.|has
The birds [is] singing.|are|The themes of loss and hope [is] intertwined.|are
I [seen] him yesterday.|saw|The author has [wrote] three novels.|written
The puppy [chase] its tail every day.|chases|The opening scene [establish] the conflict.|establishes
We have [ate] lunch.|eaten|The critics have [chose] a winner.|chosen
Dad [drive] home last night.|drove|The director [choose] this location last year.|chose
The girls [has] left.|have|The two accounts [differs] in tone.|differ
He [do] his homework every day.|does|The director [were] absent yesterday.|was`)
 specialised(level,sets,type,cap)
 return sets
}
// Additional age-specific choices for the skills that rely on reading context.
function specialised(level,sets,type,cap){
 function replace(n,data){
  const items=data.trim().split('\n').map(line=>{
   const [prompt,answer,...wrong]=line.split('|')
   return {prompt,answer,wrong}
  })
  if(items.length!==10)throw Error('Expected ten items in '+n)
  sets[n-1].items=items
 }
 if(level===0){
 replace(11,`
The kitten curled into a ball, __.|trying to keep warm|stretching out as far as it could
We put on hats, __.|to shade our faces|to cool our feet
Kim left the cake to cool, __.|before adding the icing|to keep it piping hot
Mo closed the window, __.|to keep out the rain|to let in more rain
The duck dived, __.|searching for food underwater|flying high above the lake
We tiptoed past the baby, __.|trying to be quiet|stamping as loudly as possible
Max held the kite string, __.|to stop the kite flying away|to let go of the kite
We packed a torch, __.|in case it got dark|to keep our lunch cold
Jess brushed her teeth, __.|using a new toothbrush|using a tennis racket
The dog wagged its tail, __.|happy to see us|reading the morning paper`)
 replace(12,`
With a bat in one hand and __ in the other, I walked to the cricket nets.|a ball|a wheel
With a fork in one hand and __ in the other, I cut my dinner.|a knife|a book
With a toothbrush in one hand and __ in the other, I stood by the basin.|toothpaste|a spade
With a needle in one hand and __ in the other, Dad fixed my shirt.|thread|a fork
With a brush in one hand and __ in the other, I painted the fence.|a paint tin|a sock
With a bow in one hand and __ in the other, I aimed at the target.|an arrow|a cup
With a cup in one hand and __ in the other, I poured a drink.|a jug|a ruler
With a key in one hand and __ in the other, I unlocked my bike.|a padlock|a pillow
With a pencil in one hand and __ in the other, I drew a straight line.|a ruler|a banana
With a towel in one hand and __ in the other, I walked to the pool.|my goggles|a frying pan`)
 replace(14,`
My pets — __ — ran to me.|a dog and a cat|a bed and a rug
The fruits — __ — were ripe.|pears and plums|peas and carrots
My shoes — __ — were wet.|boots and sandals|gloves and hats
Two insects — __ — landed nearby.|a bee and a fly|a frog and a lizard
Our toys — __ — filled the box.|dolls and blocks|milk and eggs
The drinks — __ — were cold.|water and juice|cake and bread
The two sounds — __ — woke me.|a bark and a bang|a chair and a lamp
My sisters — __ — sang.|Ava and Zoe|Mum and Dad
The vehicles — __ — stopped.|cars and trucks|dogs and cats
The visitors — __ — waved.|my cousins and aunt|the gate and the path`)
 replace(15,`
Under my bed, __.|a sock lay in the dust|a bird flew above the roof
After lunch, __.|we washed our plates|we waited for lunch to begin
With both hands full, __.|I nudged the door with my foot|I clapped my empty hands
Before sunrise, __.|we waited for the sun to rise|the sun was high overhead
Inside the box, __.|a toy lay hidden|a cloud floated across the sky
Without a sound, __.|the cat crept closer|the cat yowled loudly
In the dark, __.|I felt for the light switch|the midday sun shone on my face
Beside the sea, __.|we built sandcastles|we climbed the highest mountain inland
During the race, __.|my shoelace came undone|we waited for the race to start
Behind the curtain, __.|I hid from the audience|I stood in full view of the crowd`)
 replace(20,`
__ by the spider, Jo ran away.|Scared|Pleased
__ about the party, I jumped up and down.|Excited|Bored
__ after the hike, I fell asleep.|Tired|Lively
__ by the clown, we laughed.|Amused|Upset
__ about my lost pet, I cried.|Sad|Glad
__ of my painting, I showed everyone.|Proud|Ashamed
__ by the noise, I covered my ears.|Annoyed|Calmed
__ by the kind note, I smiled.|Pleased|Angry
__ about the parcel, I peeked inside.|Curious|Uninterested
__ about the storm, I checked every window twice.|Worried|Relaxed`)
 replace(27,`
Show hunger.|My tummy growled.|I was hungry.
Show cold.|My teeth chattered.|I was cold.
Show tiredness.|I could hardly keep my eyes open.|I felt tired.
Show delight.|I grinned from ear to ear.|I felt very happy.
Show fear.|I hid behind Dad.|I was scared.
Show sadness.|Tears ran down my cheeks.|I felt sad.
Show anger.|I slammed the door.|I felt cross.
Show pain.|I yelped and held my knee.|My knee hurt.
Show surprise.|My eyes opened wide.|I felt surprised.
Show shyness.|I whispered my name into my sleeve.|I was shy.`)
 replace(28,`
My torch went out.|A twig snapped behind me.|I turned on the spare torch.
I heard a knock.|Nobody was at the door.|It was Dad with a pizza.
The box moved.|Something inside scratched the lid.|My kitten popped out safely.
The gate swung open.|No one had touched it.|Mum walked in with the shopping.
I looked under the bed.|Two yellow eyes blinked.|I found my missing shoe.
The path got darker.|A howl broke the silence.|I reached home safely.
The dog froze.|Its ears turned towards the cupboard.|It settled down to sleep.
I opened my lunchbox.|Something wriggled.|I ate my apple.
My boat rocked.|A fin rose beside me.|Dad tied it to the jetty.
I counted the children.|One was missing.|Everyone was there.`)
 sets[27].items.forEach(q=>q.prompt='What builds suspense? · '+q.prompt)
 replace(29,`
Hook us with a question about pets.|Who could say no to those paws?|A puppy is a young dog.
Start a talk on storms with a sound.|Boom! The windows shook.|Thunder is loud.
Ask your audience to picture a beach.|Imagine sand between your toes.|The beach has sand.
Ask a question about books.|Can a book take you to Mars?|Books have pages.
Start a talk on school bells with a sound.|Ring! We all raced outside.|Our bell is electric.
Address the listener about swimming.|You could save a life.|Swimming is useful.
Give a command about litter.|Pick it up!|Litter looks ugly.
Repeat a word about kindness.|Kind hands. Kind words.|I like kindness.
Ask about playgrounds.|Where would we play without our oval?|Our oval is green.
Start a talk about bicycles with a sound.|Ding! A bike rushed past.|Bikes have bells.`)
 replace(33,`
The dog is thirsty.|It drinks two bowls of water.|It has a red collar.
The bus is late.|It arrived after the bell.|It has blue seats.
Our tree has grown.|It is taller than the fence now.|It has green leaves.
The mat is wet.|Water drips from it.|The mat has stripes.
Our book is popular.|Ten children are waiting to borrow it.|It has a yellow cover.
The pool is cold.|Swimmers shiver as they get in.|The pool has six lanes.
Our class likes apples best.|Apples won our fruit vote.|The teacher bought apples.
The shoes are too small.|My toes curl up inside them.|The laces are white.
The bin is full.|The lid will not close over the rubbish.|The bin is round.
The path is busy.|We counted 60 walkers in ten minutes.|The path is made of brick.`)
 sets[32].items.forEach(q=>q.prompt='Which detail supports this claim? · '+q.prompt)
 }
 if(level===2){
 replace(11,`
The team repeated the trial, __.|to check the reliability of the result|to avoid collecting more data
The historian compared both letters, __.|looking for conflicting claims|refusing to read either account
The captain appealed to the referee, __.|hoping to reverse the decision|accepting the ruling without question
The class filtered the water, __.|removing bits of leaf and sand|adding more solid waste
The actor lowered her voice, __.|forcing the audience to lean closer|drowning out the entire orchestra
The hikers turned back, __.|mindful of the approaching storm|determined to continue straight ahead
The author omitted the date, __.|leaving the period uncertain|pinpointing the exact year
The artist blended two colours, __.|creating a new shade|keeping each pigment separate
The council widened the path, __.|making room for cyclists|reducing the space available
The athlete slowed down, __.|conserving energy for the final lap|accelerating to full speed`)
 replace(14,`
The measurements — __ — varied.|length, width and depth|rulers, scales and timers
The witnesses — __ — disagreed.|a driver and a cyclist|two signed statements
The primary sources — __ — survived.|a diary and a letter from the battle|two recent textbook summaries
The predators — __ — moved silently.|a python and a hawk|a fern and an orchid
The instruments — __ — were tuned.|a cello and a violin|a melody and a rhythm
The landforms — __ — shaped settlement.|a ridge and a valley|a road and a railway
The three appeals — __ — shaped the campaign.|an appeal to fear, one to hope and one to duty|a poster, a radio and a leaflet
The materials — __ — absorbed water.|cotton and felt|weight and volume
The changes in pace — __ — confused the defence.|a sudden sprint and a slow jog|a green jersey and black boots
The ingredients of a story — __ — worked together.|character, setting and plot|paper, glue and staples`)
 replace(15,`
In the absence of light, __.|the camera recorded a black frame|sunlight flooded the lens
Contrary to our prediction, __.|the heavier object floated when we expected it to sink|the result matched our forecast
In response to the petition, __.|council agreed to a meeting|the council had acted before the petition existed
Throughout the experiment, __.|we kept the temperature steady|we took readings only after it ended
Beyond the town boundary, __.|farmland replaced suburban streets|the town centre lay inside the boundary
Under immense pressure, __.|the diver followed the emergency plan|the diver faced no demands at all
In addition to the survey, __.|we conducted interviews|we used the survey alone
Despite a narrow lead, __.|the team lost in the final seconds|the lead guaranteed victory
Without access to the original, __.|we examined a copy|we inspected the original in person
Instead of quoting the article, __.|we summarised it|we copied a sentence word for word`)
 replace(20,`
__ by the conflicting results, we repeated the test.|Puzzled|Satisfied
__ by the applause, the speaker stood taller.|Encouraged|Dismayed
__ by the delay, the captain demanded an explanation.|Frustrated|Delighted
__ by the view, the climbers stared in wonder.|Awestruck|Unimpressed
__ by the criticism, the writer doubted her ability.|Discouraged|Reassured
__ by the rescue, we breathed easily again.|Relieved|Alarmed
__ by the discovery, the team cheered.|Elated|Distraught
__ by the risk, we hesitated at the edge.|Intimidated|Unconcerned
__ by the mystery, the class asked for another clue.|Intrigued|Indifferent
__ by the unfair ruling, both teams protested.|Outraged|Content`)
 replace(27,`
Show doubt.|He erased his answer for the third time.|He was unsure.
Show frustration.|She snapped the pencil against the desk.|She felt frustrated.
Show pride.|He pinned his first published poem beside the front door.|He was proud of the poem.
Show dread.|She let the call ring out, staring at the hospital number.|She dreaded the news.
Show curiosity.|He pressed an ear to the laboratory door.|He was curious.
Show embarrassment.|She hid her face behind the programme.|She was embarrassed.
Show anticipation.|He sat with his ticket ready an hour before boarding.|He was eager.
Show disappointment.|She folded the rejection letter into smaller and smaller squares.|She was disappointed.
Show envy.|He measured his bronze medal against his brother’s gold.|He felt envious.
Show relief.|The missing climber waved. My grip on the radio loosened.|I felt relieved.`)
 replace(28,`
Delay the result of a test.|The scientist read the numbers twice before speaking.|The test was negative.
Make a rescue uncertain.|The last strand of rope began to fray.|The crew secured both climbers.
Hint at an intruder.|Mud marked the freshly washed floor.|Dad wiped his boots outside.
Create a countdown.|Only eight seconds of oxygen remained.|The tank was full.
Add an unexplained sound.|Three knocks came from below the ice.|Our guide tapped the ice with his pole.
Leave a threat unseen.|A shadow moved behind the screen.|The puppy stepped out from behind it.
Interrupt an important message.|“Whatever you do, don’t—” The radio died.|The guide finished the instructions.
Disturb a routine.|For the first time, the guard failed to call in.|The guard reported on time.
Reveal danger to readers before the character.|Behind her, the door locked without a sound.|She checked the lock herself.
End on an unanswered question.|Why was my name on the list?|The list was our class roll.`)
 replace(29,`
Lead a talk on waste with a challenge.|Try going one day without plastic.|Plastic comes in many forms.
Lead a speech about sleep with a question.|Would you sit an exam half asleep?|Many students sleep poorly.
Open a recycling talk with a metaphor.|Our bins are treasure chests.|Our bins contain useful items.
Start a debate on sport with a contrast.|We celebrate winners and forget beginners.|Sport is popular.
Open a safety talk with direct address.|Your helmet can save your life.|Helmets come in different sizes.
Open a talk about online rumours with a simile.|A rumour spreads like spilled ink.|Rumours travel fast.
Open a talk about history with personification.|The old courthouse remembers every trial.|The courthouse is old.
Start a talk on water with a repeated opening.|One tap. One leak. One wasted tank.|Water is precious.
Invite the listener to picture a city.|Imagine a street without a single tree.|Cities need trees.
Start a speech on volunteering with a personal memory.|At twelve, I served my first meal at the shelter.|People volunteer for many reasons.`)
 replace(33,`
Exercise increased pulse rate.|The same runners averaged 75 beats before and 120 after exercise.|The track was 400 metres long.
The character conceals her identity.|She signs each letter with a different name.|She writes with blue ink.
The settlement grew rapidly.|Maps show the town doubled in area in five years.|It was beside a river.
Insulation slowed cooling.|The wrapped cup lost fewer degrees in ten minutes.|Both cups had lids.
The campaign reached teenagers.|Most surveyed teenagers recognised the slogan.|The poster used two fonts.
The speaker recognises other views.|He summarises his opponents’ strongest point.|He speaks for six minutes.
The sample is biased.|Only club members were asked whether the club should expand.|The survey was printed in black.
The poet uses repetition.|Every stanza ends with “remember”.|The poem describes a childhood.
The cyclist improved her time.|She completed the same route two minutes faster.|She bought new gloves.
The river changed course.|Two dated maps show different channels.|The river has a name.`)
 sets[32].items.forEach(q=>q.prompt='Choose direct evidence · '+q.prompt)
 }
 if(level===4){
 replace(11,`
The speaker concedes that reform is costly, __.|thereby anticipating an objection|thereby denying any financial burden
The novelist restricts us to the child’s perspective, __.|withholding the adults’ private thoughts|granting direct access to every consciousness
The editor cuts from a banquet to an empty plate, __.|inviting comparison between excess and deprivation|sustaining an unbroken shot of the feast
The reviewer qualifies her praise, __.|acknowledging weaknesses in the final act|refusing to admit any reservations
The memoir shifts from “I” to “we”, __.|framing a private injury as a collective experience|narrowing the focus to one isolated self
The campaign replaces figures with a personal story, __.|appealing to empathy rather than scale|emphasising the statistical distribution of harm
The director keeps the violence off screen, __.|leaving the audience to imagine its extent|showing every blow in graphic detail
The critic cites the original stage directions, __.|grounding the reading in textual evidence|relying exclusively on audience reactions
The poet breaks an established rhyme scheme, __.|disrupting the expectation of closure|maintaining the established pattern throughout
The speaker names no individual culprit, __.|directing attention towards systemic causes|assigning sole responsibility to one named official`)
 replace(14,`
The omissions — __ — undermine the testimony.|the missing date and the unnamed witness|the precise time and the signed confession
The film’s visual oppositions — __ — encode class divisions.|light against shadow and open space against confinement|the alternating dialects and changes in volume
The appeals to authority — __ — lend the argument credibility.|a surgeon’s testimony and a judge’s ruling|a childhood memory and a plea for sympathy
The interruptions — __ — fracture the monologue.|an offstage cry and a ringing telephone|a steady rhythm and a sustained note
The allusions — __ — locate the speaker in a literary tradition.|echoes of ancient epics and biblical parables|the alternating use of long and short clauses
The terms of address — __ — chart a shift in intimacy.|“Madam”, then “Mother”|a curt bow and an embrace
The time shifts — __ — unsettle our sense of cause.|a leap forward and a return to childhood|a move indoors and a change of costume
The evasions — __ — make the witness suspect.|an unfinished answer and a sudden change of subject|a precise admission and a frank apology
The symbols of captivity — __ — recur in the final stanza.|a rusted lock and a clipped wing|a distant horizon and an open gate
The concessions — __ — temper the editorial’s certainty.|admissions of cost and uncertainty|categorical denials of risk and expense`)
 replace(15,`
For all its apparent neutrality, __.|the report privileges one voice|the report remains entirely impartial
In lieu of an explicit verdict, __.|the playwright leaves us with an unanswered question|the judge pronounces the verdict directly
By virtue of its circular structure, __.|the novel returns us to its opening image|the novel never revisits its beginning
At odds with the celebratory score, __.|the final image shows a deserted hall|the crowd cheers in perfect harmony
In the guise of a harmless joke, __.|the remark conceals a pointed insult|the insult is delivered without disguise
Beyond the immediate appeal to pity, __.|the speech raises a broader question of justice|the appeal to pity is its sole purpose
Without recourse to statistics, __.|the speaker builds a case from testimony|the speaker relies on percentages alone
In keeping with the elegiac tone, __.|the stanza mourns a vanished community|the stanza mocks the mourners for grieving
Despite its promise of closure, __.|the ending leaves the central conflict unresolved|the ending resolves every conflict as promised
Through the juxtaposition of past and present, __.|the film exposes the cost of progress|the film confines itself to a single instant`)
 replace(20,`
__ by the offer, she weighs relief against resentment.|Conflicted|Indifferent
__ by the ritual, the newcomer describes herself as a spectator in her own home.|Alienated|Reassured
__ by the committee’s retreat, the activist renounces her former faith in reform.|Disillusioned|Vindicated
__ by the acquittal, the speaker declares that his faith in justice has been restored.|Vindicated|Betrayed
__ by the loss, the narrator finds little comfort in public tributes.|Bereft|Gratified
__ by the verdict, the advocate suppresses a surge of anger.|Incensed|Pacified
__ by the apology, the critic withdraws her demand for dismissal.|Appeased|Aggrieved
__ by her complicity, the witness cannot meet the victim’s gaze.|Ashamed|Exonerated
__ by the unexpected support, the dissenter speaks more boldly.|Emboldened|Intimidated
__ by the prospect of scrutiny, the candidate rehearses every answer twice.|Daunted|Unconcerned`)
 replace(27,`
Suggest hypocrisy through action.|He praised transparency and switched off the recorder.|He praised transparency and released the transcript.
Suggest reluctant forgiveness.|She unlocked the gate but kept the chain on the door.|She threw the door wide and ran to embrace him.
Show the cost of assimilation.|At roll call, he stopped correcting the teacher’s pronunciation of his name.|He taught his classmates the pronunciation of his name.
Show an unequal relationship.|She waited for his nod before answering a question about herself.|They answered in turn without interruption.
Imply the persistence of grief.|Three winters later, he still bought her favourite tea.|He could no longer recall what tea she drank.
Show institutional indifference.|The clerk stamped the death notice without breaking off his joke.|The clerk put down his stamp and listened.
Suggest rehearsed sincerity.|In the margin beside “I care”, she had written “pause and soften voice”.|She abandoned her script to speak from memory.
Show the pressure to conform.|He waited to see who laughed before joining in.|He laughed alone and made no apology.
Suggest guilt beneath denial.|“Never met him.” She slipped the photograph into her sleeve.|“Never met him.” She asked to see his photograph.
Show the fragility of authority.|When the microphone failed, the room kept talking over him.|When the microphone failed, everyone leaned in.`)
 replace(28,`
Create suspense through dramatic irony.|Show the damaged brake line before the driver starts the car.|Reveal the damage alongside the driver after the journey.
Delay closure through syntax.|Break the sentence just before the verdict.|End the sentence with an unqualified verdict.
Make a familiar refrain unsettling.|Omit its final word on the third return.|Explain its full meaning before it recurs.
Create tension between sound and image.|Play a lullaby over footage of an evacuation.|Match triumphant music to a victory parade.
Exploit restricted perspective.|Keep the stranger outside the narrator’s field of vision.|Give the stranger a chapter explaining the visit.
Make a public speech open with unresolved stakes.|Describe the emergency call, then pause before revealing who answered.|Announce the successful rescue before describing the call.
Use pacing to prolong uncertainty.|Stretch the instant before the letter opens across a paragraph.|Summarise the letter and its consequences in one line.
Foreshadow an unreliable account.|Let the witness quietly amend the date twice.|Have independent footage confirm every detail.
Build unease through negative space.|Hold the shot on the vacant chair while the meeting begins.|Explain the absence in an opening caption.
Interrupt a pattern of reassurance.|After nine routine updates, show the unanswered radio.|End with the tenth confirmation of safety.`)
 replace(29,`
Open a talk on surveillance with a paradox.|We surrender our privacy to feel secure.|Cameras now watch many public spaces.
Challenge the audience’s complicity in fast fashion.|Whose wages did you save on that bargain?|Why do manufacturers cut labour costs?
Introduce misinformation through a reversal.|I shared the warning. The warning was the hoax.|The false warning appeared in several feeds.
Use a recurring opening phrase to frame inequality.|For some, a choice. For some, a sentence.|One policy can produce very different outcomes.
Use a personal admission to establish credibility.|I used to write the ads I’m asking you to question.|Experts have questioned these ads for years.
Frame public silence as a metaphor.|Silence is a vote we cast without a ballot.|Silence can influence public debate.
Open with a concession about digital connection.|Yes, a screen can bring a family together.|Screens are rapidly reshaping family life.
Use irony to challenge productivity culture.|I missed my daughter’s birthday at a seminar on work–life balance.|Work often interferes with family life.
Personify the attention economy.|Your feed is hungry, and it feeds on minutes.|Your attention is a commodity.
Use an unexpected comparison to frame loneliness.|A crowded feed can feel like an empty station.|Loneliness affects people of every age.`)
 replace(33,`
The narrator’s certainty erodes.|“I know” gives way to “I suppose” in the final chapter.|The narrator uses the first person throughout.
The camera aligns viewers with the accused.|The jury is filmed from the defendant’s seat.|The courtroom is filmed with a wide lens.
The advertisement equates ownership with belonging.|Only after buying the shoes does the child enter the group shot.|The shoes are shown in several colours.
The speaker admits limits to the evidence.|She identifies the groups excluded from her sample.|She lists the universities that funded her research.
The poem’s structure enacts fragmentation.|Complete stanzas dissolve into scattered single words.|The speaker mentions a broken mirror.
The editorial obscures responsibility.|“Mistakes were made” replaces the names of decision-makers.|The editorial describes the scale of the damage.
The adaptation redistributes narrative authority.|A servant silent in the novel narrates the film.|The film relocates the story to a modern city.
The colour motif reverses its meaning.|Red marks safety early on and danger in the closing scene.|Red appears in every exterior scene.
The talk shifts from individual to collective responsibility.|“My choice” becomes “our obligation”.|The speaker tells a story about a difficult decision.
The final silence resists reconciliation.|The offered apology is met with a cut to black before any reply.|The characters embrace before the credits.`)
 sets[32].items.forEach(q=>q.prompt='Which evidence best supports this reading? · '+q.prompt)
 }
 function typed(n,data){
  sets[n-1].items=data.trim().split('\n').map(line=>{
   const [prompt,a,...also]=line.split('|')
   return {prompt,answer:a,also,clue:''}
  })
 }
 if(level===2){
 typed(22,`
One verb · The captain [gave an order to] the crew.|ordered|commanded
One verb · The committee [came to a decision] yesterday.|decided
One verb · The team [carried out a test on] the sample.|tested
One verb · The witness [gave a description of] the suspect.|described
One verb · Our group [made a comparison between] the maps.|compared
One verb · The captain [gave an explanation of] the plan.|explained
One verb · The tide [had an effect on] the crossing.|affected|influenced
One verb · The historian [made a record of] the interview.|recorded|documented
One verb · The class [took part] in the debate.|participated|competed
One verb · The council [gave its approval to] the proposal.|approved|endorsed`)
 typed(23,`
Delete the repeated idea · We assembled together at noon.|together
Delete the repeated idea · The tunnel was exactly identical to the first.|exactly
Delete the repeated idea · The club received an unexpected surprise.|unexpected
Delete the repeated idea · The two teams merged together.|together
Delete the repeated idea · Our fee includes an added bonus.|added
Delete the repeated idea · The team collaborated together on a design.|together
Delete the repeated idea · We returned back to the lab.|back
Delete the repeated idea · Our results were completely unanimous.|completely
Delete the repeated idea · We made a brief summary of events.|brief
Delete the repeated idea · The final outcome surprised the coach.|final`)
 typed(24,`
One word · [On a weekly basis], the team meets.|Weekly
One word · We paused [owing to the fact that] it rained.|because|since|as
One word · [At a later stage], cracks appeared.|Later|Eventually
One word · The sample was [of a similar nature] to ours.|similar
One word · The boats left [at the same moment].|simultaneously|together
One word · The group worked [without any assistance].|independently|unaided|alone
One word · [In the majority of cases], the plan succeeds.|Usually|Generally|Typically
One word · We found [a large number of] shells.|many|numerous|countless
One word · The team worked [in a careful manner].|carefully
One word · [By the time that] we arrived, the bus had left.|When|Once`)
 typed(35,`
Repair · Everyone [have] a copy.|has
Repair · The results [shows] a pattern.|show
Repair · Our team has [began] training.|begun
Repair · Neither answer [are] correct.|is
Repair · The class [write] a report yesterday.|wrote
Repair · The two maps [was] identical.|were
Repair · Each sample [weigh] ten grams.|weighs
Repair · We have [took] three readings.|taken
Repair · Both speakers [argues] for change.|argue
Repair · The surface has [froze].|frozen`)
 typed(34,`
Missing mark · The explorers__ boots were muddy. (Several explorers)|’
Missing mark · Is the sample ready__|?
Missing mark · Before the experiment began__ we checked the equipment.|,
Missing mark · The group needs three items__ paper, tape and string.|:
Missing mark · The team couldn__t agree.|’
Missing mark · No__ that is the wrong scale.|,
Missing mark · The diagram shows the water cycle__|.
Missing mark · Which argument is stronger__|?
Missing mark · The map__s scale is incorrect.|’
Missing mark · The coach named two strengths__ speed and accuracy.|:`)
 }
 if(level===4){
 typed(1,`
One verb · The repeated slur [strips the humanity from] the outsider.|dehumanises
One verb · The campaign [keeps alive] a damaging stereotype.|perpetuates|sustains|reinforces
One verb · The soliloquy [gives voice to] private doubt.|articulates|expresses|conveys
One verb · The second witness [confirms the truth of] the original testimony.|corroborates|substantiates|verifies|confirms
One verb · The editor [cuts back and forth between] two timelines.|intercuts
One verb beginning with F · The opening stanza [hints at] the speaker’s eventual exile.|foreshadows
One verb · The headline [wrongly represents] the speaker’s position.|misrepresents|distorts
One verb · The euphemism [hides] the brutality of the policy.|obscures|conceals|masks|disguises
One verb · The memoir [places at the margins] the voices of workers.|marginalises|sidelines
One verb · The final image [captures in brief] the novel’s central paradox.|encapsulates|distils|summarises`)
 typed(34,`
Link independent clauses with one mark other than a full stop · The witness speaks__ the judge remains silent.|;
Mark possession · The two protagonists__ motives diverge.|’
Introduce an explanation · The irony is clear__ the censor demands free speech.|:
Close the interruption · The scene, though brief__ changes our allegiance.|,
Complete the paired em dashes · His answer — a single nod __ ends the debate.|—
Complete the embedded quotation · She asks, “Can we afford silence__”|?
Mark omission · The narrator won__t explain the gap.|’
Introduce a list · Three motifs recur__ keys, doors and locks.|:
Close the opening clause · Although the speaker concedes the cost__ she defends the policy.|,
Join the clauses before a conjunctive adverb · The premise is sound__ however, the evidence is weak.|;`)
 }
 if(level===1||level===2||level===4){
  const stems=[
   [],['climb','wave','smile','reach','push','drag','hold','check','fold','kick'],
   ['plot','compare','record','weigh','survey','test','read','map','review','observe'],
   [],['foreground','subvert','invoke','concede','withhold','question','emphasise','disrupt','frame','privilege']
  ][level]
  const tails=[
   [],['the ladder, Jo reached the roof','to the crew, Mo climbed aboard','at the crowd, Zoe took a bow','for the branch, Ben lost his balance','the gate, Isla stepped inside','the sack, Lee crossed the yard','a lantern, Ella led the way','the tide, Kai launched the boat','the map, Sam packed the bag','the ball, Mia scored'],
   ['the points, we noticed a pattern','the maps, we traced the river','the results, we spotted an error','the sample, we checked its mass','the class, we measured support','the bridge, we found a weak joint','the poem, we noticed a refrain','the coast, we located the reef','the footage, we identified the runner','the cells, we noticed a change'],
   [],['the empty chair, the director evokes loss','the convention, the novelist denies us closure','a shared past, the speaker builds solidarity','one objection, the advocate strengthens her case','the verdict, the playwright implicates the audience','the prevailing view, the critic rereads the ending','the pronoun, the orator assigns responsibility','the metre, the poet marks a tonal shift','the victim from above, the director suggests vulnerability','one account, the editor marginalises dissent']
  ][level]
  sets[18].items=stems.map((v,i)=>type('Change '+v+' to an ING start · __ '+tails[i]+'.',cap((['drag','plot','map'].includes(v)?v+v.slice(-1):v.replace(/e$/,''))+'ing')))
 }
 const contexts=[
 ['wear a seatbelt','eat a piece of fruit','help a friend','stop at a red light','visit next week','rest after training','read a story','return borrowed books','finish tomorrow','drink more water'],
 ['follow safety rules','join the choir','practise before the concert','respect the referee','finish the race','check our work','win a prize','protect native birds','reach the target','walk to school'],
 ['cite our sources','repeat the experiment','review the sample','follow lab rules','present our results','compare both maps','change our method','record each reading','publish the survey','verify the claim'],
 ['acknowledge bias','interpret the ending differently','cite the passage','credit the author','defend our reading','consider the audience','revise the thesis','justify the comparison','examine the motif','consider the context'],
 ['disclose conflicts of interest','read silence as complicity','interrogate the premise','distinguish evidence from inference','challenge the dominant reading','acknowledge the counterargument','reconsider the narrative frame','address the ethical implications','defend this interpretation','test the speaker’s assumptions']
 ]
 sets[31].items.forEach((q,i)=>{
  const aim=['Obligation','Possibility','Advice','Obligation','Certainty','Advice','Possibility','Obligation','Certainty','Advice'][i]
  q.prompt=aim+' · We __ '+contexts[level][i]+'.'
 })

}

