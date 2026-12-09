'use client';
import { useEffect, useRef, useState } from 'react';

const JENIS = ['Salah barang','Kurang qty','Lebih qty','Barang rusak','Salah tujuan / alamat','Dokumen / label salah','Lainnya'];
const DIVISI = ['Picker','Checker','Packer'];
const KEY = 'kp_data_v1';
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const weekStart = t => { const d = new Date(t+'T00:00:00'); d.setDate(d.getDate()-((d.getDay()+6)%7)); return iso(d); };
const count = (rows,k) => Object.entries(rows.reduce((m,r)=>(m[r[k]]=(m[r[k]]||0)+1,m),{})).sort((a,b)=>b[1]-a[1]);
const blank = { tgl:'', order:'', jenis:JENIS[0], divisi:'Picker', nama:'', tujuan:'', qty:1, ket:'' };

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text],{type}));
  a.download = name; a.click();
}

function Bars({ entries, limit = 8 }) {
  const e = entries.slice(0, limit);
  if (!e.length) return <div className="empty">Belum ada data.</div>;
  const max = e[0][1];
  return e.map(([k,v]) => (
    <div className="row" key={k}>
      <span title={k}>{k}</span>
      <div className="bar"><i style={{width:`${v/max*100}%`}} /></div>
      <em>{v}</em>
    </div>
  ));
}

export default function Page() {
  const [data, setData] = useState([]);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState(blank);
  const [flt, setFlt] = useState({ dari:'', sampai:'', divisi:'' });
  const [mode, setMode] = useState('d');
  const fileRef = useRef(null);

  useEffect(() => {
    try { setData(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
    setForm(f => ({ ...f, tgl: iso(new Date()) }));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }, [data, ready]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const rows = data
    .filter(r => (!flt.dari || r.tgl >= flt.dari) && (!flt.sampai || r.tgl <= flt.sampai) && (!flt.divisi || r.divisi === flt.divisi))
    .sort((a,b) => b.tgl.localeCompare(a.tgl));
  const topJenis = count(rows,'jenis')[0], topDivisi = count(rows,'divisi')[0];

  const groups = {};
  rows.forEach(r => {
    const k = mode==='d' ? r.tgl : mode==='w' ? weekStart(r.tgl) : r.tgl.slice(0,7);
    groups[k] = (groups[k]||0)+1;
  });
  const keys = Object.keys(groups).sort();
  const maxG = Math.max(1, ...Object.values(groups));

  function submit(e) {
    e.preventDefault();
    setData(d => [...d, { ...form, id: Date.now()+Math.random(), order: form.order.trim(), nama: form.nama.trim(), tujuan: form.tujuan.trim(), qty: +form.qty || 1 }]);
    setForm(f => ({ ...blank, tgl: f.tgl, jenis: f.jenis, divisi: f.divisi }));
  }
  const del = id => confirm('Hapus catatan ini?') && setData(d => d.filter(r => r.id !== id));
  const clearAll = () => confirm('Hapus SEMUA data? Tidak bisa dibatalkan.') && setData([]);
  function sample() {
    const N=['Andi','Budi','Citra','Dedi','Eko','Fitri'], T=['Dealer Maju Motor','Dealer Sentosa','Dealer Karya Jaya','Bengkel AHASS 01'];
    const add = Array.from({length:24}, (_,i) => {
      const d = new Date(); d.setDate(d.getDate()-Math.floor(Math.random()*40));
      return { id:Date.now()+i+Math.random(), tgl:iso(d), order:'DO-'+(1000+i), jenis:JENIS[Math.floor(Math.random()*5)], divisi:DIVISI[i%3], nama:N[Math.floor(Math.random()*6)], tujuan:T[Math.floor(Math.random()*4)], qty:1+Math.floor(Math.random()*8), ket:'' };
    });
    setData(d => [...d, ...add]);
  }
  function exportCSV() {
    const q = v => '"'+String(v).replace(/"/g,'""')+'"';
    const lines = ['tanggal,no_order,jenis,divisi,karyawan,tujuan,qty,keterangan', ...rows.map(r => [r.tgl,r.order,r.jenis,r.divisi,r.nama,r.tujuan,r.qty,r.ket].map(q).join(','))];
    download('kesalahan-pengiriman.csv', lines.join('\n'), 'text/csv');
  }
  const backup = () => download('backup-kesalahan-'+iso(new Date())+'.json', JSON.stringify(data), 'application/json');
  function restore(e) {
    const file = e.target.files[0]; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => { try { const d = JSON.parse(rd.result); if (!Array.isArray(d)) throw 0; setData(d); } catch { alert('File backup tidak valid.'); } };
    rd.readAsText(file); e.target.value = '';
  }

  return (
    <>
      <header>
        <div><h1>Kesalahan pengiriman</h1><small style={{color:'var(--mut)'}}>Gudang sparepart motor Honda</small></div>
        <div className="acts">
          <button className="sec" onClick={exportCSV}>Unduh CSV</button>
          <button className="sec" onClick={backup}>Backup data</button>
          <button className="sec" onClick={() => fileRef.current.click()}>Pulihkan backup</button>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={restore} />
        </div>
      </header>
      <main>
        <section className="panel" style={{borderLeftColor:'var(--yel)'}}>
          <h2>Catat kesalahan baru</h2>
          <form onSubmit={submit}>
            <div><label htmlFor="tgl">Tanggal</label><input id="tgl" type="date" required value={form.tgl} onChange={e=>set('tgl',e.target.value)} /></div>
            <div><label htmlFor="order">No. order / DO</label><input id="order" required value={form.order} onChange={e=>set('order',e.target.value)} /></div>
            <div><label htmlFor="jenis">Jenis kesalahan</label><select id="jenis" value={form.jenis} onChange={e=>set('jenis',e.target.value)}>{JENIS.map(j=><option key={j}>{j}</option>)}</select></div>
            <div><label htmlFor="divisi">Divisi penyebab</label><select id="divisi" value={form.divisi} onChange={e=>set('divisi',e.target.value)}>{DIVISI.map(d=><option key={d}>{d}</option>)}</select></div>
            <div><label htmlFor="nama">Nama karyawan</label><input id="nama" required value={form.nama} onChange={e=>set('nama',e.target.value)} /></div>
            <div><label htmlFor="tujuan">Tujuan / customer / dealer</label><input id="tujuan" required value={form.tujuan} onChange={e=>set('tujuan',e.target.value)} /></div>
            <div><label htmlFor="qty">Qty terdampak</label><input id="qty" type="number" min="1" required value={form.qty} onChange={e=>set('qty',e.target.value)} /></div>
            <div><label htmlFor="ket">Keterangan</label><input id="ket" value={form.ket} onChange={e=>set('ket',e.target.value)} /></div>
            <div><button type="submit">Simpan kesalahan</button></div>
          </form>
        </section>

        <section className="panel">
          <div className="filters">
            <div><label htmlFor="dari">Dari tanggal</label><input id="dari" type="date" value={flt.dari} onChange={e=>setFlt({...flt,dari:e.target.value})} /></div>
            <div><label htmlFor="sampai">Sampai tanggal</label><input id="sampai" type="date" value={flt.sampai} onChange={e=>setFlt({...flt,sampai:e.target.value})} /></div>
            <div><label htmlFor="fdiv">Divisi</label><select id="fdiv" value={flt.divisi} onChange={e=>setFlt({...flt,divisi:e.target.value})}><option value="">Semua divisi</option>{DIVISI.map(d=><option key={d}>{d}</option>)}</select></div>
            <div><button className="sec" onClick={() => setFlt({dari:'',sampai:'',divisi:''})}>Reset filter</button></div>
          </div>
        </section>

        <section className="kpi">
          <div><b>{rows.length}</b><small>Total kejadian</small></div>
          <div><b>{rows.reduce((a,r)=>a+r.qty,0)}</b><small>Total qty terdampak</small></div>
          <div><b style={{fontSize:24}}>{topJenis ? topJenis[0] : '-'}</b><small>Jenis terbanyak</small></div>
          <div><b>{topDivisi ? topDivisi[0] : '-'}</b><small>Divisi terbanyak</small></div>
        </section>

        <div className="grid2">
          <section className="panel"><h2>Per jenis kesalahan</h2><Bars entries={count(rows,'jenis')} /></section>
          <section className="panel"><h2>Per divisi</h2><Bars entries={count(rows,'divisi')} /></section>
          <section className="panel"><h2>Per karyawan</h2><Bars entries={count(rows,'nama')} limit={10} /></section>
          <section className="panel"><h2>Per tujuan / customer / dealer</h2><Bars entries={count(rows,'tujuan')} limit={10} /></section>
        </div>

        <section className="panel">
          <div className="head">
            <h2>Tren kesalahan</h2>
            <select style={{width:'auto'}} value={mode} onChange={e=>setMode(e.target.value)}>
              <option value="d">Harian</option><option value="w">Mingguan</option><option value="m">Bulanan</option>
            </select>
          </div>
          <div className="trend">
            {keys.length ? keys.map(k => (
              <div key={k} title={`${k}: ${groups[k]}`}>
                <span>{groups[k]}</span>
                <i style={{height:groups[k]/maxG*120}} />
                <span>{mode==='m' ? k : k.slice(5)}</span>
              </div>
            )) : <div className="empty" style={{flex:1}}>Belum ada data.</div>}
          </div>
        </section>

        <section className="panel">
          <div className="head">
            <h2>Daftar kesalahan</h2>
            <div className="acts">
              <button className="sec" onClick={sample}>Muat data contoh</button>
              <button className="sec" onClick={clearAll}>Hapus semua data</button>
            </div>
          </div>
          <div className="tw">
            <table>
              <thead><tr><th>Tanggal</th><th>No. order</th><th>Jenis</th><th>Divisi</th><th>Karyawan</th><th>Tujuan</th><th>Qty</th><th>Keterangan</th><th></th></tr></thead>
              <tbody>
                {rows.length ? rows.map(r => (
                  <tr key={r.id}>
                    <td>{r.tgl}</td><td>{r.order}</td><td>{r.jenis}</td><td>{r.divisi}</td><td>{r.nama}</td><td>{r.tujuan}</td><td>{r.qty}</td><td>{r.ket}</td>
                    <td><button className="del" onClick={() => del(r.id)}>Hapus</button></td>
                  </tr>
                )) : <tr><td colSpan="9" className="empty">Belum ada kesalahan tercatat. Isi form di atas untuk mulai.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
