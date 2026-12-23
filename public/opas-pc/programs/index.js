// Alle Programme auf Opas PC. Schlüssel = id. Die Reihenfolge bestimmt die Anordnung im Startmenü.
import mail from './mail.js';
import netz from './netz.js';
import fotos from './fotos.js';
import klatsch from './klatsch.js';
import bank from './bank.js';
import dateien from './dateien.js';
import musik from './musik.js';
import brief from './brief.js';
import malen from './malen.js';
import karten from './karten.js';
import minen from './minen.js';
import viren from './viren.js';
import modem from './modem.js';
import system from './system.js';
import kalender from './kalender.js';
import haushalt from './haushalt.js';
import kegeln from './kegeln.js';
import ahnen from './ahnen.js';
import drucker from './drucker.js';
import install from './install.js';
import defrag from './defrag.js';
import rechner from './rechner.js';

export const PROGRAMS = { mail, netz, fotos, klatsch, bank, dateien, musik, brief, malen, karten, minen, viren, modem, system, kalender, haushalt, kegeln, ahnen, drucker, install, defrag, rechner };

// Für das Betriebssystem: Startzustand (os.sys), Hintergrundbilder (Schlüssel in os.sys.wallpaper, auch "foto:<id>")
export { PC_START, LEUTE } from './_welt.js';
export { HINTERGRUENDE, hintergrundHtml, FOTOS, FOTO_INFO } from './_bilder.js';
