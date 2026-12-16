import type { DemoId } from '../demos/types'
import type { Audience } from './audiences'

/** Couleurs que prend la page quand ce projet est affiché. */
export interface Ambient {
  bg: string
  ink: string
  dim: string
  line: string
  /** Lueur derrière la démo. Absente pour la plupart des projets. */
  glow?: string
}

export interface Project {
  id: DemoId
  name: string
  pitch: string
  /** Ce que le visiteur peut faire dans la mini-version. */
  tryIt: string[]
  facts: { label: string; value: string }[]
  link?: { label: string; href: string }
  /** Ce qui diffère de la vraie application, dit clairement. */
  demoNote: string
  /** Le bloc propre à chaque version de la page. */
  angle: Record<Audience, { title: string; points: string[] }>
  ambient: Ambient
}

export const PROJECTS: Project[] = [
  {
    id: 'vetements',
    name: 'Vêtements',
    pitch:
      'Une application Android qui range le dressing et choisit la tenue du jour selon la météo et l’occasion.',
    tryIt: [
      'Changez l’occasion : la tenue du jour est recalculée.',
      'Ouvrez « Essayer » et faites tourner le mannequin avec la souris ou le doigt.',
      'Changez une pièce sous le mannequin pour l’habiller autrement.',
      'Parcourez le dressing, ouvrez une fiche et envoyez la pièce au lavage.',
    ],
    facts: [
      { label: 'Type', value: 'Application Android' },
      { label: 'Fait avec', value: 'Kotlin, Jetpack Compose, ML Kit, Gemini' },
      { label: 'État', value: 'Application personnelle, en développement' },
    ],
    demoNote:
      'Le mannequin 3D a été créé pour cette démo. Dans la vraie application, la silhouette est dessinée en 2D et l’essayage réaliste passe par une IA, désactivée ici. Le dressing, les marques et la météo sont inventés.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Chaque vêtement est enregistré avec sa couleur, sa chaleur et son style.',
          'Le matin, l’application croise la météo et l’occasion pour proposer une tenue. Le calcul se fait sur le téléphone.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'Un moteur de tenues sans IA : un score qui pèse la chaleur, la météo, le style, la rotation des pièces et les préférences.',
          'L’IA n’intervient que là où le calcul ne suffit pas, et chaque résultat est gardé en cache pour limiter les coûts.',
          'Détourage des photos et couleur dominante calculés sur l’appareil.',
          'Un widget d’écran d’accueil et des notifications planifiées.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Une application mobile complète, pensée pour servir tous les jours : rapide, lisible, utilisable d’une main.',
          'L’essentiel est calculé sur le téléphone, ce qui limite les frais de fonctionnement.',
        ],
      },
    },
    ambient: { bg: '#ECE9E4', ink: '#121211', dim: '#56534E', line: 'rgba(18, 18, 17, 0.18)' },
  },
  {
    id: 'patrimoine',
    name: 'Patrimoine',
    pitch:
      'Une application Android pour voir où en est son argent : ce qu’il reste ce mois-ci, les placements, et ce qu’ils pourraient devenir.',
    tryIt: [
      'Dans « Avenir », déplacez le curseur : la projection est recalculée en direct.',
      'Dans « Placements », glissez sur la courbe pour lire la valeur d’un jour précis.',
      'Touchez l’œil en haut de l’accueil pour masquer tous les montants.',
    ],
    facts: [
      { label: 'Type', value: 'Application Android' },
      { label: 'Fait avec', value: 'Kotlin, Jetpack Compose' },
      { label: 'État', value: 'Application personnelle, en développement' },
    ],
    demoNote:
      'Tous les comptes, les montants et les paiements sont inventés. La vraie application lit les comptes de son utilisateur ; ici, rien n’est connecté.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Une phrase claire et un grand nombre plutôt qu’un tableau : « il te reste tant jusqu’à telle date ».',
          'La projection ne promet rien : elle montre une fourchette, du scénario prudent au scénario favorable.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'Une simulation de Monte-Carlo pour la projection, recalculée à chaque geste (fourchette du 10ᵉ au 90ᵉ centile).',
          'Des graphiques dessinés sur mesure : courbe qu’on parcourt au doigt, bande de projection.',
          'Une estimation de l’impôt français sur les placements.',
          'Un widget, un verrouillage biométrique et des tâches planifiées.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Des chiffres compliqués rendus lisibles : une phrase, un nombre, un graphique qu’on touche.',
          'Une interface colorée qui reste sobre, avec une seule couleur pour les actions.',
        ],
      },
    },
    ambient: { bg: '#4B2FD6', ink: '#FFFFFF', dim: '#DDD5FF', line: 'rgba(255, 255, 255, 0.26)' },
  },
  {
    id: 'reviewmaster',
    name: 'ReviewMaster',
    pitch:
      'Un service en ligne qui aide les commerces à suivre leurs avis Google et à y répondre, avec des réponses proposées par l’IA.',
    tryIt: [
      'Ouvrez « Avis », générez une réponse, puis publiez-la : le taux de réponse monte.',
      'Dans « Réponses IA », changez le ton : les réponses proposées changent.',
      'Filtrez les avis par établissement ou par sentiment.',
      'Dans « QR Code », changez la couleur et téléchargez l’image.',
    ],
    facts: [
      { label: 'Type', value: 'Service en ligne par abonnement' },
      { label: 'Fait avec', value: 'React, TypeScript, Vite, Tailwind, Firestore, Stripe, Gemini' },
      { label: 'État', value: 'En ligne' },
    ],
    link: { label: 'Voir le vrai site', href: 'https://www.reviewmaster.fr' },
    demoNote:
      'C’est une reproduction réduite de la démo publique du site. Les commerces, les avis et les réponses sont inventés, les réponses « IA » sont écrites à l’avance, et rien n’est envoyé à Google.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Un commerçant voit tous ses avis au même endroit et répond en quelques secondes, au lieu de laisser les avis sans réponse.',
          'C’est mon projet le plus abouti : il est en ligne, avec un vrai parcours d’inscription et de paiement.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'Un produit complet tenu seul : site public, tableau de bord, abonnement par carte, e-mails, tâche quotidienne.',
          'La connexion aux fiches Google des commerçants.',
          'Des pages générées à l’avance en HTML pour le référencement.',
          'Des tests de sécurité automatiques sur les routes sensibles.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Un service en ligne complet, de la page d’accueil au paiement.',
          'Un tableau de bord que vos propres clients comprennent sans formation.',
        ],
      },
    },
    ambient: { bg: '#1D4ED8', ink: '#FFFFFF', dim: '#DBEAFE', line: 'rgba(255, 255, 255, 0.28)' },
  },
  {
    id: 'eveil',
    name: 'ÉVEIL',
    pitch:
      'Une application de sport construite comme un jeu de rôle : des quêtes, de l’expérience, des niveaux et un rang à faire monter.',
    tryIt: [
      'Ouvrez « Quêtes » et commencez la séance.',
      'Regardez le mannequin montrer l’exercice, puis validez vos répétitions.',
      'Terminez la quête pour gagner de l’expérience et passer un niveau.',
      'Répartissez vos points d’attribut dans « Statut ».',
    ],
    facts: [
      { label: 'Type', value: 'Application Android' },
      { label: 'Fait avec', value: 'React Native, Expo, Skia, SQLite' },
      { label: 'État', value: 'Projet personnel, en développement' },
    ],
    demoNote:
      'Le chasseur « Alex » et son historique sont inventés. Le mannequin est redessiné en plus simple pour le web. Le suivi de course, le comptage par la caméra et les textes écrits par l’IA ne sont pas dans la mini-version.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Chaque séance est une quête. Les pompes, les squats et les kilomètres font monter des attributs, comme dans un jeu.',
          'Tous les visuels sont dessinés par le code : il n’y a aucune image importée.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'Un mannequin 3D animé dessiné par le code : squelette, cinématique inverse, poses clés interpolées.',
          'Des règles de jeu complètes : expérience, niveaux, rangs, attributs, séries.',
          'Des quêtes générées par IA, avec un générateur local qui prend le relais sans clé ni connexion.',
          'Les données restent sur l’appareil.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Une interface très typée et animée, qui donne envie de revenir.',
          'Utile pour une application de coaching, de fidélité ou d’apprentissage.',
        ],
      },
    },
    ambient: {
      bg: '#060B15',
      ink: '#E3ECF8',
      dim: '#9DB2CF',
      line: 'rgba(63, 184, 255, 0.3)',
      glow: 'rgba(31, 78, 138, 0.55)',
    },
  },
  {
    id: 'stickbuddy',
    name: 'StickBuddy',
    pitch:
      'Un petit bonhomme-bâton qui vit sur le bureau de Windows : il se promène sur la barre des tâches, grimpe sur les fenêtres, et on peut l’attraper pour le lancer.',
    tryIt: [
      'Attrapez le bonhomme et lancez-le, doucement puis fort : la réception change.',
      'Déplacez une fenêtre pendant qu’il est dessus.',
      'Fermez la fenêtre sous ses pieds.',
      'Laissez-le tranquille quelques secondes : il part se promener.',
    ],
    facts: [
      { label: 'Type', value: 'Logiciel Windows' },
      { label: 'Fait avec', value: 'C#, .NET 10, API Windows' },
      { label: 'État', value: 'En développement : le mouvement est en place, ses réactions viendront ensuite' },
    ],
    demoNote:
      'Le vrai StickBuddy se promène sur un vrai bureau Windows. Ici, le bureau et ses fenêtres sont factices, et le moteur d’animation a été réécrit pour le web.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Un compagnon de bureau original, animé par des règles plutôt que par des images toutes faites : il s’adapte à ce qu’il trouve sous ses pieds.',
          'Il ne se connecte à rien et ne regarde pas ce que vous faites.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'De l’animation calculée : des allures sans glissement des pieds, de la cinématique inverse, quatre réceptions choisies à l’impact.',
          'De la navigation : recherche de chemin entre les fenêtres, sauts vérifiés par simulation.',
          'Une vie privée vérifiée à la compilation : aucun accès réseau, aucune télémétrie, un test inspecte les fichiers produits.',
          'Une fenêtre transparente qui ne prend jamais le focus : seul le corps du bonhomme capte les clics.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Un logiciel Windows qui tourne en fond sans gêner.',
          'Un soin du détail qui se voit : le mouvement est le produit.',
        ],
      },
    },
    ambient: { bg: '#FFD84A', ink: '#0E0F12', dim: '#4C421C', line: 'rgba(14, 15, 18, 0.24)' },
  },
  {
    id: 'dualbridge',
    name: 'DualBridge',
    pitch:
      'Un logiciel libre pour jouer sur ordinateur avec des manettes PlayStation et Switch Pro : jusqu’à huit manettes à la fois, chacune avec sa couleur, son profil et ses vibrations.',
    tryIt: [
      'Appuyez sur les boutons de la manette et attrapez un stick : la photo réagit.',
      'Dans « Lumière », choisissez « Fixe » puis une couleur : la manette et la page prennent la même teinte.',
      'Essayez l’effet arc-en-ciel, puis éteignez la barre lumineuse.',
      'Dans « Soirée », tirez les équipes au sort : chaque manette prend la couleur de son équipe.',
    ],
    facts: [
      { label: 'Type', value: 'Logiciel libre pour Windows et macOS' },
      { label: 'Fait avec', value: 'Rust, Tauri, Svelte' },
      { label: 'État', value: 'Version 0.6.0, gratuite, à télécharger sur GitHub' },
    ],
    link: { label: 'Voir et télécharger sur GitHub', href: 'https://github.com/venatus57/DualBridge' },
    demoNote:
      'C’est l’interface du vrai logiciel, refaite en petit pour le web : les manettes sont simulées et rien n’est piloté. La latence affichée est celle de cette démo dans votre navigateur, pas celle du logiciel. Les photos des manettes viennent de Wikimedia Commons (DualSense : Chris Woodrich, CC BY-SA 4.0, modifiée ; DualShock 4 et manette Pro : Evan-Amos, domaine public). DualBridge n’est affilié ni à Sony ni à Nintendo.',
    angle: {
      perso: {
        title: 'L’idée',
        points: [
          'Brancher une manette de console sur un ordinateur devrait être simple, même à plusieurs.',
          'Chaque joueur a sa couleur : on sait tout de suite quelle manette est à qui.',
          'Le logiciel est gratuit et son code est public.',
        ],
      },
      recruteurs: {
        title: 'Ce qu’il y a dedans',
        points: [
          'Un sujet proche du matériel, écrit en Rust : lecture directe des manettes en USB et en Bluetooth, manette Xbox virtuelle pour les jeux, un fil d’exécution par manette pour limiter la latence.',
          'Un protocole testé sans matériel : trames enregistrées et manettes simulées.',
          'Un logiciel publié : installateurs Windows et macOS construits automatiquement, mises à jour intégrées, interface en français et en anglais.',
          'Des téléphones qui deviennent des manettes en scannant un QR code, sans rien installer.',
        ],
      },
      clients: {
        title: 'Ce que ça montre pour votre projet',
        points: [
          'Un logiciel de bureau fini : installateur, assistant de premier lancement, mises à jour automatiques.',
          'Une interface avec du caractère, qui reste lisible d’un coup d’œil.',
        ],
      },
    },
    ambient: {
      bg: '#14161A',
      ink: '#F2F4F8',
      dim: '#A7AFBC',
      line: 'rgba(255, 255, 255, 0.18)',
      glow: 'rgba(45, 110, 255, 0.4)',
    },
  },
]

export const PROJECT_BY_ID = Object.fromEntries(PROJECTS.map((p) => [p.id, p])) as Record<
  DemoId,
  Project
>
