import * as SQLite from 'expo-sqlite';
let dbPromise:Promise<SQLite.SQLiteDatabase>|null=null;
export type Movie={id:string;title:string;uri:string;folder:string;duration:number;position:number};
export function initDatabase(){
 if(!dbPromise)dbPromise=(async()=>{
  const db=await SQLite.openDatabaseAsync('cinevault.db');
  await db.execAsync(`CREATE TABLE IF NOT EXISTS movies(id TEXT PRIMARY KEY NOT NULL,title TEXT NOT NULL,uri TEXT NOT NULL,folder TEXT NOT NULL DEFAULT 'Movies',duration REAL NOT NULL DEFAULT 0,position REAL NOT NULL DEFAULT 0,createdAt INTEGER NOT NULL);`);
  await db.execAsync(`CREATE TABLE IF NOT EXISTS subtitles(id TEXT PRIMARY KEY NOT NULL,body TEXT NOT NULL);`);
  return db;
 })();
 return dbPromise;
}
const getDb=initDatabase;
export async function getMovies(){return (await getDb()).getAllAsync<Movie>('SELECT id,title,uri,folder,duration,position FROM movies ORDER BY createdAt DESC');}
export async function addMovie(title:string,uri:string){
 const id=`${Date.now()}-${Math.random().toString(36).slice(2)}`;
 await (await getDb()).runAsync('INSERT INTO movies(id,title,uri,folder,duration,position,createdAt) VALUES(?,?,?,\'Movies\',0,0,?)',id,title,uri,Date.now());
}
export async function saveProgress(id:string,position:number,duration:number){
 await (await getDb()).runAsync('UPDATE movies SET position=?,duration=? WHERE id=?',position,duration,id);
}
export const progressPct=(m:Pick<Movie,'position'|'duration'>)=>Math.min(100,(m.position/(m.duration||1))*100);
export async function getSubtitles(id:string){
 const r=await (await getDb()).getFirstAsync<{body:string}>('SELECT body FROM subtitles WHERE id=?',id);
 return r?.body??null;
}
export async function saveSubtitles(id:string,body:string|null){
 const db=await getDb();
 if(body===null)await db.runAsync('DELETE FROM subtitles WHERE id=?',id);
 else await db.runAsync('INSERT OR REPLACE INTO subtitles(id,body) VALUES(?,?)',id,body);
}
