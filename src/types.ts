/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAMEOVER = 'GAMEOVER',
}

export enum EnemyType {
  BASIC = 'BASIC',
  FAST = 'FAST',
  HEAVY = 'HEAVY',
  SHOOTER = 'SHOOTER',
}

export enum PowerUpType {
  TRIPLE_SHOT = 'TRIPLE_SHOT',
  SHIELD = 'SHIELD',
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  icon: string;
}

export interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Player extends Entity {
  health: number;
  maxHealth: number;
  speed: number;
  invincible: boolean;
  invincibleTimer: number;
  shieldActive: boolean;
  tripleShotTimer: number;
}

export interface Enemy extends Entity {
  type: EnemyType;
  health: number;
  speed: number;
  scoreValue: number;
  shootTimer?: number;
}

export interface Bullet extends Entity {
  speed: number;
  damage: number;
  isPlayerBullet: boolean;
  angle?: number;
}

export interface Particle extends Entity {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface PowerUp extends Entity {
  type: PowerUpType;
  speed: number;
}

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 1000;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_blood', name: '第一滴血', description: '击毁第一架敌机', unlocked: false, icon: 'Target' },
  { id: 'survivor', name: '生存者', description: '在单局游戏中生存超过2分钟', unlocked: false, icon: 'Shield' },
  { id: 'ace_pilot', name: '王牌飞行员', description: '击毁100架敌机', unlocked: false, icon: 'Trophy' },
  { id: 'power_hungry', name: '能量狂人', description: '拾取10个道具', unlocked: false, icon: 'Zap' },
  { id: 'unscathed', name: '毫发无伤', description: '达到第5关且未受任何伤害', unlocked: false, icon: 'Star' },
];
