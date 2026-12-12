const GENITIVE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const LOCATIVE = ['styczniu', 'lutym', 'marcu', 'kwietniu', 'maju', 'czerwcu', 'lipcu', 'sierpniu', 'wrześniu', 'październiku', 'listopadzie', 'grudniu'];

export function registryDateValue(value: string | null | undefined): number {
  if (!value) return 0;
  const date = new Date(value).getTime();
  return Number.isNaN(date) ? 0 : date;
}

/** "od lutego 2027" */
export function monthYearGenitive(value: number): string {
  const date = new Date(value);
  return `${GENITIVE[date.getMonth()]} ${date.getFullYear()}`;
}

/** "w lutym 2027" */
export function monthYearLocative(value: number): string {
  const date = new Date(value);
  return `${LOCATIVE[date.getMonth()]} ${date.getFullYear()}`;
}

/** Polish adjective/verb ending for one rabbit (by sex) or a group: "dostępn" + "y" / "a" / "e". */
export function genderForm(rabbits: ReadonlyArray<{ sex: string }>, male: string, female: string, plural: string): string {
  if (rabbits.length > 1) return plural;
  return rabbits[0]?.sex === 'female' ? female : male;
}
