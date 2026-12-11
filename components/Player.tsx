import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Animated,Easing,PanResponder,Pressable,StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {VideoView,useVideoPlayer} from 'expo-video';
import {StatusBar} from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as ScreenOrientation from 'expo-screen-orientation';
import {File} from 'expo-file-system';
import {Ionicons,MaterialIcons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Movie,getSubtitles,saveProgress,saveSubtitles} from '../lib/db';
import {Cue,cueAt,parseSubtitles} from '../lib/subtitles';
import {C,F} from '../lib/theme';

const fmt=(s:number)=>{
 if(!isFinite(s)||s<0)return '0:00';
 const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=Math.floor(s%60).toString().padStart(2,'0');
 return h?`${h}:${m.toString().padStart(2,'0')}:${sec}`:`${m}:${sec}`;
};
type Flash='play'|'pause'|'fwd'|'back';
const FLASH_ICON:Record<Flash,React.ComponentProps<typeof Ionicons>['name']>={play:'play',pause:'pause',fwd:'play-forward',back:'play-back'};

export function Player({movie,onClose}:{movie:Movie;onClose:()=>void}){
 const insets=useSafeAreaInsets();
 const player=useVideoPlayer(movie.uri,p=>{p.timeUpdateEventInterval=0.25;p.play();});
 const [playing,setPlaying]=useState(true);
 const [t,setT]=useState(0),[dur,setDur]=useState(0);
 const [muted,setMuted]=useState(false);
 const [show,setShow]=useState(true),[menu,setMenu]=useState(false);
 const [cues,setCues]=useState<Cue[]>([]),[subsOn,setSubsOn]=useState(true);
 const [landscape,setLandscape]=useState(true);
 const [flash,setFlash]=useState<{kind:Flash;n:number}|null>(null);
 const flashAnim=useRef(new Animated.Value(0)).current;
 const hideTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const lastSave=useRef(0),resumed=useRef(false);
 const live=useRef({playing:true,menu:false,dur:0,trackW:0});
 live.current.playing=playing;live.current.menu=menu;live.current.dur=dur;

 // Landscape while watching, back to portrait afterwards.
 useEffect(()=>{
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(()=>{});
  return()=>{ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});};
 },[]);
 const rotate=()=>{
  const next=!landscape;setLandscape(next);
  ScreenOrientation.lockAsync(next?ScreenOrientation.OrientationLock.LANDSCAPE:ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});
 };

 useEffect(()=>{getSubtitles(movie.id).then(s=>{if(s)setCues(parseSubtitles(s));}).catch(()=>{});},[movie.id]);

 const poke=useCallback(()=>{
  setShow(true);clearTimeout(hideTimer.current);
  hideTimer.current=setTimeout(()=>{if(live.current.playing&&!live.current.menu)setShow(false);},3000);
 },[]);
 useEffect(()=>{poke();return()=>clearTimeout(hideTimer.current);},[poke]);

 useEffect(()=>{
  const maybeResume=()=>{
   if(resumed.current||!player.duration)return;
   resumed.current=true;
   if(movie.position>0&&movie.position<player.duration-5)player.currentTime=movie.position;
  };
  const subs=[
   player.addListener('playingChange',({isPlaying})=>{setPlaying(isPlaying);if(!isPlaying)setShow(true);else poke();}),
   player.addListener('statusChange',({status})=>{if(status==='readyToPlay'){setDur(player.duration||0);maybeResume();}}),
   player.addListener('sourceLoad',()=>{setDur(player.duration||0);maybeResume();}),
   player.addListener('timeUpdate',({currentTime})=>{
    setT(currentTime);if(player.duration)setDur(player.duration);
    if(Math.abs(currentTime-lastSave.current)>=5){lastSave.current=currentTime;saveProgress(movie.id,currentTime,player.duration||0).catch(()=>{});}
   }),
  ];
  return()=>subs.forEach(x=>x.remove());
 },[player,movie.id,movie.position,poke]);

 useEffect(()=>{player.muted=muted;},[player,muted]);

 const doFlash=(kind:Flash)=>{
  setFlash({kind,n:Date.now()});flashAnim.setValue(0);
  Animated.timing(flashAnim,{toValue:1,duration:600,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();
 };
 const toggle=()=>{if(player.playing){player.pause();doFlash('pause');}else{player.play();doFlash('play');}poke();};
 const skip=(d:number)=>{
  const target=Math.max(0,Math.min(player.duration||Infinity,player.currentTime+d));
  player.currentTime=target;setT(target);doFlash(d>0?'fwd':'back');poke();
 };
 const close=()=>{
  try{saveProgress(movie.id,player.currentTime,player.duration||0).catch(()=>{});player.pause();}catch{}
  onClose();
 };

 const loadSubs=async()=>{
  try{
   const r=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true});
   if(r.canceled)return;
   const text=await new File(r.assets[0]!.uri).text();
   const parsed=parseSubtitles(text);
   if(!parsed.length){Alert.alert('No subtitles found','That file has no readable subtitles. Use a .srt or .vtt file.');return;}
   await saveSubtitles(movie.id,text);setCues(parsed);setSubsOn(true);setMenu(false);poke();
  }catch(e){Alert.alert('Could not add subtitles',String(e));}
 };
 const removeSubs=async()=>{await saveSubtitles(movie.id,null);setCues([]);setMenu(false);};

 // Scrub bar: tap or drag to seek.
 const pan=useMemo(()=>{
  const seek=(x:number)=>{
   const {dur:d,trackW:w}=live.current;if(!d||!w)return;
   const to=Math.max(0,Math.min(1,x/w))*d;player.currentTime=to;setT(to);
  };
  return PanResponder.create({
   onStartShouldSetPanResponder:()=>true,onMoveShouldSetPanResponder:()=>true,
   onPanResponderGrant:e=>{clearTimeout(hideTimer.current);seek(e.nativeEvent.locationX);},
   onPanResponderMove:e=>seek(e.nativeEvent.locationX),
   onPanResponderRelease:()=>poke(),onPanResponderTerminate:()=>poke(),
  });
 },[player,poke]);

 const caption=subsOn?cueAt(cues,t):'';
 const pct=dur?Math.min(100,(t/dur)*100):0;
 const pad={paddingLeft:Math.max(insets.left,20),paddingRight:Math.max(insets.right,20)};

 return <View style={s.root}>
  <StatusBar hidden/>
  <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls={false} contentFit="contain" allowsPictureInPicture/>
  <Pressable style={StyleSheet.absoluteFill} onPress={()=>{if(menu){setMenu(false);return;}if(show)setShow(false);else poke();}}/>

  {flash&&<View style={s.flashWrap} pointerEvents="none">
   <Animated.View key={flash.n} style={[s.flash,{opacity:flashAnim.interpolate({inputRange:[0,1],outputRange:[1,0]}),transform:[{scale:flashAnim.interpolate({inputRange:[0,1],outputRange:[.8,1.3]})}]}]}>
    <Ionicons name={FLASH_ICON[flash.kind]} size={44} color="white"/>
   </Animated.View>
  </View>}

  {!!caption&&<View style={[s.captionWrap,{bottom:show?110:36}]} pointerEvents="none"><Text style={s.caption}>{caption}</Text></View>}

  {show&&<>
   <LinearGradient colors={['rgba(0,0,0,.75)','transparent']} style={[s.top,{paddingTop:Math.max(insets.top,12)},pad]} pointerEvents="box-none">
    <Pressable onPress={close} hitSlop={12} accessibilityLabel="Back"><Ionicons name="arrow-back" size={30} color="white"/></Pressable>
   </LinearGradient>
   <LinearGradient colors={['transparent','rgba(0,0,0,.85)']} style={[s.bottom,{paddingBottom:Math.max(insets.bottom,14)},pad]} pointerEvents="box-none">
    <View style={s.seekRow}>
     <View style={s.seekHit} onLayout={e=>{live.current.trackW=e.nativeEvent.layout.width;}} {...pan.panHandlers}>
      <View style={s.track} pointerEvents="none"><View style={[s.fill,{width:`${pct}%`}]}/></View>
      <View style={[s.thumb,{left:`${pct}%`}]} pointerEvents="none"/>
     </View>
     <Text style={s.time}>{fmt(dur-t)}</Text>
    </View>
    <View style={s.btnRow}>
     <Pressable onPress={toggle} hitSlop={8} accessibilityLabel={playing?'Pause':'Play'}><Ionicons name={playing?'pause':'play'} size={32} color="white"/></Pressable>
     <Pressable onPress={()=>skip(-10)} hitSlop={8} accessibilityLabel="Back 10 seconds"><MaterialIcons name="replay-10" size={32} color="white"/></Pressable>
     <Pressable onPress={()=>skip(10)} hitSlop={8} accessibilityLabel="Forward 10 seconds"><MaterialIcons name="forward-10" size={32} color="white"/></Pressable>
     <Pressable onPress={()=>{setMuted(!muted);poke();}} hitSlop={8} accessibilityLabel={muted?'Unmute':'Mute'}><Ionicons name={muted?'volume-mute':'volume-high'} size={28} color="white"/></Pressable>
     <Text style={s.title} numberOfLines={1}>{movie.title}</Text>
     <View>
      <Pressable onPress={()=>{setMenu(!menu);poke();}} hitSlop={8} accessibilityLabel="Subtitles"><MaterialIcons name="closed-caption" size={32} color={cues.length&&subsOn?C.primary:'white'}/></Pressable>
      {menu&&<View style={s.menu}>
       <Text style={s.menuHead}>Subtitles</Text>
       {cues.length>0&&<>
        <Pressable style={s.menuItem} onPress={()=>{setSubsOn(false);setMenu(false);}}><Text style={s.menuText}>{!subsOn?'✓ ':''}Off</Text></Pressable>
        <Pressable style={s.menuItem} onPress={()=>{setSubsOn(true);setMenu(false);}}><Text style={s.menuText}>{subsOn?'✓ ':''}On</Text></Pressable>
       </>}
       <Pressable style={s.menuItem} onPress={loadSubs}><Text style={s.menuText}>{cues.length?'Replace subtitle file…':'Add subtitle file (.srt / .vtt)…'}</Text></Pressable>
       {cues.length>0&&<Pressable style={s.menuItem} onPress={removeSubs}><Text style={[s.menuText,{color:C.muted}]}>Remove subtitles</Text></Pressable>}
      </View>}
     </View>
     <Pressable onPress={rotate} hitSlop={8} accessibilityLabel="Rotate"><MaterialIcons name="screen-rotation" size={28} color="white"/></Pressable>
    </View>
   </LinearGradient>
  </>}
 </View>;
}

const s=StyleSheet.create({
 root:{...StyleSheet.absoluteFillObject,backgroundColor:C.bg,zIndex:50},
 top:{position:'absolute',top:0,left:0,right:0,flexDirection:'row',alignItems:'center',paddingBottom:28},
 bottom:{position:'absolute',bottom:0,left:0,right:0,paddingTop:48},
 seekRow:{flexDirection:'row',alignItems:'center',gap:16},
 seekHit:{flex:1,height:30,justifyContent:'center'},
 track:{height:4,borderRadius:4,backgroundColor:'rgba(155,155,155,.5)',overflow:'hidden'},
 fill:{height:'100%',backgroundColor:C.primary},
 thumb:{position:'absolute',width:16,height:16,marginLeft:-8,borderRadius:8,backgroundColor:C.primary,top:7},
 time:{width:64,textAlign:'right',color:'white',fontFamily:F.regular,fontSize:14,fontVariant:['tabular-nums']},
 btnRow:{flexDirection:'row',alignItems:'center',gap:22,marginTop:4},
 title:{flex:1,textAlign:'center',color:'white',fontFamily:F.semi,fontSize:15},
 menu:{position:'absolute',bottom:44,right:0,width:260,backgroundColor:C.popover,borderRadius:6,borderWidth:1,borderColor:C.border,padding:8},
 menuHead:{color:'white',fontFamily:F.bold,fontSize:18,paddingHorizontal:12,paddingVertical:8},
 menuItem:{paddingHorizontal:12,paddingVertical:10,borderRadius:4},
 menuText:{color:'white',fontFamily:F.regular,fontSize:14},
 flashWrap:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center'},
 flash:{width:96,height:96,borderRadius:48,backgroundColor:'rgba(10,10,10,.6)',alignItems:'center',justifyContent:'center'},
 captionWrap:{position:'absolute',left:0,right:0,alignItems:'center',paddingHorizontal:40},
 caption:{color:'white',fontFamily:F.semi,fontSize:22,textAlign:'center',textShadowColor:'black',textShadowRadius:5,textShadowOffset:{width:0,height:2}},
});
