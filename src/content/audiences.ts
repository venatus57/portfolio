/** Les trois versions de la page : mêmes démos, textes différents. */
export type Audience = 'perso' | 'recruteurs' | 'clients'

export const GITHUB_URL = 'https://github.com/venatus57'
export const LINKEDIN_URL = 'https://www.linkedin.com/in/kylian-yeponde/'

export type Network = 'github' | 'linkedin'

export const NETWORKS: Record<Network, { url: string; name: string; button: string }> = {
  github: { url: GITHUB_URL, name: 'GitHub', button: 'Ouvrir mon profil GitHub' },
  linkedin: { url: LINKEDIN_URL, name: 'LinkedIn', button: 'Ouvrir mon profil LinkedIn' },
}

interface Section {
  title: string
  paragraphs?: string[]
  items?: { term: string; detail: string }[]
}

export interface AudienceContent {
  /** Chemin de la page depuis la racine du site. */
  path: string
  label: string
  tagline: string
  /** Ce que Kylian dit de lui en haut de page, à côté de sa photo et sous l'accroche. */
  about: string[]
  sections: Section[]
  /** `first` : le profil mis en avant, l'autre suit en bouton discret. */
  contact: { title: string; text: string; first: Network }
}

export const AUDIENCES: Record<Audience, AudienceContent> = {
  perso: {
    path: '',
    label: 'Vitrine',
    tagline: 'Je construis des applications, seul. En voici six, à essayer ici.',
    about: [
      'Je suis étudiant en intelligence artificielle et data science à aivancity, en Île-⁠de-⁠France.',
      'À côté des cours, je mène mes projets du premier croquis à la version qui tourne : des applications Android, des logiciels pour ordinateur, et ReviewMaster, le service en ligne que j’ai fondé en 2024.',
      'Je cherche un stage en intelligence artificielle, de mai à juillet 2027.',
    ],
    sections: [
      {
        title: 'Comment sont faites ces démos',
        paragraphs: [
          'Chaque mini-version est une réécriture pour le web de la vraie application, avec le même design et les mêmes règles de calcul.',
          'Les données sont inventées. Rien n’est installé, rien n’est enregistré, rien n’est envoyé.',
        ],
      },
    ],
    contact: {
      title: 'Me retrouver',
      text: 'Mes projets publics sont sur GitHub. Pour m’écrire, le plus simple est LinkedIn.',
      first: 'github',
    },
  },
  recruteurs: {
    path: 'recruteurs/',
    label: 'Recruteurs',
    tagline: 'Six projets que j’ai conçus et construits seul. Testez-⁠les ici, sans rien installer.',
    about: [
      'Je suis étudiant en IA et data science à aivancity, et je cherche un stage en IA de mai à juillet 2027.',
      'J’ai fondé ReviewMaster en 2024 et je mène mes projets de l’idée à la mise en ligne : conception, interface, code, paiement, mise en production.',
      'Les démos ci-dessous reprennent le design et les règles de calcul des vraies applications.',
    ],
    sections: [
      {
        title: 'Mon parcours',
        items: [
          { term: 'Depuis 2024', detail: 'Fondateur et développeur de ReviewMaster' },
          {
            term: 'Mai à juillet 2026',
            detail:
              'Stage de développeur web et IA chez BraindCode : un logiciel de gestion de contenu pour la restauration, avec des agents IA reliés au logiciel',
          },
          {
            term: 'Janvier à avril 2026',
            detail: 'Projet de data avec aivancity : un outil d’IA pour le marché de l’art, des données au tableau de bord',
          },
          { term: 'Janvier 2026', detail: 'Certification Microsoft Power Platform Fundamentals' },
          { term: '2025 à 2030', detail: 'aivancity, Programme Grande École, IA' },
        ],
      },
      {
        title: 'Ce que j’ai utilisé, et où',
        items: [
          { term: 'Kotlin, Jetpack Compose', detail: 'Vêtements, Patrimoine' },
          { term: 'React, TypeScript, Vite', detail: 'ReviewMaster, cette page' },
          { term: 'React Native, Expo', detail: 'ÉVEIL' },
          { term: 'C#, .NET', detail: 'StickBuddy' },
          { term: 'Rust, Tauri, Svelte', detail: 'DualBridge' },
          { term: 'Paiement, base de données, e-mails', detail: 'ReviewMaster' },
          { term: 'IA dans un produit', detail: 'ReviewMaster, Vêtements, ÉVEIL' },
          { term: 'Matériel : USB et Bluetooth', detail: 'DualBridge' },
          { term: 'Animation et 3D', detail: 'StickBuddy, ÉVEIL, cette page' },
        ],
      },
    ],
    contact: {
      title: 'Me contacter',
      text: 'Le plus simple est de m’écrire sur LinkedIn. Mes projets publics sont sur GitHub.',
      first: 'linkedin',
    },
  },
  clients: {
    path: 'clients/',
    label: 'Clients',
    tagline: 'Je conçois et je construis des applications sur mesure. Essayez ce que ça donne.',
    about: [
      'J’ai fondé ReviewMaster en 2024, un service en ligne pour les commerces, et j’étudie l’intelligence artificielle à aivancity.',
      'Les six projets de cette page sont les miens. Chacun se manipule directement, pour que vous jugiez sur du concret.',
    ],
    sections: [
      {
        title: 'Ce que je peux construire pour vous',
        items: [
          {
            term: 'Une application mobile',
            detail: 'Comme Vêtements, Patrimoine ou ÉVEIL : pensée pour le téléphone, agréable à utiliser tous les jours.',
          },
          {
            term: 'Un service en ligne',
            detail: 'Comme ReviewMaster : un site, des comptes clients, un tableau de bord et le paiement par carte.',
          },
          {
            term: 'Un logiciel pour ordinateur',
            detail: 'Comme DualBridge ou StickBuddy : un programme pour Windows ou macOS, avec son installateur et ses mises à jour.',
          },
        ],
      },
      {
        title: 'Comment ça se passe',
        paragraphs: [
          'Je travaille seul : vous parlez directement à la personne qui construit.',
          'Vous voyez tôt une version qui fonctionne, comme les démos de cette page, pour décider de la suite sur du concret.',
        ],
      },
    ],
    contact: {
      title: 'Parler de votre projet',
      text: 'Écrivez-moi sur LinkedIn et dites-moi en quelques lignes ce que vous voulez construire.',
      first: 'linkedin',
    },
  },
}

export const AUDIENCE_ORDER: Audience[] = ['perso', 'recruteurs', 'clients']

export function readAudience(): Audience {
  const value = document.documentElement.dataset.audience
  return value === 'recruteurs' || value === 'clients' ? value : 'perso'
}

/** Lien relatif d'une version de la page vers une autre. */
export function audienceHref(from: Audience, to: Audience): string {
  const up = AUDIENCES[from].path ? '../' : './'
  return up + AUDIENCES[to].path
}
