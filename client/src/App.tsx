import React, { useState, useEffect, useRef } from 'react';
import {
  auth, db, rdb,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
  deleteUser,
  collection,
  collectionGroup,
  documentId,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  arrayRemove,
  limit,
  limitToLast,
  startAfter,
  endBefore,
  runTransaction,
  increment,
  ref, child, get, set, update, onValue, onDisconnect,
  rtdbServerTimestamp, rtdbQuery, rtdbOrderByChild, rtdbEqualTo
} from './backend';
import type { User } from './backend';
import { FLAG_SVGS, EXTRA_COUNTRIES } from './flagsData';

const ADMIN_EMAIL = "nour.syrian.19933@gmail.com";

// Radio mini-player shown in the bottom bar. Put the direct stream URL (mp3/aac/m3u8-compatible) in RADIO_STREAM_URL.
const RADIO_LABEL = 'Radio';
const RADIO_NAME = '9090';
const RADIO_STREAM_URL = '';

const PROFILE_BG_COLORS = [
  { name: 'أبيض ناصع', value: '#ffffff' },
  { name: 'داكن أنيق', value: '#0b141a' },
  { name: 'كحلي ليلي', value: '#0f172a' },
  { name: 'رمادي فاتح', value: '#f8fafc' },
  { name: 'ذهبي خفيف', value: '#fefce8' },
  { name: 'أزرق سماوي', value: '#e0f2fe' },
  { name: 'وردي ناعم', value: '#fdf4ff' },
  { name: 'أخضر هادئ', value: '#dcfce7' },
  { name: 'بنفسجي ملكي', value: '#f3e8ff' },
  { name: 'برتقالي دافئ', value: '#ffedd5' },
  { name: 'رمادي غامق', value: '#1e293b' },
  { name: 'أحمر هادئ', value: '#fee2e2' }
];

const EXTRA_NAME_TO_ISO: Record<string, string> = Object.fromEntries(EXTRA_COUNTRIES);
const isoToEmojiFlag = (iso: string) => String.fromCodePoint(...iso.toUpperCase().split('').map(ch => 127397 + ch.charCodeAt(0)));
const getCountryFlag = (country: string) => {
  switch (country) {
    case 'الأردن': return '🇯🇴';
    case 'سوريا': return '🟩⬜⬛ ⭐⭐⭐'; // العلم السوري الجديد (علم الاستقلال)
    case 'مصر': return '🇪🇬';
    case 'السودان': return '🇸🇩';
    case 'السعودية': return '🇸🇦';
    case 'العراق': return '🇮🇶';
    case 'الإمارات': return '🇦🇪';
    case 'الكويت': return '🇰🇼';
    case 'قطر': return '🇶🇦';
    case 'البحرين': return '🇧🇭';
    case 'عمان': return '🇴🇲';
    case 'فلسطين': return '🇵🇸';
    case 'لبنان': return '🇱🇧';
    case 'اليمن': return '🇾🇪';
    case 'ليبيا': return '🇱🇾';
    case 'تونس': return '🇹🇳';
    case 'الجزائر': return '🇩🇿';
    case 'المغرب': return '🇲🇦';
    case 'موريتانيا': return '🇲🇷';
    default: { const iso = EXTRA_NAME_TO_ISO[country]; return iso ? isoToEmojiFlag(iso) : '🌐'; }
  }
};

const COUNTRIES_LIST = [
  "عدم إظهار", "الأردن", "سوريا", "مصر", "السعودية", "العراق", "الإمارات", "الكويت", 
  "قطر", "البحرين", "عمان", "فلسطين", "لبنان", "اليمن", "السودان", "ليبيا", 
  "تونس", "الجزائر", "المغرب", "موريتانيا", ...EXTRA_COUNTRIES.map(([n]) => n)
];


// ===== أعلام دائرية (SVG) لكل الدول، بنفس شكل الدوائر البيضاء المحيطة بالعلم =====
const flagStar = (cx: number, cy: number, r: number, fill: string, n = 5, key?: any) => {
  const pts: string[] = [];
  const inner = n === 5 ? r * 0.382 : r * 0.5;
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return <polygon key={key} points={pts.join(' ')} fill={fill} />;
};
const flagPentagram = (cx: number, cy: number, r: number, stroke: string, w: number) => {
  const order = [0, 2, 4, 1, 3];
  const pts = order.map(i => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return <polygon points={pts.join(' ')} fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round" />;
};
const FLAG_ZIGZAG = '0,0 18,0 25,6 18,12 25,18 18,24 25,30 18,36 25,42 18,48 25,54 18,60 0,60';
const FLAG_ART: Record<string, () => React.ReactNode> = {
  'الأردن': () => (<><rect width="60" height="20" fill="#000" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#007a3d" /><polygon points="0,0 38,30 0,60" fill="#ce1126" />{flagStar(11, 30, 6, '#fff', 7)}</>),
  'سوريا': () => (<><rect width="60" height="20" fill="#007a3d" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" />{flagStar(14, 30, 5.6, '#ce1126', 5, 'a')}{flagStar(30, 30, 5.6, '#ce1126', 5, 'b')}{flagStar(46, 30, 5.6, '#ce1126', 5, 'c')}</>),
  'مصر': () => (<><rect width="60" height="20" fill="#ce1126" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" /><circle cx="30" cy="30" r="4.6" fill="#c8a415" /></>),
  'السودان': () => (<><rect width="60" height="20" fill="#d21034" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" /><polygon points="0,0 34,30 0,60" fill="#007229" /></>),
  'السعودية': () => (<><rect width="60" height="60" fill="#006c35" /><rect x="14" y="22" width="32" height="4" rx="2" fill="#fff" /><rect x="14" y="35" width="32" height="3" rx="1.5" fill="#fff" /></>),
  'العراق': () => (<><rect width="60" height="20" fill="#ce1126" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" /><rect x="19" y="28" width="22" height="4" rx="2" fill="#007a3d" /></>),
  'الإمارات': () => (<><rect width="60" height="20" fill="#00732f" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" /><rect width="16" height="60" fill="#ff0000" /></>),
  'الكويت': () => (<><rect width="60" height="20" fill="#007a3d" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#ce1126" /><polygon points="0,0 16,19 16,41 0,60" fill="#000" /></>),
  'قطر': () => (<><rect width="60" height="60" fill="#8a1538" /><polygon points={FLAG_ZIGZAG} fill="#fff" /></>),
  'البحرين': () => (<><rect width="60" height="60" fill="#ce1126" /><polygon points={FLAG_ZIGZAG} fill="#fff" /></>),
  'عمان': () => (<><rect width="60" height="20" fill="#fff" /><rect y="20" width="60" height="20" fill="#db161b" /><rect y="40" width="60" height="20" fill="#008000" /><rect width="17" height="60" fill="#db161b" /><circle cx="8.5" cy="12" r="3.2" fill="#fff" /></>),
  'فلسطين': () => (<><rect width="60" height="20" fill="#000" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#007a3d" /><polygon points="0,0 38,30 0,60" fill="#ce1126" /></>),
  'لبنان': () => (<><rect width="60" height="60" fill="#ed1c24" /><rect y="15" width="60" height="30" fill="#fff" /><polygon points="30,18 38,34 22,34" fill="#00a651" /><polygon points="30,24 41,40 19,40" fill="#00a651" /><rect x="28.6" y="38" width="2.8" height="6" fill="#7a4a1a" /></>),
  'اليمن': () => (<><rect width="60" height="20" fill="#ce1126" /><rect y="20" width="60" height="20" fill="#fff" /><rect y="40" width="60" height="20" fill="#000" /></>),
  'ليبيا': () => (<><rect width="60" height="15" fill="#e70013" /><rect y="15" width="60" height="30" fill="#000" /><rect y="45" width="60" height="15" fill="#239e46" /><circle cx="27" cy="30" r="8" fill="#fff" /><circle cx="29.8" cy="30" r="6.4" fill="#000" />{flagStar(35, 30, 4, '#fff')}</>),
  'تونس': () => (<><rect width="60" height="60" fill="#e70013" /><circle cx="30" cy="30" r="16" fill="#fff" /><circle cx="30" cy="30" r="11.5" fill="#e70013" /><circle cx="32.8" cy="30" r="9.2" fill="#fff" />{flagStar(33.2, 30, 5.4, '#e70013')}</>),
  'الجزائر': () => (<><defs><linearGradient id="dzHalf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="0"><stop offset="0.5" stopColor="#006233" /><stop offset="0.5" stopColor="#fff" /></linearGradient></defs><rect width="30" height="60" fill="#006233" /><rect x="30" width="30" height="60" fill="#fff" /><circle cx="29" cy="30" r="12" fill="#d21034" /><circle cx="33" cy="30" r="9.6" fill="url(#dzHalf)" />{flagStar(34, 30, 5.6, '#d21034')}</>),
  'المغرب': () => (<><rect width="60" height="60" fill="#c1272d" />{flagPentagram(30, 31, 15, '#006233', 2.4)}</>),
  'موريتانيا': () => (<><rect width="60" height="60" fill="#006233" /><rect width="60" height="8" fill="#d01c1f" /><rect y="52" width="60" height="8" fill="#d01c1f" /><circle cx="30" cy="31" r="13" fill="#ffd700" /><circle cx="30" cy="26.5" r="13" fill="#006233" />{flagStar(30, 24, 4.6, '#ffd700')}</>),
};
const FLAG_EMOJI_TO_COUNTRY: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  COUNTRIES_LIST.forEach(c => { if (FLAG_ART[c]) map[getCountryFlag(c)] = c; });
  return map;
})();
// أعلام الدول غير الموجودة في FLAG_ART: صور SVG دائرية مضمّنة (بدون أي طلب شبكة).
const emojiToIso = (flag: string): string => {
  const cps = Array.from(String(flag || '').trim()).map(ch => ch.codePointAt(0) || 0);
  if (cps.length !== 2 || cps.some(c => c < 0x1F1E6 || c > 0x1F1FF)) return '';
  return cps.map(c => String.fromCharCode(c - 127397)).join('').toLowerCase();
};
const flagUriCache: Record<string, string> = {};
const flagDataUri = (iso: string) => (flagUriCache[iso] ||= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FLAG_SVGS[iso] || ''));
const CircleFlag = ({ flag, country, size = 24 }: { flag?: string; country?: string; size?: number }) => {
  const key = country && FLAG_ART[country] ? country : (FLAG_EMOJI_TO_COUNTRY[String(flag || '').trim()] || '');
  if (!key) {
    const iso = (country && EXTRA_NAME_TO_ISO[country]) || emojiToIso(String(flag || ''));
    if (iso && FLAG_SVGS[iso]) {
      return (
        <span style={{ display: 'inline-flex', width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, boxSizing: 'border-box' }}>
          <img src={flagDataUri(iso)} alt="" style={{ width: '100%', height: '100%', display: 'block' }} />
        </span>
      );
    }
  }
  const art = key
    ? FLAG_ART[key]()
    : (<><rect width="60" height="60" fill="#d7eaf3" /><g fill="none" stroke="#1f6f93" strokeWidth="3.2" strokeLinecap="round"><circle cx="30" cy="30" r="17" /><path d="M13 30h34M30 13c9 8 9 26 0 34M30 13c-9 8-9 26 0 34" /></g></>);
  return (
    <span style={{ display: 'inline-flex', width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, boxSizing: 'border-box' }}>
      <svg width="100%" height="100%" viewBox="0 0 60 60" preserveAspectRatio="none" style={{ display: 'block' }}>{art}</svg>
    </span>
  );
};

const CountryPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const term = q.trim();
  const list = COUNTRIES_LIST.filter(c => c !== 'عدم إظهار' && (!term || c.includes(term)));
  const boxStyle: React.CSSProperties = { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 };
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={boxStyle}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CircleFlag country={value} flag={getCountryFlag(value)} size={20} />
          <span>{value}</span>
        </span>
        <span style={{ opacity: 0.7, fontSize: 10 }}>▼</span>
      </button>
      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 49 }} />}
      {open && (
        <div style={{ position: 'absolute', zIndex: 50, top: '100%', right: 0, left: 0, marginTop: 4, background: '#111b21', border: '1px solid #334155', borderRadius: 8, maxHeight: 250, overflowY: 'auto' }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن دولة..." style={{ width: '100%', boxSizing: 'border-box', padding: '9px 10px', border: 0, borderBottom: '1px solid #334155', background: '#0b141a', color: '#fff', fontSize: 12, outline: 'none', position: 'sticky', top: 0 }} />
          {list.map(c => (
            <div key={c} onClick={() => { onChange(c); setOpen(false); setQ(''); }} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', cursor: 'pointer', fontSize: 12, color: '#fff', background: c === value ? '#1e293b' : 'transparent' }}>
              <CircleFlag country={c} flag={getCountryFlag(c)} size={20} />
              <span>{c}</span>
            </div>
          ))}
          {list.length === 0 && <div style={{ padding: 12, fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>لا توجد نتائج</div>}
        </div>
      )}
    </div>
  );
};
const GUEST_AGE_OPTIONS = ['عدم إظهار', '18 سنة', '20 سنة', '25 سنة', '30 سنة', '34 سنة', '40 سنة', '50 سنة'];

// ===== نظام المستويات (للأعضاء المسجلين فقط، ولا يشمل أصحاب الرتب) =====
// المستويات 1-9: كل 100 نقطة مستوى، وتتوقف عند 9 حتى يرفعه صاحب الموقع أو Super Admin إلى 10.
// من المستوى 10 فما فوق: التكلفة بين كل مستوى والذي يليه حسب الجدول التالي.
const LEVEL_COST_RANGES: Array<[number, number, number]> = [[10, 20, 5000], [20, 25, 7000], [25, 30, 10000], [30, 35, 20000], [35, 40, 40000], [40, 50, 100000]];
const MAX_MEMBER_LEVEL = 50;
const LEVEL_THRESHOLDS: Record<number, number> = (() => {
  const t: Record<number, number> = { 10: 0 };
  let acc = 0;
  LEVEL_COST_RANGES.forEach(([from, to, cost]) => { for (let l = from; l < to; l++) { acc += cost; t[l + 1] = acc; } });
  return t;
})();
const getMemberLevelInfo = (rawPoints: any, unlocked: boolean) => {
  const points = Math.max(0, Math.floor(Number(rawPoints) || 0));
  if (!unlocked) {
    const level = Math.min(9, Math.floor(points / 100) + 1);
    return { level, points, next: (level < 9 ? level * 100 - points : null) as number | null, needsStaff: level >= 9 };
  }
  let level = 10;
  for (let l = 11; l <= MAX_MEMBER_LEVEL; l++) if (points >= LEVEL_THRESHOLDS[l]) level = l;
  return { level, points, next: (level < MAX_MEMBER_LEVEL ? LEVEL_THRESHOLDS[level + 1] - points : null) as number | null, needsStaff: false };
};

// ===== صورة رمزية عشوائية للزوار (وجه كرتوني على خلفية ملونة) =====
const makeRandomAvatar = (): string => {
  const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
  const bg = pick(['#cfeaf2', '#d9f0d3', '#f3d9e6', '#e0dcf5', '#fde7c9', '#d3e6f5', '#f6dcdc', '#dcefe4', '#e7e1f7', '#fbe9d0', '#d5eef0', '#eadff2']);
  const skin = pick(['#f7d2b5', '#eab98f', '#d99a6c', '#b97a4f', '#8d5a3b', '#f2c7a0']);
  const hair = pick(['#2b1b12', '#3b2a1d', '#5a3b22', '#111111', '#7a4a2a', '#a0662f']);
  const shirt = pick(['#2a8f5a', '#2d7fd3', '#8a3ab9', '#d94f4f', '#e0932b', '#3a4a63', '#1e9bb0', '#c2447a']);
  const female = Math.random() < 0.5;
  let back = '', top = '', extra = '';
  if (female) {
    const st = pick(['long', 'bun', 'wavy']);
    if (st === 'bun') back = `<circle cx="50" cy="16" r="9" fill="${hair}"/>`;
    else back = `<path d="M27 50Q25 18 50 18Q75 18 73 50L77 86Q50 94 23 86Z" fill="${hair}"/>`;
    top = `<path d="M30 46Q30 22 50 22Q70 22 70 46Q62 33 50 34Q38 33 30 46Z" fill="${hair}"/>`;
  } else {
    const st = pick(['short', 'curly', 'cap', 'fade']);
    if (st === 'curly') top = [[34, 30], [42, 24], [50, 22], [58, 24], [66, 30], [30, 38], [70, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${hair}"/>`).join('');
    else if (st === 'cap') top = `<path d="M29 40Q29 18 50 18Q71 18 71 40Z" fill="${shirt}"/><rect x="26" y="38" width="48" height="5" rx="2.5" fill="${shirt}"/>`;
    else top = `<path d="M30 44Q29 20 50 20Q71 20 70 44Q64 31 50 32Q36 31 30 44Z" fill="${hair}"/>`;
    if (Math.random() < 0.4) extra = `<path d="M31 50Q50 82 69 50Q65 69 50 71Q35 69 31 50Z" fill="${hair}" opacity=".92"/>`;
  }
  const glasses = Math.random() < 0.25 ? '<g fill="none" stroke="#222" stroke-width="1.6"><circle cx="42" cy="47" r="5"/><circle cx="58" cy="47" r="5"/><path d="M47 47h6"/></g>' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>${back}<path d="M16 100Q50 64 84 100Z" fill="${shirt}"/><rect x="44" y="62" width="12" height="12" fill="${skin}"/><ellipse cx="50" cy="47" rx="19" ry="22" fill="${skin}"/>${top}${extra}<circle cx="42" cy="47" r="2" fill="#222"/><circle cx="58" cy="47" r="2" fill="#222"/>${glasses}<path d="M43 58Q50 64 57 58" stroke="#8a3f35" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
};

const EMOJIS_LIST = `😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫡 🤭 🤫 🤥 😶 🫠 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 ☠️ 👽 👾 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💫 💥 💦 💨 🕳️ 💯 💢 💬 🗨️ 🗯️ 💭 💤 👋 🤚 🖐️ ✋ 🖖 👌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ ✍️ 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦿 🦵 🦶 👂 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 💋 🫦 👶 🧒 👦 👧 🧑 👱 👨 🧔 👨‍🦰 👨‍🦱 👨‍🦳 👨‍🦲 👩 👩‍🦰 👩‍🦱 👩‍🦳 👩‍🦲 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 👷 💂 🕵️ 👩‍⚕️ 👨‍⚕️ 👩‍🎓 👨‍🎓 👩‍🏫 👨‍🏫 👩‍💻 👨‍💻 👩‍🍳 👨‍🍳 👩‍🚀 👨‍🚀 👩‍🚒 👨‍🚒 🧙 🧚 🧛 🧜 🧝 🧞 🧟 💃 🕺 🕴️ 👯 🚶 🏃 🧘 🛀 🛌 ❤️‍🔥 ❤️‍🩹 🩷 🩵 🩶 🫶 🫂 🤍‍🔥 ⭐ 🌟 ✨ ⚡ 🔥 🎉 🎊 🎁 🎈 💎 👑 🏆 🥇 🥈 🥉 ⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🪀 🪁 🎮 🎯 🎲 🎸 🎹 🎺 🎻 📱 💻 🖥️ ⌨️ 🖱️ 📷 📸 🎥 📺 ☎️ 📞 💡 🔔 🔕 📌 📍 ✏️ 📝 📚 📖 🔑 🔒 🔓 ⚙️ 🛠️ 🔧 🔨 🧰 💰 💵 💳 📦 🚗 🚕 🚌 🚓 🚑 ✈️ 🚀 🚲 🏠 🏡 🏢 🌍 🌎 🌏 ☀️ 🌙 ⭐ 🌈 ☁️ ❄️ ☔ 🌧️ 🌊 🌴 🌹 🌷 🌺 🌸 🌼 🌻 🍎 🍓 🍉 🍌 🍇 🍒 🍑 🍍 🥝 🍕 🍔 🍟 🌭 🌮 🍿 🍩 🍪 ☕ 🥤 🍺 🍰 🎂 🍫 🍭 🧃`.split(' ').filter(Boolean);

const getContrastTextColor = (hex: string) => {
  const text = String(hex || '#ffffff');
  // يدعم الألوان المتدرجة: نحسب متوسط سطوع كل الألوان الموجودة في التدرج.
  const found = text.match(/#[0-9a-fA-F]{6}/g);
  const colors = found && found.length ? found : [text];
  let total = 0, count = 0;
  for (const c of colors) {
    const clean = String(c).replace('#','');
    if (clean.length !== 6) continue;
    const r = parseInt(clean.slice(0,2),16), g = parseInt(clean.slice(2,4),16), b = parseInt(clean.slice(4,6),16);
    total += (0.299*r + 0.587*g + 0.114*b) / 255;
    count++;
  }
  if (!count) return '#111827';
  return (total / count) < 0.58 ? '#ffffff' : '#111827';
};


// ===== الرسائل الخاصة: مساعدات الوقت وعلامات الصح =====
const toDateSafe = (ts: any): Date => (ts && ts.toDate ? ts.toDate() : (ts && ts.seconds ? new Date(ts.seconds * 1000) : new Date()));
const fmtClock = (d: Date) => {
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'م' : 'ص';
  h = h % 12 || 12;
  return `${h}:${m} ${ap}`;
};
const fmtMsgTime = (ts: any) => fmtClock(toDateSafe(ts));
const fmtListTime = (ts: any) => {
  if (!ts) return '';
  const d = toDateSafe(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return fmtClock(d);
  const diffDays = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (diffDays === 1) return 'أمس';
  if (diffDays > 1 && diffDays < 7) return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
  return `${d.getDate()}/${d.getMonth() + 1}`;
};
// صح واحدة = أُرسلت (الطرف الآخر خارج الشات) | صحّان عاديتان = وصلت (الطرف الآخر متصل) | صحّان زرقاوان = قُرئت
const PrivateTicks = ({ state, idle, read, size = 16 }: { state: 'sent' | 'delivered' | 'read'; idle: string; read: string; size?: number }) => {
  const color = state === 'read' ? read : idle;
  const label = state === 'read' ? 'تمت القراءة' : state === 'delivered' ? 'تم الاستلام' : 'تم الإرسال';
  return (
    <svg role="img" aria-label={label} width={size} height={Math.round(size * 0.67)} viewBox="0 0 18 12" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {state === 'sent' ? <path d="M3 6.5l3.5 3.5L15 1.8" /> : <><path d="M1.5 6.5L5 10l8-8.2" /><path d="M7 8.8l1.2 1.2L16.5 1.8" /></>}
    </svg>
  );
};

// ===== المنشورات: التفاعلات والوقت =====
const REACTIONS = [
  { key: 'love', emoji: '❤️', label: 'أحببته', color: '#e11d48' },
  { key: 'like', emoji: '👍', label: 'أعجبني', color: '#1877f2' },
  { key: 'care', emoji: '🥰', label: 'أدعمه', color: '#d97706' },
  { key: 'haha', emoji: '😂', label: 'أضحكني', color: '#d97706' },
  { key: 'wow', emoji: '😮', label: 'أدهشني', color: '#d97706' },
  { key: 'sad', emoji: '😢', label: 'أحزنني', color: '#d97706' },
  { key: 'angry', emoji: '😡', label: 'أغضبني', color: '#ea580c' },
];
// يدمج حقل likes القديم (👍) مع حقل reactions الجديد.
const getPostReactions = (post: any): Record<string, string> => {
  const out: Record<string, string> = {};
  (Array.isArray(post?.likes) ? post.likes : []).forEach((u: string) => { out[u] = 'like'; });
  const r = post?.reactions && typeof post.reactions === 'object' ? post.reactions : {};
  Object.keys(r).forEach(u => { if (r[u]) out[u] = r[u]; });
  return out;
};
const nextReactionsMap = (post: any, uid: string, key: string): Record<string, string> => {
  const cur = getPostReactions(post);
  if (cur[uid] === key) delete cur[uid]; else cur[uid] = key;
  return cur;
};
const fmtPostTime = (ts: any): string => {
  if (!ts) return 'الآن';
  const d: Date = ts?.toDate ? ts.toDate() : (ts?.seconds ? new Date(ts.seconds * 1000) : new Date(ts));
  if (isNaN(d.getTime())) return '';
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return 'الآن';
  if (min < 60) return `${min} د`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} س`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days} ي`;
  return `${fmtClock(d)} ${d.getDate()}/${d.getMonth() + 1}`;
};

// ===== الغرف: أعلام الدول وعناوين الغرف =====
const normRoomKey = (t: string) => String(t || '').replace(/[‖|]/g, ' ').replace(/^\s*غرفة\s*/, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
const ROOM_ISO: Record<string, string> = {};
[['الأردن','jo'],['مصر','eg'],['السعودية','sa'],['اليمن','ye'],['الجزائر','dz'],['المغرب','ma'],['سوريا','sy'],['العراق','iq'],['ليبيا','ly'],['عمان','om'],['فلسطين','ps'],['السودان','sd'],['الكويت','kw'],['تونس','tn'],['لبنان','lb'],['الإمارات','ae'],['البحرين','bh'],['قطر','qa'],['موريتانيا','mr'],['الصومال','so'],['جيبوتي','dj'],['جزر القمر','km']].forEach(([n, c]) => { ROOM_ISO[normRoomKey(n)] = c; });
const roomMeta = (room: any) => {
  const name = String(room?.name || '');
  const key = normRoomKey(name);
  return {
    iso: ROOM_ISO[key] || '',
    globe: key === 'العامه',
    title: /^\s*غرفة/.test(name) ? name : `غرفة ‖ ${name}`,
    emoji: (room?.flag && room.flag !== '🏠') ? room.flag : '🌐',
  };
};
const RoomFlag = ({ room, shape, size }: { room: any; shape: 'circle' | 'rect'; size: number }) => {
  const m = roomMeta(room);
  const circle = shape === 'circle';
  const box: React.CSSProperties = circle
    ? { width: size, height: size, borderRadius: '50%', overflow: 'hidden', position: 'relative', flexShrink: 0, background: m.globe ? '#d7eaf3' : '#e8f1f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    : { width: Math.round(size * 1.4), height: size, borderRadius: 3, overflow: 'hidden', position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  if (m.globe) {
    return (
      <span style={box}>
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none" stroke={circle ? '#1f6f93' : '#333'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" /></svg>
      </span>
    );
  }
  return (
    <span style={box}>
      <span style={{ fontSize: circle ? size * 0.95 : size, lineHeight: 1 }}>{m.emoji}</span>
      {m.iso && <img src={`https://flagcdn.com/w80/${m.iso}.png`} alt="" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
    </span>
  );
};

// ===== رقم الملف الشخصي وآخر تواجد =====
const fnvNum = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 100000000 + (h % 900000000);
};
const profileNumFor = (uid: string, stored?: any): string => String(stored || fnvNum(String(uid || '')));
const fmtLastSeenFull = (ms: number): string => {
  const d = new Date(ms);
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === new Date().toDateString()) return time;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${time}`;
};

const getNameStyleBase = (style: string, color: string) => {
  const chosen = color || '#2563eb';
  switch (style) {
    case 'glowing': return { color: chosen, textShadow: `0 0 5px ${chosen}, 0 0 10px ${chosen}, 0 0 18px ${chosen}`, animation: 'rankGlow 1.8s ease-in-out infinite' };
    case 'icy': return { background: 'linear-gradient(135deg,#38bdf8,#ffffff,#7dd3fc,#e0f2fe)', backgroundSize: '220% 220%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(56,189,248,.9))', animation: 'rankIce 2.4s ease-in-out infinite' };
    case 'fire': return { background: 'linear-gradient(135deg,#ef4444,#f97316,#facc15,#ef4444)', backgroundSize: '240% 240%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(239,68,68,.8))', animation: 'rankFire 1.6s ease-in-out infinite' };
    case 'gold': return { background: 'linear-gradient(110deg,#8a5a00,#facc15,#fff8b5,#d4a017,#fff0a0,#8a5a00)', backgroundSize: '250% 250%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 4px rgba(250,204,21,.7))', animation: 'rankGold 2.2s linear infinite' };
    case 'neon': return { color: '#39ff14', textShadow: '0 0 4px #39ff14, 0 0 9px #39ff14, 0 0 16px #16a34a', animation: 'rankNeon 1.4s ease-in-out infinite' };
    case 'rainbow': return { background: 'linear-gradient(90deg,#ef4444,#f97316,#eab308,#22c55e,#06b6d4,#3b82f6,#a855f7,#ef4444)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'rankRainbow 3s linear infinite' };
    case 'silver': return { background: 'linear-gradient(110deg,#64748b,#f8fafc,#94a3b8,#ffffff,#64748b)', backgroundSize: '220% 220%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 1px 1px rgba(15,23,42,.45))', animation: 'rankSilver 2.8s linear infinite' };
    case 'pink': return { color: '#ec4899', textShadow: '0 0 5px rgba(236,72,153,.7), 0 0 12px rgba(236,72,153,.55)', animation: 'rankPink 1.9s ease-in-out infinite' };
    case 'violet': return { color: '#a78bfa', textShadow: '0 0 6px rgba(139,92,246,.8)', animation: 'rankViolet 2s ease-in-out infinite' };
    case 'emerald': return { color: '#10b981', textShadow: '0 0 5px rgba(16,185,129,.65)', animation: 'rankEmerald 2s ease-in-out infinite' };
    case 'ruby': return { color: '#e11d48', textShadow: '0 0 5px rgba(225,29,72,.7)' };
    case 'ocean': return { background: 'linear-gradient(90deg,#0e7490,#22d3ee,#2563eb,#0e7490)', backgroundSize: '220% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'rankOcean 2.7s linear infinite' };
    case 'aurora': return { background: 'linear-gradient(90deg,#22c55e,#22d3ee,#a78bfa,#f0abfc,#22c55e)', backgroundSize: '250% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'rankAurora 3.4s linear infinite' };
    case 'diamond': return { color: '#bae6fd', textShadow: '0 0 4px #fff, 0 0 9px #38bdf8', animation: 'rankDiamond 1.7s ease-in-out infinite' };
    case 'pulse': return { color: chosen, textShadow: `0 0 8px ${chosen}`, animation: 'rankPulse 1.2s ease-in-out infinite' };
    case 'plasma': return { background: 'linear-gradient(90deg,#f0abfc,#818cf8,#22d3ee,#f0abfc)', backgroundSize: '250% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'rankAurora 2.1s linear infinite' };
    case 'copper': return { background: 'linear-gradient(90deg,#92400e,#fb923c,#ffedd5,#c2410c)', backgroundSize: '220% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'rankGold 2.8s linear infinite' };
    case 'mint': return { color: '#6ee7b7', textShadow: '0 0 5px #34d399', animation: 'rankEmerald 2.4s ease-in-out infinite' };
    case 'electric': return { color: '#67e8f9', textShadow: '0 0 3px #fff,0 0 8px #06b6d4,0 0 16px #0891b2', animation: 'rankNeon 1.1s ease-in-out infinite' };
    case 'shadow': return { color: chosen, textShadow: '2px 2px 0 rgba(15,23,42,.5), 0 0 4px rgba(15,23,42,.25)' };
    case 'bold': return { color: chosen, fontWeight: 900, letterSpacing: '.3px', textShadow: '0 1px 0 rgba(0,0,0,.18)' };
    case 'outline': return { color: chosen, WebkitTextStroke: '0.5px rgba(15,23,42,.65)', paintOrder: 'stroke fill' };
    case 'soft': return { color: chosen, textShadow: `0 0 7px ${chosen}66` };
    case 'sparkle': return { background: `linear-gradient(110deg, ${chosen} 30%, #ffffff 48%, ${chosen} 66%)`, backgroundSize: '260% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameShine 2.4s linear infinite' };
    case 'lava': return { background: 'linear-gradient(90deg,#7f1d1d,#dc2626,#f97316,#fde047,#f97316,#dc2626,#7f1d1d)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(249,115,22,.75))', animation: 'nameFlow 3.2s linear infinite' };
    case 'galaxy': return { background: 'linear-gradient(90deg,#312e81,#7c3aed,#ec4899,#38bdf8,#7c3aed,#312e81)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 4px rgba(167,139,250,.9))', animation: 'nameFlow 4s linear infinite' };
    case 'sunset': return { background: 'linear-gradient(90deg,#f97316,#f43f5e,#a855f7,#f43f5e,#f97316)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameFlow 3.6s linear infinite' };
    case 'cyber': return { color: '#e0f2fe', textShadow: '1.5px 0 #ff2bd6, -1.5px 0 #00e5ff, 0 0 6px rgba(0,229,255,.7)', animation: 'nameGlitch 2.6s steps(1) infinite' };
    case 'hologram': return { background: 'linear-gradient(90deg,#67e8f9,#c4b5fd,#f9a8d4,#fef08a,#86efac,#67e8f9)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(165,243,252,.8))', animation: 'nameFlow 2.2s linear infinite' };
    case 'chrome': return { background: 'linear-gradient(90deg,#6b7280,#f9fafb,#9ca3af,#ffffff,#4b5563,#e5e7eb,#6b7280)', backgroundSize: '220% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 1px 0 rgba(15,23,42,.55))', animation: 'nameShine 3s linear infinite' };
    case 'candy': return { background: 'linear-gradient(90deg,#ff5fa2,#ffd93d,#5ce1e6,#ff5fa2)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameFlow 2.8s linear infinite' };
    case 'toxic': return { color: '#a3ff12', textShadow: '0 0 4px #a3ff12, 0 0 12px #65a30d, 0 0 20px #3f6212', animation: 'nameFlicker 3s linear infinite' };
    case 'ghost': return { color: '#f8fafc', WebkitTextStroke: '0.4px #94a3b8', textShadow: '0 0 6px rgba(255,255,255,.95), 0 0 14px rgba(148,163,184,.9)', animation: 'nameFade 2.4s ease-in-out infinite' };
    case 'blood': return { color: '#b91c1c', textShadow: '0 1px 0 #450a0a, 0 3px 5px rgba(127,29,29,.65)' };
    case 'royal': return { background: 'linear-gradient(90deg,#1e3a8a,#3b82f6,#fde68a,#f59e0b,#3b82f6,#1e3a8a)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(245,158,11,.7))', animation: 'nameFlow 4s linear infinite' };
    case 'frost': return { color: '#e0f7ff', WebkitTextStroke: '0.6px #38bdf8', textShadow: '0 0 6px rgba(125,211,252,.9), 0 0 14px rgba(56,189,248,.6)', animation: 'nameGlowPulse 2s ease-in-out infinite' };
    case 'storm': return { color: '#c4b5fd', textShadow: '0 0 6px #8b5cf6, 0 0 14px #6d28d9', animation: 'nameStorm 3.4s linear infinite' };
    case 'ember': return { background: 'linear-gradient(90deg,#450a0a,#b91c1c,#f97316,#fbbf24,#f97316,#b91c1c)', backgroundSize: '260% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 -1px 3px rgba(251,146,60,.9))', animation: 'nameFlow 1.8s linear infinite' };
    case 'retro': return { color: chosen, textShadow: '1px 1px 0 #ffffff, 2px 2px 0 rgba(15,23,42,.9), 3px 3px 0 rgba(15,23,42,.55)' };
    case 'wave': return { color: chosen, display: 'inline-block', animation: 'nameBob 1.3s ease-in-out infinite' };
    case 'bounce': return { color: chosen, display: 'inline-block', animation: 'nameBounce 1s ease-in-out infinite' };
    case 'hue': return { color: chosen, animation: 'nameHue 4s linear infinite' };
    case 'duo': return { background: `linear-gradient(90deg, ${chosen}, #111827, ${chosen}, #ffffff, ${chosen})`, backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameFlow 3s linear infinite' };
    case 'sakura': return { background: 'linear-gradient(90deg,#fbcfe8,#f472b6,#ffffff,#f9a8d4,#fbcfe8)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(244,114,182,.85))', animation: 'nameFlow 3.4s linear infinite' };
    case 'midnight': return { background: 'linear-gradient(90deg,#0f172a,#1d4ed8,#60a5fa,#1d4ed8,#0f172a)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(96,165,250,.8))', animation: 'nameFlow 3.4s linear infinite' };
    case 'solar': return { color: '#fbbf24', textShadow: '0 0 5px #f59e0b, 0 0 12px #f97316, 0 0 22px #ea580c', animation: 'nameGlowPulse 1.6s ease-in-out infinite' };
    case 'rosegold': return { background: 'linear-gradient(90deg,#b76e79,#f4c2c2,#fff1e6,#d4a5a5,#b76e79)', backgroundSize: '240% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 1px 1px rgba(120,53,15,.4))', animation: 'nameShine 3s linear infinite' };
    case 'titanium': return { background: 'linear-gradient(90deg,#374151,#9ca3af,#e5e7eb,#6b7280,#374151)', backgroundSize: '240% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameShine 3.4s linear infinite' };
    case 'vapor': return { background: 'linear-gradient(90deg,#ff71ce,#b967ff,#01cdfe,#05ffa1,#fffb96,#ff71ce)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', animation: 'nameFlow 3s linear infinite' };
    case 'jade': return { color: '#34d399', textShadow: '0 0 4px #10b981, 0 1px 0 #064e3b', animation: 'nameGlowPulse 2.2s ease-in-out infinite' };
    case 'amethyst': return { background: 'linear-gradient(90deg,#581c87,#a855f7,#e9d5ff,#a855f7,#581c87)', backgroundSize: '240% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(168,85,247,.7))', animation: 'nameShine 3s linear infinite' };
    case 'laser': return { color: '#fb7185', textShadow: '0 0 3px #ffffff, 0 0 8px #f43f5e, 0 0 16px #e11d48, 0 0 28px #be123c', animation: 'nameFlicker 4s linear infinite' };
    case 'neonsign': return { color: '#ffffff', textShadow: `0 0 2px #fff, 0 0 6px ${chosen}, 0 0 12px ${chosen}, 0 0 24px ${chosen}, 0 0 38px ${chosen}`, animation: 'nameFlicker 5s linear infinite' };
    case 'outlineglow': return { color: 'transparent', WebkitTextFillColor: 'transparent', WebkitTextStroke: `1px ${chosen}`, filter: `drop-shadow(0 0 3px ${chosen})`, animation: 'nameGlowPulse 2s ease-in-out infinite' };
    case 'luxe': return { color: chosen, fontWeight: 800, letterSpacing: '1.6px', textShadow: '0 1px 0 rgba(255,255,255,.7), 0 2px 4px rgba(15,23,42,.28)' };
    case 'arcade': return { color: '#ffe600', fontWeight: 900, letterSpacing: '1px', textShadow: '2px 2px 0 #ff0055, 4px 4px 0 #00e5ff' };
    case 'matrix': return { color: '#00ff41', fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontWeight: 800, letterSpacing: '.8px', textShadow: '0 0 4px #00ff41, 0 0 10px #008f11', animation: 'nameFlicker 4.5s linear infinite' };
    case 'split': return { background: `linear-gradient(180deg, ${chosen} 0%, ${chosen} 50%, #111827 50%, #111827 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 900 };
    case 'pearl': return { background: 'linear-gradient(110deg,#fdf2f8,#e0e7ff,#fef9c3,#fce7f3,#dbeafe,#fdf2f8)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 1px 1px rgba(100,116,139,.65)) drop-shadow(0 0 3px rgba(199,210,254,.9))', animation: 'nameFlow 4.5s linear infinite' };
    case 'prism': return { color: chosen, fontWeight: 800, animation: 'namePrism 2.2s ease-in-out infinite' };
    case 'breathe': return { color: chosen, display: 'inline-block', animation: 'nameBreathe 2.6s ease-in-out infinite' };
    case 'wavyline': return { color: chosen, fontWeight: 700, textDecorationLine: 'underline', textDecorationStyle: 'wavy', textDecorationColor: chosen, textUnderlineOffset: '4px', textDecorationThickness: '1.5px' };
    case 'twinkle': return { background: 'linear-gradient(90deg,#e0f2fe,#ffffff,#bfdbfe,#ffffff,#e0f2fe)', backgroundSize: '250% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px #60a5fa)', animation: 'nameTwinkle 1.8s ease-in-out infinite, nameFlow 6s linear infinite' };
    case 'oilslick': return { background: 'linear-gradient(120deg,#0f766e,#7c3aed,#db2777,#f59e0b,#0f766e)', backgroundSize: '320% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 1px 1px rgba(15,23,42,.45))', animation: 'nameFlow 5s linear infinite' };
    case 'dragon': return { background: 'linear-gradient(90deg,#064e3b,#10b981,#fbbf24,#fde68a,#10b981,#064e3b)', backgroundSize: '300% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 3px rgba(16,185,129,.8))', animation: 'nameFlow 3.2s linear infinite' };
    case 'blackgold': return { background: 'linear-gradient(110deg,#0a0a0a,#3b2a05,#d4a017,#fff3b0,#d4a017,#0a0a0a)', backgroundSize: '260% 100%', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', WebkitTextStroke: '0.4px #b8860b', fontWeight: 900, animation: 'nameShine 3.6s linear infinite' };
    case 'flip': return { color: chosen, fontWeight: 800, display: 'inline-block', animation: 'nameFlipY 5s linear infinite' };
    default: return { color: chosen };
  }
};


// ===== بلوري: لمسة زجاجية فوق لون/زخرفة الاسم لأصحاب الرتب (الألوان والزخارف نفسها بلا تغيير) =====
const CRYSTAL_NAME_FILTER = 'drop-shadow(0 0 0.6px rgba(255,255,255,.85)) drop-shadow(0 1px 1.5px rgba(15,23,42,.32))';
const getNameStyleProps = (style: string, color: string) => {
  const base: any = getNameStyleBase(style, color);
  if (base.filter) return base;
  return { ...base, filter: CRYSTAL_NAME_FILTER };
};
const CRYSTAL_GLOSS = 'linear-gradient(180deg, rgba(255,255,255,.40) 0%, rgba(255,255,255,.14) 34%, rgba(255,255,255,0) 52%, rgba(0,0,0,.22) 100%), linear-gradient(115deg, rgba(255,255,255,0) 28%, rgba(255,255,255,.20) 42%, rgba(255,255,255,0) 56%)';
const crystalBg = (bg: any): string => `${CRYSTAL_GLOSS}, ${bg || '#ffffff'}`;
const CRYSTAL_BOX_SHADOW = '0 1px 0 rgba(255,255,255,.6) inset, 0 -3px 0 rgba(0,0,0,.26) inset, 0 7px 16px rgba(0,0,0,.28)';
const CRYSTAL_BOX_SHADOW_SM = '0 1px 0 rgba(255,255,255,.55) inset, 0 -2px 0 rgba(0,0,0,.25) inset, 0 2px 5px rgba(0,0,0,.25)';
const crystalProps = (text: any): any => ({ className: 'crystal-name', 'data-t': String(text ?? '') });


// ===== يوتيوب عائم + رسائل صوتية عصرية + أيقونة صورة =====
const YT_LINK_SRC = '(?:https?:\\/\\/)?(?:www\\.|m\\.|music\\.)?(?:youtube\\.com|youtu\\.be)\\/[^\\s]+';

const YouTubeChip = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label="تشغيل يوتيوب"
    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 9px', margin: '0 3px', border: '1px solid rgba(255,255,255,.35)', borderRadius: 8, background: crystalBg('#e60000'), boxShadow: CRYSTAL_BOX_SHADOW_SM, color: '#fff', fontSize: 11.5, fontWeight: 800, cursor: 'pointer', verticalAlign: 'middle', lineHeight: 1.2 }}>
    <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff"><path d="M7 4.5v15l13-7.5z" /></svg>
    <span>يوتيوب</span>
  </button>
);

const ImageChip = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label="فتح الصورة"
    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 28, padding: 0, border: '1px solid rgba(255,255,255,.7)', borderRadius: 8, background: 'linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 52%,rgba(0,0,0,.12) 100%), linear-gradient(135deg,#7dd3fc,#34d399)', boxShadow: '0 1px 0 rgba(255,255,255,.7) inset, 0 -2px 0 rgba(0,0,0,.14) inset, 0 3px 8px rgba(15,23,42,.28)', cursor: 'pointer', verticalAlign: 'middle' }}>
    <svg width="20" height="17" viewBox="0 0 26 22" fill="none"><circle cx="19" cy="6.5" r="3" fill="#fff" opacity=".95" /><path d="M2 19l7-9 5 6 3-3.5L24 19z" fill="#fff" opacity=".92" /></svg>
  </button>
);

let __activeVoice: HTMLAudioElement | null = null;
const fmtVoiceTime = (sec: number) => { const t = isFinite(sec) && sec > 0 ? sec : 0; return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
const VOICE_BARS = 30;
const VoiceMessage = ({ src, variant = 'chat' }: { src: string; variant?: 'chat' | 'me' | 'peer' }) => {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const th = variant === 'me'
    ? { bg: 'linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.10))', btn: '#ffffff', ic: '#0b7ea3', on: '#ffffff', off: 'rgba(255,255,255,.4)', tx: '#ffffff', bd: 'rgba(255,255,255,.35)' }
    : variant === 'peer'
      ? { bg: 'linear-gradient(180deg,#f8fafc,#e8eef4)', btn: '#0b2a3a', ic: '#ffffff', on: '#0b2a3a', off: '#cbd5e1', tx: '#475569', bd: 'rgba(15,23,42,.10)' }
      : { bg: 'linear-gradient(180deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 50%), linear-gradient(135deg,#0b2a3a 0%,#16607f 100%)', btn: '#ffffff', ic: '#0b2a3a', on: '#7dd3fc', off: 'rgba(255,255,255,.35)', tx: '#ffffff', bd: 'rgba(255,255,255,.28)' };
  const ratio = dur > 0 ? Math.min(1, cur / dur) : 0;
  const toggle = () => {
    const a = ref.current; if (!a) return;
    if (a.paused) {
      if (__activeVoice && __activeVoice !== a) { try { __activeVoice.pause(); } catch (e) { /* ignore */ } }
      __activeVoice = a; a.playbackRate = rate; void a.play().catch(() => { /* ignore */ });
    } else a.pause();
  };
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = ref.current; if (!a || !(dur > 0)) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur;
    setCur(a.currentTime);
  };
  const cycleRate = () => { const n = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1; setRate(n); if (ref.current) ref.current.playbackRate = n; };
  const onMeta = () => {
    const a = ref.current; if (!a) return;
    if (a.duration === Infinity) {
      a.currentTime = 1e101;
      a.ontimeupdate = () => { a.ontimeupdate = null; setDur(a.duration); a.currentTime = 0; };
    } else setDur(a.duration);
  };
  const seed = src.length % 7;
  return (
    <div dir="ltr" style={{ display: 'inline-flex', alignItems: 'center', gap: 9, width: 228, maxWidth: '100%', padding: '6px 10px 6px 6px', borderRadius: 26, background: th.bg, border: `1px solid ${th.bd}`, boxShadow: '0 1px 0 rgba(255,255,255,.35) inset, 0 3px 9px rgba(15,23,42,.22)', verticalAlign: 'middle' }}>
      <audio ref={ref} src={src} preload="metadata" onLoadedMetadata={onMeta} onDurationChange={() => { const a = ref.current; if (a && isFinite(a.duration)) setDur(a.duration); }}
        onTimeUpdate={() => setCur(ref.current?.currentTime || 0)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCur(0); if (ref.current) ref.current.currentTime = 0; }} style={{ display: 'none' }} />
      <button type="button" onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} style={{ width: 34, height: 34, flexShrink: 0, borderRadius: '50%', border: 0, background: th.btn, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 5px rgba(0,0,0,.28)' }}>
        {playing
          ? <svg width="14" height="14" viewBox="0 0 24 24" fill={th.ic}><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg>
          : <svg width="14" height="14" viewBox="0 0 24 24" fill={th.ic} style={{ marginLeft: 2 }}><path d="M7 4.5v15l13-7.5z" /></svg>}
      </button>
      <div onClick={seek} style={{ flex: 1, minWidth: 0, height: 26, display: 'flex', alignItems: 'center', gap: 2, cursor: 'pointer' }}>
        {Array.from({ length: VOICE_BARS }).map((_, i) => {
          const h = 6 + Math.round(Math.abs(Math.sin((i + seed) * 1.7) * 0.6 + Math.sin((i + seed) * 0.55) * 0.4) * 16);
          return <span key={i} style={{ flex: 1, height: h, minWidth: 2, borderRadius: 2, background: (i + 0.5) / VOICE_BARS <= ratio ? th.on : th.off, transition: 'background .12s' }} />;
        })}
      </div>
      <span style={{ fontSize: 11, fontWeight: 700, color: th.tx, minWidth: 30, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{playing || cur > 0 ? fmtVoiceTime(cur) : fmtVoiceTime(dur)}</span>
      <button type="button" onClick={cycleRate} aria-label="سرعة التشغيل" style={{ border: 0, borderRadius: 9, padding: '2px 6px', background: 'rgba(255,255,255,.16)', color: th.tx, fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>{rate}x</button>
    </div>
  );
};

const FloatingYouTube = ({ url, tick, onClose }: { url: string; tick: number; onClose: () => void }) => {
  const [mini, setMini] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const [pos, setPos] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 400;
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    return { x: Math.max(8, Math.round((w - Math.min(w - 16, 420)) / 2)), y: Math.round(h * 0.34) };
  });
  const clampPos = (x: number, y: number) => {
    const el = boxRef.current; const w = el?.offsetWidth || 140; const h = el?.offsetHeight || 48;
    return { x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - w)), y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - h)) };
  };
  useEffect(() => { setMini(false); }, [tick]);
  useEffect(() => { const id = window.requestAnimationFrame(() => setPos(p => clampPos(p.x, p.y))); return () => window.cancelAnimationFrame(id); }, [mini]);
  useEffect(() => { const onR = () => setPos(p => clampPos(p.x, p.y)); window.addEventListener('resize', onR); return () => window.removeEventListener('resize', onR); }, []);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => { if (drag.current) setPos(clampPos(e.clientX - drag.current.dx, e.clientY - drag.current.dy)); };
  const onUp = () => { drag.current = null; };
  const btn: React.CSSProperties = { width: 28, height: 28, border: 0, background: 'transparent', color: '#fff', fontSize: 17, lineHeight: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10 };
  return (
    <div ref={boxRef} style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 500, width: mini ? 110 : 'min(calc(100vw - 16px), 360px)', background: '#151517', borderRadius: 14, overflow: 'hidden', boxShadow: '0 14px 34px rgba(0,0,0,.5), 0 1px 0 rgba(255,255,255,.16) inset', border: '1px solid rgba(255,255,255,.12)', direction: 'ltr', transition: 'width .18s' }}>
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} style={{ height: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px', cursor: 'grab', touchAction: 'none', userSelect: 'none', background: 'linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,0))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button type="button" onClick={onClose} aria-label="إغلاق" style={btn}>✕</button>
          <button type="button" onClick={() => setMini(v => !v)} aria-label={mini ? 'تكبير' : 'تصغير'} style={btn}>{mini ? '+' : '—'}</button>
        </div>
        {mini && <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 22, borderRadius: 7, background: '#e60000', marginRight: 4, animation: 'ytMiniPulse 1.6s ease-in-out infinite' }}><svg width="11" height="11" viewBox="0 0 24 24" fill="#fff"><path d="M7 4.5v15l13-7.5z" /></svg></span>}
      </div>
      <div style={{ position: 'relative', width: '100%', height: mini ? 2 : undefined, aspectRatio: mini ? undefined : '16 / 9', background: '#000', overflow: 'hidden' }}>
        <iframe key={url} src={`${url}?autoplay=1&playsinline=1&rel=0&modestbranding=1`} title="YouTube player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen
          style={{ position: 'absolute', top: 0, left: 0, width: mini ? 2 : '100%', height: mini ? 2 : '100%', border: 0, opacity: mini ? 0.01 : 1, pointerEvents: mini ? 'none' : 'auto' }} />
      </div>
    </div>
  );
};


const THEME_3D_CSS = `
:root{--nav:#0b2a3a;--nav-2:#123f57;--row-1:#ffffff;--row-2:#f2f2f2;--line:#e6e8eb;--ink:#1f2933;--muted:#6b7280;--accent:#2196d3;--mint:#cdeedd}
.video-theme,.video-theme *,.auth-screen,.auth-screen *{font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans Arabic',Tahoma,Arial,sans-serif!important}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#c3cad2!important;border-radius:10px}

/* ===== Base ===== */
.video-theme{background:#ffffff!important;color:var(--ink)!important}
.video-theme button{transition:transform .12s,filter .15s!important}
.video-theme button:active{transform:scale(.97)}
@media(hover:hover){.video-theme button:hover{filter:brightness(1.06)}}
.video-theme input:focus,.video-theme textarea:focus,.video-theme select:focus{outline:none;box-shadow:0 0 0 3px rgba(33,150,211,.25)!important}
.video-theme input,.video-theme textarea,.video-theme select{accent-color:var(--accent)}
.video-theme [style*="position: fixed"]>div{animation:popIn .22s ease-out backwards}
@keyframes popIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.video-theme *,.auth-screen *{animation:none!important;transition:none!important}}

/* ===== Navy bars: top bar, bottom nav and every modal header ===== */
.video-topbar,.video-bottom-nav{background:var(--nav)!important;border:0!important;box-shadow:none!important;color:#fff!important}
.video-topbar .brand-logo{color:#fff!important;font-weight:900!important;text-shadow:none!important;animation:none!important}
.video-theme [style*="rgb(0, 66, 71)"],.video-theme [style*="rgb(11, 20, 26)"],.video-theme [style*="rgb(0, 63, 69)"],.video-theme [style*="rgb(0, 61, 67)"]{background-color:var(--nav)!important;background-image:none!important}
.video-bottom-nav>div,.video-bottom-nav>div div{color:#fff!important}
.video-bottom-nav>div:active{opacity:.7}

/* ===== Chat: white / light-grey rows ===== */
.video-chat-scroll{background:#ffffff!important;color:var(--ink)!important}
.video-chat-scroll>div:not(:last-child){border:0!important;border-radius:0!important;margin:0!important;box-shadow:none!important;color:var(--ink)!important}
.video-chat-scroll>div:nth-child(odd){background:var(--row-1)!important}
.video-chat-scroll>div:nth-child(even){background:var(--row-2)!important}
.video-chat-scroll>div button[style*="transparent"]{color:#8b95a1!important}
.video-chat-scroll img[style*="border-radius: 50%"],.video-chat-scroll div[style*="border-radius: 50%"]{border:2px solid #29a8d8!important}
.video-chat-scroll>div.chat-special{background:var(--mint)!important}
.video-chat-scroll>div.chat-join{background:#f1f8fd!important}
.emoji-panel{background:#f7f7f7!important;border-top:1px solid var(--line)!important}

/* ===== Composer ===== */
.video-composer{background:#f7f7f7!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;box-shadow:none!important;height:60px!important;min-height:60px!important}
.video-composer>div{background:#eeeeee!important;border:0!important;border-radius:28px!important;height:42px!important;box-shadow:none!important}
.video-composer input,.video-composer textarea{background:transparent!important;color:var(--ink)!important;border:0!important;border-radius:0!important;font-size:14px!important}
.video-composer input::placeholder{color:#8b95a1}
.video-composer button[type="submit"]{background:var(--nav)!important;color:#fff!important;width:42px!important;height:42px!important;box-shadow:0 2px 6px rgba(11,42,58,.35)!important}

/* ===== Phone-fit sizing (measured from the reference screenshot, 2.5 device px per CSS px) ===== */
.video-theme{font-size:14px}
.video-theme .video-topbar{height:56px!important;min-height:56px!important;padding:0 12px!important;overflow:visible!important}
.video-theme .video-bottom-nav{height:42px!important;min-height:42px!important;padding:0 6px!important}
.video-topbar div[style*="flex-direction: column"]{font-size:11px!important;line-height:1.05!important}
.video-theme .video-bottom-nav>div:not(.nav-radio){flex:0 0 16%!important;padding:0!important}
.video-theme .video-bottom-nav>div:not(.nav-radio) div:first-child{font-size:0!important;line-height:0!important}
.video-theme .video-bottom-nav>div:not(.nav-radio) div:last-child{font-size:11px!important;line-height:1.1!important;margin-top:2px!important}
.video-theme .video-bottom-nav>div.nav-radio{flex:1 1 auto!important;justify-content:flex-start!important}
.video-theme .video-chat-scroll>div:not(:last-child){min-height:0!important;padding:3px 8px!important;gap:8px!important}
.video-theme .video-chat-scroll>div>div:first-child{width:28px!important;height:28px!important;min-width:28px!important;font-size:12px!important}
.video-theme .video-chat-scroll>div>div:nth-child(2){font-size:15px!important;line-height:1.25!important}
.video-theme .video-chat-scroll>div.chat-join>div:nth-child(2){font-size:14px!important}
.video-composer{height:48px!important;min-height:48px!important;padding:4px 8px!important;gap:6px!important}
.video-composer>div{height:40px!important}
.video-composer input{font-size:14px!important}
.video-composer button{min-width:0!important}

/* ===== Names, animated emoji ===== */
.video-theme .video-chat-scroll>div>div:nth-child(2) .chat-name{font-size:13px!important;padding:1px 6px!important;line-height:1.3!important}
.video-theme .video-chat-scroll>div>div:nth-child(2) .chat-name *{font-size:13px!important;letter-spacing:0!important}
@keyframes aeBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes aeWiggle{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}
@keyframes aePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.28)}}
@keyframes aeFlip{0%{transform:rotateY(0)}100%{transform:rotateY(360deg)}}
.ae0{animation:aeBounce .9s ease-in-out infinite}.ae1{animation:aeWiggle .8s ease-in-out infinite}.ae2{animation:aePulse 1s ease-in-out infinite}.ae3{animation:aeFlip 1.6s linear infinite}

/* ===== Name decoration animations ===== */
@keyframes nameFlow{from{background-position:0% 50%}to{background-position:300% 50%}}
@keyframes nameShine{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes nameFlicker{0%,19%,21%,23%,25%,54%,56%,100%{opacity:1}20%,22%,24%,55%{opacity:.35}}
@keyframes nameGlitch{0%,90%,100%{transform:translate(0)}92%{transform:translate(-1.5px,1px)}94%{transform:translate(1.5px,-1px)}96%{transform:translate(-1px,0)}}
@keyframes nameBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@keyframes nameBounce{0%,100%{transform:translateY(0)}30%{transform:translateY(-3px)}50%{transform:translateY(0)}65%{transform:translateY(-1.5px)}}
@keyframes nameHue{from{filter:hue-rotate(0)}to{filter:hue-rotate(360deg)}}
@keyframes nameFade{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes nameStorm{0%,86%,100%{filter:brightness(1)}88%{filter:brightness(2.2)}90%{filter:brightness(1)}92%{filter:brightness(2.6)}}
@keyframes nameGlowPulse{0%,100%{filter:drop-shadow(0 0 1px currentColor)}50%{filter:drop-shadow(0 0 6px currentColor)}}
@keyframes namePrism{0%,100%{text-shadow:-1.6px 0 #ff0040,1.6px 0 #00e5ff}50%{text-shadow:1.6px 0 #ff0040,-1.6px 0 #00e5ff}}
@keyframes nameBreathe{0%,100%{letter-spacing:0}50%{letter-spacing:1.8px}}
@keyframes nameTwinkle{0%,100%{filter:brightness(1) drop-shadow(0 0 3px #60a5fa)}50%{filter:brightness(1.5) drop-shadow(0 0 7px #ffffff)}}
@keyframes nameFlipY{0%,82%{transform:rotateY(0)}100%{transform:rotateY(360deg)}}

/* ===== Crystal names (بلوري) for ranked members ===== */
.crystal-name{position:relative;isolation:isolate}
.crystal-name::after{content:attr(data-t);content:attr(data-t) / "";position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;font:inherit;letter-spacing:inherit;white-space:inherit;text-align:inherit;direction:inherit;color:transparent;-webkit-text-fill-color:transparent;background-image:linear-gradient(180deg,rgba(255,255,255,.78) 0%,rgba(255,255,255,.34) 40%,rgba(255,255,255,0) 54%,rgba(0,0,0,.14) 100%),linear-gradient(105deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.95) 50%,rgba(255,255,255,0) 62%);background-size:100% 100%,250% 100%;background-repeat:no-repeat;background-position:0% 0,-10% 0;-webkit-background-clip:text;background-clip:text;animation:crystalSweep 4.6s ease-in-out infinite}
@keyframes ytMiniPulse{0%,100%{opacity:1}50%{opacity:.55}}
@keyframes crystalSweepBox{0%{background-position:-10% 0}55%,100%{background-position:110% 0}}
.crystal-box{position:relative}
.crystal-box::before{content:"";position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;pointer-events:none;background-image:linear-gradient(105deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.28) 50%,rgba(255,255,255,0) 62%);background-size:250% 100%;background-repeat:no-repeat;background-position:-10% 0;animation:crystalSweepBox 5s ease-in-out infinite}
@keyframes crystalSweep{0%{background-position:0% 0,-10% 0}55%,100%{background-position:0% 0,110% 0}}
@media(prefers-reduced-motion:reduce){.crystal-name::after,.crystal-box::before{animation:none!important}}

/* ===== Rooms lobby ===== */
.video-room-list{background:#f3f4f6!important}
.video-room-list form,.video-room-card{background:#ffffff!important;border:1px solid var(--line)!important;border-radius:16px!important;box-shadow:0 1px 4px rgba(15,23,42,.08)!important}
.video-room-card button:first-of-type{background:var(--nav)!important;border-radius:14px!important;box-shadow:none!important}

/* ===== Side panels & profile modals ===== */
.video-rooms-overlay,.video-drawer-overlay{background:rgba(15,23,42,.45)!important}
.video-rooms-panel{background:#ffffff!important;color:var(--ink)!important;box-shadow:-10px 0 30px rgba(15,23,42,.25)!important}
.video-rooms-panel>div:first-child{background:var(--nav)!important;border:0!important;color:#fff!important}
.video-rooms-panel form,.video-rooms-panel>div:nth-child(2)>div:not(form){background:#ffffff!important;color:var(--ink)!important;border:1px solid var(--line)!important;box-shadow:0 1px 4px rgba(15,23,42,.08)!important}
.video-rooms-panel input,.video-rooms-panel textarea,.video-rooms-panel select{background:#f7f7f7!important;color:var(--ink)!important;border:1px solid #d9dde2!important}
.video-profile-backdrop{background:rgba(15,23,42,.55)!important}
.video-profile-backdrop>div{background:#ffffff!important;color:var(--ink)!important;border:0!important;box-shadow:0 18px 50px rgba(15,23,42,.35)!important}

/* ===== Login & loading ===== */
.auth-screen{position:fixed!important;inset:0!important;width:100%!important;max-width:none!important;margin:0!important;z-index:9999;background:#000!important;overflow-x:hidden}
.auth-screen:not(.loading-screen){align-items:flex-start!important;justify-content:center!important;overflow-y:auto!important}
.auth-bg{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.auth-bg .orb{position:absolute;border-radius:50%;opacity:.35;animation:orbFloat 10s ease-in-out infinite}
.auth-bg .o1{width:220px;height:220px;top:-70px;right:-60px;background:radial-gradient(circle at 30% 30%,#7dd3fc,#0ea5e9 60%,#0b2a3a)}
.auth-bg .o2{width:260px;height:260px;bottom:-110px;left:-90px;background:radial-gradient(circle at 30% 30%,#a5f3fc,#0891b2 60%,#0b2a3a);animation-delay:-3s}
.auth-bg .o3{width:80px;height:80px;top:26%;left:8%;background:radial-gradient(circle at 30% 30%,#ffffff,#38bdf8 60%,#0b2a3a);animation-delay:-5s}
.auth-bg .o4{width:54px;height:54px;bottom:24%;right:9%;background:radial-gradient(circle at 30% 30%,#ffffff,#67e8f9 60%,#0b2a3a);animation-delay:-7s}
@keyframes orbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-24px)}}
.auth-card{position:relative;z-index:1;margin:auto 0;background:#111113!important;border:1px solid #26262b;border-radius:22px;padding:26px 22px!important;box-shadow:0 24px 60px rgba(0,0,0,.6);animation:popIn .4s ease-out backwards}
.auth-card.menu-mode{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
.auth-card h2{font-size:30px!important;font-weight:900!important;margin:0 0 6px!important;color:var(--nav)!important}
.auth-card p{color:var(--muted)!important;font-size:13px!important}
.auth-card label{color:#d1d5db!important;font-size:12px!important;font-weight:700!important}
.auth-card input:not([type=checkbox]):not([type=radio]),.auth-card select{background:#1b1b1f!important;color:#ffffff!important;border:1px solid #2f2f36!important;border-radius:12px!important;padding:12px 14px!important;font-size:14px!important;outline:none}
.auth-card input:focus,.auth-card select:focus{border-color:var(--accent)!important;box-shadow:0 0 0 3px rgba(33,150,211,.22)!important}
.auth-card input::placeholder{color:#6b7280}
.auth-card button:where(:not([style*="transparent"]):not([style*="background: none"])){border:0!important;border-radius:14px!important;color:#fff!important;font-weight:800!important;box-shadow:0 3px 0 rgba(0,0,0,.18),0 8px 16px rgba(15,23,42,.18)!important}
.auth-card button[style*="rgb(30, 41, 59)"]{background-color:var(--nav)!important}
.auth-card button:where(:not([style*="transparent"])):active{transform:translateY(3px)!important;box-shadow:0 0 0 rgba(0,0,0,.18)!important}
.loading-screen{flex-direction:column!important;gap:22px;color:#cfe6f3!important}
.loading-screen::before{content:'';width:60px;height:60px;border-radius:50%;border:5px solid rgba(255,255,255,.15);border-top-color:#38bdf8;animation:spin 1s linear infinite;position:relative;z-index:1}
.loading-screen>*{position:relative;z-index:1}
@keyframes spin{to{transform:rotate(360deg)}}
`;

const FILLED_ICON_PATHS: Record<string, string> = {
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  diamond: 'M19 3H5L2 9l10 12L22 9l-3-6zM9.62 8l1.5-3h1.76l1.5 3H9.62zM11 10v6.68L5.44 10H11zm2 0h5.56L13 16.68V10zm6.26-2h-2.65l-1.5-3h2.65l1.5 3zM6.24 5h2.65l-1.5 3H4.74l1.5-3z',
  crown: 'M5 16L3 7l5.5 5L12 4l3.5 8L21 7l-2 9H5zm14 3H5v-1h14v1z',
  mail: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  request: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  userplus: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  users: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  account: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z',
  tune: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
  mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
  add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  smile: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z',
};

const NAME_DECORATIONS: { key: string; label: string }[] = [
  { key: 'normal', label: 'لون فقط — بدون زخرفة 🎨' }, { key: 'glowing', label: 'ذهبي متوهج 🌟' }, { key: 'gold', label: 'ذهبي ملكي 👑' }, { key: 'icy', label: 'جليدي يلمع 🧊' },
  { key: 'silver', label: 'فضي متلألئ ✨' }, { key: 'neon', label: 'نيون أخضر 💚' }, { key: 'electric', label: 'كهربائي ⚡' }, { key: 'fire', label: 'ناري متحرك 🔥' },
  { key: 'rainbow', label: 'قوس قزح 🌈' }, { key: 'aurora', label: 'الشفق القطبي 🌌' }, { key: 'plasma', label: 'بلازما 💜' }, { key: 'diamond', label: 'ألماس لامع 💎' },
  { key: 'ocean', label: 'محيطي 🌊' }, { key: 'pink', label: 'وردي نابض 💗' }, { key: 'violet', label: 'بنفسجي متوهج 💜' }, { key: 'emerald', label: 'زمردي 💚' },
  { key: 'mint', label: 'نعناعي 🍃' }, { key: 'copper', label: 'نحاسي 🟠' }, { key: 'pulse', label: 'نبض حسب اللون 💓' }, { key: 'shadow', label: 'ظل بارز 🌑' },
  { key: 'bold', label: 'عريض قوي 💪' }, { key: 'outline', label: 'محدد الحواف ✍️' }, { key: 'soft', label: 'توهج ناعم ✨' }, { key: 'ruby', label: 'ياقوتي ❤️' },
  { key: 'sparkle', label: 'لمعان متحرك ✨' }, { key: 'lava', label: 'حمم بركانية 🌋' }, { key: 'galaxy', label: 'مجرة 🌠' }, { key: 'sunset', label: 'غروب 🌇' },
  { key: 'cyber', label: 'سايبر جليتش 🤖' }, { key: 'hologram', label: 'هولوجرام 🔮' }, { key: 'chrome', label: 'كروم معدني 🪞' }, { key: 'candy', label: 'حلوى 🍭' },
  { key: 'toxic', label: 'سام متوهج ☢️' }, { key: 'ghost', label: 'شبح 👻' }, { key: 'blood', label: 'دموي 🩸' }, { key: 'royal', label: 'ملكي أزرق وذهبي 🏰' },
  { key: 'frost', label: 'صقيع ❄️' }, { key: 'storm', label: 'عاصفة ⛈️' }, { key: 'ember', label: 'جمر مشتعل 🔥' }, { key: 'retro', label: 'ريترو 3D 🕹️' },
  { key: 'wave', label: 'يتمايل 🎐' }, { key: 'bounce', label: 'يقفز 🏀' }, { key: 'hue', label: 'يغيّر ألوانه 🎨' }, { key: 'duo', label: 'ثنائي اللون 🖤' },
  { key: 'sakura', label: 'ساكورا 🌸' }, { key: 'midnight', label: 'منتصف الليل 🌙' }, { key: 'solar', label: 'شمسي ☀️' }, { key: 'rosegold', label: 'روز جولد 🌹' },
  { key: 'titanium', label: 'تيتانيوم 🔩' }, { key: 'vapor', label: 'فيبورويف 🌴' }, { key: 'jade', label: 'يشم 🟢' }, { key: 'amethyst', label: 'جمشت 🔮' },
  { key: 'laser', label: 'ليزر 🔴' },
  { key: 'neonsign', label: 'لافتة نيون 🪧' }, { key: 'outlineglow', label: 'إطار مضيء 💠' }, { key: 'luxe', label: 'فاخر متباعد 🥂' }, { key: 'arcade', label: 'أركيد 🎮' },
  { key: 'matrix', label: 'ماتريكس 🟩' }, { key: 'split', label: 'نصفين 🌓' }, { key: 'pearl', label: 'لؤلؤ 🦪' }, { key: 'prism', label: 'منشور ضوئي 🔺' },
  { key: 'breathe', label: 'يتنفس 🫧' }, { key: 'wavyline', label: 'خط متموج 〰️' }, { key: 'twinkle', label: 'نجم يتلألأ ⭐' }, { key: 'oilslick', label: 'زيت قزحي 🛢️' },
  { key: 'dragon', label: 'تنين 🐉' }, { key: 'blackgold', label: 'أسود وذهبي 🖤' }, { key: 'flip', label: 'يدور 🔄' },
];

const hslToHex = (h: number, sat: number, light: number) => {
  const sN = sat / 100, lN = light / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sN * Math.min(lN, 1 - lN);
  const f = (n: number) => lN - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(255 * x).toString(16).padStart(2, '0');
  return '#' + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
};

// Full palette: 24 hues x 5 lightness levels + greys/browns (any other colour is available from the free colour picker).
const NAME_COLOR_PALETTE: string[] = (() => {
  const list: string[] = [];
  [22, 36, 50, 64, 80].forEach(l => { for (let h = 0; h < 360; h += 15) list.push(hslToHex(h, 88, l)); });
  ['#000000', '#1f2937', '#374151', '#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#ffffff', '#7c2d12', '#78350f'].forEach(c => list.push(c));
  return list;
})();

const ANIMATED_EMOJI_LIST = ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','😉','😊','😇','🥰','😍','🤩','😘','😋','😜','🤪','🤗','🤔','😎','🥳','😭','😢','😡','🤬','😱','🥵','🥶','😴','🤮','🤡','👻','💀','👽','🤖','💩','🔥','❤️','💔','💕','💯','👍','👏','🙏','💪','🎉','🎂','⭐','✨','🌹','👑','💋','👀','🙈'];

// Animated Noto emoji (GIF). If an image can't load, the plain emoji is shown with a CSS animation instead.
const animatedEmojiUrl = (ch: string) => 'https://fonts.gstatic.com/s/e/notoemoji/latest/' + Array.from(ch).map(c => (c.codePointAt(0) as number).toString(16)).join('_') + '/512.gif';

const AnimatedEmoji = ({ char }: { char: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="animated-emoji" style={{ display: 'inline-block', fontSize: '20px', lineHeight: 1, verticalAlign: 'middle' }}>{char}</span>;
  return <img src={animatedEmojiUrl(char)} alt={char} loading="lazy" onError={() => setFailed(true)} style={{ width: '22px', height: '22px', verticalAlign: 'middle', display: 'inline-block' }} />;
};

// Turns ":😂:" tokens into animated emoji and shows @mentions as the person's name only, highlighted in yellow.
// أداء: ترتيب الأسماء كان يتم لكل رسالة في كل إعادة رسم. الآن يُحسب مرة واحدة لكل مصفوفة أسماء.
let __namesCacheSrc: string[] | null = null;
let __namesCacheOut: string[] = [];
const getSortedNames = (known: string[]): string[] => {
  if (known === __namesCacheSrc) return __namesCacheOut;
  __namesCacheSrc = known;
  __namesCacheOut = [...known].filter(Boolean).sort((x, y) => y.length - x.length);
  return __namesCacheOut;
};
// أداء: إن لم يتغير شيء في القائمة نُرجع نفس المصفوفة القديمة فلا تُعاد رسم الرسائل.
const keepSameList = (prev: any[], next: any[]): any[] => {
  if (prev === next) return prev;
  if (prev.length !== next.length) return next;
  for (let i = 0; i < prev.length; i++) {
    const a = prev[i], b = next[i];
    if (a === b) continue;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return next;
    const ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return next;
    for (const k of ka) { if (a[k] !== b[k]) return next; }
  }
  return prev;
};
const renderRichText = (nodes: (string | React.ReactNode)[], knownNames: string[] = []): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const re = /:((?:[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B50]\uFE0F?)):|@/gu;
  const names = getSortedNames(knownNames);
  const isBoundary = (ch: string | undefined) => !ch || /[\s.,!؟?:،;]/.test(ch);
  nodes.forEach((part, pi) => {
    if (typeof part !== 'string') { out.push(part); return; }
    let last = 0;
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(part)) !== null) {
      if (m[1]) {
        if (m.index > last) out.push(part.slice(last, m.index));
        out.push(<AnimatedEmoji key={'ae-' + pi + '-' + m.index} char={m[1]} />);
        last = re.lastIndex;
        continue;
      }
      const rest = part.slice(m.index + 1);
      let mention = names.find(n => rest.startsWith(n) && isBoundary(rest[n.length]));
      if (!mention) {
        const tok = rest.match(/^[^\s@:،,.!؟?]+/);
        mention = tok ? tok[0] : '';
      }
      if (!mention) continue;
      if (m.index > last) out.push(part.slice(last, m.index));
      out.push(<span key={'mn-' + pi + '-' + m.index} style={{ background: '#fde047', color: '#713f12', fontWeight: 700, padding: '0 5px', borderRadius: '4px', unicodeBidi: 'isolate' }}>{mention}</span>);
      last = m.index + 1 + mention.length;
      re.lastIndex = last;
    }
    if (last < part.length) out.push(part.slice(last));
  });
  return out;
};

const VideoIcon = ({ type, size = 20, stroke = 2.2 }: { type: string; size?: number; stroke?: number }) => {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  const filledPath = FILLED_ICON_PATHS[type];
  if (filledPath) return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={filledPath} /></svg>;
  if (type === 'menu') return <svg {...common}><path d="M3 6h18M3 12h18M3 18h18"/></svg>;
  if (type === 'diamond') return <svg {...common}><path d="M3 9l4-5h10l4 5-9 11L3 9z"/><path d="M3 9h18M7 4l5 5 5-5M8 9l4 11 4-11"/></svg>;
  if (type === 'crown') return <svg {...common}><path d="M3 7l4 4 5-7 5 7 4-4-2 11H5L3 7z"/><path d="M5 18h14"/></svg>;
  if (type === 'mail') return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/></svg>;
  if (type === 'request') return <svg {...common}><circle cx="9" cy="8" r="3"/><path d="M3 19c.5-3.2 2.5-5 6-5s5.5 1.8 6 5M17 7v6M14 10h6"/></svg>;
  if (type === 'bell') return <svg {...common}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>;
  if (type === 'settings') return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.6v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1A1.7 1.7 0 0 0 8 15a1.7 1.7 0 0 0-1.5-1H6v-2.6h.5A1.7 1.7 0 0 0 8 10a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2H15v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1z"/></svg>;
  if (type === 'join') return <svg {...common}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/></svg>;
  if (type === 'home') return <svg {...common}><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></svg>;
  if (type === 'users') return <svg {...common}><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-4 2.5-6 6-6s5.5 2 6 6M14 15c3-.3 5 1.2 6 4"/></svg>;
  if (type === 'userplus') return <svg {...common}><circle cx="8" cy="8" r="3"/><path d="M2.5 20c.5-4 2.3-6 5.5-6s5 2 5.5 6M18 7v6M15 10h6"/></svg>;
  return null;
};

// ===== أيقونات الرتب الموحّدة: تظهر بنفس الشكل في الشات والمتصلين والأصدقاء والملف الشخصي =====
const RANK_STAR_PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
const RankIcon = ({ rank, size = 20 }: { rank: string; size?: number }) => {
  if (rank === 'Site Owner' || rank === 'Owner') return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }} aria-label="كأس">
      <path d="M7 5H4.2c0 3.3 1.5 5.3 3.9 5.7" fill="none" stroke="#e8a900" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M17 5h2.8c0 3.3-1.5 5.3-3.9 5.7" fill="none" stroke="#e8a900" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M6.5 2.8h11v6.4c0 3.1-2.4 5.4-5.5 5.4s-5.5-2.3-5.5-5.4z" fill="#fbbf24" />
      <path d="M8.3 4.1h2.1v5.6c0 1.3.7 2.4 1.6 3-2.2-.3-3.7-1.7-3.7-3.7z" fill="#fde68a" />
      <rect x="10.7" y="14.4" width="2.6" height="3.4" fill="#e8a900" />
      <rect x="7.3" y="17.6" width="9.4" height="3.4" rx="1.1" fill="#b45309" />
      <rect x="8.4" y="17.6" width="7.2" height="1.4" rx=".7" fill="#d97706" />
    </svg>
  );
  if (rank === 'Premium') return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }} aria-label="Premium">
      <circle cx="12" cy="9" r="6" fill="none" stroke="#facc15" strokeWidth="3.2" />
      <circle cx="12" cy="9" r="1.9" fill="#facc15" />
      <path d="M8.2 14.2L6 21.5l6-2.6 6 2.6-2.2-7.3" fill="#facc15" />
    </svg>
  );
  if (rank === 'Super Admin') return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0, filter: 'drop-shadow(0 0 3px rgba(255,200,40,.85))' }} aria-label="Super Admin">
      <path d={RANK_STAR_PATH} fill="#ffc928" stroke="#fff3b0" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
  if (rank === 'Admin') return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0, opacity: .85 }} aria-label="Admin">
      <path d={RANK_STAR_PATH} fill="#a1a1aa" stroke="#e4e4e7" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
  return null;
};
const VerifiedCheck = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }} aria-label="موثّق">
    <circle cx="12" cy="12" r="11" fill="#22c55e" />
    <path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
// في الشات والمتصلين والأصدقاء تظهر أيقونة الرتبة فقط؛ علامة التوثيق الخضراء تظهر في الملف الشخصي فقط.
const RankBadge = ({ rank, size = 20 }: { rank: string; size?: number }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, verticalAlign: 'middle' }}>
    <RankIcon rank={rank} size={size} />
  </span>
);

// ===== مكوّنات نافذة الملف الشخصي / الخيارات (قائمة منسدلة + مفتاح تشغيل) =====
const SettingsSwitch = ({ checked, onChange }: { checked: boolean; onChange: (c: boolean) => void }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    style={{ position: 'relative', width: 44, height: 24, borderRadius: 12, border: 0, padding: 0, cursor: 'pointer', background: checked ? '#06a9d9' : '#e4e4e4', flexShrink: 0, transition: 'background .2s', boxShadow: checked ? 'none' : 'inset 0 1px 2px rgba(0,0,0,.08)' }}
  >
    <span style={{ position: 'absolute', top: 3, left: checked ? 3 : 23, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.3)', transition: 'left .2s' }} />
  </button>
);

const SettingsSelect = ({ value, options, onChange, renderLeading }: { value: string; options: string[]; onChange: (v: string) => void; renderLeading?: (o: string) => React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', height: 38, border: 0, borderRadius: 11, background: '#f3f3f3', display: 'flex', alignItems: 'center', gap: 8, padding: '0 11px', cursor: 'pointer', fontFamily: 'inherit', direction: 'rtl', color: '#222', fontSize: 13 }}
      >
        {renderLeading ? renderLeading(value) : null}
        <span style={{ flex: 1, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
        <svg width="15" height="15" viewBox="0 0 24 24" style={{ transform: open ? 'rotate(180deg)' : 'none', flexShrink: 0, transition: 'transform .15s' }}><path d="M6 9l6 6 6-6" fill="none" stroke="#777" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 30 }} />
          <div style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, minWidth: '100%', width: 'max-content', maxWidth: '78vw', maxHeight: 260, overflowY: 'auto', background: '#fff', borderRadius: 12, boxShadow: '0 6px 22px rgba(0,0,0,.22)', zIndex: 31, padding: 4, direction: 'rtl' }}>
            {options.map(o => (
              <button
                key={o}
                type="button"
                onClick={() => { onChange(o); setOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 11px', border: 0, borderRadius: 9, background: o === value ? '#e0f2fb' : 'transparent', color: o === value ? '#0aa9d4' : '#222', fontSize: 13, textAlign: 'right', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {renderLeading ? renderLeading(o) : null}
                <span>{o}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(true);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const applyNameColor = (hex: string) => { setNameColor(hex); void saveSettingToFirebase('nameColor', hex); };
  const applyProfileBg = (value: string) => { setProfileBgColor(value); void saveSettingToFirebase('profileBgColor', value); };
  const buildGradient = (c1: string, c2: string, angle: string | number) => `linear-gradient(${angle}deg, ${c1}, ${c2})`;
  const mentionUser = (name: string) => {
    const clean = String(name || '').trim();
    if (!clean) return;
    setInputText(prev => (prev && !prev.endsWith(' ') ? prev + ' ' : prev) + '@' + clean + ' ');
    setTimeout(() => chatInputRef.current?.focus(), 0);
  };
  const radioRef = useRef<HTMLAudioElement | null>(null);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const toggleRadio = () => {
    if (!RADIO_STREAM_URL) return;
    if (!radioRef.current) {
      radioRef.current = new Audio(RADIO_STREAM_URL);
      radioRef.current.onended = () => setRadioPlaying(false);
    }
    if (radioPlaying) {
      radioRef.current.pause();
      setRadioPlaying(false);
    } else {
      radioRef.current.play().then(() => setRadioPlaying(true)).catch(() => setRadioPlaying(false));
    }
  };
  const [authMode, setAuthMode] = useState<'menu' | 'register' | 'login' | 'guest' | 'forgot'>('menu');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('الأردن');
  const [selectedGender, setSelectedGender] = useState('ذكر');
  const [selectedAge, setSelectedAge] = useState('عدم إظهار');
  // مراجع تحمل آخر قيمة مختارة (مستمع تسجيل الدخول لا يُعاد تسجيله عند تغيير الاختيار).
  const selectedCountryRef = useRef(selectedCountry);
  const selectedGenderRef = useRef(selectedGender);
  const selectedAgeRef = useRef(selectedAge);
  selectedCountryRef.current = selectedCountry;
  selectedGenderRef.current = selectedGender;
  selectedAgeRef.current = selectedAge;
  const [guestName, setGuestName] = useState(() => localStorage.getItem('gat_guest_name') || '');
  
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [currentView, setCurrentView] = useState<'rooms' | 'chat'>(() => {
    return localStorage.getItem('gat_current_room_id') ? 'chat' : 'rooms';
  });
  
  const [selectedRoom, setSelectedRoom] = useState<{ id: string; name: string; flag?: string } | null>(() => {
    const savedId = localStorage.getItem('gat_current_room_id');
    const savedName = localStorage.getItem('gat_current_room_name');
    const savedFlag = localStorage.getItem('gat_current_room_flag');
    if (savedId && savedName) {
      return { id: savedId, name: savedName, flag: savedFlag || '💬' };
    }
    return null;
  });

  const [rooms, setRooms] = useState<Array<{ id: string; name: string; flag: string }>>([]);
  const [roomCounts, setRoomCounts] = useState<{ [roomId: string]: number }>({});
  const roomsCursorRef = useRef<any>(null);
  const [hasMoreRooms, setHasMoreRooms] = useState(false);
  const [loadingMoreRooms, setLoadingMoreRooms] = useState(false);
  
  const [messages, setMessages] = useState<any[]>([]);
  // إخفاء رسالة انضمام أصحاب الرتب بعد 30 ثانية
  const JOIN_VISIBLE_MS = 30000;
  const [joinTick, setJoinTick] = useState(0);
  // الخروج من الموقع بزر الرجوع يحتاج ضغطتين متتاليتين
  const [exitToast, setExitToast] = useState(false);
  useEffect(() => {
    let last = 0;
    let leaving = false;
    let timer: any = null;
    try { window.history.pushState({ gatExitGuard: true }, '', window.location.href); } catch (e) { /* ignore */ }
    const onPop = () => {
      if (leaving) return;
      const now = Date.now();
      if (now - last < 2000) {
        leaving = true;
        window.removeEventListener('popstate', onPop);
        window.history.back();
        return;
      }
      last = now;
      try { window.history.pushState({ gatExitGuard: true }, '', window.location.href); } catch (e) { /* ignore */ }
      setExitToast(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setExitToast(false), 2000);
    };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); if (timer) clearTimeout(timer); };
  }, []);
  useEffect(() => {
    const now = Date.now();
    let next = Infinity;
    messages.forEach((m: any) => {
      if (m.userId === 'system' && typeof m.text === 'string' && m.text.includes('تم الانضمام')) {
        const t = m.createdAt?.toMillis ? m.createdAt.toMillis() : now;
        const left = t + JOIN_VISIBLE_MS - now;
        if (left > 0) next = Math.min(next, left);
      }
    });
    if (next === Infinity) return;
    const id = window.setTimeout(() => setJoinTick(v => v + 1), next + 100);
    return () => window.clearTimeout(id);
  }, [messages, joinTick]);
  const roomOlderMessagesRef = useRef<Record<string, any[]>>({});
  const roomFirstDocRef = useRef<Record<string, any>>({});
  const [hasMoreRoomMessages, setHasMoreRoomMessages] = useState(false);
  const [loadingMoreRoomMessages, setLoadingMoreRoomMessages] = useState(false);
  const [inputText, setInputText] = useState('');
  const [onlineUsersList, setOnlineUsersList] = useState<Array<any>>([]);
  const [liveUserProfiles, setLiveUserProfiles] = useState<Record<string, any>>({});
  const liveProfilesRef = useRef<Record<string, any>>({});
  const mentionNamesCacheRef = useRef<{ src: any; names: string[] }>({ src: null, names: [] });
  const getMentionNames = (): string[] => {
    if (mentionNamesCacheRef.current.src !== liveUserProfiles) {
      mentionNamesCacheRef.current = { src: liveUserProfiles, names: Object.values(liveUserProfiles || {}).map((pr: any) => String((pr && (pr.displayName || pr.userName || pr.name)) || '').trim()).filter(Boolean) };
    }
    return mentionNamesCacheRef.current.names;
  };
  const [currentClockTime, setCurrentClockTime] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  // Keep the displayed time current while a user is online; offline users retain their exit time.
  useEffect(() => {
    const updateClock = () => setCurrentClockTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    updateClock();
    const clockTimer = window.setInterval(updateClock, 20000);
    return () => window.clearInterval(clockTimer);
  }, []);
  
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showMessagesModal, setShowMessagesModal] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showRoomsModal, setShowRoomsModal] = useState(false);
  const [roomsSearchOpen, setRoomsSearchOpen] = useState(false);
  const [presenceMap, setPresenceMap] = useState<Record<string, any>>({});
  const [friendsTick, setFriendsTick] = useState(0);
  const [profilePresence, setProfilePresence] = useState<any>(null);
  const [profileLinkCopied, setProfileLinkCopied] = useState(false);
  const profileNumberAssigningRef = useRef(false);
  const profileHashOpenedRef = useRef('');
  const [roomsSearchQuery, setRoomsSearchQuery] = useState('');
  const [showMainMenu, setShowMainMenu] = useState(false);
  const [showTopSearch, setShowTopSearch] = useState(false);
  const [showWallModal, setShowWallModal] = useState(false);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [vipRevokeTarget, setVipRevokeTarget] = useState<any>(null);
  const [wallPosts, setWallPosts] = useState<any[]>([]);
  const [wallInput, setWallInput] = useState('');
  const [wallCommentInputs, setWallCommentInputs] = useState<Record<string,string>>({});
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [newsInput, setNewsInput] = useState('');
  const [newsCommentInputs, setNewsCommentInputs] = useState<Record<string,string>>({});
  const [newsImage, setNewsImage] = useState('');
  const [wallImage, setWallImage] = useState('');
  const [composeCommentsClosed, setComposeCommentsClosed] = useState(false);
  const [composeOptionsOpen, setComposeOptionsOpen] = useState(false);
  const [reactPickerFor, setReactPickerFor] = useState<string | null>(null);
  const [reactorsFor, setReactorsFor] = useState<string | null>(null);
  const [postMenuFor, setPostMenuFor] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [postSearchOpen, setPostSearchOpen] = useState(false);
  const [postSearchText, setPostSearchText] = useState('');
  const newsImageInputRef = useRef<HTMLInputElement | null>(null);
  const wallImageInputRef = useRef<HTMLInputElement | null>(null);
  const [rankedUsers, setRankedUsers] = useState<any[]>([]);
  const [pendingChatImage, setPendingChatImage] = useState<string | null>(null);
  const [pendingChatImageName, setPendingChatImageName] = useState('image.jpg');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingData, setRecordingData] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const chatImageInputRef = useRef<HTMLInputElement | null>(null);

  const [activePrivateChat, setActivePrivateChat] = useState<{ peerId: string; peerName: string; accessMode?: string } | null>(null);
  const [showPrivateChatMenu, setShowPrivateChatMenu] = useState(false);
  const [privateFullScreen, setPrivateFullScreen] = useState(false);
  const [showPrivateListMenu, setShowPrivateListMenu] = useState(false);
  const privateDeliveredKeysRef = useRef<Set<string>>(new Set());
  const [privateMessages, setPrivateMessages] = useState<Array<any>>([]);
  const privateOlderMessagesRef = useRef<Record<string, any[]>>({});
  const privateFirstDocRef = useRef<Record<string, any>>({});
  const [hasMorePrivateMessages, setHasMorePrivateMessages] = useState(false);
  const [loadingMorePrivateMessages, setLoadingMorePrivateMessages] = useState(false);
  const [hasMorePrivateConversations, setHasMorePrivateConversations] = useState(false);
  const [loadingMorePrivateConversations, setLoadingMorePrivateConversations] = useState(false);
  const privateConversationsCursorRef = useRef<any>(null);
  const [privateInputText, setPrivateInputText] = useState('');
  const [privateRecording, setPrivateRecording] = useState(false);
  const [privateRecordingData, setPrivateRecordingData] = useState<string | null>(null);
  const [privateRecordingSeconds, setPrivateRecordingSeconds] = useState(0);
  const privateMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const privateVoiceChunksRef = useRef<Blob[]>([]);
  const privateRecordingTimerRef = useRef<number | null>(null);
  const privateImageInputRef = useRef<HTMLInputElement | null>(null);
  const [privateConversations, setPrivateConversations] = useState<Array<any>>([]);

  const [pendingRequests, setPendingRequests] = useState<Array<any>>([]);
  const [notificationsList, setNotificationsList] = useState<Array<any>>([]);
  const [hasMoreNotifications, setHasMoreNotifications] = useState(false);
  const [loadingMoreNotifications, setLoadingMoreNotifications] = useState(false);
  const notificationsCursorRef = useRef<any>(null);
  const [friendsList, setFriendsList] = useState<Array<any>>([]);
  const [hasMoreFriends, setHasMoreFriends] = useState(false);
  const [loadingMoreFriends, setLoadingMoreFriends] = useState(false);
  const friendsCursorRef = useRef<any>(null);
  const [friendsSearchQuery, setFriendsSearchQuery] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'info' | 'friends' | 'ignore' | 'options' | 'more' | 'look' | 'edit'>('info');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const [selectedProfileUser, setSelectedProfileUser] = useState<any | null>(null);
  const [settingsDropdownTop, setSettingsDropdownTop] = useState<number | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [userTapMenu, setUserTapMenu] = useState<{ rowTop: number; rowBottom: number; left: number; u: any; before?: () => void } | null>(null);
  const [profileModalTab, setProfileModalTab] = useState<'info' | 'gift'>('info');
  const [giftAmount, setGiftAmount] = useState('0');
  const [giftBusy, setGiftBusy] = useState(false);
  const typingRemainderRef = useRef(0);
  useEffect(() => { setProfileModalTab('info'); setGiftAmount('0'); }, [selectedProfileUser?.userId]);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showProfileFlagMenu, setShowProfileFlagMenu] = useState(false);
  const [profileFlagMenuPosition, setProfileFlagMenuPosition] = useState({ x: 58, y: 130 });
  const profileFlagDragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const [showKickDurationModal, setShowKickDurationModal] = useState(false);
  const [showRevokeRoleConfirm, setShowRevokeRoleConfirm] = useState(false);
  const [editingUserName, setEditingUserName] = useState('');
  const [isEditingNameActive, setIsEditingNameActive] = useState(false);

  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomFlag, setNewRoomFlag] = useState('💬');

  const [profileGender, setProfileGender] = useState('ذكر');
  const [profileAge, setProfileAge] = useState('عدم إظهار');
  const [profileRelationship, setProfileRelationship] = useState('عدم إظهار');
  const [profileCountry, setProfileCountry] = useState('الأردن');
  const [profileBio, setProfileBio] = useState('');

  // إعدادات الخصوصية والتفضيلات لكل مستخدم — تُحفظ في Firebase وتُطبّق فعليًا.
  const [privateChatSetting, setPrivateChatSetting] = useState('تشغيل');
  const [privateImagesSetting, setPrivateImagesSetting] = useState('الجميع');
  const [friendRequestsSetting, setFriendRequestsSetting] = useState('تشغيل');
  const [talkRequestsSetting, setTalkRequestsSetting] = useState('تشغيل');
  const [friendsVisibilitySetting, setFriendsVisibilitySetting] = useState('الجميع');
  const [pointsVisibilitySetting, setPointsVisibilitySetting] = useState('الجميع');
  const [joinMessagesSetting, setJoinMessagesSetting] = useState('تشغيل');
  const [soundSetting, setSoundSetting] = useState('صامت');
  const [themeSetting, setThemeSetting] = useState('الثيم الافتراضي');
  const [autoOpenUnreadSetting, setAutoOpenUnreadSetting] = useState('إيقاف');
  const [chatLanguageSetting, setChatLanguageSetting] = useState('Arabic');
  const [timezoneSetting, setTimezoneSetting] = useState('Asia/Amman');
  const [muteUnwantedSetting, setMuteUnwantedSetting] = useState('إيقاف');
  const [chatSoundsSetting, setChatSoundsSetting] = useState('إيقاف');
  const [privateSoundsSetting, setPrivateSoundsSetting] = useState('إيقاف');
  const [notifSoundsSetting, setNotifSoundsSetting] = useState('إيقاف');
  const [mentionSoundSetting, setMentionSoundSetting] = useState('إيقاف');
  const [profileStatus, setProfileStatus] = useState('');
  const [editingStatus, setEditingStatus] = useState(false);
  const [moreAction, setMoreAction] = useState<null | 'email' | 'password' | 'delete'>(null);
  const [acctNewEmail, setAcctNewEmail] = useState('');
  const [acctCurPass, setAcctCurPass] = useState('');
  const [acctNewPass, setAcctNewPass] = useState('');
  const [acctNewPass2, setAcctNewPass2] = useState('');
  const [acctBusy, setAcctBusy] = useState(false);
  const [acctErr, setAcctErr] = useState('');
  const [acctMsg, setAcctMsg] = useState('');
  const [currentFlag, setCurrentFlag] = useState('🇯🇴');
  const [nameColor, setNameColor] = useState('#2563eb');
  const [nameStyle, setNameStyle] = useState('normal'); 
  const [profileBgColor, setProfileBgColor] = useState('#ffffff'); 
  const [bgGradA, setBgGradA] = useState('#8e2de2');
  const [bgGradB, setBgGradB] = useState('#4a00e0');
  const [bgGradAngle, setBgGradAngle] = useState('135');
  const [currentUserRole, setCurrentUserRole] = useState<string>('Member');
  const [userJoinedDate, setUserJoinedDate] = useState<string>('');

  const [profileAvatar, setProfileAvatar] = useState<string>('');
  const [profileCover, setProfileCover] = useState<string>('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const [profileSong, setProfileSong] = useState<string>('');
  const [isSongPlaying, setIsSongPlaying] = useState(false);

  const [userKickedUntil, setUserKickedUntil] = useState<number | null>(null);
  const [kickTimeLeft, setKickTimeLeft] = useState<number>(0);

  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [ytOpenTick, setYtOpenTick] = useState(0);
  const openYouTube = (embedUrl: string) => { setActiveVideoUrl(embedUrl); setYtOpenTick(t => t + 1); };
  const [isVideoMinimized, setIsVideoMinimized] = useState(false);
  const [videoPos, setVideoPos] = useState({ x: 20, y: 100 });
  const isDraggingVideo = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const songInputRef = useRef<HTMLInputElement | null>(null);
  const profileAudioRef = useRef<HTMLAudioElement | null>(null);

  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const privateChatBottomRef = useRef<HTMLDivElement | null>(null);

  const normalizeRole = (role: any): string => {
    const value = String(role || '').trim().toLowerCase();
    if (value === 'site owner' || value === 'site_owner' || value === 'siteowner') return 'Site Owner';
    if (value === 'owner' || value === 'Owner') return 'Owner';
    if (value === 'admin') return 'Admin';
    if (value === 'super admin' || value === 'super_admin' || value === 'superadmin') return 'Super Admin';
    if (value === 'premium') return 'Premium';
    if (value === 'guest') return 'Guest';
    return 'Member';
  };

  const rolePermissions: Record<string, string[]> = {
    'Site Owner': ['manage_users', 'edit_avatar', 'edit_cover', 'add_song', 'custom_profile', 'kick', 'manage_roles', 'manage_admins', 'manage_rooms'],
    Owner: ['manage_users', 'edit_avatar', 'edit_cover', 'add_song', 'custom_profile', 'kick'],
    Admin: ['manage_users', 'edit_avatar', 'edit_cover', 'add_song', 'custom_profile', 'kick'],
    'Super Admin': ['manage_users', 'edit_avatar', 'edit_cover', 'add_song', 'custom_profile', 'kick'],
    Premium: ['edit_avatar', 'edit_cover', 'add_song', 'custom_profile'],
    Member: ['edit_avatar'],
    Guest: []
  };

  const normalizedCurrentRole = normalizeRole(currentUserRole);
  const normalizedCurrentEmail = (user?.email || '').trim().toLowerCase();
  // صاحب الموقع الحقيقي يُحدد بالبريد الأساسي فقط، أما Owner فهي رتبة مستقلة.
  const isOwner = Boolean(
    user &&
    !user.isAnonymous &&
    normalizedCurrentEmail === ADMIN_EMAIL.trim().toLowerCase()
  );

  const isSiteOwnerProfile = (profileUser: any) =>
    String(profileUser?.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();

  // تغيير الاسم: متاح لصاحب الموقع وAdmin وSuper Admin وPremium (وOwner كما كان سابقاً).
  // يستطيع صاحب الرتبة تغيير اسمه أو اسم أي عضو، أما صاحب الموقع فلا يغيّر اسمه إلا هو.
  const RENAME_RANKS = ['Site Owner', 'Owner', 'Super Admin', 'Admin', 'Premium'];
  const canRenameProfileUser = (profileUser: any): boolean => {
    if (!user || user.isAnonymous || !profileUser) return false;
    if (isSiteOwnerProfile(profileUser)) return isOwner;
    const sameAccount = Boolean(
      profileUser.userId === user.uid ||
      (user.email && profileUser.email && String(user.email).trim().toLowerCase() === String(profileUser.email).trim().toLowerCase())
    );
    const viewerHasRank = isOwner || RENAME_RANKS.includes(normalizedCurrentRole);
    if (sameAccount) {
      const profileHasRank = RENAME_RANKS.includes(normalizeRole(profileUser.role || profileUser.rank || profileUser.userRole));
      return viewerHasRank || profileHasRank;
    }
    return viewerHasRank;
  };

  const isAdmin = Boolean(
    user &&
    !user.isAnonymous &&
    (
      isOwner ||
      normalizedCurrentRole === 'Admin' ||
      normalizedCurrentRole === 'Super Admin' ||
      normalizedCurrentRole === 'Owner'
    )
  );

  const isSuperAdmin = Boolean(
    user &&
    !user.isAnonymous &&
    normalizedCurrentRole === 'Super Admin'
  );

  // نشر الأخبار: صاحب الموقع وSuper Admin فقط.
  const canPostNews = Boolean(
    user &&
    !user.isAnonymous &&
    (isOwner || normalizedCurrentRole === 'Super Admin')
  );

  const hasRankForCustomization = Boolean(
    user &&
    !user.isAnonymous &&
    (
      isOwner ||
      isAdmin ||
      normalizedCurrentRole === 'Premium' ||
      ['Owner', 'Admin', 'Super Admin', 'Premium'].includes(normalizedCurrentRole)
    )
  );

  // ألوان الخلفية وزخرفة الاسم تظهر فقط للرتب المسموح لها بالتخصيص.
  const canDisplayProfileCustomization = (profileUser: any) => {
    const email = String(profileUser?.email || '').trim().toLowerCase();
    const role = normalizeRole(profileUser?.role);
    const isProfileOwner = email === ADMIN_EMAIL.trim().toLowerCase() || role === 'Owner';
    return isProfileOwner || ['Site Owner', 'Owner', 'Admin', 'Super Admin', 'Premium'].includes(role);
  };

  // لون الاسم فقط (بدون زخرفة أو خلفية) لغير أصحاب الرتب، إذا اختاروه بأنفسهم.
  const hasPlainNameColor = (profileUser: any) =>
    !canDisplayProfileCustomization(profileUser) && profileUser?.nameColorChosen === true && !!profileUser?.nameColor;

  const hasCurrentPermission = (permission: string) =>
    isOwner || (rolePermissions[normalizedCurrentRole] || []).includes(permission);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        const storedGuestName = localStorage.getItem('gat_guest_name') || guestName;
        const actualName = currentUser.isAnonymous 
          ? (currentUser.displayName || storedGuestName || 'زائر') 
          : (currentUser.displayName || currentUser.email?.split('@')[0] || 'عضو');

        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);
        const todayDate = new Date().toISOString().split('T')[0];

        const ownerEmail = ADMIN_EMAIL.trim().toLowerCase();
        const cleanEmail = (currentUser.email || '').trim().toLowerCase();

        let activeRole = currentUser.isAnonymous ? 'Guest' : 'Member';

        if (cleanEmail === ownerEmail) {
          activeRole = 'Site Owner';
        } else if (!currentUser.isAnonymous && cleanEmail) {
          try {
            const roleDoc = await getDoc(doc(db, 'roles_by_email', cleanEmail));
            if (roleDoc.exists() && roleDoc.data().role) {
              activeRole = normalizeRole(roleDoc.data().role);
            } else if (userSnap.exists() && userSnap.data().role) {
              activeRole = normalizeRole(userSnap.data().role);
            }
          } catch (error) {
            console.error(error);
          }
        }

        if (cleanEmail === ownerEmail) {
          activeRole = 'Site Owner';
        }

        setCurrentUserRole(activeRole);

        if (!userSnap.exists() || (!userSnap.data()?.role && !userSnap.data()?.displayName)) {
          await setDoc(userRef, {
            email: currentUser.email || '',
            displayName: actualName,
            role: activeRole,
            previousRole: 'Member',
            permissions: rolePermissions[normalizeRole(activeRole)] || [],
            flag: getCountryFlag(selectedCountryRef.current),
            country: selectedCountryRef.current,
            gender: currentUser.isAnonymous ? selectedGenderRef.current : 'غير محدد',
            age: currentUser.isAnonymous ? selectedAgeRef.current : 'عدم إظهار',
            relationship: 'عدم إظهار',
            bio: 'أهلاً بك في ملفي الشخصي.',
            privateChatSetting: 'تشغيل',
            privateImagesSetting: 'الجميع',
            friendRequestsSetting: 'تشغيل',
            talkRequestsSetting: 'تشغيل',
            friendsVisibilitySetting: 'الجميع',
            pointsVisibilitySetting: 'الجميع',
            joinMessagesSetting: 'تشغيل',
            soundSetting: 'صامت',
            themeSetting: 'الثيم الافتراضي',
            autoOpenUnreadSetting: 'إيقاف',
            chatLanguageSetting: 'Arabic',
            timezoneSetting: 'Asia/Amman',
            nameColor: '#2563eb',
            nameStyle: 'normal',
            profileBgColor: '#ffffff',
            points: 0,
            avatarUrl: currentUser.isAnonymous ? makeRandomAvatar() : '',
            coverUrl: '',
            profileSongUrl: '',
            joinedDate: todayDate,
            createdAt: new Date().toISOString()
          }, { merge: true });
          setUserJoinedDate(todayDate);
        } else {
          const data = userSnap.data();
          if (currentUser.isAnonymous && !data.avatarUrl) {
            const guestAvatar = makeRandomAvatar();
            await updateDoc(userRef, { avatarUrl: guestAvatar }).catch(() => {});
            setProfileAvatar(guestAvatar);
          }
          if (data.joinedDate) {
            setUserJoinedDate(data.joinedDate);
          } else {
            const realJoinDate = currentUser.metadata?.creationTime ? new Date(currentUser.metadata.creationTime).toISOString().split('T')[0] : todayDate;
            await updateDoc(userRef, { joinedDate: realJoinDate });
            setUserJoinedDate(realJoinDate);
          }
        }
      }
    });
    return () => unsubscribeAuth();
  }, [guestName]);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.kickedUntil && data.kickedUntil > Date.now()) {
          setUserKickedUntil(data.kickedUntil);
        } else {
          setUserKickedUntil(null);
        }
      }
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!userKickedUntil) return;
    const interval = setInterval(() => {
      const diff = userKickedUntil - Date.now();
      if (diff <= 0) {
        setUserKickedUntil(null);
        updateDoc(doc(db, 'users', user!.uid), { kickedUntil: 0 }).catch(() => {});
        clearInterval(interval);
      } else {
        setKickTimeLeft(Math.ceil(diff / 1000));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [userKickedUntil]);

  useEffect(() => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const ownerEmail = ADMIN_EMAIL.trim().toLowerCase();
    const cleanEmail = (user.email || '').trim().toLowerCase();

    const unsubscribeUser = onSnapshot(userRef, (docSnap) => {
      if (!docSnap.exists()) return;
      const data = docSnap.data();

      if (data.role && cleanEmail !== ownerEmail && !cleanEmail) {
        setCurrentUserRole(normalizeRole(data.role));
      }
      if (data.joinedDate) setUserJoinedDate(data.joinedDate);
      if (!data.profileNumber && !user.isAnonymous && !profileNumberAssigningRef.current) { profileNumberAssigningRef.current = true; void assignProfileNumber(user.uid); }
      if (data.gender) setProfileGender(data.gender);
      if (data.age) setProfileAge(data.age);
      if (data.relationship) setProfileRelationship(data.relationship);
      if (data.privateChatSetting) setPrivateChatSetting(data.privateChatSetting);
      if (data.privateImagesSetting) setPrivateImagesSetting(data.privateImagesSetting);
      if (data.friendRequestsSetting) setFriendRequestsSetting(data.friendRequestsSetting);
      if (data.talkRequestsSetting) setTalkRequestsSetting(data.talkRequestsSetting);
      if (data.friendsVisibilitySetting) setFriendsVisibilitySetting(data.friendsVisibilitySetting);
      if (data.pointsVisibilitySetting) setPointsVisibilitySetting(data.pointsVisibilitySetting);
      if (data.joinMessagesSetting) setJoinMessagesSetting(data.joinMessagesSetting);
      if (data.soundSetting) setSoundSetting(data.soundSetting);
      if (data.themeSetting) setThemeSetting(data.themeSetting);
      if (data.autoOpenUnreadSetting) setAutoOpenUnreadSetting(data.autoOpenUnreadSetting);
      if (data.chatLanguageSetting) setChatLanguageSetting(data.chatLanguageSetting);
      if (data.timezoneSetting) setTimezoneSetting(data.timezoneSetting);
      if (data.muteUnwantedSetting) setMuteUnwantedSetting(data.muteUnwantedSetting);
      if (data.chatSoundsSetting) setChatSoundsSetting(data.chatSoundsSetting);
      if (data.privateSoundsSetting) setPrivateSoundsSetting(data.privateSoundsSetting);
      if (data.notifSoundsSetting) setNotifSoundsSetting(data.notifSoundsSetting);
      if (data.mentionSoundSetting) setMentionSoundSetting(data.mentionSoundSetting);
      if (typeof data.profileStatus === 'string') setProfileStatus(data.profileStatus);
      if (data.country) {
        setProfileCountry(data.country);
        setCurrentFlag(getCountryFlag(data.country));
      }
      if (data.flag) setCurrentFlag(data.flag);
      if (data.bio) setProfileBio(data.bio);
      if (data.nameColor) setNameColor(data.nameColor);
      if (data.nameStyle) setNameStyle(data.nameStyle);
      if (data.profileBgColor) setProfileBgColor(data.profileBgColor);
      if (data.avatarUrl) setProfileAvatar(data.avatarUrl);
      if (data.coverUrl) setProfileCover(data.coverUrl);
      if (data.profileSongUrl !== undefined) setProfileSong(data.profileSongUrl || '');
    });

    let unsubscribeRole = () => {};

    if (!user.isAnonymous && user.email) {
      if (cleanEmail === ownerEmail) {
        setCurrentUserRole('Site Owner');
      }

      const roleRef = doc(db, 'roles_by_email', cleanEmail);
      unsubscribeRole = onSnapshot(
        roleRef,
        (roleSnap) => {
          if (cleanEmail === ownerEmail) {
            setCurrentUserRole('Site Owner');
            return;
          }

          if (roleSnap.exists() && roleSnap.data().role) {
            setCurrentUserRole(normalizeRole(roleSnap.data().role));
          }
        },
        (error) => {
          console.error(error);
        }
      );
    }

    return () => {
      unsubscribeUser();
      unsubscribeRole();
    };
  }, [user]);

  const updateLastSeenOnExit = async () => {
    if (!user) return;
    try {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const presenceRef = doc(db, 'room_presence', user.uid);
      const userRef = doc(db, 'users', user.uid);
      
      const rememberedRoom = selectedRoom ? { roomId: selectedRoom.id, roomName: selectedRoom.name } : {};
      const exitedAt = Date.now();
      await update(ref(rdb, `presence/${user.uid}`), { online: false, lastActive: 0, lastSeen: nowTime, lastSeenAt: exitedAt });
      await setDoc(presenceRef, { lastSeen: nowTime, lastSeenAt: exitedAt, lastActive: 0, online: false, ...rememberedRoom }, { merge: true });
      await setDoc(userRef, { lastSeen: nowTime, lastSeenAt: exitedAt, ...(selectedRoom ? { currentRoomId: selectedRoom.id, currentRoomName: selectedRoom.name } : {}) }, { merge: true });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!user) return;
    const handleBeforeUnload = () => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const presenceRef = doc(db, 'room_presence', user.uid);
      const userRef = doc(db, 'users', user.uid);
      const rememberedRoom = selectedRoom ? { roomId: selectedRoom.id, roomName: selectedRoom.name } : {};
      const exitedAt = Date.now();
      update(ref(rdb, `presence/${user.uid}`), { online: false, lastActive: 0, lastSeen: nowTime, lastSeenAt: exitedAt }).catch(() => {});
      setDoc(presenceRef, { lastSeen: nowTime, lastSeenAt: exitedAt, lastActive: 0, online: false, ...rememberedRoom }, { merge: true }).catch(() => {});
      setDoc(userRef, { lastSeen: nowTime, lastSeenAt: exitedAt, ...(selectedRoom ? { currentRoomId: selectedRoom.id, currentRoomName: selectedRoom.name } : {}) }, { merge: true }).catch(() => {});
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'private_chats'), orderBy('lastMessageTime', 'desc'), limit(20));
    return onSnapshot(q, (snapshot) => {
      privateConversationsCursorRef.current = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;
      setHasMorePrivateConversations(snapshot.docs.length === 20);
      setPrivateConversations(snapshot.docs.map(docSnap => ({ id: docSnap.id, ...(docSnap.data() as any) })));
      // وصول الرسائل: بمجرد أن يكون المستقبل متصلاً بالموقع تُعلَّم رسائله الجديدة كـ "تم الاستلام" (صحّان عاديتان عند المرسل).
      snapshot.docChanges().forEach(ch => {
        if (ch.type === 'removed') return;
        const d: any = ch.doc.data();
        const unread = Number(d.unreadCount || 0);
        if (unread <= 0) return;
        const key = `${ch.doc.id}_${d.lastMessageTime?.seconds || 0}_${unread}`;
        if (privateDeliveredKeysRef.current.has(key)) return;
        privateDeliveredKeysRef.current.add(key);
        void markPrivateDelivered(ch.doc.id, unread);
      });
    });
  }, [user]);

  const markPrivateDelivered = async (peerId: string, unread: number) => {
    if (!user || !peerId) return;
    try {
      const chatId = [user.uid, peerId].sort().join('_');
      const snap = await getDocs(query(collection(db, 'private_messages', chatId, 'messages'), orderBy('createdAt', 'asc'), limitToLast(Math.min(20, unread + 2))));
      let marked = 0;
      await Promise.all(snap.docs.map(async (m) => {
        const data: any = m.data();
        if (data.senderId === peerId && !data.deliveredToUid && !data.readByUid) {
          marked++;
          await updateDoc(m.ref, { deliveredToUid: user.uid }).catch(() => {});
        }
      }));
      if (marked > 0) {
        await updateDoc(doc(db, 'users', peerId, 'private_chats', user.uid), { lastStatus: 'delivered' }).catch(() => {});
      }
    } catch (e) { console.warn('markPrivateDelivered', e); }
  };

  const loadMorePrivateConversations = async () => {
    if (!user || !privateConversationsCursorRef.current || !hasMorePrivateConversations || loadingMorePrivateConversations) return;
    setLoadingMorePrivateConversations(true);
    try {
      const snap = await getDocs(query(collection(db, 'users', user.uid, 'private_chats'), orderBy('lastMessageTime', 'desc'), startAfter(privateConversationsCursorRef.current), limit(20)));
      privateConversationsCursorRef.current = snap.docs.length ? snap.docs[snap.docs.length - 1] : privateConversationsCursorRef.current;
      setPrivateConversations(prev => [...prev, ...snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))]);
      setHasMorePrivateConversations(snap.docs.length === 20);
    } finally { setLoadingMorePrivateConversations(false); }
  };

  useEffect(() => {
    if (!user || !activePrivateChat) return;
    const chatId = [user.uid, activePrivateChat.peerId].sort().join('_');
    const msgQuery = query(collection(db, 'private_messages', chatId, 'messages'), orderBy('createdAt', 'asc'), limitToLast(20));
    return onSnapshot(msgQuery, (snapshot) => {
      privateFirstDocRef.current[chatId] = snapshot.docs.length ? snapshot.docs[0] : null;
      setHasMorePrivateMessages(snapshot.docs.length === 20);
      const latest = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      // Mark messages from the other member as read while this private chat is open.
      let markedRead = 0;
      latest.forEach((m: any) => {
        if (m.senderId && m.senderId !== user.uid && m.readByUid !== user.uid) {
          markedRead++;
          updateDoc(doc(db, 'private_messages', chatId, 'messages', m.id), { readByUid: user.uid, deliveredToUid: user.uid }).catch(() => {});
        }
      });
      if (markedRead > 0) {
        updateDoc(doc(db, 'users', activePrivateChat.peerId, 'private_chats', user.uid), { lastStatus: 'read' }).catch(() => {});
      }
      const older = privateOlderMessagesRef.current[chatId] || [];
      const map = new Map<string, any>();
      older.forEach(m => map.set(m.id, m)); latest.forEach(m => map.set(m.id, m));
      setPrivateMessages(Array.from(map.values()).sort((a,b) => ((a.createdAt?.seconds||0)-(b.createdAt?.seconds||0))));
      setTimeout(() => privateChatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });
  }, [user, activePrivateChat]);

  const loadMorePrivateMessages = async () => {
    if (!user || !activePrivateChat || !hasMorePrivateMessages || loadingMorePrivateMessages) return;
    const chatId = [user.uid, activePrivateChat.peerId].sort().join('_');
    const firstDoc = privateFirstDocRef.current[chatId];
    if (!firstDoc) return;
    setLoadingMorePrivateMessages(true);
    try {
      const snap = await getDocs(query(collection(db, 'private_messages', chatId, 'messages'), orderBy('createdAt', 'asc'), endBefore(firstDoc), limitToLast(20)));
      const older = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      privateOlderMessagesRef.current[chatId] = [...older, ...(privateOlderMessagesRef.current[chatId] || [])];
      privateFirstDocRef.current[chatId] = snap.docs.length ? snap.docs[0] : firstDoc;
      setPrivateMessages(prev => { const map=new Map<string,any>(); [...older,...prev].forEach(m=>map.set(m.id,m)); return Array.from(map.values()); });
      setHasMorePrivateMessages(snap.docs.length === 20);
    } finally { setLoadingMorePrivateMessages(false); }
  };

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'friend_requests'),
      where('toUid', '==', user.uid),
      where('status', '==', 'pending')
    );
    return onSnapshot(q, (snapshot) => {
      const reqs = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as any)
      }));
      setPendingRequests(reqs);
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'), limit(20));
    return onSnapshot(q, (snapshot) => {
      notificationsCursorRef.current = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;
      setHasMoreNotifications(snapshot.docs.length === 20);
      setNotificationsList(snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    });
  }, [user]);

  const loadMoreNotifications = async () => {
    if (!user || !notificationsCursorRef.current || !hasMoreNotifications || loadingMoreNotifications) return;
    setLoadingMoreNotifications(true);
    try {
      const snap = await getDocs(query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'), startAfter(notificationsCursorRef.current), limit(20)));
      notificationsCursorRef.current = snap.docs.length ? snap.docs[snap.docs.length - 1] : notificationsCursorRef.current;
      setNotificationsList(prev => [...prev, ...snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))]);
      setHasMoreNotifications(snap.docs.length === 20);
    } finally { setLoadingMoreNotifications(false); }
  };

  const handleOpenNotifications = async () => {
    setShowNotificationsModal(true);
    if (!user || notificationsList.length === 0) return;
    try {
      const unreadNotes = notificationsList.filter(n => !n.isRead);
      for (const note of unreadNotes) {
        await updateDoc(doc(db, 'users', user.uid, 'notifications', note.id), { isRead: true });
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'friends'), limit(20));
    return onSnapshot(q, (snapshot) => {
      friendsCursorRef.current = snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null;
      setHasMoreFriends(snapshot.docs.length === 20);
      setFriendsList(snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    });
  }, [user]);

  const loadMoreFriends = async () => {
    if (!user || !friendsCursorRef.current || !hasMoreFriends || loadingMoreFriends) return;
    setLoadingMoreFriends(true);
    try {
      const snap = await getDocs(query(collection(db, 'users', user.uid, 'friends'), startAfter(friendsCursorRef.current), limit(20)));
      friendsCursorRef.current = snap.docs.length ? snap.docs[snap.docs.length - 1] : friendsCursorRef.current;
      setFriendsList(prev => [...prev, ...snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))]);
      setHasMoreFriends(snap.docs.length === 20);
    } finally { setLoadingMoreFriends(false); }
  };

  // ===== إدارة الحساب (تعديل البريد / تغيير الباسوورد / حذف العضوية) =====
  const reauthCurrentUser = async (pwd: string) => {
    const cu = auth.currentUser;
    if (!cu || !cu.email) throw new Error('no-email-user');
    if (!pwd) throw new Error('empty-password');
    await reauthenticateWithCredential(cu, EmailAuthProvider.credential(cu.email, pwd));
  };
  const accountErrorText = (e: any): string => {
    const code = String(e?.code || e?.message || '');
    if (code.includes('empty-password')) return 'أدخل كلمة المرور الحالية.';
    if (code.includes('wrong-password') || code.includes('invalid-credential') || code.includes('invalid-login')) return 'كلمة المرور الحالية غير صحيحة.';
    if (code.includes('weak-password')) return 'كلمة المرور الجديدة ضعيفة (6 أحرف على الأقل).';
    if (code.includes('invalid-email')) return 'البريد الإلكتروني غير صالح.';
    if (code.includes('email-already-in-use')) return 'هذا البريد مستخدم لحساب آخر.';
    if (code.includes('too-many-requests')) return 'محاولات كثيرة، حاول لاحقاً.';
    if (code.includes('requires-recent-login')) return 'سجّل الخروج ثم الدخول مجدداً وأعد المحاولة.';
    if (code.includes('no-email-user')) return 'هذه الميزة للحسابات المسجلة بالبريد فقط.';
    return 'تعذر تنفيذ العملية، حاول مرة أخرى.';
  };
  const handleChangeEmail = async () => {
    if (!auth.currentUser || acctBusy) return;
    setAcctErr(''); setAcctMsg('');
    if (isOwner) { setAcctErr('لا يمكن تغيير بريد صاحب الموقع من هنا.'); return; }
    const newMail = acctNewEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(newMail)) { setAcctErr('اكتب بريداً إلكترونياً صحيحاً.'); return; }
    setAcctBusy(true);
    try {
      await reauthCurrentUser(acctCurPass);
      await verifyBeforeUpdateEmail(auth.currentUser, newMail);
      setAcctMsg('تم إرسال رابط التأكيد إلى البريد الجديد. بعد تأكيده سجّل الدخول به.');
      setAcctCurPass('');
    } catch (e) { console.error(e); setAcctErr(accountErrorText(e)); }
    setAcctBusy(false);
  };
  const handleChangePassword = async () => {
    if (!auth.currentUser || acctBusy) return;
    setAcctErr(''); setAcctMsg('');
    if (acctNewPass.length < 6) { setAcctErr('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.'); return; }
    if (acctNewPass !== acctNewPass2) { setAcctErr('تأكيد كلمة المرور غير مطابق.'); return; }
    setAcctBusy(true);
    try {
      await reauthCurrentUser(acctCurPass);
      await updatePassword(auth.currentUser, acctNewPass);
      setAcctMsg('تم تغيير كلمة المرور بنجاح.');
      setAcctCurPass(''); setAcctNewPass(''); setAcctNewPass2('');
    } catch (e) { console.error(e); setAcctErr(accountErrorText(e)); }
    setAcctBusy(false);
  };
  const handleDeleteAccount = async () => {
    if (!auth.currentUser || !user || acctBusy) return;
    setAcctErr(''); setAcctMsg('');
    if (isOwner) { setAcctErr('لا يمكن حذف عضوية صاحب الموقع.'); return; }
    if (!window.confirm('هل أنت متأكد من حذف عضويتك نهائياً؟')) return;
    setAcctBusy(true);
    try {
      await reauthCurrentUser(acctCurPass);
      const uid = user.uid;
      try { await deleteDoc(doc(db, 'users', uid)); } catch (e) { console.warn(e); }
      try { await deleteDoc(doc(db, 'room_presence', uid)); } catch (e) { console.warn(e); }
      try { await set(ref(rdb, `presence/${uid}`), null); } catch (e) { console.warn(e); }
      await deleteUser(auth.currentUser);
      localStorage.clear();
      window.location.reload();
      return;
    } catch (e) { console.error(e); setAcctErr(accountErrorText(e)); }
    setAcctBusy(false);
  };

  const saveSettingToFirebase = async (field: string, value: any) => {
    if (!user) return;
    // Name colour, name decoration and profile background are only for Site Owner, Super Admin, Admin and Premium.
    if (['nameStyle', 'profileBgColor'].includes(field) && !hasRankForCustomization) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      const updateData: any = { [field]: value };
      if (field === 'nameColor') updateData.nameColorChosen = true;
      if (field === 'country') {
        const newFlag = getCountryFlag(value);
        setCurrentFlag(newFlag);
        updateData.flag = newFlag;
      }

      // اللون هو إعداد دائم للحساب: نحفظه في users أولاً، وليس داخل الرسالة نفسها فقط.
      // لذلك تبقى الرسائل القديمة مرتبطة باللون الحالي للمستخدم بعد تحديث الصفحة.
      await setDoc(userRef, updateData, { merge: true });

      if (field === 'nameColorChosen') {
        setLiveUserProfiles(prev => ({ ...prev, [user.uid]: { ...(prev[user.uid] || {}), userId: user.uid, nameColorChosen: value === true } }));
      }

      // حدّث نسخة الملف الحية فوراً حتى لا ننتظر إعادة تحميل قائمة المستخدمين.
      if (field === 'nameColor' || field === 'profileBgColor' || field === 'nameStyle') {
        setLiveUserProfiles(prev => ({
          ...prev,
          [user.uid]: { ...(prev[user.uid] || {}), userId: user.uid, [field]: value, ...(field === 'nameColor' ? { nameColorChosen: true } : {}) }
        }));

        // التحديث فوري في كل القوائم والرسائل المفتوحة، وليس فقط الرسائل الجديدة.
        // عند تغيير لون الاسم، نستبدل اللون القديم للمستخدم نفسه في كل مكان يعتمد على بياناته الحية.
        setMessages(prev => prev.map((m: any) =>
          (m.userId || m.uid || m.senderId || m.authorId || m.senderUid) === user.uid
            ? { ...m, [field]: value, ...(field === 'nameColor' ? { color: value, authorNameColor: value } : {}) }
            : m
        ));
        setOnlineUsersList(prev => prev.map((u: any) =>
          (u.id === user.uid || u.userId === user.uid) ? { ...u, [field]: value, ...(field === 'nameColor' ? { color: value, nameColorChosen: true } : {}) } : u
        ));
        setRankedUsers(prev => prev.map((u: any) =>
          (u.id === user.uid || u.userId === user.uid) ? { ...u, [field]: value, ...(field === 'nameColor' ? { color: value, nameColorChosen: true } : {}) } : u
        ));
        setNotificationsList(prev => prev.map((n: any) =>
          (n.userId || n.authorId || n.authorUid || n.uid) === user.uid && field === 'nameColor'
            ? { ...n, authorNameColor: value, nameColor: value, color: value }
            : n
        ));
        setSelectedProfileUser((prev: any) =>
          prev && prev.userId === user.uid
            ? { ...prev, [field]: value, ...(field === 'nameColor' ? { color: value, nameColorChosen: true } : {}) }
            : prev
        );
      }

      const presenceRef = doc(db, 'room_presence', user.uid);
      await setDoc(presenceRef, updateData, { merge: true });
    } catch (e) {
      console.error(e);
    }
  };

  const compressAndUploadImage = (file: File, maxWidth: number, maxHeight: number, callback: (base64: string) => void) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxWidth) { height *= maxWidth / width; width = maxWidth; }
        } else {
          if (height > maxHeight) { width *= maxHeight / height; height = maxHeight; }
        }
        canvas.width = Math.max(1, Math.round(width));
        canvas.height = Math.max(1, Math.round(height));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // صور الدردشة يجب أن تبقى صغيرة بما يكفي لحد Firestore (1 MiB للوثيقة).
        let quality = 0.62;
        let compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        while (compressedBase64.length > 700000 && quality > 0.25) {
          quality -= 0.07;
          compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        }
        callback(compressedBase64);
      };
    };
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'cover') => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const maxW = type === 'avatar' ? 350 : 800;
    const maxH = type === 'avatar' ? 350 : 400;

    compressAndUploadImage(file, maxW, maxH, async (base64) => {
      if (type === 'avatar') {
        setProfileAvatar(base64);
        setSelectedProfileUser((prev: any) => prev ? { ...prev, avatarUrl: base64 } : null);
        await saveSettingToFirebase('avatarUrl', base64);
      } else {
        setProfileCover(base64);
        setSelectedProfileUser((prev: any) => prev ? { ...prev, coverUrl: base64 } : null);
        await saveSettingToFirebase('coverUrl', base64);
      }
    });
  };

  const handleDeleteAvatar = async () => {
    if (!user || !canCustomizeMedia) return;
    setProfileAvatar('');
    setSelectedProfileUser((prev: any) => prev ? { ...prev, avatarUrl: '' } : null);
    await saveSettingToFirebase('avatarUrl', '');
  };

  const handleDeleteCover = async () => {
    if (!user || !canCustomizeMedia) return;
    setProfileCover('');
    setSelectedProfileUser((prev: any) => prev ? { ...prev, coverUrl: '' } : null);
    await saveSettingToFirebase('coverUrl', '');
  };

  const handleSongSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 3 * 1024 * 1024) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setProfileSong(base64);
      setSelectedProfileUser((prev: any) => prev ? { ...prev, profileSongUrl: base64 } : null);
      await saveSettingToFirebase('profileSongUrl', base64);
    };
    e.target.value = '';
  };

  const playProfileSong = (songUrl: string) => {
    if (profileAudioRef.current) {
      profileAudioRef.current.pause();
      profileAudioRef.current.currentTime = 0;
      profileAudioRef.current = null;
    }

    if (!songUrl) return;

    const audio = new Audio(songUrl);
    audio.loop = false;
    audio.volume = 0.7;
    audio.play()
      .then(() => setIsSongPlaying(true))
      .catch((err) => {
        console.warn(err);
        setIsSongPlaying(false);
      });
    audio.onended = () => setIsSongPlaying(false);
    profileAudioRef.current = audio;
  };

  const stopProfileSong = () => {
    if (profileAudioRef.current) {
      profileAudioRef.current.pause();
      profileAudioRef.current.currentTime = 0;
      profileAudioRef.current = null;
    }
    setIsSongPlaying(false);
  };

  const handleDeleteSong = async () => {
    if (!user) return;
    setProfileSong('');
    setSelectedProfileUser((prev: any) => prev ? { ...prev, profileSongUrl: '' } : null);
    await saveSettingToFirebase('profileSongUrl', '');
    stopProfileSong();
  };

  useEffect(() => {
    let unsub: any;
    let cancelled = false;

    const initRoomsAndListen = async () => {
      const roomsCol = collection(db, 'rooms');
      const snapshot = await getDocs(roomsCol);

      if (snapshot.empty) {
        const defaultRooms = [
          { name: 'غرفة الأردن', flag: '🇯🇴' },
          { name: 'غرفة العامة', flag: '🌐' },
          { name: 'غرفة مصر', flag: '🇪🇬' },
          { name: 'غرفة الجزائر', flag: '🇩🇿' },
          { name: 'غرفة سوريا', flag: '🟩⬜⬛ ⭐⭐⭐' },
          { name: 'غرفة السعودية', flag: '🇸🇦' },
          { name: 'غرفة العراق', flag: '🇮🇶' },
          { name: 'غرفة فلسطين', flag: '🇵🇸' },
          { name: 'الدردشة الحرة', flag: '💬' }
        ];
        for (const r of defaultRooms) await addDoc(roomsCol, r);
      }

      const firstPage = await getDocs(query(roomsCol, limit(20)));
      if (cancelled) return;
      roomsCursorRef.current = firstPage.docs.length ? firstPage.docs[firstPage.docs.length - 1] : null;
      setHasMoreRooms(firstPage.docs.length === 20);
      setRooms(firstPage.docs.map(d => ({ id: d.id, ...(d.data() as any) })));

      const savedId = localStorage.getItem('gat_current_room_id');
      if (savedId) {
        const foundInPage = firstPage.docs.find(d => d.id === savedId);
        if (foundInPage) {
          const found = { id: foundInPage.id, ...(foundInPage.data() as any) };
          setSelectedRoom(found);
          setCurrentView('chat');
        } else {
          // لا نحمّل كل الغرف فقط لاستعادة غرفة المستخدم؛ نجلب وثيقة الغرفة المطلوبة وحدها.
          try {
            const savedRoomSnap = await getDocs(query(collection(db, 'rooms'), where('__name__', '==', savedId), limit(1)));
            if (!cancelled && !savedRoomSnap.empty) {
              const found = { id: savedRoomSnap.docs[0].id, ...(savedRoomSnap.docs[0].data() as any) };
              setSelectedRoom(found);
              setCurrentView('chat');
            }
          } catch (e) { console.warn('تعذر استعادة الغرفة المحفوظة', e); }
        }
      }

      // نستمع فقط لأول 20 غرفة. الغرف الأقدم تُطلب عند الضغط على «المزيد».
      unsub = onSnapshot(query(roomsCol, limit(20)), (snap) => {
        const liveRooms = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        setRooms(prev => {
          const loadedMore = prev.slice(20);
          const map = new Map<string, any>();
          liveRooms.forEach(r => map.set(r.id, r));
          loadedMore.forEach(r => { if (!map.has(r.id)) map.set(r.id, r); });
          return Array.from(map.values());
        });
        const saved = localStorage.getItem('gat_current_room_id');
        if (saved) {
          const found = liveRooms.find(r => r.id === saved);
          if (found) setSelectedRoom(found);
        }
      });
    };

    initRoomsAndListen().catch(e => console.error(e));
    return () => { cancelled = true; if (unsub) unsub(); };
  }, []);

  const loadMoreRooms = async () => {
    if (!roomsCursorRef.current || !hasMoreRooms || loadingMoreRooms) return;
    setLoadingMoreRooms(true);
    try {
      const snap = await getDocs(query(collection(db, 'rooms'), startAfter(roomsCursorRef.current), limit(20)));
      if (snap.docs.length) {
        roomsCursorRef.current = snap.docs[snap.docs.length - 1];
        const older = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        setRooms(prev => {
          const map = new Map(prev.map((r:any) => [r.id, r]));
          older.forEach(r => map.set(r.id, r));
          return Array.from(map.values());
        });
      }
      setHasMoreRooms(snap.docs.length === 20);
    } finally {
      setLoadingMoreRooms(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !newRoomName.trim()) return;
    try {
      await addDoc(collection(db, 'rooms'), {
        name: newRoomName.trim(),
        flag: newRoomFlag || '💬'
      });
      setNewRoomName('');
      setNewRoomFlag('💬');
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!isOwner) return;
    try {
      await deleteDoc(doc(db, 'rooms', roomId));
      if (selectedRoom?.id === roomId) {
        leaveRoomToLobby();
      }
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!user) return;

    const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
    const userName = user.isAnonymous
      ? (user.displayName || storedGuest || 'زائر')
      : (user.displayName || user.email?.split('@')[0] || 'عضو');
    const roomId = selectedRoom ? selectedRoom.id : 'lobby';
    const roomName = selectedRoom ? selectedRoom.name : 'القائمة الرئيسية';
    const todayDate = userJoinedDate || new Date().toISOString().split('T')[0];
    const presenceRef = ref(rdb, `presence/${user.uid}`);

    const currentRole = user.isAnonymous
      ? 'Guest'
      : (isOwner ? 'Site Owner' : normalizeRole(currentUserRole));

    // نحفظ الغرفة الحالية أيضًا في ملف المستخدم حتى يبقى الملف الشخصي دقيقًا بعد إعادة التحميل.
    setDoc(doc(db, 'users', user.uid), {
      currentRoomId: roomId,
      currentRoomName: roomName,
      online: true
    }, { merge: true }).catch(() => {});

    // أداء: الصور والأغاني المخزنة base64 ثقيلة جداً، لا نرسلها كل مرة عبر presence (تؤخذ من ملف المستخدم).
    const lightMedia = (v: any) => (v && !String(v).startsWith('data:') ? String(v) : '');
    const presenceData = () => ({
      userId: user.uid,
      userName,
      email: (user.email || '').trim().toLowerCase(),
      role: currentRole,
      flag: currentFlag || '🇯🇴',
      gender: profileGender || '',
      country: profileCountry || '',
      avatarUrl: lightMedia(profileAvatar),
      coverUrl: lightMedia(profileCover),
      profileSongUrl: lightMedia(profileSong),
      nameColor: nameColor || '#2563eb',
      nameStyle: nameStyle || 'normal',
      profileBgColor: profileBgColor || '#ffffff',
      joinedDate: userJoinedDate || '',
      roomId,
      roomName,
      online: true,
      lastActive: Date.now(),
      lastSeen: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      lastSeenAt: Date.now(),
      points: 0,
      age: profileAge || 'عدم إظهار',
      relationship: profileRelationship || 'عدم إظهار',
      privateChatSetting,
      privateImagesSetting,
      friendRequestsSetting,
      talkRequestsSetting,
      friendsVisibilitySetting,
      pointsVisibilitySetting
    });

    // Firebase نفسه يغيّر الحالة عند انقطاع الاتصال، حتى لو أُغلقت الصفحة فجأة.
    onDisconnect(presenceRef).update({
      online: false,
      lastActive: 0,
      lastSeenAt: rtdbServerTimestamp()
    }).catch(() => {});

    set(presenceRef, presenceData()).catch(() => {});

    // تحديث خفيف فقط (حقول قليلة) للتأكد من بقاء الحالة حية. الظهور نفسه لحظي عبر onValue.
    const heartbeat = () => update(presenceRef, {
      online: true,
      lastActive: Date.now(),
      lastSeenAt: Date.now(),
      lastSeen: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }).catch(() => {});
    const interval = window.setInterval(heartbeat, 60000);

    const handleBeforeUnload = () => {
      update(presenceRef, {
        online: false,
        lastActive: 0,
        lastSeen: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }).catch(() => {});
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // عند تغيير الغرفة، effect التالي يكتب roomId الجديد فورًا.
    };
  }, [selectedRoom?.id, selectedRoom?.name, user, currentFlag, profileGender, profileCountry, guestName, isAdmin, profileAvatar, profileCover, profileSong, currentUserRole, nameColor, nameStyle, profileBgColor, userJoinedDate]);

  // الحضور اللحظي للغرفة الحالية. نقرأ presence كاملة ثم نرشّح بالغرفة داخل التطبيق،
  // حتى لا تختفي قائمة المتصلين بسبب استعلام RTDB أو فهرس مفقود.
  useEffect(() => {
    const roomId = selectedRoom?.id || 'lobby';
    const presenceQuery = rtdbQuery(ref(rdb, 'presence'), rtdbOrderByChild('roomId'), rtdbEqualTo(roomId));

    const processPresence = (snapshot: any) => {
      const raw = snapshot.val() || {};
      setPresenceMap(prev => ({ ...prev, ...raw }));
      const now = Date.now();
      const users: any[] = [];

      Object.entries(raw).forEach(([uid, data]: [string, any]) => {
        if (!data) return;
        const dataRoomId = data.roomId || 'lobby';
        if (dataRoomId !== roomId) return;
        const isOnlineNow = data.online === true && (!data.lastActive || now - Number(data.lastActive) <= 3 * 60 * 1000);
        const exitedAt = Number(data.lastSeenAt || 0);
        const isRecentlyDeparted = data.online !== true && exitedAt > 0 && now - exitedAt >= 0 && now - exitedAt < 15 * 60 * 1000;
        if (!isOnlineNow && !isRecentlyDeparted) return;

        users.push({
          id: uid,
          userId: data.userId || uid,
          name: data.userName || 'زائر',
          email: data.email || '',
          role: normalizeRole(data.role),
          flag: data.flag || '🇯🇴',
          country: data.country || '',
          gender: data.gender || '',
          age: data.age || 'عدم إظهار',
          relationship: data.relationship || 'عدم إظهار',
          privateChatSetting: data.privateChatSetting || 'تشغيل',
          privateImagesSetting: data.privateImagesSetting || 'الجميع',
          friendRequestsSetting: data.friendRequestsSetting || 'تشغيل',
          talkRequestsSetting: data.talkRequestsSetting || 'تشغيل',
          friendsVisibilitySetting: data.friendsVisibilitySetting || 'الجميع',
          pointsVisibilitySetting: data.pointsVisibilitySetting || 'الجميع',
          avatarUrl: data.avatarUrl || liveProfilesRef.current[uid]?.avatarUrl || '',
          coverUrl: data.coverUrl || liveProfilesRef.current[uid]?.coverUrl || '',
          profileSongUrl: data.profileSongUrl || liveProfilesRef.current[uid]?.profileSongUrl || '',
          nameColor: data.nameColor || '#2563eb',
          nameColorChosen: data.nameColorChosen === true,
          nameStyle: data.nameStyle || undefined,
          profileBgColor: data.profileBgColor || '#ffffff',
          joinedDate: data.joinedDate || '',
          lastSeen: isOnlineNow ? (data.lastSeen || '') : (exitedAt ? new Date(exitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (data.lastSeen || '')),
          lastSeenAt: exitedAt,
          online: isOnlineNow,
          points: data.points || 0,
          roomId: dataRoomId,
          roomName: data.roomName || 'القائمة الرئيسية',
          lastActive: data.lastActive || 0
        });
      });

      const rank = (u: any) => {
        const r = normalizeRole(u.role);
        if (String(u.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()) return 1;
        if (r === 'Super Admin') return 2;
        if (r === 'Admin') return 3;
        if (r === 'Owner') return 4;
        if (r === 'Member' || r === 'Premium') return 5;
        return 6;
      };

      users.sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
      setOnlineUsersList(users);
      setRoomCounts(prev => ({ ...prev, ...(roomId !== 'lobby' ? { [roomId]: users.length } : {}) }));
    };
    // تجميع التحديثات: أول لقطة فورية، وبعدها معالجة واحدة كل 800ms كحد أقصى.
    let presenceTimer: any = null;
    let lastPresenceSnap: any = null;
    let presenceFirst = true;
    const unsubscribePresence = onValue(presenceQuery, (snapshot) => {
      lastPresenceSnap = snapshot;
      if (presenceFirst) { presenceFirst = false; processPresence(snapshot); return; }
      if (presenceTimer) return;
      presenceTimer = window.setTimeout(() => { presenceTimer = null; processPresence(lastPresenceSnap); }, 800);
    });

    // Remove departed users from the room list after exactly 15 minutes, even if RTDB has no new events.
    const expiryTimer = window.setInterval(() => {
      const now = Date.now();
      setOnlineUsersList(prev => {
        const kept = prev.filter((u: any) => {
          if (u.roomId !== roomId) return true;
          if (u.online === true) return true;
          const exitedAt = Number(u.lastSeenAt || 0);
          return exitedAt > 0 && now - exitedAt < 15 * 60 * 1000;
        });
        return kept.length === prev.length ? prev : kept;
      });
    }, 15000);

    return () => {
      unsubscribePresence();
      if (presenceTimer) window.clearTimeout(presenceTimer);
      window.clearInterval(expiryTimer);
    };
  }, [selectedRoom?.id]);

  // تحديث حالة الأصدقاء كل 15 ثانية ليخرج الصديق بعد 15 دقيقة من خروجه
  useEffect(() => {
    if (!showFriendsModal) return;
    const id = window.setInterval(() => setFriendsTick(t => t + 1), 15000);
    return () => window.clearInterval(id);
  }, [showFriendsModal]);

  // حضور الأصدقاء في أي غرفة: اشتراك لكل صديق فقط أثناء فتح نافذة الأصدقاء.
  useEffect(() => {
    if (!showFriendsModal) return;
    const uids = Array.from(new Set(friendsList.map((f: any) => f.friendUid).filter(Boolean))).slice(0, 200) as string[];
    const unsubs = uids.map(uid => onValue(ref(rdb, `presence/${uid}`), (snap) => {
      const v = snap.val();
      setPresenceMap(prev => {
        if (!v) { if (!(uid in prev)) return prev; const n = { ...prev }; delete n[uid]; return n; }
        return { ...prev, [uid]: v };
      });
    }, () => {}));
    return () => unsubs.forEach(u => u());
  }, [showFriendsModal, friendsList]);

  const [friendWallPosts, setFriendWallPosts] = useState<Record<string, any[]>>({});
  // ===== الملفات الشخصية عند الحاجة فقط (بدل تحميل كل الأعضاء) =====
  const PROFILE_TTL_MS = 15 * 60 * 1000;
  const profileFetchedAtRef = useRef<Record<string, number>>({});
  const profileFlushTimerRef = useRef<any>(null);
  const profileShortTtlRef = useRef<Record<string, boolean>>({});

  const buildLiveProfile = (id: string, data: any) => {
    const u: any = { id, ...(data || {}) };
    return {
      ...u,
      userId: u.userId || u.id,
      ...((u.displayName || u.userName || u.name) ? { name: u.displayName || u.userName || u.name } : {}),
      role: String(u.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()
        ? 'Site Owner'
        : (u.role ? normalizeRole(u.role) : (u.email ? 'Member' : 'Guest')),
      nameColor: u.nameColor || '#2563eb',
      nameStyle: u.nameStyle || undefined,
      profileBgColor: u.profileBgColor || '#ffffff',
      avatarUrl: u.avatarUrl || '',
      coverUrl: u.coverUrl || '',
      profileSongUrl: u.profileSongUrl || ''
    };
  };

  const applyLiveProfiles = (profileMap: Record<string, any>) => {
    setLiveUserProfiles(profileMap);
      setOnlineUsersList(prev => keepSameList(prev, prev.map((u:any) => {
        const live = profileMap[u.id] || profileMap[u.userId];
        return live ? { ...u, ...live, id: u.id, userId: u.userId || u.id, roomId: u.roomId, lastActive: u.lastActive } : u;
      })));
      setMessages(prev => keepSameList(prev, prev.map((m:any) => {
        const live = profileMap[m.userId] || profileMap[m.uid] || profileMap[m.senderId] || profileMap[m.authorId] || profileMap[m.senderUid];
        return live ? { ...m, user: live.displayName || live.userName || live.name || m.user, role: normalizeRole(live.role || m.role), color: live.nameColor || m.color, nameColor: live.nameColor || m.nameColor, nameStyle: live.nameStyle || 'normal', profileBgColor: live.profileBgColor || '#ffffff', avatarUrl: live.avatarUrl || m.avatarUrl } : m;
      })));
  };

  const scheduleProfilesFlush = () => {
    if (profileFlushTimerRef.current) return;
    profileFlushTimerRef.current = setTimeout(() => {
      profileFlushTimerRef.current = null;
      applyLiveProfiles(liveProfilesRef.current);
    }, 150);
  };

  // يحمّل ملفات من لا نملك ملفه (أو انتهت صلاحية الكاش) على دفعات من 10، ويعيد وعدًا ينتهي عند اكتمال التحميل.
  const ensureProfiles = async (uids: any[]): Promise<void> => {
    const now = Date.now();
    const need: string[] = [];
    const seen = new Set<string>();
    for (const raw of uids || []) {
      const id = String(raw || '');
      if (!id || id === 'system' || id === 'guest_id' || seen.has(id)) continue;
      seen.add(id);
      const t = profileFetchedAtRef.current[id];
      if (t && now - t < (profileShortTtlRef.current[id] ? 20000 : PROFILE_TTL_MS)) continue;
      profileFetchedAtRef.current[id] = now;
      need.push(id);
    }
    if (!need.length) return;
    const chunks: string[][] = [];
    for (let i = 0; i < need.length; i += 10) chunks.push(need.slice(i, i + 10));
    const fresh: Record<string, any> = {};
    await Promise.all(chunks.map(async (chunk) => {
      try {
        const snap = await getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk)));
        const found = new Set<string>();
        snap.docs.forEach(d => {
          const dd: any = d.data();
          found.add(d.id);
          fresh[d.id] = buildLiveProfile(d.id, dd);
          profileShortTtlRef.current[d.id] = !(dd && (dd.role || dd.displayName));
        });
        chunk.forEach(id => { if (!found.has(id)) profileShortTtlRef.current[id] = true; });
      } catch (e) {
        chunk.forEach(id => { delete profileFetchedAtRef.current[id]; });
        console.warn('تعذر تحميل ملفات المستخدمين', e);
      }
    }));
    if (Object.keys(fresh).length) {
      liveProfilesRef.current = { ...liveProfilesRef.current, ...fresh };
      scheduleProfilesFlush();
    }
  };

  // اجمع كل المعرّفات الظاهرة على الشاشة (غرفة، رسائل، خاص، إشعارات، أصدقاء، حائط، أخبار) وحمّل ملفاتها فقط.
  useEffect(() => {
    const ids = new Set<string>();
    const KEYS = ['userId', 'uid', 'senderId', 'authorId', 'senderUid', 'authorUid', 'peerId', 'friendUid', 'joinedUserId', 'fromUid', 'targetUid'];
    const scan = (arr: any) => {
      if (!Array.isArray(arr)) return;
      for (const it of arr) {
        if (!it || typeof it !== 'object') continue;
        for (const k of KEYS) { const v = (it as any)[k]; if (typeof v === 'string' && v) ids.add(v); }
        if (Array.isArray((it as any).comments)) scan((it as any).comments);
      }
    };
    scan(onlineUsersList); scan(messages); scan(privateConversations); scan(notificationsList);
    scan(pendingRequests); scan(friendsList); scan(wallPosts); scan(newsItems);
    Object.values(friendWallPosts || {}).forEach(scan);
    if (user) ids.add(user.uid);
    const sp: any = selectedProfileUser;
    if (sp) { const sid = sp.userId || sp.id; if (sid) ids.add(String(sid)); }
    void ensureProfiles(Array.from(ids));
  }, [onlineUsersList, messages, privateConversations, notificationsList, pendingRequests, friendsList, wallPosts, newsItems, friendWallPosts, user, selectedProfileUser?.userId]);

  useEffect(() => () => { if (profileFlushTimerRef.current) clearTimeout(profileFlushTimerRef.current); }, []);

  // قائمة كبار الشخصيات: استعلام صغير عند فتح النافذة فقط (بدل تحميل كل الأعضاء).
  useEffect(() => {
    if (!showVipModal) return;
    let alive = true;
    (async () => {
      try {
        const roleVariants = ['Owner', 'owner', 'Super Admin', 'super admin', 'Super_Admin', 'super_admin', 'superadmin', 'SuperAdmin', 'Site Owner', 'site owner'];
        const [byRole, byEmail] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('role', 'in', roleVariants), limit(100))),
          getDocs(query(collection(db, 'users'), where('email', '==', ADMIN_EMAIL), limit(2))).catch(() => null as any)
        ]);
        if (!alive) return;
        const byId: Record<string, any> = {};
        byRole.docs.forEach(d => { byId[d.id] = buildLiveProfile(d.id, d.data()); });
        if (byEmail) byEmail.docs.forEach((d: any) => { byId[d.id] = buildLiveProfile(d.id, d.data()); });
        liveProfilesRef.current = { ...liveProfilesRef.current, ...byId };
        Object.keys(byId).forEach(id => { profileFetchedAtRef.current[id] = Date.now(); });
        scheduleProfilesFlush();
        const roleRank = (u: any) => {
          const r = normalizeRole(u.role);
          if (String(u.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()) return 1;
          if (r === 'Super Admin') return 2;
          if (r === 'Admin') return 3;
          if (r === 'Owner') return 4;
          if (r === 'Member' || r === 'Premium') return 5;
          return 6;
        };
        const sorted = Object.values(byId).sort((x: any, y: any) => roleRank(x) - roleRank(y) || String(x.displayName || '').localeCompare(String(y.displayName || '')));
        setRankedUsers(sorted as any[]);
      } catch (e) { console.warn('تعذر تحميل قائمة كبار الشخصيات', e); }
    })();
    return () => { alive = false; };
  }, [showVipModal]);


  useEffect(() => {
    if (!showWallModal || !user) return;
    const wallRef = collection(db, 'users', user.uid, 'wall_posts');
    const q = query(wallRef, orderBy('createdAt', 'desc'), limit(20));
    return onSnapshot(q, snap => setWallPosts(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))));
  }, [showWallModal, user]);

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('createdAt', 'desc'), limit(20));
    return onSnapshot(q, snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      items.sort((a,b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setNewsItems(items);
    });
  }, []);

  // ===== عدّاد الأخبار الجديدة (يُحفظ آخر وقت مشاهدة لكل مستخدم على الجهاز) =====
  const [newsSeenAt, setNewsSeenAt] = useState(0);
  useEffect(() => {
    if (!user) { setNewsSeenAt(0); return; }
    try {
      const k = `gat_news_seen_${user.uid}`;
      const v = localStorage.getItem(k);
      if (v) setNewsSeenAt(Number(v) || 0);
      else { const now = Date.now(); localStorage.setItem(k, String(now)); setNewsSeenAt(now); }
    } catch { setNewsSeenAt(Date.now()); }
  }, [user?.uid]);
  useEffect(() => {
    if (!showNewsModal || !user) return;
    const now = Date.now();
    setNewsSeenAt(now);
    try { localStorage.setItem(`gat_news_seen_${user.uid}`, String(now)); } catch {}
  }, [showNewsModal, newsItems, user?.uid]);
  const unreadNewsCount = (!user || !newsSeenAt) ? 0 : newsItems.filter((n: any) => {
    if (n.authorId === user.uid) return false;
    const ms = n.createdAt?.toMillis ? n.createdAt.toMillis() : (n.createdAt?.seconds ? n.createdAt.seconds * 1000 : Date.now());
    return ms > newsSeenAt;
  }).length;

  // ===== عدّاد منشورات الأصدقاء (إشعارات من نوع wall_post) =====
  useEffect(() => {
    if (!showWallModal || !user) { setFriendWallPosts({}); return; }
    let cancelled = false;
    const unsubs: Array<() => void> = [];
    (async () => {
      let ids: string[] = [];
      try {
        const fs = await getDocs(query(collection(db, 'users', user.uid, 'friends'), limit(50)));
        ids = fs.docs.map(d => d.id);
      } catch (e) { console.warn(e); }
      if (cancelled) return;
      ids.forEach(fid => {
        const u = onSnapshot(
          query(collection(db, 'users', fid, 'wall_posts'), orderBy('createdAt', 'desc'), limit(10)),
          snap => setFriendWallPosts(prev => ({ ...prev, [fid]: snap.docs.map(d => ({ id: d.id, ownerUid: fid, ...(d.data() as any) })) })),
          err => console.warn('friend wall', fid, (err as any)?.code)
        );
        unsubs.push(u);
      });
    })();
    return () => { cancelled = true; unsubs.forEach(u => u()); };
  }, [showWallModal, user?.uid]);
  const wallFeed = [
    ...wallPosts.map((p: any) => ({ ...p, ownerUid: user?.uid })),
    ...Object.values(friendWallPosts).flat()
  ].sort((a: any, b: any) => ((b.createdAt?.seconds || Date.now() / 1000) - (a.createdAt?.seconds || Date.now() / 1000)));
  const wallPostRef = (post: any) => doc(db, 'users', post.ownerUid || user!.uid, 'wall_posts', post.id);
  useEffect(() => {
    if (!showWallModal || !user) return;
    notificationsList.filter((n: any) => n.type === 'wall_post' && !n.isRead).forEach((n: any) => {
      updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { isRead: true }).catch(() => {});
    });
  }, [showWallModal, notificationsList, user?.uid]);

  const renderNavBadge = (n: number, inline = false) => n > 0 ? (
    <b style={{ ...(inline ? { marginInlineStart: 'auto' } : { position: 'absolute', top: '-5px', left: '-8px', zIndex: 2 }), minWidth: '18px', height: '18px', boxSizing: 'border-box', padding: '0 4px', borderRadius: '4px', background: '#e11d1d', color: '#fff', fontSize: '12px', lineHeight: '14px', textAlign: 'center', fontWeight: 800, border: '2px solid #fff', pointerEvents: 'none' }}>{n > 99 ? '99+' : n}</b>
  ) : null;

  useEffect(() => {
    if (!selectedRoom || !user) return;

    let cleanupTimer: number | null = null;

    // على خطة Spark ننظف التسجيلات المنتهية من Firestore من جهاز المرسل.
    // لا نحذف الصور أو الرسائل الأخرى.
    const cleanupExpiredVoiceMessages = async () => {
      try {
        const expiredQuery = query(
          collection(db, 'rooms', selectedRoom.id, 'messages'),
          where('expiresAt', '<=', new Date()),
          limit(20)
        );
        const expiredSnapshot = await getDocs(expiredQuery);
        for (const docSnap of expiredSnapshot.docs) {
          const data = docSnap.data();
          if (data.mediaType === 'voice' && data.userId === user.uid) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }
      } catch (e) {
        console.warn('تعذر تنظيف التسجيلات الصوتية المنتهية', e);
      }
    };

    cleanupExpiredVoiceMessages();
    cleanupTimer = window.setInterval(cleanupExpiredVoiceMessages, 5 * 60 * 1000);

    const msgQuery = query(collection(db, 'rooms', selectedRoom.id, 'messages'), orderBy('createdAt', 'asc'), limitToLast(20));
    const unsubscribe = onSnapshot(msgQuery, async (snapshot) => {
      const now = Date.now();
      const FIVE_MINUTES_MS = 5 * 60 * 1000;

      const msgs = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        let isExpired = false;

        if (data.isSystemSpecial && data.createdAt) {
          const msgTime = data.createdAt.toMillis ? data.createdAt.toMillis() : Date.now();
          if (now - msgTime > FIVE_MINUTES_MS) isExpired = true;
        }

        if (data.mediaType === 'voice' && data.expiresAt) {
          const expiry = data.expiresAt.toMillis ? data.expiresAt.toMillis() : new Date(data.expiresAt).getTime();
          if (expiry && now >= expiry) isExpired = true;
        }

        return { id: docSnap.id, isExpired, ...data };
      }).filter(m => !m.isExpired);

      // بعد كل تحميل/تحديث للصفحة، اقرأ لون المرسل الحالي من users مباشرةً.
      // لا نعتمد على اللون المحفوظ داخل الرسالة القديمة، لذلك الرسائل القديمة
      // تعرض دائماً آخر لون محفوظ للمستخدم حتى بعد Refresh.
      const senderIds = Array.from(new Set(msgs.map((m:any) => m.userId).filter((id:any) => id && id !== 'system')));
      const currentProfiles: Record<string, any> = {};
      await ensureProfiles(senderIds);
      await Promise.all(senderIds.map(async (uid:any) => {
        try {
          let d:any = liveProfilesRef.current[uid];
          if (!d) {
            const senderSnap = await getDoc(doc(db, 'users', uid));
            d = senderSnap.exists() ? senderSnap.data() : null;
          }
          if (d) {
            currentProfiles[uid] = {
              userId: uid,
              displayName: d.displayName || d.userName || d.name || '',
              role: String(d.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(d.role),
              nameColor: d.nameColor || '#2563eb',
              nameColorChosen: d.nameColorChosen === true,
              nameStyle: d.nameStyle || undefined,
              profileBgColor: d.profileBgColor || '#ffffff',
              avatarUrl: d.avatarUrl || '',
              coverUrl: d.coverUrl || '',
              profileSongUrl: d.profileSongUrl || ''
            };
          }
        } catch (e) {
          console.warn('تعذر تحميل إعدادات لون المرسل', e);
        }
      }));

      const refreshedMsgs = msgs.map((m:any) => {
        const profile = currentProfiles[m.userId];
        return profile ? {
          ...m,
          user: profile.displayName || m.user,
          role: profile.role || m.role,
          color: profile.nameColor || m.color,
          nameColor: profile.nameColor || m.nameColor,
          nameStyle: profile.nameStyle || m.nameStyle,
          profileBgColor: profile.profileBgColor || m.profileBgColor,
          avatarUrl: profile.avatarUrl || m.avatarUrl
        } : m;
      });

      // اجعل هذه القيم هي المصدر الفعلي للعرض بعد Refresh أيضاً.
      if (Object.keys(currentProfiles).some(k => !liveProfilesRef.current[k])) setLiveUserProfiles(prev => ({ ...prev, ...currentProfiles }));
      setMessages(refreshedMsgs);
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return () => {
      unsubscribe();
      if (cleanupTimer) window.clearInterval(cleanupTimer);
    };
  }, [selectedRoom, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      if (!userCredential.user.emailVerified) {
        setErrorMessage('⚠️ حسابك غير مؤكد! يرجى التحقق من بريدك الإلكتروني.');
        await signOut(auth);
      } else {
        setCurrentView('rooms');
      }
    } catch (error: any) {
      setErrorMessage(`❌ خطأ: ${error.message}`);
    }
  };

  // ===== قيود الأسماء: أقصى طول + منع التكرار =====
  const MAX_NAME_LEN = 15;
  const nameLen = (n: string) => Array.from(String(n || '')).length;
  const clampName = (n: string) => Array.from(String(n || '')).slice(0, MAX_NAME_LEN).join('');
  const normName = (n: string) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const isDisplayNameTaken = async (name: string, exceptUid?: string): Promise<boolean> => {
    const target = normName(name);
    if (!target) return false;
    const local = Object.keys(liveUserProfiles || {}).some(uid => {
      if (uid === exceptUid) return false;
      const pr: any = (liveUserProfiles as any)[uid] || {};
      return [pr.displayName, pr.userName, pr.name].some((v: any) => v && normName(v) === target);
    });
    if (local) return true;
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('displayName', '==', String(name).trim()), limit(3)));
      return snap.docs.some(d => d.id !== exceptUid);
    } catch (e) { return false; }
  };

  const isValidGmail = (v: string) => { const e = String(v || '').trim().toLowerCase(); return /^(?!\.)(?!.*\.\.)[a-z0-9.]{6,30}@gmail\.com$/.test(e) && !e.split('@')[0].endsWith('.'); };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    const regName = String(displayName || '').trim();
    if (nameLen(regName) > MAX_NAME_LEN) { setErrorMessage(`⚠️ أقصى طول للاسم ${MAX_NAME_LEN} حرفاً.`); return; }
    if (await isDisplayNameTaken(regName)) { setErrorMessage('⚠️ الاسم مستخدم، اختر اسماً آخر.'); return; }
    // التسجيل مسموح ببريد Gmail حقيقي فقط (6–30 خانة: حروف وأرقام ونقاط، بدون + أو رموز).
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidGmail(cleanEmail)) { setErrorMessage('⚠️ التسجيل متاح فقط ببريد Gmail صحيح مثل name@gmail.com'); return; }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (await isDisplayNameTaken(regName, userCredential.user.uid)) {
        try { await userCredential.user.delete(); } catch (delErr) { await signOut(auth); }
        setErrorMessage('⚠️ الاسم مستخدم، اختر اسماً آخر.');
        return;
      }
      await updateProfile(userCredential.user, { displayName: displayName });
      await sendEmailVerification(userCredential.user);
      
      const userRef = doc(db, 'users', userCredential.user.uid);
      await setDoc(userRef, {
        email: cleanEmail,
        displayName: displayName,
        country: selectedCountry,
        flag: getCountryFlag(selectedCountry),
        joinedDate: new Date().toISOString().split('T')[0]
      }, { merge: true });

      setSuccessMessage('✅ تم إنشاء الحساب بنجاح! تفقد بريدك الإلكتروني للتفعيل.');
      await signOut(auth);
      setAuthMode('menu');
    } catch (error: any) {
      setErrorMessage(`❌ خطأ: ${error.message}`);
    }
  };

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGuestName = guestName.trim();
    if (!cleanGuestName) return;
    if (nameLen(cleanGuestName) > MAX_NAME_LEN) { setErrorMessage(`⚠️ أقصى طول للاسم ${MAX_NAME_LEN} حرفاً.`); return; }
    const sameAsStoredGuest = normName(localStorage.getItem('gat_guest_name') || '') === normName(cleanGuestName);

    try {
      if (!sameAsStoredGuest && await isDisplayNameTaken(cleanGuestName)) { setErrorMessage('⚠️ الاسم مستخدم، اختر اسماً آخر.'); return; }
      const userCredential = await signInAnonymously(auth);
      if (!sameAsStoredGuest && userCredential.user && await isDisplayNameTaken(cleanGuestName, userCredential.user.uid)) {
        await signOut(auth);
        setErrorMessage('⚠️ الاسم مستخدم، اختر اسماً آخر.');
        return;
      }
      localStorage.setItem('gat_guest_name', cleanGuestName);
      if (userCredential.user) {
        await updateProfile(userCredential.user, { displayName: cleanGuestName });
      }
      setCurrentView('rooms');
    } catch (error: any) {
      setErrorMessage(`❌ خطأ: ${error.message}`);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    if (!email.trim()) {
      setErrorMessage('⚠️ يرجى إدخال البريد الإلكتروني الخاص بك أولاً.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSuccessMessage('✅ تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني بنجاح!');
    } catch (error: any) {
      setErrorMessage(`❌ خطأ: ${error.message}`);
    }
  };

  const enterRoom = async (room: { id: string; name: string; flag?: string }) => {
    setShowRoomsModal(false);
    setSelectedRoom(room);
    setCurrentView('chat');
    localStorage.setItem('gat_current_room_id', room.id);
    localStorage.setItem('gat_current_room_name', room.name);
    localStorage.setItem('gat_current_room_flag', room.flag || '💬');

    if (user) {
      await setDoc(doc(db, 'users', user.uid), { currentRoomId: room.id, currentRoomName: room.name, lastSeen: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, { merge: true }).catch(() => {});
      await setDoc(doc(db, 'room_presence', user.uid), { roomId: room.id, roomName: room.name, online: true, lastActive: Date.now(), lastSeen: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, { merge: true }).catch(() => {});
      const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
      const actualName = user.isAnonymous 
        ? (user.displayName || storedGuest || 'زائر') 
        : (user.displayName || user.email?.split('@')[0] || 'عضو');

      const currentRoleText = user.isAnonymous ? 'Guest' : (isOwner ? 'Site Owner' : normalizeRole(currentUserRole));

      try {
        await addDoc(collection(db, 'rooms', room.id, 'messages'), {
          user: 'نظام الشات',
          userId: 'system',
          joinedUserId: user.uid,
          text: `${actualName} تم الانضمام (${currentRoleText})`,
          role: 'System',
          color: '#16a34a',
          isSystemSpecial: false,
          createdAt: serverTimestamp()
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const leaveRoomToLobby = async () => {
    await updateLastSeenOnExit();
    setSelectedRoom(null);
    setCurrentView('rooms');
    localStorage.removeItem('gat_current_room_id');
    localStorage.removeItem('gat_current_room_name');
    localStorage.removeItem('gat_current_room_flag');
  };

  const extractYouTubeEmbedUrl = (text: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/|live\/)([^#\&\?]*).*/;
    const match = text.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };


  const getSenderInfo = () => {
    const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
    const senderName = user?.isAnonymous ? (user.displayName || storedGuest || 'زائر') : (user?.displayName || user?.email?.split('@')[0] || 'عضو');
    const roleText = user?.isAnonymous ? 'Guest' : (isOwner ? 'Site Owner' : normalizeRole(currentUserRole));
    return { senderName, roleText };
  };

  const handleChatImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    compressAndUploadImage(file, 700, 700, (base64) => {
      setPendingChatImage(base64);
      setPendingChatImageName(file.name || 'image.jpg');
    });
    e.target.value = '';
  };

  const sendChatMedia = async (mediaType: 'image'|'voice', mediaData: string, mediaName = 'media') => {
    if (!selectedRoom || !user || !mediaData) return;
    if (user.isAnonymous) { alert('لا يمكنك المشاركة عام .. الرجاء تسجيل عضوية لتستطيع المشاركة عام'); return; }
    const { senderName, roleText } = getSenderInfo();
    try {
      // Firestore يسمح بحد أقصى يقارب 1 MiB للوثيقة. نترك هامشًا آمنًا للحقول الأخرى.
      if (mediaData.length > 900000) {
        setErrorMessage(mediaType === 'image'
          ? '❌ الصورة ما زالت كبيرة. اختر صورة أصغر وحاول مرة أخرى.'
          : '❌ التسجيل طويل جدًا للإرسال. سجّل مقطعًا أقصر ثم أرسله.');
        return;
      }
      setErrorMessage('');
      await addDoc(collection(db, 'rooms', selectedRoom.id, 'messages'), {
        user: senderName, userId: user.uid, text: '', role: roleText,
        color: nameColor, nameStyle, profileBgColor: hasRankForCustomization ? profileBgColor : '', avatarUrl: profileAvatar || '',
        mediaType, mediaData, mediaName, isSystemSpecial: false,
        createdAt: serverTimestamp(),
        ...(mediaType === 'voice' ? { expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000) } : {})
      });
      setPendingChatImage(null); setRecordingData(null); setRecordingSeconds(0);
    } catch (e: any) {
      console.error('sendChatMedia error:', e);
      setErrorMessage('❌ تعذر إرسال الوسائط. حاول مرة أخرى.');
    }
  };

  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || isRecording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 16000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 16000 });
      voiceChunksRef.current = [];
      recorder.ondataavailable = (ev) => { if (ev.data.size) voiceChunksRef.current.push(ev.data); };
      recorder.onstop = () => {
        const blob = new Blob(voiceChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => setRecordingData(reader.result as string);
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(t => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true); setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => setRecordingSeconds(v => v + 1), 1000);
    } catch (e) { console.error(e); }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    mediaRecorderRef.current = null;
    voiceChunksRef.current = [];
    setIsRecording(false); setRecordingData(null); setRecordingSeconds(0);
    if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
  };

  const addWallPost = async () => {
    if (!user || user.isAnonymous || (!wallInput.trim() && !wallImage)) return;
    const { senderName } = getSenderInfo();
    await addDoc(collection(db, 'users', user.uid, 'wall_posts'), { userId: user.uid, userName: senderName, text: wallInput.trim(), image: wallImage || '', likes: [], reactions: {}, comments: [], commentsClosed: composeCommentsClosed, createdAt: serverTimestamp() });
    setWallInput(''); setWallImage(''); setComposeCommentsClosed(false); setComposeOptionsOpen(false);
    try {
      const fs = await getDocs(query(collection(db, 'users', user.uid, 'friends'), limit(200)));
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      await Promise.allSettled(fs.docs.map(d => addDoc(collection(db, 'users', d.id, 'notifications'), {
        type: 'wall_post', authorId: user.uid, title: 'منشور جديد على حائط الأصدقاء 📝', body: `نشر ${senderName} منشورًا جديدًا.`, isRead: false, createdAt: time
      })));
    } catch (e) { console.warn(e); }
  };
  const toggleWallLike = async (post:any) => {
    if (!user) return;
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const next = likes.includes(user.uid) ? likes.filter((x:string)=>x!==user.uid) : [...likes, user.uid];
    await updateDoc(wallPostRef(post), { likes: next });
  };
  const addWallComment = async (post:any) => {
    if (!user || user.isAnonymous) return;
    if (post.commentsClosed) return;
    const text = (wallCommentInputs[post.id] || '').trim(); if (!text) return;
    const { senderName } = getSenderInfo();
    const comments = Array.isArray(post.comments) ? post.comments : [];
    await updateDoc(wallPostRef(post), { comments: [...comments, { uid:user.uid, name:senderName, text, createdAt:new Date().toISOString() }] });
    setWallCommentInputs(v => ({...v, [post.id]: ''}));
  };
  const deleteWallPost = async (postId:string, ownerUid?:string) => { const target = ownerUid || user?.uid; if (user && target && (isOwner || target === user.uid)) await deleteDoc(doc(db, 'users', target, 'wall_posts', postId)); };
  const reactWall = async (post:any, key:string) => {
    if (!user || user.isAnonymous) return;
    await updateDoc(wallPostRef(post), { reactions: nextReactionsMap(post, user.uid, key), likes: [] });
  };
  const toggleWallComments = async (post:any) => {
    if (!user) return;
    await updateDoc(wallPostRef(post), { commentsClosed: !post.commentsClosed });
  };

  const addNewsPost = async () => {
    if (!user || !canPostNews || (!newsInput.trim() && !newsImage)) return;
    const { senderName } = getSenderInfo();
    await addDoc(collection(db,'news'), {
      text:newsInput.trim(), image:newsImage, authorId:user.uid, authorName:senderName,
      authorRole:isOwner?'Owner':normalizeRole(currentUserRole), authorAvatar:profileAvatar || '',
      authorNameColor:nameColor || '#2563eb', likes:[], reactions:{}, comments:[], commentsClosed:composeCommentsClosed, pinned:false, createdAt:serverTimestamp()
    });
    setNewsInput(''); setNewsImage(''); setComposeCommentsClosed(false); setComposeOptionsOpen(false);
  };
  const deleteNewsPost = async (item:any) => { if (user && (isOwner || item.authorId === user.uid)) await deleteDoc(doc(db,'news',item.id)); };
  const toggleNewsPin = async (item:any) => { if (isOwner) await updateDoc(doc(db,'news',item.id), { pinned: !item.pinned }); };
  const canInteractWithNews = (item:any) => {
    if (!user || user.isAnonymous) return false;
    if (item.authorId === user.uid) return true;
    return friendsList.some((f:any) => (f.id || f.userId || f.uid) === item.authorId);
  };
  const reactNews = async (item:any, key:string) => {
    if (!user || !canInteractWithNews(item)) return;
    await updateDoc(doc(db,'news',item.id), { reactions: nextReactionsMap(item, user.uid, key), likes: [] });
  };
  const toggleNewsComments = async (item:any) => {
    if (!user || !(canPostNews || item.authorId === user.uid)) return;
    await updateDoc(doc(db,'news',item.id), { commentsClosed: !item.commentsClosed });
  };
  const toggleNewsLike = async (item:any) => {
    if (!canInteractWithNews(item)) return;
    const likes = Array.isArray(item.likes) ? item.likes : [];
    const next = likes.includes(user!.uid) ? likes.filter((x:string)=>x!==user!.uid) : [...likes, user!.uid];
    await updateDoc(doc(db,'news',item.id), {likes:next});
  };
  const addNewsComment = async (item:any) => {
    if (!canInteractWithNews(item) || item.commentsClosed || !newsCommentInputs[item.id]?.trim()) return;
    const comments = Array.isArray(item.comments) ? item.comments : [];
    const {senderName} = getSenderInfo();
    await updateDoc(doc(db,'news',item.id), {comments:[...comments,{uid:user!.uid,name:senderName,text:newsCommentInputs[item.id].trim(),createdAt:new Date().toISOString()}]});
    setNewsCommentInputs(v=>({...v,[item.id]:''}));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedRoom || !user) return;
    if (user.isAnonymous) {
      alert('لا يمكنك المشاركة عام .. الرجاء تسجيل عضوية لتستطيع المشاركة عام');
      return;
    }
    const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
    const senderName = user.isAnonymous 
      ? (user.displayName || storedGuest || 'زائر') 
      : (user.displayName || user.email?.split('@')[0] || 'عضو');

    let roleText = user.isAnonymous ? 'Guest' : (isOwner ? 'Site Owner' : normalizeRole(currentUserRole));
    const textMsg = inputText.trim();
    if (extractYouTubeEmbedUrl(textMsg) && !canUseYouTube) {
      alert('مشاركة روابط اليوتيوب متاحة للمستوى 20 وما فوق ولأصحاب الرتب فقط');
      return;
    }

    try {
      await addDoc(collection(db, 'rooms', selectedRoom.id, 'messages'), {
        user: senderName,
        userId: user.uid,
        text: textMsg,
        role: roleText,
        color: nameColor,
        nameStyle: nameStyle,
        profileBgColor: hasRankForCustomization ? profileBgColor : '',
        avatarUrl: profileAvatar || '',
        isSystemSpecial: false,
        createdAt: serverTimestamp()
      });
      void awardTypingPoints(textMsg);
      setInputText('');
      setShowEmojiPicker(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendPrivateMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!privateInputText.trim() || !activePrivateChat || !user) return;

    const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
    const senderName = user.isAnonymous 
      ? (user.displayName || storedGuest || 'زائر') 
      : (user.displayName || user.email?.split('@')[0] || 'عضو');

    const chatId = [user.uid, activePrivateChat.peerId].sort().join('_');
    const textMsg = privateInputText.trim();
    if (extractYouTubeEmbedUrl(textMsg) && !canUseYouTube) {
      alert('مشاركة روابط اليوتيوب متاحة للمستوى 20 وما فوق ولأصحاب الرتب فقط');
      return;
    }

    try {
      await addDoc(collection(db, 'private_messages', chatId, 'messages'), {
        senderId: user.uid,
        senderName: senderName,
        text: textMsg,
        createdAt: serverTimestamp()
      });

      await setDoc(doc(db, 'users', user.uid, 'private_chats', activePrivateChat.peerId), {
        peerId: activePrivateChat.peerId,
        peerName: activePrivateChat.peerName,
        lastMessage: textMsg,
        lastSenderId: user.uid,
        lastStatus: 'sent',
        lastMessageTime: serverTimestamp(),
        unreadCount: 0
      }, { merge: true });

      const receiverPeerRef = doc(db, 'users', activePrivateChat.peerId, 'private_chats', user.uid);
      const receiverPeerSnap = await getDoc(receiverPeerRef);
      let currentUnread = 0;
      if (receiverPeerSnap.exists()) {
        currentUnread = receiverPeerSnap.data().unreadCount || 0;
      }

      await setDoc(receiverPeerRef, {
        peerId: user.uid,
        peerName: senderName,
        lastMessage: textMsg,
        lastSenderId: user.uid,
        lastMessageTime: serverTimestamp(),
        unreadCount: currentUnread + 1
      }, { merge: true });

      void awardTypingPoints(textMsg);
      setPrivateInputText('');
    } catch (e) {
      console.error(e);
    }
  };

  const sendPrivateMedia = async (mediaType: 'image' | 'voice', mediaData: string, mediaName: string) => {
    if (!user || !activePrivateChat || !mediaData) return;
    const chatId = [user.uid, activePrivateChat.peerId].sort().join('_');
    const { senderName } = getSenderInfo();
    const preview = mediaType === 'image' ? '📷 صورة' : '🎙 رسالة صوتية';
    if (mediaType === 'image') {
      try {
        const peerImgSnap = await getDoc(doc(db, 'users', activePrivateChat.peerId));
        const imgSetting = peerImgSnap.exists() ? (peerImgSnap.data().privateImagesSetting || 'الجميع') : 'الجميع';
        const isPeerFriend = friendsList.some((f: any) => (f.friendUid || f.userId || f.uid || f.id) === activePrivateChat.peerId);
        if (imgSetting === 'أنا فقط' || (imgSetting === 'الأصدقاء فقط' && !isPeerFriend)) {
          setErrorMessage('🔒 هذا المستخدم لا يستقبل صوراً في الخاص منك.');
          return;
        }
      } catch (e) { console.warn(e); }
    }
    try {
      await addDoc(collection(db, 'private_messages', chatId, 'messages'), {
        senderId: user.uid, senderName, text: '', mediaType, mediaData, mediaName,
        createdAt: serverTimestamp()
      });
      const ownRef = doc(db, 'users', user.uid, 'private_chats', activePrivateChat.peerId);
      await setDoc(ownRef, { peerId: activePrivateChat.peerId, peerName: activePrivateChat.peerName, lastMessage: preview, lastSenderId: user.uid, lastStatus: 'sent', lastMessageTime: serverTimestamp(), unreadCount: 0 }, { merge: true });
      const peerRef = doc(db, 'users', activePrivateChat.peerId, 'private_chats', user.uid);
      const peerSnap = await getDoc(peerRef);
      await setDoc(peerRef, { peerId: user.uid, peerName: senderName, lastMessage: preview, lastSenderId: user.uid, lastMessageTime: serverTimestamp(), unreadCount: (peerSnap.exists() ? Number(peerSnap.data().unreadCount || 0) : 0) + 1 }, { merge: true });
      setPrivateRecordingData(null);
    } catch (err) {
      console.error('sendPrivateMedia error:', err);
      setErrorMessage('❌ تعذر إرسال الوسائط في الخاص. تحقق من اتصالك وحجم الملف.');
    }
  };

  const handlePrivateImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setErrorMessage('اختر صورة من الاستوديو.'); e.target.value = ''; return; }
    if (file.size > 700 * 1024) { setErrorMessage('حجم الصورة كبير؛ اختر صورة أقل من 700 كيلوبايت.'); e.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') void sendPrivateMedia('image', reader.result, file.name || 'image.jpg'); };
    reader.onerror = () => setErrorMessage('تعذر قراءة الصورة.');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startPrivateVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !activePrivateChat || privateRecording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 24000 }) : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      privateVoiceChunksRef.current = [];
      recorder.ondataavailable = ev => { if (ev.data.size) privateVoiceChunksRef.current.push(ev.data); };
      recorder.onstop = () => {
        const blob = new Blob(privateVoiceChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => { if (typeof reader.result === 'string') void sendPrivateMedia('voice', reader.result, 'voice.webm'); };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      recorder.start(); privateMediaRecorderRef.current = recorder; setPrivateRecording(true); setPrivateRecordingSeconds(0);
      privateRecordingTimerRef.current = window.setInterval(() => setPrivateRecordingSeconds(v => v + 1), 1000);
    } catch (err) { console.error(err); setErrorMessage('تعذر تشغيل المايك. اسمح للموقع باستخدام الميكروفون ثم حاول مجددًا.'); }
  };

  const stopPrivateVoiceRecording = () => {
    if (privateMediaRecorderRef.current && privateMediaRecorderRef.current.state !== 'inactive') privateMediaRecorderRef.current.stop();
    privateMediaRecorderRef.current = null; setPrivateRecording(false);
    if (privateRecordingTimerRef.current) { window.clearInterval(privateRecordingTimerRef.current); privateRecordingTimerRef.current = null; }
  };

  const openPrivateChatWithUser = async (peerId: string, peerName: string) => {
    if (!user || peerId === user.uid) return;
    try {
      const peerSnap = await getDoc(doc(db, 'users', peerId));
      const peerData = peerSnap.exists() ? peerSnap.data() : {};
      const peerPrivateSetting = peerData.privateChatSetting || 'تشغيل';
      const isFriend = friendsList.some((f: any) => (f.friendUid || f.userId || f.uid || f.id) === peerId);
      if (peerPrivateSetting === 'عضو' && user.isAnonymous) {
        setErrorMessage('🔒 المحادثة الخاصة متاحة للأعضاء المسجلين فقط.');
        return;
      }
      if (peerPrivateSetting === 'الأصدقاء فقط' && !isFriend) {
        setErrorMessage('🔒 المحادثة الخاصة متاحة للأصدقاء فقط.');
        return;
      }
      const ownChatSnap = await getDoc(doc(db, 'users', user.uid, 'private_chats', peerId));
      const requestWasAccepted = ownChatSnap.exists() && ownChatSnap.data()?.requestAccepted === true;
      const accessMode = (peerPrivateSetting === 'إيقاف' || peerPrivateSetting === 'مغلق')
        ? 'مغلق'
        : (peerPrivateSetting === 'بطلب' && !requestWasAccepted ? 'بطلب' : 'مفتوح');
      stopProfileSong();
      setActivePrivateChat({ peerId, peerName, accessMode });
      setShowPrivateChatMenu(false);
      setSelectedProfileUser(null);
      setShowFriendsModal(false);
      setShowOnlineModal(false);
      setShowMessagesModal(false);
      const chatRef = doc(db, 'users', user.uid, 'private_chats', peerId);
      await setDoc(chatRef, { unreadCount: 0 }, { merge: true });
    } catch (e) {
      console.error(e);
    }
  };

  const closeMyPrivateMessages = async () => {
    if (!user) return;
    try {
      await saveSettingToFirebase('privateChatSetting', 'إيقاف');
      setPrivateChatSetting('إيقاف');
      setShowPrivateChatMenu(false);
      setSuccessMessage('تم إغلاق الرسائل الخاصة');
      setTimeout(() => setSuccessMessage(''), 2200);
    } catch (e) { console.error(e); setErrorMessage('تعذر إغلاق الرسائل الخاصة.'); }
  };

  const deleteActivePrivateConversation = async () => {
    if (!user || !activePrivateChat) return;
    const peerId = activePrivateChat.peerId;
    const chatId = [user.uid, peerId].sort().join('_');
    try {
      // احذف الرسائل التابعة لهذه المحادثة، ثم احذفها من قائمتي الطرفين.
      const messagesSnap = await getDocs(collection(db, 'private_messages', chatId, 'messages'));
      await Promise.all(messagesSnap.docs.map(d => deleteDoc(d.ref)));
      await Promise.all([
        deleteDoc(doc(db, 'users', user.uid, 'private_chats', peerId)),
        deleteDoc(doc(db, 'users', peerId, 'private_chats', user.uid))
      ]);
      setPrivateConversations(prev => prev.filter(c => c.peerId !== peerId));
      setPrivateMessages([]);
      setActivePrivateChat(null);
      setShowPrivateChatMenu(false);
    } catch (e) { console.error(e); setErrorMessage('تعذر حذف المحادثة. تحقق من صلاحيات Firebase.'); }
  };

  const sendPrivateChatRequest = async () => {
    if (!user || !activePrivateChat) return;
    try {
      const senderName = user.displayName || user.email?.split('@')[0] || guestName || 'عضو';
      await addDoc(collection(db, 'users', activePrivateChat.peerId, 'notifications'), {
        type: 'private_chat_request', fromUid: user.uid, fromName: senderName,
        title: 'طلب محادثة خاصة', body: `يريد ${senderName} بدء محادثة خاصة معك.`,
        isRead: false, status: 'pending', createdAt: serverTimestamp()
      });
      setActivePrivateChat(prev => prev ? { ...prev, accessMode: 'طلب_مرسل' } : prev);
      setSuccessMessage('تم إرسال طلب المحادثة، بانتظار قبول الطرف الآخر.');
      setTimeout(() => setSuccessMessage(''), 2500);
    } catch (e) { console.error(e); setErrorMessage('تعذر إرسال طلب المحادثة.'); }
  };

  const respondToPrivateChatRequest = async (note: any, accepted: boolean) => {
    if (!user || !note?.id || !note.fromUid) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'notifications', note.id), {
        status: accepted ? 'accepted' : 'rejected', isRead: true,
        responseAt: serverTimestamp()
      });
      await addDoc(collection(db, 'users', note.fromUid, 'notifications'), {
        type: 'private_chat_response', fromUid: user.uid,
        fromName: user.displayName || user.email?.split('@')[0] || 'عضو',
        title: accepted ? 'تم قبول طلب المحادثة' : 'تم رفض طلب المحادثة',
        body: accepted ? 'تم قبول طلبك. يمكنك الآن بدء المحادثة الخاصة.' : 'تم رفض طلب المحادثة الخاصة.',
        accepted, isRead: false, createdAt: serverTimestamp()
      });
      if (accepted) {
        await setDoc(doc(db, 'users', user.uid, 'private_chats', note.fromUid), {
          peerId: note.fromUid, peerName: note.fromName || 'عضو', lastMessage: '', lastMessageTime: serverTimestamp(), unreadCount: 0, requestAccepted: true
        }, { merge: true });
        await setDoc(doc(db, 'users', note.fromUid, 'private_chats', user.uid), {
          peerId: user.uid, peerName: user.displayName || user.email?.split('@')[0] || 'عضو', lastMessage: '', lastMessageTime: serverTimestamp(), unreadCount: 0, requestAccepted: true
        }, { merge: true });
      }
      setNotificationsList(prev => prev.map(n => n.id === note.id ? { ...n, status: accepted ? 'accepted' : 'rejected', isRead: true } : n));
    } catch (e) { console.error(e); setErrorMessage('تعذر معالجة طلب المحادثة.'); }
  };

  const [profileIsFriend, setProfileIsFriend] = useState(false);
  const [confirmRemoveFriend, setConfirmRemoveFriend] = useState<{ uid: string; name: string } | null>(null);

  useEffect(() => {
    const targetId = selectedProfileUser?.userId;
    if (!user || !targetId || targetId === user.uid) { setProfileIsFriend(false); return; }
    const unsub = onSnapshot(
      doc(db, 'users', user.uid, 'friends', targetId),
      (snap) => setProfileIsFriend(snap.exists()),
      () => setProfileIsFriend(false)
    );
    return () => unsub();
  }, [user?.uid, selectedProfileUser?.userId]);

  const handleSendFriendRequest = async (targetUserId: string, targetUserName: string) => {
    if (!user || user.isAnonymous) return;
    if (targetUserId === user.uid) return;
    try {
      const targetSnap = await getDoc(doc(db, 'users', targetUserId));
      if (targetSnap.exists() && targetSnap.data().role === 'Guest') return;
      if (targetSnap.exists() && targetSnap.data().friendRequestsSetting === 'إيقاف') {
        setErrorMessage('🔒 هذا المستخدم أغلق طلبات الصداقة.');
        return;
      }
    } catch (e) { console.warn(e); }
    const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
    const currentUserName = user.isAnonymous 
      ? (user.displayName || storedGuest || 'زائر') 
      : (user.displayName || user.email?.split('@')[0] || 'عضو');
    try {
      await addDoc(collection(db, 'friend_requests'), {
        fromUid: user.uid,
        fromName: currentUserName,
        toUid: targetUserId,
        toName: targetUserName,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'users', targetUserId, 'notifications'), {
        title: 'طلب صداقة جديد 👥',
        body: `أرسل لك ${currentUserName} طلب صداقة.`,
        isRead: false,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      setSelectedProfileUser(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAcceptRequest = async (request: any) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'friend_requests', request.id), { status: 'accepted' });

      const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
      const currentUserName = user.isAnonymous 
        ? (user.displayName || storedGuest || 'زائر') 
        : (user.displayName || user.email?.split('@')[0] || 'عضو');

      await setDoc(doc(db, 'users', user.uid, 'friends', request.fromUid), {
        friendUid: request.fromUid,
        name: request.fromName,
        addedAt: new Date().toISOString()
      });

      await setDoc(doc(db, 'users', request.fromUid, 'friends', user.uid), {
        friendUid: user.uid,
        name: currentUserName,
        addedAt: new Date().toISOString()
      });

      await addDoc(collection(db, 'users', request.fromUid, 'notifications'), {
        title: 'قبول طلب صداقة 🎉',
        body: `قام ${currentUserName} بقبول طلب الصداقة الخاص بك!`,
        isRead: false,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'friend_requests', requestId));
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveFriend = async (friendUid: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'friends', friendUid));
      await deleteDoc(doc(db, 'users', friendUid, 'friends', user.uid));
    } catch (e) {
      console.error(e);
    }
  };

  const handleKickUser = async (targetUid: string, minutes: number) => {
    // الطرد متاح لصاحب الموقع وOwner وSuper Admin وAdmin.
    const canKick = Boolean(user && !user.isAnonymous && (isOwner || ['Owner', 'Super Admin', 'Admin'].includes(normalizedCurrentRole)));
    if (!canKick || !targetUid || targetUid === user?.uid) return;
    const target = selectedProfileUser;
    if (target && isSiteOwnerProfile(target)) return; // لا يمكن طرد صاحب الموقع الأساسي.

    const kickUntilTime = Date.now() + minutes * 60 * 1000;
    const currentAdminName = user.displayName || user.email?.split('@')[0] || 'الإدارة';
    const targetUserName = target?.name || target?.displayName || target?.userName || 'العضو';
    const reason = 'مخالفة قوانين الشات';
    try {
      await setDoc(doc(db, 'users', targetUid), {
        kickedUntil: kickUntilTime,
        kickedBy: currentAdminName,
        kickedByUid: user.uid,
        kickReason: reason,
        kickDurationMinutes: minutes
      }, { merge: true });
      await setDoc(doc(db, 'room_presence', targetUid), {
        kickedUntil: kickUntilTime,
        kickedBy: currentAdminName,
        kickReason: reason
      }, { merge: true });

      if (selectedRoom) {
        await addDoc(collection(db, 'rooms', selectedRoom.id, 'messages'), {
          user: 'نظام الشات', userId: 'system', role: 'System', color: '#ef4444', isSystemSpecial: true,
          sysKind: 'kick', sysActorUid: user.uid, sysActorName: currentAdminName, sysTargetUid: targetUid, sysTargetName: targetUserName,
          sysAction: 'تم طرد', sysSuffix: `لمدة ${minutes} دقيقة بسبب ${reason}.`,
          text: `🚫 تم طرد ${targetUserName} بواسطة ${currentAdminName} لمدة ${minutes} دقيقة بسبب ${reason}.`,
          createdAt: serverTimestamp()
        });
      }
      await addDoc(collection(db, 'users', targetUid, 'notifications'), {
        title: 'تم طردك من الشات 🚫',
        body: `تم طردك بواسطة ${currentAdminName} لمدة ${minutes} دقيقة بسبب ${reason}. ستتمكن من العودة تلقائياً عند انتهاء المدة.`,
        isRead: false,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setSelectedProfileUser(null);
      setShowProfileMenu(false);
    } catch (e) {
      console.error('تعذر تنفيذ الطرد:', e);
      setErrorMessage('تعذر تنفيذ الطرد. تحقق من صلاحيات Firebase.');
    }
  };

  const handleUpdateUserRole = async (targetUid: string, newRole: string) => {
    if (!user || !isOwner || !targetUid || targetUid === user.uid) return;

    const normalizedNewRole = normalizeRole(newRole);

    try {
      const targetUserRef = doc(db, 'users', targetUid);
      const targetUserSnap = await getDoc(targetUserRef);
      const targetUserData = targetUserSnap.exists() ? targetUserSnap.data() : {};

      let targetEmail = String(
        targetUserData.email ||
        selectedProfileUser?.email ||
        ''
      ).trim().toLowerCase();

      if (!targetEmail) {
        try {
          const roleQuery = query(
            collection(db, 'roles_by_email'),
            where('uid', '==', targetUid)
          );
          const roleSnap = await getDocs(roleQuery);
          if (!roleSnap.empty) {
            targetEmail = String(roleSnap.docs[0].data().email || '').trim().toLowerCase();
          }
        } catch (e) {
          console.warn(e);
        }
      }

      const targetUserName =
        targetUserData.displayName ||
        selectedProfileUser?.name ||
        'المستخدم';

      const oldRole = normalizeRole(targetUserData.role || 'Member');
      const previousRole = normalizeRole(targetUserData.previousRole || 'Member');
      const isRevoke = normalizedNewRole === 'Member' || normalizedNewRole === 'Guest';
      // سحب الرتبة يعيد الحساب إلى Member فعلياً (حتى لا تبقى نفس الرتبة بسبب previousRole).
      const roleToSave = isRevoke
        ? 'Member'
        : normalizedNewRole;
      // لا تستبدل الرتبة الأصلية المحفوظة إذا كان المستخدم يملك رتبة مُهداة بالفعل.
      const roleToRestore = isRevoke
        ? null
        : ((!['Member', 'Guest'].includes(oldRole) && previousRole && !['Member', 'Guest'].includes(previousRole))
            ? previousRole
            : oldRole);

      const permissions = rolePermissions[roleToSave] || [];

      if (targetEmail) {
        await setDoc(
          doc(db, 'roles_by_email', targetEmail),
          {
            uid: targetUid,
            email: targetEmail,
            role: roleToSave,
            permissions,
            updatedAt: serverTimestamp(),
            updatedBy: user.email || user.uid
          },
          { merge: true }
        );
      }

      await setDoc(
        targetUserRef,
        {
          ...(targetEmail ? { email: targetEmail } : {}),
          role: roleToSave,
          previousRole: roleToRestore,
          permissions,
          roleUpdatedAt: new Date().toISOString()
        },
        { merge: true }
      );

      await setDoc(
        doc(db, 'room_presence', targetUid),
        {
          ...(targetEmail ? { email: targetEmail } : {}),
          role: roleToSave,
          permissions
        },
        { merge: true }
      );

      try {
        await update(ref(rdb, `users/${targetUid}`), {
          role: roleToSave,
          permissions,
          ...(targetEmail ? { email: targetEmail } : {})
        });
      } catch (rdbErr) {
        console.warn(rdbErr);
      }

      const storedGuest = localStorage.getItem('gat_guest_name') || guestName;
      const currentAdminName = user.isAnonymous 
        ? (user.displayName || storedGuest || 'المدير') 
        : (user.displayName || user.email?.split('@')[0] || 'المدير');

      const isDemote = isRevoke;
      if (selectedRoom) {
        const roomMsg = isDemote
          ? `تم سحب الرتبة من ${targetUserName} بواسطة ${currentAdminName}`
          : `تم إهداء رتبة ${roleToSave} من ${currentAdminName} إلى ${targetUserName}`;

        await addDoc(collection(db, 'rooms', selectedRoom.id, 'messages'), {
          user: 'نظام الشات',
          userId: 'system',
          text: roomMsg,
          role: 'System',
          color: isDemote ? '#ef4444' : '#eab308',
          isSystemSpecial: true,
          sysKind: isDemote ? 'revoke' : 'gift', sysActorUid: user.uid, sysActorName: currentAdminName, sysTargetUid: targetUid, sysTargetName: targetUserName,
          sysAction: isDemote ? 'تم سحب الرتبة من' : `تم إهداء رتبة ${roleToSave} إلى`, sysSuffix: '',
          createdAt: serverTimestamp()
        });
      }

      const notifTitle = isDemote ? 'تحديث الرتبة ⚠️' : 'هدايا الرتب 🎁';
      const notifBody = isDemote 
        ? `تم سحب الرتبة المُهداة وإعادتك إلى رتبتك السابقة: ${roleToSave}.`
        : `مبروك! تم إهداؤك رتبة (${roleToSave}) وتفعيل صلاحيات الحساب.`;

      await addDoc(collection(db, 'users', targetUid, 'notifications'), {
        title: notifTitle,
        body: notifBody,
        isRead: false,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      // Apply the new rank locally immediately; the users onSnapshot then keeps every client in sync.
      const rolePatch = { role: roleToSave, ...(targetEmail ? { email: targetEmail } : {}), permissions };
      setLiveUserProfiles((prev: any) => ({
        ...prev,
        [targetUid]: { ...(prev[targetUid] || {}), userId: targetUid, ...rolePatch }
      }));
      setOnlineUsersList((prev: any[]) => prev.map((u: any) =>
        (u.id === targetUid || u.userId === targetUid) ? { ...u, ...rolePatch } : u
      ));
      setRankedUsers((prev: any[]) => prev.map((u: any) =>
        (u.id === targetUid || u.userId === targetUid) ? { ...u, ...rolePatch } : u
      ));
      setMessages((prev: any[]) => prev.map((m: any) =>
        (m.userId || m.uid || m.senderId || m.authorId || m.senderUid) === targetUid
          ? { ...m, ...rolePatch }
          : m
      ));
      setSelectedProfileUser((prev: any) =>
        prev && prev.userId === targetUid ? { ...prev, ...rolePatch } : prev
      );
    } catch (e: any) {
      console.error(e);
      setErrorMessage('تعذر تغيير الرتبة. تحقق من صلاحيات Firebase.');
    }
  };

  const handleUpdateUserName = async (requestedName?: string, targetOverride?: any) => {
    const renameTarget = targetOverride || selectedProfileUser;
    if (!renameTarget) return;
    const targetUid = renameTarget.userId;
    const canRename = canRenameProfileUser(renameTarget);
    if (!canRename) { alert('لا تملك صلاحية تغيير الأسماء'); return; }
    const cleanNewName = String(requestedName ?? editingUserName).trim();
    if (!cleanNewName) return;
    if (nameLen(cleanNewName) > MAX_NAME_LEN) { alert(`أقصى طول للاسم ${MAX_NAME_LEN} حرفاً`); return; }
    if (await isDisplayNameTaken(cleanNewName, targetUid)) { alert('الاسم مستخدم'); return; }
    
    const targetEmail = String(renameTarget.email || '').trim().toLowerCase();
    const ownerEmail = ADMIN_EMAIL.trim().toLowerCase();
    const isTargetOwner = targetEmail === ownerEmail;
    const isCurrentOwner = user && (user.email || '').trim().toLowerCase() === ownerEmail;

    if (isTargetOwner && !isCurrentOwner) {
      return;
    }

    try {
      // Change only the visible name. Keep role/rank/points and the email-based
      // roles_by_email record untouched so identity and permissions remain tied to email.
      await updateDoc(doc(db, 'users', targetUid), {
        displayName: cleanNewName,
        userName: cleanNewName,
        name: cleanNewName
      });

      await setDoc(doc(db, 'room_presence', targetUid), {
        userName: cleanNewName,
        displayName: cleanNewName,
        name: cleanNewName
      }, { merge: true });

      if (user && user.uid === targetUid && !user.isAnonymous) {
        await updateProfile(user, { displayName: cleanNewName });
      }

      // Update every visible copy of this user's name immediately, without waiting for snapshots.
      const namePatch = { displayName: cleanNewName, userName: cleanNewName, name: cleanNewName };
      setLiveUserProfiles((prev: any) => ({
        ...prev,
        [targetUid]: { ...(prev[targetUid] || {}), userId: targetUid, ...namePatch }
      }));
      setOnlineUsersList((prev: any[]) => prev.map((u: any) =>
        (u.id === targetUid || u.userId === targetUid) ? { ...u, ...namePatch } : u
      ));
      setRankedUsers((prev: any[]) => prev.map((u: any) =>
        (u.id === targetUid || u.userId === targetUid) ? { ...u, ...namePatch } : u
      ));
      setMessages((prev: any[]) => prev.map((m: any) =>
        (m.userId || m.uid || m.senderId || m.authorId || m.senderUid) === targetUid
          ? { ...m, user: cleanNewName, name: cleanNewName, displayName: cleanNewName }
          : m
      ));
      // Persist the new name in historical room messages too.
      try {
        const historicalMessages = await getDocs(query(collectionGroup(db, 'messages'), where('userId', '==', targetUid)));
        await Promise.all(historicalMessages.docs.map(messageDoc => updateDoc(messageDoc.ref, {
          user: cleanNewName, name: cleanNewName, displayName: cleanNewName
        })));
      } catch (historyError) {
        console.warn('Could not update every historical message; check Firestore rules for collection-group message updates.', historyError);
      }
      setSelectedProfileUser((prev: any) => prev && prev.userId === targetUid
        ? { ...prev, name: cleanNewName, displayName: cleanNewName, userName: cleanNewName }
        : prev
      );
      setIsEditingNameActive(false);
    } catch (e: any) {
      console.error(e);
    }
  };

  // رقم ملف شخصي ثابت لكل عضو (9 أرقام) للحفظ والتمييز
  const assignProfileNumber = async (uid: string) => {
    try {
      for (let salt = 0; salt < 6; salt++) {
        const candidate = String(fnvNum(salt === 0 ? uid : `${uid}:${salt}`));
        const taken = await getDocs(query(collection(db, 'users'), where('profileNumber', '==', candidate), limit(2)));
        if (taken.docs.some(d => d.id !== uid)) continue;
        await updateDoc(doc(db, 'users', uid), { profileNumber: candidate });
        return;
      }
    } catch (e) {
      console.warn('assignProfileNumber', e);
      profileNumberAssigningRef.current = false;
    }
  };

  // حضور صاحب الملف المفتوح لحظياً (الغرفة الحالية + آخر تواجد)
  useEffect(() => {
    const uid = selectedProfileUser?.userId || selectedProfileUser?.id;
    if (!uid || uid === 'guest_id') { setProfilePresence(null); return; }
    const unsub = onValue(ref(rdb, `presence/${uid}`), (snap) => setProfilePresence(snap.val() || null), () => setProfilePresence(null));
    return () => unsub();
  }, [selectedProfileUser?.userId, selectedProfileUser?.id]);

  // فتح الملف مباشرة من رابطه: ...#id100315488 (بحث مباشر بدل تحميل كل الأعضاء)
  useEffect(() => {
    if (!user) return;
    const m = String(window.location.hash || '').match(/^#id(\d{1,12})$/);
    if (!m || profileHashOpenedRef.current === m[1]) return;
    profileHashOpenedRef.current = m[1];
    (async () => {
      try {
        const cache: any = liveProfilesRef.current || {};
        let uid: string | undefined = m[1] === '1'
          ? Object.keys(cache).find(k => String(cache[k]?.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase())
          : Object.keys(cache).find(k => profileNumFor(k, cache[k]?.profileNumber) === m[1]);
        let prof: any = uid ? cache[uid] : null;
        if (!uid) {
          const snap = m[1] === '1'
            ? await getDocs(query(collection(db, 'users'), where('email', '==', ADMIN_EMAIL), limit(1)))
            : await getDocs(query(collection(db, 'users'), where('profileNumber', '==', m[1]), limit(1)));
          const d = snap.docs[0];
          if (d) { uid = d.id; prof = buildLiveProfile(d.id, d.data()); liveProfilesRef.current = { ...liveProfilesRef.current, [d.id]: prof }; scheduleProfilesFlush(); }
        }
        if (uid) void openUserProfile({ ...(prof || {}), userId: uid, id: uid });
      } catch (e) { console.warn('تعذر فتح الملف من الرابط', e); }
    })();
  }, [user]);

  // قائمة صغيرة عند الضغط على أي مستخدم: محادثة خاصة / عرض الملف الشخصي
  const showUserTapMenu = (e: React.MouseEvent, uData: any, before?: () => void) => {
    const targetId = uData?.userId || uData?.uid || uData?.id;
    if (!targetId || targetId === 'guest_id' || targetId === user?.uid) {
      if (before) before();
      void openUserProfile(uData);
      return;
    }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setUserTapMenu({ rowTop: r.top, rowBottom: r.bottom, left: r.left, u: uData, before });
  };

  const openUserProfile = async (uData: any) => {
    const targetId = uData.userId || uData.uid || uData.id || 'guest_id';
    let userEmail = uData.email || '';

    let fetchedData = {
      userId: targetId,
      name: uData.name || uData.user || uData.userName || 'زائر',
      role: String(uData.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(uData.role || (targetId === user?.uid && user?.isAnonymous ? 'Guest' : 'Member')),
      age: uData.age || (targetId === user?.uid ? profileAge : 'عدم إظهار'),
      gender: uData.gender || (targetId === user?.uid ? profileGender : 'غير محدد'),
      relationship: uData.relationship || (targetId === user?.uid ? profileRelationship : 'عدم إظهار'),
      country: uData.country || (targetId === user?.uid ? profileCountry : 'غير محدد'),
      joinedDate: uData.joinedDate || (targetId === user?.uid ? userJoinedDate : ''),
      roomName: uData.roomName || uData.currentRoomName || '',
      lastSeen: uData.lastSeen || '',
      lastSeenAt: Number(uData.lastSeenAt || 0),
      profileNumber: uData.profileNumber || '',
      points: uData.points ?? 0,
      nextLevelPoints: 2000,
      friendsVisibilitySetting: uData.friendsVisibilitySetting || 'الجميع',
      pointsVisibilitySetting: uData.pointsVisibilitySetting || 'الجميع',
      privateChatSetting: uData.privateChatSetting || 'تشغيل',
      friendRequestsSetting: uData.friendRequestsSetting || 'تشغيل',
      email: userEmail,
      avatarUrl: uData.avatarUrl || '',
      coverUrl: uData.coverUrl || '',
      profileSongUrl: uData.profileSongUrl || '',
      nameColor: uData.nameColor || '#2563eb',
      nameColorChosen: uData.nameColorChosen === true,
      nameStyle: uData.nameStyle || 'normal',
      profileBgColor: uData.profileBgColor || '#ffffff'
    };

    if (targetId && targetId !== 'guest_id') {
      try {
        const userSnap = await getDoc(doc(db, 'users', targetId));
        if (userSnap.exists()) {
          const data = userSnap.data();
          fetchedData = {
            ...fetchedData,
            name: data.displayName || fetchedData.name,
            role: String(data.email || uData.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(data.role || fetchedData.role),
            age: data.age || '',
            gender: data.gender || '',
            relationship: data.relationship || '',
            country: data.country || '',
            joinedDate: data.joinedDate || '',
            roomName: data.currentRoomName || fetchedData.roomName,
            lastSeen: data.lastSeen || fetchedData.lastSeen,
            lastSeenAt: Number(data.lastSeenAt || fetchedData.lastSeenAt || 0),
            profileNumber: data.profileNumber || fetchedData.profileNumber || '',
            points: data.points ?? fetchedData.points,
            nextLevelPoints: 2000,
            friendsVisibilitySetting: data.friendsVisibilitySetting || fetchedData.friendsVisibilitySetting,
            pointsVisibilitySetting: data.pointsVisibilitySetting || fetchedData.pointsVisibilitySetting,
            privateChatSetting: data.privateChatSetting || fetchedData.privateChatSetting,
            friendRequestsSetting: data.friendRequestsSetting || fetchedData.friendRequestsSetting,
            email: data.email || fetchedData.email || '',
            avatarUrl: data.avatarUrl || fetchedData.avatarUrl,
            coverUrl: data.coverUrl || fetchedData.coverUrl,
            profileSongUrl: data.profileSongUrl || fetchedData.profileSongUrl || '',
            nameColor: data.nameColor || fetchedData.nameColor,
            nameColorChosen: data.nameColorChosen === true || fetchedData.nameColorChosen === true,
            nameStyle: data.nameStyle || fetchedData.nameStyle,
            profileBgColor: data.profileBgColor || fetchedData.profileBgColor
          };
        }

        if (!fetchedData.email) {
          try {
            const roleQuery = query(
              collection(db, 'roles_by_email'),
              where('uid', '==', targetId)
            );
            const roleSnap = await getDocs(roleQuery);
            if (!roleSnap.empty) {
              const roleData = roleSnap.docs[0].data();
              fetchedData.email = roleData.email || fetchedData.email;
            }
          } catch (e) {
            console.warn(e);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    setEditingUserName(fetchedData.name);
    setIsEditingNameActive(false);
    setSelectedProfileUser(fetchedData);
  };

  useEffect(() => {
    if (!selectedProfileUser?.userId || selectedProfileUser.userId === 'guest_id') return;
    const targetRef = doc(db, 'users', selectedProfileUser.userId);
    const unsubscribe = onSnapshot(targetRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      setSelectedProfileUser((prev: any) => {
        if (!prev || prev.userId !== selectedProfileUser.userId) return prev;
        return {
          ...prev,
          name: data.displayName || prev.name || 'مستخدم',
          role: String(data.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(data.role || prev.role),
          age: data.age || '',
          gender: data.gender || '',
          relationship: data.relationship || '',
          country: data.country || '',
          joinedDate: data.joinedDate || '',
          roomName: data.currentRoomName || '',
          lastSeen: data.lastSeen || prev.lastSeen || '',
          lastSeenAt: Number(data.lastSeenAt || prev.lastSeenAt || 0),
          profileNumber: data.profileNumber || prev.profileNumber || '',
          points: data.points ?? 0,
          friendsVisibilitySetting: data.friendsVisibilitySetting || prev.friendsVisibilitySetting,
          pointsVisibilitySetting: data.pointsVisibilitySetting || prev.pointsVisibilitySetting,
          privateChatSetting: data.privateChatSetting || prev.privateChatSetting,
          friendRequestsSetting: data.friendRequestsSetting || prev.friendRequestsSetting,
          avatarUrl: data.avatarUrl || '',
          coverUrl: data.coverUrl || '',
          profileSongUrl: data.profileSongUrl || '',
          nameColor: data.nameColor || '',
          nameColorChosen: data.nameColorChosen === true,
          nameStyle: data.nameStyle || undefined,
          profileBgColor: data.profileBgColor || ''
        };
      });
    });
    return () => unsubscribe();
  }, [selectedProfileUser?.userId]);

  useEffect(() => {
    if (selectedProfileUser && selectedProfileUser.profileSongUrl) {
      const timer = setTimeout(() => {
        playProfileSong(selectedProfileUser.profileSongUrl);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      stopProfileSong();
    }
  }, [selectedProfileUser]);

  useEffect(() => {
    return () => {
      stopProfileSong();
    };
  }, []);

  const filteredOnlineUsers = onlineUsersList.filter(u => (!selectedRoom || u.roomId === selectedRoom.id) && u.name.toLowerCase().includes(searchQuery.toLowerCase())).sort((a,b) => { const rank=(u:any)=>{const r=normalizeRole(u.role); if(String(u.email||'').toLowerCase()===ADMIN_EMAIL.toLowerCase()) return 1; if(r==='Super Admin') return 2; if(r==='Admin') return 3; if(r==='Owner') return 4; if(r==='Member'||r==='Premium') return 5; return 6;}; return rank(a)-rank(b); });
  const filteredFriendsList = friendsList.filter(f => f.name.toLowerCase().includes(friendsSearchQuery.toLowerCase()));

  const totalUnreadMessages = privateConversations.reduce((acc, curr) => acc + (curr.unreadCount || 0), 0);
  const unreadNotificationsCount = notificationsList.filter(n => !n.isRead).length;

  const renderYouTubeText = (text: string) => {
    const re = new RegExp(YT_LINK_SRC, 'gi');
    const out: React.ReactNode[] = [];
    let last = 0; let k = 0; let mt: RegExpExecArray | null;
    while ((mt = re.exec(text)) !== null) {
      const embed = extractYouTubeEmbedUrl(mt[0]);
      if (!embed) continue;
      if (mt.index > last) out.push(<React.Fragment key={'t' + (k++)}>{renderBadgeText(text.slice(last, mt.index))}</React.Fragment>);
      out.push(<React.Fragment key={'y' + (k++)}><YouTubeChip onClick={() => openYouTube(embed)} /></React.Fragment>);
      last = mt.index + mt[0].length;
    }
    if (last < text.length) out.push(<React.Fragment key={'t' + (k++)}>{renderBadgeText(text.slice(last))}</React.Fragment>);
    return out;
  };
  const renderBadgeText = (text: string) => {
    const badgeRegex = /\(#\s*([^#]+)\s*#\)/g;
    const parts: (string | React.ReactNode)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = badgeRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }
      parts.push(
        <span 
          key={match.index} 
          style={{
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            fontSize: '10px',
            fontWeight: 'bold',
            padding: '1px 5px',
            borderRadius: '4px',
            border: '1px solid #fca5a5',
            display: 'inline-block',
            margin: '0 4px'
          }}
        >
          {match[1]}
        </span>
      );
      lastIndex = badgeRegex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }
    const mentionNames = getMentionNames();
    return renderRichText(parts.length > 0 ? parts : [text], mentionNames);
  };

  const hasSavedRoomOrSession = Boolean(
    localStorage.getItem('gat_current_room_id') || 
    localStorage.getItem('gat_guest_name') || 
    auth.currentUser
  );

  if (loading && !hasSavedRoomOrSession) {
    return (
      <div className="auth-screen loading-screen" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100dvh', backgroundColor: '#000000', color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }}>
        <style>{THEME_3D_CSS}</style>
        جاري تحميل الشات... 💬
      </div>
    );
  }

  if (!user && !loading) {
    return (
      <div className="auth-screen" style={{ backgroundColor: '#000000', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100dvh', padding: '16px', direction: 'rtl', boxSizing: 'border-box' }}>
        <style>{THEME_3D_CSS}</style>
        <div className={`auth-card${authMode === 'menu' ? ' menu-mode' : ''}`} style={{ width: '100%', maxWidth: '380px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {errorMessage && <div style={{ color: '#ef4444', fontSize: '11px', background: 'rgba(239,68,68,0.15)', padding: '10px', borderRadius: '8px', marginBottom: '10px', border: '1px solid rgba(239,68,68,0.3)' }}>{errorMessage}</div>}
          {successMessage && <div style={{ color: '#22c55e', fontSize: '11px', background: 'rgba(34,197,94,0.15)', padding: '10px', borderRadius: '8px', marginBottom: '10px', border: '1px solid rgba(34,197,94,0.3)' }}>{successMessage}</div>}

          {authMode === 'menu' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button 
                onClick={() => { setAuthMode('register'); setErrorMessage(''); setSuccessMessage(''); }}
                style={{ width: '100%', padding: '14px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}
              >
                <span style={{ width: 34, height: 34, borderRadius: 11, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg></span>
                <span>إنشاء حساب جديد</span>
              </button>

              <button 
                onClick={() => { setAuthMode('login'); setErrorMessage(''); setSuccessMessage(''); }}
                style={{ width: '100%', padding: '14px 16px', background: '#3a3d4a', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}
              >
                <span style={{ width: 34, height: 34, borderRadius: 11, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /></svg></span>
                <span>تسجيل الدخول</span>
              </button>

              <button 
                onClick={() => { setAuthMode('guest'); setErrorMessage(''); setSuccessMessage(''); }}
                style={{ width: '100%', padding: '14px 16px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}
              >
                <span style={{ width: 34, height: 34, borderRadius: 11, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg></span>
                <span>الدخول كزائر</span>
              </button>
            </div>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>الاسم المستعار</label>
                <input type="text" value={displayName} onChange={(e) => setDisplayName(clampName(e.target.value))} required placeholder="اكتب اسمك..." style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>
              
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>اختر الدولة</label>
                <CountryPicker value={selectedCountry} onChange={setSelectedCountry} />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>البريد الإلكتروني</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@gmail.com" dir="ltr" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
                {email.trim() && !isValidGmail(email) ? <div style={{ fontSize: '11px', color: '#dc2626', marginTop: '4px', fontWeight: 'bold' }}>يجب أن يكون البريد بصيغة name@gmail.com</div> : null}
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>كلمة المرور</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>
              
              <button type="submit" style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', marginTop: '6px' }}>إنشاء حساب</button>
              <button type="button" onClick={() => setAuthMode('menu')} style={{ background: 'transparent', color: '#94a3b8', border: 'none', padding: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>← رجوع للقائمة الرئيسية</button>
            </form>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>البريد الإلكتروني</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>كلمة المرور</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>

              <div style={{ textAlign: 'left', marginTop: '-2px' }}>
                <button type="button" onClick={() => { setAuthMode('forgot'); setErrorMessage(''); setSuccessMessage(''); }} style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', padding: 0 }}>
                  هل نسيت كلمة المرور؟
                </button>
              </div>

              <button type="submit" style={{ background: '#1e293b', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', marginTop: '4px' }}>تسجيل الدخول</button>
              <button type="button" onClick={() => setAuthMode('menu')} style={{ background: 'transparent', color: '#94a3b8', border: 'none', padding: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>← رجوع للقائمة الرئيسية</button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.5' }}>
                أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً لإعادة تعيين كلمة المرور فوراً.
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>البريد الإلكتروني</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>
              <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>إرسال رابط الاستعادة</button>
              <button type="button" onClick={() => setAuthMode('login')} style={{ background: 'transparent', color: '#94a3b8', border: 'none', padding: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>← العودة لتسجيل الدخول</button>
            </form>
          )}

          {authMode === 'guest' && (
            <form onSubmit={handleGuestLogin} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>اسم الزائر</label>
                <input type="text" value={guestName} onChange={(e) => setGuestName(clampName(e.target.value))} required placeholder="اكتب اسمك المستعار..." style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff' }} />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>الجنس</label>
                  <select value={selectedGender} onChange={(e) => setSelectedGender(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff', cursor: 'pointer' }}>
                    <option value="ذكر" style={{ background: '#0b141a', color: '#fff' }}>ذكر</option>
                    <option value="أنثى" style={{ background: '#0b141a', color: '#fff' }}>أنثى</option>
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>العمر</label>
                  <select value={selectedAge} onChange={(e) => setSelectedAge(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', fontSize: '12px', boxSizing: 'border-box', background: '#111b21', color: '#fff', cursor: 'pointer' }}>
                    {GUEST_AGE_OPTIONS.map(a => (<option key={a} value={a} style={{ background: '#0b141a', color: '#fff' }}>{a}</option>))}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>اختر الدولة</label>
                <CountryPicker value={selectedCountry} onChange={setSelectedCountry} />
              </div>
              <button type="submit" style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', marginTop: '6px' }}>دخول زائر</button>
              <button type="button" onClick={() => setAuthMode('menu')} style={{ background: 'transparent', color: '#94a3b8', border: 'none', padding: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>← رجوع للقائمة الرئيسية</button>
            </form>
          )}

        </div>
      </div>
    );
  }

  if (userKickedUntil && userKickedUntil > Date.now()) {
    const minutes = Math.floor(kickTimeLeft / 60);
    const seconds = kickTimeLeft % 60;
    return (
      <div style={{ height: '100dvh', width: '100vw', backgroundColor: '#0b141a', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '20px', textAlign: 'center', direction: 'rtl' }}>
        <div style={{ fontSize: '56px', marginBottom: '16px' }}>🚫</div>
        <h2 style={{ color: '#ef4444', marginBottom: '10px', fontSize: '16px' }}>أنت مطرود من الشات مؤقتاً</h2>
        <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '20px' }}>تم طردك من قبل إدارة الموقع. ستتمكن من العودة فور انتهاء الوقت أدناه.</p>
        <div style={{ backgroundColor: '#1e293b', padding: '16px 28px', borderRadius: '12px', border: '1px solid #334155', fontSize: '18px', fontWeight: 'bold', color: '#38bdf8' }}>
          ستعود بعد: {minutes} دقيقة و {seconds} ثانية
        </div>
      </div>
    );
  }

  const isSelfProfile = Boolean(user && selectedProfileUser && user.uid === selectedProfileUser.userId);

  const getRoleLabel = (profileUser: any) => {
    const email = String(profileUser?.email || '').trim().toLowerCase();
    const role = email === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(profileUser?.role);
    if (role === 'Site Owner') return '🏆 صاحب الموقع';
    if (role === 'Guest') return 'زائر';
    if (role === 'Owner') return '🏆 Owner';
    if (role === 'Super Admin') return '🛡️ Super Admin';
    if (role === 'Admin') return '👑 Admin';
    if (role === 'Premium') return '💎 Premium';
    return 'Member';
  };

  // رتبة صاحب الملف الشخصي (مع الأخذ بالبيانات الحية)
  const getProfileRank = (u: any) => {
    const live: any = liveUserProfiles[u?.userId] || {};
    const email = String(live.email || u?.email || '').trim().toLowerCase();
    if (email === ADMIN_EMAIL.trim().toLowerCase()) return 'Site Owner';
    if (u?.userId && u.userId === user?.uid && user?.isAnonymous) return 'Guest';
    return normalizeRole(live.role || u?.role);
  };

  // مستوى العضو من نقاطه: كل 100 نقطة = مستوى جديد (المستوى 1 عند 0 نقطة).
  const getUserLevelInfo = (u: any) => {
    const live: any = { ...(u || {}), ...(liveUserProfiles[u?.userId || u?.id] || {}) };
    return getMemberLevelInfo(live.points, live.levelUnlocked10 === true);
  };
  const viewerLive: any = user ? (liveUserProfiles[user.uid] || {}) : {};
  const viewerLevel = user && !user.isAnonymous ? getMemberLevelInfo(viewerLive.points, viewerLive.levelUnlocked10 === true).level : 0;
  // إهداء النقاط ومشاركة/فتح روابط اليوتيوب: لأصحاب الرتب، وللأعضاء المسجلين من المستوى 20 وما فوق.
  const canGiftPoints = Boolean(user && !user.isAnonymous && (hasRankForCustomization || viewerLevel >= 20));
  const canUseYouTube = Boolean(user && !user.isAnonymous && (hasRankForCustomization || viewerLevel >= 20));

  // كل 3 أحرف تكتبها = نقطة واحدة (للأعضاء وأصحاب الرتب، وبدون احتساب الروابط والمسافات).
  const awardTypingPoints = async (text: string) => {
    if (!user || user.isAnonymous) return;
    const chars = Array.from(String(text || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, '')).length;
    const total = typingRemainderRef.current + chars;
    const pts = Math.floor(total / 3);
    typingRemainderRef.current = total % 3;
    if (pts <= 0) return;
    try { await updateDoc(doc(db, 'users', user.uid), { points: increment(pts) }); } catch (e) { console.error(e); }
  };

  // رفع عضو مسجل إلى المستوى 10 (أو إلغاء الرفع): صاحب الموقع وSuper Admin فقط.
  const handleSetMemberLevel10 = async (targetUid: string, unlock: boolean) => {
    if (!user || !(isOwner || normalizedCurrentRole === 'Super Admin') || !targetUid || targetUid === user.uid) return;
    try {
      await setDoc(doc(db, 'users', targetUid), { levelUnlocked10: unlock }, { merge: true });
      setSelectedProfileUser((prev: any) => (prev && (prev.userId || prev.id) === targetUid) ? { ...prev, levelUnlocked10: unlock } : prev);
      setSuccessMessage(unlock ? '✅ تم رفع العضو إلى المستوى 10' : '✅ تم إلغاء رفع المستوى');
    } catch (e) {
      console.error(e);
      setErrorMessage('❌ تعذر تحديث المستوى.');
    }
  };

  const sendGiftPoints = async () => {
    const amount = Number(giftAmount);
    const targetUid = selectedProfileUser?.userId;
    if (!user || user.isAnonymous || !canGiftPoints || !targetUid || targetUid === user.uid || !(amount > 0)) return;
    const cost = Math.ceil(amount * 1.5);
    setGiftBusy(true);
    try {
      await runTransaction(db, async (tx) => {
        const senderRef = doc(db, 'users', user.uid);
        const targetRef = doc(db, 'users', targetUid);
        const senderSnap = await tx.get(senderRef);
        const targetSnap = await tx.get(targetRef);
        const senderPoints = Number((senderSnap.data() as any)?.points || 0);
        if (senderPoints < cost) throw new Error('NOT_ENOUGH_POINTS');
        tx.update(senderRef, { points: senderPoints - cost });
        tx.update(targetRef, { points: Number((targetSnap.data() as any)?.points || 0) + amount });
      });
      setGiftAmount('0');
      setSuccessMessage(`✅ تم إهداء ${amount} نقطة (خُصم ${cost} من نقاطك)`);
    } catch (e: any) {
      setErrorMessage(e?.message === 'NOT_ENOUGH_POINTS' ? `⚠️ نقاطك لا تكفي، تحتاج ${cost} نقطة.` : '❌ تعذر إهداء النقاط.');
    } finally {
      setGiftBusy(false);
    }
  };

  const profileAvatarRight = (u: any) => canDisplayProfileCustomization(u) && !['Premium', 'Admin'].includes(getProfileRank(u));

  // سطر الرتبة في ترويسة الملف: الاسم الإنجليزي + نفس أيقونة الرتبة + علامة التوثيق (نفس المكونات المستخدمة في كل الأماكن)
  const renderProfileRankLine = (u: any) => {
    const rank = getProfileRank(u);
    if (rank === 'Member') {
      const lvl = getUserLevelInfo(u).level;
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#fff', fontWeight: 700, fontSize: 16, lineHeight: 1, whiteSpace: 'nowrap' }}>
          <span>عضو رتبة {lvl}</span>
          <VerifiedCheck size={22} />
        </span>
      );
    }
    if (rank === 'Guest') return 'زائر';
    if (!['Premium', 'Super Admin', 'Admin', 'Site Owner', 'Owner'].includes(rank)) return getRoleLabel(u);
    const compact = profileAvatarRight(u);
    const isOwnerRank = rank === 'Site Owner' || rank === 'Owner';
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: compact ? 5 : 6, color: '#fff', fontWeight: 700, fontSize: compact ? 14 : 16, lineHeight: 1, whiteSpace: 'nowrap' }}>
        <span>{rank === 'Site Owner' ? 'صاحب الموقع' : rank}</span>
        <RankIcon rank={rank} size={compact ? 22 : 26} />
        <VerifiedCheck size={compact ? 18 : 22} />
      </span>
    );
  };

  const getRoleTag = (profileUser: any) => {
    const email = String(profileUser?.email || '').trim().toLowerCase();
    const role = email === ADMIN_EMAIL.trim().toLowerCase() ? 'Site Owner' : normalizeRole(profileUser?.role);
    if (role === 'Site Owner' || role === 'Owner') return <RankBadge rank={role} size={20} />;
    if (role === 'Super Admin' || role === 'Admin' || role === 'Premium') return <RankBadge rank={role} size={20} />;
    return '';
  };

  const getCountryLabel = (profileUser: any) => {
    const country = String(profileUser?.country || '').trim();
    if (!country || country === 'عدم إظهار' || country === 'غير محدد') return '';
    return country;
  };

  const getOnlineNameParts = (profileUser: any) => {
    const name = String(profileUser?.name || 'مستخدم').trim();
    const country = getCountryLabel(profileUser);
    const flag = country ? (String(profileUser?.flag || '').trim() || getCountryFlag(country)) : '';
    const tag = getRoleTag(profileUser);
    return { name, flag, country, tag };
  };

  // تخصيص الوسائط الشخصية (الصورة/الغلاف/الأغنية) متاح فقط لصاحب الموقع
  // وAdmin وSuper Admin وPremium، وكل عمليات الإضافة والتغيير والحذف تتم من الإعدادات فقط.
  // التخصيص يخص حساب المستخدم الحالي فقط، لذلك يعمل من نافذة الإعدادات
  // حتى عندما لا يكون هناك ملف شخصي مفتوح (selectedProfileUser = null).
  const canCustomizeMedia = Boolean(
    user &&
    !user.isAnonymous &&
    (isOwner || ['Admin', 'Super Admin', 'Premium'].includes(normalizedCurrentRole))
  );

  // العضو المسجل يمكنه تغيير الصورة الشخصية فقط.
  // صاحب الموقع والرتب المحددة يمكنهم جميع التخصيصات. الزائر لا يملك أي تخصيص.
  const canEditAvatar = Boolean(user && !user.isAnonymous && (hasRankForCustomization || normalizedCurrentRole === 'Member'));
  const canEditCover = canCustomizeMedia;
  const canAddSong = canCustomizeMedia;

  const targetUserEmail = String(selectedProfileUser?.email || '').trim().toLowerCase();
  const ownerEmailClean = ADMIN_EMAIL.trim().toLowerCase();
  const isTargetProfileOwner = targetUserEmail === ownerEmailClean || selectedProfileUser?.role === 'Owner';
  const isViewerOwner = user && (user.email || '').trim().toLowerCase() === ownerEmailClean;
  const canModifyTargetName = isSuperAdmin && (!isTargetProfileOwner || isViewerOwner);

  // ===== الرسائل الخاصة: واجهة النصف شاشة / الشاشة الكاملة =====
  const privateSheetPos: React.CSSProperties = privateFullScreen ? { top: 0, bottom: 0 } : { top: '50%', bottom: 0 };
  const icoX = (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>);
  const icoDots = (<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>);
  const icoMax = (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>);
  const icoMin = (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>);
  const icoBack = (<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16M14 6l6 6-6 6" /></svg>);
  const privateIconBtn: React.CSSProperties = { background: 'transparent', border: 0, padding: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  const privateHeaderActions = (onDots: () => void) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <button type="button" aria-label={privateFullScreen ? 'تصغير إلى نصف الشاشة' : 'تكبير إلى شاشة كاملة'} onClick={() => setPrivateFullScreen(v => !v)} style={privateIconBtn}>{privateFullScreen ? icoMin : icoMax}</button>
      <button type="button" aria-label="المزيد" onClick={onDots} style={privateIconBtn}>{icoDots}</button>
    </div>
  );
  const renderPrivateName = (peerId: string, fallback: string, size: number, plainColor: string) => {
    const prof: any = liveUserProfiles[peerId] || {};
    const shownName = prof.displayName || prof.userName || prof.name || fallback || 'مستخدم';
    const styled = canDisplayProfileCustomization(prof);
    const sp: any = styled ? getNameStyleProps(prof.nameStyle || 'normal', prof.nameColor || '#2563eb') : (hasPlainNameColor(prof) ? { color: prof.nameColor } : { color: plainColor });
    return <span {...(styled ? crystalProps(shownName) : {})} style={{ fontSize: size, fontWeight: 700, display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', ...sp }}>{shownName}</span>;
  };
  const renderPrivateAvatar = (peerId: string, size: number, fallbackUrl?: string) => {
    const prof: any = liveUserProfiles[peerId] || {};
    return (
      <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: '#dfe3e8', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {(prof.avatarUrl || fallbackUrl)
          ? <img src={prof.avatarUrl || fallbackUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 21c0-4.6 3.8-7.5 8.5-7.5s8.5 2.9 8.5 7.5z" /></svg>}
      </div>
    );
  };
  const PRIVATE_CHAT_BG = "#f4f5f7 url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='none' stroke='%23dcdfe3' stroke-width='2'%3E%3Ccircle cx='20' cy='20' r='7'/%3E%3Cpath d='M70 15l4 8 9 1-6 6 2 9-9-5-8 5 2-9-7-6 9-1z'/%3E%3Cpath d='M95 70h14M102 63v14'/%3E%3Crect x='20' y='75' width='18' height='14' rx='3'/%3E%3Cpath d='M60 95q8-10 16 0t16 0'/%3E%3C/g%3E%3C/svg%3E\")";

  // ===== المنشورات (الأخبار + حائط الأصدقاء) بتصميم موحد =====
  const G = '#6b7280';
  const svgI = (children: React.ReactNode, size = 24, stroke = G, fill = 'none', sw = 1.9) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>{children}</svg>
  );
  const icoSmileG = svgI(<><circle cx="12" cy="12" r="9" /><path d="M8.2 14.2c.9 1.3 2.2 2 3.8 2s2.9-.7 3.8-2" /><circle cx="9.2" cy="10" r=".7" fill={G} /><circle cx="14.8" cy="10" r=".7" fill={G} /></>, 20, G, 'none', 1.8);
  const icoCommentG = svgI(<path d="M21 12a8.5 8.5 0 0 1-12.2 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z" />, 20, G, 'none', 1.8);
  const icoCommentOffG = svgI(<><path d="M21 12a8.5 8.5 0 0 1-12.2 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z" /><path d="M3 3l18 18" /></>, 20, '#9ca3af', 'none', 1.8);
  const icoPeopleG = svgI(<><circle cx="9" cy="8" r="3.2" /><path d="M2.5 19c0-3.4 2.9-5.5 6.5-5.5s6.5 2.1 6.5 5.5z" /><circle cx="17" cy="9" r="2.6" /><path d="M16.2 13.6c3 .1 5.3 1.7 5.3 4.9h-4.4c0-1.9-.3-3.5-.9-4.9z" /></>, 20, G, G, 0);
  const icoDotsG = svgI(<><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></>, 20, G, G, 0);
  const icoSearchC = svgI(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>, 21, '#13acd0', 'none', 2.4);
  const icoCloseD = svgI(<path d="M5 5l14 14M19 5L5 19" />, 21, '#111827', 'none', 2.4);
  const icoRefreshD = svgI(<><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v5h-5" /></>, 18, '#111827', 'none', 2.2);
  const icoImageG = svgI(<><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M4 18l5-5 4 4 3-3 4 4" /></>, 22, G, 'none', 1.9);
  const icoSlidersG = svgI(<><path d="M4 7h9M19 7h1M4 12h3M13 12h7M4 17h10M20 17h0" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="12" r="2.2" /><circle cx="17" cy="17" r="2.2" /></>, 22, G, 'none', 1.9);
  const icoPlaneW = svgI(<><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></>, 17, '#ffffff', 'none', 2);
  const renderReactionIcon = (key: string, size = 26) => {
    if (key === 'like') return <span style={{ width: size, height: size, borderRadius: '50%', background: '#1877f2', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="#fff"><path d="M2 10h4v11H2zM8 21V10l4.5-8c1.4 0 2.5 1.1 2.5 2.5V9h5.2c1.2 0 2.1 1.1 1.9 2.3l-1.4 8c-.2 1-1 1.7-2 1.7H8z" /></svg></span>;
    if (key === 'love') return <span style={{ width: size, height: size, borderRadius: '50%', background: '#e11d48', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="#fff"><path d="M12 21s-8-5.2-9.3-10C1.8 7.5 4 4.5 7 4.5c2 0 3.6 1 5 3 1.4-2 3-3 5-3 3 0 5.2 3 4.3 6.5C20 15.8 12 21 12 21z" /></svg></span>;
    const r = REACTIONS.find(x => x.key === key);
    return <span style={{ fontSize: size * 0.95, lineHeight: 1, flexShrink: 0 }}>{r ? r.emoji : '👍'}</span>;
  };

  const renderPostCard = (o: any) => {
    const rx = getPostReactions(o.post);
    const myKey = user ? rx[user.uid] : undefined;
    const counts: Record<string, number> = {};
    Object.values(rx).forEach(k => { counts[k] = (counts[k] || 0) + 1; });
    const chips = REACTIONS.filter(r => counts[r.key]).sort((a, b) => counts[b.key] - counts[a.key]);
    const total = Object.keys(rx).length;
    const comments: any[] = o.comments || [];
    const closed = !!o.post.commentsClosed;
    const expanded = !!expandedComments[o.id];
    const myReaction = myKey ? REACTIONS.find(r => r.key === myKey) : null;
    const menuItems: { label: string; onClick: () => void; danger?: boolean }[] = [];
    if (o.canManage && o.onToggleComments) menuItems.push({ label: closed ? '💬 فتح التعليقات' : '🔒 إغلاق التعليقات', onClick: o.onToggleComments });
    if (o.onPin) menuItems.push({ label: o.pinned ? '📌 إلغاء التثبيت' : '📌 تثبيت المنشور', onClick: o.onPin });
    if (o.onDelete) menuItems.push({ label: '🗑 حذف المنشور', onClick: o.onDelete, danger: true });
    const canViewComments = !closed || comments.length > 0;
    return (
      <article key={o.id} style={{ padding: '14px 14px 4px', borderBottom: '1px solid #e5e7eb', background: '#fff', position: 'relative' }}>
        {o.pinned && <div style={{ fontSize: 12, color: '#92400e', marginBottom: 6 }}>📌 منشور مثبت</div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div onClick={() => openUserProfile({ ...(liveUserProfiles[o.authorId] || {}), userId: o.authorId, id: o.authorId, name: o.authorName })} style={{ cursor: 'pointer', display: 'flex' }}>{renderPrivateAvatar(o.authorId, 38, o.authorAvatar)}</div>
          <div onClick={() => openUserProfile({ ...(liveUserProfiles[o.authorId] || {}), userId: o.authorId, id: o.authorId, name: o.authorName })} style={{ flex: 1, minWidth: 0, textAlign: 'right', cursor: 'pointer' }}>
            <div style={{ overflow: 'hidden', padding: '1px 3px', textAlign: 'right' }}>{renderPrivateName(o.authorId, o.authorName, 15, '#111827')}</div>
            <div style={{ fontSize: 12, color: '#8b95a1' }}>{fmtPostTime(o.createdAt)}</div>
          </div>
          {menuItems.length > 0 && (
            <div style={{ position: 'relative' }}>
              <button type="button" aria-label="خيارات المنشور" onClick={() => { setReactPickerFor(null); setPostMenuFor(postMenuFor === o.id ? null : o.id); }} style={{ background: 'transparent', border: 0, padding: 6, cursor: 'pointer', display: 'flex' }}>{icoDotsG}</button>
              {postMenuFor === o.id && (
                <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 8, minWidth: 190, background: '#fff', borderRadius: 10, boxShadow: '0 6px 22px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
                  {menuItems.map((mi, i) => (
                    <button key={i} type="button" onClick={() => { setPostMenuFor(null); mi.onClick(); }} style={{ width: '100%', padding: '11px 14px', border: 0, borderBottom: i < menuItems.length - 1 ? '1px solid #eee' : 0, background: '#fff', textAlign: 'right', fontSize: 14, cursor: 'pointer', color: mi.danger ? '#dc2626' : '#374151' }}>{mi.label}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {o.text ? <div style={{ fontSize: 15, lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '10px 0 8px', color: '#111827' }}>{o.text}</div> : <div style={{ height: 8 }} />}
        {o.image && <img src={o.image} alt="" style={{ display: 'block', maxWidth: '100%', maxHeight: 380, borderRadius: 14, margin: '4px 0 10px', objectFit: 'cover' }} />}

        {total > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, margin: '6px 0 4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {chips.map(r => (
                <span key={r.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #d1d5db', borderRadius: 999, padding: '2px 10px 2px 6px', fontSize: 14, fontWeight: 700, color: '#111827', background: '#fff' }}>
                  {renderReactionIcon(r.key, 20)}
                  <span>{counts[r.key]}</span>
                </span>
              ))}
            </div>
            <button type="button" aria-label="من تفاعل" onClick={() => setReactorsFor(reactorsFor === o.id ? null : o.id)} style={{ background: 'transparent', border: 0, padding: 6, cursor: 'pointer', display: 'flex' }}>{icoPeopleG}</button>
          </div>
        )}
        {reactorsFor === o.id && total > 0 && (
          <div style={{ maxHeight: 170, overflowY: 'auto', background: '#f8fafc', borderRadius: 12, padding: '6px 10px', margin: '4px 0 6px' }}>
            {Object.keys(rx).map(uid => (
              <div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}>
                {renderPrivateAvatar(uid, 30)}
                <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', padding: '1px 3px' }}>{renderPrivateName(uid, 'مستخدم', 14, '#111827')}</div>
                {renderReactionIcon(rx[uid], 18)}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'stretch', position: 'relative', marginTop: 2 }}>
          <div style={{ flex: 1, position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <button type="button" disabled={!o.canInteract} onClick={() => { setPostMenuFor(null); setReactPickerFor(reactPickerFor === o.id ? null : o.id); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'transparent', border: 0, padding: '9px 10px', fontSize: 14.5, fontWeight: 600, color: myReaction ? myReaction.color : (o.canInteract ? '#1f2937' : '#cbd5e1'), cursor: o.canInteract ? 'pointer' : 'default' }}>
              <span>{myReaction ? myReaction.label : 'تفاعل'}</span>
              {myKey ? renderReactionIcon(myKey, 20) : icoSmileG}
            </button>
            {reactPickerFor === o.id && (
              <div style={{ position: 'absolute', bottom: '100%', right: 6, zIndex: 8, display: 'flex', gap: 4, background: '#fff', borderRadius: 999, padding: '6px 10px', boxShadow: '0 6px 22px rgba(0,0,0,0.28)' }}>
                {REACTIONS.map(r => (
                  <button key={r.key} type="button" aria-label={r.label} onClick={() => { setReactPickerFor(null); o.onReact(r.key); }} style={{ background: myKey === r.key ? '#e0f2fe' : 'transparent', border: 0, borderRadius: '50%', width: 36, height: 36, fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>{r.emoji}</button>
                ))}
              </div>
            )}
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <button type="button" disabled={!canViewComments} onClick={() => setExpandedComments(v => ({ ...v, [o.id]: !v[o.id] }))} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'transparent', border: 0, padding: '9px 10px', fontSize: 14.5, fontWeight: 600, color: closed ? '#9ca3af' : '#1f2937', cursor: canViewComments ? 'pointer' : 'default' }}>
              <span>{closed ? 'التعليقات مغلقة' : `تعليق ${comments.length}`}</span>
              {closed ? icoCommentOffG : icoCommentG}
            </button>
          </div>
        </div>

        {expanded && (
          <div style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0 10px' }}>
            {comments.map((c: any, i: number) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
                {renderPrivateAvatar(c.uid, 32)}
                <div style={{ background: '#f1f3f5', borderRadius: 14, padding: '6px 12px', minWidth: 0, maxWidth: '85%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div onClick={() => openUserProfile({ ...(liveUserProfiles[c.uid] || {}), userId: c.uid, id: c.uid, name: c.name })} style={{ overflow: 'hidden', padding: '1px 3px', cursor: 'pointer' }}>{renderPrivateName(c.uid, c.name, 13, '#111827')}</div>
                    <span style={{ fontSize: 11, color: '#9aa5ad' }}>{fmtPostTime(c.createdAt)}</span>
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.55, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{c.text}</div>
                </div>
              </div>
            ))}
            {!closed && o.canInteract && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input value={o.commentInput} onChange={e => o.setCommentInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') o.onSendComment(); }} placeholder="اكتب تعليقاً..." style={{ flex: 1, minWidth: 0, border: 0, background: '#f1f3f5', borderRadius: 20, padding: '9px 14px', fontSize: 14, outline: 'none', direction: 'rtl' }} />
                <button type="button" onClick={o.onSendComment} style={{ border: 0, background: '#13acd0', color: '#fff', borderRadius: 20, padding: '8px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>إرسال</button>
              </div>
            )}
            {closed && <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>التعليقات مغلقة على هذا المنشور</div>}
          </div>
        )}
      </article>
    );
  };

  const renderPostComposer = (c: any) => {
    const canPublish = !!(String(c.value || '').trim() || c.image);
    const rows = Math.min(8, Math.max(1, String(c.value || '').split('\n').length + Math.floor(String(c.value || '').length / 38)));
    return (
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <input type="file" ref={c.fileRef} accept="image/*" style={{ display: 'none' }} onChange={c.onFile} />
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          {user && renderPrivateAvatar(user.uid, 38, profileAvatar)}
          <textarea value={c.value} rows={rows} onChange={e => c.setValue(e.target.value)} placeholder={c.placeholder} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', background: '#f1f3f5', border: '1px solid #d1d5db', borderRadius: 20, padding: '8px 14px', fontSize: 15, outline: 'none', resize: 'none', direction: 'rtl', fontFamily: 'inherit', minHeight: 38 }} />
        </div>
        {c.image && (
          <div style={{ position: 'relative', margin: '10px 0 0 0', display: 'inline-block' }}>
            <img src={c.image} alt="" style={{ display: 'block', maxWidth: '100%', maxHeight: 200, borderRadius: 14 }} />
            <button type="button" aria-label="إزالة الصورة" onClick={c.onClearImage} style={{ position: 'absolute', top: 6, left: 6, width: 30, height: 30, borderRadius: '50%', border: 0, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, paddingRight: 8 }}>
            <button type="button" aria-label="إضافة صورة" onClick={() => c.fileRef.current?.click()} style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', display: 'flex' }}>{icoImageG}</button>
            <button type="button" aria-label="خيارات المنشور" onClick={() => setComposeOptionsOpen(v => !v)} style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', display: 'flex' }}>{icoSlidersG}</button>
            {c.closedComments && <span style={{ fontSize: 12, color: '#9ca3af' }}>🔒 التعليقات مغلقة</span>}
          </div>
          <button type="button" disabled={!canPublish} onClick={c.onPublish} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 10, padding: '7px 18px', fontSize: 14, fontWeight: 700, color: '#fff', background: canPublish ? '#13acd0' : '#8fd8ee', cursor: canPublish ? 'pointer' : 'default' }}>
            <span>نشر</span>{icoPlaneW}
          </button>
        </div>
        {composeOptionsOpen && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: '10px 12px', background: '#f8fafc', borderRadius: 10, fontSize: 14, color: '#374151', cursor: 'pointer' }}>
            <input type="checkbox" checked={c.closedComments} onChange={e => c.setClosedComments(e.target.checked)} style={{ width: 18, height: 18 }} />
            <span>إغلاق التعليقات على هذا المنشور</span>
          </label>
        )}
      </div>
    );
  };

  const renderSocialPage = (cfg: any) => {
    const q = postSearchText.trim().toLowerCase();
    const list = q ? cfg.items.filter((it: any) => cfg.searchMatch(it, q)) : cfg.items;
    const closeAll = () => { setPostSearchOpen(false); setPostSearchText(''); setPostMenuFor(null); setReactPickerFor(null); setReactorsFor(null); setComposeOptionsOpen(false); cfg.onClose(); };
    return (
      <div style={{ position: 'fixed', left: 0, right: 0, top: 0, bottom: currentView === 'chat' ? '48px' : 0, zIndex: cfg.zIndex, background: '#ffffff', display: 'flex', flexDirection: 'column', direction: 'rtl' }}>
        {(postMenuFor || reactPickerFor) && <div onClick={() => { setPostMenuFor(null); setReactPickerFor(null); }} style={{ position: 'absolute', inset: 0, zIndex: 5 }} />}
        <div style={{ flexShrink: 0, background: '#ffffff', borderBottom: '1px solid #e5e7eb', paddingTop: 'env(safe-area-inset-top, 0px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 50, padding: '0 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button type="button" aria-label="إغلاق" onClick={closeAll} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoCloseD}</button>
              <button type="button" aria-label="بحث" onClick={() => { setPostSearchOpen(v => !v); setPostSearchText(''); }} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoSearchC}</button>
                          </div>
            <span style={{ fontSize: 17, fontWeight: 700, color: '#111827' }}>{cfg.title}</span>
          </div>
          {postSearchOpen && (
            <div style={{ padding: '0 14px 10px' }}>
              <input autoFocus value={postSearchText} onChange={e => setPostSearchText(e.target.value)} placeholder="بحث في المنشورات" style={{ width: '100%', boxSizing: 'border-box', border: 0, background: '#f1f3f5', borderRadius: 20, padding: '9px 14px', fontSize: 14, outline: 'none', direction: 'rtl' }} />
            </div>
          )}
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {cfg.composer}
          {list.length === 0
            ? <div style={{ textAlign: 'center', padding: '40px 14px', color: '#9aa5ad', fontSize: 14 }}>{q ? 'لا توجد نتائج.' : cfg.emptyText}</div>
            : <>{list.map((it: any) => cfg.renderItem(it))}<div style={{ textAlign: 'center', color: '#9aa5ad', padding: '16px 0 24px', fontSize: 13 }}>لا توجد منشورات أخرى</div></>}
        </div>
      </div>
    );
  };

  return (
    <div className="video-theme" style={{ height: '100dvh', width: '100vw', display: 'flex', flexDirection: 'column', backgroundColor: '#003d43', overflow: 'hidden', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, boxSizing: 'border-box' }}>
      <style>{`
        html, body { overscroll-behavior-y: none !important; overscroll-behavior-x: none; }
        @keyframes rankGold { 0%{background-position:0% 50%;filter:drop-shadow(0 0 2px rgba(250,204,21,.45))} 50%{background-position:100% 50%;filter:drop-shadow(0 0 7px rgba(250,204,21,.95))} 100%{background-position:0% 50%;filter:drop-shadow(0 0 2px rgba(250,204,21,.45))} }
        @keyframes rankIce { 0%,100%{background-position:0% 50%;opacity:.72;filter:drop-shadow(0 0 2px rgba(56,189,248,.45))} 50%{background-position:100% 50%;opacity:1;filter:drop-shadow(0 0 8px rgba(186,230,253,1))} }
        @keyframes rankFire { 0%,100%{background-position:0% 50%;filter:drop-shadow(0 0 2px #ef4444)} 50%{background-position:100% 50%;filter:drop-shadow(0 0 7px #f97316)} }
        @keyframes rankGlow { 0%,100%{opacity:.82;text-shadow:0 0 3px currentColor,0 0 6px currentColor} 50%{opacity:1;text-shadow:0 0 7px currentColor,0 0 15px currentColor,0 0 22px currentColor} }
        @keyframes rankNeon { 0%,100%{opacity:.78;filter:brightness(.9)} 50%{opacity:1;filter:brightness(1.45)} }
        @keyframes rankRainbow { from{background-position:0% 50%} to{background-position:300% 50%} }
        @keyframes rankSilver { 0%,100%{background-position:0% 50%;opacity:.82} 50%{background-position:100% 50%;opacity:1} }
        @keyframes rankPink { 0%,100%{text-shadow:0 0 3px rgba(236,72,153,.35)} 50%{text-shadow:0 0 10px rgba(236,72,153,1),0 0 18px rgba(236,72,153,.65)} }
        @keyframes rankViolet { 0%,100%{filter:brightness(.85)} 50%{filter:brightness(1.35);text-shadow:0 0 12px rgba(139,92,246,1)} }
        @keyframes rankEmerald { 0%,100%{opacity:.8;text-shadow:0 0 3px rgba(16,185,129,.35)} 50%{opacity:1;text-shadow:0 0 11px rgba(16,185,129,1)} }
        @keyframes rankOcean { from{background-position:0% 50%} to{background-position:220% 50%} }
        @keyframes rankAurora { from{background-position:0% 50%} to{background-position:250% 50%} }
        @keyframes rankDiamond { 0%,100%{opacity:.75;text-shadow:0 0 3px #38bdf8} 50%{opacity:1;text-shadow:0 0 10px #fff,0 0 18px #38bdf8} }
        @keyframes rankPulse { 0%,100%{opacity:.75;transform:scale(1)} 50%{opacity:1;transform:scale(1.04)} }

        .video-theme, .video-theme * { font-family: Arial, Tahoma, sans-serif; }
        .video-theme { background:#003d43 !important; }
        .video-topbar { background:#003d43 !important; border-bottom:0 !important; box-shadow:none !important; padding:0 14px !important; }
        .video-topbar .brand-logo { font-size:20px !important; font-weight:800 !important; letter-spacing:-1px; color:#16a6d4 !important; }
        .video-chat-scroll { background:#fff !important; font-family: Tahoma, Arial, sans-serif !important; }
        .video-chat-scroll > div:not(:last-child) { min-height:44px !important; padding:3px 7px !important; gap:7px !important; border-bottom:1px solid #e5e5e5 !important; }
        .video-chat-scroll > div:last-child:empty { min-height:0 !important; height:0 !important; padding:0 !important; margin:0 !important; border:0 !important; gap:0 !important; }
        .video-chat-scroll > div:nth-child(even) { background:#efefef !important; }
        .video-chat-scroll > div:nth-child(odd) { background:#fff !important; }
        .video-chat-scroll img { border-radius:50%; }
        .video-chat-scroll > div > div:first-child { width:34px !important; height:34px !important; border-width:1px !important; font-size:14px !important; }
        .video-chat-scroll > div > div:nth-child(2) { font-size:12px !important; line-height:1.25 !important; justify-content:flex-start !important; gap:4px !important; }
        .video-chat-scroll > div > div:nth-child(2) span { font-size:inherit !important; }
        .video-composer { height:54px !important; min-height:54px !important; max-height:54px !important; margin:0 !important; border-top:1px solid #d8d8d8 !important; padding:3px 6px !important; gap:4px !important; flex-shrink:0 !important; }
        .video-composer input { font-size:12px !important; color:#333 !important; }
        .video-composer input::placeholder { color:#888 !important; }
        .video-composer > div { height:38px !important; min-height:38px !important; border-radius:23px !important; background:#f5f5f5 !important; border:1px solid #ddd !important; padding:0 8px !important; min-width:0 !important; }
        .video-composer > button[type=submit] { width:38px !important; min-width:38px !important; height:38px !important; min-height:38px !important; background:#003d43 !important; font-size:18px !important; padding:0 !important; }
        .video-bottom-nav { background:#003d43 !important; border-top:0 !important; box-shadow:none !important; height:48px !important; min-height:48px !important; padding:0 4px !important; }
        .video-bottom-nav > div { background:transparent !important; border:0 !important; border-radius:0 !important; color:#fff !important; min-width:0 !important; flex:1 !important; padding:3px 2px !important; }
        .video-bottom-nav > div div:first-child { font-size:18px !important; color:#fff !important; }
        .video-bottom-nav > div div:last-child { font-size:9px !important; font-weight:500 !important; color:#fff !important; }
        .video-rooms-overlay { background:rgba(0,0,0,.42) !important; }
        .video-rooms-panel { width:100% !important; max-width:100% !important; background:#fff !important; box-shadow:-12px 0 30px rgba(0,0,0,.28) !important; }
        .video-rooms-panel > div:first-child { background:#003d43 !important; padding:14px 16px !important; }
        .video-rooms-panel > div:first-child div { font-size:17px !important; }
        .video-rooms-panel > div:nth-child(2) { padding:12px 12px 18px !important; gap:10px !important; }
        .video-rooms-panel form { border-radius:14px !important; border:1px solid #ddd !important; background:#fff !important; box-shadow:none !important; }
        .video-rooms-panel form input { font-size:12px !important; }
        .video-rooms-panel form button { border-radius:10px !important; }
        .video-rooms-panel > div:nth-child(2) > div:not(form) { border-radius:14px !important; min-height:68px !important; padding:10px !important; box-shadow:0 2px 8px rgba(0,0,0,.08) !important; }
        .video-profile-backdrop > div { border-radius:18px !important; max-width:664px !important; width:100% !important; }
        .video-drawer-overlay button, .video-topbar button, .video-bottom-nav div { -webkit-tap-highlight-color:transparent; }
        .video-composer button { min-width: 24px !important; padding-left:1px !important; padding-right:1px !important; } .video-composer { min-height:54px !important; } .animated-emoji { animation: emojiPulse 1.2s ease-in-out infinite; } @keyframes emojiPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.28) rotate(5deg)} }
        @media (max-width:600px) {
          .video-topbar { height:48px !important; min-height:48px !important; }
          .video-topbar .brand-logo { font-size:18px !important; }
          .video-chat-scroll > div { min-height:44px !important; }
          .video-chat-scroll > div > div:nth-child(2) { font-size:12px !important; }
          .video-rooms-panel { width:100% !important; }
        }
      `}</style>

      <style>{`*{box-sizing:border-box} body{margin:0;font-family:Tahoma,Arial,sans-serif;background:#004247} button,input,textarea,select{font-family:inherit} ::-webkit-scrollbar{width:4px;height:4px} ::-webkit-scrollbar-thumb{background:#aab7b8;border-radius:10px}`}</style>


      <style>{THEME_3D_CSS}</style>

      <style>{`
        .video-theme .video-topbar.video-topbar{height:46px!important;min-height:46px!important;padding:0 8px!important}
        .video-theme .video-topbar svg{width:20px!important;height:20px!important}
        .video-theme .video-topbar div[style*="flex-direction: column"]{font-size:10px!important;line-height:1.05!important}
        .video-theme .video-bottom-nav.video-bottom-nav{height:36px!important;min-height:36px!important}
        .video-theme .video-bottom-nav svg{width:19px!important;height:19px!important}
        .video-theme .video-bottom-nav .nav-radio button svg{width:16px!important;height:16px!important}
        .video-theme .video-bottom-nav>div:not(.nav-radio) div:last-child{font-size:9.5px!important;margin-top:0!important}
        .video-theme .pm-list-head svg{width:20px!important;height:20px!important}
        .video-theme .video-composer input:focus,.video-theme input.no-focus-ring:focus{outline:none!important;box-shadow:none!important;border:0!important}
      `}</style>

      <style>{`
        /* ===== FINAL unified sizing (reference screenshot) — لا تضع قياسات أخرى بعد هذا الجزء ===== */
        .video-theme{font-size:13px}
        .video-theme .video-topbar.video-topbar{height:44px!important;min-height:44px!important;padding:0 8px!important}
        .video-theme .video-topbar.video-topbar svg{width:23px!important;height:23px!important}
        .video-theme .video-topbar.video-topbar div[style*="flex-direction: column"]{font-size:11px!important;line-height:1.1!important}
        .video-theme .video-topbar .brand-logo{font-size:18px!important}
        .video-theme .video-bottom-nav.video-bottom-nav{height:48px!important;min-height:48px!important;padding:0 6px!important}
        .video-theme .video-bottom-nav.video-bottom-nav svg{width:25px!important;height:25px!important}
        .video-theme .video-bottom-nav.video-bottom-nav>div:not(.nav-radio) div:last-child{font-size:10.5px!important;line-height:1.1!important;margin-top:1px!important}
        .video-theme .video-bottom-nav.video-bottom-nav .nav-radio button{width:32px!important;height:32px!important}
        .video-theme .video-bottom-nav.video-bottom-nav .nav-radio button svg{width:17px!important;height:17px!important}
        .video-theme .video-bottom-nav .nav-radio>span:last-child>span:first-child{font-size:10.5px!important}
        .video-theme .video-bottom-nav .nav-radio>span:last-child>span:last-child{font-size:14px!important}
        .video-theme .video-chat-scroll>div:not(:last-child){min-height:33px!important;padding:3px 8px!important;gap:7px!important}
        .video-theme .video-chat-scroll>div>div:first-child{width:27px!important;height:27px!important;min-width:27px!important}
        .video-theme .video-chat-scroll>div>div:nth-child(2){font-size:13px!important;line-height:1.35!important}
        .video-theme .video-chat-scroll>div>div:nth-child(2) .chat-name,.video-theme .video-chat-scroll>div>div:nth-child(2) .chat-name *{font-size:13px!important}
        .video-theme .video-chat-scroll>div.chat-join>div:nth-child(2){font-size:12px!important}
        .video-theme .video-chat-scroll>div.chat-join .chat-name,.video-theme .video-chat-scroll>div.chat-join .chat-name *{font-size:12px!important}
        .video-theme .video-chat-scroll>div.chat-special{padding:5px 8px!important}
        .video-theme .video-chat-scroll>div.chat-special *{font-size:12px!important;line-height:1.45!important}
        .video-theme .video-chat-scroll>div button[style*="transparent"] svg{width:11px!important;height:11px!important}
        .video-theme .video-composer.video-composer{height:46px!important;min-height:46px!important;padding:3px 8px!important;gap:6px!important}
        .video-theme .video-composer>div{height:38px!important}
        .video-theme .video-composer button[type="submit"]{width:38px!important;height:38px!important}
        .video-theme .video-composer button[type="submit"] svg{width:18px!important;height:18px!important}
        .video-theme .video-composer>div svg{width:20px!important;height:20px!important}
        .video-theme .video-composer>button:not([type="submit"]) svg{width:21px!important;height:21px!important}
        .video-theme .video-composer input{font-size:13px!important}
        .video-theme .pm-list-head svg{width:19px!important;height:19px!important}
      `}</style>
      
      <input 
        type="file" 
        ref={avatarInputRef} 
        accept="image/*" 
        style={{ display: 'none' }} 
        onChange={(e) => handleFileSelect(e, 'avatar')} 
      />
      <input 
        type="file" 
        ref={coverInputRef} 
        accept="image/*" 
        style={{ display: 'none' }} 
        onChange={(e) => handleFileSelect(e, 'cover')} 
      />
      <input 
        type="file" 
        ref={songInputRef} 
        accept="audio/*" 
        style={{ display: 'none' }} 
        onChange={handleSongSelect} 
      />
      <input type="file" ref={chatImageInputRef} accept="image/*" style={{display:'none'}} onChange={handleChatImageSelect} />

      {(currentView === 'chat' || currentView === 'rooms') && (
        <header className="video-topbar" style={{height:'44px',minHeight:'44px',flexShrink:0,background:currentView==='rooms'?'#04252e':'#003f45',color:'#fff',padding:'0 10px',display:'flex',justifyContent:'space-between',alignItems:'center',direction:'ltr',boxSizing:'border-box',zIndex:50}}>
          {currentView === 'rooms' ? (
            <>
              <div className="brand-logo" style={{fontSize:'24px',fontWeight:700,color:'#2bb3b1'}}>Arabic<span style={{color:'#1da1d8'}}>chat</span></div>
              <div onClick={()=>{setShowSettingsModal(true);setSettingsTab('info')}} style={{width:'36px',height:'36px',borderRadius:'50%',overflow:'hidden',border:'2px solid rgba(255,255,255,.5)',background:'#334155',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>{profileAvatar?<img src={profileAvatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:'25px'}}>👤</span>}</div>
            </>
          ) : (
            <>
              <div style={{display:'flex',alignItems:'center',gap:'16px'}}>
                <button onClick={()=>setShowMainMenu(true)} aria-label="القائمة" style={{background:'transparent',border:0,color:'#fff',cursor:'pointer',padding:0,display:'flex',alignItems:'center',position:'relative'}}><VideoIcon type="menu" size={22}/>{renderNavBadge(unreadNewsCount)}</button>
                <div onClick={()=>setShowVipModal(true)} style={{cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',fontSize:'11px',color:'#fff'}}><span style={{display:'flex'}}><VideoIcon type="diamond" size={20}/></span><span>الكبار</span></div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:'20px'}}>
                <div onClick={()=>setShowMessagesModal(true)} style={{cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',fontSize:'11px',color:'#fff',position:'relative'}}><span style={{display:'flex',position:'relative'}}><VideoIcon type="mail" size={20}/>{totalUnreadMessages>0&&<b style={{position:'absolute',top:'-5px',left:'-8px',minWidth:'18px',height:'18px',boxSizing:'border-box',padding:'0 4px',borderRadius:'4px',background:'#e11d1d',color:'#fff',fontSize:'12px',lineHeight:'14px',textAlign:'center',fontWeight:800,border:'2px solid #fff',pointerEvents:'none',zIndex:2}}>{totalUnreadMessages>99?'99+':totalUnreadMessages}</b>}</span><span>رسالة</span></div>
                <div onClick={()=>setShowRequestsModal(true)} style={{cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',fontSize:'11px',color:'#fff',position:'relative'}}><span style={{display:'flex',position:'relative'}}><VideoIcon type="request" size={20}/>{pendingRequests.length>0&&<b style={{position:'absolute',top:'-5px',left:'-8px',minWidth:'18px',height:'18px',boxSizing:'border-box',padding:'0 4px',borderRadius:'4px',background:'#e11d1d',color:'#fff',fontSize:'12px',lineHeight:'14px',textAlign:'center',fontWeight:800,border:'2px solid #fff',pointerEvents:'none',zIndex:2}}>{pendingRequests.length>99?'99+':pendingRequests.length}</b>}</span><span>طلب</span></div>
                <div onClick={handleOpenNotifications} style={{cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',fontSize:'11px',color:'#fff',position:'relative'}}><span style={{display:'flex',position:'relative'}}><VideoIcon type="bell" size={20}/>{unreadNotificationsCount>0&&<b style={{position:'absolute',top:'-5px',left:'-8px',minWidth:'18px',height:'18px',boxSizing:'border-box',padding:'0 4px',borderRadius:'4px',background:'#e11d1d',color:'#fff',fontSize:'12px',lineHeight:'14px',textAlign:'center',fontWeight:800,border:'2px solid #fff',pointerEvents:'none',zIndex:2}}>{unreadNotificationsCount>99?'99+':unreadNotificationsCount}</b>}</span><span>إشعار</span></div>
                <div onClick={(e)=>{const h=(e.currentTarget as HTMLElement).closest('header');setSettingsDropdownTop(h?h.getBoundingClientRect().bottom:56)}} style={{cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',fontSize:'11px',color:'#fff'}}><span style={{display:'flex'}}><VideoIcon type="account" size={20}/></span><span>اعدادات</span></div>
              </div>
            </>
          )}
        </header>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: '#ffffff', minHeight: 0, position: 'relative' }}>
        
        {currentView === 'rooms' && (
          <div className="gat-room-list" style={{padding:'12px 10px 12px',overflowY:'auto',flex:1,direction:'rtl',background:'#eeeeee'}}>
            {isOwner && (
              <form onSubmit={handleCreateRoom} style={{background:'#fff',borderRadius:'24px',padding:'14px 16px',marginBottom:'12px',border:'1px solid #ddd',boxShadow:'0 1px 4px rgba(0,0,0,.08)'}}>
                <div style={{fontSize:'16px',fontWeight:'700',color:'#333',textAlign:'center',marginBottom:'10px'}}>إدارة الغرف — صاحب الموقع فقط</div>
                <div style={{display:'flex',gap:'8px'}}>
                  <input value={newRoomName} onChange={e=>setNewRoomName(e.target.value)} required placeholder="اسم الغرفة" style={{flex:1,padding:'11px',border:'1px solid #ddd',borderRadius:'12px',fontSize:'14px',textAlign:'right'}} />
                  <input value={newRoomFlag} onChange={e=>setNewRoomFlag(e.target.value)} aria-label="رمز الغرفة" style={{width:'58px',padding:'10px',border:'1px solid #ddd',borderRadius:'12px',fontSize:'18px',textAlign:'center'}} />
                  <button type="submit" style={{background:'#16a34a',color:'#fff',border:0,borderRadius:'12px',padding:'0 15px',fontWeight:'700'}}>إضافة</button>
                </div>
              </form>
            )}
            {rooms.map(room=>{const count=roomCounts[room.id]||0;return (
              <div key={room.id} className="gat-room-card" style={{background:'#fff',borderRadius:'30px',padding:'14px 14px 14px',marginBottom:'10px',border:'1px solid #e3e3e3',boxShadow:'0 1px 4px rgba(0,0,0,.06)',textAlign:'center'}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:'10px',fontSize:'21px',fontWeight:'600',color:'#333',lineHeight:1.3,direction:'rtl',flexWrap:'nowrap'}}>
                  <RoomFlag room={room} shape="rect" size={20} />
                  <span style={{color:'#bdbdbd',fontWeight:300}}>|</span>
                  <span style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',minWidth:0}}>{roomMeta(room).title}</span>
                  <span style={{color:'#bdbdbd',fontWeight:300}}>|</span>
                  <span style={{display:'inline-flex',alignItems:'center',gap:'6px',direction:'ltr'}}>
                    <span style={{color:'#17a9d6',fontWeight:'800',fontSize:'24px'}}>{count}</span>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="#6ab01a" aria-hidden="true"><circle cx="12" cy="7.5" r="3.2"/><circle cx="4.8" cy="9.2" r="2.4"/><circle cx="19.2" cy="9.2" r="2.4"/><path d="M12 11.8c-3.3 0-6.2 1.6-6.2 4.2v2.2h12.4V16c0-2.6-2.9-4.2-6.2-4.2zM4.8 12.6C2.6 12.6.5 13.8.5 15.7v1.6h4.2v-1.4c0-1.1.5-2 1.3-2.7-.4-.4-.8-.6-1.2-.6zM19.2 12.6c-.4 0-.8.2-1.2.6.8.7 1.3 1.6 1.3 2.7v1.4h4.2v-1.6c0-1.9-2.1-3.1-4.3-3.1z"/></svg>
                  </span>
                </div>
                <button onClick={()=>enterRoom(room)} style={{marginTop:'10px',width:'100%',height:'44px',border:0,borderRadius:'24px',background:'#012b37',color:'#fff',fontSize:'16px',fontWeight:'600',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'10px',direction:'rtl'}}>
                  <span>دخول الغرفة</span>
                  <span style={{color:'rgba(255,255,255,.35)',fontWeight:300}}>|</span>
                  <span style={{width:'28px',height:'28px',borderRadius:'8px',background:'#6ab01a',display:'inline-flex',alignItems:'center',justifyContent:'center'}}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/></svg>
                  </span>
                </button>
                {isOwner && <button onClick={()=>handleDeleteRoom(room.id)} style={{marginTop:'8px',background:'#fff0f0',color:'#d22',border:'1px solid #f2b3b3',borderRadius:'10px',padding:'6px 14px',fontSize:'12px',fontWeight:'700'}}>حذف الغرفة</button>}
              </div>
            )})}
          </div>
        )}
        {currentView === 'chat' && selectedRoom && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}>
            
            <div className="video-chat-scroll" style={{ flex: 1, padding: '0', overflowY: 'auto', display: 'flex', flexDirection: 'column', direction: 'rtl', background: '#ffffff' }}>
              
              {messages.length === 0 ? (
                <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                  لا توجد رسائل في هذه الغرفة بعد. اكتب شيئاً وابدأ المحادثة! 💬
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isJoinMsg = m.userId === 'system' && typeof m.text === 'string' && m.text.includes('تم الانضمام');
                  if (isJoinMsg && joinMessagesSetting === 'إيقاف') return null;
                  const joinMatch = isJoinMsg ? m.text.match(/^(.*?)\s*تم الانضمام\s*(?:\((.*?)\))?\s*$/) : null;
                  const joinName = joinMatch ? String(joinMatch[1] || '').trim() : '';
                  const joinRoleRaw = joinMatch ? joinMatch[2] : '';
                  const joinUid = isJoinMsg ? (m.joinedUserId || Object.keys(liveUserProfiles).find(k => { const jp = liveUserProfiles[k] || {}; const jn = jp.displayName || jp.userName || jp.name; return jn && String(jn).trim() === joinName; }) || (normalizeRole(joinRoleRaw) === 'Site Owner' ? Object.keys(liveUserProfiles).find(k => String((liveUserProfiles[k] || {}).email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()) : undefined)) : undefined;
                  const liveProfile = (isJoinMsg && joinUid && liveUserProfiles[joinUid]) || liveUserProfiles[m.userId] || liveUserProfiles[m.uid] || liveUserProfiles[m.senderId] || liveUserProfiles[m.authorId] || liveUserProfiles[m.senderUid] || {};
                  const displayMessage = { ...m, ...liveProfile, userId: (isJoinMsg && joinUid) ? joinUid : (m.userId || m.uid || m.senderId || m.authorId || m.senderUid), name: liveProfile.displayName || liveProfile.userName || liveProfile.name || (isJoinMsg ? joinName : m.user), user: liveProfile.displayName || liveProfile.userName || liveProfile.name || (isJoinMsg ? joinName : m.user), role: normalizeRole(liveProfile.role || (isJoinMsg ? joinRoleRaw : m.role)), color: liveProfile.nameColor || (isJoinMsg ? undefined : m.color), nameColor: liveProfile.nameColor || m.nameColor, nameStyle: liveProfile.nameStyle || m.nameStyle || 'normal', profileBgColor: liveProfile.profileBgColor || m.profileBgColor, avatarUrl: liveProfile.avatarUrl || m.avatarUrl };
                  const mCanCustomize = canDisplayProfileCustomization(displayMessage);
                  const mPlainColor = hasPlainNameColor(displayMessage);
                  const effectiveNameColor = displayMessage.nameColor || displayMessage.color || '#2563eb';
                  const effectiveNameStyle = displayMessage.nameStyle || 'normal';
                  // Use the saved profile background color consistently as the role-name box color; use the selected decoration everywhere.
                  const styleProps = mCanCustomize
                    ? getNameStyleProps(effectiveNameStyle, effectiveNameColor)
                    : (mPlainColor
                      ? { color: effectiveNameColor, fontWeight: 'normal', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' }
                      : { color: '#111827', fontWeight: 'normal', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' });
                  const hasCustomBg = mCanCustomize && !!displayMessage.profileBgColor;

                  if (isJoinMsg && mCanCustomize) {
                    const joinCreatedMs = m.createdAt?.toMillis ? m.createdAt.toMillis() : Date.now();
                    if (Date.now() - joinCreatedMs >= JOIN_VISIBLE_MS) return null;
                  }

                  if (m.isSystemSpecial) {
                    // استخراج المنفّذ والإجراء والهدف (للرسائل الجديدة من الحقول، وللقديمة من النص)
                    let sysKind: string = m.sysKind || '';
                    let aName: string = m.sysActorName || '';
                    let tName: string = m.sysTargetName || '';
                    let sysAction: string = m.sysAction || '';
                    let sysSuffix: string = m.sysSuffix || '';
                    if (!aName && typeof m.text === 'string') {
                      const t0 = m.text.replace(/^🚫\s*/, '').trim();
                      let mm = t0.match(/^تم إهداء رتبة\s+(.+?)\s+من\s+(.+?)\s+إلى\s+(.+)$/);
                      if (mm) { sysKind = 'gift'; aName = mm[2]; tName = mm[3]; sysAction = `تم إهداء رتبة ${mm[1]} إلى`; }
                      else if ((mm = t0.match(/^تم سحب الرتبة من\s+(.+?)\s+بواسطة\s+(.+)$/))) { sysKind = 'revoke'; aName = mm[2]; tName = mm[1]; sysAction = 'تم سحب الرتبة من'; }
                      else if ((mm = t0.match(/^تم طرد\s+(.+?)\s+بواسطة\s+(.+?)\s+(لمدة[\s\S]*)$/))) { sysKind = 'kick'; aName = mm[2]; tName = mm[1]; sysAction = 'تم طرد'; sysSuffix = mm[3]; }
                    }
                    const findUid = (uid: string, name: string) => (uid && liveUserProfiles[uid]) ? uid : (Object.keys(liveUserProfiles).find(k => { const pp = liveUserProfiles[k] || {}; const nn = pp.displayName || pp.userName || pp.name; return nn && String(nn).trim() === String(name).trim(); }) || uid || '');
                    const buildPerson = (uid: string, name: string) => {
                      const realUid = findUid(uid, name);
                      const pp = liveUserProfiles[realUid] || {};
                      const person = { ...pp, userId: realUid, user: pp.displayName || pp.userName || pp.name || name, name: pp.displayName || pp.userName || pp.name || name, role: normalizeRole(pp.role), nameColor: pp.nameColor, nameStyle: pp.nameStyle || 'normal', profileBgColor: pp.profileBgColor, avatarUrl: pp.avatarUrl };
                      const custom = canDisplayProfileCustomization(person);
                      const sp = custom ? getNameStyleProps(person.nameStyle, person.nameColor || pp.color || '#2563eb') : { color: hasPlainNameColor(person) ? person.nameColor : '#111827', fontWeight: 'bold', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' };
                      return { person, custom, sp };
                    };
                    if (aName) {
                      const actor = buildPerson(m.sysActorUid || '', aName);
                      const target = buildPerson(m.sysTargetUid || '', tName);
                      const tone = sysKind === 'gift'
                        ? { bg: 'linear-gradient(90deg,#fff4c9,#e9fbe5)', accent: '#f59e0b', text: '#92400e' }
                        : { bg: 'linear-gradient(90deg,#ffe1e1,#fff0e6)', accent: '#ef4444', text: '#b91c1c' };
                      const renderName = (pr: any) => (
                        <span className={pr.custom && pr.person.profileBgColor ? 'chat-name crystal-box' : 'chat-name'} onClick={() => pr.person.userId && openUserProfile(pr.person)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', background: pr.custom && pr.person.profileBgColor ? crystalBg(pr.person.profileBgColor) : 'transparent', boxShadow: pr.custom && pr.person.profileBgColor ? CRYSTAL_BOX_SHADOW_SM : 'none', padding: pr.custom && pr.person.profileBgColor ? '2px 8px' : 0, borderRadius: 6 }}>
                          {getRoleTag(pr.person) && <span style={{ lineHeight: 1 }}>{getRoleTag(pr.person)}</span>}
                          <span {...(pr.custom ? crystalProps(pr.person.user) : {})} style={pr.sp as any}>{pr.person.user}</span>
                        </span>
                      );
                      return (
                        <div key={m.id || idx} className="chat-special" style={{ padding: '6px 8px', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl', background: tone.bg, borderBottom: '1px solid #e7e7e7', borderRight: `4px solid ${tone.accent}` }}>
                          <div onClick={() => actor.person.userId && openUserProfile(actor.person)} style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0, cursor: 'pointer', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                            {actor.person.avatarUrl ? <img src={actor.person.avatarUrl} alt={actor.person.user} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '👤'}
                          </div>
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '13px', lineHeight: 1.5 }}>
                            {renderName(actor)}
                            <span style={{ color: tone.text, fontWeight: 700 }}>{sysAction}</span>
                            {renderName(target)}
                            {sysSuffix && <span style={{ color: tone.text, fontWeight: 600 }}>{sysSuffix}</span>}
                          </div>
                        </div>
                      );
                    }
                    // رسالة نظام عامة لا يمكن تحليلها: تُعرض كنص ملوّن بدون أيقونة البوت
                    return (
                      <div key={m.id || idx} className="chat-special" style={{ padding: '6px 10px', direction: 'rtl', background: 'linear-gradient(90deg,#e6f4ea,#f1f8ff)', borderBottom: '1px solid #e7e7e7', borderRight: '4px solid #16a34a', fontSize: '13px', fontWeight: 600, color: '#166534', lineHeight: 1.5 }}>{m.text}</div>
                    );
                  }

                  if (isJoinMsg) {
                    return (
                      <div key={m.id || idx} className="chat-join" style={{ padding: '4px 6px', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
                        <div onClick={() => openUserProfile(displayMessage)} style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', flexShrink: 0, cursor: 'pointer', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                          {displayMessage.avatarUrl ? (
                            <img src={displayMessage.avatarUrl} alt={displayMessage.user} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            '👤'
                          )}
                        </div>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '13px', minWidth: 0 }}>
                          {getRoleTag(displayMessage) && (
                            <span style={{ flexShrink: 0, fontWeight: 'bold', lineHeight: 1 }} aria-label={getRoleLabel(displayMessage)}>
                              {getRoleTag(displayMessage)}
                            </span>
                          )}
                          <span className="chat-name"
                            style={{
                              fontSize: '12px',
                              fontWeight: 'bold',
                              background: 'transparent',
                              color: (mCanCustomize || mPlainColor) ? effectiveNameColor : '#111827',
                              padding: 0,
                              border: 'none',
                              boxShadow: 'none',
                              minWidth: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              cursor: 'pointer'
                            }}
                            onClick={() => mentionUser(displayMessage.user)}
                          >
                            <span {...(mCanCustomize ? crystalProps(displayMessage.user) : {})} style={styleProps}>{displayMessage.user}</span>
                          </span>
                          <span style={{ color: '#2196d3', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <VideoIcon type="join" size={15} />
                            <span>انضم للغرفة</span>
                          </span>
                        </div>
                        {isOwner && (
                          <button
                            onClick={async () => { try { await deleteDoc(doc(db, 'rooms', selectedRoom.id, 'messages', m.id)); } catch (e) { console.error(e); } }}
                            style={{ background: 'transparent', border: 'none', color: '#64748b', fontSize: '13px', cursor: 'pointer', fontWeight: '500', padding: '0 2px', marginRight: '3px', alignSelf: 'center', borderRadius: '4px' }}
                            title="حذف الكلام"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    );
                  }

                  const youtubeEmbedUrl = canUseYouTube ? extractYouTubeEmbedUrl(m.text) : null;

                  return (
                    <div 
                      key={m.id || idx} 
                      style={{ 
                        // خلفية الرسالة تبقى طبيعية؛ لون الرتبة يظهر داخل مربع الاسم فقط.
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f1f1f1', 
                        padding: '4px 6px', 
                        minHeight: '30px',
                        borderBottom: '1px solid #e7e7e7', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '10px', 
                        direction: 'rtl' 
                      }}
                    >
                      
                      <div onClick={() => openUserProfile(displayMessage)} style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 'bold', flexShrink: 0, cursor: 'pointer', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                        {displayMessage.avatarUrl ? (
                          <img src={displayMessage.avatarUrl} alt={displayMessage.user} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          '👤'
                        )}
                      </div>

                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '13px' }}>
                                                {getRoleTag(displayMessage) && (
                          <span style={{ flexShrink: 0, fontWeight: 'bold', lineHeight: 1 }} aria-label={getRoleLabel(displayMessage)}>
                            {getRoleTag(displayMessage)}
                          </span>
                        )}
                        <span className={hasCustomBg ? 'chat-name crystal-box' : 'chat-name'}
                          style={{
                            // Match the online-list name wrapper exactly; decoration stays on the inner name only.
                            fontSize: '12px',
                            fontWeight: 'bold',
                            // Show the selected profile background as a box around the name in public chat.
                            background: hasCustomBg ? crystalBg(displayMessage.profileBgColor) : 'transparent',
                            color: (mCanCustomize || mPlainColor) ? effectiveNameColor : '#111827',
                            padding: hasCustomBg ? '3px 8px' : 0,
                            borderRadius: hasCustomBg ? '6px' : 0,
                            boxShadow: hasCustomBg ? CRYSTAL_BOX_SHADOW_SM : 'none',
                            border: 'none',
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            textAlign: 'right',
                            display: 'inline-flex',
                            alignItems: 'center',
                            fontWeight: mCanCustomize ? 'bold' : 'normal',
                            transition: 'color 0.2s ease',
                            cursor: 'pointer'
                          }}
                          onClick={() => mentionUser(displayMessage.user)}
                        >
                          <span {...(mCanCustomize ? crystalProps(displayMessage.user) : {})} style={styleProps}>{displayMessage.user}</span>
                        </span>
                        <span style={{ color: '#111827' }}>:</span>

                        {m.mediaType === 'image' ? (
                          <ImageChip onClick={() => setPreviewImage(m.mediaData)} />
                        ) : m.mediaType === 'voice' ? (
                          <VoiceMessage src={m.mediaData} variant="chat" />
                        ) : youtubeEmbedUrl ? (
                          <span style={{ color: '#1e293b', fontWeight: '500' }}>{renderYouTubeText(String(m.text))}</span>
                        ) : (
                          <span style={{ color: '#1e293b', fontWeight: '500' }}>
                            {renderBadgeText(m.text)}
                          </span>
                        )}
                      </div>

                      {isOwner && (
                        <button 
                          onClick={async () => {
                            try {
                              await deleteDoc(doc(db, 'rooms', selectedRoom.id, 'messages', m.id));
                            } catch (e) {
                              console.error(e);
                            }
                          }}
                          style={{ background: 'transparent', border: 'none', color: '#64748b', fontSize: '13px', cursor: 'pointer', fontWeight: '500', padding: '0 2px', marginRight: '3px', alignSelf: 'center', borderRadius: '4px' }}
                          title="حذف الكلام"
                        >
                          ✕
                        </button>
                      )}

                    </div>
                  );
                })
              )}
              <div ref={chatBottomRef} />
            </div>

            {showEmojiPicker && (
              <div className="emoji-panel" style={{ backgroundColor:'#f8fafc', borderTop:'1px solid #cbd5e1', padding:'5px', display:'grid', gridTemplateColumns:'repeat(9,1fr)', gap:'2px', maxHeight:'160px', overflowY:'auto', flexShrink:0, position:'relative' }}>
                <button type="button" onClick={()=>setShowEmojiPicker(false)} aria-label="إغلاق السمايلات" style={{position:'absolute',top:'3px',left:'5px',width:'22px',height:'22px',border:'1px solid #cbd5e1',borderRadius:'50%',background:'#fff',color:'#334155',fontSize:'15px',lineHeight:'18px',cursor:'pointer',zIndex:2}}>×</button>
                <div style={{gridColumn:'1 / -1',fontSize:'11px',color:'#64748b',fontWeight:700,padding:'2px 4px'}}>سمايلات متحركة</div>
                {ANIMATED_EMOJI_LIST.map((emoji, aIdx) => (
                  <button key={'anim-' + aIdx} type="button" onClick={() => setInputText(prev => prev + ':' + emoji + ':')} className={'ae' + (aIdx % 4)} style={{background:'transparent',border:'none',fontSize:'20px',cursor:'pointer',padding:'3px',lineHeight:1}}>{emoji}</button>
                ))}
                <div style={{gridColumn:'1 / -1',fontSize:'11px',color:'#64748b',fontWeight:700,padding:'2px 4px'}}>السمايلات</div>
                {EMOJIS_LIST.map((emoji, idx) => (
                  <button key={idx} onClick={() => setInputText(prev => prev + emoji)} className={idx % 17 === 0 ? 'animated-emoji' : ''} style={{background:'transparent',border:'none',fontSize:'20px',cursor:'pointer',padding:'3px',lineHeight:1}}>{emoji}</button>
                ))}
              </div>
            )}

            {(pendingChatImage || isRecording || recordingData) && (
              <div style={{background:'#f8fafc',borderTop:'1px solid #ddd',padding:'7px 10px',display:'flex',alignItems:'center',gap:'8px',direction:'rtl'}}>
                {pendingChatImage && <img src={pendingChatImage} alt="preview" style={{width:'52px',height:'52px',objectFit:'cover',borderRadius:'7px',border:'1px solid #ccc'}} />}
                {recordingData && <VoiceMessage src={recordingData} variant="chat" />}
                {isRecording && <span style={{fontSize:'12px',color:'#dc2626',fontWeight:'bold'}}>● تسجيل {recordingSeconds}s</span>}
                <div style={{marginRight:'auto',display:'flex',gap:'5px'}}>
                  {!isRecording && (pendingChatImage || recordingData) && <button type="button" onClick={() => {setPendingChatImage(null);setRecordingData(null);}} style={{border:'1px solid #fecaca',background:'#fff1f2',color:'#dc2626',borderRadius:'6px',padding:'5px 8px',fontSize:'10px'}}>حذف</button>}
                  {recordingData && <button type="button" onClick={() => sendChatMedia('voice', recordingData, 'voice.webm')} style={{border:'none',background:'#16a34a',color:'#fff',borderRadius:'6px',padding:'5px 8px',fontSize:'10px'}}>إرسال</button>}
                  {isRecording && <button type="button" onClick={stopVoiceRecording} style={{border:'none',background:'#dc2626',color:'#fff',borderRadius:'6px',padding:'5px 8px',fontSize:'10px'}}>إيقاف</button>}
                  {pendingChatImage && <button type="button" onClick={() => sendChatMedia('image', pendingChatImage, pendingChatImageName)} style={{border:'none',background:'#16a34a',color:'#fff',borderRadius:'6px',padding:'5px 8px',fontSize:'10px'}}>إرسال</button>}
                </div>
              </div>
            )}
            <form className="video-composer" onSubmit={handleSendMessage} style={{ flexShrink: 0, height: '48px', minHeight: '48px', margin: 0, backgroundColor: '#ffffff', padding: '3px 6px', display: 'flex', alignItems: 'center', gap: '4px', borderTop: '1px solid #d8d8d8', direction: 'rtl', boxSizing: 'border-box' }}>
              <button type="submit" aria-label="إرسال" style={{ background: '#0b2a3a', color: '#fff', border: 'none', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, padding: 0 }}><VideoIcon type="send" size={20} /></button>
              <div style={{ flex: 1, minWidth: 0, backgroundColor: '#eeeeee', borderRadius: '24px', display: 'flex', alignItems: 'center', padding: '0 10px', border: 'none', height: '38px', gap: '6px' }}>
                <button type="button" aria-label="الإيموجي" onClick={() => setShowEmojiPicker(!showEmojiPicker)} style={{background:'transparent',border:'none',cursor:'pointer',padding:0,flexShrink:0,display:'flex',alignItems:'center',color:'#7b8794'}}><VideoIcon type="smile" size={24} /></button>
                <input ref={chatInputRef} type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="اكتب هنا" className="no-focus-ring" style={{ flex: 1, border: 'none', outline: 'none', boxShadow: 'none', background: 'transparent', textAlign: 'right', fontSize: '13px', minWidth: 0 }} />
              </div>
              <button type="button" aria-label="تسجيل صوتي" onClick={isRecording ? stopVoiceRecording : startVoiceRecording} style={{background:'transparent',border:'none',cursor:'pointer',color:isRecording?'#dc2626':'#7b8794',padding:'0 2px',display:'flex',alignItems:'center',flexShrink:0}}><VideoIcon type="mic" size={26} /></button>
              <button type="button" aria-label="إرفاق صورة" onClick={() => chatImageInputRef.current?.click()} style={{background:'transparent',border:'none',cursor:'pointer',color:'#7b8794',padding:'0 2px',display:'flex',alignItems:'center',flexShrink:0}}><VideoIcon type="add" size={26} /></button>
            </form>

          </div>
        )}

      </div>

      {activePrivateChat && (
        <div style={{ position: 'fixed', left: 0, right: 0, ...privateSheetPos, zIndex: 130, background: '#f4f5f7', display: 'flex', flexDirection: 'column', boxShadow: '0 -8px 24px rgba(0,0,0,0.35)', overflow: 'hidden', direction: 'rtl' }}>

          <div style={{ background: '#04252e', color: '#ffffff', padding: '0 10px', paddingTop: privateFullScreen ? 'env(safe-area-inset-top, 0px)' : 0, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                <button type="button" aria-label="رجوع" onClick={() => { setActivePrivateChat(null); setShowPrivateChatMenu(false); setShowMessagesModal(true); }} style={privateIconBtn}>{icoBack}</button>
                {renderPrivateAvatar(activePrivateChat.peerId, 32)}
                <div style={{ minWidth: 0, overflow: 'hidden', padding: '2px 3px', textAlign: 'right' }}>{renderPrivateName(activePrivateChat.peerId, activePrivateChat.peerName, 14.5, '#ffffff')}</div>
              </div>
              {privateHeaderActions(() => setShowPrivateChatMenu(v => !v))}
            </div>
          </div>

          {showPrivateChatMenu && <div style={{ position: 'absolute', top: privateFullScreen ? 'calc(56px + env(safe-area-inset-top, 0px))' : 56, left: 10, zIndex: 5, width: 220, background: '#fff', borderRadius: 8, boxShadow: '0 4px 16px #0003', color: '#555', overflow: 'hidden' }}>
            <button type="button" onClick={closeMyPrivateMessages} style={{ width: '100%', padding: 14, border: 0, borderBottom: '1px solid #eee', background: '#fff', textAlign: 'right', fontSize: 14, cursor: 'pointer' }}>🔕 غلق الخاص</button>
            <button type="button" onClick={deleteActivePrivateConversation} style={{ width: '100%', padding: 14, border: 0, background: '#fff', textAlign: 'right', fontSize: 14, cursor: 'pointer' }}>🗑 حذف المحادثة</button>
          </div>}

          <div style={{ flex: 1, background: PRIVATE_CHAT_BG, padding: '12px 10px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {activePrivateChat.accessMode === 'مغلق' ? <div style={{ margin: 'auto', textAlign: 'center', background: '#fff', padding: 20, borderRadius: 10, color: '#b91c1c', maxWidth: 320, fontWeight: 700, lineHeight: 1.8 }}>عفواً، هذا العضو قامَ بإغلاق الرسائل الخاصة ولا يستطيع أي أحد محادثته.</div> : activePrivateChat.accessMode === 'بطلب' || activePrivateChat.accessMode === 'طلب_مرسل' ? <div style={{ margin: 'auto', textAlign: 'center', background: '#fff', padding: 18, borderRadius: 10, color: '#475569', maxWidth: 280 }}>{activePrivateChat.accessMode === 'طلب_مرسل' ? 'تم إرسال طلب المحادثة، بانتظار قبول الطرف الآخر.' : <><div style={{ marginBottom: 12 }}>هذا العضو يستقبل المحادثات بطلب. اضغط هنا لإرسال طلب محادثة خاصة.</div><button type="button" onClick={sendPrivateChatRequest} style={{ border: 0, borderRadius: 8, padding: '10px 18px', background: '#13acd0', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>اضغط هنا لطلب المحادثة</button></>}</div> : <>

            {hasMorePrivateMessages && <button type="button" onClick={loadMorePrivateMessages} disabled={loadingMorePrivateMessages} style={{ alignSelf: 'center', border: 0, borderRadius: '8px', padding: '6px 12px', fontSize: '11px', background: '#e2e8f0', color: '#0f172a' }}>{loadingMorePrivateMessages ? 'جاري التحميل...' : 'تحميل المزيد'}</button>}
            {privateMessages.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', marginTop: '20px' }}>
                ابدأ محادثتك الخاصة الآن مع {activePrivateChat.peerName} 💬
              </div>
            ) : (
              privateMessages.map((msg, idx) => {
                const isMe = msg.senderId === user?.uid;
                const peerId = activePrivateChat.peerId;
                const tickState: 'sent' | 'delivered' | 'read' = msg.readByUid === peerId ? 'read' : (msg.deliveredToUid === peerId ? 'delivered' : 'sent');
                const ytEmbed = (msg.text && canUseYouTube) ? extractYouTubeEmbedUrl(String(msg.text)) : null;
                const ytId = ytEmbed ? ytEmbed.split('/embed/')[1] : '';
                const extraText = ytEmbed ? String(msg.text).replace(/https?:\/\/\S+/g, '').trim() : '';
                const timeStr = fmtMsgTime(msg.createdAt);
                const isMedia = (msg.mediaType === 'image' || msg.mediaType === 'voice') && !!msg.mediaData;
                const bubbleBg = isMe ? '#10a8d8' : '#ffffff';
                const metaColor = isMe ? 'rgba(255,255,255,0.92)' : '#6b7280';
                const meta = (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: metaColor, flexShrink: 0, lineHeight: 1 }}>
                    <span>{timeStr}</span>
                    {isMe && <PrivateTicks state={tickState} idle="#e3f6fc" read="#0b3fcf" size={16} />}
                  </span>
                );
                return (
                  <div key={msg.id || idx} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', gap: 3 }}>
                    {ytEmbed ? (
                      <div onClick={() => openYouTube(ytEmbed)} style={{ position: 'relative', width: 'min(78%, 320px)', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', cursor: 'pointer', border: '3px solid ' + bubbleBg, background: '#111', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                        <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt="YouTube" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 62, height: 44, borderRadius: 12, background: '#e00', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
                        </div>
                        <div style={{ position: 'absolute', left: 8, bottom: 8, background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: 14, padding: '4px 9px', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, direction: 'rtl' }}>
                          <span>{timeStr}</span>
                          {isMe && <PrivateTicks state={tickState} idle="#ffffff" read="#4fc3f7" size={15} />}
                        </div>
                        <div style={{ position: 'absolute', right: 8, bottom: 8, background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: 14, padding: '4px 9px', fontSize: 12, direction: 'ltr' }}>▶ YouTube</div>
                      </div>
                    ) : (
                      <div style={{ maxWidth: '80%', background: bubbleBg, color: isMe ? '#ffffff' : '#1f2937', borderRadius: 18, padding: isMedia ? '5px' : '7px 14px', boxShadow: '0 1px 1px rgba(0,0,0,0.12)', display: 'flex', flexDirection: isMedia ? 'column' : 'row', alignItems: isMedia ? 'flex-start' : 'flex-end', gap: isMedia ? 4 : 12 }}>
                        {msg.mediaType === 'image' && msg.mediaData
                          ? <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><img src={msg.mediaData} alt={msg.mediaName || 'صورة مرسلة'} onClick={() => setPreviewImage(msg.mediaData)} style={{ display: 'block', maxWidth: 220, maxHeight: 220, borderRadius: 14, objectFit: 'contain', cursor: 'pointer' }} /><a href={msg.mediaData} download={msg.mediaName || 'image.jpg'} style={{ fontSize: 11, color: isMe ? '#e3f6fc' : '#0284c7', padding: '0 6px' }}>تنزيل الصورة</a></div>
                          : msg.mediaType === 'voice' && msg.mediaData
                            ? <VoiceMessage src={msg.mediaData} variant={isMe ? 'me' : 'peer'} />
                            : <div style={{ fontSize: 13.5, lineHeight: 1.5, wordBreak: 'break-word', whiteSpace: 'pre-wrap', textAlign: 'right' }}>{msg.text}</div>}
                        <div style={isMedia ? { alignSelf: 'flex-start', padding: '0 8px 3px' } : undefined}>{meta}</div>
                      </div>
                    )}
                    {extraText && <div style={{ maxWidth: '80%', fontSize: 13, color: '#334155', background: '#ffffffcc', borderRadius: 10, padding: '3px 9px' }}>{extraText}</div>}
                  </div>
                );
              })
            )}
            <div ref={privateChatBottomRef} />
            </>}
          </div>

          {activePrivateChat.accessMode !== 'مغلق' && activePrivateChat.accessMode !== 'بطلب' && activePrivateChat.accessMode !== 'طلب_مرسل' && <>
          <input type="file" ref={privateImageInputRef} accept="image/*" style={{ display: 'none' }} onChange={handlePrivateImageSelect} />
          {privateRecording && <div style={{ padding: '5px 10px', background: '#fff1f2', color: '#dc2626', fontSize: 12, textAlign: 'center' }}>● جاري تسجيل الرسالة الصوتية {privateRecordingSeconds} ثانية <button type="button" onClick={stopPrivateVoiceRecording} style={{ marginRight: 8, border: 0, borderRadius: 5, padding: '4px 9px', background: '#dc2626', color: '#fff' }}>إيقاف وإرسال</button></div>}
          <form onSubmit={handleSendPrivateMessage} style={{ backgroundColor: '#ffffff', padding: '8px', paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button type="submit" aria-label="إرسال" style={{ backgroundColor: '#0b2a3a', color: '#fff', border: 'none', borderRadius: '50%', width: '46px', height: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'scaleX(-1)' }}><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></svg>
            </button>
            <div style={{ flex: 1, backgroundColor: '#f1f3f5', borderRadius: '24px', display: 'flex', alignItems: 'center', padding: '0 14px', height: '44px' }}>
              <input
                type="text"
                value={privateInputText}
                onChange={(e) => setPrivateInputText(e.target.value)}
                placeholder="اكتب هنا..."
                className="no-focus-ring"
                style={{ flex: 1, border: 'none', outline: 'none', boxShadow: 'none', background: 'transparent', textAlign: 'right', fontSize: '13.5px', minWidth: 0 }}
              />
            </div>
            <button type="button" onClick={privateRecording ? stopPrivateVoiceRecording : startPrivateVoiceRecording} title={privateRecording ? 'إيقاف وإرسال التسجيل' : 'تسجيل رسالة صوتية'} style={{ background: 'transparent', border: 'none', fontSize: '14.5px', cursor: 'pointer', color: privateRecording ? '#dc2626' : '#64748b' }}>🎙</button>
            <button type="button" onClick={() => privateImageInputRef.current?.click()} title="إرسال صورة من الاستوديو" style={{ background: 'transparent', border: 'none', fontSize: '14.5px', cursor: 'pointer', color: '#64748b' }}>📎</button>
          </form></>}

        </div>
      )}

      {showMessagesModal && (
        <div style={{ position: 'fixed', left: 0, right: 0, ...privateSheetPos, zIndex: 110, background: '#ffffff', display: 'flex', flexDirection: 'column', boxShadow: '0 -8px 24px rgba(0,0,0,0.35)', direction: 'rtl' }}>

          <div style={{ background: '#04252e', color: '#ffffff', padding: '0 10px', paddingTop: privateFullScreen ? 'env(safe-area-inset-top, 0px)' : 0, flexShrink: 0 }}>
            <div className="pm-list-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 40 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" aria-label="إغلاق" onClick={() => { setShowMessagesModal(false); setShowPrivateListMenu(false); setPrivateFullScreen(false); }} style={privateIconBtn}>{icoX}</button>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>الرسائل الخاصة</span>
              </div>
              {privateHeaderActions(() => setShowPrivateListMenu(v => !v))}
            </div>
          </div>

          {showPrivateListMenu && <div style={{ position: 'absolute', top: privateFullScreen ? 'calc(46px + env(safe-area-inset-top, 0px))' : 46, left: 10, zIndex: 5, width: 180, background: '#fff', borderRadius: 8, boxShadow: '0 4px 16px #0003', color: '#555', overflow: 'hidden' }}>
            <button type="button" onClick={() => { setShowPrivateListMenu(false); void closeMyPrivateMessages(); }} style={{ width: '100%', padding: 11, border: 0, background: '#fff', textAlign: 'right', fontSize: 13, cursor: 'pointer' }}>🔕 غلق الخاص</button>
          </div>}

          <div style={{ flex: 1, overflowY: 'auto', background: '#ffffff' }}>
            {hasMorePrivateConversations && <button type="button" onClick={loadMorePrivateConversations} disabled={loadingMorePrivateConversations} style={{ display: 'block', margin: '8px auto', border: 0, borderRadius: '8px', padding: '6px 12px', fontSize: '11px', background: '#e2e8f0' }}>{loadingMorePrivateConversations ? 'جاري التحميل...' : 'تحميل المزيد'}</button>}
            {privateConversations.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', fontSize: '14px', padding: '30px 0' }}>
                لا توجد محادثات خاصة مسجلة حالياً.
              </div>
            ) : (
              privateConversations.map((conv) => {
                const mine = conv.lastSenderId === user?.uid;
                const yt = extractYouTubeEmbedUrl(String(conv.lastMessage || ''));
                const convState: 'sent' | 'delivered' | 'read' = conv.lastStatus === 'read' ? 'read' : (conv.lastStatus === 'delivered' ? 'delivered' : 'sent');
                return (
                  <div key={conv.peerId} onClick={() => openPrivateChatWithUser(conv.peerId, conv.peerName)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', cursor: 'pointer' }}>
                    {renderPrivateAvatar(conv.peerId, 38)}
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
                      <div style={{ overflow: 'hidden', padding: '2px 3px', textAlign: 'right' }}>{renderPrivateName(conv.peerId, conv.peerName, 14, '#111827')}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#6b7280', fontSize: 12, marginTop: 1, minWidth: 0 }}>
                        {mine && <PrivateTicks state={convState} idle="#9aa5ad" read="#1e88e5" size={13} />}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{yt ? '▶ يوتيوب' : conv.lastMessage}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, flexShrink: 0 }}>
                      <span style={{ color: '#8b95a1', fontSize: 11 }}>{fmtListTime(conv.lastMessageTime)}</span>
                      {conv.unreadCount > 0 && (
                        <span style={{ backgroundColor: '#2563eb', color: '#fff', fontSize: '11px', fontWeight: 'bold', padding: '1px 6px', borderRadius: '10px' }}>{conv.unreadCount}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {currentView === 'chat' && (
        <nav className="video-bottom-nav" style={{height:'48px',minHeight:'48px',flexShrink:0,background:'#003f45',display:'flex',justifyContent:'space-between',alignItems:'center',direction:'ltr',padding:'0 5px',zIndex:10}}>
          <div className="nav-radio" style={{display:'flex',alignItems:'center',gap:'8px',minWidth:0,padding:'0 4px'}}>
            <span style={{display:'flex',color:'#fff',flexShrink:0}}><VideoIcon type="tune" size={20}/></span>
            <button type="button" onClick={toggleRadio} aria-label={radioPlaying ? 'إيقاف الراديو' : 'تشغيل الراديو'} title={RADIO_STREAM_URL ? undefined : 'أضف رابط البث في RADIO_STREAM_URL'} style={{width:'26px',height:'26px',borderRadius:'50%',background:'#fff',color:'#0b2a3a',border:0,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',flexShrink:0,padding:0}}><VideoIcon type={radioPlaying ? 'pause' : 'play'} size={16}/></button>
            <span style={{display:'flex',flexDirection:'column',lineHeight:1.15,textAlign:'left',direction:'ltr'}}><span style={{color:'#38bdf8',fontSize:'9.5px'}}>{RADIO_LABEL}</span><span style={{color:'#fff',fontSize:'12.5px',fontWeight:700}}>{RADIO_NAME}</span></span>
          </div>
          <div onClick={()=>setShowRoomsModal(true)} style={{color:'#fff',cursor:'pointer',textAlign:'center',fontSize:'10px',flex:1,minWidth:0}}><div style={{fontSize:'20px',lineHeight:1,display:'flex',justifyContent:'center'}}><VideoIcon type="home" size={24}/></div><div>الغرف</div></div>
          <div onClick={()=>setShowOnlineModal(true)} style={{color:'#fff',cursor:'pointer',textAlign:'center',fontSize:'10px',flex:1,minWidth:0}}><div style={{fontSize:'20px',lineHeight:1,display:'flex',justifyContent:'center'}}><VideoIcon type="users" size={24}/></div><div>المتصلين</div></div>
          <div onClick={()=>setShowFriendsModal(true)} style={{color:'#fff',cursor:'pointer',textAlign:'center',fontSize:'10px',flex:1,minWidth:0}}><div style={{fontSize:'20px',lineHeight:1,display:'flex',justifyContent:'center'}}><VideoIcon type="userplus" size={24}/></div><div>الأصدقاء</div></div>
          <div onClick={()=>{setShowSettingsModal(true);setSettingsTab('options')}} style={{color:'#fff',cursor:'pointer',textAlign:'center',fontSize:'10px',flex:1,minWidth:0}}><div style={{fontSize:'20px',lineHeight:1,display:'flex',justifyContent:'center'}}><VideoIcon type="settings" size={24}/></div><div>خيارات</div></div>
        </nav>
      )}

      {showMainMenu && (() => {
        const MC = '#1aa7e0';
        const mi = (children: React.ReactNode, size = 20, extra: any = {}) => (
          <svg width={size} height={size} viewBox="0 0 24 24" fill={MC} stroke="none" style={{ flexShrink: 0, ...extra }}>{children}</svg>
        );
        const ms = (children: React.ReactNode, size = 20, sw = 2.4) => (
          <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={MC} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>{children}</svg>
        );
        const menuItems: [React.ReactNode, string, () => void][] = [
          [<svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" fill="#0f8a00" /></svg>, 'متصل', () => setShowOnlineModal(true)],
          [ms(<><circle cx="5.5" cy="18.5" r="1.6" fill={MC} /><path d="M4 4a16 16 0 0 1 16 16" /><path d="M4 11a9 9 0 0 1 9 9" /></>, 20, 3), 'حائط الأصدقاء', () => setShowWallModal(true)],
          [mi(<><path d="M3 4h14v13a3 3 0 0 0 3 3H6a3 3 0 0 1-3-3z" /><path d="M19.2 8.6H21V17a2 2 0 0 1-1.8 2" fill="none" stroke={MC} strokeWidth="1.8" strokeLinecap="round" /><rect x="5.5" y="7" width="5" height="4" fill="#fff" /><rect x="12" y="7" width="2.6" height="1.5" fill="#fff" /><rect x="12" y="10" width="2.6" height="1.5" fill="#fff" /><rect x="5.5" y="13" width="9" height="1.5" fill="#fff" /><rect x="5.5" y="16" width="9" height="1.5" fill="#fff" /></>), 'الأخبار', () => setShowNewsModal(true)],
          [mi(<><rect x="2" y="4.5" width="20" height="15" rx="2.5" /><path d="M3.5 7.5l8.5 6 8.5-6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>), 'إتصل بنا', () => setShowMessagesModal(true)],
          [ms(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M16 16l5 5" /></>, 21, 2.6), 'بحث', () => setShowTopSearch(true)],
          [mi(<><path d="M6.5 3h11l4.5 6-10 12L2 9z" /><path d="M2 9h20M9 9l3 12 3-12M9 9l-2.5-6M15 9l2.5-6" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinejoin="round" /></>, 22), 'كبار الشخصيات', () => setShowVipModal(true)],
          [mi(<><path d="M3 8l4.6 4.2L12 5l4.4 7.2L21 8l-2 10H5z" /><rect x="5" y="19.2" width="14" height="2" rx="1" /></>, 22), 'الأثرياء', () => {}],
          [mi(<><circle cx="12" cy="12" r="10.5" /><path d="M12 6.5v11M6.5 12h11" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" /></>, 20), 'المزيد', () => {}],
          [mi(<path d="M14 8.2V6.6c0-.8.3-1.3 1.4-1.3H17.5V2h-2.9C11.6 2 10 3.7 10 6.3v1.9H7.5v3.4H10V22h4v-10.4h2.9l.5-3.4z" />, 20), 'تابعنا على فيسبوك', () => {}],
          [mi(<><rect x="1.5" y="4.5" width="21" height="15" rx="4.2" /><path d="M10 9l5.5 3L10 15z" fill="#fff" /></>, 24), 'قناتنا على يوتيوب', () => {}],
          [mi(<><path d="M4.2 15a7.8 7.8 0 0 1 15.6 0z" /><path d="M7.5 5.2l1.8 2.4M16.5 5.2l-1.8 2.4" stroke={MC} strokeWidth="1.6" strokeLinecap="round" fill="none" /><circle cx="9.3" cy="11.6" r=".95" fill="#fff" /><circle cx="14.7" cy="11.6" r=".95" fill="#fff" /><path d="M3 15.8h18l-1.2 4.4a1 1 0 0 1-1 .8H5.2a1 1 0 0 1-1-.8z" /></>, 24), 'تطبيق الأندرويد', () => {}],
          [ms(<><path d="M20 12a8 8 0 1 1-2.7-6" /><path d="M20.5 3.5v5.2h-5.2" /></>, 26, 2.6), 'تحديث الصفحة', () => window.location.reload()],
        ];
        return (
          <div className="video-drawer-overlay" onClick={() => setShowMainMenu(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.08)', zIndex: 260, direction: 'ltr', display: 'flex', justifyContent: 'flex-start' }}>
            <div onClick={e => e.stopPropagation()} style={{ width: '44%', minWidth: 190, maxWidth: 420, height: '100%', background: '#fff', boxShadow: '4px 0 18px rgba(0,0,0,.18)', overflowY: 'auto', direction: 'rtl' }}>
              <button type="button" aria-label="إغلاق القائمة" onClick={() => setShowMainMenu(false)} style={{ width: '100%', height: 42, background: '#fff', border: 0, borderBottom: '1px solid #e5e5e5', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', padding: '0 18px', cursor: 'pointer', direction: 'ltr' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#222" strokeWidth="2.4" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
              </button>
              {menuItems.map(([icon, label, fn], i) => (
                <button key={i} type="button" onClick={() => { fn(); setShowMainMenu(false); }} style={{ width: '100%', height: 42, background: '#fff', border: 0, borderBottom: '1px solid #e5e5e5', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 14, padding: '0 12px', fontSize: 13.5, color: '#555', cursor: 'pointer', textAlign: 'right' }}>
                  <span style={{ width: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
                  <span>{label}</span>
                  {renderNavBadge(label === 'الأخبار' ? unreadNewsCount : 0, true)}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {exitToast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 96, transform: 'translateX(-50%)', zIndex: 999, background: 'rgba(15,23,42,.94)', color: '#fff', padding: '10px 20px', borderRadius: 24, fontSize: 14, fontWeight: 700, boxShadow: '0 6px 20px rgba(0,0,0,.45)', direction: 'rtl', whiteSpace: 'nowrap' }}>اضغط مرة أخرى للخروج من الشات</div>
      )}

      {showTopSearch && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'#fff',zIndex:270,direction:'rtl',display:'flex',flexDirection:'column'}}>
          <div style={{height:'82px',display:'flex',alignItems:'center',gap:'14px',padding:'0 18px',borderBottom:'1px solid #ddd'}}>
            <button onClick={()=>setShowTopSearch(false)} style={{border:0,background:'transparent',fontSize:'38px',color:'#444',cursor:'pointer'}}>×</button>
            <div style={{flex:1,fontSize:'21px',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px'}}>البحث عن أشخاص <span style={{color:'#16a6d4',fontSize:'32px'}}>⌕</span></div><button type="button" onClick={()=>{setShowTopSearch(false);setShowVipModal(true)}} title="كبار الشخصيات" style={{border:0,background:'transparent',fontSize:'24px',cursor:'pointer'}}>⭐</button>
          </div>
          <div style={{textAlign:'center',fontSize:'18px',padding:'24px'}}>إعلان ترويجي</div>
          <div style={{flex:1,overflowY:'auto'}}>{onlineUsersList.filter(u=>u.name.toLowerCase().includes(searchQuery.toLowerCase())).map(u=><div key={u.id} onClick={(e)=>showUserTapMenu(e,u,()=>setShowTopSearch(false))} style={{height:'86px',borderBottom:'1px solid #e5e5e5',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px',cursor:'pointer'}}><div style={{display:'flex',alignItems:'center',gap:'12px'}}><span style={{fontSize:'20px',fontWeight:'700',color:'#333'}}>{u.name}</span></div><div style={{width:'58px',height:'58px',borderRadius:'50%',overflow:'hidden',border:'3px solid #17a7d2',background:'#eee'}}>{u.avatarUrl?<img src={u.avatarUrl} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%'}}>👤</span>}</div></div>)}</div>
        </div>
      )}

      {showRoomsModal && (() => {
        const closeRooms = () => { setShowRoomsModal(false); setRoomsSearchOpen(false); setRoomsSearchQuery(''); };
        const totalOnline = Object.values(roomCounts || {}).reduce((a: number, b: any) => a + Number(b || 0), 0);
        const rq = roomsSearchQuery.trim().toLowerCase();
        const shownRooms = rq ? rooms.filter((r: any) => String(r.name || '').toLowerCase().includes(rq)) : rooms;
        return (
        <div className="gat-rooms-overlay" onClick={closeRooms}
          style={{ position: 'fixed', top: 0, right: 0, bottom: currentView === 'chat' ? '48px' : '0', left: 0, backgroundColor: 'rgba(0,0,0,0.2)', zIndex: 200, direction: 'rtl', overflow: 'hidden' }}>
          <div className="gat-rooms-panel" onClick={(e) => e.stopPropagation()}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '78%', minWidth: '290px', maxWidth: '100%', background: '#ffffff', boxShadow: '-6px 0 22px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            <div style={{ height: 40, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e5e5', flexShrink: 0, direction: 'ltr', background: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: '#222' }}>الغرف</span>
                <span style={{ fontSize: 14.5, color: '#8d949b', fontWeight: 600 }}>{totalOnline.toLocaleString('en-US')} متصل</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <button type="button" aria-label="بحث في الغرف" onClick={() => { setRoomsSearchOpen(v => !v); if (roomsSearchOpen) setRoomsSearchQuery(''); }} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoSearchC}</button>
                <button type="button" aria-label="إغلاق" onClick={closeRooms} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoCloseD}</button>
              </div>
            </div>

            {roomsSearchOpen && (
              <div style={{ padding: '8px 12px', borderBottom: '1px solid #eee', flexShrink: 0 }}>
                <input autoFocus value={roomsSearchQuery} onChange={(e) => setRoomsSearchQuery(e.target.value)} placeholder="ابحث عن غرفة..." style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #d1d5db', background: '#f3f4f6', borderRadius: 20, padding: '8px 14px', fontSize: 14, outline: 'none', direction: 'rtl' }} />
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', background: '#fff' }}>
              {isOwner && (
                <form onSubmit={handleCreateRoom} style={{ margin: '10px 12px', background: '#f0f9ff', border: '1px solid #dbeafe', borderRadius: '14px', padding: '10px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '800', color: '#0f172a', marginBottom: '8px', textAlign: 'center' }}>إدارة الغرف — صاحب الموقع فقط ⚙️</div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input type="text" placeholder="اسم الغرفة..." value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} required style={{ flex: 1, minWidth: 0, padding: '9px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '12px', outline: 'none', textAlign: 'right' }} />
                    <input type="text" value={newRoomFlag} onChange={(e) => setNewRoomFlag(e.target.value)} aria-label="رمز الغرفة" style={{ width: '46px', padding: '8px 4px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '13.5px', textAlign: 'center', outline: 'none' }} />
                    <button type="submit" style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '9px 12px', borderRadius: '10px', fontWeight: '800', cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap' }}>+ إضافة</button>
                  </div>
                </form>
              )}

              {shownRooms.length === 0 && <div style={{ textAlign: 'center', color: '#9aa5ad', padding: '28px 0', fontSize: 14 }}>لا توجد غرف مطابقة.</div>}
              {shownRooms.map((room: any) => {
                const count = roomCounts[room.id] || 0;
                const isCurrentRoom = selectedRoom?.id === room.id;
                return (
                  <div key={room.id} onClick={() => { if (isCurrentRoom) closeRooms(); else enterRoom(room); }}
                    style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px 0 8px', background: isCurrentRoom ? '#e2f4fa' : '#ffffff', cursor: 'pointer' }}>
                    <div style={{ margin: '8px 0' }}><RoomFlag room={room} shape="circle" size={40} /></div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '14px 0', borderBottom: isCurrentRoom ? '1px solid transparent' : '1px solid #e6e6e6' }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{roomMeta(room).title}</span>
                      <span style={{ marginRight: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#eceff1', color: '#444', borderRadius: 14, padding: '3px 10px', fontSize: 13.5, fontWeight: 600, flexShrink: 0, direction: 'ltr' }}>
                        {count}<span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6bbf1a', display: 'inline-block' }} />
                      </span>
                      {isOwner && !isCurrentRoom && (
                        <button type="button" aria-label="حذف الغرفة" onClick={(e) => { e.stopPropagation(); handleDeleteRoom(room.id); }} style={{ background: '#fff1f2', color: '#dc2626', border: '1px solid #fecdd3', padding: '3px 7px', borderRadius: 8, fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>🗑</button>
                      )}
                    </div>
                    {isCurrentRoom && <span style={{ position: 'absolute', right: 0, top: 8, bottom: 8, width: 5, background: '#1da1d6', borderRadius: '3px 0 0 3px' }} />}
                  </div>
                );
              })}

              {hasMoreRooms && (
                <button type="button" onClick={loadMoreRooms} disabled={loadingMoreRooms}
                  style={{ margin: '10px 12px 16px', width: 'calc(100% - 24px)', background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '12px', fontWeight: '800', cursor: loadingMoreRooms ? 'default' : 'pointer' }}>
                  {loadingMoreRooms ? 'جاري تحميل المزيد...' : 'تحميل المزيد من الغرف'}
                </button>
              )}
            </div>
          </div>
        </div>
        );
      })()}


      {showWallModal && user && renderSocialPage({
        title: 'حائط الأصدقاء', zIndex: 280, showRefresh: false, onClose: () => setShowWallModal(false),
        items: wallFeed, emptyText: user.isAnonymous ? 'الحائط متاح للأعضاء المسجلين فقط.' : 'لا توجد منشورات بعد. اكتب أول منشور!',
        searchMatch: (p: any, q: string) => String(p.text || '').toLowerCase().includes(q) || String(p.userName || '').toLowerCase().includes(q),
        composer: user.isAnonymous ? null : renderPostComposer({
          value: wallInput, setValue: setWallInput, placeholder: 'كتابة منشور جديد', image: wallImage, fileRef: wallImageInputRef,
          onFile: (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) compressAndUploadImage(f, 900, 900, (b64) => setWallImage(b64)); e.target.value = ''; },
          onClearImage: () => setWallImage(''), closedComments: composeCommentsClosed, setClosedComments: setComposeCommentsClosed, onPublish: addWallPost
        }),
        renderItem: (p: any) => renderPostCard({
          id: p.id, post: p, authorId: p.userId, authorName: p.userName, authorAvatar: '', createdAt: p.createdAt, text: p.text, image: p.image,
          canInteract: !user.isAnonymous, canManage: p.userId === user.uid,
          onReact: (k: string) => reactWall(p, k), onToggleComments: () => toggleWallComments(p),
          onDelete: (isOwner || p.userId === user.uid) ? () => deleteWallPost(p.id, p.ownerUid) : undefined,
          comments: Array.isArray(p.comments) ? p.comments : [],
          commentInput: wallCommentInputs[p.id] || '', setCommentInput: (v: string) => setWallCommentInputs(s => ({ ...s, [p.id]: v })), onSendComment: () => addWallComment(p)
        })
      })}

      {showNewsModal && renderSocialPage({
        title: 'الأخبار', zIndex: 281, showRefresh: true, onClose: () => setShowNewsModal(false),
        items: newsItems, emptyText: 'لا توجد أخبار حالياً.',
        searchMatch: (n: any, q: string) => String(n.text || '').toLowerCase().includes(q) || String(n.authorName || '').toLowerCase().includes(q),
        composer: canPostNews ? renderPostComposer({
          value: newsInput, setValue: setNewsInput, placeholder: 'كتابة منشور جديد', image: newsImage, fileRef: newsImageInputRef,
          onFile: (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) compressAndUploadImage(f, 900, 900, (b64) => setNewsImage(b64)); e.target.value = ''; },
          onClearImage: () => setNewsImage(''), closedComments: composeCommentsClosed, setClosedComments: setComposeCommentsClosed, onPublish: addNewsPost
        }) : null,
        renderItem: (n: any) => {
          const live: any = liveUserProfiles[n.authorId] || {};
          const mine = Boolean(user && (isOwner || n.authorId === user.uid));
          return renderPostCard({
            id: n.id, post: n, authorId: n.authorId, authorName: live.displayName || live.userName || live.name || n.authorName || 'الإدارة', authorAvatar: n.authorAvatar, createdAt: n.createdAt, text: n.text, image: n.image, pinned: n.pinned,
            canInteract: canInteractWithNews(n), canManage: mine || canPostNews,
            onReact: (k: string) => reactNews(n, k), onToggleComments: () => toggleNewsComments(n),
            onDelete: mine ? () => deleteNewsPost(n) : undefined,
            onPin: isOwner ? () => toggleNewsPin(n) : undefined,
            comments: Array.isArray(n.comments) ? n.comments : [],
            commentInput: newsCommentInputs[n.id] || '', setCommentInput: (v: string) => setNewsCommentInputs(s => ({ ...s, [n.id]: v })), onSendComment: () => addNewsComment(n)
          });
        }
      })}

      {showVipModal && (() => {
        const isSiteOwnerU = (u: any) => String(u?.email || '').trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
        const prio = (u: any) => (isSiteOwnerU(u) || normalizeRole(u.role) === 'Owner') ? 0 : normalizeRole(u.role) === 'Super Admin' ? 1 : normalizeRole(u.role) === 'Admin' ? 2 : 3;
        const vipList = rankedUsers
          .filter((u: any) => ['Owner', 'Super Admin'].includes(normalizeRole(u.role)) || isSiteOwnerU(u))
          .map((u: any, idx: number) => ({ u, idx }))
          .sort((a, b) => prio(a.u) - prio(b.u) || a.idx - b.idx)
          .map(x => x.u);
        const VIP_ROWS: { bg: string; border: string; glow: string; dim?: boolean }[] = [
          { bg: 'linear-gradient(180deg,#780000 0%,#d41d1d 55%,#ff4a36 100%)', border: '1px solid rgba(255,120,100,.35)', glow: '0 0 10px rgba(255,60,40,.35)' },
          { bg: 'linear-gradient(180deg,#050505,#000)', border: '1.5px solid #d9b83a', glow: '0 0 14px rgba(250,204,21,.5)' },
          { bg: 'linear-gradient(180deg,#09257c 0%,#2a4de0 55%,#1634a8 100%)', border: '1px solid #8fb0ff', glow: '0 0 12px rgba(80,120,255,.45)' },
          { bg: 'linear-gradient(180deg,#5b5b5b 0%,#1c1c1c 60%,#0a0a0a 100%)', border: '1.5px solid #6fdde8', glow: '0 0 14px rgba(111,221,232,.55)' },
          { bg: 'linear-gradient(180deg,#ff9d1c 0%,#e2351a 55%,#33288a 100%)', border: '1px solid #ff9a52', glow: '0 0 14px rgba(255,140,40,.5)' },
          { bg: '#000', border: '1.5px solid #e8e8e8', glow: '0 0 12px rgba(255,255,255,.35)', dim: true },
          { bg: 'linear-gradient(180deg,#000,#050505)', border: '1px solid transparent', glow: 'none', dim: true },
        ];
        const rowStyleFor = (i: number) => i < 7 ? VIP_ROWS[i] : VIP_ROWS[4 + ((i - 7) % 3)];
        const medal = (n: number) => {
          const cols: Record<number, [string, string, string]> = { 1: ['#ffd24a', '#e58a00', '#ff5a5a'], 2: ['#e9e9f2', '#9a9ab5', '#a56bff'], 3: ['#ffb066', '#d9731a', '#3b5bff'] };
          const [c1, c2, rb] = cols[n];
          return (
            <svg width="34" height="40" viewBox="0 0 34 40" style={{ flexShrink: 0 }}>
              <path d="M10 22l-4 15 7-4 4 5 2-14z" fill={rb} /><path d="M24 22l4 15-7-4-4 5-2-14z" fill={rb} />
              <circle cx="17" cy="15" r="12.5" fill={c1} stroke={c2} strokeWidth="2.5" /><circle cx="17" cy="15" r="9" fill="none" stroke={c2} strokeWidth="1" opacity=".6" />
              <text x="17" y="20.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" stroke={c2} strokeWidth=".6">{n}</text>
            </svg>
          );
        };
        const roleBadge = (u: any) => (isSiteOwnerU(u) || normalizeRole(u.role) === 'Owner') ? 'TOP' : normalizeRole(u.role) === 'Super Admin' ? 'SVIP' : normalizeRole(u.role) === 'Admin' ? 'VIP' : 'PRO';
        return (
          <div style={{ position: 'fixed', inset: 0, zIndex: 282, background: 'rgba(0,0,0,.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', direction: 'rtl', padding: 14 }} onClick={() => setShowVipModal(false)}>
            <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 440, height: '76dvh', background: '#000', borderRadius: 22, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 40px rgba(0,0,0,.6)' }}>
              <div style={{ height: 46, background: '#04252e', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', padding: '0 16px', flexShrink: 0, direction: 'ltr' }}>
                <button type="button" aria-label="إغلاق" onClick={() => setShowVipModal(false)} style={{ background: 'none', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
                </button>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {vipList.length === 0 && <div style={{ textAlign: 'center', color: '#9ca3af', padding: 30, fontSize: 14 }}>لا يوجد كبار شخصيات حالياً.</div>}
                {vipList.map((u: any, i: number) => {
                  const liveU = { ...u, ...(liveUserProfiles[u.id] || liveUserProfiles[u.userId] || {}) };
                  const rs = rowStyleFor(i);
                  const uid = liveU.id || liveU.userId || u.id;
                  return (
                    <div key={u.id || i} className={liveU.profileBgColor ? 'crystal-box' : undefined} onClick={(e) => showUserTapMenu(e, { ...liveU, userId: uid }, () => setShowVipModal(false))} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 64, padding: '4px 10px', borderRadius: 14, background: liveU.profileBgColor ? crystalBg(liveU.profileBgColor) : rs.bg, border: liveU.profileBgColor ? '1px solid rgba(255,255,255,.35)' : rs.border, boxShadow: liveU.profileBgColor ? CRYSTAL_BOX_SHADOW : rs.glow, cursor: 'pointer', flexShrink: 0 }}>
                      <div style={{ width: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {i < 3 ? medal(i + 1) : <span style={{ fontSize: 19, fontWeight: 800, color: liveU.profileBgColor ? getContrastTextColor(liveU.profileBgColor) : (rs.dim ? '#8d8d8d' : '#ffffff') }}>{i + 1}</span>}
                      </div>
                      <div style={{ position: 'relative', width: 58, height: 58, flexShrink: 0 }}>
                        <div style={{ width: 58, height: 58, borderRadius: '50%', padding: 3, boxSizing: 'border-box', background: 'conic-gradient(#ffe27a,#f2a900,#fff1b0,#d98b00,#ffe27a)', boxShadow: '0 0 8px rgba(255,200,60,.65)' }}>
                          <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #3b2a00' }}>
                            {liveU.avatarUrl ? <img src={liveU.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <svg width="30" height="30" viewBox="0 0 24 24" fill="#cbd5e1"><circle cx="12" cy="8" r="4.2" /><path d="M3.5 21c0-4.6 3.8-7.5 8.5-7.5s8.5 2.9 8.5 7.5z" /></svg>}
                          </div>
                        </div>
                        {i < 3 && <span style={{ position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 15, lineHeight: 1 }}>👑</span>}
                        <span style={{ position: 'absolute', bottom: -4, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(180deg,#fff0a8,#e0a000)', color: '#4a2f00', fontSize: 8.5, fontWeight: 900, lineHeight: 1, padding: '2px 6px', borderRadius: 8, border: '1px solid #8a5a00', letterSpacing: '.3px' }}>{roleBadge(u)}</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', padding: '2px 3px', textAlign: 'right' }}>
                        {renderPrivateName(uid, liveU.displayName || liveU.userName || liveU.name || 'مستخدم', 19, liveU.profileBgColor ? getContrastTextColor(liveU.profileBgColor) : '#ffffff')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {vipRevokeTarget && (
              <div onClick={(e) => { e.stopPropagation(); setVipRevokeTarget(null); }} style={{ position: 'fixed', inset: 0, zIndex: 320, background: 'rgba(0,0,0,.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18, direction: 'rtl' }}>
                <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 330, background: '#fff', color: '#1f2937', borderRadius: 14, overflow: 'hidden', boxShadow: '0 12px 34px rgba(0,0,0,.4)' }}>
                  <div style={{ padding: 16, fontWeight: 800, fontSize: 17, borderBottom: '1px solid #e5e7eb' }}>تأكيد سحب الرتبة</div>
                  <div style={{ padding: 18, textAlign: 'center', lineHeight: 1.7 }}>هل أنت متأكد أنك تريد سحب الرتبة من <b>{vipRevokeTarget.name}</b>؟</div>
                  <div style={{ display: 'flex', borderTop: '1px solid #e5e7eb' }}>
                    <button type="button" onClick={() => { const t = vipRevokeTarget; setVipRevokeTarget(null); void handleUpdateUserRole(t.uid, 'Member'); }} style={{ flex: 1, padding: 13, border: 0, background: '#fff', cursor: 'pointer', color: '#dc2626', fontWeight: 700 }}>نعم</button>
                    <button type="button" onClick={() => setVipRevokeTarget(null)} style={{ flex: 1, padding: 13, border: 0, borderRight: '1px solid #e5e7eb', background: '#f8fafc', cursor: 'pointer', fontWeight: 700 }}>لا</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {showRequestsModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 110, display: 'flex', justifyContent: 'center', alignItems: 'center', direction: 'rtl', padding: '12px' }}>
          <div style={{ width: '100%', maxWidth: '360px', backgroundColor: '#ffffff', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
            
            <div style={{ backgroundColor: '#0b141a', color: '#ffffff', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 'bold', fontSize: '14px' }}>طلبات الصداقة 👤⁺</span>
              <button onClick={() => setShowRequestsModal(false)} style={{ background: 'transparent', border: 'none', color: '#ffffff', fontSize: '14.5px', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
            </div>

            <div style={{ padding: '12px', maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pendingRequests.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', padding: '20px 0' }}>
                  لا توجد طلبات صداقة معلقة حالياً.
                </div>
              ) : (
                pendingRequests.map((req) => (
                  <div key={req.id} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>👤</div>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1e293b' }}>{req.fromName}</div>
                        <div style={{ fontSize: '10px', color: '#64748b' }}>يرغب بإضافتك كصديق</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => handleAcceptRequest(req)} style={{ backgroundColor: '#16a34a', color: '#ffffff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>قبول</button>
                      <button onClick={() => handleRejectRequest(req.id)} style={{ backgroundColor: '#dc2626', color: '#ffffff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>رفض</button>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}

      {showNotificationsModal && (() => {
        const noteMeta = (note: any) => {
          const t = String(note.title || '');
          if (note.type === 'private_chat_request') return { accent: '#13acd0', icon: '💬' };
          if (t.includes('رتب') || t.includes('هدايا')) return { accent: '#eab308', icon: '🎁' };
          if (t.includes('طرد') || t.includes('⚠')) return { accent: '#ef4444', icon: '⚠️' };
          return { accent: '#2196d3', icon: '🔔' };
        };
        const noteTime = (value: any) => {
          let date: Date | null = null;
          if (value && typeof value.toDate === 'function') date = value.toDate();
          else if (value instanceof Date) date = value;
          else if (typeof value === 'number') date = new Date(value);
          else if (typeof value === 'string') date = new Date(value);
          else if (value && typeof value.seconds === 'number') date = new Date(value.seconds * 1000);
          return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('ar', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : (typeof value === 'string' ? value : '');
        };
        const btn3d = (bg: string, shadow: string): React.CSSProperties => ({ border: 0, borderRadius: 10, padding: '7px 20px', background: bg, color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer', boxShadow: `0 3px 0 ${shadow}, 0 6px 10px rgba(0,0,0,.2), inset 0 1px 0 rgba(255,255,255,.35)` });
        return (
          <div onClick={() => setShowNotificationsModal(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.6)', zIndex: 110, display: 'flex', justifyContent: 'center', alignItems: 'center', direction: 'rtl', padding: 14 }}>
            <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 380, background: '#ffffff', borderRadius: 20, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 18px 44px rgba(0,0,0,.45)' }}>

              <div style={{ background: '#0b2a3a', padding: '13px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: 13.5, color: '#fff' }}>🔔 التنبيهات والإشعارات</span>
                <button type="button" aria-label="إغلاق" onClick={() => setShowNotificationsModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', fontSize: 14.5, cursor: 'pointer', fontWeight: 800, lineHeight: 1 }}>✕</button>
              </div>

              <div style={{ padding: 12, maxHeight: '62dvh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 11, background: '#f2f2f2' }}>
                {hasMoreNotifications && <button type="button" onClick={loadMoreNotifications} disabled={loadingMoreNotifications} style={{ margin: '4px auto', border: 0, borderRadius: 10, padding: '6px 14px', fontSize: 12, background: '#e2e8f0', color: '#0b2a3a', cursor: 'pointer' }}>{loadingMoreNotifications ? 'جاري التحميل...' : 'تحميل المزيد'}</button>}
                {notificationsList.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#6b7280', fontSize: 14, padding: '30px 0' }}>
                    <div style={{ fontSize: 14.5, marginBottom: 6 }}>🔕</div>
                    لا توجد إشعارات أو تنبيهات جديدة.
                  </div>
                ) : (
                  notificationsList.map((note) => {
                    const meta = noteMeta(note);
                    return (
                      <div key={note.id} onClick={note.type === 'wall_post' ? () => { setShowNotificationsModal(false); setShowWallModal(true); } : undefined} style={{ cursor: note.type === 'wall_post' ? 'pointer' : 'default', display: 'flex', gap: 11, alignItems: 'flex-start', padding: '11px 12px', borderRadius: 16, background: 'linear-gradient(180deg,#ffffff,#f1f5f9)', border: '1px solid #e2e8f0', borderRight: `4px solid ${meta.accent}`, boxShadow: '0 6px 14px rgba(15,42,58,.14), 0 1px 0 #fff inset, 0 -2px 0 rgba(15,42,58,.06) inset' }}>
                        <span style={{ flexShrink: 0, width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14.5, background: `radial-gradient(circle at 30% 25%, ${meta.accent}, #0b2a3a)`, boxShadow: '0 4px 8px rgba(0,0,0,.25), inset 0 2px 3px rgba(255,255,255,.5)' }}>{meta.icon}</span>
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: '#0b2a3a' }}>{note.title}</span>
                            <span style={{ fontSize: 10.5, color: '#8b95a1', flexShrink: 0 }}>{noteTime(note.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: 13, color: '#475569', marginTop: 3, lineHeight: 1.6 }}>{note.body}</div>
                          {note.type === 'wall_post' && <div style={{ fontSize: 12.5, color: '#0284c7', marginTop: 6, fontWeight: 700 }}>اضغط لعرض المنشور والتفاعل معه ←</div>}
                          {note.type === 'private_chat_request' && (note.status || 'pending') === 'pending' && <div style={{ display: 'flex', gap: 10, marginTop: 9 }}><button type="button" onClick={() => respondToPrivateChatRequest(note, true)} style={btn3d('linear-gradient(180deg,#34d399,#059669)', '#047857')}>قبول</button><button type="button" onClick={() => respondToPrivateChatRequest(note, false)} style={btn3d('linear-gradient(180deg,#f87171,#dc2626)', '#991b1b')}>رفض</button></div>}
                          {note.type === 'private_chat_request' && note.status === 'accepted' && <div style={{ fontSize: 12.5, color: '#15803d', marginTop: 7, fontWeight: 700 }}>✔ تم قبول الطلب</div>}
                          {note.type === 'private_chat_request' && note.status === 'rejected' && <div style={{ fontSize: 12.5, color: '#b91c1c', marginTop: 7, fontWeight: 700 }}>✖ تم رفض الطلب</div>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {showFriendsModal && (
        <div className="gat-friends-overlay" onClick={() => setShowFriendsModal(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: currentView === 'chat' ? '48px' : 0, backgroundColor: 'rgba(0,0,0,0.2)', zIndex: 200, direction: 'rtl', overflow: 'hidden' }}>
          <div className="gat-friends-panel" onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '78%', minWidth: 290, maxWidth: '100%', background: '#ffffff', boxShadow: '-6px 0 22px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            <div style={{ height: 40, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e5e5', flexShrink: 0, direction: 'ltr', background: '#fff' }}>
              <span style={{ fontSize: 14.5, fontWeight: 700, color: '#222' }}>الأصدقاء</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <button type="button" aria-label="بحث" onClick={() => document.getElementById('gat-friends-search')?.focus()} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoSearchC}</button>
                <button type="button" aria-label="إغلاق" onClick={() => setShowFriendsModal(false)} style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer', display: 'flex' }}>{icoCloseD}</button>
              </div>
            </div>

            <div style={{ padding: '12px 14px 6px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f3f4f6', border: '1px solid #e1e4e8', borderRadius: 6, padding: '0 12px', height: 40 }}>
                <input id="gat-friends-search" type="text" placeholder="" aria-label="البحث عن أشخاص" value={friendsSearchQuery} onChange={(e) => setFriendsSearchQuery(e.target.value)} style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 14, textAlign: 'right', background: 'transparent', direction: 'rtl' }} />
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9aa5ad" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              {(() => {
                const nowMs = Date.now();
                const statusOf = (uid: string) => {
                  const d: any = (presenceMap as any)[uid];
                  const storedSeen = Number((liveUserProfiles as any)[uid]?.lastSeenAt || 0);
                  if (!d) return { connected: false, onlineNow: false, lastSeenAt: storedSeen };
                  const onlineNow = d.online === true && (!d.lastActive || nowMs - Number(d.lastActive) <= 3 * 60 * 1000);
                  const exitedAt = Number(d.lastSeenAt || 0);
                  const recentlyLeft = d.online !== true && exitedAt > 0 && nowMs - exitedAt >= 0 && nowMs - exitedAt < 15 * 60 * 1000;
                  return { connected: onlineNow || recentlyLeft, onlineNow, lastSeenAt: Math.max(exitedAt, storedSeen) };
                };
                const enriched = filteredFriendsList.map((f: any) => ({ f, st: statusOf(f.friendUid) }));
                if (enriched.length === 0) {
                  return (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
                      <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: '#cbd5e1', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14.5, marginBottom: 12 }}>👤</div>
                      <div style={{ color: '#94a3b8', fontSize: 13, fontWeight: 'bold' }}>قائمة أصدقائك فارغة</div>
                    </div>
                  );
                }
                const byName = (a: any, b: any) => String(a.f.name || '').localeCompare(String(b.f.name || ''));
                const connected = enriched.filter(x => x.st.connected).sort((a, b) => (Number(b.st.onlineNow) - Number(a.st.onlineNow)) || byName(a, b));
                const offline = enriched.filter(x => !x.st.connected).sort(byName);
                const renderRow = ({ f: friend, st }: any) => {
                  const fp: any = liveUserProfiles[friend.friendUid] || {};
                  const fName = fp.displayName || fp.userName || fp.name || friend.name;
                  const bioText = fp.bio && fp.bio !== 'أهلاً بك في ملفي الشخصي.' ? fp.bio : '';
                  const fIso = ROOM_ISO[normRoomKey(fp.country || '')] || '';
                  const fTag = getRoleTag({ ...fp, id: friend.friendUid, userId: friend.friendUid });
                  const gMale = fp.gender === 'ذكر';
                  const gFemale = fp.gender === 'أنثى';
                  const dim = !st.connected;
                  const subText = st.onlineNow ? bioText : (st.lastSeenAt ? `آخر تواجد ${fmtLastSeenFull(st.lastSeenAt)}` : bioText);
                  return (
                    <div key={friend.id} onClick={(e) => showUserTapMenu(e, { ...fp, userId: friend.friendUid, id: friend.friendUid, name: fName }, () => setShowFriendsModal(false))} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderBottom: '1px solid #f1f1f1', cursor: 'pointer', background: '#fff' }}>
                      <div style={{ position: 'relative', width: 40, height: 40, flexShrink: 0, opacity: dim ? 0.55 : 1, filter: dim ? 'grayscale(1)' : 'none' }}>
                        {renderPrivateAvatar(friend.friendUid, 40)}
                        {(gMale || gFemale) && (
                          <span style={{ position: 'absolute', left: -3, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: gFemale ? '#f472b6' : '#38bdf8', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 900, lineHeight: 1 }}>{gFemale ? '♀' : '♂'}</span>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
                        <div style={{ overflow: 'hidden', padding: '1px 3px', textAlign: 'right', opacity: dim ? 0.38 : 1, filter: dim ? 'grayscale(1)' : 'none' }}>{renderPrivateName(friend.friendUid, fName, 16, '#1f2937')}</div>
                        {subText && <div style={{ fontSize: 12.5, color: '#9aa1a8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '0 3px' }}>{subText}</div>}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, opacity: dim ? 0.45 : 1, filter: dim ? 'grayscale(1)' : 'none' }}>
                        {fIso && <img src={`https://flagcdn.com/w40/${fIso}.png`} alt="" style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover', border: '1px solid #eee' }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />}
                        {fTag}
                      </div>
                    </div>
                  );
                };
                return (
                  <>
                    {connected.map(renderRow)}
                    {offline.length > 0 && <div style={{ padding: '7px 14px', background: '#f5f6f7', color: '#8d949b', fontSize: 13, fontWeight: 700, borderBottom: '1px solid #eee', textAlign: 'right' }}>غير المتصلين</div>}
                    {offline.map(renderRow)}
                  </>
                );
              })()}
            </div>

          </div>
        </div>
      )}

      {showOnlineModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: '48px', backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 60, display: 'flex', justifyContent: 'flex-start', direction: 'rtl' }}>
          <div style={{ width: '78%', maxWidth: '360px', minWidth: '280px', backgroundColor: '#ffffff', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 16px rgba(0,0,0,0.2)', boxSizing: 'border-box', overflow: 'hidden' }}>
            
            <div style={{ padding: '8px 10px', borderBottom: '1px solid #cbd5e1', display: 'flex', alignItems: 'center', gap: '8px', background: '#ffffff' }}>
              <button onClick={() => setShowOnlineModal(false)} style={{ background: 'transparent', border: 'none', fontSize: '14.5px', fontWeight: 'bold', cursor: 'pointer', color: '#1e293b' }}>✕</button>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '20px', padding: '4px 10px' }}>
                <span style={{ color: '#0284c7', marginLeft: '6px', fontSize: '13px' }}>🔍</span>
                <input 
                  type="text" 
                  placeholder="البحث في المتصلين" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ flex: 1, border: 'none', outline: 'none', fontSize: '12px', textAlign: 'right', background: 'transparent' }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', padding: '6px' }}>
              {filteredOnlineUsers.map((u) => {
                const liveU = { ...u, ...(liveUserProfiles[u.id] || liveUserProfiles[u.userId] || {}) };
                const uCanCustomize = canDisplayProfileCustomization(liveU);
                const uStyleColor = liveU.nameColor || liveU.color || '#2563eb';
                const uStyleKind = liveU.nameStyle || 'normal';
                const uPlainColor = hasPlainNameColor(liveU);
                const uStyleProps = uCanCustomize
                  ? getNameStyleProps(uStyleKind, uStyleColor)
                  : { color: uPlainColor ? uStyleColor : '#000000', fontWeight: 'normal', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' };
                return (
                  <div 
                    key={u.id} 
                    className={uCanCustomize ? 'crystal-box' : undefined}
                    onClick={(e) => showUserTapMenu(e, liveU)}
                    style={{ 
                      padding: uCanCustomize ? '8px 12px' : '7px 12px', 
                      borderRadius: uCanCustomize ? '14px' : '0px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      cursor: 'pointer', 
                      background: uCanCustomize ? crystalBg(liveU.profileBgColor) : 'transparent', 
                      border: uCanCustomize ? '1px solid rgba(255,255,255,.4)' : 'none',
                      boxShadow: uCanCustomize ? CRYSTAL_BOX_SHADOW : 'none',
                      transition: 'background-color 0.3s ease',
                      position: 'relative'
                    }}
                  >
                    <div style={{ width:'100%', display:'flex', alignItems:'center', gap:'8px', direction:'rtl', minWidth:0 }}>
                      <div style={{ width:'38px', height:'38px', borderRadius:'50%', backgroundColor:'#0284c7', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'17px', fontWeight:'bold', overflow:'hidden', flexShrink:0, border: uCanCustomize ? '2px solid rgba(255,255,255,.9)' : 'none', boxShadow: uCanCustomize ? '0 3px 7px rgba(0,0,0,.45)' : 'none', boxSizing:'border-box' }}>
                        {liveU.avatarUrl ? <img src={liveU.avatarUrl} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : '👤'}
                      </div>
                      {(() => { const parts = getOnlineNameParts(liveU); return (
                        <>
                          <div style={{ flex:1, minWidth:0, display:'flex', alignItems:'center', justifyContent:'flex-start', direction:'rtl', whiteSpace:'nowrap' }}>
                            <span style={{ fontSize:'16px', fontWeight:uCanCustomize ? 800 : 600, letterSpacing:'.15px', lineHeight:1.3, backgroundColor:'transparent', color:(uCanCustomize || uPlainColor) ? uStyleColor : '#111827', padding:'2px 3px', borderRadius:0, border:'none', minWidth:0, overflow:'hidden', textOverflow:'ellipsis', textAlign:'right', display:'inline-flex', alignItems:'center', transition:'color 0.2s ease' }}>
                              <span {...(uCanCustomize ? crystalProps(parts.name) : {})} style={uStyleProps}>{parts.name}</span>
                            </span>
                          </div>
                          {(parts.flag || parts.tag) && (
                            <div style={{ position:'absolute', left:'10px', top:'50%', transform:'translateY(-50%)', paddingLeft:'0px', paddingRight:'0px', display:'inline-flex', alignItems:'center', gap:'10px', direction:'ltr', unicodeBidi:'isolate', flexShrink:0 }}>
                              {parts.flag && <span style={{ display:'inline-flex', alignItems:'center' }}><CircleFlag flag={parts.flag} country={parts.country} size={20} /></span>}
                              {parts.tag && <span style={{ display:'inline-flex', alignItems:'center' }}>{parts.tag}</span>}
                            </div>
                          )}
                        </>
                      ); })()}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      )}

      {showSettingsModal && (() => {
        const BLUE = '#0aa9d4';
        const tabsList: [string, string][] = [['info', 'معلوماتي'], ['options', 'خيارات'], ['look', 'المظهر'], ['friends', 'الأصدقاء'], ['ignore', 'تجاهل'], ['more', 'المزيد'], ...(hasRankForCustomization ? [['edit', 'تعديل'] as [string, string]] : [])];
        const myName = user?.displayName || user?.email?.split('@')[0] || guestName || 'زائر';
        const selfRankKey = isOwner ? 'Site Owner' : normalizeRole(currentUserRole);
        const rankNames: Record<string, string> = { 'Site Owner': 'صاحب الموقع', 'Owner': 'Owner', 'Super Admin': 'سوبر أدمن', 'Admin': 'أدمن', 'Premium': 'عضو مميز', 'Member': 'عضو', 'Guest': 'زائر' };
        const rankText = user?.isAnonymous ? 'زائر' : (rankNames[selfRankKey] || 'عضو');
        const selfLevel = getMemberLevelInfo(viewerLive.points, viewerLive.levelUnlocked10 === true).level;
        const selfTarget: any = user ? { userId: user.uid, email: user.email || '', role: currentUserRole } : null;
        const canRenameSelf = Boolean(selfTarget && canRenameProfileUser(selfTarget));
        const fieldLabel: React.CSSProperties = { color: '#777', fontSize: 12, margin: '10px 0 5px', textAlign: 'right' };
        const sectionTitle: React.CSSProperties = { color: '#8a8a8a', fontSize: 12, margin: '16px 0 2px', textAlign: 'right' };
        const rowS: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 48, borderBottom: '1px solid #e8e8e8' };
        const rowLabel: React.CSSProperties = { color: '#222', fontSize: 13, flex: 1, textAlign: 'right' };
        const isOn = (v: string) => v === 'تشغيل';
        const setOpt = (field: string, setter: (v: string) => void, v: string) => { setter(v); void saveSettingToFirebase(field, v); };
        const selectRow = (label: string, field: string, value: string, setter: (v: string) => void, options: string[]) => (
          <div key={field} style={rowS}>
            <span style={rowLabel}>{label}</span>
            <div style={{ width: '44%', flexShrink: 0 }}><SettingsSelect value={value} options={options} onChange={(v) => setOpt(field, setter, v)} /></div>
          </div>
        );
        const switchRow = (label: string, field: string, value: string, setter: (v: string) => void) => (
          <div key={field} style={rowS}>
            <span style={rowLabel}>{label}</span>
            <SettingsSwitch checked={isOn(value)} onChange={(c) => setOpt(field, setter, c ? 'تشغيل' : 'إيقاف')} />
          </div>
        );
        const soundRow = (label: string, field: string, value: string, setter: (v: string) => void) => (
          <div key={field} style={rowS}>
            <span style={rowLabel}>{label}</span>
            <SettingsSwitch checked={isOn(value)} onChange={(c) => {
              const nv = c ? 'تشغيل' : 'إيقاف';
              setter(nv);
              void saveSettingToFirebase(field, nv);
              const cur: Record<string, string> = { chatSoundsSetting, privateSoundsSetting, notifSoundsSetting, mentionSoundSetting };
              cur[field] = nv;
              const legacy = Object.values(cur).some(isOn) ? 'تشغيل' : 'صامت';
              setSoundSetting(legacy);
              void saveSettingToFirebase('soundSetting', legacy);
            }} />
          </div>
        );
        const inputS: React.CSSProperties = { width: '100%', height: 40, border: 0, borderRadius: 10, background: '#f3f3f3', padding: '0 12px', fontSize: 13, boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none', marginBottom: 8 };
        const panelBtn = (bg: string): React.CSSProperties => ({ width: '100%', height: 40, border: 0, borderRadius: 10, background: bg, color: '#fff', fontSize: 13, fontWeight: 700, cursor: acctBusy ? 'default' : 'pointer', opacity: acctBusy ? 0.6 : 1, fontFamily: 'inherit' });
        const chevronL = <svg width="17" height="17" viewBox="0 0 24 24" style={{ flexShrink: 0 }}><path d="M15 5l-7 7 7 7" fill="none" stroke="#9a9a9a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
        const moreRow = (key: 'email' | 'password' | 'delete', icon: React.ReactNode, label: string, danger: boolean, panel: React.ReactNode) => (
          <div key={key}>
            <button type="button" onClick={() => { setAcctErr(''); setAcctMsg(''); setMoreAction(moreAction === key ? null : key); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', height: 50, border: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', direction: 'rtl', borderBottom: '1px solid #e8e8e8', padding: '0 4px' }}>
              <span style={{ display: 'flex', width: 28, justifyContent: 'center' }}>{icon}</span>
              <span style={{ flex: 1, textAlign: 'right', fontSize: 14, color: danger ? '#dc2626' : '#222' }}>{label}</span>
              {chevronL}
            </button>
            {moreAction === key && <div style={{ padding: '14px 4px 6px' }}>
              {panel}
              {acctErr && <div style={{ color: '#dc2626', fontSize: 13, marginTop: 8, textAlign: 'right' }}>{acctErr}</div>}
              {acctMsg && <div style={{ color: '#16a34a', fontSize: 13, marginTop: 8, textAlign: 'right' }}>{acctMsg}</div>}
            </div>}
          </div>
        );
        return (
          <div className="video-profile-backdrop" onClick={() => setShowSettingsModal(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)', zIndex: 110, display: 'flex', justifyContent: 'center', alignItems: 'stretch', direction: 'rtl', padding: 0 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '664px', background: '#fff', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 32px rgba(0,0,0,.35)', height: '100dvh', maxHeight: '100dvh' }}>
              <div style={{ position: 'relative', background: '#002630', color: '#fff', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 12px 10px' }}>
                <button type="button" aria-label="إغلاق" onClick={() => setShowSettingsModal(false)} style={{ position: 'absolute', top: 10, left: 10, zIndex: 4, width: 28, height: 28, borderRadius: '50%', border: 0, background: '#00161d', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
                </button>
                <div style={{ position: 'relative', width: 62, height: 62 }}>
                  <div style={{ width: 62, height: 62, borderRadius: '50%', overflow: 'hidden', border: '2px solid #fff', background: '#334155', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {profileAvatar ? <img src={profileAvatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 30 }}>👤</span>}
                  </div>
                  {canEditAvatar && (
                    <button type="button" aria-label={profileAvatar ? 'تغيير الصورة' : 'إضافة صورة'} onClick={() => avatarInputRef.current?.click()} style={{ position: 'absolute', left: -8, bottom: -3, width: 25, height: 25, borderRadius: '50%', background: BLUE, border: '2px solid #fff', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#fff"><path d="M9 3L7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" /></svg>
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6, fontSize: 12, fontWeight: 600 }}>
                  {!user?.isAnonymous && <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#6cb52d" /><path d="M6.5 12.5l4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  {hasRankForCustomization && <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round"><path d="M6 3h12l4 6-10 12L2 9z" /><path d="M2 9h20M9 3l-2 6 5 12M15 3l2 6-5 12" /></svg>}
                  <span>{rankText}</span>
                  {!user?.isAnonymous && <span>{selfLevel}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, maxWidth: '100%' }}>
                  <span {...(hasRankForCustomization ? crystalProps(myName) : {})} style={hasRankForCustomization ? { display: 'inline-block', ...getNameStyleProps(nameStyle || 'normal', nameColor), fontSize: 20, fontWeight: 800, letterSpacing: 2 } : { color: nameColor, fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>{myName}</span>
                  {canRenameSelf && (
                    <button type="button" aria-label="تغيير الاسم" onClick={() => { const nn = window.prompt('اكتب الاسم الجديد', String(myName)); if (nn && nn.trim()) void handleUpdateUserName(nn, selfTarget); }} style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', display: 'flex' }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="#8a9aa0"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" /></svg>
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, minHeight: 22, maxWidth: '100%' }}>
                  {editingStatus ? (
                    <input
                      autoFocus
                      value={profileStatus}
                      maxLength={60}
                      onChange={(e) => setProfileStatus(e.target.value)}
                      onBlur={() => { setEditingStatus(false); const s = profileStatus.trim(); setProfileStatus(s); void saveSettingToFirebase('profileStatus', s); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                      style={{ background: 'transparent', border: 0, borderBottom: '1px solid rgba(255,255,255,.4)', color: '#fff', textAlign: 'center', fontSize: 12.5, outline: 'none', width: 210, fontFamily: 'inherit' }}
                    />
                  ) : (
                    <>
                      <span onClick={() => setEditingStatus(true)} style={{ fontStyle: 'italic', fontSize: 12.5, color: profileStatus ? '#d5e0e4' : '#8aa0a8', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profileStatus || 'ضع حالتك هنا'}</span>
                      <button type="button" aria-label="تعديل الحالة" onClick={() => setEditingStatus(true)} style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', display: 'flex' }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="#8a9aa0"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" /></svg>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', borderBottom: '1px solid #e2e2e2', background: '#fff', direction: 'rtl', flexShrink: 0, overflowX: 'auto', padding: '0 6px', scrollbarWidth: 'none' as any }}>
                {tabsList.map(([key, label]) => (
                  <div key={key} onClick={() => { setSettingsTab(key as any); setMoreAction(null); }} style={{ padding: '0 11px', height: 38, display: 'flex', alignItems: 'center', fontSize: 13, whiteSpace: 'nowrap', cursor: 'pointer', flexShrink: 0, fontWeight: settingsTab === key ? 800 : 500, color: settingsTab === key ? '#222' : '#777', borderBottom: settingsTab === key ? `3px solid ${BLUE}` : '3px solid transparent', marginBottom: -1 }}>{label}</div>
                ))}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', background: '#fff' }}>
                {settingsTab === 'info' && (
                  <div style={{ padding: '4px 14px 28px' }}>
                    {([
                      ['تحديد العمر', 'age', profileAge, setProfileAge, ['عدم إظهار', '18 سنة', '20 سنة', '25 سنة', '30 سنة', '34 سنة', '40 سنة', '50 سنة']],
                      ['تحديد الجنس', 'gender', profileGender, setProfileGender, ['غير محدد', 'ذكر', 'أنثى']],
                      ['البلد', 'country', profileCountry, setProfileCountry, COUNTRIES_LIST],
                      ['العلاقة', 'relationship', profileRelationship, setProfileRelationship, ['عدم إظهار', 'أعزب', 'متزوج', 'مرتبط', 'مطلق', 'أرمل']]
                    ] as any[]).map(([label, field, value, setter, options]: any) => (
                      <div key={field}>
                        <div style={fieldLabel}>{label}</div>
                        <SettingsSelect
                          value={value}
                          options={options}
                          onChange={(v) => { setter(v); void saveSettingToFirebase(field, v); }}
                          renderLeading={field === 'country' ? (o: string) => <CircleFlag country={o} flag={getCountryFlag(o)} size={22} /> : undefined}
                        />
                      </div>
                    ))}
                    <div style={fieldLabel}>معلوماتي</div>
                    <textarea
                      value={profileBio}
                      maxLength={800}
                      onChange={(e) => setProfileBio(e.target.value)}
                      style={{ width: '100%', height: 110, border: 0, borderRadius: 12, background: '#f3f3f3', padding: 11, fontSize: 13, direction: 'rtl', resize: 'none', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none' }}
                    />
                    <div style={{ textAlign: 'left', direction: 'ltr', color: '#8a8a8a', fontSize: 12, marginTop: 4 }}>{profileBio.length} / 800</div>
                    <button type="button" onClick={() => { saveSettingToFirebase('age', profileAge); saveSettingToFirebase('gender', profileGender); saveSettingToFirebase('country', profileCountry); saveSettingToFirebase('relationship', profileRelationship); saveSettingToFirebase('bio', profileBio); setSuccessMessage('تم حفظ المعلومات'); setTimeout(() => setSuccessMessage(''), 1800); }} style={{ marginTop: 10, minWidth: 84, height: 36, padding: '0 22px', border: 0, borderRadius: 18, background: BLUE, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>حفظ</button>
                  </div>
                )}

                {settingsTab === 'options' && (
                  <div style={{ padding: '0 14px 28px' }}>
                    <div style={sectionTitle}>الخصوصية</div>
                    {selectRow('دردشة خاصة', 'privateChatSetting', privateChatSetting, setPrivateChatSetting, ['تشغيل', 'عضو', 'الأصدقاء فقط', 'إيقاف'])}
                    {selectRow('الذين يمكنهم إرسال صور خاصة', 'privateImagesSetting', privateImagesSetting, setPrivateImagesSetting, ['الجميع', 'الأصدقاء فقط', 'أنا فقط'])}
                    {selectRow('من يمكنه رؤية أصدقائي', 'friendsVisibilitySetting', friendsVisibilitySetting, setFriendsVisibilitySetting, ['الجميع', 'الأصدقاء فقط', 'أنا فقط'])}
                    {selectRow('من يمكنه رؤية نقاطي', 'pointsVisibilitySetting', pointsVisibilitySetting, setPointsVisibilitySetting, ['الجميع', 'الأصدقاء فقط', 'أنا فقط'])}
                    {switchRow('طلبات الصداقة', 'friendRequestsSetting', friendRequestsSetting, setFriendRequestsSetting)}
                    {switchRow('طلبات التحدث', 'talkRequestsSetting', talkRequestsSetting, setTalkRequestsSetting)}

                    <div style={sectionTitle}>الدردشة</div>
                    {switchRow('ظهور رسائل الانضمام', 'joinMessagesSetting', joinMessagesSetting, setJoinMessagesSetting)}
                    {switchRow('كتم الرسائل غير المرغوبة', 'muteUnwantedSetting', muteUnwantedSetting, setMuteUnwantedSetting)}
                    {switchRow('فتح الخاص تلقائيًا للرسائل غير المقروءة', 'autoOpenUnreadSetting', autoOpenUnreadSetting, setAutoOpenUnreadSetting)}
                    {selectRow('الثيم', 'themeSetting', themeSetting, setThemeSetting, ['الثيم الافتراضي', 'فاتح', 'داكن'])}

                    <div style={sectionTitle}>الأصوات</div>
                    {soundRow('أصوات الدردشة', 'chatSoundsSetting', chatSoundsSetting, setChatSoundsSetting)}
                    {soundRow('أصوات الرسائل الخاصة', 'privateSoundsSetting', privateSoundsSetting, setPrivateSoundsSetting)}
                    {soundRow('أصوات الإشعارات', 'notifSoundsSetting', notifSoundsSetting, setNotifSoundsSetting)}
                    {soundRow('صوت ذكر اسمي', 'mentionSoundSetting', mentionSoundSetting, setMentionSoundSetting)}

                    <div style={sectionTitle}>عام</div>
                    {selectRow('لغة الدردشة', 'chatLanguageSetting', chatLanguageSetting, setChatLanguageSetting, ['Arabic', 'English'])}
                    {selectRow('منطقة التوقيت الزمني', 'timezoneSetting', timezoneSetting, setTimezoneSetting, ['Asia/Amman', 'Asia/Damascus', 'UTC'])}
                    <button onClick={async () => { await updateLastSeenOnExit(); await signOut(auth); setShowSettingsModal(false); localStorage.clear(); window.location.reload(); }} style={{ marginTop: 18, background: '#dc2626', color: '#fff', border: 0, padding: '10px 14px', borderRadius: 10, fontWeight: 700, cursor: 'pointer', fontSize: 12.5, fontFamily: 'inherit' }}>تسجيل الخروج 🚪</button>
                  </div>
                )}

                {settingsTab === 'look' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12, padding: '10px 14px 28px' }}>
                    {hasRankForCustomization ? (
                      <div style={{ padding: '14px', borderRadius: 12, background: '#f3f9fb', color: '#335', fontSize: 14, lineHeight: 1.8, textAlign: 'right' }}>
                        تخصيصات الاسم واللون والخلفية والزخرفة والصور موجودة كلها في تبويب
                        {' '}<button type="button" onClick={() => setSettingsTab('edit')} style={{ border: 0, background: 'transparent', color: BLUE, fontWeight: 800, cursor: 'pointer', fontSize: 14, padding: 0, fontFamily: 'inherit' }}>تعديل</button>.
                      </div>
                    ) : (
                      <>
                {!hasRankForCustomization && (
                  <div style={{color:'#159db9',fontWeight:700}}>
                    لون الاسم
                    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:6}}>
                      <div style={{width:34,height:34,borderRadius:8,background:nameColor,border:'2px solid #cbd5e1',flexShrink:0}} />
                      <input type="color" aria-label="اختيار أي لون" value={/^#[0-9a-f]{6}$/i.test(nameColor) ? nameColor : '#2563eb'} onChange={(e)=>applyNameColor(e.target.value)} style={{width:54,height:34,padding:0,border:0,background:'transparent',cursor:'pointer'}} />
                      <span style={{fontSize:11,color:'#64748b',fontWeight:500}}>يتلوّن اسمك فقط</span>
                      <button type="button" onClick={()=>{setNameColor('#2563eb');void saveSettingToFirebase('nameColorChosen', false);}} style={{marginRight:'auto',padding:'5px 10px',border:'1px solid #cbd5e1',borderRadius:6,background:'#fff',color:'#475569',fontSize:11,cursor:'pointer'}}>إلغاء اللون</button>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',gap:4,marginTop:8}}>
                      {NAME_COLOR_PALETTE.map(c => (
                        <button key={'plain'+c} type="button" aria-label={c} onClick={()=>applyNameColor(c)} style={{aspectRatio:'1',width:'100%',padding:0,borderRadius:5,background:c,border:nameColor.toLowerCase()===c?'2px solid #0f172a':'1px solid rgba(0,0,0,.18)',cursor:'pointer'}} />
                      ))}
                    </div>
                  </div>
                )}
                      </>
                    )}
                  </div>
                )}

                {settingsTab === 'friends' && (
                  <div style={{ padding: '10px 14px 28px' }}>
                    {filteredFriendsList.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '44px 10px', color: '#9a9a9a', fontSize: 14 }}>
                        <svg width="44" height="44" viewBox="0 0 24 24" fill="#d6d6d6" style={{ marginBottom: 14 }}><circle cx="12" cy="8" r="4.2" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
                        <div>قائمة أصدقائك فارغة</div>
                      </div>
                    ) : filteredFriendsList.map((f: any) => (
                      <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 4px', borderBottom: '1px solid #eee' }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{f.name}</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => openPrivateChatWithUser(f.friendUid, f.name)} style={{ border: 0, borderRadius: 8, padding: '7px 12px', background: '#159db9', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>خاص</button>
                          <button onClick={() => handleRemoveFriend(f.friendUid)} style={{ border: 0, borderRadius: 8, padding: '7px 12px', background: '#ef4444', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>حذف</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {settingsTab === 'ignore' && (
                  <div style={{ textAlign: 'center', padding: '44px 10px', color: '#9a9a9a', fontSize: 14 }}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>🚫</div>قائمة التجاهل فارغة
                  </div>
                )}

                {settingsTab === 'more' && (
                  <div style={{ padding: '6px 14px 28px' }}>
                    {user?.isAnonymous ? (
                      <div style={{ textAlign: 'center', padding: '44px 10px', color: '#9a9a9a', fontSize: 13 }}>هذه الخيارات متاحة للأعضاء المسجلين فقط</div>
                    ) : (
                      <>
                        {moreRow('email', <svg width="21" height="21" viewBox="0 0 24 24" fill="#777"><path d="M3 5h18a1 1 0 0 1 1 1v.5l-10 6.5L2 6.5V6a1 1 0 0 1 1-1zm-1 4l10 6.5L22 9v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V9z" /></svg>, 'تعديل البريد الإلكتروني', false, (
                          <>
                            <input type="email" dir="ltr" placeholder="البريد الإلكتروني الجديد" value={acctNewEmail} onChange={(e) => setAcctNewEmail(e.target.value)} style={inputS} />
                            <input type="password" dir="ltr" placeholder="كلمة المرور الحالية" value={acctCurPass} onChange={(e) => setAcctCurPass(e.target.value)} style={inputS} />
                            <button type="button" disabled={acctBusy} onClick={() => void handleChangeEmail()} style={panelBtn(BLUE)}>{acctBusy ? 'جارٍ الإرسال...' : 'إرسال رابط التأكيد'}</button>
                          </>
                        ))}
                        {moreRow('password', <svg width="21" height="21" viewBox="0 0 24 24" fill="#777"><path d="M14.5 2a6.5 6.5 0 0 0-6.2 8.4L2 16.7V22h5.3v-2.2H9.5v-2.2h2.2l2.2-2.2A6.5 6.5 0 1 0 14.5 2zm2.2 3.3a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z" /></svg>, 'تغيير الباسوورد', false, (
                          <>
                            <input type="password" dir="ltr" placeholder="كلمة المرور الحالية" value={acctCurPass} onChange={(e) => setAcctCurPass(e.target.value)} style={inputS} />
                            <input type="password" dir="ltr" placeholder="كلمة المرور الجديدة" value={acctNewPass} onChange={(e) => setAcctNewPass(e.target.value)} style={inputS} />
                            <input type="password" dir="ltr" placeholder="تأكيد كلمة المرور الجديدة" value={acctNewPass2} onChange={(e) => setAcctNewPass2(e.target.value)} style={inputS} />
                            <button type="button" disabled={acctBusy} onClick={() => void handleChangePassword()} style={panelBtn(BLUE)}>{acctBusy ? 'جارٍ التغيير...' : 'تغيير الباسوورد'}</button>
                          </>
                        ))}
                        {moreRow('delete', <svg width="21" height="21" viewBox="0 0 24 24" fill="#e53935"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zM5 9h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 9z" /></svg>, 'حذف عضوية', true, (
                          <>
                            <div style={{ color: '#b91c1c', fontSize: 13, lineHeight: 1.7, marginBottom: 10, textAlign: 'right' }}>تحذير: سيتم حذف عضويتك وبياناتك نهائياً ولا يمكن التراجع عن ذلك.</div>
                            <input type="password" dir="ltr" placeholder="أدخل كلمة المرور للتأكيد" value={acctCurPass} onChange={(e) => setAcctCurPass(e.target.value)} style={inputS} />
                            <button type="button" disabled={acctBusy} onClick={() => void handleDeleteAccount()} style={panelBtn('#dc2626')}>{acctBusy ? 'جارٍ الحذف...' : 'حذف عضويتي نهائياً'}</button>
                          </>
                        ))}
                      </>
                    )}
                  </div>
                )}

                {settingsTab === 'edit' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12, padding: '6px 14px 28px' }}>
                {canEditAvatar && <>
                  <div style={{padding:'7px 0',borderBottom:'1px solid #ddd'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10}}>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <div style={{width:54,height:54,borderRadius:'50%',overflow:'hidden',background:'#e5e7eb',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                          {profileAvatar ? <img src={profileAvatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:24}}>👤</span>}
                        </div>
                        <div><div style={{fontWeight:700,color:'#159db9'}}>الصورة الشخصية</div><div style={{fontSize:10,color:'#888'}}>{profileAvatar ? 'يمكنك تغييرها أو حذفها' : 'لا توجد صورة حالياً'}</div></div>
                      </div>
                      <div style={{display:'flex',gap:6}}>
                        <button onClick={()=>avatarInputRef.current?.click()} style={{padding:'6px 8px',border:0,borderRadius:5,background:'#13acd0',color:'#fff',cursor:'pointer'}}>📷 {profileAvatar ? 'تغيير' : 'إضافة'}</button>
                        {profileAvatar && <button onClick={handleDeleteAvatar} style={{padding:'6px 8px',border:0,borderRadius:5,background:'#dc2626',color:'#fff',cursor:'pointer'}}>🗑️ حذف</button>}
                      </div>
                    </div>
                  </div>
                </>}
                {canEditCover && <>
                  <div style={{padding:'7px 0',borderBottom:'1px solid #ddd'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10}}>
                      <div style={{display:'flex',alignItems:'center',gap:7,minWidth:0}}>
                        <div style={{width:70,height:40,borderRadius:5,overflow:'hidden',background:'#003d43',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                          {profileCover ? <img src={profileCover} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : <span style={{fontSize:20,color:'#fff'}}>🖼️</span>}
                        </div>
                        <div><div style={{fontWeight:700,color:'#159db9'}}>غلاف الملف الشخصي</div><div style={{fontSize:10,color:'#888'}}>{profileCover ? 'يمكنك تغييره أو حذفه' : 'لا يوجد غلاف حالياً'}</div></div>
                      </div>
                      <div style={{display:'flex',gap:6}}>
                        <button onClick={()=>coverInputRef.current?.click()} style={{padding:'6px 8px',border:0,borderRadius:5,background:'#13acd0',color:'#fff',cursor:'pointer'}}>🖼️ {profileCover ? 'تغيير' : 'إضافة'}</button>
                        {profileCover && <button onClick={handleDeleteCover} style={{padding:'6px 8px',border:0,borderRadius:5,background:'#dc2626',color:'#fff',cursor:'pointer'}}>🗑️ حذف</button>}
                      </div>
                    </div>
                  </div>
                </>}
                {canAddSong && <>
                  <div style={{padding:'7px 0',borderBottom:'1px solid #ddd'}}>
                    <div style={{fontWeight:700,color:'#159db9',marginBottom:8}}>🎵 أغنية الملف الشخصي</div>
                    <div style={{fontSize:10,color:'#888',marginBottom:8}}>{profileSong ? 'الأغنية مضافة ويمكنك تغييرها أو حذفها.' : 'أضف أغنية تظهر في ملفك الشخصي. هذه الميزة متاحة لصاحب الموقع وAdmin وSuper Admin وPremium فقط.'}</div>
                    <div style={{display:'flex',gap:7}}>
                      <button onClick={()=>songInputRef.current?.click()} style={{flex:1,padding:10,border:0,borderRadius:5,background:'#7c3aed',color:'#fff',cursor:'pointer'}}>🎵 {profileSong ? 'تغيير الأغنية' : 'إضافة أغنية'}</button>
                      {profileSong && <button onClick={handleDeleteSong} style={{padding:'7px 10px',border:0,borderRadius:5,background:'#dc2626',color:'#fff',cursor:'pointer'}}>🗑️ حذف</button>}
                    </div>
                  </div>
                </>}
                    {!hasRankForCustomization && (
                      <div style={{ padding: '14px', borderRadius: 12, background: '#f3f9fb', color: '#335', fontSize: 13, lineHeight: 1.8, textAlign: 'right' }}>
                        باقي ميزات التعديل (الغلاف، الأغنية، لون الاسم، لون الخلفية، زخرفة الاسم) متاحة لصاحب الموقع وAdmin وSuper Admin وPremium.
                      </div>
                    )}
                {hasRankForCustomization && <>
                  <div style={{color:'#159db9',fontWeight:700}}>
                    لون الاسم
                    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:6}}>
                      <div style={{width:34,height:34,borderRadius:8,background:`linear-gradient(180deg,rgba(255,255,255,.6) 0%,rgba(255,255,255,0) 52%,rgba(0,0,0,.14) 100%),${nameColor}`,boxShadow:'0 1px 0 rgba(255,255,255,.75) inset, 0 -2px 0 rgba(0,0,0,.18) inset, 0 2px 5px rgba(15,23,42,.28)',border:'2px solid #cbd5e1',flexShrink:0}} />
                      <input type="color" aria-label="اختيار أي لون" value={/^#[0-9a-f]{6}$/i.test(nameColor) ? nameColor : '#2563eb'} onChange={(e)=>applyNameColor(e.target.value)} style={{width:54,height:34,padding:0,border:0,background:'transparent',cursor:'pointer'}} />
                      <span style={{fontSize:11,color:'#64748b',fontWeight:500}}>اختر أي لون من القائمة أو من العجلة الكاملة</span>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',gap:4,marginTop:8}}>
                      {NAME_COLOR_PALETTE.map(c => (
                        <button key={c} type="button" aria-label={c} onClick={()=>applyNameColor(c)} style={{aspectRatio:'1',width:'100%',padding:0,borderRadius:5,background:`linear-gradient(180deg,rgba(255,255,255,.6) 0%,rgba(255,255,255,0) 52%,rgba(0,0,0,.14) 100%),${c}`,boxShadow:'0 1px 0 rgba(255,255,255,.75) inset, 0 -1px 0 rgba(0,0,0,.18) inset, 0 1px 3px rgba(15,23,42,.25)',border:nameColor.toLowerCase()===c?'2px solid #0f172a':'1px solid rgba(0,0,0,.18)',cursor:'pointer'}} />
                      ))}
                    </div>
                  </div>
                  <div style={{color:'#159db9',fontWeight:700}}>
                    لون خلفية الملف
                    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:6}}>
                      <div style={{width:34,height:34,borderRadius:8,background:crystalBg(profileBgColor || '#ffffff'),boxShadow:CRYSTAL_BOX_SHADOW_SM,border:'2px solid #cbd5e1',flexShrink:0}} />
                      <input type="color" aria-label="اختيار أي لون للخلفية" value={/^#[0-9a-f]{6}$/i.test(profileBgColor) ? profileBgColor : '#ffffff'} onChange={(e)=>applyProfileBg(e.target.value)} style={{width:54,height:34,padding:0,border:0,background:'transparent',cursor:'pointer'}} />
                      <span style={{fontSize:11,color:'#64748b',fontWeight:500}}>اختر أي لون من القائمة أو من العجلة الكاملة</span>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',gap:4,marginTop:8}}>
                      {NAME_COLOR_PALETTE.map(c => (
                        <button key={'bg'+c} type="button" aria-label={'خلفية '+c} onClick={()=>applyProfileBg(c)} style={{aspectRatio:'1',width:'100%',padding:0,borderRadius:5,background:crystalBg(c),boxShadow:'0 1px 0 rgba(255,255,255,.6) inset, 0 -1px 0 rgba(0,0,0,.2) inset, 0 1px 3px rgba(15,23,42,.25)',border:String(profileBgColor).toLowerCase()===c?'2px solid #0f172a':'1px solid rgba(0,0,0,.18)',cursor:'pointer'}} />
                      ))}
                    </div>
                    <div style={{marginTop:12}}>تدرج الألوان</div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:5,marginTop:6}}>
                      {[
                        ['#ff512f','#dd2476'],['#f7971e','#ffd200'],['#11998e','#38ef7d'],['#00c6ff','#0072ff'],['#8e2de2','#4a00e0'],['#f953c6','#b91d73'],
                        ['#1a2980','#26d0ce'],['#434343','#000000'],['#c33764','#1d2671'],['#ff9966','#ff5e62'],['#fc00ff','#00dbde'],['#ffffff','#94a3b8']
                      ].map(([c1,c2]) => {
                        const g = buildGradient(c1, c2, 135);
                        return <button key={g} type="button" aria-label={'تدرج '+c1+' '+c2} onClick={()=>applyProfileBg(g)} style={{height:34,padding:0,borderRadius:6,background:crystalBg(g),boxShadow:'0 1px 0 rgba(255,255,255,.6) inset, 0 -2px 0 rgba(0,0,0,.2) inset',border:profileBgColor===g?'2px solid #0f172a':'1px solid rgba(0,0,0,.18)',cursor:'pointer'}} />;
                      })}
                      {(() => { const rg = 'linear-gradient(90deg, #ef4444, #f97316, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7)'; return <button key="rainbow-bg" type="button" aria-label="تدرج قوس قزح" onClick={()=>applyProfileBg(rg)} style={{height:34,padding:0,borderRadius:6,background:rg,border:profileBgColor===rg?'2px solid #0f172a':'1px solid rgba(0,0,0,.18)',cursor:'pointer',gridColumn:'span 6'}} />; })()}
                    </div>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:10,flexWrap:'wrap'}}>
                      <span style={{fontSize:11,color:'#64748b',fontWeight:500}}>تدرج مخصص</span>
                      <input type="color" aria-label="اللون الأول" value={bgGradA} onChange={(e)=>setBgGradA(e.target.value)} style={{width:44,height:32,padding:0,border:0,background:'transparent',cursor:'pointer'}} />
                      <input type="color" aria-label="اللون الثاني" value={bgGradB} onChange={(e)=>setBgGradB(e.target.value)} style={{width:44,height:32,padding:0,border:0,background:'transparent',cursor:'pointer'}} />
                      <select value={bgGradAngle} onChange={(e)=>setBgGradAngle(e.target.value)} aria-label="اتجاه التدرج" style={{height:32,borderRadius:6,border:'1px solid #cbd5e1',fontSize:12}}>
                        <option value="90">← أفقي</option>
                        <option value="180">↓ عمودي</option>
                        <option value="135">↘ قطري</option>
                        <option value="45">↗ قطري معكوس</option>
                      </select>
                    </div>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginTop:8}}>
                      <div style={{flex:1,height:34,borderRadius:8,background:buildGradient(bgGradA,bgGradB,bgGradAngle),border:'1px solid #cbd5e1'}} />
                      <button type="button" onClick={()=>applyProfileBg(buildGradient(bgGradA,bgGradB,bgGradAngle))} style={{padding:'8px 14px',border:0,borderRadius:6,background:'#159db9',color:'#fff',cursor:'pointer',fontWeight:700}}>تطبيق التدرج</button>
                    </div>
                  </div>
                  <div style={{color:'#159db9',fontWeight:700}}>
                    زخرفة الاسم ({NAME_DECORATIONS.length - 1} زخرفة)
                    <div style={{fontSize:11,color:'#64748b',fontWeight:500,marginTop:4}}>لإظهار لون اسمك فقط دون زخرفة اختر «لون فقط — بدون زخرفة». بعض الزخارف لها ألوانها الخاصة ولا تتأثر بلون الاسم.</div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:6,marginTop:6,maxHeight:280,overflowY:'auto',padding:2}}>
                      {NAME_DECORATIONS.map(d => (
                        <button key={d.key} type="button" onClick={()=>{setNameStyle(d.key);void saveSettingToFirebase('nameStyle',d.key)}} style={{gridColumn:d.key==='normal'?'span 2':undefined,background:'#1e293b',border:nameStyle===d.key?'2px solid #22d3ee':'2px solid transparent',borderRadius:8,padding:'6px 4px',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:3,minWidth:0}}>
                          <span {...crystalProps(user?.displayName || guestName || 'اسمك')} style={{fontSize:14,fontWeight:700,display:'inline-block',maxWidth:'100%',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',...getNameStyleProps(d.key, nameColor)}}>{user?.displayName || guestName || 'اسمك'}</span>
                          <span style={{fontSize:10,color:'#cbd5e1',fontWeight:500}}>{d.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={()=>setSuccessMessage('إعدادات الملف محفوظة')} style={{padding:'8px 10px',border:0,borderRadius:5,background:'#13acd0',color:'#fff',fontWeight:700,cursor:'pointer'}}>حفظ التخصيصات 💾</button>
                </>}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {confirmRemoveFriend && (
        <div onClick={() => setConfirmRemoveFriend(null)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.6)',zIndex:400,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl',padding:16}}>
          <div onClick={(e)=>e.stopPropagation()} style={{width:'100%',maxWidth:320,background:'#fff',color:'#222',borderRadius:14,padding:'20px 18px',boxShadow:'0 12px 34px rgba(0,0,0,.45)',textAlign:'center'}}>
            <div style={{fontSize:17,fontWeight:800,marginBottom:8}}>حذف الصداقة</div>
            <div style={{fontSize:14,color:'#555',marginBottom:18,lineHeight:1.6}}>هل أنت متأكد من حذف {confirmRemoveFriend.name} من قائمة أصدقائك؟</div>
            <div style={{display:'flex',gap:10}}>
              <button onClick={async () => { const t = confirmRemoveFriend; setConfirmRemoveFriend(null); await handleRemoveFriend(t.uid); setSuccessMessage('تم حذف الصديق.'); }} style={{flex:1,padding:'11px 0',border:0,borderRadius:10,background:'#dc2626',color:'#fff',fontWeight:700,fontSize:15,cursor:'pointer'}}>نعم</button>
              <button onClick={() => setConfirmRemoveFriend(null)} style={{flex:1,padding:'11px 0',border:0,borderRadius:10,background:'#e5e7eb',color:'#222',fontWeight:700,fontSize:15,cursor:'pointer'}}>لا</button>
            </div>
          </div>
        </div>
      )}

      {selectedProfileUser && (
        <div className="video-profile-backdrop" onClick={() => { stopProfileSong(); setSelectedProfileUser(null); setShowProfileMenu(false); setShowProfileFlagMenu(false); }} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',zIndex:290,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl',padding:'14px'}}>
          <div onClick={(e)=>e.stopPropagation()} style={{width:'100%',maxWidth:'664px',height:'90dvh',maxHeight:'920px',background:canDisplayProfileCustomization(selectedProfileUser) && selectedProfileUser.profileBgColor ? selectedProfileUser.profileBgColor : '#fff',color:canDisplayProfileCustomization(selectedProfileUser) ? getContrastTextColor(selectedProfileUser.profileBgColor || '#fff') : '#333',borderRadius:'20px',overflow:'hidden',boxShadow:'0 12px 34px rgba(0,0,0,.45)',display:'flex',flexDirection:'column'}}>
            <div style={{position:'relative',height:'235px',background:'#000',color:'#fff',flexShrink:0,overflow:'hidden',isolation:'isolate'}}>
              {canDisplayProfileCustomization(selectedProfileUser) && selectedProfileUser.coverUrl && <img src={selectedProfileUser.coverUrl} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:1,filter:'none',mixBlendMode:'normal'}}/>}
              <div style={{position:'absolute',left:0,right:0,bottom:0,height:'55%',background:'linear-gradient(to bottom,rgba(0,0,0,0),rgba(0,0,0,.55))',pointerEvents:'none'}}/>
              <button onClick={()=>{stopProfileSong();setSelectedProfileUser(null);setShowProfileMenu(false);setShowProfileFlagMenu(false)}} style={{position:'absolute',top:14,left:14,zIndex:5,width:32,height:32,border:0,background:'transparent',color:'#fff',fontSize:20,cursor:'pointer',lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
              <button onClick={()=>setShowProfileMenu(v=>!v)} style={{position:'absolute',top:14,left:50,zIndex:5,width:32,height:32,border:0,background:'transparent',color:'#fff',fontSize:20,cursor:'pointer',lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center'}}>☰</button>
              <button onClick={()=>{setShowProfileFlagMenu(v=>!v);setShowProfileMenu(false)}} style={{position:'absolute',top:14,left:86,zIndex:5,width:32,height:32,border:0,background:'transparent',color:'#fff',fontSize:20,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>⚑</button>
              <button onClick={()=>openPrivateChatWithUser(selectedProfileUser.userId,selectedProfileUser.name)} style={{position:'absolute',top:14,right:14,zIndex:5,width:34,height:34,border:0,background:'transparent',color:'#fff',fontSize:27,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}><VideoIcon type="mail" size={22}/></button>

              {showProfileMenu && <div onClick={(e)=>e.stopPropagation()} style={{position:'absolute',top:70,left:20,zIndex:20,width:230,background:'#fff',color:'#333',borderRadius:10,boxShadow:'0 8px 22px rgba(0,0,0,.35)',overflow:'hidden'}}>
                <button onClick={()=>{openPrivateChatWithUser(selectedProfileUser.userId,selectedProfileUser.name);setShowProfileMenu(false)}} style={{width:'100%',padding:13,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>✉️ محادثة خاصة</button>
                {!isSelfProfile && !user?.isAnonymous && getProfileRank(selectedProfileUser) !== 'Guest' && (profileIsFriend
                  ? <button onClick={()=>{setConfirmRemoveFriend({uid:selectedProfileUser.userId,name:selectedProfileUser.name});setShowProfileMenu(false)}} style={{width:'100%',padding:13,border:0,background:'#fff',textAlign:'right',cursor:'pointer',color:'#b91c1c'}}>🚫 حذف الصداقة</button>
                  : (selectedProfileUser.friendRequestsSetting === 'إيقاف' ? null : <button onClick={()=>{handleSendFriendRequest(selectedProfileUser.userId,selectedProfileUser.name);setShowProfileMenu(false)}} style={{width:'100%',padding:13,border:0,background:'#fff',textAlign:'right',cursor:'pointer'}}>👤⁺ إضافة صديق</button>))}
              </div>}

              {showProfileFlagMenu && <div onClick={(e)=>e.stopPropagation()} style={{position:'fixed',top:'20vh',left:'50%',transform:'translateX(-50%)',zIndex:250,width:'min(250px, calc(100vw - 32px))',maxHeight:'60dvh',overflowY:'auto',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch',background:'#fff',color:'#333',borderRadius:10,boxShadow:'0 8px 22px rgba(0,0,0,.35)',touchAction:'pan-y'}}>
                <div style={{position:'sticky',top:0,zIndex:1,padding:'10px 13px',fontWeight:800,background:'#f1f5f9',borderBottom:'1px solid #e5e7eb',userSelect:'none'}}>إدارة الرتب والطرد</div>
                {canRenameProfileUser(selectedProfileUser) && <>
                  <button onClick={()=>{const nextName=window.prompt('اكتب الاسم الجديد',String(selectedProfileUser.displayName || selectedProfileUser.userName || selectedProfileUser.name || ''));if(nextName && nextName.trim()) void handleUpdateUserName(nextName);setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>✏️ تغيير الاسم</button>
                </>}
                {(isOwner || ['Owner','Super Admin','Admin'].includes(normalizedCurrentRole)) && !isSelfProfile && !isSiteOwnerProfile(selectedProfileUser) && <>
                  <button onClick={()=>{setShowKickDurationModal(true);setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🚫 طرد...</button>
                </>}
                {(isOwner || normalizedCurrentRole === 'Super Admin') && !isSelfProfile && getProfileRank(selectedProfileUser) === 'Member' && <>
                  {getUserLevelInfo(selectedProfileUser).level < 10 || !(({ ...selectedProfileUser, ...(liveUserProfiles[selectedProfileUser.userId] || {}) }) as any).levelUnlocked10
                    ? <button onClick={()=>{void handleSetMemberLevel10(selectedProfileUser.userId || selectedProfileUser.id, true);setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>⭐ رفع العضو إلى المستوى 10</button>
                    : <button onClick={()=>{void handleSetMemberLevel10(selectedProfileUser.userId || selectedProfileUser.id, false);setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>↩️ إلغاء رفع المستوى 10</button>}
                </>}
                {isOwner && !isSelfProfile && !isSiteOwnerProfile(selectedProfileUser) && <>
                  <button onClick={()=>{handleUpdateUserRole(selectedProfileUser.userId || selectedProfileUser.id,'Owner');setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🎁 إهداء رتبة Owner <RankIcon rank="Owner" size={18} /></button>
                  <button onClick={()=>{handleUpdateUserRole(selectedProfileUser.userId || selectedProfileUser.id,'Admin');setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🎁 إهداء رتبة Admin <RankIcon rank="Admin" size={18} /></button>
                  <button onClick={()=>{handleUpdateUserRole(selectedProfileUser.userId || selectedProfileUser.id,'Super Admin');setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🎁 إهداء رتبة Super Admin <RankIcon rank="Super Admin" size={18} /></button>
                  <button onClick={()=>{handleUpdateUserRole(selectedProfileUser.userId || selectedProfileUser.id,'Premium');setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🎁 إهداء رتبة Premium <RankIcon rank="Premium" size={18} /></button>
                  <button onClick={()=>{setShowRevokeRoleConfirm(true);setShowProfileFlagMenu(false)}} style={{width:'100%',padding:12,border:0,background:'#fff',textAlign:'right',cursor:'pointer'}}>↩️ سحب الرتبة</button>
                </>}
                {!isOwner && !['Owner','Super Admin','Admin'].includes(normalizedCurrentRole) && <div style={{padding:13,fontSize:12,color:'#64748b'}}>لا تملك صلاحية إدارة الرتب أو الطرد.</div>}
              </div>}

              {showRevokeRoleConfirm && <div onClick={()=>setShowRevokeRoleConfirm(false)} style={{position:'fixed',inset:0,zIndex:310,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'center',justifyContent:'center',padding:18,direction:'rtl'}}>
                <div onClick={(e)=>e.stopPropagation()} style={{width:'100%',maxWidth:330,background:'#fff',color:'#1f2937',borderRadius:14,overflow:'hidden',boxShadow:'0 12px 34px rgba(0,0,0,.4)'}}>
                  <div style={{padding:16,fontWeight:800,fontSize:17,borderBottom:'1px solid #e5e7eb'}}>تأكيد سحب الرتبة</div>
                  <div style={{padding:18,textAlign:'center'}}>هل أنت متأكد أنك تريد سحب الرتبة من هذا المستخدم؟</div>
                  <div style={{display:'flex',borderTop:'1px solid #e5e7eb'}}>
                    <button onClick={()=>{handleUpdateUserRole(selectedProfileUser.userId || selectedProfileUser.id,'Member');setShowRevokeRoleConfirm(false)}} style={{flex:1,padding:13,border:0,background:'#fff',cursor:'pointer',color:'#dc2626',fontWeight:700}}>نعم، اسحب الرتبة</button>
                    <button onClick={()=>setShowRevokeRoleConfirm(false)} style={{flex:1,padding:13,border:0,borderRight:'1px solid #e5e7eb',background:'#f8fafc',cursor:'pointer',fontWeight:700}}>لا</button>
                  </div>
                </div>
              </div>}

              {showKickDurationModal && <div onClick={()=>setShowKickDurationModal(false)} style={{position:'fixed',inset:0,zIndex:300,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'center',justifyContent:'center',padding:18,direction:'rtl'}}>
                <div onClick={(e)=>e.stopPropagation()} style={{width:'100%',maxWidth:330,background:'#fff',color:'#1f2937',borderRadius:14,overflow:'hidden',boxShadow:'0 12px 34px rgba(0,0,0,.4)'}}>
                  <div style={{padding:15,fontWeight:800,fontSize:17,borderBottom:'1px solid #e5e7eb'}}>مدة الطرد</div>
                  {[1,5,60].map((mins)=><button key={mins} onClick={()=>{handleKickUser(selectedProfileUser.userId,mins);setShowKickDurationModal(false)}} style={{width:'100%',padding:14,border:0,borderBottom:'1px solid #eee',background:'#fff',textAlign:'right',cursor:'pointer'}}>🚫 {mins===1?'دقيقة واحدة':mins===5?'5 دقائق':'ساعة واحدة'}</button>)}
                  <button onClick={()=>setShowKickDurationModal(false)} style={{width:'100%',padding:13,border:0,background:'#f8fafc',textAlign:'center',cursor:'pointer',color:'#64748b'}}>إلغاء</button>
                </div>
              </div>}

              <div style={{position:'absolute',bottom:24,left:0,right:0,zIndex:4,textAlign:'center',display:'flex',flexDirection:profileAvatarRight(selectedProfileUser)?'row':'column',alignItems:profileAvatarRight(selectedProfileUser)?'flex-end':'center',gap:profileAvatarRight(selectedProfileUser)?12:0,justifyContent:'flex-start',padding:profileAvatarRight(selectedProfileUser)?'0 18px':0,boxSizing:'border-box'}}>
                <div style={{position:'relative',width:112,height:112,borderRadius:'50%',background:'#334155',border:'4px solid rgba(255,255,255,.25)',padding:5,boxSizing:'border-box',flexShrink:0,zIndex:5}}>
                  <div onClick={()=>{if(selectedProfileUser.avatarUrl)setPreviewImage(selectedProfileUser.avatarUrl)}} style={{width:'100%',height:'100%',borderRadius:'50%',overflow:'hidden',background:'#e5e7eb',display:'flex',alignItems:'center',justifyContent:'center',cursor:selectedProfileUser.avatarUrl?'pointer':'default'}}>
                    {selectedProfileUser.avatarUrl?<img src={selectedProfileUser.avatarUrl} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:48}}>👤</span>}
                  </div>
                  <span style={{position:'absolute',right:1,bottom:1,width:22,height:22,borderRadius:'50%',background:'#73c600',border:'3px solid #fff'}}/>
                </div>
                <div style={{display:'flex',flexDirection:'column',alignItems:profileAvatarRight(selectedProfileUser)?'flex-start':'center',textAlign:profileAvatarRight(selectedProfileUser)?'right':'center',minWidth:0,flex:'0 1 auto',paddingBottom:profileAvatarRight(selectedProfileUser)?14:0,maxWidth:'100%'}}>
                <div style={{fontSize:14,fontWeight:700,marginTop:6,color:'#fff'}}>
                  {renderProfileRankLine(selectedProfileUser)}
                </div>
                <div style={{
                  fontSize:18,
                  fontWeight:800,
                  marginTop:1,
                  display:'inline-flex',
                  alignSelf:profileAvatarRight(selectedProfileUser)?'flex-start':'center',
                  padding:0,
                  borderRadius:0,
                  backgroundColor:'transparent',
                  color: (canDisplayProfileCustomization(selectedProfileUser) || hasPlainNameColor({ ...selectedProfileUser, ...(liveUserProfiles[selectedProfileUser.userId] || {}) })) ? (liveUserProfiles[selectedProfileUser.userId]?.nameColor || selectedProfileUser.nameColor || selectedProfileUser.color || '#2563eb') : '#000000'
                }}>
                  <span {...(canDisplayProfileCustomization({ ...selectedProfileUser, role: normalizeRole((liveUserProfiles[selectedProfileUser.userId] || {}).role || selectedProfileUser.role), email: (liveUserProfiles[selectedProfileUser.userId] || {}).email || selectedProfileUser.email }) ? crystalProps(liveUserProfiles[selectedProfileUser.userId]?.displayName || liveUserProfiles[selectedProfileUser.userId]?.userName || liveUserProfiles[selectedProfileUser.userId]?.name || selectedProfileUser.name) : {})} style={{
                    ...(() => {
                      const liveProfile = liveUserProfiles[selectedProfileUser.userId] || {};
                      const profileForStyle = { ...selectedProfileUser, role: normalizeRole(liveProfile.role || selectedProfileUser.role), email: liveProfile.email || selectedProfileUser.email };
                      return canDisplayProfileCustomization(profileForStyle)
                        ? ((liveProfile.nameStyle || selectedProfileUser.nameStyle || 'normal') === 'normal'
                          ? getNameStyleProps('normal', liveProfile.nameColor || selectedProfileUser.nameColor || selectedProfileUser.color || '#2563eb')
                          : getNameStyleProps(liveProfile.nameStyle || selectedProfileUser.nameStyle || 'normal', liveProfile.nameColor || selectedProfileUser.nameColor || selectedProfileUser.color || '#2563eb'))
                        : (hasPlainNameColor({ ...profileForStyle, ...liveProfile })
                          ? { color: liveProfile.nameColor || selectedProfileUser.nameColor, fontWeight: 'normal', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' }
                          : { color: '#000000', fontWeight: 'normal', textShadow: 'none', background: 'none', WebkitTextFillColor: 'currentColor', filter: 'none' });
                    })()
                  }}>
                    {liveUserProfiles[selectedProfileUser.userId]?.displayName || liveUserProfiles[selectedProfileUser.userId]?.userName || liveUserProfiles[selectedProfileUser.userId]?.name || selectedProfileUser.name}
                  </span>
                </div>
                </div>
              </div>
            </div>

            {(() => {
              const sp: any = selectedProfileUser;
              const hasCustom = canDisplayProfileCustomization(sp);
              const bodyBg = hasCustom && sp.profileBgColor ? sp.profileBgColor : '#fff';
              const fg = hasCustom ? getContrastTextColor(sp.profileBgColor || '#fff') : '#333';
              const lineColor = hasCustom ? 'rgba(128,128,128,.35)' : '#e5e7eb';
              const targetUid = sp.userId || sp.id;
              const pres: any = profilePresence;
              const onlineNow = (!!pres && pres.online === true && (!pres.lastActive || Date.now() - Number(pres.lastActive) <= 180000)) || onlineUsersList.some((u: any) => (u.id === targetUid || u.userId === targetUid) && u.online === true);
              const lastSeenMs = Math.max(Number(pres?.lastSeenAt || 0), Number(sp.lastSeenAt || 0));
              const lastSeenText = onlineNow ? currentClockTime : (lastSeenMs ? fmtLastSeenFull(lastSeenMs) : String(sp.lastSeen || ''));
              const roomRaw = String((onlineNow && pres?.roomName) ? pres.roomName : (sp.roomName || pres?.roomName || ''));
              const roomText = (!roomRaw || roomRaw === 'القائمة الرئيسية') ? roomRaw : roomMeta({ name: roomRaw }).title;
              const valid = (v: any) => !!v && !['عدم إظهار', 'غير محدد'].includes(String(v));
              const isFriendOfMe = friendsList.some((f: any) => (f.friendUid || f.userId || f.uid || f.id) === targetUid);
              const pointsHidden = getProfileRank(sp) === 'Guest' || !isSelfProfile && (sp.pointsVisibilitySetting === 'أنا فقط' || (sp.pointsVisibilitySetting === 'الأصدقاء فقط' && !isFriendOfMe));
              const num = getProfileRank(selectedProfileUser) === 'Site Owner' ? '1' : profileNumFor(targetUid, sp.profileNumber);
              const profileLink = `${window.location.origin}${window.location.pathname}#id${num}`;
              const ic = (children: React.ReactNode) => (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>{children}</svg>
              );
              const icGender = ic(<><circle cx="9" cy="14" r="4" /><path d="M9 18v4M7 21h4" /><circle cx="16" cy="8" r="3.2" /><path d="M18.4 5.6L22 2M18 2h4v4" /></>);
              const icGlobe = ic(<><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" /></>);
              const icPerson = ic(<><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor" /></>);
              const icHome = ic(<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor" />);
              const icEye = ic(<><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" /><circle cx="12" cy="12" r="3" fill="currentColor" /></>);
              const icCoins = ic(<><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>);
              const icTrend = ic(<path d="M2 17l6-6 4 4 9-9M15 6h6v6" />);
              const icLink = ic(<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>);
              const icCake = ic(<><path d="M4 21h16M5 21v-8h14v8M8 13V9M12 13V8M16 13V9" /></>);
              const icHeart = ic(<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" />);
              const rowBox: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', minHeight: 38, borderBottom: `1px solid ${lineColor}`, padding: '3px 4px', color: fg, fontSize: 13 };
              const labelBox: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 };
              const valueBox: React.CSSProperties = { textAlign: 'right', wordBreak: 'break-word' };
              const rows: Array<[string, React.ReactNode, string, string]> = [];
              if (valid(sp.age)) rows.push(['age', icCake, 'العمر', String(sp.age)]);
              if (valid(sp.gender)) rows.push(['gender', icGender, 'تحديد الجنس', String(sp.gender)]);
              if (valid(sp.relationship)) rows.push(['rel', icHeart, 'العلاقة', String(sp.relationship)]);
              if (valid(sp.country)) rows.push(['country', icGlobe, 'البلد', String(sp.country)]);
              if (sp.joinedDate && sp.joinedDate !== 'عدم إظهار') rows.push(['joined', icPerson, 'تاريخ الإنضمام', String(sp.joinedDate)]);
              if (roomText) rows.push(['room', icHome, 'الغرفة الحالية', roomText]);
              if (lastSeenText) rows.push(['seen', icEye, 'آخر تواجد', lastSeenText]);
              const lvInfo = getUserLevelInfo(sp);
              // النقاط المتبقية للوصول إلى المستوى التالي على سلّم النقاط الرئيسي (5000، 10000...)، تظهر للجميع.
              const nextScalePts = (() => { for (let l = 11; l <= MAX_MEMBER_LEVEL; l++) if (lvInfo.points < LEVEL_THRESHOLDS[l]) return LEVEL_THRESHOLDS[l] - lvInfo.points; return null; })();
              const showGiftTab = canGiftPoints && !isSelfProfile && !!targetUid;
              const tab = showGiftTab ? profileModalTab : 'info';
              return (
                <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', background: (hasCustom && sp.profileBgColor) ? crystalBg(bodyBg) : bodyBg, color: fg }}>
                  <div style={{ display: 'flex', gap: 26, padding: '0 18px 0', borderBottom: `1px solid ${lineColor}` }}>
                    {(showGiftTab ? [['info', 'معلوماتي'], ['gift', 'إهداء النقاط']] : [['info', 'معلوماتي']]).map(([k, l]) => (
                      <div key={k} onClick={() => setProfileModalTab(k as any)} style={{ padding: '8px 4px', fontWeight: tab === k ? 800 : 500, fontSize: 14, cursor: 'pointer', opacity: tab === k ? 1 : 0.65, borderBottom: tab === k ? '3px solid #13acd0' : '3px solid transparent', marginBottom: -1 }}>{l}</div>
                    ))}
                  </div>
                  {tab === 'info' && (<div style={{ padding: '0 14px 10px' }}>
                    {rows.map(([key, icon, label, value]) => (
                      <div key={key} style={rowBox}>
                        <div style={labelBox}>{icon}<span>{label}</span></div>
                        <div style={valueBox}>{value}</div>
                      </div>
                    ))}
                    {!pointsHidden && (
                      <div style={{ ...rowBox, alignItems: 'flex-start', padding: '6px 4px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={labelBox}>{icCoins}<span>النقاط</span></div>
                          <div style={labelBox}>{icTrend}<span>النقاط المطلوبة للمستوى التالي</span></div>
                        </div>
                        <div style={{ ...valueBox, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div>{lvInfo.points}</div>
                          <div>{nextScalePts !== null ? nextScalePts : '—'}</div>
                        </div>
                      </div>
                    )}
                    <div style={{ ...rowBox, borderBottom: 0 }}>
                      <div style={labelBox}>{icLink}<span>رابط الملف الشخصي</span></div>
                      <div style={{ ...valueBox, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 8, color: hasCustom ? fg : '#e5a51b', direction: 'ltr', flexDirection: 'row-reverse' }}>
                        <button type="button" aria-label="نسخ الرابط" onClick={() => { try { navigator.clipboard?.writeText(profileLink); } catch (e) { /* ignore */ } setProfileLinkCopied(true); window.setTimeout(() => setProfileLinkCopied(false), 1500); }} style={{ background: 'transparent', border: 0, padding: 2, cursor: 'pointer', color: 'inherit', display: 'flex' }}>
                          {profileLinkCopied
                            ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12l5 5L20 6" /></svg>
                            : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></svg>}
                        </button>
                        <span>{num}</span>
                      </div>
                    </div>
                  </div>)}
                  {tab === 'gift' && (
                    <div style={{ padding: '14px 14px 20px', direction: 'rtl' }}>
                      <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 18 }}>إهداء النقاط</div>
                      <div style={{ fontSize: 14, marginBottom: 8 }}>النقاط</div>
                      <select value={giftAmount} onChange={(e) => setGiftAmount(e.target.value)} style={{ width: '100%', height: 52, borderRadius: 6, border: `1px solid ${lineColor}`, background: '#f3f3f3', color: '#333', fontSize: 18, textAlign: 'center', textAlignLast: 'center', padding: '0 12px', direction: 'rtl' }}>
                        {[0, 50, 100, 150, 200, 300, 500, 1000].map(n => <option key={n} value={String(n)}>{n}</option>)}
                      </select>
                      <div style={{ fontSize: 13, lineHeight: 1.7, marginTop: 10 }}>ملاحظة سيتم خصم النقاط التي تقوم بارسالها من نقاطك الشخصية مع زيادة بنسبة 50% مثال لو ارسالنا 100 نقطة الى الشخص سيتم خصم 150 نقطة من نقاطك</div>
                      {Number(giftAmount) > 0 && (
                        <button type="button" disabled={giftBusy} onClick={() => void sendGiftPoints()} style={{ marginTop: 16, width: '100%', padding: '12px 10px', border: 0, borderRadius: 8, background: '#13acd0', color: '#fff', fontSize: 16, fontWeight: 700, cursor: giftBusy ? 'default' : 'pointer', opacity: giftBusy ? 0.6 : 1 }}>{giftBusy ? 'جارٍ الإرسال...' : `إهداء ${giftAmount} نقطة`}</button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {settingsDropdownTop !== null && (() => {
        const BL = '#1da1d8';
        const rowS: React.CSSProperties = { position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: 38, border: 0, borderBottom: '1px solid #e5e5e5', background: '#fff', color: '#7a7a7a', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', direction: 'rtl' };
        const icS: React.CSSProperties = { position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', display: 'flex' };
        return (
          <div onClick={() => setSettingsDropdownTop(null)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'transparent' }}>
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: settingsDropdownTop, right: 6, width: 164, background: '#fff', border: '1px solid #ddd', borderRadius: 4, boxShadow: '0 4px 14px rgba(0,0,0,.2)', overflow: 'hidden' }}>
              <button type="button" onClick={() => { setSettingsDropdownTop(null); setShowSettingsModal(true); setSettingsTab('info'); }} style={rowS}>
                <span style={icS}><svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={BL} /><circle cx="12" cy="9.5" r="3.6" fill="#fff" /><path d="M5.2 19c1.2-3 3.7-4.4 6.8-4.4s5.6 1.4 6.8 4.4A10 10 0 0 1 12 22a10 10 0 0 1-6.8-3z" fill="#fff" /></svg></span>
                <span>ملف الشخصي</span>
              </button>
              <button type="button" onClick={() => { setSettingsDropdownTop(null); void leaveRoomToLobby(); }} style={rowS}>
                <span style={icS}><svg width="18" height="18" viewBox="0 0 24 24" fill={BL}><path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg></span>
                <span>قائمة الغرف</span>
              </button>
              <button type="button" onClick={() => { setSettingsDropdownTop(null); setShowLogoutConfirm(true); }} style={{ ...rowS, borderBottom: 0 }}>
                <span style={icS}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={BL} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" /><path d="M9 12h12M17 7l5 5-5 5" transform="rotate(180 15.5 12)" /></svg></span>
                <span>خروج</span>
              </button>
            </div>
          </div>
        );
      })()}

      {showLogoutConfirm && (
        <div onClick={() => setShowLogoutConfirm(false)} style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, direction: 'rtl' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 250, background: '#fff', borderRadius: 12, padding: '16px 14px 12px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,.35)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#222', lineHeight: 1.6, marginBottom: 12 }}>هل أنت متأكد من الخروج من العضوية؟</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={async () => { setShowLogoutConfirm(false); try { await updateLastSeenOnExit(); await signOut(auth); } catch (e) { console.error(e); } localStorage.clear(); window.location.reload(); }} style={{ flex: 1, padding: '8px 0', border: 0, borderRadius: 8, background: '#dc2626', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>نعم</button>
              <button type="button" onClick={() => setShowLogoutConfirm(false)} style={{ flex: 1, padding: '8px 0', border: 0, borderRadius: 8, background: '#e5e7eb', color: '#333', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>لا</button>
            </div>
          </div>
        </div>
      )}

      {userTapMenu && (() => {
        const t = userTapMenu;
        const tid = t.u?.userId || t.u?.uid || t.u?.id;
        const tname = liveUserProfiles[tid]?.displayName || t.u?.name || t.u?.userName || t.u?.user || 'مستخدم';
        const above = t.rowBottom + 100 > window.innerHeight;
        const itemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '11px 14px', border: 0, background: 'transparent', color: '#333', fontSize: 14, whiteSpace: 'nowrap', cursor: 'pointer', direction: 'rtl', textAlign: 'right', fontFamily: 'inherit' };
        return (
          <div onClick={() => setUserTapMenu(null)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'transparent' }}>
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', left: Math.max(8, Math.min(t.left + 8, window.innerWidth - 184)), top: above ? Math.max(8, t.rowTop - 92) : t.rowBottom - 6, width: 176, background: '#fff', borderRadius: 14, boxShadow: '0 6px 22px rgba(0,0,0,.28)', overflow: 'hidden' }}>
              <button type="button" onClick={() => { setUserTapMenu(null); if (t.before) t.before(); void openPrivateChatWithUser(tid, tname); }} style={itemStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#444" style={{ flexShrink: 0 }}><path d="M12 3C6.5 3 2 6.6 2 11c0 2.3 1.2 4.4 3.2 5.8L4.5 21l4.3-2.2c1 .3 2.1.4 3.2.4 5.5 0 10-3.6 10-8s-4.5-8-10-8z" /></svg>
                <span>محادثة خاصة</span>
              </button>
              <button type="button" onClick={() => { setUserTapMenu(null); if (t.before) t.before(); void openUserProfile(t.u); }} style={itemStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#444" style={{ flexShrink: 0 }}><circle cx="12" cy="8" r="4.2" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
                <span>عرض الملف الشخصي</span>
              </button>
            </div>
          </div>
        );
      })()}

      {activeVideoUrl && user && <FloatingYouTube url={activeVideoUrl} tick={ytOpenTick} onClose={() => setActiveVideoUrl(null)} />}

      {previewImage && (
        <div 
          onClick={() => setPreviewImage(null)} 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 600, display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center', alignItems: 'center', padding: '16px', cursor: 'pointer' }}
        >
          <img src={previewImage} alt="معاينة" style={{ maxWidth: '90%', maxHeight: '76dvh', borderRadius: '8px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', objectFit: 'contain' }} />
          <a href={previewImage} download="chat-image.jpg" onClick={(e) => e.stopPropagation()} style={{ color: '#fff', textDecoration: 'none', fontSize: 14, fontWeight: 700, padding: '8px 18px', borderRadius: 20, border: '1px solid rgba(255,255,255,.4)', background: 'rgba(255,255,255,.14)' }}>⬇ تنزيل الصورة</a>
        </div>
      )}

    </div>
  );
}
