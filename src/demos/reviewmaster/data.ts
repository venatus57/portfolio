// Données de la mini-version : tout est inventé. Les commerces, les auteurs et
// les avis n'existent pas, et rien ne sort de la page.

export type Sentiment = 'positive' | 'neutral' | 'negative'
export type Tone = 'professional' | 'friendly' | 'empathic'
export type Tint = 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'cyan' | 'orange' | 'pink'

export interface Establishment {
  id: string
  name: string
  kind: string
  address: string
  /** Lien encodé dans le QR code : un domaine réservé aux exemples. */
  url: string
  /** Scans fictifs du QR code. */
  scans: number
  scansThisMonth: number
  tint: Tint
}

export const ESTABLISHMENTS: Establishment[] = [
  {
    id: 'fournil',
    name: 'Le Fournil Imaginaire',
    kind: 'Boulangerie',
    address: '12 rue des Exemples, 00000 Ville-Démo',
    url: 'https://example.com/avis-demo/fournil',
    scans: 214,
    scansThisMonth: 19,
    tint: 'blue',
  },
  {
    id: 'garage',
    name: 'Garage Fictif & Fils',
    kind: 'Garage automobile',
    address: '3 avenue du Prototype, 00000 Ville-Démo',
    url: 'https://example.com/avis-demo/garage',
    scans: 131,
    scansThisMonth: 11,
    tint: 'emerald',
  },
  {
    id: 'salon',
    name: 'Salon Démo Coiffure',
    kind: 'Salon de coiffure',
    address: '8 place de la Maquette, 00000 Ville-Démo',
    url: 'https://example.com/avis-demo/salon',
    scans: 96,
    scansThisMonth: 8,
    tint: 'amber',
  },
]

export function establishmentById(id: string): Establishment {
  return ESTABLISHMENTS.find((e) => e.id === id) ?? ESTABLISHMENTS[0]
}

export interface Review {
  id: string
  author: string
  initials: string
  tint: Tint
  rating: number
  date: Date
  text: string
  establishmentId: string
  sentiment: Sentiment
  responded: boolean
  /** Réponse proposée, pas encore publiée. */
  suggestion: string | null
  /** Ton dans lequel la proposition a été écrite. */
  suggestionTone: Tone | null
  /** Numéro de la prochaine variante (« Régénérer » passe à la suivante). */
  variant: number
  /** Ce dont parle l'avis, repris dans la réponse. */
  detail: string
  /** Petite réserve dans un avis positif, reprise en fin de réponse. */
  caveat?: string
}

/** Même règle que le vrai produit : 4-5 étoiles positif, 3 neutre, 1-2 négatif. */
export function sentimentOf(rating: number): Sentiment {
  if (rating >= 4) return 'positive'
  if (rating === 3) return 'neutral'
  return 'negative'
}

interface Seed {
  /** Il y a combien de mois (0 = ce mois-ci). */
  m: number
  /** Jour du mois. */
  d: number
  e: 'fournil' | 'garage' | 'salon'
  r: number
  a: string
  t: string
  /** Faux = en attente de réponse. */
  done: boolean
  detail?: string
  caveat?: string
}

const SEEDS: Seed[] = [
  {
    m: 0, d: 12, e: 'fournil', r: 5, a: 'Léa M.', done: false,
    t: "Les croissants sont incroyables, croustillants et bien beurrés. L'accueil est toujours souriant, même à 7 h du matin. Ma boulangerie préférée du quartier !",
    detail: "nos croissants et l'accueil du matin vous plaisent autant",
  },
  {
    m: 0, d: 9, e: 'garage', r: 2, a: 'Hugo B.', done: false,
    t: "Voiture rendue avec deux jours de retard, sans qu'on me prévienne. Le travail est correct mais j'ai dû rappeler trois fois pour avoir des nouvelles.",
    detail: 'le retard de deux jours et le manque de nouvelles pendant la réparation',
  },
  {
    m: 0, d: 4, e: 'salon', r: 4, a: 'Inès R.', done: false,
    t: "Très jolie coupe, exactement ce que je voulais. Un peu d'attente malgré le rendez-vous, mais le résultat en valait la peine.",
    detail: 'votre nouvelle coupe soit exactement celle que vous vouliez',
    caveat: "l'attente à votre arrivée",
  },
  {
    m: 1, d: 27, e: 'fournil', r: 3, a: 'Nathan P.', done: false,
    t: "Bon pain, mais plus grand-chose en rayon après 17 h. Dommage quand on sort tard du travail.",
    detail: 'le manque de choix en fin de journée',
  },
  {
    m: 1, d: 21, e: 'salon', r: 5, a: 'Chloé D.', done: false,
    t: "Coloration parfaite et conseils au top. On sent qu'on prend le temps d'écouter. Je recommande les yeux fermés.",
    detail: 'votre coloration et nos conseils vous aient convaincue',
  },
  {
    m: 1, d: 14, e: 'garage', r: 5, a: 'Yanis T.', done: false,
    t: "Diagnostic rapide, devis clair et prix respecté à l'euro près. C'est rare, donc ça mérite d'être dit.",
    detail: 'la clarté du devis et le respect du prix annoncé aient compté pour vous',
  },
  {
    m: 1, d: 6, e: 'fournil', r: 1, a: 'Manon G.', done: false,
    t: "Baguette pas assez cuite et accueil désagréable. On ne m'y reprendra plus.",
    detail: "la cuisson de votre baguette et l'accueil que vous avez reçu",
  },
  {
    m: 2, d: 25, e: 'salon', r: 3, a: 'Théo L.', done: false,
    t: "Coupe correcte, sans plus. Le salon est agréable mais j'ai trouvé le tarif un peu élevé pour le temps passé.",
    detail: 'le rapport entre le tarif et le temps passé',
  },
  {
    m: 2, d: 17, e: 'garage', r: 4, a: 'Sarah K.', done: false,
    t: "Révision faite dans la journée, voiture rendue propre. Petit bémol : difficile de joindre l'atelier par téléphone.",
    detail: 'la révision faite dans la journée vous ait rendu service',
    caveat: "la difficulté à joindre l'atelier par téléphone",
  },
  { m: 2, d: 8, e: 'fournil', r: 5, a: 'Lucas V.', done: true, t: "La tarte aux pommes est une merveille. Tout est fait maison et ça se sent." },
  { m: 3, d: 26, e: 'garage', r: 5, a: 'Emma C.', done: true, t: "Pneus changés en une heure, avec le sourire. Tarifs affichés, pas de surprise." },
  { m: 3, d: 19, e: 'salon', r: 5, a: 'Jules F.', done: true, t: "Meilleur dégradé que j'aie eu depuis longtemps. Rendez-vous à l'heure." },
  { m: 3, d: 11, e: 'fournil', r: 4, a: 'Camille S.', done: true, t: "Très bon pain au levain. Il manque juste un peu de choix en sans gluten." },
  { m: 3, d: 3, e: 'salon', r: 2, a: 'Adam N.', done: true, t: "Une heure de retard sur mon rendez-vous, et la coupe ne correspond pas à la photo montrée." },
  { m: 4, d: 24, e: 'fournil', r: 5, a: 'Zoé H.', done: true, t: "Les viennoiseries du dimanche sont devenues un rituel familial. Merci !" },
  { m: 4, d: 15, e: 'garage', r: 4, a: 'Louis A.', done: true, t: "Bon garage, explications claires. Délai un peu long pour obtenir un rendez-vous." },
  { m: 4, d: 5, e: 'salon', r: 5, a: 'Jade E.', done: true, t: "Accueil chaleureux, massage du cuir chevelu divin. J'y retourne le mois prochain." },
  { m: 5, d: 22, e: 'garage', r: 5, a: 'Raphaël O.', done: true, t: "Ils ont trouvé la panne que deux autres garages n'avaient pas vue. Honnêtes et efficaces." },
  { m: 5, d: 13, e: 'fournil', r: 4, a: 'Lina J.', done: true, t: "Sandwichs frais et copieux le midi. La file avance vite." },
  { m: 5, d: 2, e: 'salon', r: 4, a: 'Gabriel M.', done: true, t: "Bonne coupe, bon contact. Le salon mériterait juste d'ouvrir plus tard le soir." },
  { m: 6, d: 18, e: 'fournil', r: 5, a: 'Alice B.', done: true, t: "Le gâteau d'anniversaire commandé était magnifique et délicieux. Tous les invités ont demandé l'adresse." },
  { m: 6, d: 7, e: 'garage', r: 3, a: 'Maël D.', done: true, t: "Travail fait, mais la facture était plus élevée que l'estimation donnée au téléphone." },
  { m: 7, d: 27, e: 'salon', r: 5, a: 'Rose T.', done: true, t: "Un chignon de mariage parfait, qui a tenu toute la soirée. Merci pour votre patience." },
  { m: 7, d: 16, e: 'fournil', r: 5, a: 'Noah P.', done: true, t: "Pain toujours frais et prix raisonnables. Rien à redire." },
  { m: 7, d: 4, e: 'garage', r: 4, a: 'Anna L.', done: true, t: "Contrôle technique préparé sérieusement, voiture passée du premier coup." },
  { m: 8, d: 20, e: 'salon', r: 4, a: 'Ethan R.', done: true, t: "Coupe enfant réussie, coiffeuse très patiente avec mon fils." },
  { m: 8, d: 9, e: 'fournil', r: 5, a: 'Juliette W.', done: true, t: "Les chouquettes sont dangereusement bonnes. Impossible de n'en prendre qu'un sachet." },
  { m: 9, d: 23, e: 'garage', r: 5, a: 'Tom G.', done: true, t: "Dépannage un samedi matin alors qu'ils étaient complets. Un grand merci." },
  { m: 9, d: 10, e: 'salon', r: 5, a: 'Mila C.', done: true, t: "Balayage naturel, exactement comme sur la photo. Je suis ravie." },
  { m: 10, d: 19, e: 'fournil', r: 5, a: 'Paul H.', done: true, t: "Ma boulangerie depuis dix ans. Qualité constante, et le pain de campagne se garde plusieurs jours." },
  { m: 10, d: 6, e: 'garage', r: 5, a: 'Eva S.', done: true, t: "Vidange rapide et sans rendez-vous. Personnel aimable." },
  { m: 11, d: 14, e: 'salon', r: 3, a: 'Léo K.', done: true, t: "Coupe correcte, mais le salon était bruyant et l'attente longue." },
]

const TINTS: Tint[] = ['blue', 'emerald', 'amber', 'rose', 'purple', 'cyan', 'orange', 'pink']

/** Les dates sont posées par rapport à aujourd'hui : « 12 derniers mois » reste vrai. */
export function buildReviews(today: Date): Review[] {
  const reviews = SEEDS.map((seed, index): Review => {
    const first = new Date(today.getFullYear(), today.getMonth() - seed.m, 1)
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const limit = seed.m === 0 ? today.getDate() : lastDay
    const date = new Date(first.getFullYear(), first.getMonth(), Math.max(1, Math.min(seed.d, limit)))
    const [firstName, initial] = seed.a.split(' ')
    return {
      id: `avis-${index + 1}`,
      author: seed.a,
      initials: (firstName.charAt(0) + (initial ?? '').charAt(0)).toUpperCase(),
      tint: TINTS[index % TINTS.length],
      rating: seed.r,
      date,
      text: seed.t,
      establishmentId: seed.e,
      sentiment: sentimentOf(seed.r),
      responded: seed.done,
      suggestion: null,
      suggestionTone: null,
      variant: 0,
      detail: seed.detail ?? '',
      caveat: seed.caveat,
    }
  })
  // Du plus récent au plus ancien ; à date égale, l'ordre de la liste d'origine.
  return reviews
    .map((review, index) => ({ review, index }))
    .sort((a, b) => b.review.date.getTime() - a.review.date.getTime() || a.index - b.index)
    .map((entry) => entry.review)
}

export const TONES: { value: Tone; label: string; desc: string }[] = [
  { value: 'professional', label: 'Professionnel', desc: 'Formel et courtois' },
  { value: 'friendly', label: 'Amical', desc: 'Chaleureux et décontracté' },
  { value: 'empathic', label: 'Empathique', desc: 'Compréhensif et bienveillant' },
]

export function toneLabel(tone: Tone): string {
  return TONES.find((t) => t.value === tone)?.label ?? ''
}

type Writer = (p: string, e: string, d: string) => string

// Réponses écrites à l'avance : deux variantes par ton et par type d'avis.
// p = prénom, e = établissement, d = ce dont parle l'avis.
const REPLIES: Record<Tone, Record<Sentiment, Writer[]>> = {
  professional: {
    positive: [
      (p, e, d) => `Bonjour ${p}, merci pour votre avis. Nous sommes heureux que ${d}. Votre retour compte beaucoup pour nous, et nous espérons vous revoir très bientôt chez ${e}.`,
      (p, e, d) => `Bonjour ${p}, nous vous remercions d'avoir pris le temps de partager votre expérience. Savoir que ${d} nous encourage à maintenir ce niveau d'exigence. Au plaisir de vous accueillir à nouveau chez ${e}.`,
    ],
    neutral: [
      (p, e, d) => `Bonjour ${p}, merci pour votre retour. Nous prenons note de votre remarque concernant ${d} et allons voir comment nous améliorer sur ce point. Nous espérons vous convaincre pleinement lors de votre prochaine visite chez ${e}.`,
      (p, _e, d) => `Bonjour ${p}, nous vous remercions pour cet avis constructif. Votre remarque sur ${d} sera examinée avec attention. N'hésitez pas à nous en reparler directement lors de votre prochain passage.`,
    ],
    negative: [
      (p, _e, d) => `Bonjour ${p}, nous regrettons sincèrement votre expérience. Ce que vous décrivez (${d}) ne correspond pas à la qualité de service que nous visons. Nous vous invitons à nous contacter directement afin de trouver une solution ensemble.`,
      (p, e, d) => `Bonjour ${p}, merci de nous avoir signalé ce problème. Nous prenons très au sérieux votre remarque concernant ${d} et nous allons faire le point chez ${e}. Nous serions reconnaissants de pouvoir en discuter avec vous directement.`,
    ],
  },
  friendly: {
    positive: [
      (p, e, d) => `Merci ${p} ! Ça nous fait vraiment plaisir de lire que ${d}. On vous attend avec le sourire pour la prochaine fois. À très vite chez ${e} !`,
      (p, _e, d) => `Un grand merci ${p} ! Votre message a fait notre journée : on est ravis que ${d}. À bientôt !`,
    ],
    neutral: [
      (p, _e, d) => `Merci ${p} pour votre franchise ! Vous avez raison pour ${d}, on va s'y pencher. On espère vous revoir bientôt pour faire encore mieux.`,
      (p, e, d) => `Bonjour ${p}, merci d'avoir pris le temps de nous écrire. Message bien reçu pour ${d} : on en parle dès cette semaine pour trouver une solution. À bientôt chez ${e} !`,
    ],
    negative: [
      (p, _e, d) => `Bonjour ${p}, aïe, ce n'est pas du tout l'expérience qu'on veut offrir. Désolés pour ${d}. Passez nous voir ou appelez-nous : on tient à arranger ça.`,
      (p, _e, d) => `Bonjour ${p}, merci de nous l'avoir dit franchement, même si ça pique un peu. Pour ${d}, on a raté quelque chose et on s'en excuse. On aimerait avoir une seconde chance de vous montrer ce qu'on sait faire.`,
    ],
  },
  empathic: {
    positive: [
      (p, _e, d) => `Bonjour ${p}, votre message nous touche sincèrement. Nous mettons beaucoup de soin dans notre travail, et savoir que ${d} est notre plus belle récompense. Merci de votre confiance.`,
      (p, e, d) => `Merci du fond du cœur, ${p}. Prendre le temps d'écrire ces mots compte énormément pour nous. Nous sommes heureux que ${d}, et nous serons ravis de vous retrouver chez ${e}.`,
    ],
    neutral: [
      (p, _e, d) => `Bonjour ${p}, merci d'avoir partagé votre ressenti. Nous comprenons votre déception concernant ${d}, et votre remarque est tout à fait légitime. Nous allons y travailler pour que votre prochaine visite soit à la hauteur.`,
      (p, _e, d) => `Bonjour ${p}, nous sommes navrés que votre visite n'ait pas été pleinement satisfaisante. Nous entendons votre remarque sur ${d} et nous la prenons au sérieux. Merci de nous aider à progresser.`,
    ],
    negative: [
      (p, _e, d) => `Bonjour ${p}, nous sommes sincèrement désolés. Nous comprenons votre frustration concernant ${d}, et vous avez eu raison de nous en faire part. Votre satisfaction nous tient à cœur : contactez-nous, nous trouverons une solution ensemble.`,
      (p, _e, d) => `Bonjour ${p}, nous mesurons votre déception et nous vous présentons nos excuses pour ${d}. Ce n'est pas ce que nous souhaitons pour nos clients. Nous aimerions en parler avec vous directement pour réparer cela.`,
    ],
  },
}

const CAVEATS: Record<Tone, (c: string) => string> = {
  professional: (c) => ` Nous prenons également bonne note de votre remarque sur ${c}.`,
  friendly: (c) => ` Et c'est noté pour ${c}, on y travaille !`,
  empathic: (c) => ` Nous comprenons aussi votre remarque sur ${c}, et nous allons y veiller.`,
}

/** Réponse pré-écrite pour un avis, dans le ton choisi. Aucune IA n'est appelée. */
export function composeReply(review: Review, tone: Tone, variant: number): string {
  const writers = REPLIES[tone][review.sentiment]
  const write = writers[variant % writers.length]
  const firstName = review.author.split(' ')[0]
  const establishment = establishmentById(review.establishmentId).name
  const reply = write(firstName, establishment, review.detail)
  return review.caveat ? reply + CAVEATS[tone](review.caveat) : reply
}

export interface ReplyTemplate {
  id: string
  name: string
  hint: string
  category: string
  content: string
}

/** Réponses types de la page « Réponses IA ». */
export const TEMPLATES: ReplyTemplate[] = [
  {
    id: 'modele-positif',
    name: 'Remerciement',
    hint: 'Pour les avis 4-5 étoiles',
    category: 'Avis positifs',
    content: "Merci beaucoup pour votre avis ! Savoir que votre visite s'est bien passée nous fait très plaisir. À bientôt.",
  },
  {
    id: 'modele-neutre',
    name: 'Avis mitigé',
    hint: 'Pour les avis 3 étoiles',
    category: 'Avis neutres',
    content: "Merci d'avoir pris le temps de nous écrire. Nous prenons note de vos remarques pour nous améliorer, et espérons faire mieux lors de votre prochaine visite.",
  },
  {
    id: 'modele-negatif',
    name: 'Excuses et prise de contact',
    hint: 'Pour les avis 1-2 étoiles',
    category: 'Avis négatifs',
    content: "Nous sommes désolés que votre visite ne se soit pas bien passée. Contactez-nous directement : nous aimerions comprendre ce qui s'est produit et trouver une solution.",
  },
]

export function formatDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Sans accents ni majuscules, pour la recherche. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
