import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Animated,Easing,FlatList,Pressable,ScrollView,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import {Ionicons} from '@expo/vector-icons';
import {addMovie,getMovies,Movie} from '../lib/db';
import {copyIntoLibrary} from '../lib/storage';
import {C,F,posterFor} from '../lib/theme';
import {FadeUp} from '../components/FadeUp';
import {MovieCard} from '../components/MovieCard';
import {Player} from '../components/Player';

const TABS=[{name:'Home',icon:'home'},{name:'My List',icon:'bookmark'},{name:'Folders',icon:'folder'}] as const;
const FOLDERS=['Movies','TV Shows','Documentaries','Favorites'];

export default function Home(){
 const insets=useSafeAreaInsets();
 const {height}=useWindowDimensions();
 const [movies,setMovies]=useState<Movie[]>([]);
 const [query,setQuery]=useState('');
 const [searchOpen,setSearchOpen]=useState(false);
 const [tab,setTab]=useState<string>('Home');
 const [playing,setPlaying]=useState<Movie|null>(null);
 const [scrolled,setScrolled]=useState(false);
 const searchW=useRef(new Animated.Value(36)).current;
 const kb=useRef(new Animated.Value(0)).current;

 const refresh=useCallback(async()=>setMovies(await getMovies()),[]);
 useEffect(()=>{refresh().catch(console.warn);},[refresh]);
 useEffect(()=>{
  Animated.loop(Animated.sequence([
   Animated.timing(kb,{toValue:1,duration:18000,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),
   Animated.timing(kb,{toValue:0,duration:18000,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),
  ])).start();
 },[kb]);
 useEffect(()=>{
  Animated.timing(searchW,{toValue:searchOpen||query?180:36,duration:300,useNativeDriver:false}).start();
 },[searchOpen,query,searchW]);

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
 const featured=movies.find(m=>m.position>0)??movies[0];
 const heroH=Math.max(440,height*.68);

 const row=(title:string,data:Movie[],wide?:boolean)=>
  <FadeUp key={title}>
   <Text style={s.rowTitle}>{title}</Text>
   {data.length===0
    ?<Text style={s.empty}>Nothing here yet — tap Import to add your videos.</Text>
    :<FlatList horizontal data={data} keyExtractor={m=>m.id} showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.row} ItemSeparatorComponent={()=><View style={{width:8}}/>}
      renderItem={({item,index})=><MovieCard m={item} i={index} wide={wide} onPlay={()=>setPlaying(item)}/>}/>}
  </FadeUp>;

 return <View style={s.root}>
  <ScrollView style={{flex:1}} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
   onScroll={e=>{const v=e.nativeEvent.contentOffset.y>40;if(v!==scrolled)setScrolled(v);}}>
   <View style={{height:heroH,overflow:'hidden'}}>
    <Animated.View style={[StyleSheet.absoluteFill,{transform:[{scale:kb.interpolate({inputRange:[0,1],outputRange:[1.04,1.14]})},{translateX:kb.interpolate({inputRange:[0,1],outputRange:[0,-8]})}]}]}>
     <LinearGradient colors={['#181b26','#0c0c0c']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
     <LinearGradient colors={['rgba(229,9,20,.55)','transparent']} start={{x:1,y:.1}} end={{x:.3,y:.6}} style={StyleSheet.absoluteFill}/>
     <LinearGradient colors={['rgba(45,70,170,.55)','transparent']} start={{x:0,y:.9}} end={{x:.7,y:.35}} style={StyleSheet.absoluteFill}/>
    </Animated.View>
    <LinearGradient colors={['rgba(10,10,10,.85)','transparent']} start={{x:0,y:.5}} end={{x:.65,y:.5}} style={StyleSheet.absoluteFill}/>
    <LinearGradient colors={['transparent',C.bg]} start={{x:0,y:.55}} end={{x:0,y:1}} style={StyleSheet.absoluteFill}/>
    <View style={s.heroText}>
     <FadeUp><Text style={s.kicker}><Text style={s.kickerC}>C </Text>{featured?'FEATURED IN YOUR VAULT':'YOUR PERSONAL CINEMA'}</Text></FadeUp>
     <FadeUp delay={120}><Text style={s.heroTitle} numberOfLines={4}>{featured?featured.title.toUpperCase():'YOUR MOVIES.\nYOUR CINEMA.'}</Text></FadeUp>
     <FadeUp delay={240}><Text style={s.heroDesc}>{featured?'Pick up right where you left off — saved on this device, ready offline.':'A home for the movies you own. Import once, watch anywhere — even offline.'}</Text></FadeUp>
     <FadeUp delay={360} style={s.heroBtns}>
      {featured&&<Pressable style={({pressed})=>[s.btnLight,pressed&&s.pressed]} onPress={()=>setPlaying(featured)}><Ionicons name="play" size={20} color={C.secondaryFg}/><Text style={s.btnLightText}>Play</Text></Pressable>}
      <Pressable style={({pressed})=>[featured?s.btnGhost:s.btnLight,pressed&&s.pressed]} onPress={importMovies}><Ionicons name="add" size={22} color={featured?'white':C.secondaryFg}/><Text style={featured?s.btnGhostText:s.btnLightText}>Add movies</Text></Pressable>
     </FadeUp>
    </View>
   </View>

   <View style={{marginTop:-72,paddingBottom:24}}>
    {tab==='Folders'
     ?<FadeUp style={s.folderGrid}>
       {FOLDERS.map((f,i)=>{const [a,b]=posterFor(i);return <LinearGradient key={f} colors={[a,b]} start={{x:.25,y:0}} end={{x:.75,y:1}} style={s.folderTile}>
        <Ionicons name="folder" size={22} color={C.primary} style={{marginBottom:'auto'}}/>
        <Text style={s.folderName}>{f}</Text>
        <Text style={s.folderCount}>{movies.filter(m=>m.folder===f).length} titles</Text>
       </LinearGradient>;})}
      </FadeUp>
     :<>
       {filtered.some(m=>m.position>0)&&row('Continue Watching',filtered.filter(m=>m.position>0),true)}
       {row(tab==='My List'?'My List':'My Library',filtered)}
      </>}
   </View>
  </ScrollView>

  <View style={[s.header,{paddingTop:insets.top,height:56+insets.top,backgroundColor:scrolled?C.bg:'transparent'}]} pointerEvents="box-none">
   {!scrolled&&<LinearGradient colors={['rgba(10,10,10,.8)','transparent']} style={StyleSheet.absoluteFill} pointerEvents="none"/>}
   <Text style={s.logo}>CINEVAULT</Text>
   <View style={s.headerRight}>
    <Animated.View style={[s.search,{width:searchW},(searchOpen||!!query)&&s.searchOpen]}>
     <Pressable onPress={()=>setSearchOpen(o=>!o)} hitSlop={6} accessibilityLabel="Search your library"><Ionicons name="search" size={18} color="white"/></Pressable>
     {(searchOpen||!!query)&&<TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Titles" placeholderTextColor={C.muted} style={s.searchInput}
       onBlur={()=>{if(!query)setSearchOpen(false);}} returnKeyType="search" autoCorrect={false}/>}
    </Animated.View>
    <Pressable style={({pressed})=>[s.import,pressed&&s.pressed]} onPress={importMovies}><Ionicons name="add" size={16} color="white"/><Text style={s.importText}>Import</Text></Pressable>
   </View>
  </View>

  <View style={[s.nav,{paddingBottom:insets.bottom,height:62+insets.bottom}]}>
   {TABS.map(({name,icon})=><Pressable key={name} onPress={()=>setTab(name)} style={s.navItem}>
    <Ionicons name={icon} size={21} color={tab===name?C.fg:C.muted}/>
    <Text style={[s.navText,tab===name&&{color:C.fg}]}>{name}</Text>
   </Pressable>)}
  </View>

  {playing&&<Player movie={playing} onClose={()=>{setPlaying(null);refresh().catch(()=>{});}}/>}
 </View>;
}

const s=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},
 header:{position:'absolute',top:0,left:0,right:0,zIndex:40,flexDirection:'row',alignItems:'center',paddingHorizontal:20},
 logo:{fontFamily:F.display,fontSize:30,letterSpacing:1,color:C.primary},
 headerRight:{marginLeft:'auto',flexDirection:'row',alignItems:'center',gap:12},
 search:{height:36,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8,overflow:'hidden',borderWidth:1,borderColor:'transparent'},
 searchOpen:{borderColor:C.fg,backgroundColor:'rgba(10,10,10,.8)'},
 searchInput:{flex:1,color:'white',fontFamily:F.regular,fontSize:14,padding:0},
 import:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:C.primary,borderRadius:4,paddingHorizontal:12,paddingVertical:7},
 importText:{color:'white',fontFamily:F.bold,fontSize:14},
 pressed:{opacity:.8,transform:[{scale:.96}]},
 heroText:{position:'absolute',left:20,right:20,bottom:96},
 kicker:{color:C.brand,fontFamily:F.bold,fontSize:11,letterSpacing:3.2},
 kickerC:{fontFamily:F.display,fontSize:18,color:C.primary,letterSpacing:0},
 heroTitle:{marginTop:8,color:C.fg,fontFamily:F.display,fontSize:60,lineHeight:56},
 heroDesc:{marginTop:14,maxWidth:340,color:'rgba(250,250,250,.85)',fontFamily:F.regular,fontSize:14,lineHeight:20},
 heroBtns:{marginTop:22,flexDirection:'row',gap:12},
 btnLight:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:C.secondary,borderRadius:4,paddingHorizontal:22,paddingVertical:10},
 btnLightText:{color:C.secondaryFg,fontFamily:F.bold,fontSize:16},
 btnGhost:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'rgba(155,155,155,.4)',borderRadius:4,paddingHorizontal:22,paddingVertical:10},
 btnGhostText:{color:'white',fontFamily:F.bold,fontSize:16},
 rowTitle:{marginBottom:2,paddingHorizontal:20,color:C.fg,fontFamily:F.bold,fontSize:18},
 row:{paddingHorizontal:20,paddingVertical:16},
 empty:{paddingHorizontal:20,paddingVertical:12,color:C.muted,fontFamily:F.regular,fontSize:14},
 folderGrid:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingHorizontal:20,paddingTop:60},
 folderTile:{width:'47.5%',aspectRatio:16/9,borderRadius:6,padding:14,justifyContent:'flex-end'},
 folderName:{color:C.fg,fontFamily:F.display,fontSize:24,letterSpacing:.5},
 folderCount:{color:'rgba(250,250,250,.7)',fontFamily:F.regular,fontSize:12},
 nav:{flexDirection:'row',justifyContent:'space-around',alignItems:'center',borderTopWidth:1,borderTopColor:C.border,backgroundColor:'rgba(10,10,10,.95)'},
 navItem:{minWidth:64,alignItems:'center',gap:4},
 navText:{color:C.muted,fontFamily:F.regular,fontSize:10},
});
