export const OPENING_CUES = Object.freeze({
  hands: {at:0,duration:500,label:'手部上移'},
  circle: {at:100,duration:770,label:'三兔共耳水墨晕开'},
  web: {at:350,duration:660,label:'蜘蛛网水墨晕开'},
  fern: {at:590,duration:500,label:'蕨类舒展'},
  eye: {at:760,duration:450,label:'眼睛显现'},
  title: {at:900,duration:610,label:'标题显现'},

  hanging: {at:1240,duration:760,label:'蜘蛛、蘑菇与牙齿垂落'}
});
export const OPENING_DURATION = 2000;
export function openingPhase(time){
  let phase='hands';
  for(const [key,cue] of Object.entries(OPENING_CUES))if(time>=cue.at)phase=key;
  return time>=OPENING_DURATION?'complete':phase;
}

// The snail starts with the final hanging objects.
export const OPENING_ADDITIONS=Object.freeze({
  snail:{at:1240,duration:480,label:"蜗牛开始爬行"}
});
