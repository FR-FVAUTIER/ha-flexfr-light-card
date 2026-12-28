# HA Flexfr Light Card

Carte lumière illustrée en 3D pour Home Assistant. Un bandeau montre la pièce éclairée par la lampe, avec sa vraie intensité et sa vraie couleur. Les réglages s'ouvrent en dessous.

La nuit :

![Quatre cartes de nuit, dont une suspension en paille avec ses réglages ouverts](docs/nuit.png)

Le jour :

![Les quatre mêmes cartes en plein jour](docs/jour.png)

Sur téléphone, en thème sombre :

<img src="docs/telephone.png" alt="La carte sur téléphone, réglages ouverts" width="320">

## Utilisation

- **Toucher le bandeau** ouvre ou ferme les réglages.
- **Toucher la pastille ronde** à gauche allume ou éteint la lampe, même quand la carte est fermée.
- **Le trait vertical** règle l'intensité. **Plein** met la lampe à 100 % et **Veilleuse** à 5 %, en blanc très chaud si l'ampoule sait le faire.
- **La température du blanc et les pastilles** changent la couleur. La dernière pastille ouvre une glissière de teinte.
- **Toucher le grand pourcentage** ouvre la fiche détaillée de Home Assistant.
- Seuls les réglages que l'ampoule sait faire apparaissent.
- La pièce passe du jour à la nuit avec l'entité `sun.sun`, et le nom de la pièce vient de la zone de la lampe dans Home Assistant.
- Une lampe indisponible est affichée en gris, sans aucune valeur.

La carte fonctionne avec toute entité `light`, que l'ampoule soit en Zigbee, en wifi ou en MQTT.

## Installation

### Home Assistant 2026.11 ou plus récent

HACS est intégré à Home Assistant sous le nom de Marketplace.

1. Ouvrez **Paramètres > Marketplace**.
2. En haut à droite, choisissez l'ajout par lien GitHub (« Add from link » en anglais).
3. Collez `https://github.com/FR-FVAUTIER/ha-flexfr-light-card`. Si un type est demandé, choisissez **Dashboard**.
4. Ouvrez **HA Flexfr Light Card** dans la liste, puis installez-la.
5. Rechargez la page du navigateur.

### Versions plus anciennes, avec HACS

1. Ouvrez **HACS**, puis le menu à trois points et **Dépôts personnalisés**.
2. Collez `https://github.com/FR-FVAUTIER/ha-flexfr-light-card` avec le type **Dashboard**.
3. Ouvrez **HA Flexfr Light Card**, téléchargez-la, puis rechargez la page du navigateur.

## Configuration

Dans votre dashboard, passez en mode édition, ajoutez une carte et cherchez **Flexfr Light Card**. Tout se règle dans l'éditeur visuel. En YAML :

```yaml
type: custom:flexfr-light-card
entity: light.salon_salon
name: Salon
lamp: rattan
power: sensor.salon_puissance
scenes:
  - scene.detente
```

| Option | Défaut | Rôle |
|---|---|---|
| `entity` | obligatoire | La lampe à piloter |
| `name` | nom dans Home Assistant | Nom affiché |
| `lamp` | `floor` | Dessin : `floor` (lampadaire de salon), `rattan` (suspension en rotin du salon), `pendant` (suspension de cuisine) ou `bedside` (lampe de chevet) |
| `expanded` | `false` | `true` ouvre les réglages au chargement |
| `power` | aucun | Capteur de puissance, pour afficher les watts |
| `scenes` | aucune | Scènes de Home Assistant, une par bouton |
| `animation` | `true` | `false` supprime les transitions |

## Tests

Testé avec Home Assistant 2026.2.3 et 2026.12.3, avec les lampes de démonstration de Home Assistant.

## Développement

```sh
npm ci
npm run check   # types
npm test        # calculs : états, couleurs, intensité
npm run build   # produit dist/ha-flexfr-light-card.js
```

`dist/ha-flexfr-light-card.js` est versionné, car c'est le fichier que HACS installe. Les images des pièces sont calculées par `tools/scenes/render.mjs`.
