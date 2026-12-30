import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Heart, MessageCircle, Plus, Radio, Send, UserPlus, Users, X, Play, Gift, Search } from 'lucide-react';
import '../social-hub.css';

export default function SocialHub({ supabase, userId, profile, posts = [], reels = [], people = [], onCreatePost, onOpenLive, notify, forceNotifications=false, onNotificationsShown, onRefresh }) {
  const [following, setFollowing] = useState([]);
  const [stories, setStories] = useState([]);
  const [liveRooms, setLiveRooms] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [preferences, setPreferences] = useState({ follows:true, posts:true, reels:true, stories:true, live_sessions:true, gifts:true, likes_and_reactions:true, comments:true, messages:true, calls:true, system:true });
  const [likedPosts, setLikedPosts] = useState([]);
  const [likedReels, setLikedReels] = useState([]);
  const [likedStories,setLikedStories]=useState([]);
  const [storyOpen, setStoryOpen] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [creatorSettings,setCreatorSettings]=useState({});
  const [storyBusy, setStoryBusy] = useState(false);
  const [giftCatalog,setGiftCatalog]=useState([]);
  const [giftTarget,setGiftTarget]=useState(null);
  const [profileTarget,setProfileTarget]=useState(null);
  const [profileStats,setProfileStats]=useState({followers:0,following:0,posts:0,reels:0});
  const [searchText,setSearchText]=useState('');
  const [giftBusy,setGiftBusy]=useState(false);
  const [receivedGift,setReceivedGift]=useState(null);
  const storyInput = useRef(null);

  const refresh = async () => {
    const [f, s, l, catalog, n, pref] = await Promise.all([
      supabase.from('user_follows').select('followed_id').eq('follower_id', userId),
      supabase.from('stories').select('id,user_id,media_url,media_type,caption,created_at,expires_at,profiles(display_name,avatar_url,username)').gt('expires_at', new Date().toISOString()).order('created_at',{ascending:false}).limit(80),
      supabase.rpc('get_discoverable_live_rooms'),
      supabase.from('live_gift_catalog').select('id,name,credit_price,tier,artwork_key').eq('enabled',true).order('credit_price'),
      supabase.from('user_notifications').select('*').eq('user_id',userId).order('created_at',{ascending:false}).limit(40),
      supabase.from('notification_preferences').select('*').eq('user_id',userId).maybeSingle()
    ]);
    if (!f.error) setFollowing((f.data || []).map(x=>x.followed_id));
    if (!s.error) {setStories(s.data || []);const storyIds=(s.data||[]).map(x=>x.id);if(storyIds.length){const {data:sl}=await supabase.from('story_likes').select('story_id').eq('user_id',userId).in('story_id',storyIds);setLikedStories((sl||[]).map(x=>x.story_id));}}
    if (!l.error) setLiveRooms((l.data || []).filter(x=>x.status==='live').map(x=>({...x,profiles:{display_name:x.host_name,avatar_url:x.host_avatar}})));
    if (!catalog.error) setGiftCatalog(catalog.data || []);
    if (!n.error) setNotifications(n.data || []);
    if (pref.data) {setPreferences(p=>({...p,...pref.data}));setCreatorSettings(pref.data.followed_user_settings||{});}
    const postIds=posts.map(x=>x.id).filter(Boolean);
    const reelIds=reels.map(x=>x.id).filter(Boolean);
    if(postIds.length){const {data}=await supabase.from('post_likes').select('post_id').eq('user_id',userId).in('post_id',postIds);setLikedPosts((data||[]).map(x=>x.post_id));}
    if(reelIds.length){const {data}=await supabase.from('reel_likes').select('reel_id').eq('user_id',userId).in('reel_id',reelIds);setLikedReels((data||[]).map(x=>x.reel_id));}
  };

  useEffect(()=>{ void refresh(); },[userId]);
  useEffect(()=>{if(forceNotifications){setNotificationsOpen(true);onNotificationsShown?.();}},[forceNotifications]);
  useEffect(()=>{
    const channel=supabase.channel('social-hub-'+userId)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'user_notifications',filter:'user_id=eq.'+userId},payload=>setNotifications(rows=>[payload.new,...rows].slice(0,40)))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'stories'},()=>void supabase.from('stories').select('id,user_id,media_url,media_type,caption,created_at,expires_at,profiles(display_name,avatar_url,username)').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(80).then(({data})=>setStories(data||[])))
      .on('postgres_changes',{event:'*',schema:'public',table:'live_rooms'},()=>void refresh())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'posts'},()=>onRefresh?.())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'reels'},()=>onRefresh?.())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'user_gift_events',filter:'recipient_id=eq.'+userId},payload=>{setReceivedGift(payload.new);window.setTimeout(()=>setReceivedGift(null),5200);void refresh();})
      .subscribe();
    return ()=>{void supabase.removeChannel(channel);};
  },[userId]);

  const followedSet=useMemo(()=>new Set(following),[following]);
  const suggestions=useMemo(()=>{
    const values=(v)=>Array.isArray(v)?v.map(x=>String(x).toLowerCase()):[];
    const meCity=String(profile?.city||'').toLowerCase();
    const meInterests=values(profile?.interests),meIntents=values(profile?.relationship_intents),meLanguages=values(profile?.languages);
    const score=p=>{
      let n=0;
      if(meCity&&String(p.city||'').toLowerCase()===meCity)n+=3;
      n+=values(p.interests).filter(x=>meInterests.includes(x)).length*3;
      n+=values(p.relationship_intents).filter(x=>meIntents.includes(x)).length*2;
      n+=values(p.languages).filter(x=>meLanguages.includes(x)).length;
      return n;
    };
    return people.filter(p=>p.id!==userId&&!followedSet.has(p.id)).map(p=>({...p,_relevance:score(p)}))
      .sort((a,b)=>b._relevance-a._relevance).slice(0,12);
  },[people,userId,followedSet,profile]);
  const followedPeople=useMemo(()=>people.filter(p=>followedSet.has(p.id)),[people,followedSet]);
  const feed=useMemo(()=>{
    const all=[...posts.map(p=>({...p,_kind:'post'})),...reels.map(r=>({...r,_kind:'reel'}))];
    return all.sort((a,b)=>{
      const af=followedSet.has(a.user_id)?1:0, bf=followedSet.has(b.user_id)?1:0;
      return bf-af || new Date(b.created_at)-new Date(a.created_at);
    });
  },[posts,reels,followedSet]);
  const unread=notifications.filter(n=>!n.read_at).length;
  const searchResults=useMemo(()=>{const q=searchText.trim().toLowerCase();return q?people.filter(p=>(p.display_name||'').toLowerCase().includes(q)||(p.username||'').toLowerCase().includes(q)||(p.city||'').toLowerCase().includes(q)).slice(0,8):[];},[people,searchText]);

  async function openProfile(person){
    const full=people.find(p=>p.id===person.id)||person;
    setProfileTarget(full);
    const [followers,followingCount,postCount,reelCount]=await Promise.all([
      supabase.from('user_follows').select('follower_id',{count:'exact',head:true}).eq('followed_id',person.id),
      supabase.from('user_follows').select('followed_id',{count:'exact',head:true}).eq('follower_id',person.id),
      supabase.from('posts').select('id',{count:'exact',head:true}).eq('user_id',person.id),
      supabase.from('reels').select('id',{count:'exact',head:true}).eq('user_id',person.id)
    ]);
    setProfileStats({followers:followers.count||0,following:followingCount.count||0,posts:postCount.count||0,reels:reelCount.count||0});
  }
  async function toggleFollow(person){
    const isFollowing=followedSet.has(person.id);
    const result=isFollowing
      ? await supabase.from('user_follows').delete().eq('follower_id',userId).eq('followed_id',person.id)
      : await supabase.from('user_follows').insert({follower_id:userId,followed_id:person.id});
    if(result.error){notify(result.error.message);return;}
    setFollowing(rows=>isFollowing?rows.filter(id=>id!==person.id):[...rows,person.id]);
    notify(isFollowing?'Unfollowed.':'You are now following '+(person.display_name||'this creator')+'.');
  }
  async function toggleLike(item){
    const isReel=item._kind==='reel';
    const table=isReel?'reel_likes':'post_likes';
    const idField=isReel?'reel_id':'post_id';
    const current=isReel?likedReels:likedPosts;
    const setter=isReel?setLikedReels:setLikedPosts;
    const liked=current.includes(item.id);
    const result=liked
      ? await supabase.from(table).delete().eq(idField,item.id).eq('user_id',userId)
      : await supabase.from(table).insert({[idField]:item.id,user_id:userId});
    if(result.error){notify(result.error.message);return;}
    setter(rows=>liked?rows.filter(id=>id!==item.id):[...rows,item.id]);
  }
  async function comment(item){
    const body=window.prompt('Write a comment (up to 2,000 characters):');
    if(!body?.trim())return;
    const {error}=item._kind==='reel'?await supabase.from('reel_comments').insert({reel_id:item.id,user_id:userId,body:body.trim()}):await supabase.from('post_comments').insert({post_id:item.id,user_id:userId,body:body.trim()});
    if(error)notify(error.message);else notify('Comment posted.');
  }
  async function toggleStoryLike(story){
    const liked=likedStories.includes(story.id);
    const result=liked?await supabase.from('story_likes').delete().eq('story_id',story.id).eq('user_id',userId):await supabase.from('story_likes').insert({story_id:story.id,user_id:userId});
    if(result.error){notify(result.error.message);return;}
    setLikedStories(rows=>liked?rows.filter(id=>id!==story.id):[...rows,story.id]);
  }
  async function publishStory(file){
    if(!file)return;
    setStoryBusy(true);
    const ext=(file.name.split('.').pop()||'jpg').toLowerCase();
    const path=userId+'/story-'+crypto.randomUUID()+'.'+ext;
    const {error:uploadError}=await supabase.storage.from('posts').upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError){setStoryBusy(false);notify(uploadError.message);return;}
    const {data:{publicUrl}}=supabase.storage.from('posts').getPublicUrl(path);
    const {error}=await supabase.from('stories').insert({user_id:userId,media_url:publicUrl,media_type:file.type.startsWith('video/')?'video':'image'});
    setStoryBusy(false);
    if(error)notify(error.message);else{notify('Your story is live for 24 hours.');await refresh();}
  }
  async function sendAccountGift(person,gift){
    if(giftBusy)return;setGiftBusy(true);
    const {error}=await supabase.rpc('send_profile_gift',{p_recipient_id:person.id,p_gift_id:gift.id,p_quantity:1,p_idempotency_key:crypto.randomUUID()});
    setGiftBusy(false);
    if(error){notify(error.message);return;}
    setGiftTarget(null);notify(gift.name+' sent to '+(person.display_name||'this member')+'.');
  }
  async function toggleCreatorAlert(personId,category){
    const current=creatorSettings[personId]||{};
    const next={...creatorSettings,[personId]:{...current,[category]:current[category]===false?true:false}};
    setCreatorSettings(next);
    const {error}=await supabase.from('notification_preferences').upsert({user_id:userId,followed_user_settings:next,updated_at:new Date().toISOString()});
    if(error){setCreatorSettings(creatorSettings);notify(error.message);}
  }
  async function openStory(story){
    setStoryOpen(story);
    if(story.user_id!==userId)await supabase.from('story_views').upsert({story_id:story.id,viewer_id:userId},{onConflict:'story_id,viewer_id'});
  }
  async function markRead(notification){
    if(notification.read_at)return;
    const {error}=await supabase.from('user_notifications').update({read_at:new Date().toISOString()}).eq('id',notification.id).eq('user_id',userId);
    if(!error)setNotifications(rows=>rows.map(n=>n.id===notification.id?{...n,read_at:new Date().toISOString()}:n));
  }
  async function savePreferences(){
    const {error}=await supabase.from('notification_preferences').upsert({...preferences,user_id:userId,updated_at:new Date().toISOString()});
    if(error)notify(error.message);else{notify('Notification preferences saved.');setPreferencesOpen(false);}
  }
  const storyGroups=useMemo(()=>{
    const map=new Map();
    for(const story of stories){if(!map.has(story.user_id))map.set(story.user_id,story);}
    return [...map.values()];
  },[stories]);

  return <div className="social-hub">
    <div className="social-toolbar">
      <div><span className="kicker">YOUR WORLD. YOUR VIBE.</span><h1>Discover <em>your people.</em></h1><p>Stories, live rooms and moments from the community.</p></div>
      <div className="social-toolbar-actions">
        <button className="social-icon-button" onClick={()=>setPreferencesOpen(v=>!v)} title="Notification preferences"><Bell size={18}/></button>
        <button className="social-icon-button social-notif-button" onClick={()=>setNotificationsOpen(v=>!v)} title="Notifications"><Bell size={18}/>{unread>0&&<i>{unread>99?'99+':unread}</i>}</button>
        <button className="gold-btn compact" onClick={onCreatePost}><Plus size={16}/> Create</button>
      </div>
    </div>
    <div className="social-search"><Search size={17}/><input value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder="Find people by name, username or city…"/>{searchText&&<button onClick={()=>setSearchText('')}><X size={15}/></button>}{searchResults.length>0&&<div className="social-search-results">{searchResults.map(person=><button key={person.id} onClick={()=>{void openProfile(person);setSearchText('');}}><img src={person.avatar_url||''} alt=""/><span><b>{person.display_name||person.username||'Member'}</b><small>@{person.username||'member'} · {person.city||'Tunisia'}</small></span><UserPlus size={16}/></button>)}</div>}</div>
    {preferencesOpen&&<section className="social-panel"><div className="social-panel-head"><h2>Notification preferences</h2><button onClick={()=>setPreferencesOpen(false)}><X size={17}/></button></div><div className="social-pref-grid">{[['follows','New followers'],['posts','Posts'],['reels','Reels'],['stories','Stories'],['live_sessions','Live sessions'],['gifts','Gifts'],['likes_and_reactions','Likes and reactions'],['comments','Comments'],['messages','Messages'],['calls','Calls'],['system','Account and safety']].map(([key,label])=><label key={key}><span>{label}</span><input type="checkbox" checked={!!preferences[key]} onChange={e=>setPreferences(p=>({...p,[key]:e.target.checked}))}/></label>)}</div><button className="gold-btn compact" onClick={savePreferences}>Save preferences</button></section>}
    {notificationsOpen&&<section className="social-panel social-notifications"><div className="social-panel-head"><h2>Notifications</h2><button onClick={()=>setNotificationsOpen(false)}><X size={17}/></button></div>{notifications.length?notifications.map(n=><button className={'social-notification '+(!n.read_at?'unread':'')} key={n.id} onClick={()=>void markRead(n)}><b>{n.title}</b><span>{n.body||n.notification_type}</span><small>{new Date(n.created_at).toLocaleString()}</small></button>):<p className="social-muted">Your notifications will appear here.</p>}</section>}
    <section className="social-panel">
      <div className="social-panel-head"><h2>Stories</h2><span>24-hour moments</span></div>
      <div className="social-stories">
        <button className="social-story own" onClick={()=>storyInput.current?.click()} disabled={storyBusy}><span className="social-story-ring"><span className="social-story-add"><Plus/></span></span><b>{storyBusy?'Uploading…':'Your story'}</b></button>
        {storyGroups.map(s=><button className="social-story" key={s.id} onClick={()=>void openStory(s)}><span className="social-story-ring"><img src={s.profiles?.avatar_url||''} alt=""/></span><b>{s.profiles?.display_name||'Member'}</b></button>)}
        {storyGroups.length===0&&suggestions.slice(0,5).map(p=><button className="social-story suggestion" key={p.id} onClick={()=>void toggleFollow(p)}><span className="social-story-ring"><img src={p.avatar_url||''} alt=""/></span><b>Follow {p.display_name||'creator'}</b></button>)}
      </div>
      <input ref={storyInput} hidden type="file" accept="image/*,video/*" onChange={e=>{const file=e.target.files?.[0];if(file)void publishStory(file);e.target.value='';}}/>
    </section>
    <section className="social-panel">
      <div className="social-panel-head"><h2><Radio size={19}/> Live now</h2><span>{liveRooms.length} public rooms</span></div>
      {liveRooms.length?<div className="social-live-grid">{liveRooms.map(room=><article className="social-live-card" key={room.id}><div className="social-live-badge"><i/> LIVE</div><div className="social-live-author"><img src={room.profiles?.avatar_url||''} alt=""/><span><b>{room.profiles?.display_name||'Creator'}</b><small>{room.title}</small></span></div><button className="gold-btn compact" onClick={()=>onOpenLive(room)}>{Number(room.entry_price_credits||0)>0?'Pay '+Number(room.entry_price_credits).toLocaleString()+' & Join':'Join Live'}</button></article>)}</div>:<div className="social-empty-inline"><Radio size={20}/><span>No public Live right now. Follow creators to catch their next session.</span></div>}
    </section>
    <section className="social-panel">
      <div className="social-panel-head"><h2><Users size={19}/> Suggested for you</h2><span>Discover creators beyond your follows</span></div>
      {suggestions.length?<div className="social-suggestions">{suggestions.map(p=><article className="social-suggestion" key={p.id}><img src={p.avatar_url||''} alt=""/><div><button className="social-profile-name" onClick={()=>void openProfile(p)}><b>{p.display_name||'TUNILOV member'}</b></button><small>{p.city||'Tunisia'} · {p.bio||'Discover their posts and stories'}</small></div><button className="outline-btn compact" onClick={()=>void toggleFollow(p)}><UserPlus size={15}/> Follow</button><button className="outline-btn compact" onClick={()=>setGiftTarget(p)}><Gift size={15}/> Gift</button></article>)}</div>:<p className="social-muted">You are following everyone currently suggested. New creators will appear here as the community grows.</p>}
    </section>
    <section className="social-panel">
      <div className="social-panel-head"><h2>Following & creator alerts</h2><span>Choose what you hear about from each creator</span></div>
      {followedPeople.length?followedPeople.map(person=><details className="social-follow-settings" key={person.id}><summary><img src={person.avatar_url||''} alt=""/><b>{person.display_name||person.username||'Creator'}</b><span>Manage alerts</span></summary><div>{[['posts','Posts'],['reels','Reels'],['stories','Stories'],['live_sessions','Live sessions'],['gifts','Gifts'],['likes_and_reactions','Likes & reactions'],['comments','Comments']].map(([key,label])=><label key={key}><span>{label}</span><input type="checkbox" checked={creatorSettings[person.id]?.[key]!==false} onChange={()=>void toggleCreatorAlert(person.id,key)}/></label>)}</div></details>):<p className="social-muted">Follow a creator to set individual alerts here.</p>}
    </section>
    <section className="social-panel">
      <div className="social-panel-head"><h2>Your feed</h2><span>Followed creators first · community discovery after</span></div>
      {feed.length?feed.map(item=><article className="social-feed-card" key={item._kind+'-'+item.id}>
        <div className="social-feed-author"><img src={item.profiles?.avatar_url||''} alt=""/><div><button className="social-profile-name" onClick={()=>void openProfile({id:item.user_id,display_name:item.profiles?.display_name,avatar_url:item.profiles?.avatar_url})}><b>{item.profiles?.display_name||'TUNILOV member'}</b></button><small>{new Date(item.created_at).toLocaleString()} · {item._kind==='reel'?'Reel':'Post'}</small></div>{item.user_id!==userId&&<><button className="outline-btn compact" onClick={()=>void toggleFollow({id:item.user_id,display_name:item.profiles?.display_name})}>{followedSet.has(item.user_id)?'Following':'Follow'}</button><button className="outline-btn compact" onClick={()=>setGiftTarget({id:item.user_id,display_name:item.profiles?.display_name})}><Gift size={15}/> Gift</button></>}</div>
        {item._kind==='reel'?<video src={item.video_url} controls playsInline preload="metadata"/>:item.media_type==='video'?<video src={item.media_url} controls playsInline preload="metadata"/>:<img className="social-feed-media" src={item.media_url} alt="Community post"/>}
        {item.caption&&<p>{item.caption}</p>}
        <div className="social-feed-actions"><button className={((item._kind==='reel'?likedReels:likedPosts).includes(item.id))?'liked':''} onClick={()=>void toggleLike(item)}><Heart size={18}/> {((item._kind==='reel'?likedReels:likedPosts).includes(item.id))?'Liked':'Like'}</button><button onClick={()=>void comment(item)}><MessageCircle size={18}/> Comment</button><button onClick={()=>{void navigator.clipboard?.writeText(location.origin+'/#'+item._kind+'/'+item.id);notify('Link copied if your browser allows clipboard access.');}}><Send size={17}/> Share</button></div>
      </article>):<div className="social-empty-feed"><SparklesIcon/><h3>Your feed is getting started.</h3><p>Follow suggested creators, share your first post or watch Reels. TUNILOV will keep showing community discovery instead of leaving your feed empty.</p><button className="gold-btn compact" onClick={onCreatePost}><Plus size={16}/> Share a moment</button></div>}
    </section>
    {profileTarget&&<div className="social-story-viewer" onClick={()=>setProfileTarget(null)}><section className="social-profile-modal" onClick={e=>e.stopPropagation()}><button className="social-story-close" onClick={()=>setProfileTarget(null)}><X/></button><img className="social-profile-avatar" src={profileTarget.avatar_url||''} alt=""/><h2>{profileTarget.display_name||profileTarget.username||'TUNILOV member'}</h2><p>{profileTarget.city||'Tunisia'} · {profileTarget.bio||'No bio yet.'}</p><div className="social-profile-stats"><span><b>{profileStats.posts}</b><small>Posts</small></span><span><b>{profileStats.reels}</b><small>Reels</small></span><span><b>{profileStats.followers}</b><small>Followers</small></span><span><b>{profileStats.following}</b><small>Following</small></span></div>{profileTarget.id!==userId&&<><div className="social-profile-content"><h3>Posts & Reels</h3><div className="social-profile-media-grid">{posts.filter(p=>p.user_id===profileTarget.id).map(p=><button key={'p'+p.id} onClick={()=>{setProfileTarget(null);}}>{p.media_type==='video'?<video src={p.media_url} muted playsInline/>:<img src={p.media_url} alt=""/>}<small>Post</small></button>)}{reels.filter(r=>r.user_id===profileTarget.id).map(r=><button key={'r'+r.id} onClick={()=>{setProfileTarget(null);}}><video src={r.video_url} muted playsInline/><small>Reel</small></button>)}</div>{!posts.some(p=>p.user_id===profileTarget.id)&&!reels.some(r=>r.user_id===profileTarget.id)&&<p className="social-muted">No public posts yet.</p>}</div><div className="social-profile-actions"><button className="gold-btn compact" onClick={()=>void toggleFollow(profileTarget)}>{followedSet.has(profileTarget.id)?'Following':'Follow'}</button><button className="outline-btn compact" onClick={()=>{setGiftTarget(profileTarget);setProfileTarget(null);}}><Gift size={15}/> Send gift</button></div></>}</section></div>}
    {giftTarget&&<div className="social-story-viewer" onClick={()=>setGiftTarget(null)}><section className="social-gift-modal" onClick={e=>e.stopPropagation()}><div className="social-panel-head"><h2>Send a gift to {giftTarget.display_name||'this member'}</h2><button onClick={()=>setGiftTarget(null)}><X/></button></div><p className="social-muted">Gift value is credited to the recipient’s earned wallet balance.</p><div className="social-gift-grid">{giftCatalog.map(gift=><button key={gift.id} disabled={giftBusy} onClick={()=>void sendAccountGift(giftTarget,gift)}><span>{gift.id==='kitsune'?'🦊':<i className={'mythical-art art-'+gift.artwork_key} style={{backgroundImage:'url('+import.meta.env.BASE_URL+'gifts/mythical-sprite.webp)'}}/>}</span><b>{gift.name}</b><small>{Number(gift.credit_price).toLocaleString()} Tuni Coins</small></button>)}</div></section></div>}
    {receivedGift&&<div className="social-received-gift">{receivedGift.gift_id==='kitsune'?<span>🦊</span>:<i className={'mythical-art art-'+receivedGift.gift_id} style={{backgroundImage:'url('+import.meta.env.BASE_URL+'gifts/mythical-sprite.webp)'}}/>}<b>GIFT RECEIVED</b><span>{receivedGift.gift_id} × {receivedGift.quantity}</span><small>Added to your creator earnings</small></div>}
    {storyOpen&&<div className="social-story-viewer" onClick={()=>setStoryOpen(null)}><button className="social-story-close"><X/></button>{storyOpen.media_type==='video'?<video src={storyOpen.media_url} autoPlay controls playsInline/>:<img src={storyOpen.media_url} alt="Story"/>}<div><b>{storyOpen.profiles?.display_name||'TUNILOV member'}</b>{storyOpen.caption&&<p>{storyOpen.caption}</p>}<button className={'social-story-like '+(likedStories.includes(storyOpen.id)?'liked':'')} onClick={e=>{e.stopPropagation();void toggleStoryLike(storyOpen);}}><Heart size={18}/>{likedStories.includes(storyOpen.id)?'Liked':'Like story'}</button></div></div>}
  </div>;
}
function SparklesIcon(){return <Play size={28}/>;}
