# Swisscom Internet-Box

Verfolge deine **Swisscom Internet-Box** in Gladys Assistant: wer zu Hause ist, den Zustand von
Internet und Leitung, die Synchronisationsraten, die verbundenen Geräte und eine Meldung, wenn ein
noch nie gesehenes Gerät dein Netzwerk betritt. Alles bleibt in deinem lokalen Netz: Die
Integration liest die Webdienste der Box, wie ihre Weboberfläche, ohne Cloud. Die Integration liest nur: An der
Box wird nie etwas geändert.

Ohne die Hardware entwickelt: Rückmeldungen willkommen, in
[den Issues des Projekts](https://github.com/guim31/gladys-swisscom/issues). Diese Integration ist
nicht mit Swisscom verbunden.

## Überblick

- **Anwesenheit**: Jedes gewählte Gerät (ein Handy, ein Laptop, ein NAS am Kabel) wird ein
  Anwesenheitssensor, anwesend, solange die Internet-Box es als verbunden zeigt, im WLAN oder am
  Kabel.
- **Leitung**: Internet verbunden, Leitung aktiv, die Synchronisationsraten der Leitung (VDSL,
  G.fast oder Glasfaser, wenn die Box sie liefert), wie lange die Box läuft, die Firmware.
- **Neue Geräte**: ein Szenenauslöser, wenn die Box ein Gerät listet, das sie bisher nicht kannte.
- **Szenen**: ein verfolgtes Gerät ist angekommen oder gegangen, ein neues Gerät, Internet
  ausgefallen und wiederhergestellt; eine Aktion, die die Box sofort abfragt.
- **Widgets**: die Internet-Box und die Geräte zu Hause.

## Voraussetzungen

- Eine **Swisscom Internet-Box** (Internet-Box 2, 3, 4, 5, standard, plus, ultra) mit ihrer
  lokalen Weboberfläche.
- Das **Passwort** der Weboberfläche (Benutzer `admin`), auf dem Aufkleber der Box, wenn du es
  nicht geändert hast. Ohne es werden nur der Zustand von Internet, der Leitung und die Raten
  gelesen.
- Gladys Assistant 5.3 oder neuer, im selben lokalen Netz wie die Box.

## Konfiguration

- **Adresse der Internet-Box**: `192.168.1.1` (Standard) oder die Adresse deiner Box, zum Beispiel
  `internetbox.home`, bei Bedarf mit `:Port`. Zuerst wird HTTPS versucht (neuere Firmwares liefern
  die Weboberfläche nur über HTTPS, mit einem Zertifikat, das zu keiner lokalen Adresse passen kann:
  Es wird akzeptiert), dann HTTP (ältere Firmwares). Gib `https://` oder `http://` ein, um eines zu
  erzwingen.
- **Passwort der Box**: das Passwort der Weboberfläche. Nötig für Anwesenheit, verbundene und neue
  Geräte. Es dient nur zum Lesen.
- **Aktualisierungsintervall**: 30 Sekunden bis 5 Minuten (Standard 1 Minute).
- **Abwesenheitsverzögerung (Minuten)**: Ein nicht mehr gesehenes Gerät gilt erst nach dieser
  Verzögerung als abwesend (Standard 5 Minuten, 0 bis 60).
- **Sprache der Namen**: Sprache der Geräte- und Funktionsnamen (Standard Französisch), festgelegt,
  wenn ein Gerät zu Gladys hinzugefügt wird.

## Geräte

Öffne den Tab **Entdecken** der Integration: zuerst die Internet-Box, dann die Geräte, die sie
kennt, die verfolgten zuerst, dann die mit Namen, dann die zuletzt gesehenen (höchstens 250).

### Die Internet-Box

Nach ihrem Modell benannt („Internet-Box 4“), mit den Funktionen, die die Box bereitstellt:

| Funktion              | Bedeutung                                                   |
| --------------------- | ----------------------------------------------------------- |
| Internet verbunden    | 1, solange die Box online ist                               |
| Leitung aktiv         | 1, solange die Leitung (DSL, Glasfaser, Ethernet) aktiv ist |
| Leitung Download-Rate | Synchronisationsrate der Leitung, Download, in Mbit/s       |
| Leitung Upload-Rate   | Synchronisationsrate der Leitung, Upload, in Mbit/s         |
| Box läuft seit        | Stunden seit dem Start der Box                              |
| Verbundene Geräte     | mit der Box verbundene Geräte (braucht das Passwort)        |
| Firmware-Version      | die Softwareversion der Box                                 |

Die Raten gibt es auf einer VDSL- oder G.fast-Leitung und auf Glasfaser, wenn die Box sie liefert;
an einem Ethernet-WAN fehlen sie. Nichts ist steuerbar.

### Netzwerkgeräte (Anwesenheit)

Jedes hinzugefügte Gerät erhält eine Funktion, **Anwesenheit**: 1, solange die Internet-Box es als
verbunden zeigt, 0, sobald es während der Abwesenheitsverzögerung nicht mehr gesehen wurde. Ein
schlafendes Handy verlässt das WLAN für ein paar Minuten: Behalte eine Verzögerung von ein paar
Minuten. Kann die Box nicht gelesen werden, ändern sich die Anwesenheiten nicht.

## Widgets

- **Internet-Box**: Download- und Upload-Rate, verbundene Geräte, der Zustand von Internet und
  Leitung, die Zeit seit dem Start der Box und die Firmware. Einstellungen: Leitungsraten anzeigen,
  Verbundene Geräte anzeigen, Leitungsstatus, Laufzeit und Firmware anzeigen.
- **Geräte zu Hause**: die verfolgten Geräte mit dem Namen, den du ihnen in Gladys gegeben hast,
  anwesende zuerst, und seit wann ein abwesendes gegangen ist. Einstellung: alle verfolgten Geräte
  oder nur anwesende.

## Szenenauslöser

- **Ein verfolgtes Gerät ist angekommen**: Eines der zu Gladys hinzugefügten Geräte ist wieder
  verbunden. Variablen: Gerät, Gerätename, MAC-Adresse, IP-Adresse.
- **Ein verfolgtes Gerät ist gegangen**: Eines der zu Gladys hinzugefügten Geräte wurde während der
  Abwesenheitsverzögerung nicht gesehen. Dieselben Variablen.
- **Ein neues Gerät ist im Netzwerk**: Die Box listet ein Gerät, das sie seit dem Start der
  Integration nicht kannte (ein Besuch, ein unbekanntes Gerät). Variablen: Gerätename, MAC-Adresse,
  IP-Adresse. Die Box behält gesehene Geräte lange: Ein bekanntes Gerät, das zurückkommt, ist nicht
  neu.
- **Internet ausgefallen**: Die Internet-Box verliert ihre Internetverbindung.
- **Internet wiederhergestellt**: Die Internet-Box ist wieder online. Variable: Dauer des Ausfalls
  (Minuten).

Kein Ereignis bei der ersten Abfrage nach einem Start, nur bei einer Änderung.

## Szenenaktionen

- **Internet-Box jetzt abfragen**: fragt die Box sofort ab und gibt den nächsten Schritten der
  Szene drei Werte: Internet verbunden (ja oder nein), Verbundene Geräte, Anwesende verfolgte
  Geräte. Eine Box, die nicht antwortet, erscheint rot.

## Konfigurationsaktionen

- **Verbindung testen**: liest die Internet-Box erneut (und meldet sich mit dem Passwort an) und
  zeigt dann Modell, Firmware, Internet, Leitung und die Zahl der Geräte. Ein Fehler erscheint rot
  mit seinem Grund.

## Szenenbeispiele

- „Wenn **Ein verfolgtes Gerät ist gegangen** und niemand anwesend ist, die Lichter ausschalten.“
- „Wenn **Ein neues Gerät ist im Netzwerk**, mir seinen Namen und seine MAC-Adresse schicken.“
- „Wenn **Internet ausgefallen**, eine Lampe rot einschalten; wenn **Internet wiederhergestellt**,
  mir die Dauer schicken.“

## Netzwerknutzung

Die Integration spricht mit der Box über `/ws`, wie ihre Weboberfläche. Bei jeder Abfrage fragt sie
die Informationen der Box und den Zustand der Internetverbindung ab (öffentlich), dann mit Passwort
die Geräteliste in einer Sitzung, die zwischen den Abfragen offen bleibt (die Box schließt sie nach
zehn Minuten ohne Aktivität, und die Integration meldet sich neu an), dann die Raten der Leitung.
Höchstens fünf kleine Anfragen. Nach einem abgelehnten Passwort wartet sie eine Stunde vor dem
nächsten Versuch: Fünf falsche Passwörter hintereinander lassen die Box Anmeldungen eine Weile
sperren. Nichts geht ins Internet.

## Fehlerbehebung

- **Die Internet-Box antwortet unter dieser Adresse nicht**: Prüfe die Adresse (Standard
  `192.168.1.1`). Wenn du `http://` erzwungen hast, versuche es ohne: Neuere Firmwares antworten
  nur über HTTPS.
- **Keine Weboberfläche einer Internet-Box unter dieser Adresse**: Ein anderes Gerät antwortet
  dort.
- **Passwort von der Internet-Box abgelehnt**: Prüfe es in der Weboberfläche. Nach einer Ablehnung
  wartet die Integration eine Stunde; das Speichern der Konfiguration oder „Verbindung testen“
  versucht es sofort.
- **Zu viele falsche Passwörter**: Die Box sperrt jede Anmeldung eine Weile; die Integration wartet
  eine Stunde (oder die von der Box angekündigte Zeit, wenn länger), sendet währenddessen nichts,
  auch nicht bei „Verbindung testen“, und versucht es dann erneut; korrigiere zuerst das Passwort.

`LOG_LEVEL=debug` zeigt jede Abfrage in den Protokollen der Integration; nie das Passwort.

## Grenzen

- Ohne die Hardware entwickelt und getestet, gegen eine Simulation der Box, gebaut aus den von
  offenen Projekten veröffentlichten Antworten (im README genannt): auf einer echten Box zu
  bestätigen.
- Die Raten der Leitung hängen von Modell und Firmware ab; manche Boxen liefern sie vielleicht
  nicht.
- Die Anwesenheit folgt der Geräteliste der Box: Ein Handy mit zufälliger MAC-Adresse pro Netz
  erscheint unter dieser Adresse.
- Die Integration liest nur: kein WLAN-Schalter, kein Neustart, kein Telefon.
