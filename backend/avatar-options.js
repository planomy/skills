// Allowlisted parts shared by the browser and server. Only integer indexes are stored.
const avatarOptions={
 artTemplate:['Classic builder','Spiky anime','Flowing anime','Textured curls','Square · Undercut','Round · Space buns','Heart · Bob','Oval · Ponytail','Diamond · Cornrows','Round · Afro'],
 artOutfit:['Adventure hoodie','Academy jacket','Tech explorer','Sport jacket','Lab coat','Royal academy'],
 artHairColor:['Original artwork','Black','Espresso','Chestnut','Auburn','Copper','Golden blonde','Platinum','Silver','Rose','Violet','Ocean','Teal','Emerald','Sky'],
 pose:['Facing forward','Looking left','Looking right'],
 skin:['Porcelain','Fair','Peach','Sand','Golden','Olive','Caramel','Brown','Deep brown','Ebony','Ivory neutral','Light olive','Warm beige','Honey','Rich copper','Deep umber','Cool deep brown'],
 face:['Round','Oval','Square','Heart','Diamond'],
 hair:['Buzz cut','Side part','Quiff','Spiky','Soft curls','Afro','Bob','Long waves','Straight long','Pigtails','Bun','Braids','Mohawk','Fringe','Space buns','Undercut','Locs','Bald','Tight coils','Short twists','Cornrows','Box braids','Long locs','High curly puff','Two afro puffs','Straight fringe','Textured crop'],
 hairColor:['Black','Espresso','Chestnut','Auburn','Copper','Golden blonde','Platinum','Silver','Rose','Violet','Ocean','Teal','Emerald','Sky'],
 eyes:['Bright','Smiling','Wide','Almond','Sleepy','Wink','Determined','Narrow almond','Monolid','Hooded','Upturned','Downturned','Deep-set','Rounded'],
 eyeColor:['Dark brown','Hazel','Amber','Forest','Blue','Slate','Violet','Teal'],
 brows:['Soft','Straight','Arched','Bold','Curious','Fierce'],
 nose:['Button','Classic','Soft curve','Tiny','Broad','Narrow','Rounded tip','High bridge','Low bridge','Wide rounded'],
 mouth:['Smile','Grin','Laugh','Smirk','Surprised','Gentle','Serious','Tongue out','Big smile'],
 lipShape:['Natural','Narrow','Wide','Full','Heart-shaped','Cupid’s bow','Thin'],
 detail:['None','Freckles','Rosy cheeks','Star stickers','Beauty mark','Blush stripes','Bandage'],
 beard:['None','Stubble','Goatee','Moustache','Full beard','Curly moustache'],
 outfit:['T-shirt','Hoodie','Varsity jacket','Collared shirt','Overalls','Sweater','Lab coat','Explorer','Superhero','Space suit','Kimono-style jacket','Sports jersey'],
 outfitColor:['Navy','Royal blue','Sky','Teal','Forest','Mint','Yellow','Orange','Cherry','Rose','Purple','Lavender','Charcoal','Cream'],
 glasses:['None','Round','Square','Aviator','Cat-eye','Sport','Heart','Star','Shades'],
 hat:['None','Cap','Beanie','Bucket hat','Crown','Headband','Wizard hat','Beret','Headphones','Space helmet','Flower crown','Hijab','Turban','Patka','Kippah','Kufi','Head wrap'],
 hatColor:['Match outfit','Black','White','Navy','Royal blue','Emerald','Maroon','Saffron','Rose','Lavender','Cream','Teal'],
 accessory:['None','Stud earrings','Hoops','Scarf','Bow tie','Pendant','Lightning badge','Star badge','Bow','Headset mic'],
 bg:['Ocean','Sky','Mint','Sunshine','Peach','Rose','Lavender','Indigo','Forest','Sand','Slate','Candy','Midnight','Lime'],
 pattern:['Plain','Halo','Sparkles','Dots','Stripes','Sunburst','Clouds','Confetti']
}
const avatarColors={
 skin:['#f8dfd2','#f3c5ae','#eab18b','#e7b88b','#dca06a','#bd8c63','#b87b50','#945939','#71412c','#4d2d27','#f2d6bd','#c7aa83','#d5a584','#c99455','#a65e3b','#563322','#38272b'],
 hairColor:['#242437','#39251e','#74432f','#913e2c','#db7040','#e9b965','#f4dcad','#b4b8cb','#e55795','#8651d2','#2780d7','#259fa7','#419353','#64ccf0'],
 eyeColor:['#462b24','#997543','#d59a3f','#42825d','#3c88ce','#708199','#9661bc','#2baab0'],
 outfitColor:['#12366f','#2368e2','#65b9f9','#159eaf','#328356','#82d5b5','#f5c84e','#ee9141','#d84661','#ee82ad','#7751c7','#b8a1ed','#454958','#f5e4c7'],
 hatColor:['#12366f','#242437','#f9f8f4','#18345a','#2368e2','#257350','#832b47','#e5a337','#d775a0','#aa93d5','#f3dfa9','#168b8e'],
 bg:['#76b9f2','#a2dafa','#a4e5d0','#f6d77c','#f9bc91','#f4a9c8','#c2b0f5','#677ed4','#77b7a2','#e5cba9','#aebed8','#ed95b6','#34436c','#c4e684']
}
const avatarDefault={artTemplate:0,artOutfit:0,artHairColor:0,pose:2,skin:2,face:1,hair:1,hairColor:2,eyes:0,eyeColor:4,brows:0,nose:0,mouth:0,lipShape:0,detail:0,beard:0,outfit:1,outfitColor:1,glasses:0,hat:0,hatColor:0,accessory:0,bg:0,pattern:1}
// Preserve legacy indexes so saved portraits continue to load. Retired details are cleared.
const avatarRetiredDetails=[2,5,6]
function avatarValidate(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!Object.hasOwn(avatarOptions,key)))return null
 const clean={}
 for(const [key,choices] of Object.entries(avatarOptions)){const n=(!Object.hasOwn(value,key)&&['lipShape','hatColor','pose','artTemplate','artOutfit','artHairColor'].includes(key))?avatarDefault[key]:value[key];if(!Number.isSafeInteger(n)||n<0||n>=choices.length)return null;clean[key]=n}
 clean.beard=0
 if(avatarRetiredDetails.includes(clean.detail))clean.detail=0
 return clean
}
if(typeof module!=='undefined'&&module.exports)module.exports={avatarOptions,avatarColors,avatarDefault,avatarValidate}
