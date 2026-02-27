/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Play, 
  Pause, 
  RotateCcw, 
  Shield, 
  Zap, 
  Target, 
  Star, 
  Heart,
  Info,
  Keyboard,
  MousePointer2,
  ChevronRight,
  Volume2,
  VolumeX
} from 'lucide-react';
import { GameEngine } from './engine';
import { GameState, Achievement, GAME_WIDTH, GAME_HEIGHT, ACHIEVEMENTS } from './types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [stats, setStats] = useState({
    score: 0,
    level: 1,
    health: 3,
    maxHealth: 3,
    shieldActive: false,
    tripleShotActive: false,
  });
  const [notifications, setNotifications] = useState<Achievement[]>([]);
  const [showSidebar, setShowSidebar] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const [audioActivated, setAudioActivated] = useState(false);
  const bgMusicRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = bgMusicRef.current;
    if (!audio) return;

    if (gameState === GameState.PLAYING) {
      if (audio.paused && !isMuted) {
        audio.play().then(() => setAudioActivated(true)).catch(err => {
          console.warn("Audio play failed:", err);
          setAudioActivated(false);
        });
      }
    } else if (gameState === GameState.PAUSED || gameState === GameState.GAMEOVER || gameState === GameState.START) {
      audio.pause();
    }
  }, [gameState, isMuted]);

  useEffect(() => {
    if (canvasRef.current && !engineRef.current) {
      engineRef.current = new GameEngine(
        canvasRef.current,
        setGameState,
        setStats,
        (ach) => {
          setNotifications(prev => [...prev, ach]);
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== ach.id));
          }, 3000);
        }
      );
    }
  }, []);

  const startGame = () => {
    if (bgMusicRef.current) {
      bgMusicRef.current.play().then(() => setAudioActivated(true)).catch(() => setAudioActivated(false));
    }
    engineRef.current?.start();
  };

  const togglePause = () => {
    engineRef.current?.togglePause();
  };

  const toggleMusic = () => {
    const audio = bgMusicRef.current;
    if (audio) {
      if (audio.paused) {
        audio.play().then(() => {
          setIsMuted(false);
          setAudioActivated(true);
        }).catch(err => console.error("Audio play failed:", err));
      } else {
        audio.pause();
        setIsMuted(true);
      }
    }
  };

  return (
    <div className="relative w-full h-[100dvh] bg-black flex items-center justify-center overflow-hidden font-sans">
      {/* Audio Element */}
      <audio 
        ref={bgMusicRef}
        src="https://music.163.com/song/media/outer/url?id=139734.mp3"
        loop
        onPlay={() => setAudioActivated(true)}
        onError={() => {
          if (bgMusicRef.current && bgMusicRef.current.src.includes('139734')) {
            bgMusicRef.current.src = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
            bgMusicRef.current.load();
            setMusicError(true);
          }
        }}
      />

      {/* Background Stars (CSS fallback) */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black" />

      {/* Main Game Container */}
      <div className="relative z-10 flex flex-col lg:flex-row gap-4 lg:gap-6 items-center lg:items-start p-2 md:p-4 max-w-7xl w-full h-full">
        
        {/* Sidebar - Instructions & Powerups */}
        <AnimatePresence>
          {showSidebar && (
            <motion.div 
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              className="fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-0 flex flex-col gap-4 w-full lg:w-72 glass-dark p-6 lg:rounded-2xl h-full overflow-y-auto no-scrollbar bg-black/90 lg:bg-transparent"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Info className="w-6 h-6 text-blue-400" />
                  <h2 className="text-xl font-display font-bold tracking-wider">游戏控制</h2>
                </div>
                <button 
                  onClick={() => setShowSidebar(false)}
                  className="lg:hidden p-2 hover:bg-white/10 rounded-full"
                >
                  <ChevronRight className="w-6 h-6 rotate-180" />
                </button>
              </div>
              
              <div className="space-y-6 flex-1">
                {/* Start Button in Sidebar */}
                {gameState === GameState.START && (
                  <section className="pb-4 border-b border-white/10">
                    <button 
                      onClick={() => {
                        startGame();
                        if (window.innerWidth < 1024) setShowSidebar(false);
                      }}
                      className="w-full group relative px-6 py-4 bg-blue-600 rounded-xl font-display font-bold text-lg overflow-hidden shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_40px_rgba(37,99,235,0.6)] transition-all active:scale-95"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        开始任务 <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  </section>
                )}

                <section>
                  <h3 className="text-sm font-bold text-blue-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Keyboard className="w-4 h-4" /> 键盘控制
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li className="flex justify-between"><span>移动</span> <span className="text-white font-mono">WASD / 方向键</span></li>
                    <li className="flex justify-between"><span>射击</span> <span className="text-white font-mono">空格键</span></li>
                    <li className="flex justify-between"><span>暂停</span> <span className="text-white font-mono">P 键</span></li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-sm font-bold text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <MousePointer2 className="w-4 h-4" /> 触摸控制
                  </h3>
                  <p className="text-sm text-gray-400">在屏幕上滑动以移动战机并自动射击。</p>
                </section>

                <section>
                  <h3 className="text-sm font-bold text-emerald-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" /> 道具系统
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500 flex items-center justify-center">
                        <Zap className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">三向子弹</p>
                        <p className="text-xs text-gray-500">增强火力，持续10秒</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center">
                        <Shield className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">能量护盾</p>
                        <p className="text-xs text-gray-500">抵挡一次致命伤害</p>
                      </div>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-bold text-amber-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Trophy className="w-4 h-4" /> 成就概览
                  </h3>
                  <div className="grid grid-cols-5 gap-2">
                    {ACHIEVEMENTS.map(ach => (
                      <div 
                        key={ach.id} 
                        title={ach.name}
                        className={`w-10 h-10 rounded-lg flex items-center justify-center border transition-all ${
                          ach.unlocked ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-white/5 border-white/10 text-gray-600'
                        }`}
                      >
                        {ach.id === 'first_blood' && <Target className="w-5 h-5" />}
                        {ach.id === 'survivor' && <Shield className="w-5 h-5" />}
                        {ach.id === 'ace_pilot' && <Trophy className="w-5 h-5" />}
                        {ach.id === 'power_hungry' && <Zap className="w-5 h-5" />}
                        {ach.id === 'unscathed' && <Star className="w-5 h-5" />}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Area */}
        <div className="flex-1 relative w-full h-full flex items-center justify-center overflow-hidden">
          <div 
            className="relative aspect-[4/5] w-full max-w-full lg:w-auto lg:h-full lg:max-h-[90vh] bg-black rounded-xl md:rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,242,255,0.2)] border border-white/10"
          >
            <canvas
              ref={canvasRef}
              width={GAME_WIDTH}
              height={GAME_HEIGHT}
              className="w-full h-full object-contain touch-none"
            />

            {/* HUD */}
            {gameState !== GameState.START && (
              <div className="absolute top-0 left-0 w-full p-2 md:p-4 flex justify-between items-start pointer-events-none">
                <div className="flex flex-col gap-1 md:gap-2">
                  <div className="glass px-2 md:px-4 py-1 md:py-2 rounded-lg md:xl flex items-center gap-2 md:gap-3">
                    <div className="text-blue-400 font-display font-black text-lg md:text-2xl">{stats.score.toLocaleString()}</div>
                    <div className="w-px h-4 md:h-6 bg-white/20" />
                    <div className="text-gray-400 text-[10px] md:text-xs uppercase tracking-widest font-bold">Lvl {stats.level}</div>
                  </div>
                  <div className="flex gap-1">
                    {Array.from({ length: stats.maxHealth }).map((_, i) => (
                      <Heart 
                        key={i} 
                        className={`w-4 h-4 md:w-5 md:h-5 transition-all ${i < stats.health ? 'text-red-500 fill-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]' : 'text-gray-700'}`} 
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 md:gap-2">
                  <div className="flex gap-1 md:gap-2 pointer-events-auto">
                    <button 
                      onClick={toggleMusic}
                      className="glass p-1.5 md:p-2 rounded-lg hover:bg-white/20 transition-colors"
                      title={isMuted ? "开启音乐" : "关闭音乐"}
                    >
                      {isMuted ? <VolumeX className="w-4 h-4 md:w-5 md:h-5 text-red-400" /> : <Volume2 className="w-4 h-4 md:w-5 md:h-5 text-amber-400" />}
                    </button>
                    <button 
                      onClick={togglePause}
                      className="glass p-1.5 md:p-2 rounded-lg hover:bg-white/20 transition-colors"
                    >
                      {gameState === GameState.PAUSED ? <Play className="w-4 h-4 md:w-5 md:h-5" /> : <Pause className="w-4 h-4 md:w-5 md:h-5" />}
                    </button>
                  </div>
                  <div className="flex gap-1 md:gap-2">
                    {stats.shieldActive && (
                      <motion.div 
                        initial={{ scale: 0 }} animate={{ scale: 1 }}
                        className="glass p-1.5 md:p-2 rounded-lg text-emerald-400 animate-pulse"
                      >
                        <Shield className="w-4 h-4 md:w-5 md:h-5" />
                      </motion.div>
                    )}
                    {stats.tripleShotActive && (
                      <motion.div 
                        initial={{ scale: 0 }} animate={{ scale: 1 }}
                        className="glass p-1.5 md:p-2 rounded-lg text-purple-400 animate-pulse"
                      >
                        <Zap className="w-4 h-4 md:w-5 md:h-5" />
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Overlays */}
            <AnimatePresence>
              {gameState === GameState.START && (
                <motion.div 
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 md:p-8 text-center bg-black/60 backdrop-blur-sm"
                >
                  <motion.h1 
                    initial={{ y: -50 }} animate={{ y: 0 }}
                    className="text-3xl md:text-6xl font-display font-black mb-2 text-transparent bg-clip-text bg-gradient-to-b from-white via-blue-400 to-blue-600 drop-shadow-[0_0_20px_rgba(0,242,255,0.5)]"
                  >
                    无敌麦当当<br/>星际先锋
                  </motion.h1>
                  <p className="text-gray-400 mb-6 md:mb-12 max-w-md text-xs md:text-base px-4">
                    驾驶最先进的星际战机，抵御来自深空的威胁。收集能量，解锁成就，成为银河系的守护者。
                  </p>
                  
                  <div className="flex flex-col gap-4 w-full max-w-[240px] md:max-w-md">
                    <button 
                      onClick={startGame}
                      className="group relative px-8 md:px-12 py-3 md:py-4 bg-blue-600 rounded-full font-display font-bold text-lg md:text-xl overflow-hidden shadow-[0_0_30px_rgba(37,99,235,0.5)] hover:shadow-[0_0_50px_rgba(37,99,235,0.8)] transition-all active:scale-95"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        开始任务 <ChevronRight className="w-5 h-5 md:w-6 md:h-6 group-hover:translate-x-1 transition-transform" />
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>

                    <button 
                      onClick={toggleMusic}
                      className="text-[10px] md:text-xs text-gray-500 hover:text-white transition-colors flex flex-col items-center justify-center gap-1 md:gap-2"
                    >
                      <div className="flex items-center gap-2">
                        {isMuted ? <VolumeX className="w-3 h-3 md:w-4 md:h-4" /> : <Volume2 className="w-3 h-3 md:w-4 md:h-4" />}
                        {musicError ? "音乐加载失败 (已切换备用)" : "测试音量 / 切换音乐"}
                      </div>
                      {!audioActivated && !isMuted && (
                        <span className="text-[8px] md:text-[10px] text-amber-500 animate-pulse">
                          (点击此处激活声音)
                        </span>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState === GameState.PAUSED && (
                <motion.div 
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-4"
                >
                  <h2 className="text-3xl md:text-5xl font-display font-black mb-8 text-white">游戏暂停</h2>
                  <div className="flex flex-col gap-3 md:gap-4 w-full max-w-[200px] md:w-64">
                    <button 
                      onClick={togglePause}
                      className="glass px-6 md:px-8 py-3 md:py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-white/20 transition-all text-blue-400 text-sm md:text-base"
                    >
                      <Play className="w-4 h-4 md:w-5 md:h-5" /> 继续游戏
                    </button>
                    <button 
                      onClick={startGame}
                      className="glass px-6 md:px-8 py-3 md:py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-white/20 transition-all text-amber-400 text-sm md:text-base"
                    >
                      <RotateCcw className="w-4 h-4 md:w-5 md:h-5" /> 重新开始
                    </button>
                    <button 
                      onClick={() => setGameState(GameState.START)}
                      className="glass px-6 md:px-8 py-3 md:py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-white/20 transition-all text-red-400 text-sm md:text-base"
                    >
                      <ChevronRight className="w-4 h-4 md:w-5 md:h-5 rotate-180" /> 返回主菜单
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState === GameState.GAMEOVER && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 md:p-8 bg-black/90 backdrop-blur-xl"
                >
                  <h2 className="text-4xl md:text-6xl font-display font-black mb-2 text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]">任务失败</h2>
                  <p className="text-gray-400 mb-6 md:mb-8 text-xs md:text-base">战机已损毁，指挥中心失去联系。</p>
                  
                  <div className="grid grid-cols-2 gap-3 md:gap-4 w-full max-w-[280px] md:max-w-xs mb-8 md:mb-12">
                    <div className="glass p-3 md:p-4 rounded-xl md:rounded-2xl text-center">
                      <div className="text-[10px] md:text-xs text-gray-500 uppercase tracking-widest mb-1">最终得分</div>
                      <div className="text-lg md:text-2xl font-display font-bold text-blue-400">{stats.score.toLocaleString()}</div>
                    </div>
                    <div className="glass p-3 md:p-4 rounded-xl md:rounded-2xl text-center">
                      <div className="text-[10px] md:text-xs text-gray-500 uppercase tracking-widest mb-1">最高关卡</div>
                      <div className="text-lg md:text-2xl font-display font-bold text-purple-400">{stats.level}</div>
                    </div>
                  </div>

                  <button 
                    onClick={startGame}
                    className="px-8 md:px-12 py-3 md:py-4 bg-white text-black rounded-full font-display font-bold text-lg md:text-xl hover:bg-blue-400 hover:text-white transition-all shadow-[0_0_30px_rgba(255,255,255,0.3)] active:scale-95"
                  >
                    重新开始
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Achievement Notifications */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col gap-2 z-30 pointer-events-none">
              <AnimatePresence>
                {notifications.map(ach => (
                    <motion.div 
                      key={ach.id}
                      initial={{ y: 50, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="glass px-4 md:px-6 py-2 md:py-3 rounded-full flex items-center gap-3 md:gap-4 shadow-[0_0_30px_rgba(251,191,36,0.3)] border-amber-500/50"
                    >
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-amber-500 flex items-center justify-center text-black">
                        <Trophy className="w-5 h-5 md:w-6 md:h-6" />
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">成就解锁</div>
                        <div className="text-xs md:text-sm font-bold text-white">{ach.name}</div>
                      </div>
                    </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile Info Toggle */}
        <button 
          onClick={() => setShowSidebar(!showSidebar)}
          className="lg:hidden fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full glass flex items-center justify-center shadow-2xl"
        >
          <Info className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
