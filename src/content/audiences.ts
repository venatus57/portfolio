/** Les trois versions de la page : mêmes démos, textes différents. */
export type Audience = 'perso' | 'recruteurs' | 'clients'

export const GITHUB_URL = 'https://github.com/venatus57'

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
  sections: Section[]
  contact: { title: string; text: string; button: string }
}

export const AUDIENCES: Record<Audience, AudienceContent> = {
  perso: {
    path: '',
    label: 'Vitrine',
    tagline: 'Je construis des applications, seul. En voici six, à essayer ici.',
    sections: [
      {
        title: 'À propos',
        paragraphs: [
          'Je m’appelle Kylian. Je conçois et je construis mes applications seul, du premier croquis à la version qui tourne : des applications Android, un service en ligne, des logiciels pour ordinateur.',
          'Je préfère montrer que décrire. Chaque projet de cette page se manipule directement.',
        ],
      },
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
      text: 'Mes projets publics et mon activité sont sur GitHub.',
      button: 'Ouvrir mon profil GitHub',
    },
  },
  recruteurs: {
    path: 'recruteurs/',
    label: 'Recruteurs',
    tagline: 'Six projets que j’ai conçus et construits seul. Testez-les ici, sans rien installer.',
    sections: [
      {
        title: 'En bref',
        paragraphs: [
          'Je m’appelle Kylian. Je mène mes projets seul, de l’idée à la mise en ligne : conception, interface, code, paiement, mise en production.',
          'Les six démos de cette page reprennent le design et les règles de calcul des vraies applications. Pour chaque projet, la colonne de texte indique ce qu’il contient.',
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
      text: 'Mon profil GitHub regroupe mes projets publics.',
      button: 'Ouvrir mon profil GitHub',
    },
  },
  clients: {
    path: 'clients/',
    label: 'Clients',
    tagline: 'Je conçois et je construis des applications sur mesure. Essayez ce que ça donne.',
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
      text: 'Pour l’instant, le plus simple est de me joindre par mon profil GitHub.',
      button: 'Ouvrir mon profil GitHub',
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
