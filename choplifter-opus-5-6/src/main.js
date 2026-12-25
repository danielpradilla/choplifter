import Phaser from 'phaser';
import { S } from './art.js';
import { Title, Play } from './scenes.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960 * S,
  height: 540 * S,
  backgroundColor: '#0a0a10',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Title, Play],
});

if (import.meta.env.DEV) window.game = game;
