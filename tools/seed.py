# Generates data/items.json from a compact table. Hints are paraphrased; facts credited to their source.
import json, re
B, G = "biglead", "gametrek"
K, VC, PG, MK, AM, GR = "leonida-keys", "vice-city", "port-gellhorn", "mount-kalaga", "ambrosia", "grassrivers"
# (cat, title, area, region, basis, hint, source, extra)
rows = [
("dogs","Festive Poodle","Key Lento",K,"inferred","In the garden of the Christmas-themed house on the north seafront row. Scan it.",B,{}),
("dogs","Cartoon Labrador","Key Lento",K,"inferred","At the party house in the far south-east corner of Key Lento.",B,{}),
("styles","Sunset Blush (makeup)","Key Lento",K,"inferred","Northern coast. Break into a bedroom and scan the magazine inside.",B,{}),
("stunts","Abismo Key bridge jump","Key Lento / Abismo Key",K,"inferred","Off the lower bridge linking Abismo Key and Key Lento.",B,{}),
("flamingos","Eccentric-house flamingo","Key Lento",K,"inferred","Middle of Key Lento, in the garden of an unusual-looking house.",B,{}),
("scans","Badger R&D Tower","Key Lento",K,"inferred","Big concrete tower just west of the Pay 'n' Spray.",B,{}),
("scans","Thicc Herbie blimp","Maroon Key",K,"inferred","Scan it from the viewpoint car park on the west side of Abismo Key.",B,{}),
("underwater","Crashed plane","East of Corsair Key",K,"inferred","Underwater, east of the small island east of Corsair Key. A meteorite chunk sits in the fuselage.",B,{}),
("underwater","Sunken cargo ship","South-east of the helicopter wreck",None,None,"Swim in through the hole in the hull; a meteorite chunk is inside.",B,{}),
("scans","Gellhorn Funfair","Port Gellhorn",PG,"source","The big Ferris wheel at the funfair.",B,{}),
("cards","Right Wing (Red)","Port Gellhorn",PG,"source","Inside one of the bumper cars at the abandoned funfair.",B,{"set":"Right Wing"}),
("cards","ED Comics Funny Bones (Orange)","Port Gellhorn (north)",PG,"source","On top of the northern water tower.",B,{"set":"ED Comics"}),
("junkers","Wyman car — open garage","Port Gellhorn",PG,"source","In the open garage south of the Kolt & Associates stash house.",B,{}),
("junkers","Wyman wreck — Dirt Merchants road","Port Gellhorn",PG,"source","At the end of the south road beside Dirt Merchants.",B,{}),
("scans","Halloween House","Capri",None,None,"In the middle of the six-street grid south of Tortoise Lake. A livery and a flamingo are also in the garden.",B,{}),
("flamingos","La Costa flamingo","Capri (south-west)",None,None,"Outside La Costa, two blocks from Hair By Clair.",B,{}),
("scans","Gimme All Your Oil (pistol sculpture)","Vice City (north-east)",VC,"source","South of the main mall, north-east of Stockyard Speedshop.",B,{}),
("scans","Large Lure","Vice Beach (south end)",VC,"inferred","Next to the Meet the Stuntman stranger, directly south of Lucciano's.",B,{}),
("styles","Spiky Bun (hairstyle, Lucia)","Vice Beach (south end)",VC,"inferred","On the roof of the tall tower above the three clothing stores.",B,{}),
("styles","Ear Web Buzz Cut (hairstyle)","Hamlet",None,None,"Magazine inside the trailer-park house just west of Righto Cash & Carry.",B,{}),
("reading","Bombazo Magazine #2342","Hamlet",None,None,"On a toilet, ground floor of the left-most apartment row south of the prison.",B,{}),
("cards","Vice City Narcos — Nicky Mcvee (Silver)","Watson Bay",None,None,"On a fridge in a small house south-west of Top Fun Drones.",B,{"set":"Vice City Narcos"}),
("cards","Vice City Manatees — Delord Nathan Alford","Belville (north-west)",None,None,"Abandoned laundry; drop in through the hole in the roof. A safe code is reported but unconfirmed.",B,{"set":"Vice City Manatees"}),
("scans","Belville Topiary","Belville",None,None,"Hedge sculpture in a back garden south-east of the Celerica campus.",B,{}),
("cards","Vice City Narcos — Leroy Rook (Gold)","Belville",None,None,"In a bedroom safe, house south-east of the Celerica campus.",B,{"set":"Vice City Narcos"}),
("styles","Graffiti Point (tattoo)","Mount Kalaga",MK,"source","Magazine at the top of the Firewatch tower.",B,{}),
("scans","Imperial Spanish Ruins","Mount Kalaga National Park",MK,"source","Summit of the south-west peak.",B,{}),
("cards","Nine1Nine Dancers — Braelynn (Deep Red)","North Kelly County",None,None,"Inside the Hoffman Observatory on the west peak; climb the car wreck and scaffolding.",B,{"set":"Nine1Nine Dancers"}),
("meteorites","Selkie Hole chunks (x5)","Emerald Springs",None,None,"Five chunks in the flooded tunnels of the Selkie Hole. Use the scanner underwater.",B,{"count":5}),
("weapons","The Patriarch DRX","Mount Kalaga",MK,"source","Underwater south of Kalaga Reservoir, beside a sunken car.",B,{}),
("cards","Backyard Wrestling — Chico Bonez","Lake Leonida",AM,"inferred","In a box on the right side of the T-shaped pier south of the lake.",B,{"set":"Backyard Wrestling"}),
("scans","Derelict Spy Vessel (curiosity)","Permit Keys",None,None,"Southern tip of the south-east island. Holds an Assassin Nipper pistol and an old note.",B,{}),
("scans","Wreck of the Meerwunder (curiosity)","Featherstone Islands",None,None,"Huge wreck on the north side of the south-east island. A meteorite lies under the fallen mast; three flamingos on the nearby beach.",B,{}),
("scans","Hovercraft Crash (curiosity)","Sandbars",None,None,"North part of the southern-most island, north of Belpoint Island.",B,{}),
("cards","Nine1Nine Dancers — Jesina (Gold)","Vespucci Island",None,None,"Upstairs, in the room with the dog, in the mansion on the south-west edge.",B,{"set":"Nine1Nine Dancers"}),
("cards","Vice City Club de Futbol — Ian Harris (Gold)","Leaf Links",None,None,"In the garage at the west end.",B,{"set":"Vice City Club de Futbol"}),
("meteorites","Sands of Time office chunk","Waning Sands",None,None,"On the desk of the downstairs office in the Sands of Time retirement home, mid-beach.",B,{}),
("scans","St Lucia Lighthouse","Little Hardin Island",None,None,"North end of the island.",B,{}),
("cards","Backyard Wrestling — Judas Sterling","Gloriana Key",None,None,"On the roof of the abandoned stadium in the built-up south.",B,{"set":"Backyard Wrestling"}),
("cards","Vice City Manatees — Dominic Brizzolato (Gold)","Catalan Key (north-east)",None,None,"Inside the Vice City Oceanarium dome, next to the turtle in the big shark-mouth display.",B,{"set":"Vice City Manatees"}),
("meteorites","Belpoint pier chunk","Belpoint Island",None,None,"Under the pier on the north side of Belpoint Island, west of Capri.",B,{}),
("meteorites","Lonely island pair (x2)","West of Leonida Bay",None,None,"Two chunks on the small isolated island west of the bay.",B,{"count":2}),
("anomalies","Abismo Key Carcass","Abismo Key",K,"inferred","Skeleton of a strange creature on the beach at the bottom of Abismo Key, near the blimp.",B,{}),
("anomalies","Fossilized Prints","Moreau / West Kalaga",None,None,"Odd prints in the ground; a headless body lies north of them under a train bridge.",B,{}),
("anomalies","Utility Markings","Washington Beach",None,None,"A marked manhole cover. Scanning it reportedly adds you to a group chat with a character named Cal.",B,{}),
("anomalies","Unidentified Building","South of Little Hardin Island",None,None,"Fenced bunker entrance on the small sandy island to the south.",B,{}),
("unique-vehicles","Invetero Coquette (Spiderweb)","Key Lento",K,"inferred","Locked in the party-house garage (south-east Key Lento). A keypad code is reported but unconfirmed.",B,{"registerable":None}),
("unique-vehicles","Pizza-topped delivery car","Key Lento",K,"inferred","Parked in front of Cousin Carlo's.",B,{"registerable":None}),
("unique-vehicles","Nagasaki Rudolph Tao","Key Lento",K,"inferred","Outside the Christmas house west of the Fleeca bank.",B,{"registerable":None}),
("unique-vehicles","Bravado Tropic Dawn Youga","Key Lento",K,"inferred","By the dark-blue fish-decorated building south of Ammu-Nation.",B,{"registerable":None}),
("unique-vehicles","Imponte Soaring Phoenix","South of Watson Bay",None,None,"In a garage over the river south of Watson Bay.",B,{"registerable":None}),
("unique-vehicles","Vapid Brimstone Golfer","Leaf Links",None,None,"In a garage in Leaf Links.",B,{"registerable":None}),
("junkers","Raita (north Key Lento)","Key Lento",K,"inferred","North-middle Key Lento.",B,{}),
("junkers","Vapid Riata '70","Shoeless Keys",GR,"inferred","North of the Grassrivers Cafe & Deli.",B,{}),
("junkers","Raita (Southwind garden)","Southwind",None,None,"Sitting in a garden in Southwind.",B,{}),
("junkers","Reynolds kit car","Capri (north-west)",None,None,"In a garage on the north-west 'finger' of Capri.",B,{}),
("zen","Kalaga cliff meditation & base jump","Mount Kalaga",MK,"source","Below the Killtelligence Provisions tower.",B,{}),
("zen","Vinewood Beach meditation spot","Vinewood Beach",None,None,"North section of Vinewood Beach.",B,{}),
("easter-eggs","Jet Ski Dog / Dog Island","Unknown",None,None,"Reported by name; location not yet verified for this map.",G,{}),
("easter-eggs","Skunk Ape","Unknown",None,None,"Reported by name; location not yet verified for this map.",G,{}),
("easter-eggs","UFO","Unknown",None,None,"Reported by name; location not yet verified for this map.",G,{}),
("easter-eggs","Nods to GTA V and Red Dead Redemption","Unknown",None,None,"Reported by name; individual spots not yet verified.",G,{}),
]
def slug(s): return re.sub(r"[^a-z0-9]+","-",s.lower()).strip("-")
items, seen = [], set()
for cat,title,area,region,basis,hint,src,extra in rows:
    i = slug(cat+"-"+title)[:60]
    assert i not in seen, i; seen.add(i)
    it = {"id":i,"cat":cat,"title":title,"area":area,"region":region,"regionBasis":basis,
          "hint":hint,"source":src,"status":"reported","pos":None,"precision":"region" if region else "unplaced"}
    it.update(extra); items.append(it)
json.dump({"items":items}, open("data/items.json","w"), indent=1, ensure_ascii=False)
print(len(items),"items")
