import { writeFileSync } from 'node:fs';
import { browser as launch } from '../../tools/lib/chromium.mjs';
const b = await launch(); const p = await b.newPage();
await p.goto(new URL('../../proofs/audio/consolation-audio-proof.html', import.meta.url).href);
const r = await p.evaluate(async (solo) => {
  const CA = window.ConsolationAudio, T = CA.THEME_LA;
  const MEL=T.parts[0].events, ACC=T.parts[1].events, JAW=T.parts[2].events, FID=T.parts[3].events;
  const at=(ev,bar,o={})=>ev.map(e=>({...e,b:e.b+bar*4,m:e.m+(o.up||0),...(o.v?{v:(e.v??0.6)*o.v}:{})}));
  // [midi,dur] runs per bar; null is a rest
  const tune=(bars)=>{const out=[];bars.forEach((bar,i)=>{let b=i*4;for(const [m,d] of bar){if(m!==null)out.push({b,m,d});b+=d}if(Math.abs(b-(i+1)*4)>1e-6)throw new Error('bar '+i+' '+(b-i*4))});return out};
  const comp=(ch,soft=1)=>{const o=[];ch.forEach(([bass,c,bass2,c2],i)=>{const B=i*4;o.push({b:B,m:bass,d:.5,v:.62*soft},{b:B+2,m:bass2??(bass+7>59?bass-5:bass+7),d:.5,v:.5*soft});for(const n of c)o.push({b:B+1,m:n,d:.4,v:.34*soft});for(const n of (c2??c))o.push({b:B+3,m:n,d:.4,v:.3*soft})});return o};
  // chords: bass, notes. A7 has no third: the saloon's C-sharp is flat, and is heard only where the tune wants it.
  const G=[43,[62,67,71]],Gb=[47,[62,67,71]],D7=[50,[60,66,69]],D7a=[45,[60,66,69]],C=[48,[64,67,72]],
    A7D7=[45,[64,67,69],50,[60,66,69]],GA7=[43,[62,67,71],45,[64,67,69]];
  const B1=tune([
    [[74,1.5],[71,.5],[74,1],[79,1]], [[78,.5],[79,.5],[76,1],[74,2]], [[72,1.5],[69,.5],[72,1],[78,1]], [[76,.5],[78,.5],[74,1],[72,1],[69,1]],
    [[71,1.5],[74,.5],[79,1],[83,1]], [[81,.5],[79,.5],[76,1],[79,2]], [[76,.5],[79,.5],[81,1],[78,.5],[76,.5],[74,.5],[72,.5]], [[71,1.5],[69,.5],[67,1],[null,1]]]);
  const B2=tune([
    [[74,.5],[76,.5],[74,.5],[71,.5],[74,1],[79,.5],[83,.5]], [[81,.5],[79,.5],[76,.5],[79,.5],[74,1.5],[71,.5]], [[72,.5],[74,.5],[72,.5],[69,.5],[72,1],[78,.5],[81,.5]], [[79,.5],[78,.5],[76,.5],[78,.5],[74,1],[72,1]],
    [[71,.5],[74,.5],[79,.5],[83,.5],[86,1],[83,1]], [[84,.5],[83,.5],[81,.5],[79,.5],[76,1],[79,1]], [[81,.5],[79,.5],[76,.5],[79,.5],[78,.5],[76,.5],[74,.5],[72,.5]], [[71,1],[67,1],[69,.5],[71,.5],[73,.5],[76,.5]]]);
  const Bch=[G,Gb,D7,D7a,G,C,A7D7,G], Bch2=[G,Gb,D7,D7a,G,C,A7D7,GA7];
  const Bm=[47,[62,66,71]],Em=[52,[64,67,71]],GG=[43,[62,67,71]],DD=[50,[62,66,69]],Fs=[42,[64,66,70]],A7=[45,[64,67,69]];
  // The town after dark: the same five-note climb the tune opens on, in the minor and at a walk.
  const N=tune([
    [[71,1],[74,1],[78,2]], [[76,.5],[74,.5],[73,1],[71,2]], [[79,1.5],[78,.5],[76,1],[71,1]], [[74,1],[73,1],[71,2]],
    [[71,1],[74,1],[79,1.5],[81,.5]], [[78,2],[74,1],[69,1]], [[71,1],[76,1],[79,1],[76,1]], [[78,1.5],[76,.5],[73,1],[70,1]]]);
  const N2=tune([
    [[71,1],[74,1],[78,2]], [[76,.5],[74,.5],[73,1],[71,2]], [[79,1.5],[78,.5],[76,1],[71,1]], [[74,1],[78,1],[83,2]],
    [[83,1],[79,1],[74,1.5],[76,.5]], [[78,2],[81,1],[78,1]], [[79,1],[76,1],[74,1],[76,1]], [[76,1],[79,1],[73,1],[69,1]]]);
  const under=tune([ // a line below it, thirds and sixths
    [[66,2],[74,2]], [[73,1],[70,1],[66,2]], [[76,2],[67,2]], [[66,2],[74,2]], [[74,2],[71,2]], [[74,2],[66,2]], [[76,2],[71,2]], [[73,2],[67,2]]]).map(e=>({...e,m:e.m-(e.m>70?12:0)}));
  const Nch=[Bm,Bm,Em,Bm,GG,DD,Em,Fs], Nch2=[Bm,Bm,Em,Bm,GG,DD,Em,A7];
  // Stop-time: everybody stops, and the piano and the fiddle finish each other's sentences.
  const stab=[DD,DD,GG,DD,DD,Bm,Em,A7].flatMap(([bass,c],i)=>[{b:i*4,m:bass,d:.4,v:.72},...c.map(m=>({b:i*4,m,d:.35,v:.48}))]);
  const pno=tune([[[null,1.5],[78,.5],[81,.5],[78,.5],[74,1]],[[null,4]],[[null,1.5],[79,.5],[83,.5],[79,.5],[74,1]],[[null,4]],
    [[null,1],[74,.5],[76,.5],[78,.5],[79,.5],[81,.5],[83,.5]],[[86,1],[null,.5],[83,.5],[78,.5],[74,.5],[71,1]],[[76,.5],[79,.5],[83,1],[79,.5],[76,.5],[74,.5],[71,.5]],[[73,1],[null,.5],[76,.5],[79,.5],[81,.5],[79,.5],[76,.5]]]);
  const fid=tune([[[null,4]],[[null,1.5],[66,.5],[69,.5],[66,.5],[62,1]],[[null,4]],[[null,1.5],[66,.5],[69,.5],[71,.5],[69,1]],
    [[null,4]],[[null,4]],[[64,.5],[67,.5],[71,1],[67,.5],[64,.5],[62,.5],[59,.5]],[[null,4]]]);
  const jawStop=JAW.filter(e=>Math.floor(e.b/4)%2===1);
  // last time: the tune's second half with the fiddle on top of it
  const top=[...FID.filter(e=>e.b<16),...MEL.filter(e=>e.b>=16).map(e=>({b:e.b,m:e.m-12,d:e.d}))];
  const S={A1:0,A2:8,B1:16,B2:24,A3:32,N1:40,N2:48,ST:56,A4:64,A5:72};
  const parts=[
    {inst:'pianoLA',gain:1,events:[...at(MEL,S.A1),...at(MEL,S.A2),...at(B2,S.B2),...at(pno,S.ST),...at(MEL,S.A4),...at(MEL,S.A5)]},
    {inst:'pianoLA',gain:.8,events:[...at(ACC,S.A1),...at(ACC,S.A2),...at(comp(Bch,.8),S.B1),...at(comp(Bch2),S.B2),...at(ACC,S.A3),...at(comp(Nch,.62),S.N1),...at(comp(Nch2,.7),S.N2),...at(stab,S.ST),...at(ACC,S.A4),...at(ACC,S.A5)]},
    {inst:'jawHarpLA',gain:.85,events:[...at(JAW,S.A1),...at(JAW,S.A2),...at(JAW,S.B2),...at(JAW,S.A3),...at(jawStop,S.ST),...at(JAW,S.A4),...at(JAW,S.A5)]},
    {inst:'fiddleLA',gain:.95,events:[...at(FID,S.A2),...at(B1,S.B1),...at(B1.map(e=>({...e,m:e.m-12})),S.B2),...at(MEL,S.A3,{up:0}),...at(under,S.N2),...at(fid,S.ST),...at(FID,S.A4),...at(top,S.A5)]},
    {inst:'harmonicaLA',gain:.8,events:[...at(N,S.N1),...at(N2,S.N2),...at(MEL.filter(e=>e.d>=1),S.A5,{up:-12})]},
  ].map(x=>({role:'x',fromLoop:0,...x,events:x.events.sort((a,b)=>a.b-b.b)}));
  const piece={name:'long',tempo:T.tempo,loopBeats:320,parts};
  const beat=60/T.tempo, body=Math.round(320*beat*44100);
  const ctx=new OfflineAudioContext(2,body+44100*1.2|0,44100), e=CA.createEngine(ctx,{detuneCents:CA.DETUNE_START});
  e.setPiece(piece);e.open(0);e.scheduleSpan(0,320,0);
  const buf=await ctx.startRendering(); const enc=(c)=>{const d=buf.getChannelData(c),o=new Float32Array(d.slice(0,body));for(let i=body;i<d.length;i++)o[i-body]+=d[i];let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  return {l:enc(0),r:enc(1),parts};
});
for (const k of ['l','r']) writeFileSync(`/tmp/${k}.f32`, Buffer.from(r[k],'base64'));
writeFileSync('/tmp/parts.json', JSON.stringify(r.parts)); await b.close(); process.exit(0);
