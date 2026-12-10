import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useEffect} from 'react';
import {initDatabase} from '../lib/db';
export default function Layout(){
 useEffect(()=>{initDatabase().catch(console.warn);},[]);
 return <><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:'#080808'}}}/></>;
}