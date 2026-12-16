# Portfolio de Kylian

Six projets, chacun présenté par une mini-version à essayer directement dans le navigateur.

**Le site : <https://venatus57.github.io/portfolio/>**

La page existe en trois versions, avec les mêmes démos et des textes différents :

- [vitrine](https://venatus57.github.io/portfolio/)
- [recruteurs](https://venatus57.github.io/portfolio/recruteurs/)
- [clients](https://venatus57.github.io/portfolio/clients/)

## Les projets

| Projet | Ce que c'est |
| --- | --- |
| Vêtements | Application Android qui range le dressing et choisit la tenue du jour |
| Patrimoine | Application Android pour suivre son argent et ses placements |
| ReviewMaster | Service en ligne pour suivre ses avis Google et y répondre |
| ÉVEIL | Application de sport construite comme un jeu de rôle |
| StickBuddy | Petit bonhomme-bâton qui vit sur le bureau de Windows |
| DualBridge | Logiciel libre pour jouer sur ordinateur avec des manettes PlayStation et Switch Pro |

## À savoir

- Chaque mini-version est une réécriture pour le web. Les données affichées sont inventées.
- Rien n'est installé, rien n'est enregistré, et les démos n'envoient rien sur Internet.
- Les photos des manettes de la démo DualBridge viennent de Wikimedia Commons. Leurs auteurs et leurs licences sont dans [`src/demos/dualbridge/assets/CREDITS.md`](src/demos/dualbridge/assets/CREDITS.md). DualBridge n'est affilié ni à Sony ni à Nintendo.

## Lancer le site sur son ordinateur

```
npm install
npm run dev
```

Pour fabriquer la version à mettre en ligne :

```
npm run build
```

Le site est fait avec React, TypeScript et Vite.
