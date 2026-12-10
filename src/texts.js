// -----------------------------------------------------------------------------
// Texts the integration sends to Gladys outside the widgets (src/widgets.js):
// connection status, errors, the report of the configuration action. Four languages, the four of the Gladys interface;
// German says "du", Spanish "usted". test/i18n.test.js checks every table.
// Brand names (Swisscom, Internet-Box) stay as is.
// -----------------------------------------------------------------------------

import { ERROR_KINDS } from './swisscom/errors.js';

/**
 * An action failure: Gladys shows the thrown message in red, the returned one
 * in green. The message is the multi-language object.
 */
export class ActionFailure extends Error {
  constructor(text) {
    super(text.en);
    this.message = text;
  }
}

export const INIT_FAILED = {
  en: 'Initialization failed, check the integration logs.',
  fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
  de: 'Initialisierung fehlgeschlagen, sieh dir die Protokolle der Integration an.',
  es: 'La inicialización ha fallado, consulte los registros de la integración.',
};

export const CONNECTION_TEXT = {
  invalidHost: {
    en: 'Address not understood (local address of the Internet-Box), e.g. 192.168.1.1',
    fr: "Adresse incomprise (adresse locale de l'Internet-Box), ex. 192.168.1.1",
    de: 'Adresse nicht verstanden (lokale Adresse der Internet-Box), z. B. 192.168.1.1',
    es: 'Dirección no válida (dirección local de la Internet-Box), p. ej. 192.168.1.1',
  },
  connecting: {
    en: 'Connecting to the Internet-Box…',
    fr: "Connexion à l'Internet-Box…",
    de: 'Verbindung zur Internet-Box…',
    es: 'Conectando con la Internet-Box…',
  },
};

// One short explanation per error kind (src/swisscom/errors.js).
export const ERROR_TEXT = {
  [ERROR_KINDS.UNREACHABLE]: {
    en: 'the Internet-Box does not answer at this address',
    fr: "l'Internet-Box ne répond pas à cette adresse",
    de: 'die Internet-Box antwortet unter dieser Adresse nicht',
    es: 'la Internet-Box no responde en esta dirección',
  },
  [ERROR_KINDS.NOT_BOX]: {
    en: 'no Internet-Box web interface at this address',
    fr: "pas d'interface web d'Internet-Box à cette adresse",
    de: 'keine Weboberfläche einer Internet-Box unter dieser Adresse',
    es: 'no hay interfaz web de Internet-Box en esta dirección',
  },
  [ERROR_KINDS.AUTH]: {
    en: 'password refused by the Internet-Box',
    fr: "mot de passe refusé par l'Internet-Box",
    de: 'Passwort von der Internet-Box abgelehnt',
    es: 'contraseña rechazada por la Internet-Box',
  },
  [ERROR_KINDS.LOCKED]: {
    en: 'too many wrong passwords: the Internet-Box refuses logins for a while',
    fr: "trop de mots de passe erronés : l'Internet-Box refuse les connexions un moment",
    de: 'zu viele falsche Passwörter: Die Internet-Box sperrt Anmeldungen eine Weile',
    es: 'demasiadas contraseñas erróneas: la Internet-Box bloquea los accesos un tiempo',
  },
  [ERROR_KINDS.PROTOCOL]: {
    en: 'unexpected answer from the Internet-Box, see the logs',
    fr: "réponse inattendue de l'Internet-Box, voir les logs",
    de: 'unerwartete Antwort der Internet-Box, sieh in den Protokollen nach',
    es: 'respuesta inesperada de la Internet-Box, consulte los registros',
  },
};

// The "Test the connection" report.
export const REPORT_TEXT = {
  en: {
    connected: (name, firmware) => `Connected to ${name} (firmware ${firmware}).`,
    internetOn: 'Internet: connected.',
    internetOff: 'Internet: disconnected.',
    line: (type, down, up) => `Line (${type}): ${down} / ${up} Mbit/s.`,
    lineUp: (type) => `Line (${type}): up.`,
    lineDown: (type) => `Line (${type}): down.`,
    hosts: (online, total) => `Devices: ${online} connected, ${total} known by the box.`,
    noPassword: 'Devices: enter the password of the box to follow them.',
    hostsError: (reason) => `Devices: not readable (${reason}).`,
  },
  fr: {
    connected: (name, firmware) => `Connecté à ${name} (firmware ${firmware}).`,
    internetOn: 'Internet : connecté.',
    internetOff: 'Internet : déconnecté.',
    line: (type, down, up) => `Ligne (${type}) : ${down} / ${up} Mbit/s.`,
    lineUp: (type) => `Ligne (${type}) : active.`,
    lineDown: (type) => `Ligne (${type}) : coupée.`,
    hosts: (online, total) => `Appareils : ${online} connectés, ${total} connus de la box.`,
    noPassword: 'Appareils : saisissez le mot de passe de la box pour les suivre.',
    hostsError: (reason) => `Appareils : illisibles (${reason}).`,
  },
  de: {
    connected: (name, firmware) => `Verbunden mit ${name} (Firmware ${firmware}).`,
    internetOn: 'Internet: verbunden.',
    internetOff: 'Internet: getrennt.',
    line: (type, down, up) => `Leitung (${type}): ${down} / ${up} Mbit/s.`,
    lineUp: (type) => `Leitung (${type}): aktiv.`,
    lineDown: (type) => `Leitung (${type}): getrennt.`,
    hosts: (online, total) => `Geräte: ${online} verbunden, ${total} der Box bekannt.`,
    noPassword: 'Geräte: Gib das Passwort der Box ein, um sie zu verfolgen.',
    hostsError: (reason) => `Geräte: nicht lesbar (${reason}).`,
  },
  es: {
    connected: (name, firmware) => `Conectado a ${name} (firmware ${firmware}).`,
    internetOn: 'Internet: conectado.',
    internetOff: 'Internet: desconectado.',
    line: (type, down, up) => `Línea (${type}): ${down} / ${up} Mbit/s.`,
    lineUp: (type) => `Línea (${type}): activa.`,
    lineDown: (type) => `Línea (${type}): cortada.`,
    hosts: (online, total) =>
      `Dispositivos: ${online} conectados, ${total} conocidos por el router.`,
    noPassword: 'Dispositivos: introduzca la contraseña del router para seguirlos.',
    hostsError: (reason) => `Dispositivos: no legibles (${reason}).`,
  },
};

export const LANGUAGE_FALLBACK = 'en';

/** The error text of a kind, as a sentence. */
export const errorMessage = (kind) => {
  const table = ERROR_TEXT[kind] ?? ERROR_TEXT[ERROR_KINDS.PROTOCOL];
  return Object.fromEntries(
    Object.entries(table).map(([language, text]) => [
      language,
      `${text.charAt(0).toUpperCase()}${text.slice(1)}.`,
    ]),
  );
};

export const pick = (table, language) => table?.[language] ?? table?.[LANGUAGE_FALLBACK] ?? '';
