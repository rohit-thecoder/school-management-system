import { useState } from 'react';
import { Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { balance } from '../src/fees';

const roster = [
  ['10-A','Aarav',1000000,600000], ['10-A','Diya',1000000,1000000],
  ['10-B','Anaya',800000,0], ['10-B','Kabir',800000,600000],
] as const;
const money = (p:number) => '₹'+(p/100).toLocaleString('en-IN');

export default function Home() {
  const [section, select] = useState('All');
  const rows = roster.filter(([s]) => section === 'All' || s === section);
  const due = rows.reduce((n,[,,c,p]) => n + balance(c,p).due,0);
  const collected = rows.reduce((n,[,,,p]) => n+p,0);
  return <SafeAreaView style={{flex:1,backgroundColor:'#f2f6fa'}}>
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.tag}>SCHOOL OFFICE   /   PRINCIPAL PREVIEW</Text>
      <Text style={s.title}>Student fees</Text>
      <Text style={s.body}>Sample data only · No live accounts connected</Text>
      <View style={s.row}>{['All','10-A','10-B'].map(item =>
        <Pressable key={item} accessibilityRole="button" accessibilityState={{selected:item===section}}
          onPress={()=>select(item)} style={[s.tab,item===section && {backgroundColor:'#184cbd'}]}>
          <Text style={{color:item===section?'white':'#153455'}}>{item}</Text>
        </Pressable>)}</View>
      <View style={s.row}>{[['Collected',money(collected)],['Outstanding',money(due)]].map(([label,value])=>
        <View key={label} style={s.card}><Text style={s.body}>{label}</Text>
          <Text style={s.value}>{value}</Text></View>)}</View>
      <Text style={s.tag}>ROSTER   /   {rows.length} STUDENTS</Text>
      <View style={s.list}>{rows.map(([group,name,c,p])=>{
        const result=balance(c,p);
        return <View key={name} style={s.line}>
          <View><Text style={s.name}>{name}</Text><Text style={s.body}>{group}</Text></View>
          <View style={{alignItems:'flex-end'}}><Text style={s.name}>{money(result.due)} due</Text>
            <Text style={{color:result.due?'#944109':'#007453'}}>{result.status}</Text></View>
        </View>;
      })}</View>
    </ScrollView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
  page:{maxWidth:900,width:'100%',alignSelf:'center',padding:22,gap:16},
  tag:{fontSize:12,letterSpacing:1.2,fontWeight:'700',color:'#2556a6',marginTop:18},
  title:{fontSize:34,fontWeight:'800',color:'#102945'},
  body:{color:'#516581',fontSize:15},
  row:{flexDirection:'row',gap:10,flexWrap:'wrap'},
  tab:{backgroundColor:'#e0e8f3',paddingHorizontal:20,paddingVertical:14,borderRadius:24},
  card:{flexGrow:1,flexBasis:140,backgroundColor:'white',borderRadius:18,padding:18,gap:10},
  value:{fontSize:25,fontWeight:'700',color:'#112e4b'},
  list:{backgroundColor:'white',borderRadius:18,paddingHorizontal:18},
  line:{flexDirection:'row',justifyContent:'space-between',paddingVertical:16,borderBottomWidth:1,borderColor:'#edf2fa'},
  name:{fontSize:17,fontWeight:'600',color:'#142e50',marginBottom:5}
});
