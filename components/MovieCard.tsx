import {Pressable,StyleSheet,Text,View} from 'react-native';
import {Movie,progressPct} from '../lib/db';
import {C,F} from '../lib/theme';
import {FadeUp} from './FadeUp';
import {Poster} from './Poster';
export function MovieCard({m,i,wide,onPlay}:{m:Movie;i:number;wide?:boolean;onPlay:()=>void}){
 return <FadeUp delay={Math.min(i,8)*60}>
  <Pressable onPress={onPlay} style={({pressed})=>[{width:wide?260:130,opacity:pressed?.8:1,transform:[{scale:pressed?.97:1}]}]}>
   <Poster title={m.title} wide={wide}/>
   {m.position>0?<View style={s.track}><View style={[s.fill,{width:`${progressPct(m)}%`}]}/></View>:null}
   <Text style={s.name} numberOfLines={1}>{m.title}</Text>
  </Pressable>
 </FadeUp>;
}
const s=StyleSheet.create({
 track:{height:3,borderRadius:3,backgroundColor:C.accent,marginTop:6,overflow:'hidden'},
 fill:{height:'100%',backgroundColor:C.primary},
 name:{marginTop:6,fontFamily:F.bold,fontSize:12,color:C.muted},
});
