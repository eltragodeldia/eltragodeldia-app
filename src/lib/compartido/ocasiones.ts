// Ocasiones del mapa: agrupan el texto libre `ocasion` de cada lugar y sus categorías
// en unos pocos planes fijos para filtrar ("¿Para qué?").
export type LugarOcasion = { ocasion?: string | null; categorias?: string[] | null };

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const OCASIONES: { id: string; es: string; en: string; cats: string[]; texto: RegExp }[] = [
  { id: 'cita', es: 'Una cita', en: 'A date', cats: ['Para una cita'], texto: /\bcita\b|\bdate\b/ },
  { id: 'primera-vez', es: 'Primera vez en Miami', en: 'First time in Miami', cats: ['Primera vez en Miami'], texto: /primera vez|first time|visita miami/ },
  { id: 'despues-del-trabajo', es: 'Después del trabajo', en: 'After work', cats: [], texto: /trabajo|after work|antes o despues de cenar|before or after dinner/ },
  { id: 'atardecer', es: 'Ver el atardecer', en: 'Sunset', cats: ['Rooftop'], texto: /atardecer|sunset/ },
  { id: 'noche', es: 'Salir de noche', en: 'A night out', cats: [], texto: /hasta tarde|ultima copa|cantando|en grupo|bailar|musica|late|last drink|sing|group|dance|music/ },
  { id: 'ron', es: 'Para los que aman el ron', en: 'For rum lovers', cats: ['Clásicos cubanos'], texto: /\bron\b|\brum\b/ },
];

export function cumpleOcasion(l: LugarOcasion, id: string): boolean {
  const o = OCASIONES.find((x) => x.id === id);
  if (!o) return true;
  if ((l.categorias ?? []).some((c) => o.cats.includes(c))) return true;
  return !!l.ocasion && o.texto.test(normal(l.ocasion));
}
