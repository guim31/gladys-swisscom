# Swisscom Internet-Box

Segui la tua **Internet-Box di Swisscom** in Gladys Assistant: chi è a casa, lo stato di Internet e
della linea, le velocità di sincronizzazione, i dispositivi connessi e un avviso quando un
dispositivo mai visto entra nella tua rete. Tutto resta sulla rete locale: l'integrazione legge i
servizi web della box, come la sua interfaccia web, senza alcun cloud. Legge soltanto: sulla box non
viene mai modificato nulla.

Gladys non è tradotto in italiano: l'interfaccia mostra i nomi in inglese, francese, tedesco o
spagnolo. Questa pagina riporta tra parentesi i nomi inglesi.

Sviluppata senza l'hardware: i tuoi riscontri sono benvenuti, nelle
[issues del progetto](https://github.com/guim31/gladys-swisscom/issues). Questa integrazione non è
affiliata a Swisscom.

## Panoramica

- **Presenza**: ogni dispositivo scelto (un telefono, un portatile, un NAS via cavo) diventa un
  sensore di presenza, presente finché l'Internet-Box lo vede connesso, in Wi-Fi o via cavo.
- **Linea**: Internet connesso, linea attiva, le velocità di sincronizzazione della linea (VDSL,
  G.fast o fibra, quando la box le fornisce), da quanto tempo la box è accesa, il firmware.
- **Nuovi dispositivi**: un attivatore di scena quando la box elenca un dispositivo che non
  conosceva.
- **Scene**: un dispositivo seguito è arrivato o partito, un nuovo dispositivo, Internet interrotto
  e ripristinato; un'azione che legge subito la box.
- **Widget**: l'Internet-Box e i dispositivi a casa.

## Requisiti

- Una **Internet-Box di Swisscom** (Internet-Box 2, 3, 4, 5, standard, plus, ultra) con la sua
  interfaccia web locale.
- La **password** dell'interfaccia web (utente `admin`), stampata sull'etichetta della box se non
  l'hai cambiata. Senza di essa vengono letti solo lo stato di Internet, della linea e le velocità.
- Gladys Assistant 5.3 o successivo, sulla stessa rete locale della box.

## Configurazione

- **Indirizzo dell'Internet-Box** (Internet-Box address): `192.168.1.1` (predefinito) o
  l'indirizzo della tua box, per esempio `internetbox.home`, con `:porta` se serve. Viene provato
  prima HTTPS (i firmware recenti servono l'interfaccia web solo in HTTPS, con un certificato che
  non può corrispondere a un indirizzo locale: viene accettato), poi HTTP (firmware più vecchi).
  Scrivi `https://` o `http://` per imporne uno.
- **Password della box** (Password of the box): la password dell'interfaccia web. Necessaria per la
  presenza, i dispositivi connessi e i nuovi dispositivi. Serve solo a leggere.
- **Intervallo di aggiornamento** (Refresh interval): da 30 secondi a 5 minuti (1 minuto di
  default).
- **Ritardo di partenza** (Departure delay (minutes)): un dispositivo non più visto conta come
  assente solo dopo questo ritardo (5 minuti di default, da 0 a 60).
- **Lingua dei nomi** (Language of the names): lingua dei nomi di dispositivi e funzioni (francese
  di default), fissati quando un dispositivo viene aggiunto a Gladys.

## Dispositivi

Apri la scheda **Scoperta** (Discovery) dell'integrazione: prima l'Internet-Box, poi i dispositivi
che conosce, prima quelli seguiti, poi quelli con un nome, poi i più recenti (250 al massimo).

### L'Internet-Box

Con il nome del suo modello («Internet-Box 4») e le funzioni che la box espone:

| Funzione (nome inglese)                   | Significato                                         |
| ----------------------------------------- | --------------------------------------------------- |
| Internet connesso (Internet connected)    | 1 finché la box è online                            |
| Linea attiva (Line up)                    | 1 finché la linea (DSL, fibra, Ethernet) è attiva   |
| Velocità in download (Line download rate) | velocità di sincronizzazione in download, in Mbit/s |
| Velocità in upload (Line upload rate)     | velocità di sincronizzazione in upload, in Mbit/s   |
| Box accesa da (Box running for)           | ore dall'avvio della box                            |
| Dispositivi connessi (Connected devices)  | dispositivi connessi alla box (serve la password)   |
| Versione del firmware (Firmware version)  | la versione software della box                      |

Le velocità esistono su una linea VDSL o G.fast e sulla fibra, quando la box le fornisce; su una
WAN Ethernet mancano. Nulla è comandabile.

### Dispositivi di rete (presenza)

Ogni dispositivo aggiunto riceve una funzione, **Presenza** (Presence): 1 finché l'Internet-Box lo
vede connesso, 0 quando non è stato visto per il ritardo di partenza. Un telefono in standby lascia
il Wi-Fi per qualche minuto: mantieni un ritardo di qualche minuto. Quando la box non può essere
letta, le presenze non cambiano.

## Widget

- **Internet-Box**: velocità in download e upload, dispositivi connessi, stato di Internet e della
  linea, tempo dall'avvio della box e firmware. Ogni blocco facoltativo si può nascondere.
- **Dispositivi a casa** (Devices at home): i dispositivi seguiti con il nome dato in Gladys, prima
  i presenti, e da quando un assente è partito.

## Attivatori di scena

- **Un dispositivo seguito è arrivato** (A followed device arrived): uno dei dispositivi aggiunti a
  Gladys è di nuovo connesso. Variabili: dispositivo, nome, indirizzo MAC, indirizzo IP.
- **Un dispositivo seguito è partito** (A followed device left): uno dei dispositivi aggiunti a
  Gladys non è stato visto per il ritardo di partenza. Stesse variabili.
- **Un nuovo dispositivo è entrato nella rete** (A new device joined the network): la box elenca un
  dispositivo che non conosceva dall'avvio dell'integrazione (un ospite, un dispositivo
  sconosciuto). Variabili: nome, indirizzo MAC, indirizzo IP.
- **Internet interrotto** (Internet down): l'Internet-Box perde la connessione a Internet.
- **Internet ripristinato** (Internet restored): l'Internet-Box è di nuovo online. Variabile: durata
  dell'interruzione (minuti).

Nessun evento alla prima lettura dopo un avvio, solo a un cambiamento.

## Azioni di scena

- **Leggi l'Internet-Box ora** (Read the Internet-Box now): legge subito la box e passa tre valori
  ai passi successivi della scena: Internet connesso (sì o no), dispositivi connessi, dispositivi
  seguiti presenti. Una box che non risponde appare in rosso.

## Azioni di configurazione

- **Testa la connessione** (Test the connection): rilegge l'Internet-Box (e accede con la
  password), poi mostra modello, firmware, Internet, linea e numero di dispositivi. Un errore appare
  in rosso con il motivo.

## Esempi di scene

- «Quando un dispositivo seguito è partito e non c'è nessuno, spegni le luci.»
- «Quando un nuovo dispositivo è entrato nella rete, mandami il suo nome e il suo indirizzo MAC.»
- «Quando Internet è interrotto, accendi una lampada in rosso; quando è ripristinato, mandami la
  durata.»

## Uso della rete

L'integrazione parla con la box su `/ws`, come la sua interfaccia web. A ogni lettura chiede le
informazioni della box e lo stato della connessione Internet (pubblici), poi, con la password,
l'elenco dei dispositivi in una sessione che resta aperta tra le letture (la box la chiude dopo
dieci minuti di inattività e l'integrazione accede di nuovo), poi le velocità della linea. Al
massimo cinque piccole richieste. Dopo una password rifiutata aspetta un'ora prima di riprovare:
cinque password errate di fila fanno bloccare gli accessi dalla box per un po'. Nulla va su
Internet.

## Risoluzione dei problemi

- **L'Internet-Box non risponde a questo indirizzo**: controlla l'indirizzo (`192.168.1.1` di
  default). Se hai imposto `http://`, prova senza: i firmware recenti rispondono solo in HTTPS.
- **Nessuna interfaccia web di Internet-Box a questo indirizzo**: risponde un altro dispositivo.
- **Password rifiutata dall'Internet-Box**: controllala nell'interfaccia web. Dopo un rifiuto
  l'integrazione aspetta un'ora; salvare la configurazione o «Testa la connessione» riprova subito.
- **Troppe password errate**: la box rifiuta ogni accesso per un po'; l'integrazione aspetta un'ora
  (o il tempo annunciato dalla box, se più lungo), non invia nulla nel frattempo, nemmeno con
  «Testa la connessione», poi riprova; correggi prima la password.

`LOG_LEVEL=debug` mostra ogni lettura nei log dell'integrazione; mai la password.

## Limiti

- Sviluppata e testata senza l'hardware, contro una simulazione della box costruita dalle risposte
  pubblicate da progetti aperti (citati nel README): da confermare su una box reale.
- Le velocità della linea dipendono dal modello e dal firmware; alcune box potrebbero non
  fornirle.
- La presenza segue l'elenco dei dispositivi della box: un telefono con un indirizzo MAC casuale per
  rete appare con quell'indirizzo.
- L'integrazione legge soltanto: niente interruttore Wi-Fi, niente riavvio, niente telefono.
