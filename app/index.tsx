import {useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,FlatList,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import {VideoView,useVideoPlayer} from 'expo-video';
import {Ionicons} from '@expo/vector-icons';
import {addMovie,getMovies,Movie,saveProgress} from '../lib/db';
import {copyIntoLibrary} from '../lib/storage';

const RED='#E50914';
function Poster({title}:{title:string}){
 const palettes=[['#5b7180','#17202d'],['#824a3e','#21131a'],['#24778b','#10223b'],['#9b3864','#241541']];
 const c=palettes[title.length%palettes.length];
 return <View style={[s.poster,{backgroundColor:c[1]}]}><View style={[StyleSheet.absoluteFill,{backgroundColor:c[0],opacity:.65}]}/><Text style={s.posterMark}>CINEVAULT ORIGINAL</Text><Text style={s.posterTitle}>{title.toUpperCase()}</Text></View>;
}
export default function Home(){
 const [movies,setMovies]=useState<Movie[]>([]);
 const [query,setQuery]=useState('');
 const [tab,setTab]=useState('Home');
 const [playing,setPlaying]=useState<Movie|null>(null);
 const refresh=useCallback(async()=>setMovies(await getMovies()),[]);
 useEffect(()=>{refresh().catch(console.warn)},[refresh]);
 const player=useVideoPlayer(playing?.uri??null,p=>{p.timeUpdateEventInterval=5;p.play()});
 useEffect(()=>{
  const sub=player.addListener('timeUpdate',({currentTime})=>{
   if(playing)saveProgress(playing.id,currentTime,player.duration||0).catch(()=>{});
  });
  return()=>sub.remove();
 },[player,playing]);
 const importMovies=async()=>{
  try{
   const r=await DocumentPicker.getDocumentAsync({type:'video/*',multiple:true,copyToCacheDirectory:true});
   if(r.canceled)return;
   for(const a of r.assets){
    const uri=copyIntoLibrary(a.uri,a.name);
    await addMovie(a.name.replace(/\.[^.]+$/,''),uri);
   }
   await refresh();Alert.alert('Imported',`${r.assets.length} video(s) added to your offline library.`);
  }catch(e){Alert.alert('Import failed',String(e));}
 };
 const filtered=useMemo(()=>movies.filter(m=>m.title.toLowerCase().includes(query.toLowerCase())),[movies,query]);
 if(playing)return <SafeAreaView style={s.player}><View style={s.playerTop}><Pressable onPress={()=>{player.pause();setPlaying(null)}}><Ionicons name="chevron-down" size={28} color="white"/></Pressable><Text style={s.playerTitle}>{playing.title}</Text></View><VideoView player={player} style={s.video} nativeControls contentFit="contain" allowsFullscreen allowsPictureInPicture/><Text style={s.hint}>Playback progress is saved on this device.</Text></SafeAreaView>;
 const row=(title:string,data:Movie[])=><><View style={s.sectionHead}><Text style={s.sectionTitle}>{title}</Text><Text style={s.sectionMeta}>{data.length} TITLES</Text></View><FlatList horizontal data={data} keyExtractor={m=>m.id} contentContainerStyle={s.row} showsHorizontalScrollIndicator={false} renderItem={({item})=><Pressable style={s.card} onPress={()=>setPlaying(item)}><Poster title={item.title}/><Text style={s.movieTitle} numberOfLines={1}>{item.title}</Text><Text style={s.movieMeta}>{item.folder}</Text>{item.position>0?<View style={s.track}><View style={[s.fill,{width:`${Math.min(100,item.position/(item.duration||1)*100)}%`}]}/></View>:null}</Pressable>} ListEmptyComponent={<Text style={s.empty}>Nothing here yet. Import videos from your iPhone.</Text>}/></>;
 return <SafeAreaView style={s.safe}>
  <View style={s.header}><Text style={s.logo}>CINE<Text style={{color:RED}}>VAULT</Text></Text><Pressable style={s.import} onPress={importMovies}><Ionicons name="add" color="white" size={18}/><Text style={s.importText}>Import</Text></Pressable></View>
  <ScrollView>
   <View style={s.hero}><Text style={s.kicker}>YOUR PERSONAL CINEMA</Text><Text style={s.heroTitle}>YOUR MOVIES.{"\n"}YOUR CINEMA.</Text><Text style={s.heroDesc}>A Netflix-inspired home for the movies you keep on your iPhone. Import once, watch offline.</Text><Pressable style={s.playButton} onPress={importMovies}><Ionicons name="add" color="#111" size={18}/><Text style={s.playText}>Add movies</Text></Pressable></View>
   <View style={s.search}><Ionicons name="search" color="#888" size={18}/><TextInput value={query} onChangeText={setQuery} placeholder="Search your library" placeholderTextColor="#777" style={s.input}/></View>
   {tab==='Folders'?<View style={s.folders}><Text style={s.sectionTitle}>Your Folders</Text>{['Movies','TV Shows','Documentaries','Favorites'].map(f=><View key={f} style={s.folder}><Ionicons name="folder" color={RED} size={22}/><Text style={s.folderText}>{f}</Text><Text style={s.sectionMeta}>{movies.filter(m=>m.folder===f).length}</Text></View>)}</View>:<>{row('Continue Watching',filtered.filter(m=>m.position>0))}{row('My Library',filtered)}</>}
  </ScrollView>
  <View style={s.nav}>{['Home','My List','Folders'].map((t,i)=><Pressable key={t} onPress={()=>setTab(t)} style={s.navItem}><Ionicons name={i===0?'home':i===1?'bookmark':'folder'} size={21} color={tab===t?'white':'#777'}/><Text style={[s.navText,tab===t&&{color:'white'}]}>{t}</Text></Pressable>)}</View>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#080808'},header:{height:58,paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},logo:{fontSize:23,fontWeight:'900',letterSpacing:-1,color:'white'},import:{backgroundColor:RED,borderRadius:5,paddingHorizontal:12,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:4},importText:{color:'white',fontSize:12,fontWeight:'800'},
 hero:{margin:13,marginTop:8,minHeight:285,backgroundColor:'#252b39',borderRadius:8,justifyContent:'flex-end',padding:23,overflow:'hidden'},kicker:{color:'#ff7078',fontSize:10,fontWeight:'900',letterSpacing:2,marginBottom:9},heroTitle:{fontSize:35,lineHeight:38,color:'white',fontWeight:'900',letterSpacing:-1},heroDesc:{color:'#ddd',fontSize:13,lineHeight:19,maxWidth:300,marginTop:10},playButton:{alignSelf:'flex-start',backgroundColor:'white',borderRadius:5,paddingHorizontal:16,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:6,marginTop:17},playText:{color:'#111',fontWeight:'900'},
 search:{marginHorizontal:18,marginTop:7,backgroundColor:'#191919',height:42,borderRadius:5,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:9},input:{flex:1,color:'white',fontSize:13},sectionHead:{marginTop:24,marginBottom:12,paddingHorizontal:18,flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'},sectionTitle:{color:'white',fontSize:18,fontWeight:'800'},sectionMeta:{color:'#999',fontSize:9,fontWeight:'800',letterSpacing:1},row:{paddingHorizontal:18,gap:12,paddingBottom:5},card:{width:116},poster:{width:116,height:172,borderRadius:6,justifyContent:'flex-end',padding:9,overflow:'hidden'},posterMark:{color:'#eee',fontSize:6,fontWeight:'900',letterSpacing:1,marginBottom:5},posterTitle:{color:'white',fontSize:14,fontWeight:'900'},movieTitle:{color:'white',fontSize:12,fontWeight:'700',marginTop:8},movieMeta:{color:'#888',fontSize:10,marginTop:3},track:{height:3,backgroundColor:'#444',marginTop:7,borderRadius:3,overflow:'hidden'},fill:{height:3,backgroundColor:RED},empty:{color:'#888',paddingHorizontal:18,fontSize:12,paddingVertical:10},
 nav:{height:62,backgroundColor:'#090909',borderTopColor:'#242424',borderTopWidth:1,flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navItem:{alignItems:'center',gap:3,minWidth:70},navText:{fontSize:9,color:'#777'},folders:{padding:19},folder:{height:57,borderBottomColor:'#292929',borderBottomWidth:1,flexDirection:'row',alignItems:'center',gap:13},folderText:{flex:1,color:'white',fontWeight:'700'},player:{flex:1,backgroundColor:'black',justifyContent:'center'},playerTop:{height:55,paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:15},playerTitle:{color:'white',fontWeight:'700'},video:{width:'100%',aspectRatio:16/9},hint:{color:'#888',textAlign:'center',marginTop:16,fontSize:11}
});