// Das eine Fenster 2002 des Servers: Betriebssystem mit allen Programmen
import { createOS } from '../../public/opas-pc/os.js';
import { PROGRAMS, PC_START, HINTERGRUENDE } from '../../public/opas-pc/programs/index.js';
import { SYSTEM } from '../../public/opas-pc/system/index.js';
export const OS = createOS({ ...PROGRAMS, ...SYSTEM }, { start: PC_START, papers: Object.keys(HINTERGRUENDE) });
