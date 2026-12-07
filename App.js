import React, { useEffect, useState } from 'react';
import {
  SafeAreaView, View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

const GOLD = '#D6AE55';
const BG = '#090A0C';
const PANEL = '#15171B';
const MUTED = '#9A9DA5';
const GREEN = '#70B78B';

const subjects = ['Mathematics', 'English', 'General Knowledge', 'Current Affairs', 'Revision / PYQ'];
const syllabus = {
  Mathematics: ['Number System','HCF and LCM','Fractions and Decimals','Percentage','Profit and Loss','Ratio and Proportion','Time and Work','Time, Speed and Distance','Simple and Compound Interest','Algebra','Geometry','Trigonometry','Mensuration','Statistics'],
  English: ['Parts of Speech','Tenses','Subject-Verb Agreement','Articles and Prepositions','Spotting Errors','Sentence Improvement','Synonyms and Antonyms','Idioms and Phrases','Ordering of Sentences','Reading Comprehension'],
  'General Knowledge': ['Ancient History','Medieval History','Modern History','Indian Polity','Indian Geography','World Geography','Physics','Chemistry','Biology','Economics','Environment','Defence Awareness']
};
const dailyTasks = [
  ['Mathematics', 'Learn concepts and solve questions', 90],
  ['English', 'Grammar and vocabulary practice', 60],
  ['General Knowledge', 'Study one GK topic', 75],
  ['Current Affairs', 'Read and note important news', 30],
  ['Revision / PYQ', 'Revise and practise questions', 30]
];
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const prettyDate = value => new Date(`${value}T12:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const daysUntilExam = () => Math.max(0, Math.ceil((new Date('2027-04-11T00:00:00') - new Date()) / 86400000));

export default function App() {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState('Home');
  const [refresh, setRefresh] = useState(0);
  const [logs, setLogs] = useState([]);
  const [doneTopics, setDoneTopics] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [scores, setScores] = useState([]);
  const [reflection, setReflection] = useState('');
  const [review, setReview] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [hours, setHours] = useState('1');
  const [topic, setTopic] = useState('');
  const [testName, setTestName] = useState('');
  const [testScore, setTestScore] = useState('');
  const [testMax, setTestMax] = useState('300');
  const [testNote, setTestNote] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const database = await SQLite.openDatabaseAsync('cdswarrior.db');
      await database.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS study_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, subject TEXT NOT NULL, hours REAL NOT NULL, topic TEXT);
        CREATE TABLE IF NOT EXISTS completed_topics (id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, topic TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 1, UNIQUE(subject, topic));
        CREATE TABLE IF NOT EXISTS daily_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, task_index INTEGER NOT NULL, completed INTEGER NOT NULL DEFAULT 0, UNIQUE(date, task_index));
        CREATE TABLE IF NOT EXISTS reflections (date TEXT PRIMARY KEY, body TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS mock_tests (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, name TEXT NOT NULL, score REAL NOT NULL, max_score REAL NOT NULL, note TEXT);
        CREATE TABLE IF NOT EXISTS weekly_reviews (week TEXT PRIMARY KEY, body TEXT NOT NULL);
      `);
      if (active) setDb(database);
    })().catch(e => Alert.alert('Database error', String(e)));
    return () => { active = false; };
  }, []);

  useEffect(() => { if (db) loadData(); }, [db, refresh]);

  async function loadData() {
    const [l,t,dt,s,r] = await Promise.all([
      db.getAllAsync('SELECT * FROM study_logs ORDER BY id DESC LIMIT 100'),
      db.getAllAsync('SELECT subject, topic FROM completed_topics WHERE completed=1'),
      db.getAllAsync('SELECT task_index FROM daily_tasks WHERE date=? AND completed=1', [todayKey()]),
      db.getAllAsync('SELECT * FROM mock_tests ORDER BY id DESC LIMIT 30'),
      db.getFirstAsync('SELECT body FROM reflections WHERE date=?', [todayKey()])
    ]);
    setLogs(l); setDoneTopics(t.map(x=>`${x.subject}|${x.topic}`)); setTasks(dt.map(x=>x.task_index)); setScores(s); setReflection(r?.body || '');
    const week = weekKey();
    const wr = await db.getFirstAsync('SELECT body FROM weekly_reviews WHERE week=?',[week]);
    setReview(wr?.body || '');
  }
  function weekKey() {
    const d = new Date(); const day = (d.getDay()+6)%7; d.setDate(d.getDate()-day);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  const totalHours = logs.reduce((a,x)=>a+Number(x.hours),0);
  const totalTopics = Object.values(syllabus).flat().length;
  const pct = Math.round(doneTopics.length/totalTopics*100);
  const todayLogs = logs.filter(x=>x.date===todayKey());
  const todayHours = todayLogs.reduce((a,x)=>a+Number(x.hours),0);
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7)); weekStart.setHours(0,0,0,0);
  const weekLogs = logs.filter(x=>new Date(`${x.date}T12:00:00`)>=weekStart);
  const weekHours = weekLogs.reduce((a,x)=>a+Number(x.hours),0);

  async function toggleTask(index) {
    const isDone = tasks.includes(index);
    await db.runAsync('INSERT INTO daily_tasks(date,task_index,completed) VALUES(?,?,?) ON CONFLICT(date,task_index) DO UPDATE SET completed=excluded.completed',[todayKey(),index,isDone?0:1]);
    setRefresh(x=>x+1);
  }
  async function toggleTopic(sub, name) {
    const isDone = doneTopics.includes(`${sub}|${name}`);
    await db.runAsync('INSERT INTO completed_topics(subject,topic,completed) VALUES(?,?,?) ON CONFLICT(subject,topic) DO UPDATE SET completed=excluded.completed',[sub,name,isDone?0:1]);
    setRefresh(x=>x+1);
  }
  async function addLog() {
    const h = Number(hours);
    if (!Number.isFinite(h) || h<=0 || h>12) return Alert.alert('Check study time','Enter a value between 0.25 and 12 hours.');
    await db.runAsync('INSERT INTO study_logs(date,subject,hours,topic) VALUES(?,?,?,?)',[todayKey(),subject,h,topic.trim()]);
    setHours('1'); setTopic(''); setRefresh(x=>x+1); Alert.alert('Saved','Your study session has been recorded.');
  }
  async function saveReflection() {
    await db.runAsync('INSERT INTO reflections(date,body) VALUES(?,?) ON CONFLICT(date) DO UPDATE SET body=excluded.body',[todayKey(),reflection]);
    Alert.alert('Saved','Daily reflection saved on this phone.');
  }
  async function saveReview() {
    await db.runAsync('INSERT INTO weekly_reviews(week,body) VALUES(?,?) ON CONFLICT(week) DO UPDATE SET body=excluded.body',[weekKey(),review]);
    Alert.alert('Saved','Weekly review saved.');
  }
  async function addTest() {
    const sc=Number(testScore), mx=Number(testMax);
    if (!testName.trim() || !Number.isFinite(sc) || !Number.isFinite(mx) || mx<=0 || sc<0 || sc>mx) return Alert.alert('Check test details','Enter a test name and a valid score within the maximum marks.');
    await db.runAsync('INSERT INTO mock_tests(date,name,score,max_score,note) VALUES(?,?,?,?,?)',[todayKey(),testName.trim(),sc,mx,testNote.trim()]);
    setTestName('');setTestScore('');setTestNote('');setRefresh(x=>x+1);
  }
  async function exportBackup() {
    const tables = {};
    for (const name of ['study_logs','completed_topics','daily_tasks','reflections','mock_tests','weekly_reviews']) tables[name]=await db.getAllAsync(`SELECT * FROM ${name}`);
    const path=FileSystem.documentDirectory+'cds-warrior-backup.json';
    await FileSystem.writeAsStringAsync(path,JSON.stringify({app:'CDS Warrior 2027',version:1,tables},null,2));
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(path,{mimeType:'application/json',dialogTitle:'Save CDS Warrior backup'});
    else Alert.alert('Backup created',path);
  }
  async function importBackup() {
    try {
      const result=await DocumentPicker.getDocumentAsync({type:'application/json',copyToCacheDirectory:true});
      if(result.canceled)return;
      const raw=await FileSystem.readAsStringAsync(result.assets[0].uri);
      const backup=JSON.parse(raw);
      if(!backup.tables || !backup.tables.study_logs) throw new Error('This is not a CDS Warrior backup.');
      await db.withTransactionAsync(async()=>{
        for(const name of ['study_logs','completed_topics','daily_tasks','reflections','mock_tests','weekly_reviews']){
          await db.runAsync(`DELETE FROM ${name}`);
          for(const row of backup.tables[name]||[]){
            const cols=Object.keys(row);const vals=Object.values(row);
            await db.runAsync(`INSERT INTO ${name}(${cols.join(',')}) VALUES(${cols.map(()=>'?').join(',')})`,vals);
          }
        }
      });
      setRefresh(x=>x+1);Alert.alert('Restored','Your backup has been imported.');
    } catch(e){Alert.alert('Import failed',String(e));}
  }

  const Card=({children,style})=><View style={[styles.card,style]}>{children}</View>;
  const GoldButton=({title,onPress,outline=false})=><TouchableOpacity onPress={onPress} style={[styles.button,outline&&styles.outline]}><Text style={[styles.buttonText,outline&&{color:GOLD}]}>{title}</Text></TouchableOpacity>;
  const Field=props=><TextInput placeholderTextColor="#777B83" style={styles.input} {...props}/>;
  const Header=({title,sub})=><View style={{marginBottom:14}}><Text style={styles.h1}>{title}</Text>{sub?<Text style={styles.muted}>{sub}</Text>:null}</View>;

  function Home() {
    return <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}><Text style={styles.eyebrow}>YOUR MISSION</Text><Text style={styles.heroTitle}>OPERATION IMA</Text><Text style={styles.gold}>CDS I 2027  •  OFFICER IN THE MAKING</Text><View style={styles.divider}/><View style={styles.rowBetween}><Text style={styles.muted}>Exam countdown</Text><Text style={styles.goldStrong}>{daysUntilExam()} DAYS</Text></View><Text style={styles.tiny}>Target exam date: 11 April 2027</Text></View>
      <View style={styles.grid}>
        <Card style={styles.stat}><Text style={styles.muted}>Study hours</Text><Text style={styles.number}>{totalHours.toFixed(1)}</Text><Text style={styles.tiny}>All logged sessions</Text></Card>
        <Card style={styles.stat}><Text style={styles.muted}>Topics completed</Text><Text style={styles.number}>{doneTopics.length}/{totalTopics}</Text><Text style={styles.tiny}>Syllabus checklist</Text></Card>
        <Card style={styles.stat}><Text style={styles.muted}>Today</Text><Text style={styles.number}>{todayHours.toFixed(1)}h</Text><Text style={styles.tiny}>Study time logged</Text></Card>
        <Card style={styles.stat}><Text className="muted" style={styles.muted}>This week</Text><Text style={styles.number}>{weekHours.toFixed(1)}h</Text><Text style={styles.tiny}>Weekly target: 30h</Text></Card>
      </View>
      <Card><View style={styles.rowBetween}><Text style={styles.cardTitle}>Overall syllabus progress</Text><Text style={styles.goldStrong}>{pct}%</Text></View><View style={styles.bar}><View style={[styles.barFill,{width:`${pct}%`}]}/></View><Text style={styles.tiny}>Mark topics complete after learning and practising them.</Text></Card>
      <Card><Text style={styles.cardTitle}>Today's mission</Text><Text style={styles.tiny}>{todayKey()}</Text>{dailyTasks.map((t,i)=><TouchableOpacity key={i} style={styles.task} onPress={()=>toggleTask(i)}><Text style={styles.check}>{tasks.includes(i)?'☑':'□'}</Text><View style={{flex:1}}><Text style={[styles.body,{textDecorationLine:tasks.includes(i)?'line-through':'none',color:tasks.includes(i)?MUTED:'#F2F0EA'}]}>{t[0]}</Text><Text style={styles.tiny}>{t[1]}</Text></View><Text style={styles.gold}>{t[2]}m</Text></TouchableOpacity>)}</Card>
    </ScrollView>;
  }
  function Tracker() {
    return <ScrollView contentContainerStyle={styles.content}><Header title="Study tracker" sub="Record every focused study session."/>
      <Card><Text style={styles.cardTitle}>Log a study session</Text><Text style={styles.label}>Subject</Text><View style={styles.chips}>{subjects.map(s=><TouchableOpacity key={s} onPress={()=>setSubject(s)} style={[styles.chip,subject===s&&styles.chipActive]}><Text style={[styles.chipText,subject===s&&{color:BG}]}>{s}</Text></TouchableOpacity>)}</View><Text style={styles.label}>Hours studied</Text><Field value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="e.g. 1.5"/><Text style={styles.label}>Topic / activity</Text><Field value={topic} onChangeText={setTopic} placeholder="e.g. Number System – divisibility rules"/><GoldButton title="SAVE STUDY SESSION" onPress={addLog}/></Card>
      <Card><Text style={styles.cardTitle}>Recent sessions</Text>{logs.length===0?<Text style={styles.muted}>No sessions yet. Log your first session above.</Text>:logs.slice(0,15).map(x=><View key={x.id} style={styles.listRow}><View style={{flex:1}}><Text style={styles.body}>{x.subject}</Text><Text style={styles.tiny}>{prettyDate(x.date)} · {x.topic||'Study session'}</Text></View><Text style={styles.goldStrong}>{x.hours}h</Text></View>)}</Card>
    </ScrollView>;
  }
  function Syllabus() {
    return <ScrollView contentContainerStyle={styles.content}><Header title="Syllabus" sub="Tick a topic after studying it and solving practice questions."/>
      {Object.entries(syllabus).map(([sub,topics])=>{const count=topics.filter(t=>doneTopics.includes(`${sub}|${t}`)).length;return <Card key={sub}><View style={styles.rowBetween}><Text style={styles.cardTitle}>{sub}</Text><Text style={styles.goldStrong}>{count}/{topics.length}</Text></View><View style={styles.bar}><View style={[styles.barFill,{width:`${count/topics.length*100}%`}]}/></View>{topics.map(t=><TouchableOpacity key={t} style={styles.task} onPress={()=>toggleTopic(sub,t)}><Text style={styles.check}>{doneTopics.includes(`${sub}|${t}`)?'☑':'□'}</Text><Text style={[styles.body,{flex:1,color:doneTopics.includes(`${sub}|${t}`)?MUTED:'#F2F0EA',textDecorationLine:doneTopics.includes(`${sub}|${t}`)?'line-through':'none'}]}>{t}</Text></TouchableOpacity>)}</Card>})}
    </ScrollView>;
  }
  function Tests() {
    return <ScrollView contentContainerStyle={styles.content}><Header title="Mock tests & PYQs" sub="Track marks and identify areas to improve."/>
      <Card><Text style={styles.cardTitle}>Add test result</Text><Text style={styles.label}>Test name</Text><Field value={testName} onChangeText={setTestName} placeholder="e.g. CDS Maths PYQ 2024"/><View style={styles.row}><View style={{flex:1}}><Text style={styles.label}>Marks scored</Text><Field value={testScore} onChangeText={setTestScore} keyboardType="decimal-pad" placeholder="e.g. 65"/></View><View style={{flex:1}}><Text style={styles.label}>Maximum marks</Text><Field value={testMax} onChangeText={setTestMax} keyboardType="decimal-pad" placeholder="300"/></View></View><Text style={styles.label}>Notes / weak areas</Text><Field value={testNote} onChangeText={setTestNote} placeholder="Topics to revise"/><GoldButton title="SAVE TEST RESULT" onPress={addTest}/></Card>
      <Card><Text style={styles.cardTitle}>Test history</Text>{scores.length===0?<Text style={styles.muted}>No test scores recorded yet.</Text>:scores.map(s=><View key={s.id} style={styles.listRow}><View style={{flex:1}}><Text style={styles.body}>{s.name}</Text><Text style={styles.tiny}>{prettyDate(s.date)} · {s.note||'No notes'}</Text></View><Text style={styles.goldStrong}>{s.score}/{s.max_score}{'\n'}<Text style={styles.tiny}>{Math.round(s.score/s.max_score*100)}%</Text></Text></View>)}</Card>
    </ScrollView>;
  }
  function More() {
    return <ScrollView contentContainerStyle={styles.content}><Header title="Review & backup" sub="Reflect, plan and protect your preparation data."/>
      <Card><Text style={styles.cardTitle}>Daily reflection</Text><Text style={styles.tiny}>What did I learn today? What needs more practice?</Text><Field multiline value={reflection} onChangeText={setReflection} placeholder="Write your reflection..." style={[styles.input,{height:110,textAlignVertical:'top'}]}/><GoldButton title="SAVE DAILY REFLECTION" onPress={saveReflection}/></Card>
      <Card><Text style={styles.cardTitle}>Weekly review</Text><Text style={styles.tiny}>Week starting {weekKey()} · {weekHours.toFixed(1)} study hours</Text><Field multiline value={review} onChangeText={setReview} placeholder="Topics completed, weak areas, mock scores, next week's goals..." style={[styles.input,{height:130,textAlignVertical:'top'}]}/><GoldButton title="SAVE WEEKLY REVIEW" onPress={saveReview}/></Card>
      <Card><Text style={styles.cardTitle}>Backup & restore</Text><Text style={styles.muted}>Your records are stored in an on-device SQLite database. Export a backup before changing or reinstalling your phone app.</Text><GoldButton title="EXPORT BACKUP" onPress={exportBackup}/><GoldButton title="IMPORT BACKUP" outline onPress={importBackup}/></Card>
      <Card><Text style={styles.cardTitle}>Your preparation targets</Text><Text style={styles.body}>Daily: 4–5 focused hours</Text><Text style={styles.body}>Weekly: 30 hours</Text><Text style={styles.body}>Exam target: CDS I 2027 · IMA</Text><Text style={styles.tiny}>The countdown is based on the configured exam date. Confirm dates and eligibility from the latest UPSC notification.</Text></Card>
    </ScrollView>;
  }
  const pages={Home,Tracker,Syllabus,Tests,More};
  const Current=pages[tab];
  return <SafeAreaView style={styles.safe}><StatusBar style="light"/><View style={styles.top}><View><Text style={styles.brand}>CDS <Text style={{color:GOLD}}>WARRIOR</Text></Text><Text style={styles.tiny}>DISCIPLINE • CONSISTENCY • SERVICE</Text></View><View style={styles.avatar}><Text style={styles.goldStrong}>IMA</Text></View></View>
    <View style={{flex:1}}>{db?<Current/>:<View style={styles.loading}><Text style={styles.gold}>Preparing your offline database...</Text></View>}</View>
    <View style={styles.nav}>{[['Home','⌂'],['Tracker','＋'],['Syllabus','☷'],['Tests','◎'],['More','⋯']].map(([name,icon])=><TouchableOpacity key={name} style={styles.navItem} onPress={()=>setTab(name)}><Text style={[styles.navIcon,{color:tab===name?GOLD:MUTED}]}>{icon}</Text><Text style={[styles.navText,{color:tab===name?GOLD:MUTED}]}>{name}</Text></TouchableOpacity>)}</View>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:BG},top:{paddingHorizontal:20,paddingTop:12,paddingBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#25272B'},
 brand:{fontSize:19,fontWeight:'900',letterSpacing:2,color:'#F4F0E7'},avatar:{borderWidth:1,borderColor:GOLD,borderRadius:22,width:42,height:42,alignItems:'center',justifyContent:'center',backgroundColor:'#201B11'},
 content:{padding:16,paddingBottom:28,gap:13},hero:{backgroundColor:'#19170F',borderWidth:1,borderColor:'#594722',borderRadius:16,padding:18},eyebrow:{fontSize:10,letterSpacing:2,color:MUTED},heroTitle:{fontSize:27,fontWeight:'900',color:'#F6F0E3',letterSpacing:1,marginTop:5},gold:{color:GOLD,fontWeight:'600'},goldStrong:{color:GOLD,fontWeight:'900',fontSize:16},divider:{height:1,backgroundColor:'#594722',marginVertical:14},tiny:{fontSize:11,color:MUTED,marginTop:3},muted:{color:MUTED,fontSize:13},h1:{fontSize:25,fontWeight:'800',color:'#F4F0E7'},card:{backgroundColor:PANEL,borderWidth:1,borderColor:'#292C32',borderRadius:14,padding:14},cardTitle:{fontSize:16,fontWeight:'750',color:'#F4F0E7',marginBottom:9},grid:{flexDirection:'row',flexWrap:'wrap',gap:10},stat:{width:'48%',flexGrow:1},number:{fontSize:26,fontWeight:'850',color:GOLD,marginTop:5},row:{flexDirection:'row',gap:10},rowBetween:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},bar:{height:8,backgroundColor:'#303238',borderRadius:8,overflow:'hidden',marginVertical:10},barFill:{height:8,backgroundColor:GOLD,borderRadius:8},task:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#292C32'},check:{color:GOLD,fontSize:21,width:25},body:{fontSize:14,color:'#F2F0EA'},label:{fontSize:12,color:MUTED,marginTop:11,marginBottom:5},input:{backgroundColor:'#0D0F12',borderWidth:1,borderColor:'#34373E',borderRadius:9,paddingHorizontal:11,paddingVertical:10,color:'#F4F0E7',fontSize:14},button:{backgroundColor:GOLD,padding:13,borderRadius:9,alignItems:'center',marginTop:13},outline:{backgroundColor:'transparent',borderWidth:1,borderColor:GOLD},buttonText:{color:'#17130B',fontWeight:'900',fontSize:12,letterSpacing:1},chips:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{borderWidth:1,borderColor:'#454850',borderRadius:20,paddingHorizontal:10,paddingVertical:7},chipActive:{backgroundColor:GOLD,borderColor:GOLD},chipText:{fontSize:11,color:'#D5D5D5'},listRow:{flexDirection:'row',alignItems:'center',paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#292C32',gap:10},nav:{flexDirection:'row',justifyContent:'space-around',borderTopWidth:1,borderTopColor:'#292C32',paddingTop:9,paddingBottom:7,backgroundColor:'#101114'},navItem:{alignItems:'center',gap:3,flex:1},navIcon:{fontSize:20},navText:{fontSize:10,fontWeight:'600'},loading:{flex:1,alignItems:'center',justifyContent:'center'}
});