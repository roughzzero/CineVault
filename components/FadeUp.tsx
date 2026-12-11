import {ReactNode,useEffect,useRef} from 'react';
import {Animated,Easing,StyleProp,ViewStyle} from 'react-native';
// Equivalent of the web `animate-fade-up` utility.
export function FadeUp({children,delay=0,style}:{children:ReactNode;delay?:number;style?:StyleProp<ViewStyle>}){
 const v=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(v,{toValue:1,duration:600,delay,easing:Easing.bezier(.2,.7,.2,1),useNativeDriver:true}).start();},[v,delay]);
 return <Animated.View style={[style,{opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[24,0]})}]}]}>{children}</Animated.View>;
}
