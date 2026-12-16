// Dressing, couleurs et météo d'exemple. Tout est inventé : marques comprises.

export type Category = 'HAUT' | 'BAS' | 'VESTE' | 'CHAUSSURES' | 'ACCESSOIRE'
export type Layer = 'BASE' | 'MID' | 'OUTER' | 'BOTTOM' | 'FEET' | 'ACCESSORY'
export type Status = 'dispo' | 'lavage' | 'envie' | 'archive'
export type Kind =
  | 'tshirt'
  | 'polo'
  | 'chemise'
  | 'pull'
  | 'hoodie'
  | 'pantalon'
  | 'jogging'
  | 'short'
  | 'manteau'
  | 'trench'
  | 'parka'
  | 'blazer'
  | 'bomber'
  | 'coupe-vent'
  | 'baskets'
  | 'boots'
  | 'derbies'
  | 'running'
  | 'bonnet'
  | 'echarpe'
  | 'lunettes'

export type ColorKey =
  | 'noir'
  | 'blanc'
  | 'ecru'
  | 'gris'
  | 'anthracite'
  | 'marine'
  | 'bleu'
  | 'ciel'
  | 'denimBrut'
  | 'denimClair'
  | 'beige'
  | 'camel'
  | 'marron'
  | 'kaki'
  | 'bordeaux'

export type Hue = 'noir' | 'blanc' | 'gris' | 'bleu' | 'terre' | 'vert' | 'rouge'

export interface ColorInfo {
  fr: string
  hex: string
  neutral: boolean
  hue: Hue
  /** Clarté perçue, 0 (noir) à 1 (blanc). */
  light: number
}

export const COLORS: Record<ColorKey, ColorInfo> = {
  noir: { fr: 'Noir', hex: '#111111', neutral: true, hue: 'noir', light: 0.07 },
  blanc: { fr: 'Blanc', hex: '#FFFFFF', neutral: true, hue: 'blanc', light: 1 },
  ecru: { fr: 'Écru', hex: '#F1EAD9', neutral: true, hue: 'blanc', light: 0.92 },
  gris: { fr: 'Gris', hex: '#8A8D91', neutral: true, hue: 'gris', light: 0.55 },
  anthracite: { fr: 'Anthracite', hex: '#3A3D42', neutral: true, hue: 'gris', light: 0.24 },
  marine: { fr: 'Marine', hex: '#1C2541', neutral: true, hue: 'bleu', light: 0.15 },
  bleu: { fr: 'Bleu', hex: '#2F5DAA', neutral: false, hue: 'bleu', light: 0.37 },
  ciel: { fr: 'Bleu ciel', hex: '#A9C4E6', neutral: false, hue: 'bleu', light: 0.76 },
  denimBrut: { fr: 'Denim brut', hex: '#22324F', neutral: true, hue: 'bleu', light: 0.2 },
  denimClair: { fr: 'Denim délavé', hex: '#7F9BBE', neutral: true, hue: 'bleu', light: 0.6 },
  beige: { fr: 'Beige', hex: '#D9C7A7', neutral: true, hue: 'terre', light: 0.79 },
  camel: { fr: 'Camel', hex: '#B9894F', neutral: true, hue: 'terre', light: 0.58 },
  marron: { fr: 'Marron', hex: '#5C3B24', neutral: true, hue: 'terre', light: 0.26 },
  kaki: { fr: 'Kaki', hex: '#5E6238', neutral: false, hue: 'vert', light: 0.37 },
  bordeaux: { fr: 'Bordeaux', hex: '#6D1A2B', neutral: false, hue: 'rouge', light: 0.2 },
}

export const CATEGORY_LABEL: Record<Category, string> = {
  HAUT: 'Hauts',
  BAS: 'Bas',
  VESTE: 'Vestes & manteaux',
  CHAUSSURES: 'Chaussures',
  ACCESSOIRE: 'Accessoires',
}

export const FORMALITY_LABEL = ['', 'Sport', 'Décontracté', 'Casual chic', 'Habillé', 'Très habillé']

export interface Item {
  id: string
  name: string
  /** Type affiché sous le nom, ex. « T-shirt ». */
  type: string
  brand: string
  kind: Kind
  category: Category
  layer: Layer
  color: ColorKey
  /** Isolation thermique de la pièce. */
  clo: number
  warmth: 1 | 2 | 3 | 4 | 5
  formality: 1 | 2 | 3 | 4 | 5
  sport?: boolean
  waterproof?: boolean
  size: string
  fit: string
  fabric: string
  wears: number
  /** Jours depuis le dernier port. `null` : jamais portée. */
  lastWorn: number | null
  /** Prix payé, en euros. Absent : fiche à compléter. */
  price?: number
  boughtIn?: string
  status: Status
  /** Comment la pièce tombe : 0 serré … 4 très ample. */
  fitLevel: 0 | 1 | 2 | 3 | 4
  note?: string
}

type Seed = Omit<Item, 'status' | 'fitLevel' | 'size' | 'fit'> &
  Partial<Pick<Item, 'status' | 'fitLevel' | 'size' | 'fit'>>

const seed = (s: Seed): Item => ({
  status: 'dispo',
  fitLevel: 2,
  size: s.layer === 'FEET' ? '43' : s.layer === 'BOTTOM' ? '42' : s.layer === 'ACCESSORY' ? 'TU' : 'M',
  fit: 'Regular fit',
  ...s,
})

export const WARDROBE: Item[] = [
  // Hauts
  seed({ id: 'tee-blanc', name: 'T-shirt col rond', type: 'T-shirt', brand: 'Maison Tilleul', kind: 'tshirt', category: 'HAUT', layer: 'BASE', color: 'blanc', clo: 0.08, warmth: 1, formality: 2, fabric: 'Coton', wears: 31, lastWorn: 4, price: 19, boughtIn: 'mars 2025' }),
  seed({ id: 'tee-blanc-epais', name: 'T-shirt épais', type: 'T-shirt', brand: 'Atelier Brume', kind: 'tshirt', category: 'HAUT', layer: 'BASE', color: 'blanc', clo: 0.09, warmth: 1, formality: 2, fabric: 'Coton bio', wears: 12, lastWorn: 9, price: 25, boughtIn: 'juin 2025', fit: 'Coupe ample', fitLevel: 3 }),
  seed({ id: 'tee-noir', name: 'T-shirt col rond', type: 'T-shirt', brand: 'Maison Tilleul', kind: 'tshirt', category: 'HAUT', layer: 'BASE', color: 'noir', clo: 0.08, warmth: 1, formality: 2, fabric: 'Coton', wears: 27, lastWorn: 2, price: 19, boughtIn: 'mars 2025', status: 'lavage' }),
  seed({ id: 'tee-sport', name: 'T-shirt technique', type: 'T-shirt de sport', brand: 'Verso Sport', kind: 'tshirt', category: 'HAUT', layer: 'BASE', color: 'bleu', clo: 0.07, warmth: 1, formality: 1, sport: true, fabric: 'Polyester recyclé', wears: 18, lastWorn: 6, price: 30, boughtIn: 'janvier 2026' }),
  seed({ id: 'polo-marine', name: 'Polo piqué', type: 'Polo', brand: 'Cap Sirocco', kind: 'polo', category: 'HAUT', layer: 'BASE', color: 'marine', clo: 0.12, warmth: 2, formality: 3, fabric: 'Coton piqué', wears: 9, lastWorn: 1, price: 45, boughtIn: 'mai 2026' }),
  seed({ id: 'chemise-ciel', name: 'Chemise oxford', type: 'Chemise', brand: 'Orme & Fils', kind: 'chemise', category: 'HAUT', layer: 'BASE', color: 'ciel', clo: 0.25, warmth: 2, formality: 4, fabric: 'Coton oxford', wears: 14, lastWorn: 12, price: 55, boughtIn: 'septembre 2025' }),
  seed({ id: 'chemise-blanche', name: 'Chemise popeline', type: 'Chemise', brand: 'Orme & Fils', kind: 'chemise', category: 'HAUT', layer: 'BASE', color: 'blanc', clo: 0.22, warmth: 2, formality: 5, fabric: 'Popeline de coton', wears: 6, lastWorn: 41, price: 60, boughtIn: 'avril 2025', fit: 'Coupe ajustée', fitLevel: 1 }),
  // Mailles
  seed({ id: 'pull-gris', name: 'Pull fin mérinos', type: 'Pull fin', brand: 'Passereau', kind: 'pull', category: 'HAUT', layer: 'MID', color: 'gris', clo: 0.25, warmth: 3, formality: 4, fabric: 'Laine mérinos', wears: 16, lastWorn: 8, price: 79, boughtIn: 'octobre 2025' }),
  seed({ id: 'pull-ecru', name: 'Pull torsadé', type: 'Pull épais', brand: 'Passereau', kind: 'pull', category: 'HAUT', layer: 'MID', color: 'ecru', clo: 0.36, warmth: 4, formality: 3, fabric: 'Laine', wears: 7, lastWorn: 34, price: 95, boughtIn: 'novembre 2025', fitLevel: 3 }),
  seed({ id: 'hoodie-kaki', name: 'Hoodie', type: 'Sweat à capuche', brand: 'Atelier Brume', kind: 'hoodie', category: 'HAUT', layer: 'MID', color: 'kaki', clo: 0.38, warmth: 4, formality: 2, fabric: 'Molleton de coton', wears: 22, lastWorn: 5, price: 59, boughtIn: 'février 2025', fit: 'Coupe ample', fitLevel: 3 }),
  // Bas
  seed({ id: 'jean-brut', name: 'Jean droit', type: 'Jean', brand: 'Lin Lune', kind: 'pantalon', category: 'BAS', layer: 'BOTTOM', color: 'denimBrut', clo: 0.24, warmth: 3, formality: 3, fabric: 'Denim brut', wears: 44, lastWorn: 3, price: 89, boughtIn: 'janvier 2025' }),
  seed({ id: 'jean-clair', name: 'Jean délavé', type: 'Jean', brand: 'Lin Lune', kind: 'pantalon', category: 'BAS', layer: 'BOTTOM', color: 'denimClair', clo: 0.24, warmth: 3, formality: 2, fabric: 'Denim', wears: 20, lastWorn: 10, boughtIn: 'mai 2025' }),
  seed({ id: 'chino-beige', name: 'Chino', type: 'Chino', brand: 'Cap Sirocco', kind: 'pantalon', category: 'BAS', layer: 'BOTTOM', color: 'beige', clo: 0.22, warmth: 2, formality: 3, fabric: 'Twill de coton', wears: 15, lastWorn: 7, price: 65, boughtIn: 'avril 2025' }),
  seed({ id: 'pantalon-laine', name: 'Pantalon en laine', type: 'Pantalon habillé', brand: 'Orme & Fils', kind: 'pantalon', category: 'BAS', layer: 'BOTTOM', color: 'anthracite', clo: 0.26, warmth: 3, formality: 5, fabric: 'Laine froide', wears: 8, lastWorn: 20, price: 110, boughtIn: 'octobre 2025', fit: 'Coupe ajustée' }),
  seed({ id: 'short-marine', name: 'Short chino', type: 'Short', brand: 'Cap Sirocco', kind: 'short', category: 'BAS', layer: 'BOTTOM', color: 'marine', clo: 0.08, warmth: 1, formality: 2, fabric: 'Coton', wears: 6, lastWorn: 96, price: 39, boughtIn: 'juin 2025' }),
  seed({ id: 'short-sport', name: 'Short de running', type: 'Short de sport', brand: 'Verso Sport', kind: 'short', category: 'BAS', layer: 'BOTTOM', color: 'noir', clo: 0.06, warmth: 1, formality: 1, sport: true, fabric: 'Polyester recyclé', wears: 11, lastWorn: 27, price: 28, boughtIn: 'janvier 2026' }),
  seed({ id: 'jogging-noir', name: 'Jogging', type: 'Pantalon de sport', brand: 'Verso Sport', kind: 'jogging', category: 'BAS', layer: 'BOTTOM', color: 'noir', clo: 0.28, warmth: 3, formality: 1, sport: true, fabric: 'Molleton', wears: 25, lastWorn: 6, price: 45, boughtIn: 'janvier 2026' }),
  // Vestes & manteaux
  seed({ id: 'trench', name: 'Trench déperlant', type: 'Trench', brand: 'Studio Mésange', kind: 'trench', category: 'VESTE', layer: 'OUTER', color: 'camel', clo: 0.4, warmth: 3, formality: 4, waterproof: true, fabric: 'Coton ciré', wears: 11, lastWorn: 15, price: 149, boughtIn: 'mars 2026' }),
  seed({ id: 'manteau', name: 'Manteau en laine', type: 'Manteau', brand: 'Studio Mésange', kind: 'manteau', category: 'VESTE', layer: 'OUTER', color: 'marine', clo: 0.6, warmth: 5, formality: 5, fabric: 'Laine', wears: 19, lastWorn: 3, price: 220, boughtIn: 'novembre 2024' }),
  seed({ id: 'parka', name: 'Parka imperméable', type: 'Parka', brand: 'Atelier Brume', kind: 'parka', category: 'VESTE', layer: 'OUTER', color: 'noir', clo: 0.7, warmth: 5, formality: 2, waterproof: true, fabric: 'Polyester recyclé', wears: 14, lastWorn: 6, price: 180, boughtIn: 'décembre 2024', fit: 'Coupe ample', fitLevel: 3 }),
  seed({ id: 'blazer', name: 'Blazer', type: 'Blazer', brand: 'Orme & Fils', kind: 'blazer', category: 'VESTE', layer: 'OUTER', color: 'anthracite', clo: 0.35, warmth: 3, formality: 5, fabric: 'Laine froide', wears: 5, lastWorn: 60, price: 190, boughtIn: 'octobre 2025', fit: 'Coupe ajustée', fitLevel: 1 }),
  seed({ id: 'bomber', name: 'Bomber', type: 'Blouson', brand: 'Atelier Brume', kind: 'bomber', category: 'VESTE', layer: 'OUTER', color: 'bordeaux', clo: 0.3, warmth: 3, formality: 2, fabric: 'Nylon', wears: 13, lastWorn: 18, price: 85, boughtIn: 'septembre 2025' }),
  seed({ id: 'coupe-vent', name: 'Coupe-vent', type: 'Veste de sport', brand: 'Verso Sport', kind: 'coupe-vent', category: 'VESTE', layer: 'OUTER', color: 'gris', clo: 0.2, warmth: 2, formality: 1, sport: true, waterproof: true, fabric: 'Nylon ripstop', wears: 9, lastWorn: 13, boughtIn: 'février 2026' }),
  // Chaussures
  seed({ id: 'baskets', name: 'Baskets en cuir', type: 'Baskets', brand: 'Passereau', kind: 'baskets', category: 'CHAUSSURES', layer: 'FEET', color: 'blanc', clo: 0.03, warmth: 2, formality: 2, fabric: 'Cuir', wears: 52, lastWorn: 2, price: 95, boughtIn: 'février 2025' }),
  seed({ id: 'boots', name: 'Boots Chelsea', type: 'Boots', brand: 'Studio Mésange', kind: 'boots', category: 'CHAUSSURES', layer: 'FEET', color: 'marron', clo: 0.06, warmth: 4, formality: 4, waterproof: true, fabric: 'Cuir ciré', wears: 17, lastWorn: 9, price: 160, boughtIn: 'octobre 2024' }),
  seed({ id: 'derbies', name: 'Derbies', type: 'Chaussures de ville', brand: 'Orme & Fils', kind: 'derbies', category: 'CHAUSSURES', layer: 'FEET', color: 'noir', clo: 0.04, warmth: 3, formality: 5, fabric: 'Cuir', wears: 7, lastWorn: 41, price: 140, boughtIn: 'avril 2025' }),
  seed({ id: 'running', name: 'Running', type: 'Chaussures de sport', brand: 'Verso Sport', kind: 'running', category: 'CHAUSSURES', layer: 'FEET', color: 'noir', clo: 0.03, warmth: 2, formality: 1, sport: true, fabric: 'Mesh', wears: 30, lastWorn: 6, price: 120, boughtIn: 'janvier 2026' }),
  // Accessoires
  seed({ id: 'bonnet', name: 'Bonnet côtelé', type: 'Bonnet', brand: 'Passereau', kind: 'bonnet', category: 'ACCESSOIRE', layer: 'ACCESSORY', color: 'gris', clo: 0.03, warmth: 4, formality: 2, fabric: 'Laine', wears: 9, lastWorn: 3, price: 25, boughtIn: 'novembre 2025' }),
  seed({ id: 'echarpe', name: 'Écharpe en laine', type: 'Écharpe', brand: 'Passereau', kind: 'echarpe', category: 'ACCESSOIRE', layer: 'ACCESSORY', color: 'bordeaux', clo: 0.04, warmth: 4, formality: 3, fabric: 'Laine', wears: 8, lastWorn: 3, price: 35, boughtIn: 'novembre 2025' }),
  seed({ id: 'lunettes', name: 'Lunettes de soleil', type: 'Lunettes', brand: 'Cap Sirocco', kind: 'lunettes', category: 'ACCESSOIRE', layer: 'ACCESSORY', color: 'noir', clo: 0, warmth: 1, formality: 3, fabric: 'Acétate', wears: 21, lastWorn: 70, price: 60, boughtIn: 'juin 2025' }),
  // Envie et archive
  seed({ id: 'veste-denim', name: 'Veste en jean', type: 'Blouson', brand: 'Lin Lune', kind: 'bomber', category: 'VESTE', layer: 'OUTER', color: 'denimClair', clo: 0.3, warmth: 3, formality: 2, fabric: 'Denim', wears: 0, lastWorn: null, price: 99, status: 'envie', note: 'Repérée en boutique. À essayer avant d’acheter.' }),
  seed({ id: 'sweat-zip', name: 'Sweat zippé', type: 'Sweat à capuche', brand: 'Atelier Brume', kind: 'hoodie', category: 'HAUT', layer: 'MID', color: 'gris', clo: 0.34, warmth: 4, formality: 2, fabric: 'Molleton', wears: 48, lastWorn: 210, price: 49, boughtIn: 'janvier 2023', status: 'archive', note: 'Trop usé aux poignets. Gardé pour le bricolage.' }),
]

export type WeatherIcon = 'pluie' | 'nuage' | 'eclaircies' | 'soleil' | 'froid'

export interface Weather {
  id: string
  label: string
  place: string
  temp: number
  apparent: number
  min: number
  max: number
  /** Ressenti le plus froid et le plus chaud de la journée, dehors. */
  atMin: number
  atMax: number
  rain: number
  wind: number
  uv: number
  icon: WeatherIcon
  hours: { hour: number; temp: number; icon: WeatherIcon; rain: number }[]
}

export const WEATHERS: Weather[] = [
  {
    id: 'froid', label: 'Froid sec', place: 'Lyon', temp: 2, apparent: -2, min: -1, max: 5, atMin: -4, atMax: 3, rain: 10, wind: 14, uv: 1, icon: 'froid',
    hours: [
      { hour: 8, temp: -1, icon: 'froid', rain: 0 },
      { hour: 11, temp: 2, icon: 'eclaircies', rain: 0 },
      { hour: 14, temp: 5, icon: 'eclaircies', rain: 10 },
      { hour: 17, temp: 4, icon: 'nuage', rain: 10 },
      { hour: 20, temp: 1, icon: 'froid', rain: 0 },
    ],
  },
  {
    id: 'averses', label: 'Averses', place: 'Lyon', temp: 12, apparent: 10, min: 8, max: 14, atMin: 8, atMax: 13, rain: 70, wind: 18, uv: 2, icon: 'pluie',
    hours: [
      { hour: 8, temp: 9, icon: 'pluie', rain: 60 },
      { hour: 11, temp: 12, icon: 'pluie', rain: 70 },
      { hour: 14, temp: 14, icon: 'nuage', rain: 40 },
      { hour: 17, temp: 13, icon: 'nuage', rain: 30 },
      { hour: 20, temp: 10, icon: 'nuage', rain: 10 },
    ],
  },
  {
    id: 'doux', label: 'Éclaircies', place: 'Lyon', temp: 17, apparent: 17, min: 12, max: 19, atMin: 11, atMax: 19, rain: 15, wind: 10, uv: 4, icon: 'eclaircies',
    hours: [
      { hour: 8, temp: 12, icon: 'nuage', rain: 10 },
      { hour: 11, temp: 16, icon: 'eclaircies', rain: 10 },
      { hour: 14, temp: 19, icon: 'eclaircies', rain: 0 },
      { hour: 17, temp: 18, icon: 'soleil', rain: 0 },
      { hour: 20, temp: 14, icon: 'nuage', rain: 15 },
    ],
  },
  {
    id: 'soleil', label: 'Grand soleil', place: 'Lyon', temp: 27, apparent: 28, min: 19, max: 29, atMin: 19, atMax: 30, rain: 0, wind: 8, uv: 7, icon: 'soleil',
    hours: [
      { hour: 8, temp: 20, icon: 'soleil', rain: 0 },
      { hour: 11, temp: 25, icon: 'soleil', rain: 0 },
      { hour: 14, temp: 29, icon: 'soleil', rain: 0 },
      { hour: 17, temp: 28, icon: 'soleil', rain: 0 },
      { hour: 20, temp: 23, icon: 'soleil', rain: 0 },
    ],
  },
]

/** Météo d'exemple proposée en premier, selon la saison réelle. */
export function seasonalWeatherIndex(date: Date): number {
  const m = date.getMonth()
  if (m === 11 || m <= 1) return 0
  if (m <= 4) return 1
  if (m <= 7) return 3
  return 2
}

export type Occasion = 'Travail' | 'Décontracté' | 'Sport' | 'Soirée' | 'Cérémonie' | 'Voyage' | 'Maison'

export const OCCASIONS: Occasion[] = ['Travail', 'Décontracté', 'Sport', 'Soirée', 'Cérémonie', 'Voyage', 'Maison']
