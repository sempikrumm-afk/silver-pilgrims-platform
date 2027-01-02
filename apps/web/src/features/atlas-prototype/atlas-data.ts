// Data extracted verbatim from the original Atlas index.html (silver-pilgrims-atlas.-main).
// The only change is the image URL prefix, which points at the prototype public assets.
// Do not edit the values here by hand. They preserve the original map data.

export interface AtlasPlace {
  name: string;
  category: string;
  x: number | null;
  y: number | null;
  description: string;
  canonStatus?: string;
  locationType?: string;
  safeHavenStatus?: string;
  targetMap?: string;
  imageUrl?: string;
  referenceMapUrl?: string;
  referenceMapTitle?: string;
  googleDocUrl?: string;
  googleDocTitle?: string;
  calibrationSample?: unknown;
}

export interface AtlasLine {
  name?: string;
  category?: string;
  color?: string;
  weight?: number;
  opacity?: number;
  dashArray?: string;
  points?: Array<{ x: number; y: number }>;
  description?: string;
}

export interface AtlasMapConfig {
  title: string;
  subtitle: string;
  image: string;
  intro: string;
  places: AtlasPlace[];
  lines: AtlasLine[];
}

export interface JourneyRiver {
  id: string;
  name: string;
  hexes: string[];
}

export interface PerilArea {
  id: string;
  name: string;
  rating: number;
  color: string;
  hexes: string[];
}

export const maps: Record<"world" | "dolAmroth", AtlasMapConfig> = {

  world: {
    title: "The Western Lands of Middle-earth",
    subtitle: "A Map of the Known Realms",
    image: "/atlas-prototype/maps/middle-earth.png",

    intro:
      "The Western Lands of Middle-earth stretch from the northern wastes of Forodwaith to the southern reaches of Harondor. They encompass the kingdoms, wildernesses, mountains, forests, and ancient roads of the known West.",

    places: [
{
  name: "Anfalas",
  category: "Region",
  x: 573,
  y: 1085,
  description: "The Long Coast of Gondor, stretching along the Bay of Belfalas between the western lands and the River Morthond.",
  canonStatus: "established"
},
{
  name: "Andrast (Ras Morthil)",
  category: "Region",
  x: 360,
  y: 1150,
  description: "The great western peninsula of Gondor, extending into the Sea.",
  canonStatus: "established"
},
{
  name: "Belfalas",
  category: "Region",
  x: 803,
  y: 1171,
  description: "The southern coastal peninsula of Gondor, including the lands associated with the Prince of Dol Amroth.",
  canonStatus: "established"
},
{
  name: "Lamedon",
  category: "Region",
  x: 735,
  y: 994,
  description: "A rugged region beneath the southern slopes of the White Mountains, containing the valleys of the Ciril and Ringló.",
  canonStatus: "established"
},
{
  name: "Lebennin",
  category: "Region",
  x: 1019,
  y: 1159,
  description: "The Land of Five Rivers, a fertile region of southern Gondor containing Pelargir and Linhir.",
  canonStatus: "established"
},
{
  name: "Lossarnach",
  category: "Region",
  x: 1083,
  y: 1084,
  description: "A region of flowering valleys, orchards, and cultivated lands south of Minas Tirith.",
  canonStatus: "established"
},
{
  name: "Anórien",
  category: "Region",
  x: 1004,
  y: 956,
  description: "The northern lands of Gondor surrounding Minas Tirith and extending toward Rohan.",
  canonStatus: "established"
},
{
  name: "Pinnath Gelin",
  category: "Region",
  x: 664,
  y: 1051,
  description: "The Green Hills of Gondor, north of Anfalas.",
  canonStatus: "established"
},
{
  name: "Ethir Anduin",
  category: "Geographical Region",
  x: 955,
  y: 1200,
  description: "The great delta and estuary where the Anduin reaches the Bay of Belfalas.",
  canonStatus: "established"
},      
{
  name: "Pelargir",
  category: "Potential Safe Haven",
  x: 1063,
  y: 1163,
  description: "One of Gondor's great ports, situated on the Anduin. Its harbor connects the inland kingdom with the Bay of Belfalas and the wider sea.",
  locationType: "city",
  safeHavenStatus: "candidate",
  canonStatus: "established"
},
{
  name: "Linhir",
  category: "Potential Safe Haven",
  x: 922,
  y: 1147,
  description: "An important river town near the meeting of the Gilrain and Serni, with a crossing connecting the lands of southern Gondor.",
  locationType: "settlement",
  safeHavenStatus: "candidate",
  canonStatus: "established"
},
{
  name: "Calembel",
  category: "Settlement",
  x: 873,
  y: 1025,
  description: "A town in Lamedon near the fords of the Ciril, situated along important inland routes.",
  locationType: "settlement",
  canonStatus: "established"
},
{
  name: "Ethring",
  category: "Settlement",
  x: 910,
  y: 1032,
  description: "A settlement associated with the crossing of the River Ringló.",
  locationType: "settlement",
  canonStatus: "established"
},
{
  name: "Osgiliath",
  category: "Ruin",
  x: 1139,
  y: 1018,
  description: "The former capital of Gondor, spanning the Anduin. Much of the ancient city was ruined during centuries of war.",
  locationType: "ruin",
  canonStatus: "established"
},
{
  name: "Harlond",
  category: "Harbor",
  x: 1118,
  y: 1051,
  description: "The river harbor below Minas Tirith, serving vessels arriving along the Anduin.",
  locationType: "harbor",
  canonStatus: "established"
},
{
  name: "Cair Andros",
  category: "Stronghold",
  x: 1123,
  y: 971,
  description: "A fortified island in the Anduin, guarding an important crossing and approach to northern Gondor.",
  locationType: "stronghold",
  canonStatus: "established"
},
{
  name: "Edhellond",
  category: "Historical Site",
  x: 822,
  y: 1074,
  description: "An ancient Elven haven near the mouth of the Morthond, associated with the departure of the last Elves of the region.",
  locationType: "historical-site",
  canonStatus: "established"
},
{
  name: "Erech",
  category: "Historical Site",
  x: 820,
  y: 966,
  description: "An ancient place in the mountains of Gondor, where the Stone of Erech stands. It is associated with the oath sworn to Isildur.",
  locationType: "historical-site",
  canonStatus: "established"
},
{
  name: "Tolfalas",
  category: "Landmark",
  x: 885,
  y: 1235,
  description: "An island in the Bay of Belfalas, near the mouth of the Anduin.",
  locationType: "landmark",
  canonStatus: "established"
},
     {
  name: "Druadan Forest",
  category: "Landmark",
  x: 1070,
  y: 991,
  description: "An ancient forest in Anórien, home to the Drúedain.",
  canonStatus: "established"
},
{
  name: "Paths of the Dead",
  category: "Exploration Site",
  x: 833,
  y: 930,
  description: "A haunted mountain passage beneath the Dwimorberg, associated with the Dead who fulfilled their oath to Isildur.",
  canonStatus: "established"
},
{
  name: "Rammas Echor",
  category: "Fortification",
  x: 1129,
  y: 1019,
  description: "The defensive wall that once enclosed the Pelennor Fields around Minas Tirith.",
  canonStatus: "established"
   },
  {
  name: "Amon Dîn",
  category: "Beacon",
  x: 1106,
  y: 996,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
  {
  name: "Eilenach",
  category: "Beacon",
  x: 1082,
  y: 991,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
 {
  name: "Erelas",
  category: "Beacon",
  x: 1024,
  y: 988,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
 {
  name: "Min-Rimmon",
  category: "Beacon",
  x: 1007,
  y: 984,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
         {
  name: "Calenhad",
  category: "Beacon",
  x: 967,
  y: 972,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
           {
  name: "Halifirien",
  category: "Beacon",
  x: 944,
  y: 960,
  description: "One of the beacon hills of Gondor, forming part of the warning chain toward Rohan.",
  canonStatus: "established"
},
      {
  name: "Westfold",
  category: "Region",
  x: 796,
  y: 845,
  description: "The western southern lands of Rohan, extending along the White Mountains toward Helm's Deep and the Gap of Rohan.",
  canonStatus: "established"
},
{
  name: "Eastfold",
  category: "Region",
  x: 889,
  y: 937,
  description: "The eastern southern lands of Rohan, extending between the Folde, White Mountains, and Fenmarch.",
  canonStatus: "established"
},
{
  name: "The Folde",
  category: "Region",
  x: 850,
  y: 867,
  description: "The central royal lands of Rohan, containing Edoras and the heart of the kingdom.",
  canonStatus: "established"
},
{
  name: "Westemnet",
  category: "Region",
  x: 867,
  y: 808,
  description: "The western plains of Rohan, extending across broad grasslands west of the Entwash.",
  canonStatus: "established"
},
{
  name: "Eastemnet",
  category: "Region",
  x: 968,
  y: 792,
  description: "The eastern plains of Rohan, extending across the grasslands east of the Entwash.",
  canonStatus: "established"
},
{
  name: "The Wold",
  category: "Region",
  x: 928,
  y: 738,
  description: "The northern uplands and grasslands of Rohan.",
  canonStatus: "established"
},
{
  name: "West-march",
  category: "Border Region",
  x: 652,
  y: 851,
  description: "The western borderlands of Rohan near the Isen and the Gap of Rohan.",
  canonStatus: "established"
},
{
  name: "Fenmarch",
  category: "Border Region",
  x: 961,
  y: 946,
  description: "The marshy eastern borderland near the Mering Stream, between Rohan and Anórien.",
  canonStatus: "established"
},
   
{
  name: "Aldburg",
  category: "Potential Safe Haven",
  x: 855,
  y: 918,
  description: "An important settlement of the Eastfold and the former home of Eorl the Young.",
  locationType: "settlement",
  safeHavenStatus: "candidate",
  canonStatus: "established"
},
{
  name: "Helm's Deep",
  category: "Landmark",
  x: 760,
  y: 851,
  description: "A deep valley in the White Mountains, guarded by the Hornburg and Deeping Wall.",
  canonStatus: "established"
},
{
  name: "Dunharrow",
  category: "Exploration Site",
  x: 818,
  y: 896,
  description: "An ancient mountain refuge in the White Mountains, reached through Harrowdale.",
  canonStatus: "established"
},
{
  name: "Upbourn",
  category: "Settlement",
  x: 844,
  y: 908,
  description: "A small settlement in Harrowdale, north of Underharrow.",
  canonStatus: "established"
},
{
  name: "Underharrow",
  category: "Settlement",
  x: 865,
  y: 907,
  description: "A small settlement in Harrowdale, below Upbourn.",
  canonStatus: "established"
},
{
  name: "Isengard",
  category: "Stronghold",
  x: 702,
  y: 771,
  description: "The ancient ring-shaped fortress at the southern end of the Misty Mountains, containing Orthanc.",
  canonStatus: "established"
},
{
  name: "Tarnost",
  category: "Settlement",
  x: 927,
  y: 1078,
  description: "A settlement or fortified town in Belfalas, associated with the Hills of Tarnost. It lay east of Dol Amroth, in the northern foothills of the mountains of Belfalas. Its precise location and status are uncertain.",
  canonStatus: "attested-in-notes"
},
{
  name: "Argonath",
  category: "Landmark",
  x: 1017,
  y: 848,
  description: "The Pillars of the Kings: two enormous stone statues of Isildur and Anárion standing on either side of the River Anduin at the northern entrance to Nen Hithoel. Built during the reign of Rómendacil II, they marked the northern boundary of Gondor.",
  canonStatus: "established"
},
      {
        name: "Dol Amroth",
        category: "City of Gondor",
        x: 780,
        y: 1130,

        description:
          "The Jewel of Belfalas. A coastal city of white stone, blue banners, and silver swans overlooking the Bay of Belfalas. It is the seat of Prince Imrahil and a great harbor of southern Gondor.",

        targetMap: "dolAmroth"
      },

      {
        name: "Minas Tirith",
        category: "Capital of Gondor",
        x: 1120,
        y: 1020,

        description:
          "The White City, standing beneath the shadow of Mount Mindolluin. It is the seat of King Elessar and the renewed Kingdom of Gondor."
      },

      {
        name: "Edoras",
        category: "Capital of Rohan",
        x: 835,
        y: 886,

        description:
          "The hilltop seat of the Kings of the Mark, crowned by Meduseld, the Golden Hall. It overlooks the broad plains of Rohan."
      },

      {
        name: "Rivendell",
        category: "Elven refuge",
        x: 807,
        y: 337,

        description:
          "The Last Homely House east of the Sea, hidden in a sheltered valley of the Misty Mountains. It is a place of learning, refuge, and ancient Elven lore."
      }
    ],
    lines: []
  },

  dolAmroth: {
    title: "Dol Amroth",
    subtitle: "The Jewel of Belfalas",

    image: "/atlas-prototype/maps/dol-amroth.jpg",

    intro:
      "Dol Amroth rises upon a rocky headland above the Bay of Belfalas. Its white stone buildings, harbor, towers, and blue-and-silver banners mark it as one of Gondor's great southern cities.",

    places: [

      {
        name: "The Harbor",
        category: "Trade and seafaring",
        x: null,
        y: null,

        description:
          "A busy harbor filled with merchant vessels, fishing boats, sailors, dockworkers, and harbor guards. It connects Dol Amroth with settlements throughout the Bay of Belfalas."
      },

      {
        name: "The Prince's Citadel",
        category: "Seat of the Prince",
        x: null,
        y: null,

        description:
          "The great fortress and residence of Prince Imrahil, overlooking the city and the bay. Its halls house the Prince's court, retainers, guards, and visiting dignitaries."
      },

      {
        name: "The Great Market",
        category: "Commerce and crafts",
        x: null,
        y: null,

        description:
          "A lively collection of stalls, workshops, merchants, and traders. Visitors can purchase provisions, travel equipment, maps, clothing, and other necessities."
      },

      {
        name: "The Swan Knights' Hall",
        category: "Military and tradition",
        x: null,
        y: null,

        description:
          "The gathering place of the Swan Knights, the renowned knights of Dol Amroth. Their blue-and-silver heraldry represents the martial traditions of the Prince's household."
      },

      {
        name: "The Archives and House of Lore",
        category: "History and scholarship",
        x: null,
        y: null,

        description:
          "A quiet place of scrolls, records, genealogies, maps, and old histories. Scholars preserve knowledge of Gondor, Númenor, and the ancient peoples of Middle-earth."
      },

      {
        name: "The Sea-ward Tower",
        category: "Coastal lookout",
        x: null,
        y: null,

        description:
          "An old coastal tower overlooking the harbor and open sea. Its watchers keep an eye on approaching ships, changing weather, and dangers along the coast."
      },

      {
        name: "The Harbor Inns",
        category: "Food and lodging",
        x: null,
        y: null,

        description:
          "Taverns and inns serving sailors, merchants, travelers, and local residents. News travels quickly here, along with songs, rumors, and stories from distant lands."
      }

    ],
    lines: []
  },

};

export const JOURNEY_HEX_GRID = {
  originX: 548.26085,
  originY: 599.68008,
  qStepX: 21.23628,
  qStepY: 0.03166,
  rStepX: 10.61089,
  rStepY: 18.33642,
  radius: 12.23727,
  rotationDegrees: 0.08543
};

export const JOURNEY_HEX_DEFAULT_STYLE = {
  color: "transparent",
  weight: 0,
  opacity: 0,
  fill: false,
  fillColor: "#dfc99e",
  fillOpacity: 0
};

export const JOURNEY_IMPORTED_RIVERS: JourneyRiver[] = [{"id":"river-river-lune","name":"River Lune","hexes":["-3,-29","-2,-29","-2,-28","-2,-27","-2,-26","-3,-25","-4,-24","-4,-23","-4,-22","-5,-21","-5,-20","-6,-19","-6,-18","-7,-18","-7,-17","-8,-17","-9,-16","-10,-15"]},{"id":"river-brandywine","name":"Brandywine","hexes":["0,-19","1,-19","2,-19","3,-19","3,-18","2,-18","1,-17","0,-16","0,-15","0,-14","-1,-13","-1,-12","0,-12","0,-11","-1,-10","0,-10","-1,-9","-2,-8","-3,-7","-4,-7","-5,-6","-6,-6","-7,-5","-8,-5","-8,-4","-9,-3","-10,-2","-10,-3","-11,-3","-12,-3"]},{"id":"river-greyflood","name":"Greyflood","hexes":["2,-3","1,-2","0,-2","-1,-1","-2,-1","-3,0","-4,1","-5,2","-6,3","-7,3","-8,4","-9,5","-10,6","-11,7"]},{"id":"river-mitheithel","name":"Mitheithel","hexes":["14,-15","14,-14","13,-13","12,-12","12,-11","11,-10","11,-9","10,-9","10,-8","9,-7","8,-7","7,-6","6,-6","5,-5","4,-4","3,-4","3,-3","2,-3"]},{"id":"river-bruinen","name":"Bruinen","hexes":["18,-14","18,-13","17,-13","16,-12","15,-11","14,-10","13,-10","12,-9","11,-8","10,-8"]},{"id":"river-glanduin","name":"Glanduin","hexes":["9,-3","8,-2","7,-2","6,-2","5,-2","6,-3","5,-3","4,-3","3,-3","2,-3"]},{"id":"river-greylin","name":"Greylin","hexes":["31,-26","30,-25","29,-24","28,-23","27,-23"]},{"id":"river-langwell","name":"Langwell","hexes":["26,-24","27,-24","27,-23"]},{"id":"river-longflood","name":"Longflood","hexes":["27,-23","28,-23","28,-22","28,-21","28,-20","27,-19","27,-18"]},{"id":"river-forest-river","name":"Forest River","hexes":["32,-24","32,-23","32,-22","33,-22","34,-22"]},{"id":"river-anduin","name":"Anduin","hexes":["27,-18","27,-17","27,-16","26,-15","27,-15","26,-14","26,-13","26,-12","25,-11","25,-10","24,-9","23,-8","23,-7","22,-6","22,-5","21,-4","20,-4","19,-3","19,-4","19,-2","18,-2","18,-1","17,-1","17,0","16,1","17,1","16,2","17,2","17,3","18,3","18,4","19,3","19,4","18,5","17,5","17,6","18,6","19,5","19,6","18,7","17,8","18,8","18,9","17,10","16,11","16,12","15,13","15,14","15,15","15,16","14,17","15,17","14,18","15,18","15,19","16,19","16,20","17,20","17,21","17,22","16,23","15,24","14,25","14,26","14,27","13,28","12,29","11,30","10,30","9,31","8,31","7,31","6,32","5,32","4,33","3,33","4,32","3,32"]},{"id":"river-gladden","name":"Gladden","hexes":["20,-9","21,-9","22,-9","23,-9","24,-9","25,-10"]},{"id":"river-celebrant","name":"Celebrant","hexes":["14,-3","14,-2","15,-2","14,-1","15,-1","15,0","16,0","17,0","17,-1"]},{"id":"river-limlight","name":"Limlight","hexes":["14,3","15,2","16,2","17,2","17,3","18,3"]},{"id":"river-entwash","name":"Entwash","hexes":["10,7","10,8","9,9","10,9","11,9","11,10","11,11","10,12","10,13","9,14","9,15","8,16","9,16","9,17","10,17","10,18","11,18","12,18","12,19","13,18","13,19","14,18","15,18","15,19"]},{"id":"river-isen","name":"Isen","hexes":["3,9","3,10","2,11","2,12","1,13","0,13","-1,13","-2,13","-3,13","-4,14","-5,14","-6,14","-7,14","-8,15","-9,15","-9,14","-10,14","-10,13","-11,13","-12,14","-13,14","-14,15"]},{"id":"river-adorn","name":"Adorn","hexes":["-6,16","-6,15","-5,14","-4,14","-3,14"]},{"id":"river-lefnui","name":"Lefnui","hexes":["-10,22","-11,23","-11,22","-11,21","-12,22","-13,22","-13,23","-14,23","-14,24","-15,25","-16,26","-15,26"]},{"id":"river-morthond","name":"Morthond","hexes":["0,22","-1,23","-2,23","-2,24","-2,25","-1,24","0,24","0,25","0,26","-1,26"]},{"id":"river-ciril","name":"Ciril","hexes":["3,24","2,25","3,25","4,24"]},{"id":"river-ringlo","name":"Ringló","hexes":["6,23","5,24","4,24","3,25","2,25","1,25","0,26","-1,26"]},{"id":"river-gilrain","name":"Gilrain","hexes":["9,23","9,24","8,25","7,26","6,27","5,28","5,29","4,29","3,30"]},{"id":"river-serni","name":"Serni","hexes":["10,25","9,26","8,27","7,28","6,29","5,30","4,30","5,29","4,29","3,30"]},{"id":"river-celos","name":"Celos","hexes":["11,23","11,24","12,24","11,25","11,26"]},{"id":"river-sirith","name":"Sirith","hexes":["11,26","10,27","10,28","10,29","9,30"]},{"id":"river-erui","name":"Erui","hexes":["15,23","15,24","14,25","14,26","13,26","14,27","13,28","12,29","12,28","11,30","10,30"]},{"id":"river-poros","name":"Poros","hexes":["15,29","14,29","14,28","13,28","12,29","11,30","10,30","9,31","8,31"]}];

export const JOURNEY_IMPORTED_OVERRIDES: Record<string, string> = {
  "-17,50": "dark",
  "-18,51": "dark",
  "-18,52": "dark",
  "-19,53": "dark",
  "-18,53": "dark",
  "-17,53": "dark",
  "-19,54": "dark",
  "-20,54": "dark",
  "-20,55": "dark",
  "-21,56": "dark",
  "-16,54": "dark",
  "-14,54": "dark",
  "-14,53": "dark",
  "-15,54": "dark",
  "-13,49": "dark",
  "-12,49": "dark",
  "-10,48": "dark",
  "-9,47": "dark",
  "-6,45": "dark",
  "-5,44": "dark",
  "-4,44": "wild",
  "-3,44": "wild",
  "-2,44": "wild",
  "-4,43": "wild",
  "-3,41": "wild",
  "-2,39": "wild",
  "-1,37": "wild",
  "4,33": "wild",
  "5,33": "wild",
  "-6,27": "wild",
  "-7,27": "wild",
  "-8,27": "wild",
  "-9,27": "wild",
  "-11,28": "wild",
  "-12,28": "wild",
  "-14,29": "wild",
  "-15,30": "wild",
  "-16,30": "wild",
  "-16,29": "wild",
  "-4,27": "wild",
  "-5,27": "wild",
  "-3,27": "wild",
  "-2,27": "wild",
  "-3,28": "border",
  "-2,29": "border",
  "-2,28": "wild",
  "-1,28": "wild",
  "-1,29": "border",
  "-2,31": "impassable",
  "-2,30": "impassable",
  "-1,30": "impassable",
  "0,29": "impassable",
  "0,28": "impassable",
  "1,29": "impassable",
  "2,28": "impassable",
  "3,27": "impassable",
  "2,27": "impassable",
  "1,28": "wild",
  "-1,19": "impassable",
  "1,19": "impassable",
  "2,19": "impassable",
  "2,23": "impassable",
  "2,22": "impassable",
  "3,21": "impassable",
  "6,22": "impassable",
  "7,21": "impassable",
  "8,22": "impassable",
  "8,21": "impassable",
  "8,20": "impassable",
  "7,20": "impassable",
  "6,20": "impassable",
  "5,20": "impassable",
  "4,20": "impassable",
  "4,21": "impassable",
  "5,19": "impassable",
  "4,19": "impassable",
  "3,19": "impassable",
  "6,19": "impassable",
  "6,21": "border",
  "5,21": "border",
  "3,20": "border",
  "-2,19": "border",
  "-6,22": "impassable",
  "-5,21": "impassable",
  "-7,22": "wild",
  "-6,21": "impassable",
  "-5,20": "impassable",
  "-4,19": "impassable",
  "-9,19": "impassable",
  "-8,18": "impassable",
  "-7,18": "impassable",
  "-7,19": "impassable",
  "-6,18": "impassable",
  "-5,18": "impassable",
  "-4,18": "impassable",
  "-8,19": "impassable",
  "-2,18": "impassable",
  "-3,18": "impassable",
  "-1,18": "impassable",
  "-1,17": "impassable",
  "0,17": "impassable",
  "0,18": "impassable",
  "1,18": "impassable",
  "1,17": "impassable",
  "1,16": "impassable",
  "0,16": "impassable",
  "2,16": "impassable",
  "2,17": "impassable",
  "2,18": "impassable",
  "3,18": "impassable",
  "4,18": "impassable",
  "4,17": "impassable",
  "3,17": "impassable",
  "4,16": "impassable",
  "3,16": "impassable",
  "3,15": "impassable",
  "2,15": "impassable",
  "3,14": "impassable",
  "1,14": "impassable",
  "2,14": "impassable",
  "1,15": "impassable",
  "7,19": "border",
  "8,19": "border",
  "8,18": "border",
  "8,15": "wild",
  "4,13": "border",
  "5,13": "border",
  "5,14": "border",
  "6,14": "border",
  "11,19": "border",
  "10,20": "border",
  "14,23": "impassable",
  "13,23": "impassable",
  "13,22": "impassable",
  "12,23": "impassable",
  "12,22": "impassable",
  "11,23": "impassable",
  "11,24": "border",
  "10,24": "impassable",
  "10,23": "impassable",
  "11,22": "impassable",
  "10,22": "impassable",
  "9,23": "impassable",
  "9,22": "impassable",
  "10,21": "impassable",
  "9,21": "impassable",
  "9,20": "impassable",
  "11,21": "impassable",
  "8,24": "impassable",
  "17,21": "wild",
  "18,20": "wild",
  "17,20": "wild",
  "12,29": "wild",
  "17,23": "border",
  "-13,20": "impassable",
  "-14,21": "impassable",
  "-15,21": "impassable",
  "-15,22": "impassable",
  "-16,23": "impassable",
  "-17,24": "impassable",
  "-16,24": "impassable",
  "-17,25": "impassable",
  "-18,26": "impassable",
  "-19,27": "impassable",
  "-19,26": "impassable",
  "-20,27": "impassable",
  "-21,28": "impassable",
  "-19,24": "dark",
  "-20,25": "dark",
  "-21,26": "dark",
  "-22,27": "dark",
  "-23,28": "dark",
  "-24,29": "dark",
  "-25,29": "dark",
  "-26,30": "dark",
  "-27,31": "dark",
  "-26,31": "dark",
  "-25,30": "dark",
  "-25,31": "dark",
  "-24,31": "dark",
  "-22,30": "dark",
  "-20,30": "dark",
  "-18,30": "dark",
  "-19,30": "dark",
  "-16,33": "impassable",
  "-14,35": "impassable",
  "-13,36": "impassable",
  "-10,35": "impassable",
  "-13,38": "impassable",
  "-12,39": "impassable",
  "-12,41": "impassable",
  "-3,36": "wild",
  "-2,36": "wild",
  "-1,35": "wild",
  "-1,34": "wild",
  "-2,34": "wild",
  "-3,35": "wild",
  "-2,35": "wild",
  "-2,33": "wild",
  "1,34": "wild",
  "-1,36": "wild",
  "1,35": "wild",
  "0,33": "wild",
  "1,31": "wild",
  "-1,32": "wild",
  "-3,34": "wild",
  "4,26": "wild",
  "23,12": "wild",
  "8,9": "wild",
  "6,12": "wild",
  "7,9": "wild",
  "1,12": "wild",
  "0,12": "wild",
  "-1,12": "wild",
  "-1,11": "wild",
  "-2,11": "wild",
  "-2,10": "wild",
  "-1,9": "wild",
  "-1,8": "wild",
  "-1,7": "wild",
  "-2,6": "dark",
  "-7,6": "wild",
  "-8,7": "wild",
  "0,10": "impassable",
  "1,10": "impassable",
  "2,9": "impassable",
  "5,10": "impassable",
  "5,9": "impassable",
  "4,9": "impassable",
  "5,8": "impassable",
  "4,8": "impassable",
  "2,8": "dark",
  "3,8": "impassable",
  "5,7": "impassable",
  "4,7": "impassable",
  "5,6": "impassable",
  "6,6": "impassable",
  "6,5": "impassable",
  "7,5": "impassable",
  "7,4": "impassable",
  "5,4": "impassable",
  "7,3": "impassable",
  "6,4": "impassable",
  "8,3": "impassable",
  "9,2": "impassable",
  "8,2": "impassable",
  "8,4": "impassable",
  "10,1": "impassable",
  "9,1": "impassable",
  "10,0": "impassable",
  "11,0": "impassable",
  "12,-1": "impassable",
  "11,-1": "impassable",
  "12,-2": "impassable",
  "12,-3": "impassable",
  "13,-3": "impassable",
  "16,-3": "impassable",
  "16,-4": "impassable",
  "16,-5": "impassable",
  "16,-6": "impassable",
  "13,-5": "impassable",
  "16,-7": "impassable",
  "17,-8": "impassable",
  "18,-8": "impassable",
  "18,-9": "impassable",
  "18,-10": "impassable",
  "19,-10": "impassable",
  "20,-10": "impassable",
  "20,-11": "impassable",
  "19,-11": "impassable",
  "21,-8": "wild",
  "21,-12": "impassable",
  "20,-12": "impassable",
  "21,-13": "impassable",
  "22,-13": "impassable",
  "23,-14": "impassable",
  "22,-14": "impassable",
  "27,-13": "wild",
  "28,-14": "wild",
  "26,-16": "wild",
  "25,-16": "wild",
  "26,-17": "wild",
  "25,-17": "impassable",
  "23,-16": "impassable",
  "24,-16": "impassable",
  "24,-17": "impassable",
  "22,-17": "dark",
  "23,-17": "impassable",
  "24,-18": "impassable",
  "25,-18": "impassable",
  "25,-19": "impassable",
  "25,-20": "impassable",
  "26,-21": "impassable",
  "25,-21": "impassable",
  "28,-19": "wild",
  "28,-20": "wild",
  "27,-19": "wild",
  "29,-20": "wild",
  "30,-20": "wild",
  "30,-21": "wild",
  "27,-18": "wild",
  "29,-19": "border",
  "29,-18": "border",
  "29,-17": "border",
  "29,-16": "border",
  "35,-17": "impassable",
  "36,-17": "impassable",
  "37,-17": "impassable",
  "30,-6": "border",
  "31,-7": "border",
  "31,-6": "border",
  "31,-5": "border",
  "32,-5": "border",
  "33,-6": "border",
  "30,-1": "wild",
  "20,0": "wild",
  "20,1": "wild",
  "21,1": "wild",
  "12,1": "wild",
  "14,-1": "wild",
  "24,-22": "impassable",
  "25,-22": "impassable",
  "26,-22": "impassable",
  "26,-23": "impassable",
  "25,-23": "impassable",
  "26,-24": "impassable",
  "25,-24": "impassable",
  "21,-22": "impassable",
  "20,-22": "impassable",
  "20,-23": "impassable",
  "28,-25": "impassable",
  "29,-25": "impassable",
  "30,-25": "impassable",
  "31,-22": "wild",
  "32,-23": "wild",
  "30,-24": "wild",
  "34,-24": "wild",
  "35,-24": "wild",
  "36,-24": "wild",
  "37,-22": "wild",
  "38,-22": "wild",
  "38,-21": "wild",
  "36,-21": "wild",
  "41,-22": "wild",
  "31,-25": "impassable",
  "32,-25": "impassable",
  "34,-25": "impassable",
  "33,-25": "impassable",
  "36,-25": "impassable",
  "37,-25": "impassable",
  "38,-25": "impassable",
  "39,-26": "impassable",
  "38,-26": "impassable",
  "39,-27": "dark",
  "38,-27": "dark",
  "40,-27": "impassable",
  "39,-25": "impassable",
  "37,-26": "impassable",
  "36,-26": "impassable",
  "35,-25": "impassable",
  "35,-26": "impassable",
  "24,-26": "impassable",
  "25,-27": "impassable",
  "24,-27": "impassable",
  "34,-26": "impassable",
  "33,-26": "impassable",
  "32,-26": "impassable",
  "31,-26": "impassable",
  "29,-24": "wild",
  "28,-23": "wild",
  "28,-24": "wild",
  "25,-28": "impassable",
  "23,-27": "impassable",
  "24,-28": "impassable",
  "24,-29": "impassable",
  "23,-28": "impassable",
  "23,-29": "impassable",
  "22,-28": "impassable",
  "22,-29": "impassable",
  "21,-28": "impassable",
  "21,-29": "impassable",
  "20,-28": "impassable",
  "10,-20": "wild",
  "10,-19": "wild",
  "12,-22": "dark",
  "13,-17": "dark",
  "14,-16": "wild",
  "14,-17": "dark",
  "14,-14": "wild",
  "15,-14": "wild",
  "14,-10": "wild",
  "13,-10": "wild",
  "8,-7": "dark",
  "9,-7": "dark",
  "8,-11": "dark",
  "7,-10": "dark",
  "3,-9": "dark",
  "7,-13": "wild",
  "6,-13": "wild",
  "5,-13": "wild",
  "4,-13": "wild",
  "9,-14": "dark",
  "10,-14": "wild",
  "1,-9": "wild",
  "-1,-8": "wild",
  "-1,-9": "wild",
  "-2,-8": "wild",
  "-3,-8": "wild",
  "-4,-8": "wild",
  "-7,-8": "wild",
  "-11,-3": "wild",
  "-9,-5": "wild",
  "-9,-4": "dark",
  "-9,-3": "dark",
  "-12,-6": "dark",
  "-12,-5": "wild",
  "-7,-11": "border",
  "-8,-6": "wild",
  "-18,2": "dark",
  "-19,1": "dark",
  "-18,0": "wild",
  "-17,-1": "wild",
  "-16,-1": "wild",
  "-19,0": "wild",
  "-4,-17": "wild",
  "-5,-16": "wild",
  "-7,-15": "wild",
  "-8,-16": "wild",
  "-11,-16": "dark",
  "-10,-17": "wild",
  "-9,-17": "wild",
  "-13,-11": "impassable",
  "-15,-9": "impassable",
  "-14,-10": "impassable",
  "-15,-7": "impassable",
  "-16,-7": "impassable",
  "-15,-8": "dark",
  "-16,-8": "impassable",
  "-16,-5": "impassable",
  "-16,-4": "impassable",
  "-16,-3": "impassable",
  "-17,-4": "impassable",
  "-17,-5": "impassable",
  "-17,-6": "impassable",
  "-2,-32": "impassable",
  "-1,-32": "impassable",
  "-2,-31": "impassable",
  "-3,-31": "impassable",
  "-4,-31": "impassable",
  "-7,-24": "wild",
  "-17,3": "dark",
  "-18,5": "dark",
  "-18,6": "dark",
  "-14,3": "dark",
  "-15,4": "dark",
  "-16,6": "dark",
  "-17,8": "dark",
  "-16,10": "dark",
  "-14,9": "wild",
  "-13,9": "wild",
  "-13,10": "dark",
  "-14,12": "dark",
  "-16,15": "dark",
  "-16,16": "dark",
  "-16,17": "dark",
  "-18,21": "dark",
  "-24,30": "dark",
  "-15,26": "wild",
  "-12,22": "wild",
  "-10,19": "impassable",
  "-3,19": "impassable",
  "19,21": "impassable",
  "19,22": "impassable",
  "18,24": "impassable",
  "20,19": "impassable",
  "21,18": "impassable",
  "21,17": "impassable",
  "22,16": "impassable",
  "23,-11": "wild",
  "16,-23": "dark",
  "25,-25": "impassable",
  "40,-25": "impassable",
  "41,-27": "impassable",
  "41,-26": "dark",
  "43,-27": "impassable",
  "42,-27": "impassable",
  "2,-32": "dark",
  "2,-31": "dark",
  "5,-32": "dark",
  "7,-32": "dark",
  "-22,0": "wild",
  "-21,0": "wild",
  "-20,0": "wild",
  "-23,-1": "wild",
  "-23,-2": "wild",
  "-23,-3": "wild",
  "-23,-4": "wild",
  "-18,-5": "wild",
  "-18,-6": "wild",
  "-18,-7": "wild",
  "-19,-6": "wild",
  "-19,-5": "wild",
  "-17,-8": "wild",
  "-20,-4": "border",
  "-26,7": "impassable",
  "-25,6": "impassable",
  "-23,10": "impassable",
  "-22,11": "impassable",
  "-21,14": "impassable",
  "-22,13": "impassable",
  "-21,16": "impassable",
  "-13,-15": "impassable",
  "-14,-15": "impassable",
  "-14,-16": "impassable",
  "-13,-16": "impassable",
  "-13,-17": "impassable",
  "-13,-18": "impassable",
  "-12,-18": "impassable",
  "-12,-20": "impassable",
  "-11,-20": "impassable",
  "-11,-21": "impassable",
  "-11,-22": "impassable",
  "-13,-21": "impassable",
  "-9,-26": "impassable",
  "-8,-27": "impassable",
  "-9,-27": "impassable",
  "-10,-24": "impassable",
  "-9,-24": "impassable",
  "-10,-23": "impassable",
  "-10,-22": "impassable",
  "-7,-29": "impassable",
  "-5,-31": "impassable",
  "-4,-30": "dark",
  "-6,-30": "impassable",
  "-5,-30": "impassable",
  "-8,-29": "impassable",
  "-9,-29": "impassable",
  "-6,-32": "dark",
  "-7,-32": "dark",
  "-9,-31": "dark",
  "-12,-21": "impassable",
  "-15,-16": "wild",
  "-14,-17": "wild",
  "-14,-18": "wild",
  "-15,-17": "wild",
  "-13,-19": "wild",
  "-13,-20": "wild",
  "-12,-26": "wild",
  "-13,-25": "wild",
  "-11,-23": "wild",
  "-12,-22": "wild",
  "-12,-23": "wild",
  "-11,-24": "wild",
  "-11,-25": "wild",
  "-11,-26": "wild",
  "-11,-27": "wild",
  "-12,-27": "wild",
  "3,-26": "dark",
  "5,-5": "dark",
  "5,-2": "dark",
  "-7,21": "wild",
  "-4,22": "wild",
  "-5,23": "wild",
  "-6,23": "wild",
  "-3,53": "wild",
  "8,-2": "wild",
  "6,0": "wild",
  "7,-1": "wild",
  "5,1": "wild",
  "28,0": "wild",
  "26,1": "wild",
  "3,34": "wild",
  "2,34": "wild",
  "2,33": "wild",
  "1,32": "wild",
  "-17,19": "dark",
  "-15,13": "dark",
  "-13,11": "dark",
  "-15,5": "dark",
  "-18,-4": "wild",
  "-18,-3": "wild",
  "-16,-16": "wild",
  "-11,-28": "wild",
  "-4,-29": "dark",
  "-4,-28": "wild",
  "-2,-29": "wild",
  "-1,-29": "wild",
  "-3,-29": "wild",
  "22,-3": "wild",
  "17,-27": "dark",
  "-12,-15": "impassable",
  "-14,-14": "impassable",
  "-8,-5": "wild",
  "-6,-7": "wild",
  "-18,-2": "wild",
  "-17,-2": "wild",
  "-17,-3": "wild",
  "-16,-2": "wild",
  "-17,-7": "impassable",
  "-16,-6": "impassable",
  "-1,-15": "border",
  "0,-16": "border",
  "8,32": "dark",
  "19,-14": "wild",
  "-9,-25": "impassable",
  "-10,-25": "impassable",
  "-10,-26": "wild",
  "-10,-27": "dark"
};

export const JOURNEY_MANUAL_CLASSES: Record<string, { id: string; label: string; color: string }> = {
  dark: { id: "dark", label: "Dark Lands", color: "#b65d43" },
  border: { id: "border", label: "Border Lands", color: "#87964f" },
  wild: { id: "wild", label: "Wild Lands", color: "#d5b77f" },
  impassable: { id: "impassable", label: "Impassable", color: "#77736e" }
};

export const JOURNEY_LAND_CLASSES = [
  { id: "dark", label: "Dark Lands", color: "#b65d43", rgb: [147, 97, 68] as [number, number, number] },
  { id: "border", label: "Border Lands", color: "#87964f", rgb: [138, 122, 82] as [number, number, number] },
  { id: "wild", label: "Wild Lands", color: "#d5b77f", rgb: [169, 141, 107] as [number, number, number] }
];

export const JOURNEY_TERRAIN_TYPES: Record<string, { id: string; label: string; dc: number; color: string }> = {
  road: { id: "road", label: "Road", dc: 10, color: "#c49a54" },
  open: { id: "open", label: "Open Terrain", dc: 15, color: "#d5b77f" },
  hard: { id: "hard", label: "Hard Terrain", dc: 20, color: "#806c55" }
};

export const JOURNEY_PERIL_COLORS = ["#9a5744", "#8a7448", "#667d70", "#75658d", "#9a7554", "#587d8a", "#8b6b72", "#7e8050"];

export const JOURNEY_IMPORTED_EVENT_TERRAIN: Record<string, string> = {"-16,33":"hard","-3,29":"road","-2,28":"road","-1,28":"road","-1,27":"road","0,26":"road","1,26":"road","2,26":"road","3,25":"road","4,25":"road","5,24":"road","5,25":"road","5,23":"road","4,23":"road","6,26":"road","5,26":"road","5,27":"road","4,28":"road","4,29":"road","3,29":"road","3,30":"road","4,30":"road","4,31":"road","5,31":"road","6,30":"road","7,30":"road","7,31":"road","8,31":"road","9,31":"road","10,30":"road","11,29":"road","12,28":"road","12,27":"road","13,26":"road","14,25":"road","15,24":"road","16,23":"road","15,23":"road","16,22":"road","16,21":"road","15,21":"road","14,21":"road","13,21":"road","12,21":"road","12,20":"road","10,20":"road","9,20":"road","9,19":"road","8,19":"road","7,19":"road","7,18":"road","6,18":"road","6,17":"road","6,16":"road","6,15":"road","5,15":"road","4,15":"road","4,14":"road","3,13":"road","3,12":"road","2,12":"road","2,13":"road","1,12":"road","0,12":"road","-1,12":"road","-1,11":"road","-2,11":"road","-2,10":"road","-1,9":"road","-1,8":"road","-1,7":"road","-1,6":"road","0,5":"road","1,4":"road","1,3":"road","1,2":"road","2,1":"road","2,0":"road","2,-1":"road","2,-2":"road","2,-3":"road","2,-4":"road","2,-5":"road","2,-6":"road","1,-5":"road","1,-6":"road","1,-7":"road","1,-8":"road","0,-8":"road","1,-9":"road","1,-10":"road","2,-11":"road","3,-12":"road","3,-13":"road","3,-14":"road","2,-14":"hard","3,-15":"road","2,-15":"road","1,-14":"hard","0,-14":"road","-1,-14":"road","-2,-14":"road","-2,-13":"road","-3,-13":"road","-4,-13":"road","-5,-13":"road","-6,-13":"road","-4,-12":"road","-4,-11":"road","-3,-12":"road","-3,-11":"road","-3,-10":"road","-3,-9":"road","-2,-9":"road","-1,-9":"road","-1,-8":"road","0,-9":"road","4,-13":"road","4,-14":"road","5,-13":"road","5,-14":"road","6,-13":"road","7,-13":"road","8,-13":"road","9,-13":"road","10,-14":"road","10,-13":"road","11,-14":"road","12,-14":"hard","14,-14":"road","13,-14":"hard","15,-14":"road","16,-14":"road","17,-14":"road","18,-14":"road","19,-14":"road","24,-15":"hard","25,-14":"open","25,-15":"road","26,-15":"road","27,-15":"road","28,-15":"road","30,-15":"road","29,-15":"road","31,-15":"road","32,-15":"road","33,-15":"road","34,-15":"road","35,-15":"road","36,-15":"road","37,-15":"road","4,-15":"road","4,-16":"road","5,-17":"road","5,-18":"road","5,-19":"road","-7,-13":"road","-8,-13":"road","-9,-13":"road","-10,-13":"road","-11,-13":"road","-10,-14":"road","-10,-15":"road","-11,-15":"road","-12,-14":"road","3,1":"road","4,0":"road","5,-1":"road","6,-2":"road","7,-2":"road","8,-3":"road","9,-4":"road","10,-5":"road","11,-6":"road","11,-7":"road","12,-8":"road","13,-9":"road","14,-10":"road","15,-11":"road","10,-4":"road","11,-4":"road","11,-15":"road","11,-16":"road","12,-17":"road","12,-18":"road","13,-19":"road","14,-19":"road","15,-20":"road","15,-21":"road","16,-22":"road","17,-23":"road","18,-23":"road","19,-24":"hard","20,-24":"hard","21,-25":"road","22,-25":"road","23,-25":"road","24,-25":"road","25,-26":"hard","20,-25":"road","21,-26":"road","20,-26":"road","20,-27":"road","19,-27":"road","18,-27":"road","18,-28":"road","-3,10":"road","-4,10":"road","-5,10":"road","-6,10":"road","-7,10":"road","-8,10":"road","-9,10":"road","-9,9":"road","-10,9":"road","-10,8":"road","-10,7":"road","-10,11":"road","-11,12":"road","-12,13":"road","-12,14":"road","-12,15":"road","-12,16":"road","-12,17":"road","-12,19":"road","-12,18":"road","-11,19":"road","-11,20":"road","-10,20":"road","-10,21":"road","-9,21":"road","-9,22":"road","-9,23":"road","-8,23":"road","-7,23":"road","-6,23":"road","-11,18":"road","-10,17":"road","-11,17":"road","-9,17":"road","-8,16":"road","-8,17":"road","-7,16":"road","-6,16":"road","-6,17":"road","-5,17":"road","-4,17":"road","-3,16":"road","-2,16":"road","-1,15":"road","-4,16":"road","0,14":"road","1,13":"road","1,21":"road","2,20":"road","0,22":"open","0,21":"road","-1,21":"road","-2,22":"road","-3,22":"road","-4,23":"road","-5,23":"road","-3,23":"road","-3,24":"road","-2,24":"road","-2,25":"road","-1,25":"road","0,25":"road","-1,26":"road","15,27":"road","15,26":"road","16,25":"road","17,23":"road","17,24":"road","14,29":"road","14,28":"road","13,30":"road","12,31":"road","12,32":"road","11,33":"road","10,34":"road","9,35":"road","8,36":"road","7,37":"road","7,38":"road","7,39":"road","7,40":"road","7,41":"road","6,42":"road","6,43":"road","7,43":"road","8,43":"road","7,45":"road","6,45":"road","5,45":"road","4,45":"road","3,46":"road","2,47":"road","1,47":"road","-1,47":"road","0,47":"road","-2,48":"road","-1,48":"road","-2,49":"road","-3,49":"road","-3,50":"road","-4,51":"road","-5,52":"road","-6,52":"road","-7,52":"road","-8,53":"road","-7,53":"road","-7,54":"road","-9,53":"road","-10,53":"road","-11,53":"road","-7,55":"road","-6,54":"road","-6,55":"road","-6,56":"road","-5,56":"road","-5,55":"road","11,17":"road","11,16":"road","12,15":"road","12,14":"road","11,14":"road","11,13":"road","11,12":"road","11,11":"road","12,10":"road","13,9":"road","14,9":"road","15,8":"road","16,7":"road","17,7":"road","18,6":"road","19,5":"road","20,5":"road","21,4":"road","21,3":"road","22,2":"road","23,2":"road","23,3":"road","24,2":"road","22,3":"road","25,2":"road","26,2":"road","28,2":"open","28,1":"road","27,2":"road","29,1":"road","30,0":"road","17,-1":"road","17,0":"road","19,-2":"road","20,-3":"road","21,-4":"road","22,-5":"road","23,-6":"road","23,-7":"road","24,-8":"road","24,-9":"road","25,-10":"road","25,-11":"road","26,-12":"road","26,-13":"road","26,-14":"road","27,-16":"road","27,-17":"road","27,-18":"road","28,-19":"road","28,-20":"road","28,-21":"road","28,-22":"open","29,-23":"road","30,-24":"road","29,-24":"road","28,-24":"road","27,-25":"open","28,-25":"hard","27,-24":"open","26,-26":"hard","26,-25":"hard","25,-25":"hard","25,-24":"hard","26,-24":"hard","25,-23":"hard","24,-22":"hard","25,-22":"hard","26,-22":"hard","25,-21":"hard","26,-21":"hard","26,-23":"hard","26,-28":"hard","25,-27":"hard","25,-28":"hard","24,-27":"hard","24,-26":"hard","23,-27":"hard","24,-28":"hard","24,-29":"hard","23,-28":"hard","23,-29":"hard","22,-28":"hard","21,-28":"hard","22,-29":"hard","21,-29":"hard","20,-28":"hard","19,-28":"hard","29,-25":"hard","30,-25":"hard","21,-22":"hard","20,-22":"hard","20,-23":"hard","19,-23":"hard","25,-20":"hard","25,-19":"hard","24,-18":"hard","25,-18":"hard","25,-17":"hard","24,-17":"hard","23,-17":"hard","23,-16":"hard","24,-16":"hard","31,-25":"hard","32,-25":"hard","33,-26":"hard","33,-25":"hard","32,-26":"hard","31,-26":"hard","30,-26":"hard","29,-26":"hard","28,-26":"hard","27,-26":"hard","27,-27":"hard","26,-27":"hard","20,-30":"hard","21,-30":"hard","20,-29":"hard","19,-29":"hard","34,-25":"hard","34,-26":"hard","35,-25":"hard","35,-26":"hard","36,-25":"hard","36,-26":"hard","37,-25":"hard","37,-26":"hard","38,-25":"hard","38,-26":"hard","39,-25":"hard","40,-25":"hard","39,-24":"road","40,-24":"hard","38,-24":"road","38,-23":"hard","37,-23":"hard","37,-24":"road","36,-23":"hard","35,-22":"hard","35,-21":"hard","34,-22":"hard","35,-23":"hard","34,-23":"hard","33,-22":"hard","32,-22":"hard","31,-21":"hard","33,-23":"hard","32,-21":"hard","33,-21":"hard","34,-21":"hard","36,-22":"hard","37,-22":"hard","38,-22":"hard","38,-21":"hard","37,-21":"hard","36,-20":"hard","36,-21":"hard","37,-20":"hard","41,-25":"hard","41,-24":"hard","42,-25":"hard","42,-24":"hard","43,-26":"hard","23,-14":"hard","22,-14":"hard","22,-15":"hard","23,-15":"hard","24,-19":"hard","24,-20":"hard","24,-21":"hard","26,-20":"hard","27,-22":"hard","27,-23":"hard","31,-20":"hard","35,-20":"hard","34,-20":"hard","33,-20":"hard","32,-20":"hard","30,-19":"hard","31,-19":"hard","32,-19":"hard","33,-19":"hard","34,-19":"hard","35,-19":"hard","36,-19":"hard","37,-19":"hard","38,-19":"hard","37,-18":"hard","38,-18":"hard","36,-18":"hard","35,-18":"hard","34,-18":"hard","33,-18":"hard","32,-18":"hard","31,-18":"hard","30,-18":"hard","31,-17":"hard","30,-17":"hard","30,-16":"hard","31,-16":"hard","32,-17":"hard","33,-17":"hard","34,-17":"hard","35,-17":"hard","36,-17":"hard","37,-17":"hard","38,-17":"hard","38,-16":"hard","37,-16":"hard","36,-16":"hard","35,-16":"hard","34,-16":"hard","33,-16":"hard","32,-16":"hard","29,-14":"hard","30,-14":"hard","28,-13":"hard","28,-12":"hard","28,-11":"hard","28,-10":"hard","28,-9":"hard","31,-14":"hard","32,-14":"hard","33,-14":"hard","34,-14":"hard","35,-14":"hard","36,-14":"hard","37,-14":"hard","36,-13":"hard","36,-12":"hard","35,-11":"hard","34,-10":"hard","33,-9":"hard","34,-9":"hard","33,-8":"hard","32,-8":"hard","31,-8":"hard","30,-7":"hard","29,-7":"hard","28,-7":"hard","27,-7":"hard","27,-8":"hard","28,-8":"hard","30,-8":"hard","29,-8":"hard","30,-9":"hard","31,-9":"hard","32,-9":"hard","29,-9":"hard","29,-10":"hard","29,-11":"hard","29,-12":"hard","29,-13":"hard","31,-13":"hard","30,-13":"hard","32,-13":"hard","33,-13":"hard","34,-13":"hard","35,-13":"hard","35,-12":"hard","34,-11":"hard","33,-10":"hard","33,-11":"hard","34,-12":"hard","33,-12":"hard","32,-11":"hard","32,-10":"hard","31,-10":"hard","30,-10":"hard","30,-11":"hard","31,-11":"hard","32,-12":"hard","31,-12":"hard","30,-12":"hard","22,-13":"hard","21,-13":"hard","21,-14":"hard","20,-13":"hard","19,-12":"hard","19,-11":"hard","19,-10":"hard","20,-11":"hard","21,-12":"hard","20,-12":"hard","21,-11":"hard","20,-10":"hard","22,-12":"hard","23,-13":"hard","24,-14":"hard","18,-10":"hard","18,-9":"hard","19,-9":"hard","18,-8":"hard","17,-8":"hard","16,-8":"hard","15,-8":"hard","14,-7":"hard","15,-7":"hard","15,-6":"hard","14,-6":"hard","13,-5":"hard","14,-5":"hard","15,-5":"hard","16,-6":"hard","16,-7":"hard","17,-7":"hard","16,-5":"hard","15,-4":"hard","16,-4":"hard","16,-3":"hard","13,-3":"hard","12,-3":"hard","13,-6":"hard","13,-7":"hard","14,-8":"hard","12,-4":"hard","13,-4":"hard","14,-4":"hard","14,-3":"hard","15,-3":"hard","14,-2":"hard","13,-2":"hard","13,-1":"hard","15,-2":"hard","17,-4":"hard","17,-5":"hard","13,0":"hard","12,0":"hard","12,-2":"hard","12,-1":"hard","11,-2":"hard","10,-1":"hard","9,0":"hard","8,1":"hard","7,2":"hard","6,3":"hard","5,4":"hard","11,0":"hard","11,-1":"hard","10,1":"hard","10,0":"hard","9,1":"hard","9,2":"hard","8,2":"hard","8,3":"hard","8,4":"hard","7,4":"hard","7,3":"hard","6,4":"hard","10,8":"hard","9,8":"hard","8,8":"hard","7,8":"hard","6,8":"hard","6,7":"hard","7,7":"hard","8,7":"hard","9,7":"hard","10,7":"hard","11,7":"hard","11,6":"hard","10,6":"hard","9,6":"hard","7,6":"hard","7,5":"hard","6,5":"hard","4,5":"hard","3,7":"hard","4,6":"hard","5,5":"hard","3,8":"hard","4,7":"hard","5,6":"hard","6,6":"hard","5,7":"hard","4,8":"hard","4,9":"hard","5,8":"hard","5,9":"hard","5,10":"hard","6,9":"hard","6,10":"hard","2,9":"hard","1,10":"hard","0,10":"hard","1,9":"hard","2,8":"hard","5,-3":"hard","4,-3":"hard","3,-3":"hard","8,-14":"hard","8,-15":"hard","8,-16":"hard","8,-17":"hard","8,-18":"hard","9,-15":"hard","9,-16":"hard","9,-17":"hard","9,-18":"hard","8,-19":"hard","9,-20":"hard","8,-20":"hard","8,-21":"hard","3,-23":"hard","3,-22":"hard","3,-24":"hard","3,-25":"hard","3,-26":"hard","2,-25":"hard","1,-25":"hard","0,-24":"hard","2,-24":"hard","2,-23":"hard","2,-22":"hard","2,-21":"hard","1,-20":"hard","5,-20":"hard","0,-19":"hard","-1,-19":"hard","-2,-19":"hard","-3,-19":"hard","-3,-20":"hard","-2,-20":"hard","-2,-21":"hard","-1,-21":"hard","-1,-22":"hard","0,-22":"hard","0,-23":"hard","1,-24":"hard","1,-23":"hard","1,-22":"hard","0,-21":"hard","1,-21":"hard","-1,-20":"hard","0,-20":"hard","-13,-11":"hard","-12,-11":"hard","-11,-12":"hard","-11,-11":"hard","-13,-10":"hard","-13,-9":"hard","-14,-8":"hard","-14,-7":"hard","-14,-6":"hard","-13,-6":"hard","-13,-7":"hard","-12,-7":"hard","-12,-6":"hard","-11,-8":"open","-11,-6":"hard","-10,-6":"hard","-11,-7":"hard","-10,-7":"hard","-9,-7":"hard","-9,-6":"hard","-15,-3":"hard","-15,-4":"hard","-16,-3":"hard","-16,-2":"hard","-16,-5":"hard","-16,-4":"hard","11,-10":"hard","12,-10":"hard","11,-9":"hard","10,-9":"hard","9,-8":"hard","10,-8":"hard","9,-7":"hard","8,-7":"hard","-17,-5":"hard","-17,-4":"hard","-16,-6":"hard","-17,-6":"hard","-18,-7":"hard","-17,-8":"hard","-16,-8":"hard","-15,-9":"hard","-14,-9":"hard","-16,-7":"hard","-15,-7":"hard","-15,-8":"hard","-14,-10":"hard","-17,-7":"hard","-18,-4":"hard","-18,-5":"hard","-18,-6":"hard","-15,-5":"hard","-15,-6":"hard","-14,-5":"hard","-13,-5":"hard","-12,-15":"hard","-13,-15":"hard","-14,-15":"hard","-14,-16":"hard","-13,-16":"hard","-13,-18":"hard","-12,-19":"hard","-12,-18":"hard","-11,-18":"hard","-11,-19":"hard","-9,-19":"road","-10,-19":"hard","-10,-17":"road","-12,-20":"hard","-11,-20":"hard","-12,-21":"hard","-11,-21":"hard","-11,-22":"hard","-10,-23":"hard","-9,-24":"hard","-10,-24":"hard","-9,-25":"hard","-10,-25":"hard","-9,-26":"hard","-8,-26":"hard","-9,-29":"hard","-8,-29":"hard","-7,-29":"hard","-5,-30":"hard","-6,-30":"hard","-9,-27":"hard","-8,-28":"hard","-7,-28":"hard","-7,-27":"hard","-8,-27":"hard","-9,-28":"hard","-7,-30":"hard","-6,-29":"hard","-6,-28":"hard","-7,-26":"hard","-8,-25":"hard","-8,-24":"hard","-9,-23":"hard","-9,-22":"hard","-10,-22":"hard","-10,-21":"hard","-14,1":"hard","-15,3":"hard","-15,2":"hard","-14,0":"hard","-13,-2":"hard","-13,-1":"hard","-16,4":"hard","-16,3":"hard","-22,29":"hard","-21,28":"hard","-21,27":"hard","-22,28":"hard","-23,29":"hard","-20,28":"hard","-20,27":"hard","-18,26":"hard","-19,26":"hard","-25,30":"hard","-26,31":"hard","-27,31":"hard","-26,30":"hard","-25,29":"hard","-24,29":"hard","-25,31":"hard","-24,31":"hard","-23,30":"hard","-22,30":"hard","-21,29":"hard","-16,24":"hard","-15,23":"hard","-17,25":"hard","-16,23":"hard","-17,24":"hard","-15,22":"hard","-15,21":"hard","-14,21":"hard","-13,20":"hard","-14,22":"hard","-15,24":"hard","-16,22":"hard","-17,23":"hard","-18,24":"hard","-10,19":"hard","-9,18":"hard","-10,18":"hard","-9,19":"hard","-8,18":"hard","-7,18":"hard","-7,19":"hard","-6,18":"hard","-5,18":"hard","-4,18":"hard","-4,19":"hard","-5,20":"hard","-6,21":"hard","-6,22":"hard","-5,21":"hard","-3,18":"hard","-2,18":"hard","-3,17":"hard","-2,17":"hard","-1,17":"hard","-1,18":"hard","-1,19":"hard","0,16":"hard","1,15":"hard","1,14":"hard","2,14":"hard","1,16":"hard","0,18":"hard","0,17":"hard","1,17":"hard","2,15":"hard","3,15":"hard","3,16":"hard","2,17":"hard","1,18":"hard","1,19":"hard","2,19":"hard","2,18":"hard","2,16":"hard","3,14":"hard","4,16":"hard","3,17":"hard","4,17":"hard","3,18":"hard","3,19":"hard","4,18":"hard","4,19":"hard","4,20":"hard","3,21":"hard","2,22":"hard","2,23":"hard","5,20":"hard","4,21":"hard","5,19":"hard","6,19":"hard","6,20":"hard","7,20":"hard","7,21":"hard","6,22":"hard","8,20":"hard","8,21":"hard","8,22":"hard","9,22":"hard","9,23":"hard","8,24":"hard","3,27":"hard","2,28":"hard","2,27":"hard","0,28":"hard","-1,29":"open","1,29":"hard","0,29":"hard","-1,30":"hard","-2,31":"hard","-2,30":"hard","10,23":"hard","10,24":"hard","10,22":"hard","9,21":"hard","10,21":"hard","11,21":"hard","11,22":"hard","12,22":"hard","11,23":"hard","12,23":"hard","13,22":"hard","13,23":"hard","14,23":"hard","17,26":"hard","17,25":"hard","18,24":"hard","18,23":"hard","18,22":"hard","19,22":"hard","19,21":"hard","19,20":"hard","20,20":"hard","20,19":"hard","20,18":"hard","20,17":"hard","21,17":"hard","21,16":"hard","22,16":"hard","21,18":"hard","22,15":"hard","21,15":"hard","20,15":"hard","21,14":"hard","22,14":"hard","22,13":"hard","17,14":"hard","18,13":"hard","19,13":"hard","20,12":"hard","19,12":"hard","18,12":"hard","17,13":"hard","17,12":"hard","18,11":"hard","19,11":"hard","20,11":"hard","21,11":"hard","21,12":"hard","20,13":"hard","21,13":"hard","20,14":"hard","19,14":"hard","18,15":"hard","18,14":"hard","19,15":"hard","18,16":"hard","16,15":"hard","16,13":"hard","17,11":"hard","12,6":"hard","12,5":"hard","11,5":"hard","10,5":"hard","9,5":"hard","8,6":"hard","8,5":"hard","9,4":"hard","11,4":"hard","12,4":"hard","11,3":"hard","11,2":"hard","11,1":"hard","10,2":"hard","9,3":"hard","10,3":"hard","10,4":"hard","17,-6":"hard","18,-6":"hard","19,-7":"hard","18,-7":"hard","19,-8":"hard","20,-8":"hard","20,-9":"hard","17,-9":"hard","16,-9":"hard","17,-10":"hard","18,-11":"hard","17,-11":"hard","16,-10":"hard","15,-9":"hard","14,-9":"hard","18,-12":"hard","19,-13":"hard","20,-14":"hard","21,-15":"hard","22,-17":"hard","22,-16":"hard","22,-18":"hard","23,-18":"hard","23,-19":"hard","23,-20":"hard","23,-22":"hard","22,-22":"hard","27,-20":"hard","27,-21":"hard","26,-19":"hard","26,-18":"hard","29,-22":"road","16,-16":"hard","16,-15":"hard","17,-15":"hard","17,-16":"hard","18,-16":"hard","18,-15":"hard","17,-13":"hard","16,-13":"hard","15,-13":"hard","14,-13":"hard","14,-12":"hard","15,-12":"hard","16,-12":"hard","17,-12":"hard","18,-13":"hard","5,-11":"hard","6,-11":"hard","7,-12":"hard","7,-11":"hard","8,-11":"hard","6,-10":"hard","5,-10":"hard","3,-10":"hard","4,-11":"hard","4,-10":"hard","3,-9":"hard","7,-10":"hard","0,-13":"hard","1,-13":"hard","1,-12":"hard","1,-11":"hard","2,-12":"hard","-1,-12":"open","0,-12":"hard","2,-13":"hard","-3,-18":"hard","-4,-18":"hard","-4,-19":"hard","-1,-23":"hard","-2,-22":"hard","-3,-21":"hard","4,-25":"hard","4,-24":"hard","4,-23":"hard","2,-26":"hard","-9,-16":"road","-8,-17":"road","-7,-18":"hard","-6,-19":"hard","-6,-20":"hard","-5,-20":"hard","-7,-17":"road","-6,-18":"road","-5,-19":"road","-9,-15":"road","-9,-14":"road","-9,-17":"road","-9,-18":"road","-8,-19":"road","-8,-20":"road","-10,-20":"road","21,5":"road","22,5":"road","21,6":"road","22,6":"road","22,7":"road","22,8":"road","22,9":"road","23,8":"road","23,9":"road","23,10":"road","24,10":"road","23,11":"road","25,9":"road","25,8":"road","26,7":"road","26,8":"road","23,12":"road","23,13":"road","23,14":"road","14,31":"hard","14,32":"hard","15,30":"hard","14,30":"hard","15,29":"hard","16,28":"hard","16,27":"hard","-5,19":"hard","-6,19":"hard","-6,20":"hard","-24,30":"hard","-10,35":"hard","-13,36":"hard","-14,35":"hard","-13,38":"hard","-12,39":"hard","-12,41":"hard","-11,54":"hard","-12,54":"hard","-13,55":"hard","-14,55":"hard","-15,55":"hard","-16,55":"hard","-17,55":"hard","-18,55":"hard","39,-22":"road","39,-21":"road","40,-22":"road","41,-22":"road","40,-21":"road","36,-24":"road","35,-24":"road","34,-24":"road","33,-24":"road","32,-24":"road","31,-24":"road","2,11":"road","3,10":"road","3,9":"road","0,27":"road","12,-13":"hard","11,-19":"hard","-17,26":"hard","-19,27":"hard","-18,27":"hard","-19,28":"hard","-20,26":"hard","-19,25":"hard","-18,25":"hard","40,-27":"hard","39,-27":"hard","41,-27":"hard","42,-27":"hard","43,-27":"hard","42,-26":"hard","41,-26":"hard","39,-26":"hard","40,-26":"hard","38,-27":"hard","5,-25":"hard","4,-26":"hard","5,-24":"hard","-21,16":"hard","-21,14":"hard","-22,13":"hard","-22,11":"hard","-23,10":"hard","-26,7":"hard","-25,6":"hard","-5,-31":"hard","-4,-31":"hard","-2,-31":"hard","-3,-31":"hard","-2,-32":"hard","-1,-32":"hard","1,-32":"hard","0,-32":"hard","-4,-30":"hard","-5,-29":"hard"};

export const JOURNEY_IMPORTED_DIFFICULT_GROUND: Record<string, string> = {"-16,33":"no","-2,30":"yes","-2,31":"yes","-1,30":"yes","0,29":"yes","0,28":"yes","1,29":"yes"};

export const JOURNEY_IMPORTED_PERIL_AREAS: PerilArea[] = [{"id":"peril-1798440641034-1","name":"Umbar","rating":2,"color":"#9a5744","hexes":["-11,53","-11,54","-12,54","-13,55"]},{"id":"peril-1798440691548-2","name":"Isengard's valley","rating":2,"color":"#8a7448","hexes":["21,14","20,15","21,15","22,15","3,10","2,10"]},{"id":"peril-1798440875303-3","name":"Orthanc","rating":3,"color":"#667d70","hexes":["3,9"]},{"id":"peril-1798440917270-4","name":"Inner Fangorn","rating":3,"color":"#75658d","hexes":["9,6","8,6","9,5"]},{"id":"peril-1798440926117-5","name":"Inner Fangorn","rating":3,"color":"#9a7554","hexes":[]},{"id":"peril-1798440939448-6","name":"Outer Fangorn","rating":2,"color":"#587d8a","hexes":["10,5","10,6","9,7","8,7"]},{"id":"peril-1798440990018-7","name":"Dol Guldur","rating":4,"color":"#8b6b72","hexes":["23,-2","24,-2","23,-1","22,-1"]},{"id":"peril-1798441036613-8","name":"Spider-Kin Lairs","rating":3,"color":"#7e8050","hexes":["25,-2","25,-1","26,-1","26,-2","26,-3","27,-2","28,-2","27,-3","29,-6","28,-6","27,-6","32,-11","31,-11","32,-10","31,-10","31,-12","33,-17","33,-18","32,-17","32,-18","32,-19","33,-19","33,-20","33,-21","34,-19","34,-18","34,-17"]},{"id":"peril-1798441098178-9","name":"Spider Queens Lairs","rating":3,"color":"#9a5744","hexes":["30,-8","29,-7","31,-9","30,-9","32,-12","32,-13","33,-13","35,-18","36,-18","37,-18","38,-18"]},{"id":"peril-1798441134712-10","name":"Orc WarBands","rating":3,"color":"#8a7448","hexes":["40,-26","41,-26","42,-26","43,-26"]},{"id":"peril-1798441152975-11","name":"Mount Gundabad","rating":3,"color":"#667d70","hexes":["25,-26","26,-26","26,-25"]},{"id":"peril-1798441173255-12","name":"Carn Dum","rating":3,"color":"#75658d","hexes":["20,-30","20,-29","19,-29"]},{"id":"peril-1798441225927-13","name":"Orc Kingdom Hoard","rating":3,"color":"#9a7554","hexes":["19,-24","19,-23","20,-24"]},{"id":"peril-1798441239389-14","name":"Orc Kingdom Pass","rating":2,"color":"#587d8a","hexes":["22,-22","23,-22"]},{"id":"peril-1798441255118-15","name":"Trollshaws","rating":2,"color":"#8b6b72","hexes":["16,-15","17,-15","18,-15","18,-16","17,-16","16,-16"]},{"id":"peril-1798441260036-16","name":"Trollshaws","rating":2,"color":"#7e8050","hexes":[]},{"id":"peril-1798441299273-17","name":"Moria (Khazad-dûm)","rating":3,"color":"#9a5744","hexes":[]},{"id":"peril-1798441334915-18","name":"Old Forest","rating":2,"color":"#8a7448","hexes":["0,-13","1,-13","1,-12","1,-11","0,-12"]},{"id":"peril-1798441355855-19","name":"Barrow Downs","rating":3,"color":"#667d70","hexes":["2,-12"]},{"id":"peril-1798441379081-20","name":"Marshlands of Bree","rating":1,"color":"#75658d","hexes":["6,-14"]},{"id":"peril-1798441403073-21","name":"Goblin Pass","rating":2,"color":"#9a7554","hexes":["-9,-28","-8,-28"]},{"id":"peril-1798441465271-22","name":"Moria (Khazad-dûm)","rating":9,"color":"#587d8a","hexes":[]},{"id":"peril-1798441479902-23","name":"Moria (Khazad-dûm)","rating":3,"color":"#8b6b72","hexes":["15,-6","14,-5","14,-6"]},{"id":"peril-1798441484885-24","name":"Moria (Khazad-dûm)","rating":3,"color":"#7e8050","hexes":["16,-6"]},{"id":"peril-1798441521822-25","name":"Wild Men Lands","rating":1,"color":"#9a5744","hexes":["3,-3","4,-3","5,-3"]},{"id":"peril-1798441585611-26","name":"Goblin Raid Lands","rating":1,"color":"#8a7448","hexes":["23,-9","24,-9","23,-8"]},{"id":"peril-1798441647285-27","name":"Goblin Raiders","rating":2,"color":"#667d70","hexes":["-14,1","-15,2","-16,3"]},{"id":"peril-1798441704717-28","name":"Trollshaws","rating":2,"color":"#75658d","hexes":[]},{"id":"peril-1798441735609-29","name":"Moria (Khazad-dûm)","rating":3,"color":"#9a7554","hexes":[]},{"id":"peril-1798441760565-30","name":"Goblin Kingdom of Misty Mts.","rating":2,"color":"#587d8a","hexes":["22,-15","23,-15","24,-15"]},{"id":"peril-1798441803926-31","name":"Moria (Khazad-dûm) Lower Levels","rating":4,"color":"#8b6b72","hexes":["13,-4","12,-4"]}];
