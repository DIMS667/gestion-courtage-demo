export const garantiesMoto:Record<string,string>={
 responsabilite_civile:"Responsabilité civile / Recours des tiers incendie",
 incendie:"Incendie",
 individuelle_accidents_conducteur:"Individuelle accidents — conducteur uniquement",
};

export const normaliserGarantiesMoto=(valeurs:readonly string[])=>[...new Set(["responsabilite_civile",...valeurs.filter(c=>Object.hasOwn(garantiesMoto,c))])];
