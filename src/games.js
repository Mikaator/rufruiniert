// Alle Spiele der Seite. Räume ohne Angabe sind Ruf Ruiniert (alte Räume und alte Handys).
import { Game } from './game.js';
import { Autokorrektur } from './autokorrektur/game.js';
import { OpasPC } from './opas-pc/game.js';

export const GAMES = { ruf: Game, autokorrektur: Autokorrektur, 'opas-pc': OpasPC };
