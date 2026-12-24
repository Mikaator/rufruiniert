// Alle Spiele der Seite. Räume ohne Angabe sind Ruf Ruiniert (alte Räume und alte Handys).
import { Game } from './game.js';
import { Autokorrektur } from './autokorrektur/game.js';
import { OpasGenuschelt } from './opas-pc/genuschelt.js';

export const GAMES = { ruf: Game, autokorrektur: Autokorrektur, 'opas-pc': OpasGenuschelt };
