'use strict';
// The bundled player already supports replacing its timeline. Make the commit
// awaitable, and allow a different C2S file only if presentation assets match.
async function __mtnDifficulty(difficulty) {
  const local = S1 === 'local';
  const song = local && (C1?.songs.find(s => s.id === w1?.id) ?? w1);
  const target = song && song.charts.find(c => c.difficulty === difficulty);
  const full = () => local ? (target && b2(song,target)) : x4(p4,difficulty);
  const player = o1, chart = k1, token = E1;
  if (!player || c1 !== 'ready' || s0 || d1 || K0 || !chart ||
      !chart.difficulties.some(d => Number(d.value) === difficulty)) return full();
  if (difficulty === chart.difficulty) return;
  if (local) {
    if (!target || !T1 || song.id !== chart.musicId ||
        !/\.c2s$/i.test(target.file.name) || !/\.c2s$/i.test(T1.file.name) ||
        song.audioFile !== w1.audioFile || song.jacketFile !== w1.jacketFile ||
        (target.resources?.stage ?? song.stage) !== w1.stage ||
        (target.resources?.stageFiles ?? song.stageFiles) !== w1.stageFiles ||
        target.wall !== T1.wall || target.backgroundFile !== T1.backgroundFile) return full();
  } else if (p4 !== chart.musicId || s1 !== chart) return full();
  const current = () => player === o1 && token === E1;
  // Lock transport and export before reading a local file. Cancel stale commits.
  T4.setChangingDifficulty(true);
  try {
    const next = local ? {...chart, bytes: new Uint8Array(await target.file.arrayBuffer()),
                               song: o2(w1, target)} : undefined;
    if (!current()) return;
    const result = await player.selectDifficulty(difficulty, 0, next);
    if (!current()) return;
    if (!result) throw Error('播放器尚未完成切换');
    k1 = result;
    if (local) { T1 = target; s2(w1, target); }
    else { s1 = result; t2(result.song); }
    r0 = E2(result.bytes);
    D2(); F0(); D0.draw(); M2();
  } catch (error) {
    if (current()) {
      console.warn('[difficulty] 回退到完整加载', error);
      T4.setChangingDifficulty(false);
      return full();
    }
  } finally {
    if (current()) T4.setChangingDifficulty(false);
  }
}

module.exports = ({main, worker}) => {
  function change(old, value) {
    const i = main.indexOf(old);
    if (i < 0 || i !== main.lastIndexOf(old)) throw Error('Difficulty anchor: '+old);
    main = main.slice(0,i)+value+main.slice(i+old.length);
  }
  change('ut=async()=>{if(!Me||!v||!g||!k||!M||!j||Ne)return;',
         'ut=async(next)=>{if(!Me||!v||!g||!k||!M||!j||Ne)return;');
  change('let d={...t,difficulty:i,mirror:te,song:Kn(t.bytes,i)},f=HD(d)',
         'let d=next?{...next,difficulty:i,mirror:te}:{...t,difficulty:i,mirror:te,song:Kn(t.bytes,i)},f=HD(d)');
  change('j.seek(de),s?.resetBackgroundHistory(),ze(de)}catch(e){u.signal.aborted||it(e)}finally',
         'j.seek(de),s?.resetBackgroundHistory(),ze(de);return d}catch(e){if(!u.signal.aborted)throw e}finally');
  change('selectDifficulty(e,t=0){b=e,x=t,S=!0,ut().catch(it)}',
         'selectDifficulty(e,t=0,next){b=e,x=t,S=!0;return ut(next)}');
  change('if(Number.isSafeInteger(e)){if(S1===`local`){let t=C1?.songs.find(e=>e.id===w1?.id)??w1,n=t?.charts.find(t=>t.difficulty===e);t&&n&&b2(t,n)}else x4(p4,e)}',
         'if(Number.isSafeInteger(e))void __mtnDifficulty(e)');
  return {main: main+'\n'+__mtnDifficulty.toString()+'\n', worker};
};
