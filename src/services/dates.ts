export function dateCouranteCameroun(): string {
  const parties=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Douala",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  return ["year","month","day"].map(type=>parties.find(p=>p.type===type)?.value).join("-");
}

export function dateEffetAutorisee(valeur:string): boolean {
  const date=new Date(`${valeur}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(valeur)&&!Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===valeur&&valeur>=dateCouranteCameroun();
}
