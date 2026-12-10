import {Directory,File,Paths} from 'expo-file-system';
const folder=new Directory(Paths.document,'movies');
export function copyIntoLibrary(uri:string,name:string){
 if(!folder.exists)folder.create({intermediates:true,idempotent:true});
 const safe=name.replace(/[^\\w.\\- ()]/g,'_');
 const target=new File(folder,`${Date.now()}-${safe}`);
 new File(uri).copy(target);
 return target.uri;
}