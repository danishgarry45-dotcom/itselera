// AnimasiStatus.jsx
// Ilustrasi beranimasi di halaman status pesanan (terinspirasi animasi pelacakan ala Gojek):
// DIBAYAR  → struk pesanan tercetak, bel berbunyi
// DITERIMA → koki memotong bahan
// DIPROSES → koki menumis di wajan, api dan uap bergerak
// SIAP     → mahasiswa berjas almamater ITS datang ke konter, menunjukkan nomor, mengambil pesanan
// SELESAI  → pesanan di tangan mahasiswa, konfeti dan hati
// Digambar dengan SVG + animasi CSS (animasi.css). Gerak berhenti bila pengguna memilih "kurangi gerakan".

import './animasi.css';

const KULIT = '#F2C29B';
const TINTA = '#15124F';

function Kios({ children }) {
  return (
    <>
      <rect x="0" y="0" width="360" height="190" fill="#E4F4FC" />
      <circle cx="318" cy="30" r="14" fill="#FFE680" className="a-matahari" />
      <g className="a-awan"><ellipse cx="40" cy="30" rx="18" ry="7" fill="#fff" /><ellipse cx="54" cy="26" rx="12" ry="8" fill="#fff" /></g>
      <rect x="0" y="160" width="360" height="30" fill="#ECEBF5" />
      {/* tiang dan atap kios */}
      <rect x="46" y="40" width="7" height="122" rx="3" fill="#5E5B7E" />
      <rect x="307" y="40" width="7" height="122" rx="3" fill="#5E5B7E" />
      <rect x="36" y="22" width="288" height="16" rx="6" fill="#2D1FB3" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${36 + i * 32} 36h32v8a16 12 0 0 1-32 0z`} fill={i % 2 ? '#FFD633' : '#fff'} />
      ))}
      <text x="104" y="34" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" fontFamily="Poppins, sans-serif">KANTIN PUSAT ITS</text>
      {children}
    </>
  );
}

function Koki({ lengan, kepalaKelas = 'a-angguk' }) {
  return (
    <g>
      {/* badan dan celemek */}
      <path d="M150 122 Q152 92 180 89 Q208 92 210 122 Z" fill="#fff" />
      <path d="M166 97h28v25h-28z" fill="#2D1FB3" />
      <path d="M170 97 L180 89 L190 97" fill="none" stroke="#2D1FB3" strokeWidth="3" />
      <g className={kepalaKelas}>
        <rect x="175" y="80" width="10" height="10" rx="3" fill={KULIT} />
        <circle cx="180" cy="70" r="16" fill={KULIT} />
        {/* topi koki */}
        <circle cx="169" cy="49" r="9" fill="#fff" />
        <circle cx="180" cy="44" r="11" fill="#fff" />
        <circle cx="191" cy="49" r="9" fill="#fff" />
        <rect x="166" y="51" width="28" height="9" rx="3" fill="#fff" />
        <rect x="166" y="57" width="28" height="3" fill="#E7E5F2" />
        <circle cx="174.5" cy="70" r="2" fill={TINTA} />
        <circle cx="185.5" cy="70" r="2" fill={TINTA} />
        <circle cx="170" cy="76" r="3" fill="#F7A6A0" opacity=".7" />
        <circle cx="190" cy="76" r="3" fill="#F7A6A0" opacity=".7" />
        <path d="M175 77 Q180 82 185 77" fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
      </g>
      {lengan}
    </g>
  );
}

function Meja() {
  return (
    <>
      <rect x="40" y="118" width="280" height="44" rx="6" fill="#fff" />
      <rect x="40" y="118" width="280" height="7" rx="3" fill="#FFD633" />
      <rect x="60" y="134" width="240" height="4" rx="2" fill="#ECEBF5" />
    </>
  );
}

function Lengan({ d }) {
  return <path d={d} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />;
}

// ── DIPROSES: menumis ──
function AdeganMasak() {
  return (
    <Kios>
      <Koki lengan={<Lengan d="M156 100 Q146 110 152 118" />} kepalaKelas="a-angguk-cepat" />
      <Meja />
      {/* kompor dan api */}
      <rect x="212" y="108" width="68" height="11" rx="3" fill={TINTA} />
      <g className="a-api">
        <path d="M228 108 Q224 98 230 92 Q232 100 236 102 Q238 96 236 92 Q244 100 240 108Z" fill="#FF8A3D" />
        <path d="M244 108 Q241 99 246 94 Q249 101 252 103 Q254 97 252 93 Q259 101 256 108Z" fill="#FF8A3D" />
        <path d="M260 108 Q257 100 262 96 Q264 102 267 104 Q268 99 267 96 Q273 102 270 108Z" fill="#FF8A3D" />
        <path d="M232 108 Q231 102 234 99 Q236 104 238 108Z" fill="#FFD633" />
        <path d="M248 108 Q247 102 250 99 Q252 104 254 108Z" fill="#FFD633" />
        <path d="M262 108 Q261 103 264 100 Q266 104 267 108Z" fill="#FFD633" />
      </g>
      {/* wajan + lengan kanan bergoyang bersama */}
      <g className="a-wajan">
        <path d="M216 90 Q246 118 276 90 Z" fill={TINTA} />
        <path d="M216 90 H276" stroke="#2A2760" strokeWidth="3" />
        <line x1="216" y1="90" x2="200" y2="86" stroke="#5E5B7E" strokeWidth="5" strokeLinecap="round" />
        <Lengan d="M204 100 Q206 92 200 87" />
        <circle cx="200" cy="87" r="4.5" fill={KULIT} />
        <g className="a-tumis">
          <circle cx="236" cy="88" r="4" fill="#FFD633" />
          <circle cx="248" cy="86" r="3.5" fill="#8BC34A" />
          <circle cx="258" cy="89" r="4" fill="#FF8A3D" />
          <rect x="242" y="82" width="7" height="4" rx="2" fill="#fff" />
        </g>
      </g>
      {/* uap */}
      <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round">
        <path className="a-uap" d="M234 70 q-6 -8 0 -16 q6 -8 0 -16" />
        <path className="a-uap a-tunda1" d="M248 72 q-6 -8 0 -16 q6 -8 0 -16" />
        <path className="a-uap a-tunda2" d="M262 70 q-6 -8 0 -16 q6 -8 0 -16" />
      </g>
    </Kios>
  );
}

// ── DITERIMA: memotong bahan ──
function AdeganSiapkan() {
  return (
    <Kios>
      {/* kertas pesanan tergantung */}
      <g className="a-ayun">
        <line x1="248" y1="44" x2="248" y2="56" stroke="#5E5B7E" strokeWidth="2" />
        <rect x="236" y="56" width="24" height="30" rx="3" fill="#fff" />
        <path d="M241 64h14M241 70h14M241 76h9" stroke="#C9C6EA" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <Koki lengan={<Lengan d="M204 100 Q214 108 212 117" />} />
      <Meja />
      {/* talenan dan bahan */}
      <rect x="92" y="111" width="74" height="9" rx="4" fill="#C98B52" />
      <g className="a-loncat"><circle cx="104" cy="108" r="4" fill="#E74C3C" /></g>
      <g className="a-loncat a-tunda1"><rect x="112" y="105" width="8" height="5" rx="2" fill="#8BC34A" /></g>
      <g className="a-loncat a-tunda2"><circle cx="126" cy="108" r="3.5" fill="#FFD633" /></g>
      <circle cx="98" cy="104" r="7" fill="#E74C3C" /><path d="M98 96v3" stroke="#3E8E41" strokeWidth="2.5" strokeLinecap="round" />
      {/* pisau + lengan kiri memotong */}
      <g className="a-potong">
        <Lengan d="M156 100 Q150 104 146 104" />
        <circle cx="145" cy="104" r="4.5" fill={KULIT} />
        <rect x="140" y="101" width="12" height="6" rx="2" fill={TINTA} transform="rotate(-8 146 104)" />
        <path d="M140 104 L124 108 L124 102 Z" fill="#D9DCE6" />
      </g>
    </Kios>
  );
}

// ── DIBAYAR: struk tercetak, menunggu tenant menerima ──
function AdeganTerima() {
  return (
    <Kios>
      <Koki lengan={<><Lengan d="M156 100 Q148 110 152 118" /><Lengan d="M204 100 Q214 106 216 102" /></>} kepalaKelas="a-toleh" />
      <g className="a-gelembung">
        <circle cx="214" cy="56" r="12" fill="#FFD633" />
        <text x="214" y="61" textAnchor="middle" fontSize="15" fontWeight="800" fill={TINTA} fontFamily="Poppins, sans-serif">!</text>
      </g>
      <Meja />
      {/* bel */}
      <g className="a-bel">
        <path d="M112 116 Q112 100 124 100 Q136 100 136 116 Z" fill="#FFD633" />
        <rect x="108" y="115" width="32" height="4" rx="2" fill="#5E5B7E" />
        <circle cx="124" cy="98" r="3" fill="#5E5B7E" />
      </g>
      {/* mesin struk */}
      <rect x="222" y="96" width="52" height="23" rx="5" fill={TINTA} />
      <rect x="230" y="100" width="36" height="3" rx="1.5" fill="#5E5B7E" />
      <g className="a-cetak">
        <rect x="233" y="70" width="30" height="31" fill="#fff" />
        <path d="M238 78h20M238 84h20M238 90h13" stroke="#C9C6EA" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </Kios>
  );
}

// ── Mahasiswa berjas almamater ITS (biru tua, kancing emas, lambang ITS di saku) ──
// Lambang memakai berkas frontend/public/logo-its.png, bukan gambar ulang.
const JAS = '#1F2B7A';
const JAS_GELAP = '#17205E';
const CELANA = '#2A2D45';

function Tas({ centang = '#2D1FB3', warnaCentang = '#FFD633' }) {
  return (
    <>
      <path d="M200 80 h36 l4 38 h-44 z" fill="#E9C79A" />
      <path d="M200 80 h36 l-3 8 h-30 z" fill="#D6AE7B" />
      <path d="M210 80 q8 -12 16 0" fill="none" stroke="#B48A55" strokeWidth="3" />
      <circle cx="218" cy="100" r="8" fill={centang} />
      <path d="M214 100 l3 3 5 -6" fill="none" stroke={warnaCentang} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Mahasiswa({ lengan, kelasKaki = ['', ''], kode }) {
  return (
    <g>
      {/* kaki */}
      <g className={kelasKaki[0]}><path d="M-6 150 L-7 172" stroke={CELANA} strokeWidth="7" strokeLinecap="round" /><ellipse cx="-9" cy="174" rx="6" ry="3" fill="#15124F" /></g>
      <g className={kelasKaki[1]}><path d="M6 150 L7 172" stroke={CELANA} strokeWidth="7" strokeLinecap="round" /><ellipse cx="9" cy="174" rx="6" ry="3" fill="#15124F" /></g>
      {/* lengan kanan (tergantung) */}
      <path d="M15 113 Q19 126 18 138" fill="none" stroke={JAS} strokeWidth="7" strokeLinecap="round" />
      <circle cx="18" cy="141" r="3.6" fill={KULIT} />
      {/* jas almamater */}
      <path d="M-16 115 Q-16 109 -10 108 L10 108 Q16 109 16 115 L18 153 L-18 153 Z" fill={JAS} />
      <path d="M-6 108 L0 126 L6 108 Z" fill="#fff" />
      <path d="M-6 108 L-1 130 L-10 117 Z" fill={JAS_GELAP} />
      <path d="M6 108 L1 130 L10 117 Z" fill={JAS_GELAP} />
      <circle cx="0" cy="137" r="1.9" fill="#E3B43A" />
      <circle cx="0" cy="146" r="1.9" fill="#E3B43A" />
      <rect x="4" y="119" width="11" height="11" rx="2" fill={JAS_GELAP} />
      <image href="/logo-its.png" x="5" y="120" width="9" height="9" />
      {/* kepala */}
      <rect x="-3.5" y="102" width="7" height="7" rx="2" fill={KULIT} />
      <circle cx="0" cy="94" r="11" fill={KULIT} />
      <path d="M-11.5 94 Q-13 80 0 81 Q13 80 11.5 94 Q9 86 1 87 Q-3 84 -6 88 Q-9 89 -11.5 94 Z" fill="#1B1A2E" />
      <circle cx="-4" cy="95" r="1.6" fill={TINTA} />
      <circle cx="4" cy="95" r="1.6" fill={TINTA} />
      <path d="M-3.5 99.5 Q0 102.5 3.5 99.5" fill="none" stroke={TINTA} strokeWidth="1.6" strokeLinecap="round" />
      {/* lengan kiri: meraih pesanan */}
      {lengan}
      {/* gelembung nomor antrean */}
      {kode && (
        <g className="a-tunjuk">
          <rect x="-4" y="56" width="44" height="20" rx="10" fill="#fff" stroke="#2D1FB3" strokeWidth="2" />
          <path d="M4 75 L0 82 L10 75 Z" fill="#fff" stroke="#2D1FB3" strokeWidth="2" strokeLinejoin="round" />
          <path d="M4.5 74 L10 74" stroke="#fff" strokeWidth="3" />
          <text x="18" y="70.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2D1FB3" fontFamily="Poppins, sans-serif">{kode}</text>
        </g>
      )}
    </g>
  );
}

const LenganMahasiswa = () => (
  <>
    <path d="M-15 113 Q-18 126 -17 138" fill="none" stroke={JAS} strokeWidth="7" strokeLinecap="round" />
    <circle cx="-17" cy="141" r="3.6" fill={KULIT} />
  </>
);

// ── SIAP: mahasiswa berjas almamater datang ke konter, menunjukkan nomor, lalu mengambil pesanan ──
function AdeganSiap({ kode }) {
  return (
    <Kios>
      <Koki lengan={<><Lengan d="M156 100 Q148 110 152 118" /><Lengan d="M204 100 Q212 106 206 116" /></>} />
      <Meja />
      <g className="a-serah"><Tas /></g>
      {['a-kilau', 'a-kilau a-tunda1', 'a-kilau a-tunda2'].map((k, i) => (
        <g key={i} transform={`translate(${[190, 250, 196][i]} ${[76, 74, 110][i]})`}>
          <path className={k} d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#FFD633" />
        </g>
      ))}
      <g transform="translate(262 0)">
        <g className="a-datang">
          <Mahasiswa kode={kode} kelasKaki={['a-kaki-datang1', 'a-kaki-datang2']}
            lengan={<g className="a-raih"><LenganMahasiswa /></g>} />
        </g>
      </g>
    </Kios>
  );
}

// ── SELESAI: pesanan sudah di tangan, mahasiswa senang ──
function AdeganSelesai() {
  const warna = ['#FFD633', '#2D1FB3', '#6CC4EC', '#FF8A3D', '#0F7B4B'];
  return (
    <Kios>
      <Koki lengan={<><Lengan d="M156 100 Q148 110 152 118" /><g className="a-lambai"><Lengan d="M204 98 Q216 86 214 72" /><circle cx="214" cy="70" r="5" fill={KULIT} /></g></>} />
      <Meja />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} className={`a-konfeti k${i % 5}`} x={30 + i * 22} y="-10" width="6" height="10" rx="2" fill={warna[i % 5]}
          style={{ animationDelay: `${(i % 7) * 0.35}s` }} />
      ))}
      <g transform="translate(262 0)">
        <g className="a-hore">
          {/* kantong pesanan di tangan */}
          <g transform="translate(-244 62)"><Tas centang="#0F7B4B" warnaCentang="#fff" /></g>
          <Mahasiswa lengan={<><path d="M-15 113 Q-21 125 -26 134" fill="none" stroke={JAS} strokeWidth="7" strokeLinecap="round" /><circle cx="-27" cy="137" r="3.6" fill={KULIT} /></>} />
        </g>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${[244, 286, 300][i]} 84)`}>
          <path className={`a-hati a-tunda${i}`} d="M0 4 C-8 -2 -6 -10 0 -6 C6 -10 8 -2 0 4z" fill="#E74C3C" />
        </g>
      ))}
    </Kios>
  );
}

const ADEGAN = {
  DIBAYAR: [AdeganTerima, 'Pesananmu sudah masuk ke tenant', 'Struk pesanan sedang dicetak. Tunggu tenant menerima ya.'],
  DITERIMA: [AdeganSiapkan, 'Koki lagi siapin bahan', 'Pesanan diterima dan masuk antrean masak.'],
  DIPROSES: [AdeganMasak, 'Pesananmu lagi dimasak', 'Wajannya lagi panas-panasnya. Sebentar lagi siap.'],
  SIAP: [AdeganSiap, 'Pesanan siap diambil!', 'Datang ke konter, tunjukkan nomor antreanmu, lalu ambil pesananmu.'],
  SELESAI: [AdeganSelesai, 'Pesanan sudah di tanganmu. Selamat makan!', 'Terima kasih sudah pesan lewat ITSelera.'],
};

export default function AnimasiStatus({ status, kode, polos = false }) {
  const adegan = ADEGAN[status];
  if (!adegan) return null;
  const [Adegan, judul, sub] = adegan;
  if (polos) {
    // Tanpa kartu dan keterangan, misalnya sebagai ilustrasi di header beranda.
    return <svg viewBox="0 0 360 190" aria-hidden="true" className="animasi-svg"><Adegan kode={kode} /></svg>;
  }
  return (
    <figure className="animasi-status card">
      <svg viewBox="0 0 360 190" role="img" aria-label={judul} className="animasi-svg">
        <Adegan kode={kode} />
      </svg>
      <figcaption>
        <strong>{judul}</strong>
        <span>{sub}</span>
      </figcaption>
    </figure>
  );
}
