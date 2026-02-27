/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  GameState, 
  EnemyType, 
  PowerUpType, 
  Achievement, 
  Player, 
  Enemy, 
  Bullet, 
  Particle, 
  PowerUp,
  Entity,
  GAME_WIDTH,
  GAME_HEIGHT,
  ACHIEVEMENTS
} from './types';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onStateChange: (state: GameState) => void;
  private onStatsUpdate: (stats: any) => void;
  private onAchievementUnlocked: (achievement: Achievement) => void;

  private state: GameState = GameState.START;
  private score: number = 0;
  private level: number = 1;
  private enemiesDestroyed: number = 0;
  private powerUpsCollected: number = 0;
  private startTime: number = 0;
  private lastTime: number = 0;
  private spawnTimer: number = 0;
  private powerUpTimer: number = 0;
  private damageTaken: boolean = false;

  private player: Player;
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private powerUps: PowerUp[] = [];
  private stars: { x: number; y: number; size: number; speed: number }[] = [];
  private assets: {
    player: HTMLImageElement;
    enemyBasic: HTMLImageElement;
    enemyFast: HTMLImageElement;
    enemyHeavy: HTMLImageElement;
    enemyShooter: HTMLImageElement;
    enemyBullet: HTMLImageElement;
    playerBullet: HTMLImageElement;
  };

  private keys: { [key: string]: boolean } = {};
  private touchPos: { x: number; y: number } | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onStateChange: (state: GameState) => void,
    onStatsUpdate: (stats: any) => void,
    onAchievementUnlocked: (achievement: Achievement) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false; // Keep pixel art sharp
    this.onStateChange = onStateChange;
    this.onStatsUpdate = onStatsUpdate;
    this.onAchievementUnlocked = onAchievementUnlocked;

    this.player = this.createPlayer();
    this.assets = this.loadAssets();
    this.initStars();
    this.setupInput();
  }

  private loadAssets() {
    const assets = {
      player: new Image(),
      enemyBasic: new Image(),
      enemyFast: new Image(),
      enemyHeavy: new Image(),
      enemyShooter: new Image(),
      enemyBullet: new Image(),
      playerBullet: new Image(),
    };

    const logLoad = (name: string, img: HTMLImageElement) => {
      img.onload = () => console.log(`[GameEngine] Asset loaded: ${name}`);
      img.onerror = () => console.error(`[GameEngine] Asset failed to load: ${name} at ${img.src}`);
    };

    assets.player.src = '/assets/player.png';
    assets.enemyBasic.src = '/assets/enemy_basic.png';
    assets.enemyFast.src = '/assets/enemy_fast.png';
    assets.enemyHeavy.src = '/assets/enemy_heavy.png';
    assets.enemyShooter.src = '/assets/enemy_shooter.png';
    assets.enemyBullet.src = '/assets/enemy_bullet.png';
    assets.playerBullet.src = '/assets/player_bullet.png';

    logLoad('player', assets.player);
    logLoad('enemyBasic', assets.enemyBasic);
    logLoad('enemyFast', assets.enemyFast);
    logLoad('enemyHeavy', assets.enemyHeavy);
    logLoad('enemyShooter', assets.enemyShooter);
    logLoad('enemyBullet', assets.enemyBullet);
    logLoad('playerBullet', assets.playerBullet);

    return assets;
  }

  private createPlayer(): Player {
    return {
      x: GAME_WIDTH / 2 - 25,
      y: GAME_HEIGHT - 100,
      width: 50,
      height: 50,
      color: '#00f2ff',
      health: 3,
      maxHealth: 3,
      speed: 7,
      invincible: false,
      invincibleTimer: 0,
      shieldActive: false,
      tripleShotTimer: 0,
    };
  }

  private initStars() {
    for (let i = 0; i < 100; i++) {
      this.stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 2 + 1,
      });
    }
  }

  private setupInput() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyP') this.togglePause();
    });
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);

    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.touchPos = {
        x: (e.touches[0].clientX - rect.left) * (GAME_WIDTH / rect.width),
        y: (e.touches[0].clientY - rect.top) * (GAME_HEIGHT / rect.height),
      };
    });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.touchPos = {
        x: (e.touches[0].clientX - rect.left) * (GAME_WIDTH / rect.width),
        y: (e.touches[0].clientY - rect.top) * (GAME_HEIGHT / rect.height),
      };
    });
    this.canvas.addEventListener('touchend', () => this.touchPos = null);
  }

  public start() {
    this.state = GameState.PLAYING;
    this.score = 0;
    this.level = 1;
    this.enemiesDestroyed = 0;
    this.powerUpsCollected = 0;
    this.damageTaken = false;
    this.startTime = Date.now();
    this.lastTime = performance.now(); // Initialize with current time
    this.player = this.createPlayer();
    this.enemies = [];
    this.bullets = [];
    this.particles = [];
    this.powerUps = [];
    this.onStateChange(this.state);
    requestAnimationFrame(this.loop.bind(this));
  }

  public togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      requestAnimationFrame(this.loop.bind(this));
    }
    this.onStateChange(this.state);
  }

  private loop(time: number) {
    if (this.state !== GameState.PLAYING) return;

    const deltaTime = time - this.lastTime;
    this.lastTime = time;

    this.update(deltaTime);
    this.draw();

    requestAnimationFrame(this.loop.bind(this));
  }

  private update(dt: number) {
    this.updateStars();
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateParticles(dt);
    this.updatePowerUps(dt);
    this.checkCollisions();
    this.checkAchievements();
    this.updateStats();

    // Spawn logic
    this.spawnTimer += dt;
    const spawnRate = Math.max(500, 2000 - (this.level * 150));
    if (this.spawnTimer > spawnRate) {
      this.spawnEnemy();
      this.spawnTimer = 0;
    }

    this.powerUpTimer += dt;
    if (this.powerUpTimer > 10000) {
      this.spawnPowerUp();
      this.powerUpTimer = 0;
    }

    // Level up logic
    if (this.enemiesDestroyed >= this.level * 10) {
      this.levelUp();
    }
  }

  private updateStars() {
    this.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > GAME_HEIGHT) {
        star.y = 0;
        star.x = Math.random() * GAME_WIDTH;
      }
    });
  }

  private updatePlayer(dt: number) {
    // Movement
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) this.player.x -= this.player.speed;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) this.player.x += this.player.speed;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) this.player.y -= this.player.speed;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) this.player.y += this.player.speed;

    if (this.touchPos) {
      const dx = this.touchPos.x - (this.player.x + this.player.width / 2);
      const dy = this.touchPos.y - (this.player.y + this.player.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 5) {
        this.player.x += (dx / dist) * this.player.speed;
        this.player.y += (dy / dist) * this.player.speed;
      }
    }

    // Boundaries
    this.player.x = Math.max(0, Math.min(GAME_WIDTH - this.player.width, this.player.x));
    this.player.y = Math.max(0, Math.min(GAME_HEIGHT - this.player.height, this.player.y));

    // Shooting
    if (this.keys['Space'] || this.touchPos) {
      if (Math.random() < 0.15) { // Simple fire rate control
        this.shoot();
      }
    }

    // Timers
    if (this.player.invincible) {
      this.player.invincibleTimer -= dt;
      if (this.player.invincibleTimer <= 0) this.player.invincible = false;
    }
    if (this.player.tripleShotTimer > 0) {
      this.player.tripleShotTimer -= dt;
    }
  }

  private shoot() {
    const bulletWidth = 6;
    const bulletHeight = 20;
    const bulletX = this.player.x + this.player.width / 2 - bulletWidth / 2;
    const bulletY = this.player.y;

    if (this.player.tripleShotTimer > 0) {
      this.bullets.push(this.createBullet(bulletX, bulletY, 0));
      this.bullets.push(this.createBullet(bulletX, bulletY, -0.2));
      this.bullets.push(this.createBullet(bulletX, bulletY, 0.2));
    } else {
      this.bullets.push(this.createBullet(bulletX, bulletY, 0));
    }
  }

  private createBullet(x: number, y: number, angle: number): Bullet {
    return {
      x, y, width: 6, height: 20, color: '#fff', speed: 10, damage: 1, isPlayerBullet: true, angle
    };
  }

  private spawnEnemy() {
    const rand = Math.random();
    let type = EnemyType.BASIC;
    if (rand > 0.9 && this.level > 3) type = EnemyType.HEAVY;
    else if (rand > 0.7 && this.level > 2) type = EnemyType.SHOOTER;
    else if (rand > 0.5 && this.level > 1) type = EnemyType.FAST;

    let enemy: Enemy;
    const x = Math.random() * (GAME_WIDTH - 175);

    switch (type) {
      case EnemyType.FAST:
        enemy = { x, y: -100, width: 100, height: 100, color: '#ffea00', type, health: 1, speed: 6, scoreValue: 20 };
        break;
      case EnemyType.HEAVY:
        enemy = { x, y: -175, width: 175, height: 175, color: '#ff0055', type, health: 5, speed: 2, scoreValue: 50 };
        break;
      case EnemyType.SHOOTER:
        enemy = { x, y: -138, width: 138, height: 138, color: '#00ffcc', type, health: 3, speed: 2.5, scoreValue: 30, shootTimer: 1500 };
        break;
      default:
        enemy = { x, y: -125, width: 125, height: 125, color: '#ff4400', type, health: 2, speed: 3, scoreValue: 10 };
    }
    this.enemies.push(enemy);
  }

  private spawnPowerUp() {
    const type = Math.random() > 0.5 ? PowerUpType.TRIPLE_SHOT : PowerUpType.SHIELD;
    this.powerUps.push({
      x: Math.random() * (GAME_WIDTH - 30),
      y: -30,
      width: 30,
      height: 30,
      color: type === PowerUpType.SHIELD ? '#00ff88' : '#ff00ff',
      type,
      speed: 3
    });
  }

  private updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.y += enemy.speed;

      // Shooter logic
      if (enemy.type === EnemyType.SHOOTER && enemy.shootTimer !== undefined) {
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0) {
          this.bullets.push({
            x: enemy.x + enemy.width / 2 - 15,
            y: enemy.y + enemy.height,
            width: 30,
            height: 75,
            color: '#ff0000',
            speed: 7,
            damage: 1,
            isPlayerBullet: false
          });
          enemy.shootTimer = 1500;
        }
      }

      if (enemy.y > GAME_HEIGHT) {
        this.enemies.splice(i, 1);
        this.score = Math.max(0, this.score - 5); // Penalty for escape
      }
    }
  }

  private updateBullets(dt: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      if (bullet.isPlayerBullet) {
        bullet.y -= bullet.speed;
      } else {
        bullet.y += bullet.speed;
      }
      
      if (bullet.angle) bullet.x += bullet.angle * bullet.speed;
      if (bullet.y < -50 || bullet.y > GAME_HEIGHT + 50 || bullet.x < -50 || bullet.x > GAME_WIDTH + 50) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updatePowerUps(dt: number) {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.y += p.speed;
      if (p.y > GAME_HEIGHT) this.powerUps.splice(i, 1);
    }
  }

  private checkCollisions() {
    // Bullets vs Enemies
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      if (!bullet.isPlayerBullet) continue;

      let bulletHit = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const enemy = this.enemies[j];
        if (this.rectIntersect(bullet, enemy)) {
          enemy.health -= bullet.damage;
          bulletHit = true;
          if (enemy.health <= 0) {
            this.explode(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color);
            this.score += enemy.scoreValue;
            this.enemiesDestroyed++;
            this.enemies.splice(j, 1);
          }
          break;
        }
      }
      if (bulletHit) {
        this.bullets.splice(i, 1);
      }
    }

    // Player vs Enemies
    if (!this.player.invincible) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];
        if (this.rectIntersect(this.player, enemy)) {
          this.hitPlayer();
          this.enemies.splice(i, 1);
          this.explode(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color);
        }
      }
    }

    // Player vs PowerUps
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      if (this.rectIntersect(this.player, p)) {
        this.collectPowerUp(p);
        this.powerUps.splice(i, 1);
      }
    }

    // Enemy Bullets vs Player
    if (!this.player.invincible) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const bullet = this.bullets[i];
        if (bullet.isPlayerBullet) continue;

        if (this.rectIntersect(this.player, bullet)) {
          this.hitPlayer();
          this.bullets.splice(i, 1);
        }
      }
    }
  }

  private rectIntersect(r1: Entity, r2: Entity) {
    return r1.x < r2.x + r2.width &&
           r1.x + r1.width > r2.x &&
           r1.y < r2.y + r2.height &&
           r1.y + r1.height > r2.y;
  }

  private hitPlayer() {
    if (this.player.shieldActive) {
      this.player.shieldActive = false;
      this.player.invincible = true;
      this.player.invincibleTimer = 1000;
      return;
    }

    this.player.health--;
    this.damageTaken = true;
    this.player.invincible = true;
    this.player.invincibleTimer = 2000;
    this.explode(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, '#fff');

    if (this.player.health <= 0) {
      this.gameOver();
    }
  }

  private collectPowerUp(p: PowerUp) {
    this.powerUpsCollected++;
    if (p.type === PowerUpType.SHIELD) {
      this.player.shieldActive = true;
    } else if (p.type === PowerUpType.TRIPLE_SHOT) {
      this.player.tripleShotTimer = 10000;
    }
  }

  private explode(x: number, y: number, color: string) {
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x, y, width: 4, height: 4, color,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 500 + Math.random() * 500,
        maxLife: 1000,
        size: Math.random() * 4 + 2
      });
    }
  }

  private levelUp() {
    this.level++;
    this.enemies = []; // Clear screen
    this.enemiesDestroyed = 0; // Reset counter for next level
    // Visual feedback handled by React
  }

  private checkAchievements() {
    ACHIEVEMENTS.forEach(ach => {
      if (ach.unlocked) return;

      let unlocked = false;
      switch (ach.id) {
        case 'first_blood':
          if (this.enemiesDestroyed >= 1) unlocked = true;
          break;
        case 'survivor':
          if (Date.now() - this.startTime > 120000) unlocked = true;
          break;
        case 'ace_pilot':
          if (this.enemiesDestroyed >= 100) unlocked = true;
          break;
        case 'power_hungry':
          if (this.powerUpsCollected >= 10) unlocked = true;
          break;
        case 'unscathed':
          if (this.level >= 5 && !this.damageTaken) unlocked = true;
          break;
      }

      if (unlocked) {
        ach.unlocked = true;
        this.onAchievementUnlocked(ach);
      }
    });
  }

  private updateStats() {
    this.onStatsUpdate({
      score: this.score,
      level: this.level,
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      shieldActive: this.player.shieldActive,
      tripleShotActive: this.player.tripleShotTimer > 0,
    });
  }

  private gameOver() {
    this.state = GameState.GAMEOVER;
    this.onStateChange(this.state);
  }

  private draw() {
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Stars
    this.ctx.fillStyle = '#fff';
    this.stars.forEach(star => {
      this.ctx.globalAlpha = star.speed / 3;
      this.ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    this.ctx.globalAlpha = 1;

    // Particles
    this.particles.forEach(p => {
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.life / p.maxLife;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    this.ctx.globalAlpha = 1;

    // PowerUps
    this.powerUps.forEach(p => {
      this.ctx.fillStyle = p.color;
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.width / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    });

    // Bullets
    this.bullets.forEach(b => {
      const img = b.isPlayerBullet ? this.assets.playerBullet : this.assets.enemyBullet;
      
      if (img.complete && img.naturalWidth !== 0) {
        this.ctx.drawImage(img, b.x, b.y, b.width, b.height);
      } else {
        this.ctx.fillStyle = b.color;
        if (!b.isPlayerBullet) {
          this.ctx.shadowBlur = 10;
          this.ctx.shadowColor = b.color;
        }
        this.ctx.fillRect(b.x, b.y, b.width, b.height);
        this.ctx.shadowBlur = 0;
      }
    });

    // Enemies
    this.enemies.forEach(e => {
      const img = e.type === EnemyType.FAST ? this.assets.enemyFast : 
                  e.type === EnemyType.HEAVY ? this.assets.enemyHeavy : 
                  e.type === EnemyType.SHOOTER ? this.assets.enemyShooter :
                  this.assets.enemyBasic;

      if (img.complete && img.naturalWidth !== 0) {
        this.ctx.drawImage(img, e.x, e.y, e.width, e.height);
      } else {
        this.ctx.fillStyle = e.color;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = e.color;
        
        // Draw ship shape
        this.ctx.beginPath();
        this.ctx.moveTo(e.x + e.width / 2, e.y + e.height);
        this.ctx.lineTo(e.x, e.y);
        this.ctx.lineTo(e.x + e.width, e.y);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }
    });

    // Player
    if (!this.player.invincible || Math.floor(Date.now() / 100) % 2 === 0) {
      if (this.assets.player.complete && this.assets.player.naturalWidth !== 0) {
        this.ctx.drawImage(this.assets.player, this.player.x, this.player.y, this.player.width, this.player.height);
      } else {
        this.ctx.fillStyle = this.player.color;
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = this.player.color;
        
        // Draw player ship
        this.ctx.beginPath();
        this.ctx.moveTo(this.player.x + this.player.width / 2, this.player.y);
        this.ctx.lineTo(this.player.x, this.player.y + this.player.height);
        this.ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height);
        this.ctx.closePath();
        this.ctx.fill();
      }

      // Shield
      if (this.player.shieldActive) {
        this.ctx.strokeStyle = '#00ff88';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, this.player.width * 0.8, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      this.ctx.shadowBlur = 0;
    }
  }
}
