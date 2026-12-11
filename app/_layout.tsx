import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useEffect} from 'react';
import {useFonts} from 'expo-font';
import * as ScreenOrientation from 'expo-screen-orientation';
import {BebasNeue_400Regular} from '@expo-google-fonts/bebas-neue';
import {Archivo_400Regular,Archivo_600SemiBold,Archivo_800ExtraBold} from '@expo-google-fonts/archivo';
import {initDatabase} from '../lib/db';
import {C} from '../lib/theme';
export default function Layout(){
 const [loaded,err]=useFonts({BebasNeue_400Regular,Archivo_400Regular,Archivo_600SemiBold,Archivo_800ExtraBold});
 useEffect(()=>{
  initDatabase().catch(console.warn);
  // The app is portrait; only the video player rotates to landscape.
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});
 },[]);
 if(!loaded&&!err)return null;
 return <><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:C.bg}}}/></>;
}
