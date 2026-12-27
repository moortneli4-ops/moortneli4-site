// The transport resamples a mono source-frame clock. A zero input marks stopped
// voices. WSOLA reads the original PCM at native pitch, tracking that same clock
// through live speed changes, seeks and offline rendering.
class PitchPlayer extends AudioWorkletProcessor {
  constructor({processorOptions:{pcm}}) {
    super();
    this.pcm=pcm;
    this.hop=Math.round(sampleRate*.024);
    this.overlap=Math.round(sampleRate*.012);
    this.radius=Math.round(sampleRate*.009);
    this.fade=Float32Array.from({length:this.overlap},(_,i)=>.5-.5*Math.cos(Math.PI*i/this.overlap));
    this.last=-1;
  }
  align(expected,tail) {
    const data=this.pcm[0], n=this.overlap;
    if(Math.abs(tail-expected)<3 || tail+n>=data.length)return expected;
    const low=Math.max(0,expected-this.radius),high=Math.min(data.length-n,expected+this.radius);
    let winner=expected,best=-Infinity;
    // Normalized waveform correlation. Use one alignment for all channels.
    for(let pass=0;pass<2;pass++){
      const start=pass?Math.max(low,winner-5):low,end=pass?Math.min(high,winner+5):high;
      best=-Infinity;
      for(let i=start;i<=end;i+=pass?1:5){
        let dot=0,a=0,b=0;
        for(let j=0;j<n;j+=pass?3:9){
          const x=data[tail+j],y=data[i+j];
          dot+=x*y;a+=x*x;b+=y*y;
        }
        const score=dot/Math.sqrt(a*b+1e-14)-.035*Math.abs(i-expected)/this.radius;
        if(score>best){best=score;winner=i}
      }
    }
    return winner;
  }
  process(inputs,outputs){
    const clock=inputs[0][0],out=outputs[0];
    if(!clock){this.last=-1;return true}
    for(let i=0;i<clock.length;i++){
      const t=clock[i]-1;
      if(t<0){this.last=-1;continue}
      if(this.last<0 || Math.abs(t-this.last)>5){
        this.head=Math.round(t);this.tail=this.head;this.age=0;
      }else if(this.age===this.hop){
        this.tail=this.head;
        this.head=this.align(Math.round(t),this.tail);
        this.age=0;
      }
      const w=this.fade[this.age]??1;
      for(let c=0;c<out.length;c++){
        const data=this.pcm[c];
        out[c][i]=(data[this.head]??0)*w+(data[this.tail]??0)*(1-w);
      }
      this.head++;this.tail++;this.age++;this.last=t;
    }
    return true;
  }
}
registerProcessor("chart-pitch",PitchPlayer);
