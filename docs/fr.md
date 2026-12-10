# Swisscom Internet-Box

Suivez votre **Internet-Box Swisscom** dans Gladys Assistant : qui est à la maison, l'état
d'Internet et de la ligne, les débits de synchronisation, les appareils connectés, et une alerte
quand un appareil jamais vu rejoint votre réseau. Tout reste sur votre réseau local : l'intégration
lit les services web de la box, comme son interface web, sans aucun cloud. Elle ne fait que lire :
rien n'est jamais modifié sur la box.

Développée sans le matériel : vos retours sont bienvenus, sur
[les issues du projet](https://github.com/guim31/gladys-swisscom/issues). Cette intégration n'est
pas affiliée à Swisscom.

## Présentation

- **Présence** : chaque appareil choisi (un téléphone, un portable, un NAS câblé) devient un
  capteur de présence, présent tant que l'Internet-Box le voit connecté, en Wi-Fi ou par câble.
- **Ligne** : Internet connecté, ligne active, débits de synchronisation de la ligne (VDSL, G.fast
  ou fibre, quand la box les donne), depuis quand la box est allumée, le firmware.
- **Nouveaux appareils** : un déclencheur de scène quand la box liste un appareil qu'elle ne
  listait pas encore.
- **Scènes** : un appareil suivi est arrivé ou parti, un nouvel appareil, Internet coupé et
  rétabli ; une action qui lit la box tout de suite.
- **Widgets** : l'Internet-Box, et les appareils présents.

## Prérequis

- Une **Internet-Box Swisscom** (Internet-Box 2, 3, 4, 5, standard, plus, ultra) avec son
  interface web locale.
- Le **mot de passe** de l'interface web (utilisateur `admin`), imprimé sur l'étiquette de la box
  si vous ne l'avez pas changé. Sans lui, seuls l'état d'Internet, de la ligne et les débits sont
  lus.
- Gladys Assistant 5.3 ou plus récent, sur le même réseau local que la box.

## Configuration

- **Adresse de l'Internet-Box** : `192.168.1.1` (par défaut) ou l'adresse de votre box, par exemple
  `internetbox.home`, avec `:port` au besoin. HTTPS est essayé d'abord (les firmwares récents ne
  servent l'interface web qu'en HTTPS, avec un certificat qui ne peut pas correspondre à une adresse
  locale : il est accepté), puis HTTP (anciens firmwares). Tapez `https://` ou `http://` pour en
  imposer un.
- **Mot de passe de la box** : le mot de passe de l'interface web. Nécessaire pour la présence, les
  appareils connectés et les nouveaux appareils. Il ne sert qu'à lire.
- **Intervalle de rafraîchissement** : de 30 secondes à 5 minutes (1 minute par défaut).
- **Délai de départ (minutes)** : un appareil qui n'est plus vu ne compte comme absent qu'après ce
  délai (5 minutes par défaut, de 0 à 60).
- **Langue des noms** : langue des noms d'appareils et de fonctionnalités (français par défaut),
  fixés quand un appareil est ajouté à Gladys.

## Appareils

Ouvrez l'onglet **Découverte** de l'intégration : l'Internet-Box vient en premier, puis les
appareils qu'elle connaît, les suivis d'abord, puis ceux qui ont un nom, puis les plus récemment vus
(250 au plus).

### L'Internet-Box

Nommée d'après son modèle (« Internet-Box 4 »), avec les fonctionnalités que la box expose :

| Fonctionnalité            | Signification                                          |
| ------------------------- | ------------------------------------------------------ |
| Internet connecté         | 1 tant que la box est en ligne                         |
| Ligne active              | 1 tant que la ligne (DSL, fibre, Ethernet) est active  |
| Débit de ligne descendant | débit de synchronisation de la ligne, en Mbit/s        |
| Débit de ligne montant    | débit de synchronisation montant, en Mbit/s            |
| Box allumée depuis        | heures depuis le démarrage de la box                   |
| Appareils connectés       | appareils connectés à la box (mot de passe nécessaire) |
| Version du firmware       | la version logicielle de la box                        |

Les débits existent sur une ligne VDSL ou G.fast et sur la fibre, quand la box les donne ; sur un
WAN Ethernet, ils sont absents. Rien n'est pilotable.

### Appareils du réseau (présence)

Chaque appareil ajouté reçoit une fonctionnalité, **Présence** : 1 tant que l'Internet-Box le voit
connecté, 0 une fois qu'il n'a plus été vu pendant le délai de départ. Un téléphone en veille quitte
le Wi-Fi quelques minutes : gardez un délai de quelques minutes. Quand la box ne peut pas être lue,
les présences ne changent pas.

## Widgets

- **Internet-Box** : débits descendant et montant, appareils connectés, état d'Internet et de la
  ligne, durée depuis le démarrage de la box et firmware. Réglages : Afficher les débits de la
  ligne, Afficher les appareils connectés, Afficher état de la ligne, durée et firmware.
- **Appareils présents** : les appareils suivis avec le nom que vous leur avez donné dans Gladys,
  les présents d'abord, et depuis quand un absent est parti. Réglage : tous les appareils suivis, ou
  les présents seulement.

## Déclencheurs de scène

- **Un appareil suivi est arrivé** : un des appareils ajoutés à Gladys est de nouveau connecté.
  Variables : appareil, nom de l'appareil, adresse MAC, adresse IP.
- **Un appareil suivi est parti** : un des appareils ajoutés à Gladys n'a plus été vu pendant le
  délai de départ. Mêmes variables.
- **Un nouvel appareil a rejoint le réseau** : la box liste un appareil qu'elle ne listait pas
  depuis le démarrage de l'intégration (un visiteur, un appareil inconnu). Variables : nom de
  l'appareil, adresse MAC, adresse IP. La box garde longtemps les appareils qu'elle a vus : un
  appareil connu qui revient n'est pas nouveau.
- **Internet coupé** : l'Internet-Box perd sa connexion Internet.
- **Internet rétabli** : l'Internet-Box est de nouveau en ligne. Variable : durée de la coupure
  (minutes).

Aucun événement au premier relevé après un démarrage, seulement sur un changement.

## Actions de scène

- **Lire l'Internet-Box maintenant** : lit la box tout de suite et donne trois valeurs aux étapes
  suivantes de la scène : Internet connecté (oui ou non), Appareils connectés, Appareils suivis
  présents. Une box qui ne répond pas s'affiche en rouge.

## Actions de configuration

- **Tester la connexion** : relit l'Internet-Box (et se connecte avec le mot de passe), puis
  affiche le modèle, le firmware, Internet, la ligne et le nombre d'appareils. Un échec s'affiche en
  rouge avec sa raison.

## Exemples de scènes

- « Quand **Un appareil suivi est parti** et que personne n'est présent, éteindre les lumières. »
- « Quand **Un nouvel appareil a rejoint le réseau**, m'envoyer son nom et son adresse MAC. »
- « Quand **Internet coupé**, allumer une lampe en rouge ; quand **Internet rétabli**, m'envoyer la
  durée de la coupure. »

## Utilisation du réseau

L'intégration parle à la box sur `/ws`, comme son interface web. À chaque relevé, elle demande les
informations de la box et l'état de la connexion Internet (publics), puis, avec le mot de passe, la
liste des appareils dans une session qui reste ouverte entre deux relevés (la box la ferme après dix
minutes d'inactivité, et l'intégration se reconnecte), puis les débits de la ligne. Cinq petites
requêtes au plus. Après un mot de passe refusé, elle attend une heure avant de réessayer : cinq mots
de passe erronés de suite font refuser les connexions par la box un moment. Rien ne part sur
Internet.

## Dépannage

- **L'Internet-Box ne répond pas à cette adresse** : vérifiez l'adresse (`192.168.1.1` par
  défaut). Si vous avez imposé `http://`, essayez sans : les firmwares récents ne répondent qu'en
  HTTPS.
- **Pas d'interface web d'Internet-Box à cette adresse** : un autre appareil répond à cette
  adresse.
- **Mot de passe refusé par l'Internet-Box** : vérifiez-le dans l'interface web. Après un refus,
  l'intégration attend une heure avant de réessayer ; enregistrer la configuration ou « Tester la
  connexion » réessaie tout de suite.
- **Trop de mots de passe erronés** : la box refuse toute connexion un moment ; l'intégration attend une
  heure (ou le délai annoncé par la box, s'il est plus long), n'envoie rien pendant ce temps, même
  pour « Tester la connexion », puis réessaie ; corrigez d'abord le mot de passe.

`LOG_LEVEL=debug` montre chaque relevé dans les logs de l'intégration ; jamais le mot de passe.

## Limites

- Développée et testée sans le matériel, contre une simulation de la box construite à partir des
  réponses publiées par des projets ouverts (crédités dans le README) : à confirmer sur une vraie
  box.
- Les débits de la ligne dépendent du modèle et du firmware ; certaines box peuvent ne pas les
  donner.
- La présence suit la liste des appareils de la box : un téléphone avec une adresse MAC aléatoire
  par réseau apparaît sous cette adresse.
- L'intégration ne fait que lire : pas de Wi-Fi à couper, pas de redémarrage, pas de téléphone.
