// KOKS · Slots Mini App
(() => {
  const tg = window.Telegram?.WebApp;
  try { tg?.ready(); tg?.expand(); } catch(e){}

  // Theme integration
  if (tg && tg.themeParams) {
    const p = tg.themeParams;
    const set = (k, v) => v && document.documentElement.style.setProperty(k, v);
    set('--bg', p.bg_color);
    set('--panel', p.secondary_bg_color || p.bg_color);
    set('--text', p.text_color);
    set('--muted', p.hint_color);
    set('--accent', p.button_color);
    set('--stroke', p.section_separator_color || '#223041');
  }

  const qi = (s)=>document.getElementById(s);
  const reels = Array.from(document.querySelectorAll('.reel .cell'));
  const coinsEl = qi('coins');
  const betEl = qi('bet');
  const msgEl = qi('msg');
  const spinBtn = qi('spin');
  const autoBtn = qi('auto');
  const paytable = qi('paytable');
  const closePaytable = qi('closePaytable');
  const paytableBtn = qi('paytableBtn');
  const minus = qi('minus');
  const plus = qi('plus');
  const volaSel = qi('vola');
  const resetBtn = qi('reset');

  // State
  const LS_KEY = 'koks_slots_state_v1';
  let state = {
    coins: 250,
    bet: 5,
    vola: 'mid',
    auto: false,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY));
    if (saved && typeof saved.coins === 'number') state = { ...state, ...saved };
  } catch(e){}

  let spinning = false;
  updateHUD();

  // Symbols with weights and payouts (base)
  const BASE_SYMBOLS = [
    {icon:'7️⃣',  name:'seven', weight:1,  payout:20},
    {icon:'⭐',  name:'star',  weight:2,  payout:12},
    {icon:'🔔',  name:'bell',  weight:3,  payout:8},
    {icon:'🍇',  name:'grape', weight:5,  payout:6},
    {icon:'🍋',  name:'lemon', weight:7,  payout:4},
    {icon:'🍒',  name:'cherry',weight:9,  payout:2},
  ];

  function getSymbols(){
    const v = state.vola;
    return BASE_SYMBOLS.map(s => {
      const o = {...s};
      if (v === 'low'){ o.weight = Math.ceil(o.weight * 1.3); o.payout = Math.max(2, Math.floor(o.payout * 0.8)); }
      if (v === 'mid'){ /* base */ }
      if (v === 'high'){ o.weight = Math.max(1, Math.floor(o.weight * 0.8)); o.payout = Math.floor(o.payout * 1.2); }
      return o;
    });
  }

  function pickSymbol(sym){
    const total = sym.reduce((a,s)=>a+s.weight, 0);
    let r = Math.random()*total;
    for(const s of sym){
      if((r -= s.weight) <= 0) return s;
    }
    return sym[sym.length-1];
  }

  function setMsg(t, cls){
    msgEl.className = 'msg' + (cls ? ' ' + cls : '');
    msgEl.textContent = t || '';
  }

  function updateHUD(){
    coinsEl.textContent = state.coins;
    betEl.textContent = state.bet;
    volaSel.value = state.vola;
    autoBtn.textContent = 'AUTO: ' + (state.auto ? 'ON' : 'OFF');
    save();
  }

  function save(){
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  }

  function setCells(arr){
    reels.forEach((cell,i)=>cell.textContent = arr[i].icon || arr[i]);
  }

  function payout(arr){
    const [a,b,c] = arr.map(x=>x.name);
    if(a===b && b===c){
      const s = arr[0]; return state.bet * getSymbols().find(k=>k.name===s.name).payout;
    }
    if(a===b || a===c || b===c) return state.bet * 1;
    return 0;
  }

  function beep(win){
    try{
      const ctx = new (window.AudioContext||window.webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = win ? 880 : 220;
      g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      o.connect(g); g.connect(ctx.destination); o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
      o.stop(ctx.currentTime + 0.16);
    }catch(e){}
  }

  async function spin(){
    if (spinning) return;
    if (state.coins < state.bet){ setMsg('Недостаточно монет','lose'); return; }
    spinning = true; spinBtn.disabled = true; minus.disabled = true; plus.disabled = true;
    setMsg('');

    state.coins -= state.bet; updateHUD();

    const sym = getSymbols();
    const ticks = 18;
    for(let i=0;i<ticks;i++){
      setCells([pickSymbol(sym), pickSymbol(sym), pickSymbol(sym)]);
      await new Promise(r=>setTimeout(r, 40 + i*6));
    }
    const result = [pickSymbol(sym), pickSymbol(sym), pickSymbol(sym)];
    setCells(result);

    const win = payout(result);
    if(win>0){
      state.coins += win; updateHUD();
      setMsg(`Выигрыш +${win}`,'win'); beep(true);
      tg?.HapticFeedback?.notificationOccurred('success');
    } else {
      setMsg('Промах','lose'); beep(false);
      tg?.HapticFeedback?.impactOccurred('light');
    }

    spinning = false; spinBtn.disabled = false; minus.disabled = false; plus.disabled = false;
    if(state.auto && state.coins >= state.bet){
      setTimeout(spin, 500);
    } else if(state.auto){
      state.auto = false; updateHUD();
    }
  }

  spinBtn.addEventListener('click', spin);
  minus.addEventListener('click', ()=>{ state.bet = Math.max(1, state.bet-1); updateHUD(); });
  plus.addEventListener('click', ()=>{ state.bet = Math.min(50, state.bet+1); updateHUD(); });
  volaSel.addEventListener('change', (e)=>{ state.vola = e.target.value; updateHUD(); });
  autoBtn.addEventListener('click', ()=>{ state.auto = !state.auto; updateHUD(); });
  resetBtn.addEventListener('click', ()=>{ state.coins = 250; updateHUD(); setMsg('Баланс сброшен'); });

  paytableBtn.addEventListener('click', ()=>paytable.showModal());
  closePaytable.addEventListener('click', ()=>paytable.close());

  if (tg){
    tg.MainButton.setText('СПИН');
    tg.MainButton.onClick(spin);
    tg.MainButton.show();
  }

  setCells([{icon:'🍒'},{icon:'🍋'},{icon:'🔔'}]);
  setMsg('Удачи!');
})();