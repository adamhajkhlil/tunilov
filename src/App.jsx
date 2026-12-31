import { MAX_DAILY_REWARDED_ADS } from './config/monetization.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import LiveKitCall from './components/LiveKitCall';
import SocialHub from './components/SocialHub';
import { createClient } from '@supabase/supabase-js';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { Capacitor } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';
import ApkUpdater from 'cordova-plugin-apkupdater';
import {
  Home, Clapperboard, Heart, MessageCircle, UserRound, Settings, Search, Plus,
  X, Check, Sparkles, SlidersHorizontal, Send, Video, Image as ImageIcon,
  Instagram, Phone, Link2, LogOut, Moon, Sun, ArrowLeft, ArrowRight, Star, Wallet as WalletIcon, Radio,
  ChevronDown, Play, Camera, LoaderCircle, ShieldCheck, Bell, MoreHorizontal
} from 'lucide-react';

const BUILD_NUMBER = Number(import.meta.env.VITE_ANDROID_BUILD_NUMBER || 0);
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://hzxyminxnouaaoznhttz.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_KFUROMEtqzvzCYj9Qd1Bqw_HMe3lpEM';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '';
const ADMOB_REWARDED_AD_UNIT_IDS = {
  extra_swipe: import.meta.env.VITE_ADMOB_REWARDED_EXTRA_SWIPE_ID || 'ca-app-pub-3940256099942544/5224354917',
  message_request: import.meta.env.VITE_ADMOB_REWARDED_MESSAGE_REQUEST_ID || 'ca-app-pub-3940256099942544/5224354917',
  profile_boost: import.meta.env.VITE_ADMOB_REWARDED_PROFILE_BOOST_ID || 'ca-app-pub-3940256099942544/5224354917'
};
const ADMOB_TEST_MODE = import.meta.env.VITE_ADMOB_TEST_MODE !== 'false';
let admobInitPromise = null;
let googleNativeLoginInitialized = false;
const intents = ['Friendship', 'Dating', 'Marriage', 'Casual / for fun', 'Socializing', 'Activity partner'];
const demoPeople = [
  { id:'demo-maya', display_name:'Maya', city:'Tunis', avatar_url:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600', bio:'Sea, coffee and spontaneous plans.', relationship_intents:['Friendship','Dating'] },
  { id:'demo-youssef', display_name:'Youssef', city:'La Marsa', avatar_url:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600', bio:'Music, good food and new places.', relationship_intents:['Dating','Socializing'] },
  { id:'demo-ines', display_name:'Ines', city:'Sousse', avatar_url:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600', bio:'Looking for genuine connections.', relationship_intents:['Friendship','Marriage'] }
];
const nav = [
  ['home','Home',Home], ['reels','Reels',Clapperboard], ['match','Matches',Heart],
  ['messages','Messages',MessageCircle], ['wallet','Wallet',WalletIcon], ['live','Live',Radio], ['profile','Profile',UserRound]
];
const age = d => d ? Math.max(18, Math.floor((Date.now()-new Date(d).getTime())/31557600000)) : null;
function socialProfileUrl(kind,value) {
  const raw=String(value||'').trim();
  if(/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
  const account=raw.replace(/^@/,'');
  const encoded=encodeURIComponent(account);
  switch(kind) {
    case 'instagram': return 'https://www.instagram.com/'+encoded+'/';
    case 'threads': return 'https://www.threads.net/@'+encoded;
    case 'tiktok': return 'https://www.tiktok.com/@'+encoded;
    case 'facebook': return 'https://www.facebook.com/'+encoded;
    case 'linkedin': return 'https://www.linkedin.com/in/'+encoded+'/' ;
    case 'messenger': return 'https://m.me/'+encoded;
    case 'snapchat': return 'https://www.snapchat.com/add/'+encoded;
    case 'telegram': return 'https://t.me/'+encoded;
    case 'whatsapp': return 'https://wa.me/'+raw.replace(/\D/g,'');
    case 'gmail': return 'https://mail.google.com/mail/?view=cm&to='+encodeURIComponent(raw);
    case 'phone': return 'tel:'+raw.replace(/[^+\d]/g,'');
    default: return raw;
  }
}
function Avatar({src,name,size='md'}) {
  return <span className={'avatar '+size}>{src ? <img src={src} alt=""/> : <b>{(name||'T').slice(0,1).toUpperCase()}</b>}</span>;
}
function App() {
  const [session,setSession] = useState(null), [profile,setProfile] = useState(null), [tab,setTab] = useState('home'), [openSocialNotifications,setOpenSocialNotifications] = useState(false), [openSocialPreferences,setOpenSocialPreferences] = useState(false);
  const [messagesSection,setMessagesSection]=useState('chats'), [topSearch,setTopSearch]=useState('');
  const [updateRelease,setUpdateRelease] = useState(null), [downloadingUpdate,setDownloadingUpdate] = useState(false), [updateReady,setUpdateReady] = useState(false), [updateProgress,setUpdateProgress] = useState(0), [installPermissionNeeded,setInstallPermissionNeeded] = useState(false), [updateError,setUpdateError] = useState('');
  const [theme,setTheme] = useState(localStorage.getItem('tunilov-theme') || 'dark');
  const [intro,setIntro] = useState(!sessionStorage.getItem('tunilov-intro'));
  const [authMode,setAuthMode] = useState('welcome'), [email,setEmail] = useState(''), [phone,setPhone] = useState(''), [otp,setOtp] = useState('');
  const [busy,setBusy] = useState(false), [toast,setToast] = useState(''), [error,setError] = useState('');
  const [people,setPeople] = useState([]), [reels,setReels] = useState([]), [posts,setPosts] = useState([]), [blockedUserIds,setBlockedUserIds] = useState([]), [blockedProfiles,setBlockedProfiles] = useState([]);
  const [links,setLinks] = useState([]), [usage,setUsage] = useState({regular_swipes:0,superlikes:0});
  const [prefs,setPrefs] = useState({min_age:18,max_age:99,max_distance_km:100,intents:[],genders:[],languages:[],interests:[],relationship_statuses:[],children_preferences:[],smoking_preferences:[],drinking_preferences:[],education_preferences:[],occupation_preferences:[],exercise_preferences:[],pets_preferences:[],communication_styles:[]});
  const [filterOpen,setFilterOpen] = useState(false), [intentPick,setIntentPick] = useState(intents);
  const [cursor,setCursor] = useState(0), [composer,setComposer] = useState(false), [caption,setCaption] = useState('');
  const [media,setMedia] = useState(null), [mediaType,setMediaType] = useState('image'), [profileEdit,setProfileEdit] = useState(false);
  const [chatUser,setChatUser] = useState(null), [messages,setMessages] = useState([]), [messageText,setMessageText] = useState('');
  const [conversations,setConversations] = useState([]);
  const [newLink,setNewLink] = useState({kind:'instagram',account_value:''});
  const [profileForm,setProfileForm] = useState({});
  const [privateDetails,setPrivateDetails] = useState({birth_date:'',gender:''});
  const [setupGender,setSetupGender]=useState(''); const [setupLanguage,setSetupLanguage]=useState('');
  const [tourStep,setTourStep]=useState(-1); const [tourTab,setTourTab]=useState(''); const [ownLiveHistory,setOwnLiveHistory]=useState([]);
  const [pendingPhone,setPendingPhone] = useState(''), [phoneOtp,setPhoneOtp] = useState('');
  const [reelIndex,setReelIndex] = useState(0);
  const [walletSummary,setWalletSummary] = useState(null), [walletHistory,setWalletHistory] = useState([]), [withdrawAmount,setWithdrawAmount] = useState('100000'), [walletLoading,setWalletLoading] = useState(false);
  const [adUsage,setAdUsage] = useState({completed_ads:0,extra_swipes:0,message_requests:0,profile_boosts:0}), [adLoading,setAdLoading] = useState(false);
  const [messageRequests,setMessageRequests] = useState([]), [requestTarget,setRequestTarget] = useState(null), [requestText,setRequestText] = useState('');
  const [liveSchedules,setLiveSchedules] = useState([]), [liveTitle,setLiveTitle] = useState(''), [liveVisibility,setLiveVisibility] = useState('public'), [liveDate,setLiveDate] = useState(''), [liveEntryPrice,setLiveEntryPrice] = useState('100');
  const [giftCatalog,setGiftCatalog] = useState([]), [giftRoom,setGiftRoom] = useState(null), [giftAnimation,setGiftAnimation] = useState(null), [giftSending,setGiftSending] = useState(false);
  const [callSessions,setCallSessions] = useState([]), [activeCall,setActiveCall] = useState(null), [callMedia,setCallMedia] = useState(null), [joiningCallId,setJoiningCallId] = useState(null);
  const [liveSession,setLiveSession] = useState(null), [liveGuestRequests,setLiveGuestRequests] = useState([]), [liveInvitations,setLiveInvitations] = useState([]), [inviteUserId,setInviteUserId] = useState('');
  const [subscriptionTarget,setSubscriptionTarget] = useState(null), [subscriptionPlans,setSubscriptionPlans] = useState([]), [subscriptionPeriod,setSubscriptionPeriod] = useState('monthly');
  const fileRef = useRef(null), reelRef = useRef(null);

  const notify = m => { setToast(m); window.setTimeout(()=>setToast(''),3000); };
  const fail = e => { setError(e?.message || String(e)); setBusy(false); };
  useEffect(()=>{
    const userId=session?.user?.id;
    if(!userId)return;
    const channel=supabase.channel('global-user-notifications-'+userId)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'user_notifications',filter:'user_id=eq.'+userId},payload=>{
        const n=payload.new||{};
        notify((n.title||'TUNILOV notification')+(n.body?': '+n.body:''));
      }).subscribe();
    return()=>{void supabase.removeChannel(channel);};
  },[session?.user?.id]);

  useEffect(()=>{ document.documentElement.dataset.theme=theme; localStorage.setItem('tunilov-theme',theme); },[theme]);
  useEffect(()=>{
    if(!Capacitor.isNativePlatform() || Capacitor.getPlatform()!=='android') return;
    let disposed=false, listener;
    const check=async()=>{
      try{
        if(!Number.isSafeInteger(BUILD_NUMBER)||BUILD_NUMBER<=0) return;
        const response=await fetch('https://api.github.com/repos/adamhajkhlil/tunilov/releases?per_page=20',{cache:'no-store'});
        if(!response.ok) throw new Error('Update service unavailable (HTTP '+response.status+').');
        const releases=await response.json();
        const candidates=(releases||[]).map(r=>({r,build:Number((r.tag_name||'').replace('tunilov-android-',''))})).filter(x=>Number.isSafeInteger(x.build)&&x.build>BUILD_NUMBER);
        candidates.sort((a,b)=>b.build-a.build);
        const latest=candidates.find(x=>(x.r.assets||[]).some(a=>a.name==='TUNILOV.apk'));
        if(!disposed && latest){
          const asset=latest.r.assets.find(a=>a.name==='TUNILOV.apk');
          if(asset?.browser_download_url?.startsWith('https://github.com/')) setUpdateRelease({build:latest.build,downloadUrl:asset.browser_download_url});
        }
      }catch(e){console.warn('TUNILOV update check failed; app startup continues.',e);}
    };
    void check();
    NativeApp.addListener('appStateChange',({isActive})=>{if(isActive&&!disposed)void check();}).then(l=>{if(disposed)void l.remove();else listener=l;}).catch(e=>console.warn('Update listener unavailable',e));
    return()=>{disposed=true;if(listener)void listener.remove();};
  },[]);
  async function downloadUpdate(){
    if(!updateRelease||downloadingUpdate||updateReady)return;
    setUpdateError('');setInstallPermissionNeeded(false);setDownloadingUpdate(true);setUpdateProgress(0);
    try{
      await ApkUpdater.download(updateRelease.downloadUrl,{onDownloadProgress:({progress})=>setUpdateProgress(Math.max(0,Math.min(100,Math.round(progress))))});
      setUpdateProgress(100);setUpdateReady(true);
    }catch(e){setUpdateError(e?.message||'The update could not be downloaded. Please try again.');}
    finally{setDownloadingUpdate(false);}
  }
  async function installUpdate(){
    if(!updateReady)return;
    setUpdateError('');setInstallPermissionNeeded(false);
    try{
      const allowed=await ApkUpdater.canRequestPackageInstalls();
      if(!allowed){setInstallPermissionNeeded(true);await ApkUpdater.openInstallSetting();return;}
      await ApkUpdater.install();
    }catch(e){setUpdateError(e?.message||'Android could not start the installer. Please try again.');}
  }

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(session?.user) loadAccount(session.user.id);
    else { setProfile(null); setPeople([]); setLinks([]); setPosts([]); setReels([]); }
  },[session?.user?.id,session?.user?.updated_at]);
  async function loadAccount(uid) {
    const {data:accountStatus,error:statusError}=await supabase.rpc('get_my_account_status');
    const status=Array.isArray(accountStatus)?accountStatus[0]:accountStatus;
    if(!statusError&&status?.is_suspended){notify('This account is currently suspended. '+(status.suspension_reason||'Contact TUNILOV support for help.'));await supabase.auth.signOut();return;}
    let [{data:p},{data:l},{data:pr},{data:u},{data:po},{data:re},{data:pd}] = await Promise.all([
      supabase.from('profiles').select('id,username,display_name,bio,city,gender,avatar_url,relationship_intents,languages,interests,occupation,education,hometown,relationship_status,children,smoking,drinking,exercise,pets,zodiac_sign,looking_for,communication_style,weekend_style,favorite_topics').eq('id',uid).maybeSingle(),
      supabase.from('profile_links').select('*').eq('user_id',uid),
      supabase.from('user_preferences').select('*').eq('user_id',uid).maybeSingle(),
      supabase.from('daily_swipe_usage').select('*').eq('user_id',uid).eq('usage_date',new Date().toISOString().slice(0,10)).maybeSingle(),
      supabase.from('posts').select('*,profiles(display_name,avatar_url)').order('created_at',{ascending:false}).limit(30),
      supabase.from('reels').select('*,profiles(display_name,avatar_url)').order('created_at',{ascending:false}).limit(40),
      supabase.from('private_profile_details').select('*').eq('user_id',uid).maybeSingle()
    ]);
    const metadata=session?.user?.user_metadata||{};
    const providerName=metadata.full_name||metadata.name||metadata.display_name||null;
    const providerAvatar=metadata.avatar_url||metadata.picture||metadata.photo_url||null;
    if(!p){
      const {data:created}=await supabase.from('profiles').upsert({id:uid,display_name:providerName||session?.user?.email?.split('@')[0]||null,avatar_url:providerAvatar},{onConflict:'id'}).select('id,username,display_name,bio,city,avatar_url,relationship_intents,languages,interests').single();
      p=created;
    }else if((!p.display_name&&providerName)||(!p.avatar_url&&providerAvatar)){
      const {data:updated}=await supabase.from('profiles').update({display_name:p.display_name||providerName,avatar_url:p.avatar_url||providerAvatar}).eq('id',uid).select('id,username,display_name,bio,city,avatar_url,relationship_intents,languages,interests').single();
      p=updated||p;
    }
    setProfile(p); setProfileForm(p||{}); setLinks(l||[]); if(pr)setPrefs(pr); setPrivateDetails(pd?{birth_date:pd.birth_date||'',gender:pd.gender||p?.gender||''}:{birth_date:'',gender:p?.gender||''}); setSetupGender(p?.gender||''); setSetupLanguage((p?.languages||[])[0]||'');
    setUsage(u||{regular_swipes:0,superlikes:0}); setPosts(po||[]); setReels(re||[]);
    const [{data:matches},{data:blockRows, error:blockError}]=await Promise.all([
      supabase.from('profiles').select('id,display_name,city,bio,gender,avatar_url,relationship_intents,languages,interests,occupation,education,hometown,relationship_status,children,smoking,drinking,exercise,pets,zodiac_sign,looking_for,communication_style,weekend_style,favorite_topics').neq('id',uid).limit(80),
      supabase.from('user_blocks').select('blocker_id,blocked_user_id').or('blocker_id.eq.'+uid+',blocked_user_id.eq.'+uid)
    ]);
    const blocked=new Set((blockRows||[]).map(row=>row.blocker_id===uid?row.blocked_user_id:row.blocker_id));
    if(!blockError){
      const ids=[...blocked];setBlockedUserIds(ids);
      if(ids.length){const {data:profiles}=await supabase.from('profiles').select('id,display_name,username').in('id',ids);setBlockedProfiles(profiles||[]);}
      else setBlockedProfiles([]);
    }
    setPeople((matches||[]).filter(person=>!blocked.has(person.id)));
    const {data:cs}=await supabase.from('conversation_members').select('conversation_id,conversations(id,created_at)').eq('user_id',uid);
    setConversations(cs||[]);
  }
  async function signIn() {
    setBusy(true); setError('');
    try {
      if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
        if (!GOOGLE_WEB_CLIENT_ID) {
          throw new Error('Google sign-in in this Android build needs the Google Web Client ID. Add the VITE_GOOGLE_WEB_CLIENT_ID GitHub Actions secret, then rebuild.');
        }
        if (!googleNativeLoginInitialized) {
          await SocialLogin.initialize({
            google: {
              webClientId: GOOGLE_WEB_CLIENT_ID,
              mode: 'online',
              skipAuthOnlyAuthorizationAfterSignIn: true
            }
          });
          googleNativeLoginInitialized = true;
        }
        const { result } = await SocialLogin.login({ provider: 'google', options: {} });
        if (!result?.idToken) throw new Error('Google did not return an ID token. Please try again.');
        const { error: authError } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: result.idToken
        });
        if (authError) throw authError;
      } else {
        const redirectTo = window.location.origin + window.location.pathname;
        const { data: authData, error: authError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, scopes: 'openid email profile', skipBrowserRedirect: true }
        });
        if (authError) throw authError;
        if (!authData?.url) throw new Error('Google sign-in did not return a redirect URL. Check the Supabase Google provider and allowed redirect URLs.');
        window.location.assign(authData.url);
      }
    } catch (e) {
      const message = String(e?.message || e || '');
      if (/cancel|user_cancelled|activity.*cancel/i.test(message)) {
        setError('Google sign-in closed before it finished. If you did not cancel it, check that Google Cloud has an Android OAuth client for com.tunilov.app with this APK signing SHA-1: 1D:94:97:33:91:C4:7A:AB:79:5D:1A:69:33:F9:D1:31:64:A6:CA:84. If your OAuth consent screen is in Testing, add your Google account as a test user.');
      } else {
        fail(e);
      }
    } finally {
      setBusy(false);
    }
  }
  async function sendEmailCode(e) {
    e?.preventDefault(); setBusy(true); setError('');
    const {error:e2}=await supabase.auth.signInWithOtp({email});
    if(e2)fail(e2); else {setAuthMode('email-code');notify('Check your email for the sign-in code.');setBusy(false);}
  }
  async function verifyEmailCode(e) {
    e?.preventDefault(); setBusy(true);
    const {error:e2}=await supabase.auth.verifyOtp({email,token:otp,type:'email'});
    if(e2)fail(e2); else {setBusy(false);setAuthMode('welcome');}
  }
  async function sendPhoneCode(e) {
    e?.preventDefault(); setBusy(true); setError('');
    const {error:e2}=await supabase.auth.signInWithOtp({phone});
    if(e2)fail(e2); else {setAuthMode('phone-code');notify('Verification code sent by the configured phone provider.');setBusy(false);}
  }
  async function verifyPhoneCode(e) {
    e?.preventDefault(); setBusy(true);
    const {error:e2}=await supabase.auth.verifyOtp({phone,token:otp,type:'sms'});
    if(e2)fail(e2); else {setBusy(false);setAuthMode('welcome');}
  }
  async function saveProfile() {
    if(!session)return;
    setBusy(true);
    const payload={display_name:profileForm.display_name||null,username:profileForm.username||null,bio:profileForm.bio||null,city:profileForm.city||null,gender:profileForm.gender||profile?.gender||null,languages:profileForm.languages||profile?.languages||[],relationship_intents:profileForm.relationship_intents||[],occupation:profileForm.occupation||null,education:profileForm.education||null,hometown:profileForm.hometown||null,relationship_status:profileForm.relationship_status||null,children:profileForm.children||null,smoking:profileForm.smoking||null,drinking:profileForm.drinking||null,exercise:profileForm.exercise||null,pets:profileForm.pets||null,zodiac_sign:profileForm.zodiac_sign||null,looking_for:profileForm.looking_for||null,communication_style:profileForm.communication_style||null,weekend_style:profileForm.weekend_style||null,favorite_topics:profileForm.favorite_topics||[]};
    const {data,error:e}=await supabase.from('profiles').update(payload).eq('id',session.user.id).select('id,username,display_name,bio,city,gender,avatar_url,relationship_intents,languages,interests,occupation,education,hometown,relationship_status,children,smoking,drinking,exercise,pets,zodiac_sign,looking_for,communication_style,weekend_style,favorite_topics').single();
    if(e)fail(e); else {setProfile({...profile,...data});setProfileEdit(false);setBusy(false);notify('Profile saved.');}
  }
  async function savePreferences() {
    const {ethnicity_preferences,min_height_cm,max_height_cm,...safePrefs}=prefs; const {error:e}=await supabase.from('user_preferences').upsert({...safePrefs,user_id:session.user.id});
    if(e)fail(e); else {setIntentPick(prefs.intents||intentPick);setFilterOpen(false);notify('Match preferences saved.');}
  }
  async function swipe(direction) {
    const target=filteredPeople[cursor]; if(!target)return;
    if(!session){notify('Sign in to start matching.');return;}
    if(direction==='superlike'&&usage.superlikes>=1){notify('Your free Super Like is used for today.');return;}
    const {data,error:e}=await supabase.rpc('record_swipe',{p_target_id:target.id,p_direction:direction});
    if(e){notify(e.message);return;}
    setUsage(u=>({...u,regular_swipes:u.regular_swipes+(direction==='superlike'?0:1),superlikes:u.superlikes+(direction==='superlike'?1:0)}));
    if(direction!=='superlike')void loadAdUsage();
    if(data?.match_id)notify('It’s a match! You both liked each other.');
    setCursor(c=>c+1);
  }
  async function uploadMedia() {
    if(!media||!session)return;
    setBusy(true);
    const ext=media.name.split('.').pop()||'jpg', bucket=mediaType==='reel'?'reels':'posts';
    const path=session.user.id+'/'+crypto.randomUUID()+'.'+ext;
    const {error:e}=await supabase.storage.from(bucket).upload(path,media,{upsert:false,contentType:media.type});
    if(e){fail(e);return;}
    const {data:{publicUrl}}=supabase.storage.from(bucket).getPublicUrl(path);
    const table=mediaType==='reel'?'reels':'posts';
    const payload=mediaType==='reel'?{user_id:session.user.id,video_url:publicUrl,caption}:{user_id:session.user.id,media_url:publicUrl,media_type:media.type.startsWith('video')?'video':'image',caption};
    const {error:e2}=await supabase.from(table).insert(payload);
    if(e2)fail(e2);else{setBusy(false);setComposer(false);setCaption('');setMedia(null);await loadAccount(session.user.id);notify(mediaType==='reel'?'Reel published.':'Post published.');}
  }
  async function addSocialLink() {
    if(!newLink.account_value.trim())return;
    if(newLink.kind==='phone'){
      const {error:e}=await supabase.auth.updateUser({phone:newLink.account_value.trim()});
      if(e)notify(e.message);else{setPendingPhone(newLink.account_value.trim());notify('Phone verification code sent.');}
      return;
    }
    const {error:e}=await supabase.from('profile_links').upsert({user_id:session.user.id,kind:newLink.kind,account_value:newLink.account_value.trim(),visible:false,verified:false},{onConflict:'user_id,kind'});
    if(e)notify(e.message);else{const {data}=await supabase.from('profile_links').select('*').eq('user_id',session.user.id);setLinks(data||[]);setNewLink({...newLink,account_value:''});notify('Social account saved privately. You can choose its profile visibility.');}
  }
  async function verifyProfilePhone(e){
    e?.preventDefault();
    const {error:e1}=await supabase.auth.verifyOtp({phone:pendingPhone,token:phoneOtp,type:'phone_change'});
    if(e1){notify(e1.message);return;}
    const {error:e2}=await supabase.from('profile_links').upsert({user_id:session.user.id,kind:'phone',account_value:pendingPhone,verified:true,visible:false},{onConflict:'user_id,kind'});
    if(e2)notify(e2.message);else{const {data}=await supabase.from('profile_links').select('*').eq('user_id',session.user.id);setLinks(data||[]);setPendingPhone('');setPhoneOtp('');setNewLink({kind:'instagram',account_value:''});notify('Phone verified and saved privately.');}
  }
  async function savePrivateDetails(){
    if(!privateDetails.gender||!profile?.languages?.length){notify('Choose your gender and at least one language first.');return;}
    const payload={birth_date:privateDetails.birth_date||null,gender:privateDetails.gender,user_id:session.user.id};
    const [{error:e},{data:p,error:pe}]=await Promise.all([supabase.from('private_profile_details').upsert(payload),supabase.from('profiles').update({gender:privateDetails.gender}).eq('id',session.user.id).select('id,gender').single()]);
    if(e||pe)notify((e||pe).message);else{setProfile(x=>({...x,...p}));notify('Profile details saved.');}
  }
  async function completeProfileSetup(){
    if(!setupGender||!setupLanguage){notify('Choose your gender and language to continue.');return;}
    setBusy(true);
    const [{error:e1},{error:e2}]=await Promise.all([
      supabase.from('profiles').update({gender:setupGender,languages:[setupLanguage]}).eq('id',session.user.id),
      supabase.from('private_profile_details').upsert({user_id:session.user.id,gender:setupGender})
    ]);
    setBusy(false);
    if(e1||e2){notify((e1||e2).message);return;}
    setProfile(p=>({...p,gender:setupGender,languages:[setupLanguage]}));setProfileForm(p=>({...p,gender:setupGender,languages:[setupLanguage]}));setPrivateDetails(p=>({...p,gender:setupGender}));
  }
  async function toggleLink(link) {
    const {error:e}=await supabase.from('profile_links').update({visible:!link.visible}).eq('id',link.id);
    if(e)notify(e.message);else setLinks(a=>a.map(x=>x.id===link.id?{...x,visible:!x.visible}:x));
  }
  async function linkIdentity(provider) {
    const {error:e}=await supabase.auth.linkIdentity({provider,options:{redirectTo:window.location.origin}});
    if(e)notify(e.message);else notify('Continue in the provider window to link this sign-in method.');
  }
  async function blockUser(person){
    if(!person?.id||!window.confirm('Block '+(person.display_name||'this member')+'? They will no longer appear in discovery or be able to match, message or call you.'))return;
    const {error:e}=await supabase.rpc('block_user',{p_blocked_user_id:person.id});
    if(e){notify(e.message);return;}
    setBlockedUserIds(ids=>ids.includes(person.id)?ids:[...ids,person.id]);
    setPeople(rows=>rows.filter(row=>row.id!==person.id));
    setCursor(0);notify('Member blocked.');
  }
  async function unblockUser(person){
    const {error:e}=await supabase.rpc('unblock_user',{p_blocked_user_id:person.id});
    if(e){notify(e.message);return;}
    notify('Member unblocked.');await loadAccount(session.user.id);
  }
  async function reportUser(person){
    if(!person?.id)return;
    const details=window.prompt('Tell our moderators why you are reporting this profile (optional):','');
    if(details===null)return;
    const {error:e}=await supabase.rpc('submit_moderation_report',{p_reported_user_id:person.id,p_content_type:'profile',p_content_id:person.id,p_reason:'other',p_details:details.trim()||null});
    if(e){notify(e.message);return;}
    notify('Report submitted to the moderation team.');
  }
  async function createChat(person) {
    if(!session){notify('Sign in to message people.');return;}
    const {data:existing}=await supabase.from('matches').select('id').or('and(user_a.eq.'+session.user.id+',user_b.eq.'+person.id+'),and(user_a.eq.'+person.id+',user_b.eq.'+session.user.id+')').maybeSingle();
    if(!existing){notify('You can message after you match.');return;}
    const {data:conversationId,error:e}=await supabase.rpc('create_conversation',{p_other_user:person.id});
    if(e){notify(e.message);return;}
    setChatUser({id:person.id,display_name:person.display_name,conversation_id:conversationId}); setTab('messages');
  }
  async function loadMessages(conversationId) {
    const {data}=await supabase.from('messages').select('*').eq('conversation_id',conversationId).order('created_at');
    setMessages(data||[]);
    const channel=supabase.channel('chat-'+conversationId).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+conversationId},payload=>setMessages(m=>[...m,payload.new])).subscribe();
    return ()=>supabase.removeChannel(channel);
  }
  async function loadAdUsage(){
    if(!session?.user?.id)return;
    const {data,error:e}=await supabase.from('daily_ad_unlock_usage').select('completed_ads,extra_swipes,message_requests,profile_boosts').eq('user_id',session.user.id).eq('usage_date',new Date().toISOString().slice(0,10)).maybeSingle();
    if(!e)setAdUsage(data||{completed_ads:0,extra_swipes:0,message_requests:0,profile_boosts:0});
  }
  async function watchRewardedAd(rewardType){
    if(!session?.user?.id||adLoading)return;
    if(!Capacitor.isNativePlatform()||Capacitor.getPlatform()!=='android'){notify('Rewarded ads are available in the Android app.');return;}
    if(adUsage.completed_ads>=MAX_DAILY_REWARDED_ADS){notify('You have reached today’s limit of 10 rewarded ads.');return;}
    setAdLoading(true);
    const {data:sessionId,error:sessionError}=await supabase.rpc('create_ad_reward_session',{p_reward_type:rewardType});
    if(sessionError){setAdLoading(false);notify(sessionError.message);return;}
    try{
      const {AdMob,AdmobConsentStatus}=await import('@capacitor-community/admob');
      if(!admobInitPromise){admobInitPromise=(async()=>{let consent=await AdMob.requestConsentInfo();if(consent.isConsentFormAvailable&&consent.status===AdmobConsentStatus.REQUIRED)await AdMob.showConsentForm();await AdMob.initialize();})();}
      await admobInitPromise;
      await AdMob.prepareRewardVideoAd({adId:ADMOB_REWARDED_AD_UNIT_IDS[rewardType],isTesting:ADMOB_TEST_MODE,immersiveMode:true,ssv:{userId:session.user.id,customData:sessionId}});
      await AdMob.showRewardVideoAd();
      if(ADMOB_TEST_MODE){notify('Test ad displayed. Test ads do not issue server-verified rewards.');setAdLoading(false);return;}
      notify('Ad completed. Waiting for Google’s server verification…');
      const before=adUsage.completed_ads; const beforeReward=Number(adUsage[rewardType==='extra_swipe'?'extra_swipes':rewardType==='message_request'?'message_requests':'profile_boosts']||0);
      for(let i=0;i<20;i++){
        await new Promise(resolve=>window.setTimeout(resolve,1500));
        const {data}=await supabase.from('daily_ad_unlock_usage').select('completed_ads,extra_swipes,message_requests').eq('user_id',session.user.id).eq('usage_date',new Date().toISOString().slice(0,10)).maybeSingle();
        const rewardColumn=rewardType==='extra_swipe'?'extra_swipes':rewardType==='message_request'?'message_requests':'profile_boosts';
        if(data&&data.completed_ads>before&&Number(data[rewardColumn]||0)>beforeReward){
          setAdUsage(data);
          if(rewardType==='profile_boost'){await loadAccount(session.user.id);notify('Profile visibility boosted for 30 minutes!');}
          else notify(rewardType==='extra_swipe'?'Extra swipe unlocked!':'Message request unlocked!');
          setAdLoading(false);return;
        }
      }
      await loadAdUsage();notify('Google verification is still pending. Your reward will unlock when the server confirms it.');
    }catch(e){notify(e?.message||'Unable to show the rewarded ad.');}
    setAdLoading(false);
  }
  async function loadCalls(){
    if(!session?.user?.id)return;
    const uid=session.user.id;
    const {data,error:e}=await supabase.from('call_sessions').select('*').or('caller_id.eq.'+uid+',recipient_id.eq.'+uid).in('status',['ringing','accepted']).order('created_at',{ascending:false}).limit(10);
    if(!e)setCallSessions(data||[]);
  }
  async function joinFreeCall(call){
    if(activeCall?.id===call.id||joiningCallId===call.id)return;
    setJoiningCallId(call.id);
    const {data,error:e}=await supabase.functions.invoke('livekit-token',{body:{kind:'call',callId:call.id}});
    if(e||data?.error){notify('LiveKit is not connected yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET in Supabase Edge Function secrets.');await supabase.rpc('end_free_call',{p_call_id:call.id});setJoiningCallId(null);await loadCalls();return;}
    setActiveCall(call);setCallMedia(data);setJoiningCallId(null);setMessagesSection('calls');setTab('messages');
  }
  async function requestFreeCall(person,type){
    const {error:e}=await supabase.rpc('request_free_call',{p_recipient_id:person.id,p_call_type:type});
    if(e){notify(e.message);return;}
    notify('Free '+type+' call request sent.');setMessagesSection('calls');setTab('messages');await loadCalls();
  }
  async function respondFreeCall(call,accept){
    const {error:e}=await supabase.rpc('respond_to_free_call',{p_call_id:call.id,p_accept:accept});
    if(e){notify(e.message);return;}
    if(accept)await joinFreeCall(call);else await loadCalls();
  }
  async function endFreeCall(){
    if(!activeCall)return;
    await supabase.rpc('end_free_call',{p_call_id:activeCall.id});
    setActiveCall(null);setCallMedia(null);setJoiningCallId(null);await loadCalls();
  }
  async function loadMessageRequests(){
    if(!session?.user?.id)return;
    const {data,error:e}=await supabase.from('message_requests').select('id,sender_id,recipient_id,body,status,created_at,conversation_id').or('sender_id.eq.'+session.user.id+',recipient_id.eq.'+session.user.id).order('created_at',{ascending:false}).limit(30);
    if(!e)setMessageRequests(data||[]);
  }
  async function createMessageRequest(e){
    e?.preventDefault();
    if(!requestTarget||!requestText.trim())return;
    if(adUsage.message_requests<1){notify('Watch a rewarded ad to unlock one message request.');return;}
    const {error:e1}=await supabase.rpc('create_message_request',{p_recipient_id:requestTarget.id,p_body:requestText.trim()});
    if(e1){notify(e1.message);return;}
    setRequestText('');setRequestTarget(null);notify('Message request sent.');await loadAdUsage();await loadMessageRequests();
  }
  async function respondToMessageRequest(request,accept){
    const {data,error:e}=await supabase.rpc('respond_to_message_request',{p_request_id:request.id,p_accept:accept});
    if(e){notify(e.message);return;}
    await loadMessageRequests();
    if(accept&&data){const person=people.find(p=>p.id===request.sender_id)||{id:request.sender_id,display_name:'TUNILOV member'};setChatUser({...person,conversation_id:data});const {data:rows}=await supabase.from('messages').select('*').eq('conversation_id',data).order('created_at');setMessages(rows||[]);}
    else notify('Message request declined.');
  }
  async function sendMessage() {
    if(!messageText.trim()||!chatUser)return;
    const {error:e}=await supabase.from('messages').insert({conversation_id:chatUser.conversation_id,sender_id:session.user.id,body:messageText.trim()});
    if(e)notify(e.message);else setMessageText('');
  }
  async function loadWallet(){
    if(!session?.user?.id)return;
    setWalletLoading(true);
    const [{data:balance,error:balanceError},{data:history},{data:withdrawals}] = await Promise.all([
      supabase.rpc('get_wallet_balance'),
      supabase.from('wallet_ledger').select('id,event_type,purchased_delta,earned_delta,created_at').order('created_at',{ascending:false}).limit(10),
      supabase.from('creator_withdrawals').select('id,amount_credits,status,created_at').order('created_at',{ascending:false}).limit(5)
    ]);
    if(balanceError)notify(balanceError.message); else setWalletSummary(Array.isArray(balance)?balance[0]:balance);
    const rows=[...(history||[]),...(withdrawals||[]).map(w=>({...w,event_type:'withdrawal_request',earned_delta:-Number(w.amount_credits),purchased_delta:0}))];
    setWalletHistory(rows.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,12));
    setWalletLoading(false);
  }
  async function requestWithdrawal(){
    const amount=Number(withdrawAmount);
    if(!Number.isSafeInteger(amount)||amount<100000){notify('Minimum withdrawal is 100,000 earned T Coins (100 TND).');return;}
    const {error:e}=await supabase.rpc('request_creator_withdrawal',{p_amount:amount});
    if(e){notify(e.message);return;}
    notify('Request saved. Payout is pending provider setup.');
    await loadWallet();
  }
  const giftEmoji={kitsune:'🦊',centaur:'🐎',pegasus:'🪽',phoenix:'🔥',griffin:'🦅',minotaur:'🐂',kraken:'🐙',hydra:'🐉',unicorn:'🦄',dragon:'🐲'};
  const giftArt=(id)=><i className={'mythical-art art-'+id} style={{backgroundImage:'url('+import.meta.env.BASE_URL+'gifts/tunilov-mythical-gifts-5x2.webp)'}}/>;
  async function sendLiveGift(roomId,gift){
    if(giftSending)return;setGiftSending(true);
    const {error:e}=await supabase.rpc('send_live_gift',{p_room_id:roomId,p_gift_id:gift.id,p_quantity:1,p_idempotency_key:crypto.randomUUID()});
    setGiftSending(false);
    if(e){notify(e.message);return;}
    setGiftAnimation({id:gift.id,name:gift.name,emoji:giftEmoji[gift.id]||'✨'});
    window.setTimeout(()=>setGiftAnimation(null),3600);
    setGiftRoom(null);notify(gift.name+' sent! Creator earnings were credited.');
  }
  async function loadLiveRooms(){
    if(!session?.user?.id)return;
    const {data:rooms}=await supabase.rpc('get_discoverable_live_rooms').order('scheduled_at',{ascending:true}).limit(30);
    const list=rooms||[];setLiveSchedules(list);
    const {data:invites}=await supabase.from('live_room_guests').select('id,room_id,user_id,status').eq('user_id',session.user.id).eq('status','invited');setLiveInvitations(invites||[]);
    const hostRooms=list.filter(r=>r.host_id===session.user.id&&r.status==='live').map(r=>r.id);
    if(hostRooms.length){const {data:requests}=await supabase.from('live_room_guests').select('id,room_id,user_id,status').in('room_id',hostRooms).eq('status','requested');setLiveGuestRequests(requests||[]);}else setLiveGuestRequests([]);
  }
  async function joinLiveRoom(room){
    if(activeCall){notify('End your current call before joining a Live room.');return;}
    if(room.host_id!==session.user.id&&room.visibility==='private'&&Number(room.entry_price_credits||0)>0){const {error:paymentError}=await supabase.rpc('join_paid_live_room',{p_room_id:room.id,p_idempotency_key:crypto.randomUUID()});if(paymentError){notify(paymentError.message);return;}}
    const {data,error:e}=await supabase.functions.invoke('livekit-token',{body:{kind:'live',roomId:room.id}});
    if(e||data?.error){notify('LiveKit is not connected yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET in Supabase Edge Function secrets.');return;}
    const updated={...room,status:room.host_id===session.user.id?'live':room.status};
    setLiveSchedules(rows=>rows.map(r=>r.id===room.id?updated:r));
    setLiveSession({room:updated,media:data,isHost:room.host_id===session.user.id});
  }
  async function leaveLiveRoom(){
    if(liveSession?.room?.id)await supabase.rpc('record_live_participant_leave_for_me',{p_room_id:liveSession.room.id});
    if(liveSession?.isHost)await supabase.rpc('set_live_room_status',{p_room_id:liveSession.room.id,p_status:'ended'});
    setLiveSession(null);await loadLiveRooms();
  }
  async function requestLiveGuest(roomId){
    const {error:e}=await supabase.rpc('request_live_guest',{p_room_id:roomId});
    if(e)notify(e.message);else notify('Your request to join the Live was sent.');
  }
  async function inviteLiveGuest(roomId){
    if(!inviteUserId){notify('Choose a member to invite.');return;}
    const {error:e}=await supabase.rpc('invite_live_guest',{p_room_id:roomId,p_user_id:inviteUserId});
    if(e)notify(e.message);else{notify('Live invitation sent.');setInviteUserId('');await loadLiveRooms();}
  }
  async function respondLiveGuest(roomId,userId,accept){
    const {error:e}=await supabase.rpc('respond_live_guest_request',{p_room_id:roomId,p_user_id:userId,p_accept:accept});
    if(e)notify(e.message);else{notify(accept?'Guest approved.':'Guest request declined.');await loadLiveRooms();}
  }
  async function respondLiveInvite(roomId,accept){
    const {error:e}=await supabase.rpc('respond_live_invitation',{p_room_id:roomId,p_accept:accept});
    if(e)notify(e.message);else{notify(accept?'Live invitation accepted.':'Invitation declined.');await loadLiveRooms();}
  }
  async function subscribeToCreator(planId){
    if(!subscriptionTarget)return;
    const {error:e}=await supabase.rpc('subscribe_to_creator',{p_creator_id:subscriptionTarget.id,p_plan_id:planId,p_billing_period:subscriptionPeriod,p_idempotency_key:crypto.randomUUID()});
    if(e){notify(e.message);return;}
    notify('Creator subscription activated.');setSubscriptionTarget(null);await loadWallet();
  }
  async function createLiveSchedule(e){
    e?.preventDefault();
    if(!liveTitle.trim()||!liveDate){notify('Add a title and date/time.');return;}
    const entryPrice=liveVisibility==='private'?Number(liveEntryPrice||0):0;
    if(liveVisibility==='private'&&(!Number.isSafeInteger(entryPrice)||entryPrice<=0)){notify('Set a positive Tuni Coin entry price for private Live.');return;}
    const {error:e1}=await supabase.rpc('create_live_room',{p_title:liveTitle.trim(),p_visibility:liveVisibility,p_description:null,p_scheduled_at:new Date(liveDate).toISOString(),p_entry_price_credits:entryPrice});
    if(e1){notify(e1.message);return;}
    setLiveTitle('');setLiveDate('');notify('Event scheduled. Streaming provider setup is required before broadcasting.');
    await loadLiveRooms();
  }
  useEffect(()=>{if(session?.user?.id)void loadAdUsage();},[session?.user?.id]);
  useEffect(()=>{if(session?.user?.id){void loadCalls();const channel=supabase.channel('tunilov-call-sessions').on('postgres_changes',{event:'*',schema:'public',table:'call_sessions'},payload=>{void loadCalls();if(payload.new?.status==='ringing'&&payload.new?.recipient_id===session.user.id)notify('Incoming '+payload.new.call_type+' call.');if(payload.new?.status==='accepted'&&payload.new?.caller_id===session.user.id)void joinFreeCall(payload.new);if(payload.new?.status==='ended')setActiveCall(current=>{if(current?.id===payload.new.id){setCallMedia(null);notify('Call ended.');return null;}return current;});}).subscribe();const timer=window.setInterval(()=>void loadCalls(),5000);return()=>{window.clearInterval(timer);supabase.removeChannel(channel);};}},[session?.user?.id]);
  useEffect(()=>{if(session?.user?.id&&tab==='messages')void loadMessageRequests();},[session?.user?.id,tab]);
  useEffect(()=>{if(session?.user?.id){const channel=supabase.channel('tunilov-message-requests').on('postgres_changes',{event:'INSERT',schema:'public',table:'message_requests'},payload=>{void loadMessageRequests();if(payload.new?.recipient_id===session.user.id)notify('You received a new message request.');}).subscribe();return()=>{supabase.removeChannel(channel);};}},[session?.user?.id]);
  useEffect(()=>{if(session?.user?.id&&(tab==='wallet'||!walletSummary))void loadWallet();},[session?.user?.id,tab]);
  useEffect(()=>{if(session?.user?.id&&tab==='profile')supabase.from('live_rooms').select('*').eq('host_id',session.user.id).order('created_at',{ascending:false}).limit(30).then(({data})=>setOwnLiveHistory(data||[]));},[session?.user?.id,tab]);
  useEffect(()=>{if(!session?.user?.id)return;const key='tunilov-tour-'+tab;if(localStorage.getItem(key)==='done')return;setTourTab(tab);setTourStep(0);},[session?.user?.id,tab]);
  useEffect(()=>{if(session?.user?.id&&tab==='live'){
    void loadLiveRooms();
    supabase.from('live_gift_catalog').select('id,name,credit_price,tier').eq('enabled',true).order('credit_price').then(({data})=>setGiftCatalog(data||[]));
    const giftNames={kitsune:'Kitsune',centaur:'Centaur',pegasus:'Pegasus',phoenix:'Phoenix',griffin:'Griffin',minotaur:'Minotaur',kraken:'Kraken',hydra:'Hydra',unicorn:'Unicorn',dragon:'Dragon'};
    const channel=supabase.channel('tunilov-live-gifts').on('postgres_changes',{event:'INSERT',schema:'public',table:'live_gift_events'},payload=>{setGiftAnimation({id:payload.new.gift_id,name:giftNames[payload.new.gift_id]||'Mythical gift',emoji:giftEmoji[payload.new.gift_id]||'✨'});window.setTimeout(()=>setGiftAnimation(null),3600);}).subscribe();
    const guestChannel=supabase.channel('tunilov-live-guests').on('postgres_changes',{event:'*',schema:'public',table:'live_room_guests'},()=>void loadLiveRooms()).subscribe();
    const roomChannel=supabase.channel('tunilov-live-rooms').on('postgres_changes',{event:'UPDATE',schema:'public',table:'live_rooms'},payload=>{void loadLiveRooms();if(payload.new?.status==='ended')setLiveSession(current=>{if(current?.room.id===payload.new.id){notify('The Live room has ended.');return null;}return current;});}).subscribe();
    return ()=>{supabase.removeChannel(channel);supabase.removeChannel(guestChannel);supabase.removeChannel(roomChannel);};
  }},[session?.user?.id,tab]);
  useEffect(()=>{if(session?.user?.id&&tab==='match')supabase.from('subscription_plans').select('id,name,weekly_price_credits,monthly_price_credits').eq('enabled',true).order('monthly_price_credits').then(({data})=>setSubscriptionPlans(data||[]));},[session?.user?.id,tab]);
  const filteredPeople=useMemo(()=>people.filter(p=>{const has=(f,v)=>!v?.length||v.includes(p[f]);const listHas=(f,v)=>!v?.length||(p[f]||[]).some(x=>v.includes(x));const q=topSearch.trim().toLowerCase();const textMatch=!q||[p.display_name,p.username,p.city,p.occupation,p.education,p.hometown].some(v=>String(v||'').toLowerCase().includes(q));return textMatch&&(!prefs.genders?.length||prefs.genders.includes(p.gender))&&(!intentPick.length||(p.relationship_intents||[]).some(x=>intentPick.includes(x)))&&has('relationship_status',prefs.relationship_statuses)&&has('children',prefs.children_preferences)&&has('smoking',prefs.smoking_preferences)&&has('drinking',prefs.drinking_preferences)&&has('education',prefs.education_preferences)&&has('occupation',prefs.occupation_preferences)&&has('exercise',prefs.exercise_preferences)&&has('pets',prefs.pets_preferences)&&has('communication_style',prefs.communication_styles)&&listHas('languages',prefs.languages)&&listHas('interests',prefs.interests);}),[people,intentPick,prefs,topSearch]);
  const topSearchResults=useMemo(()=>{const q=topSearch.trim().toLowerCase();return q?people.filter(p=>(p.display_name||'').toLowerCase().includes(q)||(p.username||'').toLowerCase().includes(q)||(p.city||'').toLowerCase().includes(q)||(p.occupation||'').toLowerCase().includes(q)).slice(0,6):[];},[people,topSearch]);
  const current=filteredPeople[cursor];
  const publicLinks=links.filter(l=>l.visible&&(l.kind!=='phone'||l.verified));
  const filteredReels=useMemo(()=>reels, [reels]);
  useEffect(()=>{ if(chatUser?.conversation_id){let cleanup;loadMessages(chatUser.conversation_id).then(c=>cleanup=c);return()=>cleanup?.();}},[chatUser?.conversation_id]);


  if(updateRelease && Capacitor.isNativePlatform() && Capacitor.getPlatform()==='android') return <div className="update-gate"><div className="update-card"><img className="brand-emblem update-emblem" src="./tunilov-logo-option3.webp" alt="TUNILOV emblem"/><span className="kicker">TUNILOV UPDATE</span><h1>A new version is ready.</h1><p>Installed build {BUILD_NUMBER}. New build {updateRelease.build}. Update now to keep using the latest TUNILOV.</p><div className="update-progress"><div className="update-progress-head"><b>{updateReady?'Update downloaded':downloadingUpdate?'Downloading TUNILOV':'Ready to update'}</b><strong>{updateReady?'100%':downloadingUpdate?updateProgress+'%':''}</strong></div><div className="progress-track"><span style={{width:(updateReady?100:updateProgress)+'%'}}/></div><small>{updateReady?'The APK is downloaded and ready. Android will ask you to confirm installation.':downloadingUpdate?'Keep TUNILOV open while the update downloads.':'Download the update securely inside TUNILOV.'}</small></div><button className="gold-btn full" onClick={()=>void(updateReady?installUpdate():downloadUpdate())} disabled={downloadingUpdate}>{downloadingUpdate?'Downloading…':updateReady?'Install update':'Download update'}</button>{installPermissionNeeded&&<p className="update-warning">Allow TUNILOV to install unknown apps in Android settings, then return and tap Install update.</p>}{updateError&&<p className="error-msg">{updateError}</p>}<small className="update-foot">Your existing app and data are kept. Only Android’s final installation confirmation opens outside the app.</small></div></div>;

  if(intro) return <div className="intro-screen"><div className="intro-orbit orbit-one"/><div className="intro-orbit orbit-two"/><div className="intro-brand"><img className="brand-emblem intro-mark" src="./tunilov-logo-option3.webp" alt="TUNILOV emblem"/><div>TUNI<span>LOV</span></div><small>FIND YOUR VIBE</small></div><div className="intro-line"/><button onClick={()=>{setIntro(false);sessionStorage.setItem('tunilov-intro','1')}}>Enter TUNILOV <ArrowRight size={17}/></button><div className="intro-caption">Find your vibe.</div></div>;

  if(!session) return <div className="auth-screen"><div className="auth-art"><div className="auth-glow"/><div className="auth-wordmark"><img className="brand-emblem" src="./tunilov-logo-option3.webp" alt=""/><span>TUNILOV</span></div><h1>Make every<br/><em>connection</em><br/>count.</h1><p>Discover people, share moments and find the kind of connection you’re looking for.</p><div className="auth-tags">{intents.slice(0,5).map(x=><span key={x}>{x}</span>)}</div></div><div className="auth-panel"><div className="auth-logo"><img className="brand-emblem" src="./tunilov-logo-option3.webp" alt=""/><span>TUNILOV</span></div><h2>{authMode==='welcome'?'Welcome to your vibe.':'Check your code'}</h2><p>{authMode==='welcome'?'Create your account or sign in to continue.':'Enter the one-time code we sent you.'}</p>
    {authMode==='welcome'&&<><button className="social-login" onClick={()=>signIn('google')} disabled={busy}><span>G</span> Continue with Google</button><p className="auth-note">Sign in or create your TUNILOV account securely with your Google account.</p></>}
    {(authMode==='email-code'||authMode==='phone-code')&&<form onSubmit={authMode==='email-code'?verifyEmailCode:verifyPhoneCode}><input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="6-digit verification code" inputMode="numeric" required/><button className="gold-btn" disabled={busy}>Verify and continue</button><button type="button" className="back-btn" onClick={()=>setAuthMode('welcome')}><ArrowLeft size={15}/> Back</button></form>}
    {error&&<div className="error-msg">{error}</div>}<small className="legal">By continuing, you agree to our Terms and Privacy Policy.</small></div></div>;

  const Sidebar=()=> <aside className="sidebar"><div className="side-brand"><div className="mini-mark"><img src="./tunilov-logo-option3.webp" alt="TUNILOV"/></div><span>TUNILOV</span></div><div className="side-label">YOUR SPACE</div>{nav.map(([id,label,Icon])=><button key={id} className={'nav-link '+(tab===id?'active':'')} onClick={()=>setTab(id)}><Icon size={19}/>{label}{id==='match'&&<i className="nav-dot"/>}</button>)}<div className="side-bottom"><button onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>} {theme==='dark'?'Light theme':'Dark theme'}</button><button onClick={()=>supabase.auth.signOut()}><LogOut size={18}/> Sign out</button><div className="side-user"><Avatar src={profile?.avatar_url} name={profile?.display_name}/><span><b>{profile?.display_name||'Your profile'}</b><small>@{profile?.username||'new-member'}</small></span></div></div></aside>;
  const Header=()=> <header className="topbar"><div className="mobile-brand"><span><img src="./tunilov-logo-option3.webp" alt="TUNILOV"/></span> TUNILOV</div><div className="top-search-wrap"><label className="top-search"><Search size={19}/><input value={topSearch} onChange={e=>setTopSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&topSearchResults[0])setTab('match');}} placeholder="Search people, interests, places…"/><button type="button" className="top-search-clear" aria-label="Clear search" title="Clear search" onClick={()=>setTopSearch('')}><X size={17}/></button></label>{topSearchResults.length>0&&<div className="top-search-results">{topSearchResults.map(p=><button key={p.id} onClick={()=>setTab('match')}><Avatar src={p.avatar_url} name={p.display_name}/><span><b>{p.display_name||'Member'}</b><small>{p.city||'Tunisia'} · {p.occupation||'TUNILOV member'}</small></span></button>)}</div>}</div><div className="top-actions"><button className="top-wallet" onClick={()=>setTab('wallet')}><WalletIcon size={16}/><b>{walletLoading?'…':Number(walletSummary?.total_spendable||0).toLocaleString()}</b><small>T Coins</small></button><button className="round-icon" title="Notifications" onClick={()=>{setTab('home');setOpenSocialNotifications(true);}}><Bell size={18}/></button><button className="round-icon" title="Notification settings" onClick={()=>{setTab('home');setOpenSocialPreferences(true);}}><Settings size={18}/></button><Avatar src={profile?.avatar_url} name={profile?.display_name} size="sm"/></div></header>;
  const Home=()=> <SocialHub supabase={supabase} userId={session.user.id} profile={profile} posts={posts} reels={reels} people={people} notify={notify} onCreatePost={()=>{setMediaType('image');setComposer(true);}} onOpenLive={room=>void joinLiveRoom(room)} forceNotifications={openSocialNotifications} onNotificationsShown={()=>setOpenSocialNotifications(false)} forcePreferences={openSocialPreferences} onPreferencesShown={()=>setOpenSocialPreferences(false)} onRefresh={()=>loadAccount(session.user.id)}/>;
  const Reels=()=> <div className="reels-page"><div className="reels-top"><b>REELS</b><button onClick={()=>{setMediaType('reel');setComposer(true)}}><Plus size={17}/> Create</button></div>{filteredReels.length? <div className="reel-stack" onTouchStart={e=>reelRef.current=e.touches[0].clientY} onTouchEnd={e=>{const d=reelRef.current-e.changedTouches[0].clientY;if(Math.abs(d)>50)setReelIndex(i=>Math.max(0,Math.min(filteredReels.length-1,i+(d>0?1:-1))))}}>{filteredReels.map((r,i)=><div className={'reel-frame '+(i===reelIndex?'shown':'')} key={r.id} style={{transform:'translateY('+((i-reelIndex)*100)+'%)'}}><video src={r.video_url} playsInline loop muted={i!==reelIndex} autoPlay={i===reelIndex} controls={i===reelIndex}/><div className="reel-overlay"><b>@{r.profiles?.display_name||'tunilov'}</b><p>{r.caption}</p></div><div className="reel-side"><button onClick={()=>notify('Like saved when social reactions are enabled.')}><Heart/></button><button onClick={()=>notify('Comments are coming soon.')}><MessageCircle/></button><button onClick={()=>notify('Share link copied soon.')}><Send/></button></div></div>)}</div>:<div className="empty-state reels-empty"><Clapperboard size={30}/><b>Your Reels feed starts here.</b><p>Vertical short videos from the TUNILOV community.</p><button className="gold-btn compact" onClick={()=>{setMediaType('reel');setComposer(true)}}><Plus size={16}/> Upload first Reel</button></div>}</div>;
  const Match=()=> <><div className="page-title"><div><span className="kicker">THE CONNECTION YOU’RE LOOKING FOR</span><h1>Meet your <em>match.</em></h1><p>Choose your intentions, set your filters and discover people.</p></div><button className="outline-btn" onClick={()=>setFilterOpen(true)}><SlidersHorizontal size={16}/> Filters</button></div><div className="quota-row"><span><Heart size={16}/> {Math.max(0,10-usage.regular_swipes)} free swipes left today</span><span><Star size={16}/> {Math.max(0,1-usage.superlikes)} Super Like left</span><span>{adUsage.extra_swipes} ad swipes unlocked</span></div><div className="intent-chips">{intents.map(x=><button key={x} className={intentPick.includes(x)?'selected':''} onClick={()=>setIntentPick(a=>a.includes(x)?a.filter(v=>v!==x):[...a,x])}>{x}</button>)}</div><div className="match-stage">{current?<div className="match-card"><img src={current.avatar_url||'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700'} alt=""/><div className="match-gradient"/><div className="match-details"><span className="kicker">{current.city||'Tunisia'} · TUNILOV</span><h2>{current.display_name||'New member'}{current.birth_date?', '+age(current.birth_date):''}</h2><p>{current.bio||'Ready to meet someone new.'}</p><div className="match-tags">{(current.relationship_intents||[]).map(t=><span key={t}>{t}</span>)}</div><div className="match-quick-actions"><button className="outline-btn compact" onClick={()=>{setRequestTarget(current);setTab('messages')}}>Request message</button><button className="outline-btn compact" onClick={()=>requestFreeCall(current,'audio')}>Audio call</button><button className="outline-btn compact" onClick={()=>requestFreeCall(current,'video')}>Video call</button><button className="outline-btn compact" onClick={()=>setSubscriptionTarget(current)}>Subscribe</button><button className="outline-btn compact" onClick={()=>reportUser(current)}>Report</button><button className="outline-btn compact" onClick={()=>blockUser(current)}>Block</button></div></div></div>:<div className="empty-state"><Heart size={28}/><b>No more profiles in this set.</b><p>Try adjusting your filters or come back later.</p><button className="outline-btn" onClick={()=>{setCursor(0);setFilterOpen(true)}}>Adjust filters</button></div>}</div>{current&&<div className="swipe-actions"><button className="pass" onClick={()=>swipe('pass')}><X/></button><button className="super" onClick={()=>swipe('superlike')}><Star/></button><button className="like" onClick={()=>swipe('like')}><Heart fill="currentColor"/></button></div>}<div className="quota-actions">{usage.regular_swipes>=10&&<button className="outline-btn" onClick={()=>watchRewardedAd('extra_swipe')} disabled={adLoading||adUsage.completed_ads>=MAX_DAILY_REWARDED_ADS}>{adLoading?'Loading ad…':'Watch an ad for an extra swipe'} ({Math.max(0,MAX_DAILY_REWARDED_ADS-adUsage.completed_ads)} left today)</button>}{adUsage.completed_ads>=MAX_DAILY_REWARDED_ADS&&<small>Daily rewarded-ad limit reached.</small>}</div><div className="quota-foot">Free plan includes 10 profile swipes and 1 Super Like per day. Up to 10 rewarded ads can unlock extra swipes or message requests.</div>{subscriptionTarget&&<div className="subscription-picker"><div className="section-head"><h2>Subscribe to {subscriptionTarget.display_name}</h2><button className="outline-btn compact" onClick={()=>setSubscriptionTarget(null)}>Close</button></div><div className="period-toggle"><button className={subscriptionPeriod==='weekly'?'selected':''} onClick={()=>setSubscriptionPeriod('weekly')}>Weekly</button><button className={subscriptionPeriod==='monthly'?'selected':''} onClick={()=>setSubscriptionPeriod('monthly')}>Monthly</button></div><div className="subscription-grid">{subscriptionPlans.map(plan=><button className="subscription-plan" key={plan.id} onClick={()=>subscribeToCreator(plan.id)}><b>{plan.name}</b><strong>{Number(subscriptionPeriod==='weekly'?plan.weekly_price_credits:plan.monthly_price_credits).toLocaleString()} credits</strong><small>{subscriptionPeriod} access · no auto-renewal</small></button>)}</div></div>}</>;
  const Messages=()=> <><div className="page-title"><div><span className="kicker">GOOD CONVERSATIONS START HERE</span><h1>Your <em>messages.</em></h1></div><div className="request-actions"><button className={'outline-btn compact '+(messagesSection==='chats'?'selected':'')} onClick={()=>setMessagesSection('chats')}><MessageCircle size={15}/> Messages</button><button className={'outline-btn compact '+(messagesSection==='calls'?'selected':'')} onClick={()=>{setMessagesSection('calls');void loadCalls();}}><Phone size={15}/> Calls</button></div></div>{messagesSection==='calls'?<CallsView/>:chatUser?<div className="chat-panel"><div className="chat-head"><button onClick={()=>setChatUser(null)}><ArrowLeft/></button><Avatar name={chatUser.display_name}/><b>{chatUser.display_name}</b><div className="chat-call-actions"><button className="outline-btn compact" title="Audio call" onClick={()=>requestFreeCall(chatUser,'audio')}><Phone size={16}/></button><button className="outline-btn compact" title="Video call" onClick={()=>requestFreeCall(chatUser,'video')}><Video size={16}/></button></div></div><div className="chat-messages">{messages.map(m=><div className={m.sender_id===session.user.id?'mine':'theirs'} key={m.id}>{m.body}</div>)}</div><form onSubmit={e=>{e.preventDefault();sendMessage()}} className="chat-compose"><input value={messageText} onChange={e=>setMessageText(e.target.value)} placeholder="Write a message…"/><button className="gold-btn"><Send size={17}/></button></form></div>:<><div className="settings-card"><div className="section-head"><h2>Message requests</h2><span>{adUsage.message_requests} unlocked</span></div>{messageRequests.length?messageRequests.map(req=><div className="setting-row" key={req.id}><div><b>{req.sender_id===session.user.id?'Sent request':'Incoming request'}</b><small>{req.body}</small><small>{new Date(req.created_at).toLocaleString()}</small></div><span className="status-pill">{req.status}</span>{req.recipient_id===session.user.id&&req.status==='pending'&&<div className="request-actions"><button className="gold-btn compact" onClick={()=>respondToMessageRequest(req,true)}>Accept</button><button className="outline-btn compact" onClick={()=>respondToMessageRequest(req,false)}>Decline</button></div>}</div>):<p className="muted">No message requests yet.</p>}</div>{requestTarget&&<div className="settings-card"><h2>Message request to {requestTarget.display_name}</h2><form onSubmit={createMessageRequest}><textarea value={requestText} onChange={e=>setRequestText(e.target.value)} maxLength={1000} placeholder="Write a short introduction…" required/><div className="request-actions"><button className="gold-btn" disabled={!adUsage.message_requests}>Send request</button><button type="button" className="outline-btn" onClick={()=>setRequestTarget(null)}>Cancel</button></div></form>{!adUsage.message_requests&&<button className="outline-btn" onClick={()=>watchRewardedAd('message_request')} disabled={adLoading||adUsage.completed_ads>=MAX_DAILY_REWARDED_ADS}>{adLoading?'Loading ad…':'Watch an ad to unlock one message request'}</button>}</div>}<div className="empty-state"><MessageCircle size={28}/><b>Your conversations will appear here.</b><p>Match with someone or respond to a message request.</p><button className="gold-btn compact" onClick={()=>setTab('match')}>Find a match</button></div></>}</>;
  const Profile=()=> <><div className="page-title"><div><span className="kicker">YOUR TUNILOV IDENTITY</span><h1>Your story, <em>your way.</em></h1></div><div className="request-actions"><button className="outline-btn" onClick={()=>setTab('settings')}><Settings size={16}/> Settings</button><button className="outline-btn" onClick={()=>setProfileEdit(!profileEdit)}>{profileEdit?'Close':'Edit profile'}</button></div></div><div className="profile-hero"><Avatar src={profile?.avatar_url} name={profile?.display_name} size="xl"/><div><h2>{profile?.display_name||'Your name'}</h2><p>@{profile?.username||'choose-a-username'} · {profile?.city||'Add your city'}</p><p>{profile?.bio||'Add a little about yourself.'}</p><div className="match-tags">{[profile?.occupation,profile?.education,profile?.hometown,profile?.relationship_status,profile?.looking_for].filter(Boolean).map(v=><span key={v}>{v}</span>)}</div></div></div>{profileEdit&&<div className="settings-card profile-form"><label>Display name<input value={profileForm.display_name||''} onChange={e=>setProfileForm({...profileForm,display_name:e.target.value})}/></label><label>Username<input value={profileForm.username||''} onChange={e=>setProfileForm({...profileForm,username:e.target.value})}/></label><label>City<select value={profileForm.city||''} onChange={e=>setProfileForm({...profileForm,city:e.target.value})}><option value="">Choose city</option>{['Tunis','Ariana','Ben Arous','Manouba','La Marsa','Carthage','Sidi Bou Said','Sousse','Monastir','Mahdia','Sfax','Nabeul','Hammamet','Bizerte','Beja','Jendouba','Kairouan','Kasserine','Gafsa','Tozeur','Gabes','Medenine','Djerba','Tataouine','Zaghouan','Siliana','Kef'].map(v=><option key={v}>{v}</option>)}</select></label><label>Bio<textarea maxLength={500} value={profileForm.bio||''} onChange={e=>setProfileForm({...profileForm,bio:e.target.value})} placeholder="A little about who you are…"/></label><label>Occupation<select value={profileForm.occupation||''} onChange={e=>setProfileForm({...profileForm,occupation:e.target.value})}><option value="">Choose</option><option>Student</option><option>Teacher</option><option>Healthcare</option><option>Engineer</option><option>IT & technology</option><option>Business owner</option><option>Sales</option><option>Customer service</option><option>Finance</option><option>Artist</option><option>Designer</option><option>Hospitality</option><option>Public sector</option><option>Other</option></select></label><label>Education<select value={profileForm.education||''} onChange={e=>setProfileForm({...profileForm,education:e.target.value})}><option value="">Choose</option><option>Secondary school</option><option>Vocational training</option><option>Bachelor's degree</option><option>Master's degree</option><option>Doctorate</option><option>Other</option></select></label><label>Hometown<select value={profileForm.hometown||''} onChange={e=>setProfileForm({...profileForm,hometown:e.target.value})}><option value="">Choose</option><option>Tunis</option><option>Ariana</option><option>Sousse</option><option>Sfax</option><option>Nabeul</option><option>Monastir</option><option>Mahdia</option><option>Bizerte</option><option>Gabes</option><option>Djerba</option><option>Other</option></select></label><label>Relationship status<select value={profileForm.relationship_status||''} onChange={e=>setProfileForm({...profileForm,relationship_status:e.target.value})}><option value="">Prefer not to say</option><option>Single</option><option>Divorced</option><option>Widowed</option><option>Complicated</option></select></label><label>Children<select value={profileForm.children||''} onChange={e=>setProfileForm({...profileForm,children:e.target.value})}><option value="">Prefer not to say</option><option>No children</option><option>Have children</option><option>Want children</option><option>Don't want children</option><option>Not sure</option></select></label><label>Smoking<select value={profileForm.smoking||''} onChange={e=>setProfileForm({...profileForm,smoking:e.target.value})}><option value="">Prefer not to say</option><option>Never</option><option>Socially</option><option>Regularly</option><option>Trying to quit</option></select></label><label>Drinking<select value={profileForm.drinking||''} onChange={e=>setProfileForm({...profileForm,drinking:e.target.value})}><option value="">Prefer not to say</option><option>Never</option><option>Socially</option><option>Often</option></select></label><label>Exercise<select value={profileForm.exercise||''} onChange={e=>setProfileForm({...profileForm,exercise:e.target.value})}><option value="">Prefer not to say</option><option>Daily</option><option>Often</option><option>Sometimes</option><option>Rarely</option></select></label><label>Pets<select value={profileForm.pets||''} onChange={e=>setProfileForm({...profileForm,pets:e.target.value})}><option value="">Choose</option><option>No pets</option><option>Cat</option><option>Dog</option><option>Cat and dog</option><option>Other pets</option><option>Love animals</option></select></label><label>Zodiac sign<select value={profileForm.zodiac_sign||''} onChange={e=>setProfileForm({...profileForm,zodiac_sign:e.target.value})}><option value="">Choose</option><option>Aries</option><option>Taurus</option><option>Gemini</option><option>Cancer</option><option>Leo</option><option>Virgo</option><option>Libra</option><option>Scorpio</option><option>Sagittarius</option><option>Capricorn</option><option>Aquarius</option><option>Pisces</option></select></label><label>Looking for<select value={profileForm.looking_for||''} onChange={e=>setProfileForm({...profileForm,looking_for:e.target.value})}><option value="">Choose</option><option>Friendship</option><option>Dating</option><option>Serious relationship</option><option>Marriage</option><option>Socializing</option><option>Activity partner</option></select></label><label>Communication style<select value={profileForm.communication_style||''} onChange={e=>setProfileForm({...profileForm,communication_style:e.target.value})}><option value="">Choose</option><option>Texting</option><option>Phone calls</option><option>Video calls</option><option>In person</option><option>A mix of everything</option></select></label><label>Weekend style<select value={profileForm.weekend_style||''} onChange={e=>setProfileForm({...profileForm,weekend_style:e.target.value})}><option value="">Choose</option><option>Relaxing at home</option><option>Going out</option><option>Nature and outdoors</option><option>Friends and family</option><option>Sports</option><option>Travel and exploring</option><option>A mix of everything</option></select></label><label>Favorite topics<input value={(profileForm.favorite_topics||[]).join(', ')} onChange={e=>setProfileForm({...profileForm,favorite_topics:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><button className="gold-btn" onClick={saveProfile} disabled={busy}>Save profile</button></div>}<div className="settings-card"><div className="section-head"><h2>Your published content</h2><button onClick={()=>{setMediaType('image');setComposer(true);}}>Create</button></div><div className="profile-content-grid">{posts.filter(p=>p.user_id===session.user.id).map(p=><article key={'own-post-'+p.id}>{p.media_type==='video'?<video src={p.media_url} controls playsInline/>:<img src={p.media_url} alt="Your post"/>}<small>Post · {new Date(p.created_at).toLocaleDateString()}</small></article>)}{reels.filter(r=>r.user_id===session.user.id).map(r=><article key={'own-reel-'+r.id}><video src={r.video_url} controls playsInline/><small>Reel · {new Date(r.created_at).toLocaleDateString()}</small></article>)}</div>{!posts.some(p=>p.user_id===session.user.id)&&!reels.some(r=>r.user_id===session.user.id)&&<p className="muted">Your photos, posts and Reels will appear here after you publish them.</p>}</div><div className="settings-card"><div className="section-head"><h2>Live session history</h2><span>{ownLiveHistory.length} sessions</span></div>{ownLiveHistory.length?ownLiveHistory.map(room=><div className="setting-row" key={room.id}><div><b>{room.title||'Live session'}</b><small>{room.status} · {new Date(room.created_at||room.scheduled_at).toLocaleString()}</small></div><span className="status-pill">{room.status}</span></div>):<p className="muted">Your Live sessions and summaries will appear here.</p>}</div><div className="settings-card"><div className="section-head"><h2>Profile Visibility Boost</h2><span>{profile?.visibility_boost_until&&new Date(profile.visibility_boost_until)>new Date()?'Active':'Not active'}</span></div><p className="muted">{profile?.visibility_boost_until&&new Date(profile.visibility_boost_until)>new Date()?'Your profile is prioritized in discovery until '+new Date(profile.visibility_boost_until).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'.':'Get 30 minutes of increased profile visibility by watching one rewarded ad. Available once per day.'}</p><button className="gold-btn" onClick={()=>watchRewardedAd('profile_boost')} disabled={adLoading||adUsage.completed_ads>=MAX_DAILY_REWARDED_ADS||adUsage.profile_boosts>=1}>{adLoading?'Loading ad…':adUsage.profile_boosts>=1?'Daily boost already claimed':'Watch an ad for 30-minute boost'}</button></div><div className="settings-card"><div className="section-head"><h2>Match intentions</h2><button onClick={()=>setTab('settings')}>Edit</button></div><div className="intent-chips">{(profile?.relationship_intents||[]).map(x=><span className="intent-tag" key={x}>{x}</span>)}</div></div><div className="settings-card"><div className="section-head"><h2>Connected accounts</h2><button onClick={()=>setTab('settings')}>Manage</button></div>{publicLinks.length?publicLinks.map(l=><a className="link-row" key={l.id} href={socialProfileUrl(l.kind,l.account_value)} target="_blank" rel="noopener noreferrer"><Link2 size={18}/><span>{({instagram:'Instagram',threads:'Threads',tiktok:'TikTok',facebook:'Facebook',linkedin:'LinkedIn',messenger:'Messenger',snapchat:'Snapchat',telegram:'Telegram',whatsapp:'WhatsApp',gmail:'Gmail',phone:'Phone'})[l.kind]||l.kind}: {l.account_value}</span><ShieldCheck size={16}/></a>):<p className="muted">No connected accounts are currently public.</p>}</div></>;
  const SettingsView=()=> <><div className="page-title"><div><span className="kicker">CONTROL YOUR EXPERIENCE</span><h1>Account <em>settings.</em></h1><p>Your account, privacy and preferences in one place.</p></div></div><div className="settings-card"><h2>Connected accounts & profile visibility</h2><p className="muted">Each item is private until verified and individually made visible.</p><div className="link-add"><select value={newLink.kind} onChange={e=>setNewLink({...newLink,kind:e.target.value})}><option value="whatsapp">WhatsApp</option><option value="gmail">Gmail</option><option value="tiktok">TikTok</option><option value="instagram">Instagram</option><option value="threads">Threads</option><option value="facebook">Facebook</option><option value="linkedin">LinkedIn</option><option value="messenger">Messenger</option><option value="snapchat">Snapchat</option><option value="telegram">Telegram</option><option value="phone">Phone number</option></select><input value={newLink.account_value} onChange={e=>setNewLink({...newLink,account_value:e.target.value})} placeholder={newLink.kind==='whatsapp'||newLink.kind==='phone'?'Phone number with country code':newLink.kind==='gmail'?'Gmail address or profile URL':newLink.kind==='facebook'?'Facebook profile URL (recommended) or username':newLink.kind==='linkedin'?'LinkedIn profile URL or username':newLink.kind==='messenger'?'Facebook username or m.me profile URL':'Username or profile URL'}/><button className="gold-btn" onClick={addSocialLink}>Add</button></div>{links.map(l=><div className="setting-row link-setting" key={l.id}><div><b>{({instagram:'Instagram',threads:'Threads',tiktok:'TikTok',facebook:'Facebook',linkedin:'LinkedIn',messenger:'Messenger',snapchat:'Snapchat',telegram:'Telegram',whatsapp:'WhatsApp',gmail:'Gmail',phone:'Phone number'})[l.kind]||l.kind}</b><small>{l.account_value} · {l.verified?'Verified':'Not verified'}</small></div><label className="switch"><input type="checkbox" checked={l.visible} onChange={()=>toggleLink(l)} disabled={l.kind==='phone'&&!l.verified}/><span/></label></div>)}{pendingPhone&&<form className="phone-verify" onSubmit={verifyProfilePhone}><b>Verify {pendingPhone}</b><input value={phoneOtp} onChange={e=>setPhoneOtp(e.target.value)} inputMode="numeric" placeholder="Verification code" required/><button className="gold-btn">Verify phone</button></form>}<p className="small-note">Social links can be shown or hidden individually. To add Facebook: open your Facebook app, go to your own profile, tap the three dots (…) beside Edit profile, choose Copy link, then paste that link above and tap Add. You can also enter your Facebook username. Other members who tap the visible link will be taken to your Facebook profile. Phone visibility becomes available after its verification code is confirmed.</p></div><div className="settings-card"><h2>Privacy & personal data</h2><p className="muted">Review how TUNILOV uses your information and contact us to exercise your data rights.</p><div className="setting-row"><a href="./privacy.html" target="_blank" rel="noreferrer">Read Privacy Policy</a><a href="./terms.html" target="_blank" rel="noreferrer">Read Terms</a></div><div className="setting-row"><a href="mailto:mr.adam.hajkhlil@gmail.com?subject=TUNILOV%20personal%20data%20access%20request">Request a copy of my data</a><a href="mailto:mr.adam.hajkhlil@gmail.com?subject=TUNILOV%20personal%20data%20correction%20or%20deletion">Request correction or deletion</a></div><p className="small-note">For account deletion, identify your TUNILOV account and request deletion. Some records may be retained only where required by law or needed for security, fraud prevention or legal claims. Requests are handled manually until a verified in-app deletion workflow is available.</p></div><div className="settings-card"><h2>Private profile details</h2><p className="muted">Optional information for matching. It is visible only to you unless you later choose a separate profile visibility option.</p><div className="pref-grid"><label>Date of birth<input type="date" value={privateDetails.birth_date||''} onChange={e=>setPrivateDetails({...privateDetails,birth_date:e.target.value})}/></label><label>Languages<select multiple size="4" value={profile?.languages||[]} onChange={e=>{const v=[...e.target.selectedOptions].map(o=>o.value);setProfile(p=>({...p,languages:v}));setProfileForm(p=>({...p,languages:v}));}}>{['Arabic','Tunisian Arabic','French','English','Italian','German','Spanish','Other'].map(v=><option key={v}>{v}</option>)}</select></label><label>Gender<select required value={privateDetails.gender||''} onChange={e=>setPrivateDetails({...privateDetails,gender:e.target.value})}><option value="">Choose gender</option><option>Woman</option><option>Man</option><option>Non-binary</option></select></label></div><button className="gold-btn" onClick={savePrivateDetails}>Save private details</button></div><div className="settings-card"><h2>Discovery preferences</h2><div className="pref-grid"><label>Minimum age<input type="number" min="18" max="99" value={prefs.min_age} onChange={e=>setPrefs({...prefs,min_age:+e.target.value})}/></label><label>Maximum age<input type="number" min="18" max="99" value={prefs.max_age} onChange={e=>setPrefs({...prefs,max_age:+e.target.value})}/></label><label>Distance (km)<input type="number" min="1" value={prefs.max_distance_km||100} onChange={e=>setPrefs({...prefs,max_distance_km:+e.target.value})}/></label><label>Looking for<select multiple size="3" value={prefs.genders||[]} onChange={e=>setPrefs(p=>({...p,genders:[...e.target.selectedOptions].map(o=>o.value)}))}><option value="Man">Men</option><option value="Woman">Women</option></select></label><label>Languages filter<select multiple size="4" value={prefs.languages||[]} onChange={e=>setPrefs(p=>({...p,languages:[...e.target.selectedOptions].map(o=>o.value)}))}>{['Arabic','Tunisian Arabic','French','English','Italian','German','Spanish'].map(v=><option key={v}>{v}</option>)}</select></label><label>Interests<select multiple size="4" value={prefs.interests||[]} onChange={e=>setPrefs(p=>({...p,interests:[...e.target.selectedOptions].map(o=>o.value)}))}>{['Travel','Music','Sports','Food','Movies','Reading','Art','Photography','Gaming','Fitness','Nature','Technology','Fashion','Culture'].map(v=><option key={v}>{v}</option>)}</select></label><label>Relationship status filter<input value={(prefs.relationship_statuses||[]).join(', ')} onChange={e=>setPrefs({...prefs,relationship_statuses:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})} placeholder="Single, Divorced"/></label><label>Children filter<input value={(prefs.children_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,children_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})} placeholder="No children, Want children"/></label><label>Smoking filter<input value={(prefs.smoking_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,smoking_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})} placeholder="Never, Socially"/></label><label>Drinking filter<input value={(prefs.drinking_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,drinking_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})} placeholder="Never, Socially"/></label><label>Education filter<input value={(prefs.education_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,education_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><label>Occupation filter<input value={(prefs.occupation_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,occupation_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><label>Exercise filter<input value={(prefs.exercise_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,exercise_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><label>Pets filter<input value={(prefs.pets_preferences||[]).join(', ')} onChange={e=>setPrefs({...prefs,pets_preferences:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><label>Communication style filter<input value={(prefs.communication_styles||[]).join(', ')} onChange={e=>setPrefs({...prefs,communication_styles:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label></div><p className="small-note">Only the preferences shown here are used for discovery. TUNILOV does not request ethnicity or use ethnicity-based matching.</p><button className="gold-btn" onClick={savePreferences}>Save preferences</button></div><div className="settings-card"><h2>Blocked members</h2>{blockedProfiles.length?blockedProfiles.map(person=><div className="setting-row" key={person.id}><div><b>{person.display_name||person.username||'TUNILOV member'}</b><small>Blocked account</small></div><button className="outline-btn compact" onClick={()=>unblockUser(person)}>Unblock</button></div>):<p className="muted">You have not blocked anyone.</p>}</div><div className="settings-card"><h2>Appearance</h2><div className="setting-row"><span>{theme==='dark'?'Dark mode':'Light mode'}</span><button className="outline-btn" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>} Switch theme</button></div></div></>;

  const CallsView=()=> <><div className="page-title"><div><span className="kicker">FREE AUDIO & VIDEO</span><h1>Your <em>calls.</em></h1><p>Audio and video calls are free while TUNILOV launches.</p></div></div><div className="settings-card"><h2>Call requests</h2>{callSessions.length?callSessions.map(call=>{const incoming=call.recipient_id===session.user.id;const other=people.find(p=>p.id===(incoming?call.caller_id:call.recipient_id));return <div className="setting-row" key={call.id}><div><b>{other?.display_name||'TUNILOV member'} · {call.call_type}</b><small>{incoming?'Incoming call':'Outgoing call'} · {call.status}</small></div>{incoming&&call.status==='ringing'?<div className="request-actions"><button className="gold-btn compact" onClick={()=>respondFreeCall(call,true)}>Accept</button><button className="outline-btn compact" onClick={()=>respondFreeCall(call,false)}>Decline</button></div>:<span className="status-pill">{call.status}</span>}</div>;}):<p className="muted">No active call requests.</p>}</div><div className="settings-card"><h2>Call a member</h2>{people.map(person=><div className="setting-row" key={person.id}><div><b>{person.display_name||'TUNILOV member'}</b><small>{person.city||'Tunisia'}</small></div><div className="request-actions"><button className="outline-btn compact" onClick={()=>requestFreeCall(person,'audio')}>Audio</button><button className="gold-btn compact" onClick={()=>requestFreeCall(person,'video')}>Video</button></div></div>)}</div><p className="small-note">Calls are not charged and no credits are deducted. LiveKit media keys are required to connect audio/video.</p></>;
  const WalletView=()=> <><div className="page-title"><div><span className="kicker">YOUR TUNILOV BALANCE</span><h1>Your <em>wallet.</em></h1><p>One spendable balance. Purchased and earned credits are tracked securely behind the scenes.</p></div><button className="outline-btn" onClick={loadWallet}>Refresh</button></div><div className="stats-grid"><div className="stat-card wallet-total"><div className="stat-top"><span>Spendable balance</span><WalletIcon size={18}/></div><strong>{walletLoading?'…':Number(walletSummary?.total_spendable||0).toLocaleString()+' T Coins'}</strong><small>All credits available for gifts, subscriptions and other features</small></div><div className="stat-card"><div className="stat-top"><span>Creator earnings</span><Star size={18}/></div><strong>{Number(walletSummary?.earned_available||0).toLocaleString()+' T Coins'}</strong><small>Eligible for withdrawal</small></div></div><div className="settings-card"><h2>Request a withdrawal</h2><p className="muted">Minimum 100,000 earned T Coins (100 TND). Purchased T Coins cannot be withdrawn. A 20% platform commission and actual payout fees apply when payouts are enabled.</p><div className="link-add"><input type="number" min="100000" step="1000" value={withdrawAmount} onChange={e=>setWithdrawAmount(e.target.value)} placeholder="Credits to withdraw"/><button className="gold-btn" onClick={requestWithdrawal}>Request</button></div><small className="small-note">Requests are reserved securely and remain pending until a payout provider is connected. No money is sent yet.</small></div><div className="settings-card"><h2>Recent activity</h2>{walletHistory.length?walletHistory.map(row=><div className="setting-row" key={row.id}><div><b>{String(row.event_type||'activity').replaceAll('_',' ')}</b><small>{new Date(row.created_at).toLocaleString()}</small></div><strong>{Number(row.purchased_delta||0)+Number(row.earned_delta||0)>0?'+':''}{(Number(row.purchased_delta||0)+Number(row.earned_delta||0)).toLocaleString()} credits</strong></div>):<p className="muted">{walletLoading?'Loading wallet…':'No wallet activity yet.'}</p>}</div></>;
  const LiveView=()=> <><div className="page-title"><div><span className="kicker">LIVE COMMUNITY</span><h1>Go <em>Live.</em></h1><p>Public and private rooms, guest invitations and scheduled events.</p></div></div>{giftAnimation&&!liveSession&&<div className="gift-burst">{giftArt(giftAnimation.id)}<b>{giftAnimation.name}</b><small>GIFT RECEIVED</small></div>}<div className="settings-card"><h2>Schedule a Live event</h2><form className="profile-form" onSubmit={createLiveSchedule}><label>Event title<input value={liveTitle} onChange={e=>setLiveTitle(e.target.value)} maxLength={100} placeholder="What are you going live about?"/></label><label>Room visibility<select value={liveVisibility} onChange={e=>setLiveVisibility(e.target.value)}><option value="public">Public</option><option value="private">Private / invitation only</option></select></label><label>Start date and time<input type="datetime-local" value={liveDate} onChange={e=>setLiveDate(e.target.value)} required/></label>{liveVisibility==='private'&&<label>Private Live entry price (Tuni Coins)<input type="number" min="1" max="10000000" step="1" value={liveEntryPrice} onChange={e=>setLiveEntryPrice(e.target.value)} required/><small>Viewers pay this amount from their wallet to join.</small></label>}<button className="gold-btn" type="submit">Schedule event</button></form></div><div className="settings-card"><h2>Upcoming and active rooms</h2>{liveSchedules.length?liveSchedules.map(room=><div className="setting-row" key={room.id}><div><b>{room.title}</b><small>{room.visibility} · {room.status} · {room.scheduled_at?new Date(room.scheduled_at).toLocaleString():'Not scheduled'}</small></div><span className="status-pill">{room.status}</span>{room.host_id===session.user.id&&room.status==='scheduled'&&<button className="gold-btn compact" onClick={()=>joinLiveRoom(room)}>Start Live</button>}{room.status==='live'&&room.host_id!==session.user.id&&<><button className="gold-btn compact" onClick={()=>joinLiveRoom(room)}>Join Live</button>{room.visibility==='public'&&<button className="outline-btn compact" onClick={()=>requestLiveGuest(room.id)}>Request to join</button>}<button className="outline-btn compact" onClick={()=>setGiftRoom(room.id)}>Send gift</button></>}{room.host_id===session.user.id&&room.status==='live'&&<button className="outline-btn compact" onClick={()=>joinLiveRoom(room)}>Open Live</button>}</div>):<p className="muted">No scheduled Live events yet.</p>}</div>{liveInvitations.length>0&&<div className="settings-card"><h2>Live invitations</h2>{liveInvitations.map(inv=><div className="setting-row" key={inv.id}><b>Invitation to {liveSchedules.find(r=>r.id===inv.room_id)?.title||'a Live room'}</b><div className="request-actions"><button className="gold-btn compact" onClick={()=>respondLiveInvite(inv.room_id,true)}>Accept</button><button className="outline-btn compact" onClick={()=>respondLiveInvite(inv.room_id,false)}>Decline</button></div></div>)}</div>}{liveGuestRequests.length>0&&<div className="settings-card"><h2>Guest requests</h2>{liveGuestRequests.map(req=><div className="setting-row" key={req.id}><b>{people.find(p=>p.id===req.user_id)?.display_name||'Member'} wants to join</b><div className="request-actions"><button className="gold-btn compact" onClick={()=>respondLiveGuest(req.room_id,req.user_id,true)}>Approve</button><button className="outline-btn compact" onClick={()=>respondLiveGuest(req.room_id,req.user_id,false)}>Decline</button></div></div>)}</div>}{liveSchedules.some(r=>r.host_id===session.user.id&&r.status==='live')&&<div className="settings-card"><h2>Invite a guest</h2><select value={inviteUserId} onChange={e=>setInviteUserId(e.target.value)}><option value="">Choose a member</option>{people.map(p=><option value={p.id} key={p.id}>{p.display_name||'TUNILOV member'}</option>)}</select>{liveSchedules.filter(r=>r.host_id===session.user.id&&r.status==='live').map(room=><button key={room.id} className="outline-btn compact" onClick={()=>inviteLiveGuest(room.id)}>Invite to {room.title}</button>)}</div>}{giftRoom&&!liveSession&&<div className="gift-picker"><div className="section-head"><h2>Choose a mythical gift</h2><button onClick={()=>setGiftRoom(null)}>Close</button></div><div className="gift-grid">{giftCatalog.map(gift=><button className="gift-choice" key={gift.id} disabled={giftSending} onClick={()=>sendLiveGift(giftRoom,gift)}>{giftArt(gift.id)}<b>{gift.name}</b><small>{Number(gift.credit_price).toLocaleString()} credits</small></button>)}</div></div>}</>;
  return <div className="app-shell"><Sidebar/><div className="app-main"><Header/><main className="content">{({home:<Home/>,reels:<Reels/>,match:<Match/>,messages:<Messages/>,wallet:<WalletView/>,live:<LiveView/>,calls:<CallsView/>,profile:<Profile/>,settings:<SettingsView/>})[tab]}</main></div><nav className="mobile-nav">{nav.map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={20}/><small>{label}</small></button>)}</nav>
  {session&&profile&&(!profile.gender||!(profile.languages||[]).length)&&<div className="modal-bg setup-required"><div className="modal setup-card"><img className="brand-emblem" src="./tunilov-logo-option3.webp" alt="TUNILOV"/><span className="kicker">QUICK PROFILE SETUP</span><h2>Let's set up your discovery</h2><p>Choose your gender and the language you speak. These are required so TUNILOV can show relevant people and apply your filters correctly.</p><label>Your gender<select value={setupGender} onChange={e=>setSetupGender(e.target.value)} required><option value="">Choose gender</option><option>Woman</option><option>Man</option><option>Non-binary</option></select></label><label>Primary language<select value={setupLanguage} onChange={e=>setSetupLanguage(e.target.value)} required><option value="">Choose language</option><option>Arabic</option><option>Tunisian Arabic</option><option>French</option><option>English</option><option>Italian</option><option>German</option><option>Spanish</option></select></label><button className="gold-btn full" onClick={completeProfileSetup} disabled={busy||!setupGender||!setupLanguage}>Continue</button><small className="small-note">You can add more languages later in Profile settings.</small></div></div>}
  {tourStep>=0&&tourTab===tab&&<div className="tour-overlay" onClick={()=>{const next=tourStep+1;if(next>=3){localStorage.setItem('tunilov-tour-'+tab,'done');setTourStep(-1);}else setTourStep(next);}}><div className="tour-bubble"><span className="kicker">QUICK TOUR · {tourStep+1}/3</span><b>{([{home:['Your feed','See posts, stories and creators from the community.','Follow creators to shape what appears here.'],reels:['Reels','Swipe through short videos and publish your own.','Use Create to share a Reel.'],match:['Discover people','Set your age, distance and gender filters.','Swipe to pass, like or super-like.'],messages:['Messages and calls','Your chats and call history live here.','Use the two call icons inside a conversation.'],wallet:['Your wallet','Check your available T Coins and activity.','Tap the balance at the top to open Wallet.'],live:['Live rooms','Start, schedule or join a Live session.','Your own Live history is also on your Profile.'],profile:['Your profile','Your published posts, photos and Reels are collected here.','Edit your profile details and privacy.'],settings:['Settings','Manage privacy, preferences and linked accounts.','Notification settings are available from the top bar.']}[tab]||[['Welcome','Explore this section.','Tap to continue.'],['Main actions','Use the controls on this screen.','Tap to continue.'],['Done','You can revisit this tab any time.','Tap to finish.']])[tourStep][0]}</b><p>{([{home:['Your feed','See posts, stories and creators from the community.','Follow creators to shape what appears here.'],reels:['Reels','Swipe through short videos and publish your own.','Use Create to share a Reel.'],match:['Discover people','Set your age, distance and gender filters.','Swipe to pass, like or super-like.'],messages:['Messages and calls','Your chats and call history live here.','Use the two call icons inside a conversation.'],wallet:['Your wallet','Check your available T Coins and activity.','Tap the balance at the top to open Wallet.'],live:['Live rooms','Start, schedule or join a Live session.','Your own Live history is also on your Profile.'],profile:['Your profile','Your published posts, photos and Reels are collected here.','Edit your profile details and privacy.'],settings:['Settings','Manage privacy, preferences and linked accounts.','Notification settings are available from the top bar.']}[tab]||[['Welcome','Explore this section.','Tap to continue.'],['Main actions','Use the controls on this screen.','Tap to continue.'],['Done','You can revisit this tab any time.','Tap to finish.']])[tourStep][1]}</p><small>Tap anywhere to continue · <button onClick={e=>{e.stopPropagation();localStorage.setItem('tunilov-tour-'+tab,'done');setTourStep(-1);}}>Skip tour</button></small></div></div>}
  {composer&&<div className="modal-bg" onClick={()=>setComposer(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-title"><h2>{mediaType==='reel'?'Create a Reel':'Create a post'}</h2><button onClick={()=>setComposer(false)}><X/></button></div><textarea value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Add a caption…"/><button className="upload-pick" onClick={()=>fileRef.current?.click()}><Camera size={20}/>{media?media.name:'Choose photo or video'}</button><input ref={fileRef} hidden type="file" accept={mediaType==='reel'?'video/*':'image/*,video/*'} onChange={e=>setMedia(e.target.files?.[0]||null)}/><button className="gold-btn full" onClick={uploadMedia} disabled={!media||busy}>{busy?<LoaderCircle className="spin"/>:'Publish'}</button></div></div>}
  {filterOpen&&<div className="modal-bg" onClick={()=>setFilterOpen(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-title"><h2>Match filters</h2><button onClick={()=>setFilterOpen(false)}><X/></button></div><div className="pref-grid"><label>Minimum age<input type="number" value={prefs.min_age} onChange={e=>setPrefs({...prefs,min_age:+e.target.value})}/></label><label>Maximum age<input type="number" value={prefs.max_age} onChange={e=>setPrefs({...prefs,max_age:+e.target.value})}/></label><label>Distance km<input type="number" value={prefs.max_distance_km||100} onChange={e=>setPrefs({...prefs,max_distance_km:+e.target.value})}/></label></div><p className="muted">Choose what you are looking for:</p><div className="intent-chips">{intents.map(x=><button className={prefs.intents?.includes(x)?'selected':''} key={x} onClick={()=>setPrefs(p=>({...p,intents:p.intents?.includes(x)?p.intents.filter(v=>v!==x):[...(p.intents||[]),x]}))}>{x}</button>)}</div><p className="small-note">Free discovery filters let you choose Men or Women. Your own gender is collected during setup so matching can apply this choice.</p><button className="gold-btn full" onClick={savePreferences}>Apply filters</button></div></div>}
  {activeCall&&callMedia&&<div className="call-overlay"><LiveKitCall token={callMedia.token} serverUrl={callMedia.serverUrl} callType={activeCall.call_type} canPublish={true} onEnd={endFreeCall}/></div>}{liveSession&&<div className="call-overlay live-overlay"><LiveKitCall token={liveSession.media.token} serverUrl={liveSession.media.serverUrl} callType="video" canPublish={liveSession.media.canPublish} live onGift={()=>setGiftRoom(liveSession.room.id)} onEnd={leaveLiveRoom}/>{giftRoom===liveSession.room.id&&<div className="gift-picker call-gift-picker"><div className="section-head"><h2>Choose a mythical gift</h2><button onClick={()=>setGiftRoom(null)}>Close</button></div><div className="gift-grid">{giftCatalog.map(gift=><button className="gift-choice" key={gift.id} disabled={giftSending} onClick={()=>sendLiveGift(liveSession.room.id,gift)}>{giftArt(gift.id)}<b>{gift.name}</b><small>{Number(gift.credit_price).toLocaleString()} credits</small></button>)}</div></div>}{giftAnimation&&<div className="gift-burst">{giftArt(giftAnimation.id)}<b>{giftAnimation.name}</b><small>GIFT RECEIVED</small></div>}</div>}{toast&&<div className="toast"><Check size={16}/>{toast}</div>}{error&&<div className="toast error-toast">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
  </div>;
}
export default App;