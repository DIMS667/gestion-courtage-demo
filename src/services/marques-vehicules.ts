// Référentiel des marques et modèles proposés lors de la saisie de la carte grise.
// Une valeur absente de la liste reste saisissable via « Autre » (véhicules rares ou récents).

export const AUTRE_VEHICULE = "__autre__";

type Referentiel = Record<string, readonly string[]>;

const VOITURES: Referentiel = {
  "Audi": ["A3", "A4", "A6", "Q3", "Q5", "Q7"],
  "BMW": ["Série 1", "Série 3", "Série 5", "X1", "X3", "X5", "X6"],
  "Changan": ["Alsvin", "CS35", "CS55", "CS75", "Hunter"],
  "Chery": ["Arrizo 5", "Tiggo 2", "Tiggo 4", "Tiggo 7", "Tiggo 8"],
  "Chevrolet": ["Aveo", "Captiva", "Cruze", "Spark", "Trailblazer"],
  "DAF": ["CF", "LF", "XF"],
  "Dongfeng": ["Captain", "Rich", "DFSK Glory"],
  "Fiat": ["Doblo", "Ducato", "Panda", "Punto"],
  "Ford": ["EcoSport", "Explorer", "Focus", "Ranger", "Transit"],
  "Foton": ["Aumark", "Auman", "Tunland", "View"],
  "Geely": ["Coolray", "Emgrand", "Okavango", "Tugella"],
  "Great Wall": ["Poer", "Wingle 5", "Wingle 7"],
  "Haval": ["H2", "H6", "Jolion"],
  "Hino": ["300", "500", "700"],
  "Honda": ["Accord", "City", "Civic", "CR-V", "Fit", "HR-V", "Pilot"],
  "Hyundai": ["Accent", "Creta", "Elantra", "H-1", "H100", "i10", "Santa Fe", "Sonata", "Tucson"],
  "Isuzu": ["D-Max", "MU-X", "NPR", "NQR"],
  "Iveco": ["Daily", "Eurocargo", "Stralis", "Trakker"],
  "JAC": ["J7", "S3", "S4", "T8"],
  "Jeep": ["Cherokee", "Compass", "Grand Cherokee", "Wrangler"],
  "Kia": ["Cerato", "Picanto", "Rio", "Seltos", "Sorento", "Sportage"],
  "Land Rover": ["Defender", "Discovery", "Range Rover", "Range Rover Evoque", "Range Rover Sport"],
  "Lexus": ["ES", "GX", "LX", "NX", "RX"],
  "MAN": ["TGA", "TGL", "TGM", "TGS", "TGX"],
  "Mazda": ["2", "3", "6", "BT-50", "CX-3", "CX-5"],
  "Mercedes-Benz": ["Actros", "Axor", "Classe A", "Classe C", "Classe E", "Classe G", "Classe S", "GLA", "GLC", "GLE", "Sprinter", "Vito"],
  "Mitsubishi": ["ASX", "L200", "Lancer", "Outlander", "Pajero", "Pajero Sport"],
  "Nissan": ["Almera", "Juke", "Navara", "Pathfinder", "Patrol", "Qashqai", "Sunny", "Urvan", "X-Trail"],
  "Opel": ["Astra", "Corsa", "Mokka", "Vivaro"],
  "Peugeot": ["206", "207", "208", "301", "307", "308", "407", "508", "2008", "3008", "5008", "Boxer", "Expert", "Partner"],
  "Renault": ["Clio", "Duster", "Kangoo", "Koleos", "Logan", "Master", "Mégane", "Sandero", "Trafic"],
  "Renault Trucks": ["C", "D", "K", "Kerax", "Midlum", "Premium", "T"],
  "Scania": ["G", "P", "R", "S"],
  "Shacman": ["F2000", "F3000", "X3000"],
  "Sinotruk": ["HOWO", "HOWO A7", "Sitrak"],
  "Suzuki": ["Alto", "Celerio", "Dzire", "Ertiga", "Grand Vitara", "Jimny", "Swift", "Vitara"],
  "Toyota": ["4Runner", "Avensis", "Camry", "Coaster", "Corolla", "Fortuner", "Hiace", "Highlander", "Hilux", "Land Cruiser", "Land Cruiser Prado", "Prius", "RAV4", "Yaris"],
  "Volkswagen": ["Amarok", "Golf", "Jetta", "Passat", "Polo", "Tiguan", "Touareg", "Transporter"],
  "Volvo": ["FH", "FL", "FM", "FMX", "XC60", "XC90"],
};

const MOTOS: Referentiel = {
  "Bajaj": ["Boxer", "CT 100", "Discover", "Platina", "Pulsar"],
  "BMW": ["F 750 GS", "F 850 GS", "G 310 GS", "R 1250 GS"],
  "Dayun": ["DY100", "DY125", "DY150"],
  "Haojue": ["HJ100", "HJ125", "HJ150", "KA150"],
  "Harley-Davidson": ["Fat Boy", "Sportster", "Street Glide"],
  "Honda": ["Africa Twin", "CB125F", "CBF 125", "CG 125", "Wave", "XR150L"],
  "Jialing": ["JH100", "JH125", "JH150"],
  "Kawasaki": ["KLX", "Ninja", "Versys", "Z"],
  "KTM": ["Duke", "EXC", "Adventure"],
  "Lifan": ["LF100", "LF125", "LF150"],
  "Loncin": ["LX125", "LX150", "LX200"],
  "Nanfang": ["NF100", "NF125", "NF150"],
  "Sanya": ["SY100", "SY125", "SY150"],
  "Senke": ["SK125", "SK150", "SK200"],
  "Suzuki": ["AX100", "DR200", "GN125", "V-Strom"],
  "TVS": ["Apache", "HLX 125", "HLX 150", "Star"],
  "Yamaha": ["AG100", "Crypton", "DT125", "MT-07", "Ténéré", "XTZ 125", "YBR 125"],
  "Zongshen": ["ZS125", "ZS150", "ZS200"],
};

const referentiel = (moto: boolean) => moto ? MOTOS : VOITURES;

export const marquesVehicule = (moto: boolean): string[] =>
  Object.keys(referentiel(moto)).sort((a, b) => a.localeCompare(b, "fr"));

export const modelesVehicule = (moto: boolean, marque: string): string[] =>
  [...(referentiel(moto)[marque] ?? [])].sort((a, b) => a.localeCompare(b, "fr", {numeric: true}));

/** Vrai si la marque saisie figure dans la liste (sinon le champ « Autre » est affiché). */
export const marqueConnue = (moto: boolean, marque: string) => marque in referentiel(moto);

export const modeleConnu = (moto: boolean, marque: string, modele: string) =>
  (referentiel(moto)[marque] ?? []).includes(modele);
