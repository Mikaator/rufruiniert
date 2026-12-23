// Alle Spiele der Seite. Räume ohne Angabe sind Ruf Ruiniert (alte Räume und alte Handys).
import { Game } from './game.js';
import { Autokorrektur } from './autokorrektur/game.js';
import { OpasHaus } from './opas-pc/haus.js';

export const GAMES = { ruf: Game, autokorrektur: Autokorrektur, 'opas-pc': OpasHaus };
