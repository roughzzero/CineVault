import {StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {C,F,posterFor} from '../lib/theme';
export function Poster({title,wide,index}:{title:string;wide?:boolean;index?:number}){
 const [a,b]=posterFor(index??title.length);
 return <LinearGradient colors={[a,b]} start={{x:.25,y:0}} end={{x:.75,y:1}} style={[s.poster,wide?s.wide:s.tall]}>
  <Text style={s.mark}>C</Text>
  <Text style={s.title} numberOfLines={4}>{title.toUpperCase()}</Text>
 </LinearGradient>;
}
const s=StyleSheet.create({
 poster:{borderRadius:6,padding:12,justifyContent:'flex-end',overflow:'hidden'},
 tall:{width:130,aspectRatio:2/3},wide:{width:260,aspectRatio:16/9},
 mark:{position:'absolute',left:8,top:6,fontFamily:F.display,fontSize:22,lineHeight:24,color:C.primary},
 title:{fontFamily:F.display,fontSize:21,lineHeight:21,letterSpacing:.5,color:C.fg},
});
